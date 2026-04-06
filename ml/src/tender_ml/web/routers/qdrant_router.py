from pathlib import Path
from typing import Any, cast

import pyarrow as pa  # pyright: ignore[reportMissingTypeStubs]
import pyarrow.parquet as pq  # pyright: ignore[reportMissingTypeStubs]
from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from tender_ml.core.config import DEFAULT_CTE_DATA_DIR, DEFAULT_RETRIEVAL_QDRANT_COLLECTION
from tender_ml.infra.ollama import OllamaAsyncClient, OllamaClientError
from tender_ml.infra.qdrant import (
    CteUploadError,
    QdrantAsyncClient,
    QdrantClientError,
    upload_cte_file,
)
from tender_ml.infra.tfidf import (
    TfidfIndexError,
    score_tfidf_candidates,
    token_overlap_candidates,
)
from tender_ml.web.models import UploadCtePath, UploadCteResponse
from tender_ml.web.models.qdrant_models import (
    DenseRetrieveItem,
    DenseRetrieveRequest,
    DenseRetrieveResponse,
    EvaluateQueriesInputRow,
    EvaluateQueriesRequest,
    EvaluateQueriesResponse,
    MeasureMetricsRequest,
    MeasureMetricsResponse,
    SetupCollectionRequest,
    SetupCollectionResponse,
)

qdrant_router = APIRouter(tags=["/qdrant"])


def _resolve_cte_path(filename: str) -> Path:
    if not filename:
        msg = "filename must not be empty"
        raise HTTPException(status_code=400, detail=msg)

    requested_path = Path(filename)
    if requested_path.name != filename or requested_path.suffix != ".parquet":
        msg = "filename must be a parquet file name inside cte_data"
        raise HTTPException(status_code=400, detail=msg)

    file_path = Path(DEFAULT_CTE_DATA_DIR) / requested_path.name
    if not file_path.is_file():
        msg = f"File not found: {file_path}"
        raise HTTPException(status_code=404, detail=msg)

    return file_path


async def _dense_retrieve_items(
    query: str,
    query_vector: list[float],
    top_k: int,
    qdrant_client: QdrantAsyncClient,
) -> list[DenseRetrieveItem]:
    try:
        matches = await qdrant_client.dense_search(query_vector=query_vector, limit=top_k)
    except QdrantClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    nm_ids = [match.nm_id for match in matches]
    try:
        tfidf_scores = score_tfidf_candidates(query=query, nm_ids=nm_ids)
    except TfidfIndexError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return [
        DenseRetrieveItem(
            nm_id=match.nm_id,
            embedding_vector=match.embedding_vector,
            relevance_score=match.relevance_score,
            tfidf_score=tfidf_scores.get(match.nm_id, 0.0),
        )
        for match in matches
    ]


def _safe_divide(numerator: float, denominator: float) -> float:
    if denominator == 0.0:
        return 0.0
    return numerator / denominator


def _load_evaluation_rows(file_path: Path, filename: str) -> list[EvaluateQueriesInputRow]:
    try:
        pq_any = cast(Any, pq)
        parquet_table_any = pq_any.read_table(file_path)
    except Exception as exc:
        msg = f"Failed to read parquet file {file_path}: {exc}"
        raise HTTPException(status_code=400, detail=msg) from exc

    raw_rows = cast(list[dict[str, object]], parquet_table_any.to_pylist())
    validated_rows: list[EvaluateQueriesInputRow] = []
    for raw_row in raw_rows:
        try:
            validated_rows.append(EvaluateQueriesInputRow.model_validate(raw_row))
        except ValidationError as exc:
            msg = f"Invalid row in {filename}: {exc}"
            raise HTTPException(status_code=400, detail=msg) from exc

    return validated_rows


@qdrant_router.post("/setup_collection", response_model=SetupCollectionResponse)
async def setup_collection(payload: SetupCollectionRequest) -> SetupCollectionResponse:
    qdrant_client = QdrantAsyncClient()

    try:
        collection_name = await qdrant_client.ensure_collection(vector_size=payload.vector_size)
    except QdrantClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return SetupCollectionResponse(
        status="ok",
        collection_name=collection_name,
        vector_size=payload.vector_size,
    )


@qdrant_router.post("/upload_cte", response_model=UploadCteResponse)
async def upload_cte(payload: UploadCtePath) -> UploadCteResponse:
    try:
        inserted_count = await upload_cte_file(
            filename=payload.filename,
            collection_name=payload.collection_name,
        )
    except CteUploadError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return UploadCteResponse(
        status="ok",
        filename=payload.filename,
        collection_name=payload.collection_name,
        inserted_count=inserted_count,
    )


@qdrant_router.post("/dense_retrieve", response_model=DenseRetrieveResponse)
async def dense_retrieve(payload: DenseRetrieveRequest) -> DenseRetrieveResponse:
    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=DEFAULT_RETRIEVAL_QDRANT_COLLECTION)

    try:
        query_vector = await ollama_client.embed(payload.query)
    except OllamaClientError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return DenseRetrieveResponse(
        status="ok",
        results=await _dense_retrieve_items(
            query=payload.query,
            query_vector=query_vector,
            top_k=payload.top_k,
            qdrant_client=qdrant_client,
        ),
    )


