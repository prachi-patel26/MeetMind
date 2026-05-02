# Deployment Guide

This guide explains how to deploy MeetMind without accidentally breaking the zero-cost principle.

## The Honest Answer

Deploying the frontend and backend separately is possible and normal.

For MeetMind, the split would look like this:

- Frontend: static React build hosted on a free static hosting platform.
- Backend: FastAPI service hosted somewhere that can run Python.
- Database/files: persistent storage for users and uploaded recordings.

The hard part is not the frontend. The hard part is a free public backend with persistent uploads
and local AI processing.

## Recommended Strategy

### Option A: Public Frontend, Local Backend

Best for showing the world what MeetMind is without spending money.

- Deploy the frontend publicly.
- Keep backend instructions local.
- Explain that the current backend is local-first.
- Use screenshots and a demo video for the full recording workflow.

Pros:

- Safest zero-cost path.
- No public upload storage risk.
- No surprise cloud bills.
- Great for GitHub, portfolio, and early feedback.

Cons:

- Public visitors cannot process their own recordings on your hosted backend.

### Option B: Free Demo Backend, Ephemeral Storage

Good for a limited technical demo.

- Deploy FastAPI to a free instance provider.
- Use SQLite only for demo metadata.
- Do not promise persistence.
- Keep uploads small.
- Disable or postpone heavy local AI processing.

Pros:

- People can hit a real API.
- Good for showing auth, health checks, uploads, and API docs.

Cons:

- Free instances can sleep.
- Storage may not persist.
- CPU/RAM may be too small for transcription.
- Audio upload storage can exceed free limits quickly.

### Option C: Production Backend

Use this when the product needs real users.

- Managed database.
- Durable file storage.
- Background worker for transcription.
- Monitoring and backups.
- Explicit monthly budget.

This is not the zero-rupee path.

## Current Free Hosting Reality

As checked on 2026-05-02:

- Vercel Hobby is free for personal projects and can host the frontend comfortably, with published
  included usage limits.
- Koyeb has one free web service instance with `512MB RAM`, `0.1 vCPU`, and `2GB SSD`, but free
  instances scale to zero after inactivity and do not support persistent volumes.
- Fly.io is not a clean zero-cost default for new projects because its current docs describe trial
  credits, paid Hobby behavior, and storage billing details.

References:

- Vercel Hobby Plan: https://vercel.com/docs/accounts/plans/hobby
- Vercel Limits: https://vercel.com/docs/limits/overview
- Koyeb Instances: https://www.koyeb.com/docs/reference/instances
- Fly.io Pricing: https://fly.io/docs/about/pricing/
- Fly.io Billing: https://fly.io/docs/about/billing/

## Frontend Deployment

The frontend is a Vite app in `frontend/`.

Build command:

```powershell
npm run build --prefix .\frontend
```

Output directory:

```text
frontend/dist
```

Environment variable:

```text
VITE_API_BASE_URL=https://your-backend-url.example.com
```

For a frontend-only public demo, keep `VITE_API_BASE_URL` unset or point it to a local backend in
the README instructions.

## Backend Deployment

The backend is a FastAPI app:

```text
app.main:app
```

Start command:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Required setup before start:

```powershell
pip install -r requirements.txt
pip install -e .
alembic upgrade head
```

Important environment variables:

```text
APP_ENV=production
SECRET_KEY=replace-this-with-a-long-random-secret
DATABASE_URL=sqlite+aiosqlite:///./meetmind.db
SYNC_DATABASE_URL=sqlite:///./meetmind.db
UPLOAD_DIR=./uploads
CORS_ORIGINS=https://your-frontend-url.example.com
```

Use `.env.production.example` as the starting template.

For a real production backend, replace SQLite with a hosted database and use durable object storage
for uploaded recordings.

## CORS

When frontend and backend are on different domains, set:

```text
CORS_ORIGINS=https://your-frontend-domain.com
```

For multiple local or preview origins:

```text
CORS_ORIGINS=http://127.0.0.1:5173,http://localhost:5173,https://your-preview-url.com
```

## Deployment Checklist

Before publishing:

- Change `SECRET_KEY`.
- Set `APP_ENV=production`.
- Set `CORS_ORIGINS` to the actual frontend URL.
- Decide whether backend data is persistent or demo-only.
- Keep upload size limits conservative.
- Do not enable expensive AI providers by default.
- Run tests and lint.
- Add safe screenshots.

## Recommended Public Launch Plan

For the next push, do this:

1. Publish the repository with README screenshots.
2. Deploy only the frontend as a public demo.
3. Include a clear local setup section for the full backend workflow.
4. Add a short demo video or GIF of recording/upload/history.
5. Add an issue or roadmap item for hosted backend architecture.

This shows the world the product without creating a surprise bill or fragile public upload service.
