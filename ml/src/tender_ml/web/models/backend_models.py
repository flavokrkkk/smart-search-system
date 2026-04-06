from pydantic import BaseModel, Field


class BasicQueryRequest(BaseModel):
    query: str = Field(min_length=1)
    top_k: int = Field(default=20, ge=1)
    customer_name: str | None = None
    customer_story: list[str] | None = Field(default=None, max_length=10)


class BasicQueryResponse(BaseModel):
    status: str
    results: list["BasicQueryResultItem"]


class BasicQueryScoreBreakdown(BaseModel):
    dense_retrieval_score: float
    tfidf_x_dense_score: float
    customer_name_similarity_score: float
    recent_buys_mean_similarity_score: float


class BasicQueryResultItem(BaseModel):
    nm_id: int
    score: float
    score_breakdown: BasicQueryScoreBreakdown


class SpellcheckQueryRequest(BaseModel):
    query: str = Field(min_length=1)


class SpellcheckQueryResponse(BaseModel):
    fixed: bool
    query: str
