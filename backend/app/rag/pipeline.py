from __future__ import annotations

from pathlib import Path

from langchain.schema import Document as LCDocument
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

from app.core.config import settings


class FinancialRagPipeline:
    def __init__(self) -> None:
        self._embeddings: HuggingFaceEmbeddings | None = None
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP,
            separators=["\n\n", "\n", ".", " ", ""],
        )

    @property
    def embeddings(self) -> HuggingFaceEmbeddings:
        if self._embeddings is None:
            self._embeddings = HuggingFaceEmbeddings(model_name=settings.EMBEDDING_MODEL)
        return self._embeddings

    def _index_path(self, user_id: int) -> Path:
        return settings.VECTORSTORE_DIR / f"user_{user_id}"

    def load_vectorstore(self, user_id: int) -> FAISS | None:
        path = self._index_path(user_id)
        if not path.exists():
            return None
        return FAISS.load_local(
            str(path),
            self.embeddings,
            allow_dangerous_deserialization=True,
        )

    def ingest_pdf(self, user_id: int, document_id: int, pdf_path: str, original_filename: str) -> tuple[int, int]:
        loader = PyPDFLoader(pdf_path)
        pages = loader.load()
        chunks = self.splitter.split_documents(pages)

        enriched: list[LCDocument] = []
        for chunk_index, chunk in enumerate(chunks):
            page = int(chunk.metadata.get("page", 0)) + 1
            chunk.metadata.update(
                {
                    "user_id": user_id,
                    "document_id": document_id,
                    "document_name": original_filename,
                    "page": page,
                    "chunk": chunk_index,
                    "source": pdf_path,
                }
            )
            enriched.append(chunk)

        existing = self.load_vectorstore(user_id)
        if existing:
            existing.add_documents(enriched)
            vectorstore = existing
        else:
            vectorstore = FAISS.from_documents(enriched, self.embeddings)

        vectorstore.save_local(str(self._index_path(user_id)))
        return len(pages), len(enriched)

    def similarity_search(
        self,
        user_id: int,
        query: str,
        top_k: int,
        document_ids: list[int] | None = None,
    ) -> list[tuple[LCDocument, float]]:
        vectorstore = self.load_vectorstore(user_id)
        if not vectorstore:
            return []

        results = vectorstore.similarity_search_with_score(query, k=max(top_k * 4, top_k))
        if document_ids:
            allowed = set(document_ids)
            results = [(doc, score) for doc, score in results if doc.metadata.get("document_id") in allowed]
        return results[:top_k]


rag_pipeline = FinancialRagPipeline()
