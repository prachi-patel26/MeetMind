from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import JSON, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.mixins import IdMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.meeting import Meeting


class Summary(IdMixin, TimestampMixin, Base):
    __tablename__ = "summaries"

    meeting_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("meetings.id"),
        unique=True,
        index=True,
    )
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    action_items: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    key_decisions: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    meeting: Mapped[Meeting] = relationship("Meeting", back_populates="summary")
