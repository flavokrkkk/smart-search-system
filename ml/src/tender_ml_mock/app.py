from collections.abc import Iterable
from hashlib import sha256
from pathlib import Path
from typing import Any, cast

import pyarrow as pa  # pyright: ignore[reportMissingTypeStubs]
import pyarrow.parquet as pq  # pyright: ignore[reportMissingTypeStubs]
from fastapi import APIRouter, FastAPI

from tender_ml.web.models.backend_models import (
    BasicQueryRequest,
    BasicQueryResponse,
    BasicQueryResultItem,
    BasicQueryScoreBreakdown,
    SpellcheckQueryRequest,
    SpellcheckQueryResponse,
)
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
    UploadCtePath,
    UploadCteResponse,
)


def _seed_from_text(value: str) -> int:
    digest = sha256(value.encode("utf-8")).hexdigest()
    return int(digest[:16], 16)


def _mock_nm_id(seed: int, index: int) -> int:
    return 100_000 + ((seed + index * 9973) % 900_000)


def _mock_score(seed: int, index: int) -> float:
    raw_score = 1.0 - (index * 0.07) - ((seed % 17) / 1000)
    return round(max(0.01, raw_score), 6)


def _mock_embedding(seed: int, index: int, *, size: int = 8) -> list[float]:
    values: list[float] = []
    rolling_seed = seed + index * 101
    for position in range(size):
        bucket = ((rolling_seed >> (position % 8)) + position * 37) % 200
        values.append(round((bucket / 100) - 1.0, 6))
    return values


def _mock_dense_items(query: str, top_k: int) -> list[DenseRetrieveItem]:
    seed = _seed_from_text(query)
    return [
        DenseRetrieveItem(
            nm_id=_mock_nm_id(seed, index),
            embedding_vector=_mock_embedding(seed, index),
            relevance_score=_mock_score(seed, index),
            tfidf_score=round(max(0.0, 0.85 - index * 0.09 - ((seed % 13) / 1000)), 6),
        )
        for index in range(top_k)
    ]


def _mock_basic_items(query: str, top_k: int) -> list[BasicQueryResultItem]:
    seed = _seed_from_text(query)
    items: list[BasicQueryResultItem] = []
    for index in range(top_k):
        dense_retrieval_score = round(max(0.0, 0.84 - index * 0.06 - ((seed % 11) / 1000)), 6)
        tfidf_x_dense_score = round(max(0.0, dense_retrieval_score * (0.82 - index * 0.05)), 6)
        customer_name_similarity_score = round(max(0.0, 0.03 - index * 0.002), 6)
        recent_buys_mean_similarity_score = round(max(0.0, 0.025 - index * 0.0015), 6)
        items.append(
            BasicQueryResultItem(
                nm_id=_mock_nm_id(seed, index),
                score=_mock_score(seed, index),
                score_breakdown=BasicQueryScoreBreakdown(
                    dense_retrieval_score=dense_retrieval_score,
                    tfidf_x_dense_score=tfidf_x_dense_score,
                    customer_name_similarity_score=customer_name_similarity_score,
                    recent_buys_mean_similarity_score=recent_buys_mean_similarity_score,
                ),
            )
        )
    return items


def _mock_insert_count(filename: str, collection_name: str) -> int:
    seed = _seed_from_text(f"{filename}:{collection_name}")
    return 25 + (seed % 200)


def _safe_divide(numerator: float, denominator: float) -> float:
    if denominator == 0.0:
        return 0.0
    return numerator / denominator


health_router = APIRouter(tags=["/health"])
backend_router = APIRouter(tags=["/backend"])
qdrant_router = APIRouter(tags=["/qdrant"])


@health_router.get("/ping")
async def ping() -> dict[str, str]:
    return {"status": "ok"}


@backend_router.post("/basic_query", response_model=BasicQueryResponse)
async def basic_query(payload: BasicQueryRequest) -> BasicQueryResponse:
    return BasicQueryResponse(status="ok", results=_mock_basic_items(payload.query, payload.top_k))


