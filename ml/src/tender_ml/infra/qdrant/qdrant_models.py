from collections.abc import Sequence

from pydantic import BaseModel, ConfigDict, Field


class QdrantVectorRecord(BaseModel):
    model_config = ConfigDict(frozen=True)

    nm_id: int
    vector: Sequence[float] = Field(min_length=1)


class QdrantSearchResultPayload(BaseModel):
    model_config = ConfigDict(strict=True)

    nm_id: int


class QdrantSearchMatch(BaseModel):
    model_config = ConfigDict(frozen=True)

    nm_id: int
    score: float


class QdrantDenseSearchMatch(BaseModel):
    model_config = ConfigDict(frozen=True)

    nm_id: int
    embedding_vector: list[float]
    relevance_score: float
