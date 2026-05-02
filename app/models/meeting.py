from __future__ import annotations

from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import IdMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.embedding import Embedding
    from app.models.processing_attempt import ProcessingAttempt
    from app.models.summary import Summary
    from app.models.transcript import Transcript
    from app.models.user import User


class MeetingStatus(StrEnum):
    uploaded = "uploaded"
    processing = "processing"
    transcribed = "transcribed"
    summarized = "summarized"
    embedded = "embedded"
    completed = "completed"
    failed = "failed"


class Meeting(IdMixin, TimestampMixin, Base):
    __tablename__ = "meetings"

    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    file_type: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[MeetingStatus] = mapped_column(
        Enum(MeetingStatus),
        default=MeetingStatus.uploaded,
        nullable=False,
        index=True,
    )
    error_msg: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped[User] = relationship("User", back_populates="meetings")
    transcript: Mapped[Transcript | None] = relationship(
        "Transcript",
        back_populates="meeting",
        cascade="all, delete-orphan",
        uselist=False,
    )
    summary: Mapped[Summary | None] = relationship(
        "Summary",
        back_populates="meeting",
        cascade="all, delete-orphan",
        uselist=False,
    )
    embeddings: Mapped[list[Embedding]] = relationship(
        "Embedding",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
    attempts: Mapped[list[ProcessingAttempt]] = relationship(
        "ProcessingAttempt",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
