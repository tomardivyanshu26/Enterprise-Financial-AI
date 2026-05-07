from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.document import Document
from app.models.user import User
from app.schemas.dashboard import DashboardStats


class DashboardService:
    def stats(self, db: Session, user: User) -> DashboardStats:
        documents = db.query(Document).filter(Document.owner_id == user.id)
        return DashboardStats(
            documents=documents.count(),
            processed_documents=documents.filter(Document.status == "processed").count(),
            questions_asked=db.query(ChatMessage).filter(ChatMessage.owner_id == user.id, ChatMessage.role == "user").count(),
            total_chunks=sum(doc.chunk_count for doc in documents.all()),
        )


dashboard_service = DashboardService()
