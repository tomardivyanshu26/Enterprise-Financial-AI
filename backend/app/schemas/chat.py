from datetime import datetime
from pydantic import BaseModel, Field


class Citation(BaseModel):
    document_id: int | None = None
    document_name: str
    page: int | None = None
    chunk: int | None = None
    excerpt: str
    score: float | None = None


class AskRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    document_ids: list[int] | None = None
    top_k: int | None = Field(default=None, ge=1, le=12)


class AskResponse(BaseModel):
    answer: str
    citations: list[Citation]


class ChatMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    citations: list[Citation] = []
    created_at: datetime


class SummaryRequest(BaseModel):
    document_ids: list[int] | None = None
    summary_type: str = Field(default="executive", pattern="^(executive|risk|revenue|kpi)$")


class SummaryResponse(BaseModel):
    summary_type: str
    answer: str
    citations: list[Citation]
