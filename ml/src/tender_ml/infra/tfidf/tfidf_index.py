import math
import re
from collections import Counter
from heapq import nlargest
from pathlib import Path
from typing import Any, cast

import pyarrow.parquet as pq  # pyright: ignore[reportMissingTypeStubs]
from natasha import Doc, MorphVocab, NewsEmbedding, NewsMorphTagger, Segmenter

from tender_ml.core.config import DEFAULT_CTE_DATA_DIR, DEFAULT_TFIDF_CTE_FILENAME


class TfidfIndexError(RuntimeError):
    """Raised when the TF-IDF index cannot be built or queried."""


_TOKEN_PATTERN = re.compile(r"(?u)\b\w\w+\b")


class _Lemmatizer:
    def __init__(self) -> None:
        self._segmenter = Segmenter()
        self._tagger = NewsMorphTagger(NewsEmbedding())
        self._vocab = MorphVocab()

    def lemmatize_text(self, text: str) -> str:
        doc = Doc(text)
        doc.segment(self._segmenter)
        doc.tag_morph(self._tagger)
        lemmas: list[str] = []
        for token in doc.tokens:
            token.lemmatize(self._vocab)
            if token.pos != "PUNCT" and token.lemma:
                lemmas.append(token.lemma)
        return " ".join(lemmas)


class _TfidfIndex:
    def __init__(
        self,
        doc_vectors: dict[int, dict[str, float]],
        doc_token_sets: dict[int, set[str]],
        idf_by_term: dict[str, float],
    ) -> None:
        self._doc_vectors = doc_vectors
        self._doc_token_sets = doc_token_sets
        self._idf_by_term = idf_by_term
        self._lemmatizer = _Lemmatizer()

    @staticmethod
    def _tokenize(text: str) -> list[str]:
        return _TOKEN_PATTERN.findall(text.lower())

    def _preprocess_query(self, query: str) -> list[str]:
        lemmatized_query = self._lemmatizer.lemmatize_text(query)
        return self._tokenize(lemmatized_query)

    @staticmethod
    def _combine_product_text(name_lemm: object, category_lemm: object) -> str:
        name = name_lemm.strip() if isinstance(name_lemm, str) else ""
        category = category_lemm.strip() if isinstance(category_lemm, str) else ""
        return f"{name} {category}".strip()

    @classmethod
    def build_from_parquet(cls, file_path: Path) -> "_TfidfIndex":
        try:
            pq_any = cast(Any, pq)
            parquet_table_any = pq_any.read_table(
                file_path,
                columns=["nm_id", "name_lemm", "category_lemm"],
            )
        except Exception as exc:
            msg = f"Failed to read TF-IDF source parquet {file_path}: {exc}"
            raise TfidfIndexError(msg) from exc

        rows = cast(list[dict[str, object]], parquet_table_any.to_pylist())
        if not rows:
            msg = f"TF-IDF source parquet {file_path} is empty"
            raise TfidfIndexError(msg)

        document_term_counts: dict[int, Counter[str]] = {}
        doc_token_sets: dict[int, set[str]] = {}
        document_frequency: Counter[str] = Counter()
        total_documents = 0

        for raw_row in rows:
            nm_id_raw = raw_row.get("nm_id")
            if not isinstance(nm_id_raw, int):
                continue

            product_text = cls._combine_product_text(
                raw_row.get("name_lemm"),
                raw_row.get("category_lemm"),
            )
            tokens = cls._tokenize(product_text)
            if not tokens:
                continue

            term_counts = Counter(tokens)
            document_term_counts[nm_id_raw] = term_counts
            doc_token_sets[nm_id_raw] = set(term_counts)
            document_frequency.update(term_counts.keys())
            total_documents += 1

        if total_documents == 0:
            msg = f"TF-IDF source parquet {file_path} has no valid nm_id/name_lemm/category_lemm rows"
            raise TfidfIndexError(msg)

        idf_by_term = {
            term: math.log((1.0 + total_documents) / (1.0 + doc_freq)) + 1.0
            for term, doc_freq in document_frequency.items()
        }

        doc_vectors: dict[int, dict[str, float]] = {}
        for nm_id, term_counts in document_term_counts.items():
            doc_length = sum(term_counts.values())
            if doc_length == 0:
                continue

            weights = {
                term: (count / doc_length) * idf_by_term[term]
                for term, count in term_counts.items()
            }
            norm = math.sqrt(sum(weight * weight for weight in weights.values()))
            if norm == 0.0:
                continue

            doc_vectors[nm_id] = {
                term: weight / norm
                for term, weight in weights.items()
            }

        if not doc_vectors:
            msg = f"TF-IDF index for {file_path} has no non-empty document vectors"
            raise TfidfIndexError(msg)

        return cls(doc_vectors=doc_vectors, doc_token_sets=doc_token_sets, idf_by_term=idf_by_term)

    def score_candidates(self, query: str, nm_ids: list[int]) -> dict[int, float]:
        query_tokens = self._preprocess_query(query)
        if not query_tokens:
            return dict.fromkeys(nm_ids, 0.0)

        query_counts = Counter(query_tokens)
        query_length = sum(query_counts.values())
        if query_length == 0:
            return dict.fromkeys(nm_ids, 0.0)

        query_weights = {
            term: (count / query_length) * self._idf_by_term[term]
            for term, count in query_counts.items()
            if term in self._idf_by_term
        }
        query_norm = math.sqrt(sum(weight * weight for weight in query_weights.values()))
        if query_norm == 0.0:
            return dict.fromkeys(nm_ids, 0.0)

        normalized_query = {
            term: weight / query_norm
            for term, weight in query_weights.items()
        }

        scores: dict[int, float] = {}
        for nm_id in nm_ids:
            document_vector = self._doc_vectors.get(nm_id)
            if document_vector is None:
                scores[nm_id] = 0.0
                continue

            score = sum(
                query_weight * document_vector.get(term, 0.0)
                for term, query_weight in normalized_query.items()
            )
            scores[nm_id] = round(score, 6)

        return scores

    def token_overlap_candidates(self, query: str, nm_ids: list[int]) -> dict[int, float]:
        query_tokens = set(self._preprocess_query(query))
        if not query_tokens:
            return dict.fromkeys(nm_ids, 0.0)

        scores: dict[int, float] = {}
        query_token_count = len(query_tokens)
        for nm_id in nm_ids:
            document_tokens = self._doc_token_sets.get(nm_id)
            if not document_tokens:
                scores[nm_id] = 0.0
                continue

            overlap_count = len(query_tokens & document_tokens)
            scores[nm_id] = round(overlap_count / query_token_count, 6)

        return scores

    def search_all(self, query: str, limit: int) -> dict[int, float]:
        if limit <= 0:
            return {}

        query_tokens = self._preprocess_query(query)
        if not query_tokens:
            return {}

        query_counts = Counter(query_tokens)
        query_length = sum(query_counts.values())
        if query_length == 0:
            return {}

        query_weights = {
            term: (count / query_length) * self._idf_by_term[term]
            for term, count in query_counts.items()
            if term in self._idf_by_term
        }
        query_norm = math.sqrt(sum(weight * weight for weight in query_weights.values()))
        if query_norm == 0.0:
            return {}

        normalized_query = {
            term: weight / query_norm
            for term, weight in query_weights.items()
        }

        scored_items = [
            (
                nm_id,
                round(
                    sum(
                        query_weight * document_vector.get(term, 0.0)
                        for term, query_weight in normalized_query.items()
                    ),
                    6,
                ),
            )
            for nm_id, document_vector in self._doc_vectors.items()
        ]

        top_matches = nlargest(limit, scored_items, key=lambda item: item[1])
        return {nm_id: score for nm_id, score in top_matches if score > 0.0}


