import json

from fastapi import HTTPException, status
from langchain_groq import ChatGroq
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.chat import ChatMessage
from app.models.document import Document
from app.models.user import User
from app.rag.pipeline import rag_pipeline
from app.schemas.chat import Citation


SUMMARY_PROMPTS = {
    "executive": "Create an executive summary with financial performance, strategy, and outlook.",
    "risk": "Summarize the material risk factors and uncertainty themes.",
    "revenue": "Extract revenue insights, segment trends, growth drivers, and margin commentary.",
    "kpi": "Extract key performance indicators, numeric metrics, and notable year-over-year changes.",
}


class ChatService:
    def _llm(self) -> ChatGroq:
        if not settings.GROQ_API_KEY:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="GROQ_API_KEY is not configured",
            )
        return ChatGroq(groq_api_key=settings.GROQ_API_KEY, model_name=settings.GROQ_MODEL, temperature=0.1)

    def _validate_documents(self, db: Session, user_id: int, document_ids: list[int] | None) -> None:
        if not document_ids:
            return
        count = (
            db.query(Document)
            .filter(Document.owner_id == user_id, Document.id.in_(document_ids), Document.status == "processed")
            .count()
        )
        if count != len(set(document_ids)):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="One or more documents are unavailable")

    def ask(
        self,
        db: Session,
        user: User,
        question: str,
        document_ids: list[int] | None,
        top_k: int,
    ) -> tuple[str, list[Citation]]:
        self._validate_documents(db, user.id, document_ids)
        retrieved = rag_pipeline.similarity_search(user.id, question, top_k, document_ids)
        if not retrieved:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No processed document context found")

        context_blocks = []
        citations: list[Citation] = []
        for doc, score in retrieved:
            metadata = doc.metadata
            excerpt = doc.page_content[:700].replace("\n", " ").strip()
            citations.append(
                Citation(
                    document_id=metadata.get("document_id"),
                    document_name=metadata.get("document_name", "Unknown document"),
                    page=metadata.get("page"),
                    chunk=metadata.get("chunk"),
                    excerpt=excerpt,
                    score=float(score),
                )
            )
            context_blocks.append(
                f"[{len(citations)}] {metadata.get('document_name')} page {metadata.get('page')}: {doc.page_content}"
            )

        history = (
            db.query(ChatMessage)
            .filter(ChatMessage.owner_id == user.id)
            .order_by(ChatMessage.created_at.desc())
            .limit(8)
            .all()
        )
        history_text = "\n".join(f"{item.role}: {item.content}" for item in reversed(history))
        prompt = f"""
You are FinSight AI, a precise enterprise financial analyst.
Answer only from the provided context. If the context is insufficient, say what is missing.
Use concise financial language. Include citation markers like [1] or [2] next to claims.

Conversation history:
{history_text}

Context:
{chr(10).join(context_blocks)}

Question: {question}
"""
        response = self._llm().invoke(prompt)
        answer = response.content if hasattr(response, "content") else str(response)

        db.add(ChatMessage(owner_id=user.id, role="user", content=question))
        db.add(
            ChatMessage(
                owner_id=user.id,
                role="assistant",
                content=answer,
                citations_json=json.dumps([citation.model_dump() for citation in citations]),
            )
        )
        db.commit()
        return answer, citations

    def summarize(
        self,
        db: Session,
        user: User,
        summary_type: str,
        document_ids: list[int] | None,
    ) -> tuple[str, list[Citation]]:
        question = SUMMARY_PROMPTS[summary_type]
        return self.ask(db, user, question, document_ids, settings.TOP_K_RESULTS)

    def history(self, db: Session, user: User) -> list[ChatMessage]:
        return (
            db.query(ChatMessage)
            .filter(ChatMessage.owner_id == user.id)
            .order_by(ChatMessage.created_at.asc())
            .limit(100)
            .all()
        )


chat_service = ChatService()
