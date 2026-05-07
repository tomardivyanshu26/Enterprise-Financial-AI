from pydantic import BaseModel


class DashboardStats(BaseModel):
    documents: int
    processed_documents: int
    questions_asked: int
    total_chunks: int
