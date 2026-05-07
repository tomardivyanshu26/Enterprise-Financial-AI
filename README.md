# FinSight AI

FinSight AI is a full-stack Enterprise Financial AI Assistant for uploading financial PDFs and querying them with citation-aware Retrieval-Augmented Generation.

The system uses FastAPI, React, TypeScript, Tailwind CSS, LangChain, FAISS, HuggingFace embeddings, and Groq. It is structured like a deployable SaaS application with authentication, document ingestion, semantic retrieval, chat history, summaries, dashboard metrics, Docker support, and environment-based configuration.

## Architecture

```mermaid
flowchart LR
  U["User"] --> FE["React + TypeScript UI"]
  FE --> API["FastAPI REST API"]
  API --> AUTH["JWT Auth"]
  API --> DB["SQLite / PostgreSQL"]
  API --> UP["Secure PDF Uploads"]
  UP --> PARSE["PyPDF Loader"]
  PARSE --> SPLIT["Recursive Chunking"]
  SPLIT --> EMB["HuggingFace Embeddings"]
  EMB --> FAISS["FAISS Vector Store"]
  API --> RET["Semantic Retriever"]
  RET --> GROQ["Groq LLM"]
  GROQ --> API
  API --> FE
```

## Features

- JWT registration and login with hashed passwords
- Multi-PDF upload with drag and drop progress
- Background PDF processing and chunk indexing
- FAISS vector search with `sentence-transformers/all-MiniLM-L6-v2`
- Groq-backed financial analyst answers
- Citation metadata with document, page, chunk, and excerpts
- Financial summaries for executive, risk, revenue, and KPI views
- Chat history and conversational context
- Dashboard metrics and document status tracking
- Light and dark enterprise dashboard UI
- Docker and docker-compose deployment

## Project Structure

```text
backend/
  app/
    api/v1/routes/       REST route modules
    core/                settings, security, rate limiting
    db/                  SQLAlchemy session setup
    models/              ORM models
    rag/                 PDF ingestion and FAISS retrieval
    schemas/             Pydantic request/response contracts
    services/            business logic
    utils/               file helpers
    main.py
frontend/
  src/
    components/          reusable UI, chat, dashboard, documents
    context/             auth context
    hooks/               theme hook
    layouts/             authenticated shell
    pages/               application pages
    services/            axios client and types
    utils/
```

## Environment

Create `.env` in the repo root:

```bash
GROQ_API_KEY=your-groq-api-key
SECRET_KEY=use-a-long-random-production-secret
DATABASE_URL=sqlite:///./finsight.db
BACKEND_CORS_ORIGINS=http://localhost:5173,http://localhost:3000
GROQ_MODEL=llama-3.3-70b-versatile
```

Do not commit real API keys. The value you provided should live only in your local `.env`.

## Local Development

Use Python 3.11 for the backend. Python 3.13 is not recommended for this stack because native AI dependencies such as FAISS, Torch, and sentence-transformers may not publish compatible wheels immediately.

Backend:

```bash
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000
```

If you already created a broken virtual environment, delete `.venv` and recreate it with Python 3.11:

```bash
Remove-Item -Recurse -Force .venv
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
```

If `py -3.11` is not available, Python 3.11 is not installed. Install it with one of these options:

```bash
winget install Python.Python.3.11
```

Or install Python 3.11 from python.org, then reopen PowerShell and confirm:

```bash
py -0
py -3.11 --version
```

If PowerShell blocks activation scripts, run this once for the current user:

```bash
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Alternative for Python 3.13 only:

```bash
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m ensurepip --upgrade
python -m pip install --upgrade pip setuptools wheel
pip install -r requirements.txt
```

This may still fail if native wheels are unavailable for Python 3.13.

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Docker

```bash
docker compose up --build
```

Frontend: `http://localhost:5173`  
Backend health: `http://localhost:8000/health`  
OpenAPI docs: `http://localhost:8000/docs`

## API Documentation

Base URL: `/api/v1`

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Create a user account |
| `POST` | `/auth/login` | Get JWT bearer token |
| `GET` | `/auth/me` | Fetch current user |
| `POST` | `/documents/upload` | Upload one or more PDFs |
| `GET` | `/documents` | List uploaded documents |
| `POST` | `/chat/ask` | Ask a retrieval-grounded question |
| `POST` | `/chat/summary` | Generate financial summary |
| `GET` | `/chat/history` | Fetch chat history |
| `GET` | `/dashboard/stats` | Fetch workspace metrics |

Example ask request:

```json
{
  "question": "What were the main revenue growth drivers?",
  "document_ids": [1, 2],
  "top_k": 6
}
```

## Deployment Notes

Render or Railway:

1. Create a backend service from `backend/Dockerfile`.
2. Add `GROQ_API_KEY`, `SECRET_KEY`, `DATABASE_URL`, `BACKEND_CORS_ORIGINS`, and `GROQ_MODEL`.
3. Mount persistent disks for `/app/uploads` and `/app/vectorstores`.
4. Create a frontend static service from `frontend/Dockerfile`.
5. Set `VITE_API_BASE_URL` to the deployed backend URL plus `/api/v1`.

AWS:

1. Push images to ECR.
2. Run backend on ECS/Fargate with an EFS mount for uploads and vector stores.
3. Serve frontend via ECS nginx or S3 + CloudFront.
4. Use RDS PostgreSQL for production persistence.
5. Store secrets in AWS Secrets Manager.

## Production Hardening Checklist

- Replace SQLite with PostgreSQL for multi-instance deployments.
- Move files to S3 or a private object store.
- Store FAISS indexes on durable shared storage or migrate to a managed vector database.
- Add Alembic migrations.
- Add background workers such as Celery/RQ for heavy ingestion.
- Add observability with OpenTelemetry, structured logs, and request IDs.
- Add tenant and role-based access controls for enterprise teams.

## Current Groq Model

The default model is `llama-3.3-70b-versatile`, which Groq lists as a production model in its supported models documentation: [Groq Supported Models](https://console.groq.com/docs/models).
