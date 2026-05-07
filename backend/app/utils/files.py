import re
from pathlib import Path
from uuid import uuid4


def secure_pdf_filename(filename: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_.-]", "_", Path(filename).name)
    if not cleaned.lower().endswith(".pdf"):
        raise ValueError("Only PDF files are supported")
    return f"{uuid4().hex}_{cleaned}"
