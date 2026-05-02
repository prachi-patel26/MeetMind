from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import IdMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class Transcript(IdMixin, TimestampMixin, Base):
    __tablename__ = "transcripts"

    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id"),
        unique=True,
        index=True,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str | None] = mapped_column(String(20), nullable=True)

    meeting: Mapped[Meeting] = relationship("Meeting", back_populates="transcript")
    segments: Mapped[list[TranscriptSegment]] = relationship(
        "TranscriptSegment",
        back_populates="transcript",
        cascade="all, delete-orphan",
        order_by="TranscriptSegment.segment_index",
    )


class TranscriptSegment(IdMixin, Base):
    __tablename__ = "transcript_segments"

    transcript_id: Mapped[str] = mapped_column(String(36), ForeignKey("transcripts.id"), index=True)
    segment_index: Mapped[int] = mapped_column(Integer, nullable=False)
    speaker_label: Mapped[str | None] = mapped_column(String(80), nullable=True)
    start_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    end_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    text: Mapped[str] = mapped_column(Text, nullable=False)

    transcript: Mapped[Transcript] = relationship("Transcript", back_populates="segments")
