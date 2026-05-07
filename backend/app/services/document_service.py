from datetime import datetime, timezone
from pathlib import Path

from fastapi import BackgroundTasks, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.document import Document
from app.models.user import User
from app.rag.pipeline import rag_pipeline
from app.utils.files import secure_pdf_filename


class DocumentService:
    async def upload_documents(
        self,
        db: Session,
        user: User,
        files: list[UploadFile],
        background_tasks: BackgroundTasks,
    ) -> list[Document]:
        created: list[Document] = []
        for file in files:
            if file.content_type != "application/pdf" and not file.filename.lower().endswith(".pdf"):
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only PDF uploads are allowed")

            filename = secure_pdf_filename(file.filename)
            user_dir = settings.UPLOAD_DIR / str(user.id)
            user_dir.mkdir(parents=True, exist_ok=True)
            file_path = user_dir / filename

            content = await file.read()
            max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
            if len(content) > max_bytes:
                raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="File too large")
            file_path.write_bytes(content)

            document = Document(
                owner_id=user.id,
                filename=filename,
                original_filename=file.filename,
                file_path=str(file_path),
                status="queued",
            )
            db.add(document)
            db.commit()
            db.refresh(document)
            background_tasks.add_task(self.process_document, document.id)
            created.append(document)
        return created

    def process_document(self, document_id: int) -> None:
        from app.db.session import SessionLocal

        db = SessionLocal()
        try:
            document = db.get(Document, document_id)
            if not document:
                return
            document.status = "processing"
            db.commit()

            page_count, chunk_count = rag_pipeline.ingest_pdf(
                user_id=document.owner_id,
                document_id=document.id,
                pdf_path=document.file_path,
                original_filename=document.original_filename,
            )
            document.page_count = page_count
            document.chunk_count = chunk_count
            document.status = "processed"
            document.processed_at = datetime.now(timezone.utc)
            db.commit()
        except Exception as exc:
            if "document" in locals() and document:
                document.status = "failed"
                document.error_message = str(exc)
                db.commit()
        finally:
            db.close()

    def list_documents(self, db: Session, user: User) -> list[Document]:
        return (
            db.query(Document)
            .filter(Document.owner_id == user.id)
            .order_by(Document.created_at.desc())
            .all()
        )


document_service = DocumentService()
