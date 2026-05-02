# MeetMind — AI Meeting Intelligence Platform
### Product Requirements Document (Agent-Ready Edition)

> **Purpose:** This document is the single source of truth for building MeetMind end-to-end. Every section is written so that an AI coding agent (or a developer) can implement each component without ambiguity. Follow sections in order.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Folder Structure](#3-folder-structure)
4. [Environment Configuration](#4-environment-configuration)
5. [Database Design](#5-database-design)
6. [API Design](#6-api-design)
7. [Authentication System](#7-authentication-system)
8. [File Upload & Storage](#8-file-upload--storage)
9. [Celery Worker Pipeline](#9-celery-worker-pipeline)
10. [Whisper Transcription Service](#10-whisper-transcription-service)
11. [AI Summarization Service](#11-ai-summarization-service)
12. [RAG Pipeline (Embeddings + Search)](#12-rag-pipeline-embeddings--search)
13. [Meeting Chat Endpoint](#13-meeting-chat-endpoint)
14. [Error Handling Strategy](#14-error-handling-strategy)
15. [Logging](#15-logging)
16. [Docker & Deployment](#16-docker--deployment)
17. [Testing Strategy](#17-testing-strategy)
18. [Implementation Roadmap](#18-implementation-roadmap)
19. [Common Pitfalls](#19-common-pitfalls)

---

## 1. Project Overview

### 1.1 Problem Statement
Meetings produce high-value information that is almost always lost. Audio/video recordings sit unreviewed, transcripts (when they exist) are not searchable, and action items are never extracted systematically.

### 1.2 What MeetMind Does
MeetMind is a **backend-first AI system** that:
- Accepts raw meeting recordings (`.mp3`, `.wav`, `.mp4`)
- Transcribes them using OpenAI Whisper
- Summarizes content and extracts action items via an LLM
- Stores chunked embeddings for semantic retrieval
- Exposes a `/chat` endpoint to query past meetings in natural language

### 1.3 MVP Scope (In)
- User registration + JWT auth
- File upload with async processing queue
- Whisper-based transcription
- LLM-based summarization + action item extraction
- Embedding + vector storage for RAG
- Semantic search endpoint
- Meeting chat endpoint
- Dockerized deployment

### 1.4 MVP Scope (Out)
- No frontend UI (API-only)
- No real-time transcription
- No multi-tenant / enterprise features
- No calendar or Slack integrations
- No speaker diarization

---

## 2. Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Web Framework | **FastAPI** | Async-native, automatic OpenAPI docs |
| Task Queue | **Celery 5.x** | Distributed background task processing |
| Message Broker | **Redis 7** | Celery broker + result backend + cache |
| Database | **PostgreSQL 15** | Relational metadata storage |
| ORM | **SQLAlchemy 2.0 (async)** | Async session support |
| Migrations | **Alembic** | DB version control |
| Transcription | **OpenAI Whisper (local, `base` model)** | Offline, no API cost |
| LLM | **OpenAI GPT-4o-mini** (or Ollama for local) | Summarization + chat |
| Embeddings | **`sentence-transformers/all-MiniLM-L6-v2`** | Fast, lightweight, local |
| Vector Store | **pgvector (PostgreSQL extension)** | Keeps stack minimal |
| Auth | **JWT (python-jose) + bcrypt (passlib)** | Standard, stateless |
| File Storage | **Local disk (MVP) → S3-compatible (future)** | Simple, swappable |
| Containerization | **Docker + Docker Compose** | Reproducible environment |
| Testing | **pytest + httpx** | Async-compatible test client |
| Config | **pydantic-settings** | Type-safe env config |

---

## 3. Folder Structure

```
meetmind/
├── app/
│   ├── main.py                  # FastAPI app factory, lifespan, router registration
│   ├── config.py                # Pydantic settings (reads from .env)
│   ├── dependencies.py          # Shared FastAPI dependencies (get_db, get_current_user)
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── auth.py              # /auth/register, /auth/login
│   │   ├── meetings.py          # /meetings CRUD + upload
│   │   └── ai.py                # /meetings/{id}/summarize, /chat, /transcript
│   │
│   ├── models/                  # SQLAlchemy ORM models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── meeting.py
│   │   ├── transcript.py
│   │   ├── summary.py
│   │   └── embedding.py
│   │
│   ├── schemas/                 # Pydantic request/response schemas
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── meeting.py
│   │   └── ai.py
│   │
│   ├── services/                # Business logic layer
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── meeting_service.py
│   │   ├── transcription_service.py
│   │   ├── summarization_service.py
│   │   ├── embedding_service.py
│   │   └── search_service.py
│   │
│   ├── workers/
│   │   ├── __init__.py
│   │   ├── celery_app.py        # Celery app instance
│   │   └── tasks.py             # Celery task definitions
│   │
│   ├── db/
│   │   ├── __init__.py
│   │   ├── session.py           # Async engine + session factory
│   │   └── base.py              # Declarative base
│   │
│   └── utils/
│       ├── __init__.py
│       ├── file_utils.py        # Save, delete, extract audio
│       ├── security.py          # Password hash, JWT encode/decode
│       └── chunking.py          # Text chunking for RAG
│
├── alembic/
│   ├── env.py
│   └── versions/
│
├── tests/
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_meetings.py
│   └── test_ai.py
│
├── uploads/                     # Local file storage (gitignored)
├── .env                         # Environment variables (gitignored)
├── .env.example                 # Template for .env
├── alembic.ini
├── docker-compose.yml
├── Dockerfile
└── requirements.txt
```

---

## 4. Environment Configuration

### 4.1 `.env.example`
```env
# App
APP_ENV=development
SECRET_KEY=your-secret-key-here-min-32-chars
ACCESS_TOKEN_EXPIRE_MINUTES=60

# PostgreSQL
DATABASE_URL=postgresql+asyncpg://meetmind:meetmind@db:5432/meetmind

# Redis
REDIS_URL=redis://redis:6379/0

# OpenAI (set to empty string if using local Ollama)
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Whisper
WHISPER_MODEL_SIZE=base        # tiny | base | small | medium | large

# Storage
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE_MB=500

# Embeddings
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
CHUNK_SIZE=512                 # tokens per chunk
CHUNK_OVERLAP=50               # overlapping tokens
TOP_K_RESULTS=5                # number of chunks to retrieve for RAG
```

### 4.2 `app/config.py`
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_ENV: str = "development"
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    DATABASE_URL: str
    REDIS_URL: str

    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    WHISPER_MODEL_SIZE: str = "base"

    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE_MB: int = 500

    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 50
    TOP_K_RESULTS: int = 5

    class Config:
        env_file = ".env"

settings = Settings()
```

---

## 5. Database Design

### 5.1 Enable pgvector
Run this once in PostgreSQL before migrations:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 5.2 ORM Models

#### `models/user.py`
```python
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base

class User(Base):
    __tablename__ = "users"

    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email         = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    created_at    = Column(DateTime, default=datetime.utcnow)
```

#### `models/meeting.py`
```python
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
import enum
from app.db.base import Base

class MeetingStatus(str, enum.Enum):
    uploaded   = "uploaded"
    processing = "processing"
    completed  = "completed"
    failed     = "failed"

class Meeting(Base):
    __tablename__ = "meetings"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id    = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    title      = Column(String, nullable=True)
    file_path  = Column(String, nullable=False)
    file_type  = Column(String, nullable=False)   # mp3 | wav | mp4
    status     = Column(Enum(MeetingStatus), default=MeetingStatus.uploaded)
    error_msg  = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

#### `models/transcript.py`
```python
import uuid
from sqlalchemy import Column, Text, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
from app.db.base import Base

class Transcript(Base):
    __tablename__ = "transcripts"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    meeting_id = Column(UUID(as_uuid=True), ForeignKey("meetings.id"), unique=True)
    content    = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
```

#### `models/summary.py`
```python
import uuid
from sqlalchemy import Column, Text, ForeignKey, DateTime, JSON
from sqlalchemy.dialects.postgresql import UUID
from datetime import datetime
from app.db.base import Base

class Summary(Base):
    __tablename__ = "summaries"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    meeting_id   = Column(UUID(as_uuid=True), ForeignKey("meetings.id"), unique=True)
    summary      = Column(Text, nullable=False)
    action_items = Column(JSON, default=list)    # list of strings
    key_decisions= Column(JSON, default=list)    # list of strings
    created_at   = Column(DateTime, default=datetime.utcnow)
```

#### `models/embedding.py`
```python
import uuid
from sqlalchemy import Column, Integer, Text, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from pgvector.sqlalchemy import Vector
from datetime import datetime
from app.db.base import Base

EMBEDDING_DIM = 384   # all-MiniLM-L6-v2 output dimension

class Embedding(Base):
    __tablename__ = "embeddings"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    meeting_id = Column(UUID(as_uuid=True), ForeignKey("meetings.id"), nullable=False, index=True)
    chunk_index= Column(Integer, nullable=False)
    chunk_text = Column(Text, nullable=False)
    vector     = Column(Vector(EMBEDDING_DIM), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
```

### 5.3 pgvector Index (add in Alembic migration)
```sql
CREATE INDEX ON embeddings USING ivfflat (vector vector_cosine_ops)
WITH (lists = 100);
```

---

## 6. API Design

### Full Endpoint Reference

| Method | Path | Auth Required | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Create new user account |
| POST | `/auth/login` | No | Login, get JWT token |
| POST | `/meetings/upload` | Yes | Upload audio/video file |
| GET | `/meetings` | Yes | List all user's meetings |
| GET | `/meetings/{id}` | Yes | Get single meeting details |
| DELETE | `/meetings/{id}` | Yes | Delete meeting + all related data |
| GET | `/meetings/{id}/transcript` | Yes | Get meeting transcript |
| POST | `/meetings/{id}/summarize` | Yes | Trigger summarization (if not done) |
| GET | `/meetings/{id}/summary` | Yes | Get summary + action items |
| POST | `/search` | Yes | Semantic search across all user meetings |
| POST | `/chat` | Yes | Chat with a specific meeting's content |

### 6.1 Request/Response Schemas

#### Auth Schemas (`schemas/auth.py`)
```python
from pydantic import BaseModel, EmailStr

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str          # min 8 chars (validate with validator)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
```

#### Meeting Schemas (`schemas/meeting.py`)
```python
from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from enum import Enum

class MeetingStatus(str, Enum):
    uploaded   = "uploaded"
    processing = "processing"
    completed  = "completed"
    failed     = "failed"

class MeetingOut(BaseModel):
    id:         UUID
    title:      str | None
    file_type:  str
    status:     MeetingStatus
    created_at: datetime

    class Config:
        from_attributes = True

class TranscriptOut(BaseModel):
    meeting_id: UUID
    content:    str

class SummaryOut(BaseModel):
    meeting_id:   UUID
    summary:      str
    action_items: list[str]
    key_decisions:list[str]
```

#### AI Schemas (`schemas/ai.py`)
```python
from pydantic import BaseModel
from uuid import UUID

class SearchRequest(BaseModel):
    query:      str
    meeting_id: UUID | None = None   # optional: scope to a specific meeting

class SearchResult(BaseModel):
    meeting_id:  UUID
    chunk_text:  str
    score:       float

class SearchResponse(BaseModel):
    results: list[SearchResult]

class ChatRequest(BaseModel):
    meeting_id: UUID
    question:   str

class ChatResponse(BaseModel):
    answer:  str
    sources: list[str]   # chunk_text snippets used as context
```

---

## 7. Authentication System

### 7.1 Password Hashing (`utils/security.py`)
```python
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
from app.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    except JWTError:
        return None
```

### 7.2 Auth Dependency (`dependencies.py`)
```python
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from app.utils.security import decode_token
from app.db.session import get_db
from app.models.user import User
from sqlalchemy import select

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> User:
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    result = await db.execute(select(User).where(User.id == payload["sub"]))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user
```

### 7.3 Auth Router (`api/auth.py`)
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse
from app.utils.security import hash_password, verify_password, create_access_token
from sqlalchemy import select

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/register", status_code=201)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == body.email))
    if result.scalar_one_or_none():
        raise HTTPException(400, "Email already registered")
    user = User(email=body.email, password_hash=hash_password(body.password))
    db.add(user)
    await db.commit()
    return {"message": "User created"}

@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token)
```

---

## 8. File Upload & Storage

### 8.1 File Utils (`utils/file_utils.py`)
```python
import os, uuid, shutil
from fastapi import UploadFile, HTTPException
from app.config import settings

ALLOWED_TYPES = {"audio/mpeg", "audio/wav", "video/mp4", "audio/mp4"}
ALLOWED_EXTENSIONS = {".mp3", ".wav", ".mp4"}

def validate_file(file: UploadFile):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"Unsupported file type: {ext}")

def save_upload(file: UploadFile, user_id: str) -> str:
    """Saves file to disk, returns relative file path."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    filename = f"{uuid.uuid4()}{os.path.splitext(file.filename)[1]}"
    dest = os.path.join(settings.UPLOAD_DIR, str(user_id), filename)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return dest

def extract_audio_from_video(video_path: str) -> str:
    """Extracts .wav from .mp4 using ffmpeg. Returns path to .wav."""
    import subprocess
    audio_path = video_path.replace(".mp4", "_extracted.wav")
    subprocess.run(
        ["ffmpeg", "-i", video_path, "-vn", "-acodec", "pcm_s16le",
         "-ar", "16000", "-ac", "1", audio_path],
        check=True, capture_output=True
    )
    return audio_path

def delete_file(path: str):
    if os.path.exists(path):
        os.remove(path)
```

### 8.2 Upload Endpoint (`api/meetings.py`)
```python
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.models.user import User
from app.models.meeting import Meeting, MeetingStatus
from app.schemas.meeting import MeetingOut
from app.dependencies import get_current_user
from app.utils.file_utils import validate_file, save_upload
from app.workers.tasks import process_meeting_task

router = APIRouter(prefix="/meetings", tags=["Meetings"])

@router.post("/upload", response_model=MeetingOut, status_code=202)
async def upload_meeting(
    file: UploadFile = File(...),
    title: str = None,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    validate_file(file)
    file_path = save_upload(file, str(user.id))
    ext = file_path.split(".")[-1]

    meeting = Meeting(
        user_id=user.id,
        title=title or file.filename,
        file_path=file_path,
        file_type=ext,
        status=MeetingStatus.uploaded
    )
    db.add(meeting)
    await db.commit()
    await db.refresh(meeting)

    # Dispatch async task
    process_meeting_task.delay(str(meeting.id))

    return meeting
```

> **Agent Note:** Use `Depends(get_db)` for all DB operations. Never call `db.commit()` in the task — use a fresh sync session there (Celery tasks are not async by default).

---

## 9. Celery Worker Pipeline

### 9.1 Celery App (`workers/celery_app.py`)
```python
from celery import Celery
from app.config import settings

celery_app = Celery(
    "meetmind",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["app.workers.tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_track_started=True,
    worker_prefetch_multiplier=1,    # process one task at a time per worker
    task_acks_late=True,             # ack only after success (retry on crash)
)
```

### 9.2 Task Definitions (`workers/tasks.py`)
```python
from app.workers.celery_app import celery_app
from app.db.session import SyncSessionLocal      # use sync session in Celery
from app.models.meeting import Meeting, MeetingStatus
from app.services.transcription_service import transcribe_audio
from app.services.summarization_service import summarize_transcript
from app.services.embedding_service import embed_transcript
from app.utils.file_utils import extract_audio_from_video
import logging

logger = logging.getLogger(__name__)

@celery_app.task(bind=True, max_retries=3, default_retry_delay=30)
def process_meeting_task(self, meeting_id: str):
    db = SyncSessionLocal()
    try:
        meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
        if not meeting:
            logger.error(f"Meeting {meeting_id} not found")
            return

        # Step 1: Mark as processing
        meeting.status = MeetingStatus.processing
        db.commit()

        # Step 2: Extract audio if video
        audio_path = meeting.file_path
        if meeting.file_type == "mp4":
            audio_path = extract_audio_from_video(meeting.file_path)

        # Step 3: Transcribe
        transcript_text = transcribe_audio(audio_path)
        transcription_service.save_transcript(db, meeting_id, transcript_text)

        # Step 4: Summarize
        summary_data = summarize_transcript(transcript_text)
        summarization_service.save_summary(db, meeting_id, summary_data)

        # Step 5: Embed
        embed_transcript(db, meeting_id, transcript_text)

        # Step 6: Mark complete
        meeting.status = MeetingStatus.completed
        db.commit()
        logger.info(f"Meeting {meeting_id} processed successfully")

    except Exception as exc:
        meeting.status = MeetingStatus.failed
        meeting.error_msg = str(exc)
        db.commit()
        logger.error(f"Meeting {meeting_id} failed: {exc}")
        raise self.retry(exc=exc)

    finally:
        db.close()
```

### 9.3 State Machine
```
uploaded → processing → completed
                      → failed (auto-retry up to 3x)
```

---

## 10. Whisper Transcription Service

### `services/transcription_service.py`
```python
import whisper
from app.config import settings

# Load model once at module level (expensive operation)
_model = None

def get_whisper_model():
    global _model
    if _model is None:
        _model = whisper.load_model(settings.WHISPER_MODEL_SIZE)
    return _model

def transcribe_audio(audio_path: str) -> str:
    """
    Transcribes an audio file using Whisper.
    Returns plain text transcript.
    """
    model = get_whisper_model()
    result = model.transcribe(audio_path, fp16=False, language="en")
    return result["text"].strip()

def save_transcript(db, meeting_id: str, content: str):
    from app.models.transcript import Transcript
    transcript = Transcript(meeting_id=meeting_id, content=content)
    db.add(transcript)
    db.commit()
```

**Whisper Model Size Guide:**

| Model | VRAM | Speed | Accuracy |
|---|---|---|---|
| `tiny` | ~1GB | Very fast | Low |
| `base` | ~1GB | Fast | Good (recommended for MVP) |
| `small` | ~2GB | Moderate | Better |
| `medium` | ~5GB | Slow | High |
| `large` | ~10GB | Very slow | Best |

---

## 11. AI Summarization Service

### `services/summarization_service.py`
```python
from openai import OpenAI
from app.config import settings
import json

client = OpenAI(api_key=settings.OPENAI_API_KEY)

SYSTEM_PROMPT = """You are an expert meeting analyst. Given a meeting transcript, 
you must return a JSON object with exactly these keys:
- "summary": A 3-5 sentence summary of the meeting.
- "action_items": A list of strings. Each item is a specific, assigned task from the meeting.
- "key_decisions": A list of strings. Each item is a key decision made in the meeting.

Respond ONLY with valid JSON. No markdown, no preamble."""

def summarize_transcript(transcript: str) -> dict:
    """
    Returns dict with keys: summary, action_items, key_decisions
    """
    # Truncate if too long (GPT-4o-mini context: 128k tokens)
    truncated = transcript[:12000]

    response = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Transcript:\n{truncated}"}
        ],
        temperature=0.2,
        response_format={"type": "json_object"}
    )

    raw = response.choices[0].message.content
    return json.loads(raw)

def save_summary(db, meeting_id: str, data: dict):
    from app.models.summary import Summary
    summary = Summary(
        meeting_id=meeting_id,
        summary=data.get("summary", ""),
        action_items=data.get("action_items", []),
        key_decisions=data.get("key_decisions", [])
    )
    db.add(summary)
    db.commit()
```

---

## 12. RAG Pipeline (Embeddings + Search)

### 12.1 Chunking (`utils/chunking.py`)
```python
from app.config import settings

def chunk_text(text: str) -> list[str]:
    """
    Splits text into overlapping chunks of ~CHUNK_SIZE characters.
    """
    words = text.split()
    chunks = []
    step = settings.CHUNK_SIZE - settings.CHUNK_OVERLAP
    for i in range(0, len(words), step):
        chunk = " ".join(words[i: i + settings.CHUNK_SIZE])
        if chunk:
            chunks.append(chunk)
    return chunks
```

### 12.2 Embedding Service (`services/embedding_service.py`)
```python
from sentence_transformers import SentenceTransformer
from app.config import settings
from app.utils.chunking import chunk_text
from app.models.embedding import Embedding

_encoder = None

def get_encoder():
    global _encoder
    if _encoder is None:
        _encoder = SentenceTransformer(settings.EMBEDDING_MODEL)
    return _encoder

def embed_transcript(db, meeting_id: str, transcript: str):
    encoder = get_encoder()
    chunks = chunk_text(transcript)
    vectors = encoder.encode(chunks, show_progress_bar=False).tolist()

    for idx, (chunk, vector) in enumerate(zip(chunks, vectors)):
        emb = Embedding(
            meeting_id=meeting_id,
            chunk_index=idx,
            chunk_text=chunk,
            vector=vector
        )
        db.add(emb)

    db.commit()

def embed_query(query: str) -> list[float]:
    return get_encoder().encode([query])[0].tolist()
```

### 12.3 Search Service (`services/search_service.py`)
```python
from sqlalchemy import text
from app.config import settings
from app.services.embedding_service import embed_query

def semantic_search(db, query: str, user_id: str, meeting_id: str = None) -> list[dict]:
    """
    Returns top-K most semantically similar chunks for a user's meetings.
    Optionally scoped to a specific meeting_id.
    """
    q_vector = embed_query(query)
    
    # Build filter clause
    filter_clause = "m.user_id = :user_id"
    params = {"user_id": user_id, "query_vector": str(q_vector), "top_k": settings.TOP_K_RESULTS}
    if meeting_id:
        filter_clause += " AND e.meeting_id = :meeting_id"
        params["meeting_id"] = meeting_id

    sql = text(f"""
        SELECT 
            e.meeting_id,
            e.chunk_text,
            1 - (e.vector <=> CAST(:query_vector AS vector)) AS score
        FROM embeddings e
        JOIN meetings m ON m.id = e.meeting_id
        WHERE {filter_clause}
        ORDER BY e.vector <=> CAST(:query_vector AS vector)
        LIMIT :top_k
    """)

    results = db.execute(sql, params).fetchall()
    return [{"meeting_id": str(r.meeting_id), "chunk_text": r.chunk_text, "score": float(r.score)} for r in results]
```

---

## 13. Meeting Chat Endpoint

### `api/ai.py` — `/chat`
```python
@router.post("/chat", response_model=ChatResponse)
async def chat_with_meeting(
    body: ChatRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user)
):
    # 1. Validate meeting belongs to user
    meeting = await get_user_meeting(db, body.meeting_id, user.id)
    if not meeting:
        raise HTTPException(404, "Meeting not found")
    if meeting.status != MeetingStatus.completed:
        raise HTTPException(400, "Meeting is still being processed")

    # 2. Semantic search for relevant chunks
    chunks = search_service.semantic_search(db, body.question, str(user.id), str(body.meeting_id))
    if not chunks:
        return ChatResponse(answer="No relevant content found for your question.", sources=[])

    context = "\n\n".join([c["chunk_text"] for c in chunks])
    sources = [c["chunk_text"][:200] + "..." for c in chunks]

    # 3. LLM call with retrieved context
    prompt = f"""You are an assistant that answers questions about a meeting.
Use ONLY the context below. If the answer is not in the context, say "I don't know".

Context:
{context}

Question: {body.question}
Answer:"""

    response = openai_client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
        max_tokens=500
    )

    return ChatResponse(
        answer=response.choices[0].message.content.strip(),
        sources=sources
    )
```

---

## 14. Error Handling Strategy

### 14.1 Global Exception Handler (`main.py`)
```python
from fastapi import Request
from fastapi.responses import JSONResponse

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
```

### 14.2 Worker Error States
- On any exception in `process_meeting_task`, set `meeting.status = "failed"` and store `meeting.error_msg`
- Celery auto-retries up to 3 times with 30s delay
- After max retries, the task moves to the dead-letter queue (monitor via Flower)

### 14.3 HTTP Error Standards

| Status | Situation |
|---|---|
| 400 | Bad request (invalid file type, bad input) |
| 401 | Missing or invalid JWT |
| 403 | Valid JWT but not authorized for resource |
| 404 | Resource not found |
| 409 | Conflict (e.g., duplicate email) |
| 422 | Pydantic validation error (FastAPI default) |
| 500 | Unhandled server error |

---

## 15. Logging

### `main.py` — Logging Setup
```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("meetmind.log")
    ]
)
logger = logging.getLogger("meetmind")
```

Log these events at minimum:
- File upload received (INFO)
- Task dispatched (INFO)
- Task started / completed / failed (INFO / ERROR)
- Transcription started / finished (INFO)
- Summarization started / finished (INFO)
- Embedding completed with chunk count (INFO)
- Auth failures (WARNING)
- All unhandled exceptions (ERROR with traceback)

---

## 16. Docker & Deployment

### 16.1 `Dockerfile`
```dockerfile
FROM python:3.11-slim

# Install ffmpeg for audio extraction
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 16.2 `docker-compose.yml`
```yaml
version: "3.9"

services:
  api:
    build: .
    ports:
      - "8000:8000"
    env_file: .env
    volumes:
      - ./uploads:/app/uploads
    depends_on:
      - db
      - redis
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  worker:
    build: .
    env_file: .env
    volumes:
      - ./uploads:/app/uploads
    depends_on:
      - db
      - redis
    command: celery -A app.workers.celery_app worker --loglevel=info --concurrency=2

  flower:
    build: .
    env_file: .env
    ports:
      - "5555:5555"
    depends_on:
      - redis
    command: celery -A app.workers.celery_app flower --port=5555

  db:
    image: pgvector/pgvector:pg15
    environment:
      POSTGRES_USER: meetmind
      POSTGRES_PASSWORD: meetmind
      POSTGRES_DB: meetmind
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

### 16.3 Startup Commands
```bash
# 1. Copy env
cp .env.example .env && nano .env

# 2. Start all services
docker-compose up --build -d

# 3. Run migrations
docker-compose exec api alembic upgrade head

# 4. Verify
curl http://localhost:8000/docs          # FastAPI Swagger UI
open http://localhost:5555              # Celery Flower dashboard
```

---

## 17. Testing Strategy

### 17.1 `tests/conftest.py`
```python
import pytest
from httpx import AsyncClient
from app.main import app
from app.db.session import get_db
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

TEST_DB_URL = "postgresql+asyncpg://meetmind:meetmind@localhost:5432/meetmind_test"

@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"

@pytest.fixture
async def client():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac
```

### 17.2 Test Cases

| Test | What to assert |
|---|---|
| `test_register` | 201, user in DB |
| `test_register_duplicate` | 400 |
| `test_login_success` | 200, token returned |
| `test_login_wrong_password` | 401 |
| `test_upload_mp3` | 202, meeting row created, task enqueued |
| `test_upload_invalid_type` | 400 |
| `test_upload_no_auth` | 401 |
| `test_get_meetings` | Returns only current user's meetings |
| `test_transcript_not_ready` | 404 or meaningful message |
| `test_search_returns_chunks` | results list non-empty |
| `test_chat_response` | answer field is a string |
| `test_full_pipeline` | Upload → wait → transcript exists → summary exists |

---

## 18. Implementation Roadmap

### Phase 1 — Foundation (Days 1–2)
- [ ] Initialize FastAPI project with folder structure
- [ ] Set up `config.py` with pydantic-settings
- [ ] Set up PostgreSQL + pgvector via Docker
- [ ] Define all SQLAlchemy models
- [ ] Run initial Alembic migration
- [ ] Implement `GET /` health check endpoint

### Phase 2 — Auth (Day 3)
- [ ] Implement `POST /auth/register`
- [ ] Implement `POST /auth/login`
- [ ] Implement `get_current_user` dependency
- [ ] Write auth tests

### Phase 3 — Upload Pipeline (Days 4–5)
- [ ] Implement file upload utils (validate, save, extract audio)
- [ ] Implement `POST /meetings/upload`
- [ ] Set up Celery + Redis
- [ ] Define `process_meeting_task` shell (no AI yet, just status transitions)
- [ ] Test upload → queue → status update loop

### Phase 4 — Transcription (Day 6)
- [ ] Integrate Whisper into `transcription_service.py`
- [ ] Wire Celery task to call transcribe and save
- [ ] Test with a real `.mp3` file
- [ ] Implement `GET /meetings/{id}/transcript`

### Phase 5 — Summarization (Day 7)
- [ ] Implement `summarization_service.py`
- [ ] Wire into Celery task
- [ ] Implement `GET /meetings/{id}/summary`
- [ ] Test JSON parsing and storage

### Phase 6 — RAG (Days 8–9)
- [ ] Implement `chunking.py`
- [ ] Implement `embedding_service.py`
- [ ] Wire embedding into Celery task (after summarization)
- [ ] Implement `POST /search` endpoint
- [ ] Test semantic search returns relevant chunks

### Phase 7 — Chat (Day 10)
- [ ] Implement `POST /chat` with context retrieval + LLM call
- [ ] Test end-to-end: upload → process → chat about it

### Phase 8 — Polish (Days 11–12)
- [ ] Add global error handler
- [ ] Add structured logging throughout
- [ ] Finalize Docker Compose
- [ ] Run full integration test
- [ ] Write `README.md` with curl examples

---

## 19. Common Pitfalls

| Pitfall | Fix |
|---|---|
| Processing synchronously in the API handler | Always use Celery. Never call Whisper inside a FastAPI route. |
| Using async SQLAlchemy session inside Celery | Celery is sync by default — use a separate `SyncSessionLocal` |
| Not tracking intermediate states | Always update `meeting.status` before and after each step |
| Whisper model loaded fresh on every task | Load model once at module import level (global singleton) |
| Embedding model loaded fresh on every request | Same pattern — module-level singleton |
| No retry logic in workers | Use `bind=True, max_retries=3` on Celery tasks |
| Storing raw file paths with OS separators | Use `pathlib.Path` and normalize separators |
| JWT secret in code | Always read from env, never hardcode |
| No user scoping in search | Always filter embeddings by `user_id` via JOIN |
| Forgetting to enable pgvector extension | `CREATE EXTENSION vector;` must run before migrations |

---

## Appendix A — `requirements.txt`

```
fastapi==0.111.0
uvicorn[standard]==0.29.0
sqlalchemy[asyncio]==2.0.30
asyncpg==0.29.0
alembic==1.13.1
pydantic-settings==2.2.1
passlib[bcrypt]==1.7.4
python-jose[cryptography]==3.3.0
python-multipart==0.0.9
celery[redis]==5.4.0
redis==5.0.4
openai==1.30.0
openai-whisper==20231117
sentence-transformers==2.7.0
pgvector==0.2.5
ffmpeg-python==0.2.0
httpx==0.27.0
pytest==8.2.0
pytest-asyncio==0.23.6
anyio==4.4.0
flower==2.0.1
```

---

## Appendix B — FastAPI App Entry Point (`main.py`)

```python
from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.db.session import engine
from app.db.base import Base
from app.api import auth, meetings, ai
import logging

logging.basicConfig(level=logging.INFO)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure upload dir exists
    import os
    from app.config import settings
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    yield
    # Shutdown: nothing needed

app = FastAPI(title="MeetMind", version="1.0.0", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(meetings.router)
app.include_router(ai.router)

@app.get("/health")
def health():
    return {"status": "ok"}
```

---

*MeetMind PRD v1.0 — Agent-Ready Edition*
*Total estimated build time: 10–12 focused days*
