import asyncio
import math
from typing import TypedDict

from fastapi import APIRouter, HTTPException

from tender_ml.core.config import DEFAULT_RETRIEVAL_QDRANT_COLLECTION
from tender_ml.infra.ollama import OllamaAsyncClient, OllamaClientError
from tender_ml.infra.qdrant import QdrantAsyncClient, QdrantClientError
from tender_ml.infra.spellcheck import SpellcheckError
from tender_ml.infra.spellcheck import spellcheck_query as run_spellcheck_query
from tender_ml.infra.tfidf import TfidfIndexError, search_tfidf_all
from tender_ml.web.models.backend_models import (
    BasicQueryRequest,
    BasicQueryResponse,
    BasicQueryResultItem,
    BasicQueryScoreBreakdown,
    SpellcheckQueryRequest,
    SpellcheckQueryResponse,
)

backend_router = APIRouter(tags=["/backend"])


class _BasicQueryCandidate(TypedDict):
    dense_score: float
    embedding_vector: list[float]
    tfidf_score: float


def _cosine_similarity(left: list[float], right: list[float]) -> float:
    if len(left) != len(right):
        return 0.0

    dot_product = sum(left_value * right_value for left_value, right_value in zip(left, right, strict=True))
    left_norm = math.sqrt(sum(value * value for value in left))
    right_norm = math.sqrt(sum(value * value for value in right))
    if left_norm == 0.0 or right_norm == 0.0:
        return 0.0

    return dot_product / (left_norm * right_norm)


@backend_router.post("/spellcheck_query", response_model=SpellcheckQueryResponse)
async def spellcheck_query(payload: SpellcheckQueryRequest) -> SpellcheckQueryResponse:
    try:
        fixed, corrected_query = run_spellcheck_query(payload.query)
    except SpellcheckError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return SpellcheckQueryResponse(fixed=fixed, query=corrected_query)


@backend_router.post("/basic_query", response_model=BasicQueryResponse)
async def basic_query(payload: BasicQueryRequest) -> BasicQueryResponse:
    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=DEFAULT_RETRIEVAL_QDRANT_COLLECTION)

    embedding_inputs = [payload.query]
    customer_context_inputs: list[str] = []
    if payload.customer_name:
        customer_context_inputs.append(payload.customer_name)
    if payload.customer_story:
        customer_context_inputs.extend(story_item for story_item in payload.customer_story if story_item)
    embedding_inputs.extend(customer_context_inputs)

    try:
        embeddings = await ollama_client.embed_batch(embedding_inputs)
    except OllamaClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    query_vector = embeddings[0]
    customer_name_embedding: list[float] | None = None
    customer_story_embeddings: list[list[float]] = []
    embedding_offset = 1
    if payload.customer_name:
        customer_name_embedding = embeddings[embedding_offset]
        embedding_offset += 1
    customer_story_embeddings = embeddings[embedding_offset:]

    try:
        dense_matches, tfidf_scores = await asyncio.gather(
            qdrant_client.dense_search(query_vector=query_vector, limit=payload.top_k),
            asyncio.to_thread(search_tfidf_all, payload.query, payload.top_k),
        )
    except QdrantClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except TfidfIndexError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    combined_scores: dict[int, _BasicQueryCandidate] = {
        match.nm_id: {
            "dense_score": match.relevance_score,
            "embedding_vector": match.embedding_vector,
            "tfidf_score": 0.0,
        }
        for match in dense_matches
    }
    for nm_id, tfidf_score in tfidf_scores.items():
        if nm_id not in combined_scores:
            combined_scores[nm_id] = {
                "dense_score": 0.0,
                "embedding_vector": [],
                "tfidf_score": 0.0,
            }
        combined_scores[nm_id]["tfidf_score"] = tfidf_score

    ranked_results: list[BasicQueryResultItem] = []
    for nm_id, candidate in combined_scores.items():
        dense_score = candidate["dense_score"]
        tfidf_score = candidate["tfidf_score"]
        embedding_vector = candidate["embedding_vector"]
        customer_name_similarity = 0.0
        if customer_name_embedding is not None:
            customer_name_similarity = _cosine_similarity(embedding_vector, customer_name_embedding)

        mean_customer_story_similarity = 0.0
        if customer_story_embeddings:
            similarities = [
                _cosine_similarity(embedding_vector, context_embedding)
                for context_embedding in customer_story_embeddings
            ]
            if similarities:
                mean_customer_story_similarity = sum(similarities) / len(similarities)

        final_score = (
            dense_score
            + (tfidf_score * dense_score)
            + (customer_name_similarity / 10.0)
            + (mean_customer_story_similarity / 10.0)
        )
        ranked_results.append(
            BasicQueryResultItem(
                nm_id=nm_id,
                score=round(final_score, 6),
                score_breakdown=BasicQueryScoreBreakdown(
                    dense_retrieval_score=round(dense_score, 6),
                    tfidf_x_dense_score=round(tfidf_score * dense_score, 6),
                    customer_name_similarity_score=round(customer_name_similarity / 10.0, 6),
                    recent_buys_mean_similarity_score=round(
                        mean_customer_story_similarity / 10.0,
                        6,
                    ),
                ),
            )
        )

    ranked_results.sort(key=lambda item: item.score, reverse=True)

    return BasicQueryResponse(
        status="ok",
        results=ranked_results[: payload.top_k],
    )
