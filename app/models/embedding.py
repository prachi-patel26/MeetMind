from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import JSON, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import IdMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class Embedding(IdMixin, TimestampMixin, Base):
    __tablename__ = "embeddings"

    meeting_id: Mapped[str] = mapped_column(String(36), ForeignKey("meetings.id"), index=True)
    chunk_index: Mapped[int] = mapped_column(Integer, nullable=False)
    chunk_text: Mapped[str] = mapped_column(Text, nullable=False)
    speaker_labels: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    vector: Mapped[list[float]] = mapped_column(JSON, nullable=False)

    meeting: Mapped[Meeting] = relationship("Meeting", back_populates="embeddings")
