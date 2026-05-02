# MeetMind

MeetMind is a zero-cost, local-first AI meeting intelligence backend. It accepts meeting
recordings, transcribes them locally, optionally labels speakers, summarizes content with a
local LLM, and supports search/chat over meeting history.

The core rule for this implementation is simple: no required paid APIs, no billing accounts,
and no cloud dependency for development or testing.

## Current Status

Foundation is being built now:

- FastAPI backend
- Local configuration
- SQLAlchemy data model
- JWT authentication
- Local upload/processing pipeline next
- Local AI integrations after the API foundation is stable

## Local Setup

The easiest way to run everything:

```powershell
.\start-meetmind.ps1 -Install
```

After the first run, use:

```powershell
.\start-meetmind.ps1
```

Stop local processes:

```powershell
.\stop-meetmind.ps1
```

Manual backend setup is also available:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install --upgrade pip
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\pip install -e .
.\.venv\Scripts\alembic upgrade head
.\.venv\Scripts\uvicorn app.main:app --reload
```

The API will be available at:

- http://127.0.0.1:8000/health
- http://127.0.0.1:8000/docs

The frontend landing page runs at:

- http://127.0.0.1:5173

## Optional Local AI Dependencies

Install these only when you are ready to run real transcription and local AI:

```powershell
.\.venv\Scripts\pip install -r requirements-ai.txt
```

Ollama is expected to run locally when summaries/chat are enabled:

```powershell
ollama pull llama3.2:3b
ollama serve
```

## Implemented API Surface

- `GET /health`
- `POST /auth/register`
- `POST /auth/login`
- `POST /meetings/upload`
- `GET /meetings`
- `GET /meetings/{meeting_id}`
- `DELETE /meetings/{meeting_id}`

## Frontend

The frontend lives in `frontend/` and uses:

- Vite + React
- Framer Motion for animation
- Lucide React icons
- Local `@fontsource` fonts, so the page does not depend on Google Fonts at runtime

Commands:

```powershell
npm run dev --prefix .\frontend
npm run build --prefix .\frontend
npm run lint --prefix .\frontend
```

## Quality Checks

Run everything through the virtual environment:

```powershell
.\.venv\Scripts\pytest
.\.venv\Scripts\ruff check .
npm run build --prefix .\frontend
npm run lint --prefix .\frontend
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Implementation Log](docs/IMPLEMENTATION_LOG.md)
