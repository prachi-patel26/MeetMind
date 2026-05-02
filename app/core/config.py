from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_ENV: str = "development"
    APP_NAME: str = "MeetMind"
    SECRET_KEY: str = Field(
        default="dev-only-change-this-secret-key-before-production",
        min_length=32,
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    DATABASE_URL: str = "sqlite+aiosqlite:///./meetmind.db"
    SYNC_DATABASE_URL: str = "sqlite:///./meetmind.db"

    UPLOAD_DIR: Path = Path("./uploads")
    MAX_UPLOAD_SIZE_MB: int = 500
    DELETE_FILES_AFTER_SUCCESS: bool = True

    ASR_BACKEND: str = "faster_whisper"
    WHISPER_MODEL_SIZE: str = "base"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"

    ENABLE_DIARIZATION: bool = False
    HUGGINGFACE_TOKEN: str = ""

    LLM_BACKEND: str = "ollama"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2:3b"

    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 50
    TOP_K_RESULTS: int = 5
    CORS_ORIGINS: str = "http://127.0.0.1:5173,http://localhost:5173"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @field_validator("CHUNK_OVERLAP")
    @classmethod
    def chunk_overlap_must_be_smaller_than_chunk_size(cls, value: int, info):
        chunk_size = info.data.get("CHUNK_SIZE", 512)
        if value >= chunk_size:
            raise ValueError("CHUNK_OVERLAP must be smaller than CHUNK_SIZE")
        return value

    @field_validator("SECRET_KEY")
    @classmethod
    def production_secret_must_be_changed(cls, value: str, info):
        app_env = info.data.get("APP_ENV", "development")
        if app_env == "production" and value.startswith("dev-only"):
            raise ValueError("SECRET_KEY must be changed in production")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