@backend_router.post("/spellcheck_query", response_model=SpellcheckQueryResponse)
async def spellcheck_query(payload: SpellcheckQueryRequest) -> SpellcheckQueryResponse:
    fixed = "иследование" in payload.query.lower()
    corrected_query = payload.query.replace("иследование", "исследование")
    return SpellcheckQueryResponse(fixed=fixed, query=corrected_query)


@qdrant_router.post("/setup_collection", response_model=SetupCollectionResponse)
async def setup_collection(payload: SetupCollectionRequest) -> SetupCollectionResponse:
    return SetupCollectionResponse(
        status="ok",
        collection_name=f"mock_collection_{payload.vector_size}",
        vector_size=payload.vector_size,
    )


@qdrant_router.post("/upload_cte", response_model=UploadCteResponse)
async def upload_cte(payload: UploadCtePath) -> UploadCteResponse:
    return UploadCteResponse(
        status="ok",
        filename=payload.filename,
        collection_name=payload.collection_name,
        inserted_count=_mock_insert_count(payload.filename, payload.collection_name),
    )


@qdrant_router.post("/dense_retrieve", response_model=DenseRetrieveResponse)
async def dense_retrieve(payload: DenseRetrieveRequest) -> DenseRetrieveResponse:
    return DenseRetrieveResponse(
        status="ok",
        results=_mock_dense_items(payload.query, payload.top_k),
    )


@qdrant_router.post("/evaluate_queries", response_model=EvaluateQueriesResponse)
async def evaluate_queries(payload: EvaluateQueriesRequest) -> EvaluateQueriesResponse:
    input_path = Path("cte_data") / payload.filename
    pq_any = cast(Any, pq)
    parquet_table_any = pq_any.read_table(input_path)
    raw_rows = cast(list[dict[str, object]], parquet_table_any.to_pylist())
    validated_rows = [EvaluateQueriesInputRow.model_validate(row) for row in raw_rows]

    labeled_rows: list[dict[str, int | float]] = []
    for query_id, row in enumerate(validated_rows):
        top_k = payload.top_k_item if row.type == "item" else payload.top_k_category
        results = _mock_dense_items(row.query, top_k)
        expected_nm_ids = set(row.nm_id)

        for index, item in enumerate(results):
            labeled_rows.append(
                {
                    "query_id": query_id,
                    "nm_id": item.nm_id,
                    "label": 1 if item.nm_id in expected_nm_ids else 0,
                    "relevance_score": item.relevance_score,
                    "token_overlap": round(max(0.0, 0.7 - index * 0.08), 6),
                    "tfidf_score": item.tfidf_score,
                }
            )

    output_filename = f"{input_path.stem}_labeled.parquet"
    output_path = input_path.with_name(output_filename)
    pa_any = cast(Any, pa)
    pq_any.write_table(pa_any.Table.from_pylist(labeled_rows), output_path)

    return EvaluateQueriesResponse(
        status="ok",
        filename=payload.filename,
        output_filename=output_filename,
        query_count=len(validated_rows),
        labeled_row_count=len(labeled_rows),
    )


@qdrant_router.post("/measure_metrics", response_model=MeasureMetricsResponse)
async def measure_metrics(payload: MeasureMetricsRequest) -> MeasureMetricsResponse:
    input_path = Path("cte_data") / payload.filename
    pq_any = cast(Any, pq)
    parquet_table_any = pq_any.read_table(input_path)
    raw_rows = cast(list[dict[str, object]], parquet_table_any.to_pylist())
    validated_rows = [EvaluateQueriesInputRow.model_validate(row) for row in raw_rows]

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
        results = _mock_dense_items(row.query, top_k)
        retrieved_nm_ids = [item.nm_id for item in results]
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

    output_filename = f"{input_path.stem}_metrics.parquet"
    output_path = input_path.with_name(output_filename)
    pa_any = cast(Any, pa)
    pq_any.write_table(pa_any.Table.from_pylist(metrics_rows), output_path)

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


def _routers() -> Iterable[APIRouter]:
    return (health_router, backend_router, qdrant_router)


app = FastAPI(
    title="TenderHack ML Mock Service",
    description="Deterministic local-only mock for backend compatibility tests.",
)

for router in _routers():
    app.include_router(router)
