# MeetMind

MeetMind is a zero-cost, local-first AI meeting intelligence app for recording, uploading,
organizing, and eventually transcribing meetings without requiring paid APIs.

The product rule is simple: local development and testing must not require a billing account,
cloud subscription, or paid model API.

![MeetMind landing page](docs/screenshots/landing.png)

## What It Does Today

- Beautiful animated landing page for presenting the product.
- Local React workbench at `/#app`.
- Demo account creation and login against a local SQLite database.
- Browser microphone recording with playback.
- Optional live speech preview in browsers that support speech recognition.
- Upload recorded audio to the FastAPI backend.
- History tab showing previous uploads for the logged-in local user.
- Meeting detail panel with classification, metadata, action items, and notes.

## Why MeetMind Exists

Most meeting AI products become expensive quickly because they rely on hosted speech-to-text,
hosted LLMs, hosted vector databases, and paid deployment infrastructure. MeetMind is built in the
opposite direction first:

- local files,
- local database,
- local-first API,
- local AI path,
- optional cloud later.

## Current Status

Implemented:

- FastAPI backend
- Vite + React frontend
- Framer Motion landing page
- React Bits-inspired GooeyNav
- JWT authentication
- Local SQLite persistence
- Meeting upload/list/detail/delete API
- Browser recording workbench
- History and meeting document UI
- `.webm` upload support for browser recordings
- Startup and shutdown scripts for local testing

Next major milestone:

- Backend transcription and summarization pipeline using local AI tools.

## Local Setup

Run everything with the helper script:

```powershell
.\start-meetmind.ps1 -Install
```

After the first run:

```powershell
.\start-meetmind.ps1
```

Stop local processes:

```powershell
.\stop-meetmind.ps1
```

If PowerShell blocks local scripts, use:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\start-meetmind.ps1 -Install
```

## Local URLs

- Landing page: `http://127.0.0.1:5173`
- Local app: `http://127.0.0.1:5173/#app`
- Backend health: `http://127.0.0.1:8000/health`
- API docs: `http://127.0.0.1:8000/docs`

## Manual Backend Setup

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install --upgrade pip
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\pip install -e .
.\.venv\Scripts\alembic upgrade head
.\.venv\Scripts\uvicorn app.main:app --reload
```

## Frontend Commands

```powershell
npm install --prefix .\frontend
npm run dev --prefix .\frontend
npm run build --prefix .\frontend
npm run lint --prefix .\frontend
```

## Optional Local AI Dependencies

Install these only when you are ready to run real local transcription and summarization:

```powershell
.\.venv\Scripts\pip install -r requirements-ai.txt
```

Ollama is expected to run locally when summaries/chat are enabled:

```powershell
ollama pull llama3.2:3b
ollama serve
```

## API Surface

- `GET /health`
- `POST /auth/register`
- `POST /auth/login`
- `POST /meetings/upload`
- `GET /meetings`
- `GET /meetings/{meeting_id}`
- `DELETE /meetings/{meeting_id}`

## Quality Checks

Run these before pushing:

```powershell
.\.venv\Scripts\pytest
.\.venv\Scripts\ruff check .
npm run lint --prefix .\frontend
npm run build --prefix .\frontend
```

Current verified state:

- Backend tests: `7 passed`
- Ruff: passed
- Frontend lint: passed
- Frontend build: passed

## Screenshots

Screenshots live in `docs/screenshots/`.

Recommended public README screenshots:

- `docs/screenshots/landing.png`

See [Screenshot Guide](docs/SCREENSHOTS.md) for how to add app and history screenshots.

## Deployment

Short answer: splitting frontend and backend is possible and normal.

Recommended public demo path:

- Frontend on Vercel, Netlify, Cloudflare Pages, or GitHub Pages.
- Backend kept local for now, or deployed as an ephemeral free demo API with clear limitations.

Important: a fully public backend with audio uploads, persistent storage, and local AI processing is
not realistically “100% free forever” unless you self-host it on hardware you already own.

See [Deployment Guide](docs/DEPLOYMENT.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Roadmap](docs/ROADMAP.md)
- [Screenshot Guide](docs/SCREENSHOTS.md)
- [Implementation Log](docs/IMPLEMENTATION_LOG.md)

## License

Private project for now. Add a license before publishing as open source.
