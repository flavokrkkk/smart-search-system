from typing import Literal

from pydantic import BaseModel, Field


class UploadCtePath(BaseModel):
    filename: str
    collection_name: str = Field(min_length=1)


class UploadCteResponse(BaseModel):
    status: str
    filename: str
    collection_name: str
    inserted_count: int


class DenseRetrieveRequest(BaseModel):
    query: str = Field(min_length=1)
    top_k: int = Field(ge=1)


class DenseRetrieveItem(BaseModel):
    nm_id: int
    embedding_vector: list[float]
    relevance_score: float
    tfidf_score: float


class DenseRetrieveResponse(BaseModel):
    status: str
    results: list[DenseRetrieveItem]


class EvaluateQueriesRequest(BaseModel):
    filename: str
    top_k_category: int = Field(ge=1)
    top_k_item: int = Field(ge=1)


class EvaluateQueriesResponse(BaseModel):
    status: str
    filename: str
    output_filename: str
    query_count: int
    labeled_row_count: int


class MeasureMetricsRequest(BaseModel):
    filename: str
    top_k_category: int = Field(ge=1)
    top_k_item: int = Field(ge=1)


class MeasureMetricsResponse(BaseModel):
    status: str
    filename: str
    output_filename: str
    query_count: int
    average_recall_at_k_category: float
    average_precision_at_k_category: float
    mrr_item: float
    hit_at_k_item: float


class EvaluateQueriesInputRow(BaseModel):
    query: str = Field(min_length=1)
    type: Literal["item", "category"]
    nm_id: list[int] = Field(min_length=1)


class SetupCollectionRequest(BaseModel):
    vector_size: int = Field(gt=0)


class SetupCollectionResponse(BaseModel):
    status: str
    collection_name: str
    vector_size: int
