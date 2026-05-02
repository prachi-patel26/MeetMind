from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.meeting import MeetingStatus


class MeetingOut(BaseModel):
    id: str
    title: str | None
    original_filename: str
    file_type: str
    status: MeetingStatus
    error_msg: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TranscriptSegmentOut(BaseModel):
    segment_index: int
    speaker_label: str | None
    start_seconds: float | None
    end_seconds: float | None
    text: str

    model_config = ConfigDict(from_attributes=True)


class TranscriptOut(BaseModel):
    meeting_id: str
    content: str
    language: str | None
    segments: list[TranscriptSegmentOut]

    model_config = ConfigDict(from_attributes=True)


class SummaryOut(BaseModel):
    meeting_id: str
    summary: str
    action_items: list[str]
    key_decisions: list[str]

    model_config = ConfigDict(from_attributes=True)