_default_tfidf_index: _TfidfIndex | None = None


def _resolve_default_parquet_path() -> Path:
    configured_path = Path(DEFAULT_CTE_DATA_DIR) / DEFAULT_TFIDF_CTE_FILENAME
    if configured_path.exists():
        return configured_path

    project_root_path = Path(__file__).resolve().parents[4] / DEFAULT_CTE_DATA_DIR / DEFAULT_TFIDF_CTE_FILENAME
    if project_root_path.exists():
        return project_root_path

    return configured_path


def load_default_tfidf_index() -> None:
    global _default_tfidf_index

    file_path = _resolve_default_parquet_path()
    _default_tfidf_index = _TfidfIndex.build_from_parquet(file_path)


def score_tfidf_candidates(query: str, nm_ids: list[int]) -> dict[int, float]:
    if _default_tfidf_index is None:
        msg = "TF-IDF index is not loaded"
        raise TfidfIndexError(msg)

    return _default_tfidf_index.score_candidates(query=query, nm_ids=nm_ids)


def token_overlap_candidates(query: str, nm_ids: list[int]) -> dict[int, float]:
    if _default_tfidf_index is None:
        msg = "TF-IDF index is not loaded"
        raise TfidfIndexError(msg)

    return _default_tfidf_index.token_overlap_candidates(query=query, nm_ids=nm_ids)


def search_tfidf_all(query: str, limit: int) -> dict[int, float]:
    if _default_tfidf_index is None:
        msg = "TF-IDF index is not loaded"
        raise TfidfIndexError(msg)

    return _default_tfidf_index.search_all(query=query, limit=limit)