@qdrant_router.post("/evaluate_queries", response_model=EvaluateQueriesResponse)
async def evaluate_queries(payload: EvaluateQueriesRequest) -> EvaluateQueriesResponse:
    file_path = _resolve_cte_path(payload.filename)
    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=DEFAULT_RETRIEVAL_QDRANT_COLLECTION)
    validated_rows = _load_evaluation_rows(file_path, payload.filename)

    labeled_rows: list[dict[str, int | float]] = []
    for query_id, row in enumerate(validated_rows):
        top_k = payload.top_k_item if row.type == "item" else payload.top_k_category

        try:
            query_vector = await ollama_client.embed(row.query)
        except OllamaClientError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

        dense_items = await _dense_retrieve_items(
            query=row.query,
            query_vector=query_vector,
            top_k=top_k,
            qdrant_client=qdrant_client,
        )
        overlap_scores = token_overlap_candidates(
            query=row.query,
            nm_ids=[item.nm_id for item in dense_items],
        )
        expected_nm_ids = set(row.nm_id)

        labeled_rows.extend(
            {
                "query_id": query_id,
                "nm_id": item.nm_id,
                "label": 1 if item.nm_id in expected_nm_ids else 0,
                "relevance_score": item.relevance_score,
                "token_overlap": overlap_scores.get(item.nm_id, 0.0),
                "tfidf_score": item.tfidf_score,
            }
            for item in dense_items
        )

    output_filename = f"{file_path.stem}_labeled.parquet"
    output_path = file_path.with_name(output_filename)

    try:
        pa_any = cast(Any, pa)
        pq_any = cast(Any, pq)
        output_table = pa_any.Table.from_pylist(labeled_rows)
        pq_any.write_table(output_table, output_path)
    except Exception as exc:
        msg = f"Failed to write labeled parquet {output_path}: {exc}"
        raise HTTPException(status_code=500, detail=msg) from exc

    return EvaluateQueriesResponse(
        status="ok",
        filename=payload.filename,
        output_filename=output_filename,
        query_count=len(validated_rows),
        labeled_row_count=len(labeled_rows),
    )


@qdrant_router.post("/measure_metrics", response_model=MeasureMetricsResponse)
async def measure_metrics(payload: MeasureMetricsRequest) -> MeasureMetricsResponse:
    file_path = _resolve_cte_path(payload.filename)
    ollama_client = OllamaAsyncClient()
    qdrant_client = QdrantAsyncClient(collection_name=DEFAULT_RETRIEVAL_QDRANT_COLLECTION)
    validated_rows = _load_evaluation_rows(file_path, payload.filename)

    metrics_rows: list[dict[str, int | float | str | None]] = []
    category_recall_sum = 0.0
    category_precision_sum = 0.0
    category_count = 0
    item_mrr_sum = 0.0
    item_hit_sum = 0.0
    item_count = 0

    for query_id, row in enumerate(validated_rows):
        top_k = payload.top_k_item if row.type == "item" else payload.top_k_category
        expected_nm_ids = set(row.nm_id)

        try:
            query_vector = await ollama_client.embed(row.query)
        except OllamaClientError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

        dense_items = await _dense_retrieve_items(
            query=row.query,
            query_vector=query_vector,
            top_k=top_k,
            qdrant_client=qdrant_client,
        )
        retrieved_nm_ids = [item.nm_id for item in dense_items]
        hit_count = sum(1 for nm_id in retrieved_nm_ids if nm_id in expected_nm_ids)

        if row.type == "category":
            recall_at_k = _safe_divide(float(hit_count), float(len(expected_nm_ids)))
            precision_at_k = _safe_divide(float(hit_count), float(top_k))
            category_recall_sum += recall_at_k
            category_precision_sum += precision_at_k
            category_count += 1
            metrics_rows.append(
                {
                    "query_id": query_id,
                    "type": row.type,
                    "k": top_k,
                    "recall_at_k": round(recall_at_k, 6),
                    "precision_at_k": round(precision_at_k, 6),
                    "mrr": None,
                    "hit_at_k": None,
                }
            )
            continue

        reciprocal_rank = 0.0
        for rank, nm_id in enumerate(retrieved_nm_ids, start=1):
            if nm_id in expected_nm_ids:
                reciprocal_rank = 1.0 / rank
                break

        hit_at_k = 1.0 if reciprocal_rank > 0.0 else 0.0
        item_mrr_sum += reciprocal_rank
        item_hit_sum += hit_at_k
        item_count += 1
        metrics_rows.append(
            {
                "query_id": query_id,
                "type": row.type,
                "k": top_k,
                "recall_at_k": None,
                "precision_at_k": None,
                "mrr": round(reciprocal_rank, 6),
                "hit_at_k": round(hit_at_k, 6),
            }
        )

    output_filename = f"{file_path.stem}_metrics.parquet"
    output_path = file_path.with_name(output_filename)

    try:
        pa_any = cast(Any, pa)
        pq_any = cast(Any, pq)
        output_table = pa_any.Table.from_pylist(metrics_rows)
        pq_any.write_table(output_table, output_path)
    except Exception as exc:
        msg = f"Failed to write metrics parquet {output_path}: {exc}"
        raise HTTPException(status_code=500, detail=msg) from exc

    return MeasureMetricsResponse(
        status="ok",
        filename=payload.filename,
        output_filename=output_filename,
        query_count=len(validated_rows),
        average_recall_at_k_category=round(
            _safe_divide(category_recall_sum, float(category_count)),
            6,
        ),
        average_precision_at_k_category=round(
            _safe_divide(category_precision_sum, float(category_count)),
            6,
        ),
        mrr_item=round(_safe_divide(item_mrr_sum, float(item_count)), 6),
        hit_at_k_item=round(_safe_divide(item_hit_sum, float(item_count)), 6),
    )
