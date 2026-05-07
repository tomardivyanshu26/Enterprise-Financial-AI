import json

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.limiter import limiter
from app.db.session import get_db
from app.models.chat import ChatMessage
from app.models.user import User
from app.schemas.chat import AskRequest, AskResponse, ChatMessageResponse, Citation, SummaryRequest, SummaryResponse
from app.services.chat_service import chat_service

router = APIRouter()


@router.post("/ask", response_model=AskResponse)
@limiter.limit("30/minute")
def ask(
    request: Request,
    payload: AskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AskResponse:
    answer, citations = chat_service.ask(
        db,
        current_user,
        payload.question,
        payload.document_ids,
        payload.top_k or settings.TOP_K_RESULTS,
    )
    return AskResponse(answer=answer, citations=citations)


@router.post("/summary", response_model=SummaryResponse)
@limiter.limit("12/minute")
def summarize(
    request: Request,
    payload: SummaryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SummaryResponse:
    answer, citations = chat_service.summarize(db, current_user, payload.summary_type, payload.document_ids)
    return SummaryResponse(summary_type=payload.summary_type, answer=answer, citations=citations)


@router.get("/history", response_model=list[ChatMessageResponse])
def history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ChatMessageResponse]:
    messages = chat_service.history(db, current_user)
    return [_serialize_message(message) for message in messages]


def _serialize_message(message: ChatMessage) -> ChatMessageResponse:
    citations = []
    if message.citations_json:
        citations = [Citation(**item) for item in json.loads(message.citations_json)]
    return ChatMessageResponse(
        id=message.id,
        role=message.role,
        content=message.content,
        citations=citations,
        created_at=message.created_at,
    )
