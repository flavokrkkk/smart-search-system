import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, cast

import pyarrow.parquet as pq  # pyright: ignore[reportMissingTypeStubs]

from tender_ml.core.config import DEFAULT_SPELLCHECK_PARQUET_PATH


class SpellcheckError(RuntimeError):
    """Raised when the spellchecker cannot be loaded or queried."""


_TOKEN_PATTERN = re.compile(r"[\w-]+", re.UNICODE)


def _is_spellcheckable(token: str) -> bool:
    if len(token) < 3:
        return False
    return not any(character.isdigit() for character in token)


def _wildcard_patterns(token: str) -> list[str]:
    return [f"{token[:index]}*{token[index + 1:]}" for index in range(len(token))]


def _one_substitution_apart(left: str, right: str) -> bool:
    if len(left) != len(right):
        return False

    diff_count = 0
    for left_char, right_char in zip(left, right, strict=True):
        if left_char != right_char:
            diff_count += 1
            if diff_count > 1:
                return False

    return diff_count == 1


class _Spellchecker:
    def __init__(self, vocabulary: set[str], token_frequency: Counter[str]) -> None:
        self._vocabulary = vocabulary
        self._token_frequency = token_frequency
        self._pattern_index: dict[str, list[str]] = defaultdict(list)

        for token in vocabulary:
            if not _is_spellcheckable(token):
                continue
            for pattern in _wildcard_patterns(token):
                self._pattern_index[pattern].append(token)

    @classmethod
    def build_from_parquet(cls, file_path: Path) -> "_Spellchecker":
        try:
            pq_any = cast(Any, pq)
            parquet_table_any = pq_any.read_table(file_path, columns=["name", "category"])
        except Exception as exc:
            msg = f"Failed to read spellcheck source parquet {file_path}: {exc}"
            raise SpellcheckError(msg) from exc

        rows = cast(list[dict[str, object]], parquet_table_any.to_pylist())
        if not rows:
            msg = f"Spellcheck source parquet {file_path} is empty"
            raise SpellcheckError(msg)

        token_frequency: Counter[str] = Counter()
        for row in rows:
            for field_name in ("name", "category"):
                field_value = row.get(field_name)
                if not isinstance(field_value, str):
                    continue

                for token in _TOKEN_PATTERN.findall(field_value.lower()):
                    token_frequency[token] += 1

        if not token_frequency:
            msg = f"Spellcheck source parquet {file_path} has no tokens"
            raise SpellcheckError(msg)

        return cls(vocabulary=set(token_frequency), token_frequency=token_frequency)

    def _suggest_token(self, token: str) -> str | None:
        normalized_token = token.lower()
        if normalized_token in self._vocabulary:
            return None
        if not _is_spellcheckable(normalized_token):
            return None

        candidates: set[str] = set()
        for pattern in _wildcard_patterns(normalized_token):
            for candidate in self._pattern_index.get(pattern, []):
                if _one_substitution_apart(normalized_token, candidate):
                    candidates.add(candidate)

        if not candidates:
            return None

        ranked_candidates = sorted(
            candidates,
            key=lambda candidate: (-self._token_frequency[candidate], candidate),
        )
        return ranked_candidates[0]

    def spellcheck_query(self, query: str) -> tuple[bool, str]:
        parts = re.findall(r"[\w-]+|[^\w-]+", query, flags=re.UNICODE)
        corrected_parts: list[str] = []
        changed = False

        for part in parts:
            if not _TOKEN_PATTERN.fullmatch(part):
                corrected_parts.append(part)
                continue

            suggestion = self._suggest_token(part)
            if suggestion is None:
                corrected_parts.append(part)
                continue

            corrected_parts.append(suggestion)
            changed = True

        return changed, "".join(corrected_parts)


_default_spellchecker: _Spellchecker | None = None


def load_default_spellchecker() -> None:
    global _default_spellchecker

    file_path = Path(DEFAULT_SPELLCHECK_PARQUET_PATH)
    _default_spellchecker = _Spellchecker.build_from_parquet(file_path)


def spellcheck_query(query: str) -> tuple[bool, str]:
    if _default_spellchecker is None:
        msg = "Spellchecker is not loaded"
        raise SpellcheckError(msg)

    return _default_spellchecker.spellcheck_query(query=query)
