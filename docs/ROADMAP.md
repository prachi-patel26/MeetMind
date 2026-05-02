# Roadmap

MeetMind is being built in stages so the product stays useful without violating the zero-cost
constraint.

## Stage 1: Local Product Shell

Status: implemented

- Landing page
- Local app route
- Demo auth
- Browser recording
- Upload API
- History UI
- Meeting document UI
- Local startup scripts

## Stage 2: Local Processing

Status: next

- Add backend processing service layer.
- Run `faster-whisper` against uploaded recordings.
- Store transcript and timestamped segments.
- Add retry endpoint for failed jobs.
- Add clear progress states in the frontend.

## Stage 3: Local Intelligence

Status: planned

- Add Ollama-backed summary generation.
- Store action items and key decisions.
- Add meeting-level chat.
- Add semantic search using local embeddings.

## Stage 4: Public Demo

Status: planned

- Deploy public frontend.
- Keep backend local by default.
- Add demo video or GIF.
- Decide whether to run a limited ephemeral backend demo.

## Stage 5: Production Architecture

Status: future

- PostgreSQL or another durable database.
- Durable object storage for recordings.
- Background worker queue.
- Observability and backups.
- Optional paid integrations only after explicit opt-in.
