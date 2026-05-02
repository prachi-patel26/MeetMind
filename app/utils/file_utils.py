from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".mp4", ".m4a", ".webm"}


def ensure_upload_dir() -> None:
    settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def validate_upload_file(file: UploadFile) -> str:
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type: {extension}",
        )
    return extension.lstrip(".")


async def save_upload_file(file: UploadFile, user_id: str) -> str:
    file_type = validate_upload_file(file)
    ensure_upload_dir()

    user_dir = settings.UPLOAD_DIR / user_id
    user_dir.mkdir(parents=True, exist_ok=True)
    destination = user_dir / f"{uuid4()}.{file_type}"

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    total_bytes = 0

    try:
        with destination.open("wb") as output:
            while chunk := await file.read(1024 * 1024):
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    output.close()
                    destination.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Upload exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit",
                    )
                output.write(chunk)
    finally:
        await file.close()

    return str(destination)


def safe_remove_file(path: str | None) -> None:
    if not path:
        return
    candidate = Path(path)
    if candidate.exists() and candidate.is_file():
        candidate.unlink()
