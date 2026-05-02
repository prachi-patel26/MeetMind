from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.dependencies import get_current_user
from app.models.meeting import Meeting, MeetingStatus
from app.models.user import User
from app.schemas.meeting import MeetingOut
from app.utils.file_utils import safe_remove_file, save_upload_file, validate_upload_file

router = APIRouter(prefix="/meetings", tags=["Meetings"])


@router.post("/upload", response_model=MeetingOut, status_code=status.HTTP_202_ACCEPTED)
async def upload_meeting(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Meeting:
    file_type = validate_upload_file(file)
    file_path = await save_upload_file(file, user.id)

    meeting = Meeting(
        user_id=user.id,
        title=title or file.filename,
        original_filename=file.filename or "upload",
        file_path=file_path,
        file_type=file_type,
        status=MeetingStatus.uploaded,
    )
    db.add(meeting)
    await db.commit()
    await db.refresh(meeting)
    return meeting


@router.get("", response_model=list[MeetingOut])
async def list_meetings(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Meeting]:
    result = await db.execute(
        select(Meeting).where(Meeting.user_id == user.id).order_by(Meeting.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("/{meeting_id}", response_model=MeetingOut)
async def get_meeting(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Meeting:
    meeting = await _get_user_meeting(db, meeting_id, user.id)
    if meeting is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    return meeting


@router.delete("/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_meeting(
    meeting_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    meeting = await _get_user_meeting(db, meeting_id, user.id)
    if meeting is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")

    safe_remove_file(meeting.file_path)
    await db.delete(meeting)
    await db.commit()


async def _get_user_meeting(db: AsyncSession, meeting_id: str, user_id: str) -> Meeting | None:
    result = await db.execute(
        select(Meeting).where(Meeting.id == meeting_id, Meeting.user_id == user_id)
    )
    return result.scalar_one_or_none()
