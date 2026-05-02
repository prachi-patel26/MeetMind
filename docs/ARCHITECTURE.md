# MeetMind Architecture

## Product Constraint

MeetMind must be usable for development, testing, and local demos at zero monetary cost.
The backend therefore avoids required paid APIs. Any cloud or paid provider must be optional,
disabled by default, and documented as outside the MVP path.

## Backend Shape

- FastAPI exposes the HTTP API.
- SQLAlchemy owns persistence.
- SQLite is the default local development database for zero-friction setup.
- PostgreSQL with pgvector remains the future production-style target.
- AI providers are wrapped behind service modules so local/mock implementations can be swapped.

## Current Data Model

- `users`: registered API users.
- `meetings`: uploaded meeting metadata, processing status, and local file path.
- `transcripts`: full transcript text for a meeting.
- `transcript_segments`: speaker-aware transcript slices with optional timestamps.
- `summaries`: summary, action items, and key decisions.
- `embeddings`: local vector data stored as JSON for the SQLite-first MVP path.
- `processing_attempts`: retry/failure history for later worker orchestration.

SQLite uses JSON vectors for now so the first local build works without Docker or a PostgreSQL
install. The service layer will hide this so pgvector can be introduced cleanly later.

## Local AI Path

- Transcription: `faster-whisper` on local CPU/GPU.
- Speaker labels: optional WhisperX/pyannote path when configured.
- Summaries/chat: Ollama local REST API.
- Embeddings: `sentence-transformers/all-MiniLM-L6-v2`.

## File Retention

- Uploaded files are preserved while processing is incomplete or failed.
- Files are deleted after successful processing when `DELETE_FILES_AFTER_SUCCESS=true`.
- Meeting deletion removes database records and associated local files.
