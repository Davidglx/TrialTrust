import math
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

Mode = Literal["bm25", "semantic", "hybrid", "learned"]


class Document(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=500)
    text: str = Field(max_length=30000)


class RankRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    query: str = Field(min_length=1, max_length=2000)
    documents: list[Document] = Field(min_length=1, max_length=100)
    mode: Mode | Literal["auto"] = "hybrid"
    top_k: int = Field(default=20, ge=1, le=100)

    @field_validator("query")
    @classmethod
    def meaningful_query(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("query must contain text")
        return value

    @model_validator(mode="after")
    def bounded_unique_documents(self):
        if len({doc.id for doc in self.documents}) != len(self.documents):
            raise ValueError("document identifiers must be unique")
        if sum(len(doc.text) + len(doc.title) for doc in self.documents) > 300000:
            raise ValueError("document collection is too large")
        return self


class RankedDocument(BaseModel):
    id: str
    rank: int
    score: float
    bm25_score: float
    semantic_score: float | None

    @field_validator("score", "bm25_score", "semantic_score")
    @classmethod
    def finite_scores(cls, value):
        if value is not None and not math.isfinite(value):
            raise ValueError("non-finite score")
        return value


class RankResponse(BaseModel):
    version: Literal["1"] = "1"
    mode: Mode
    corpus_digest: str
    model_revisions: dict[str, str]
    ranking: list[RankedDocument]
    scope: Literal["supplied_candidates"] = "supplied_candidates"
    requires_human_review: Literal[True] = True
