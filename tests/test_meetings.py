from httpx import AsyncClient


async def test_list_meetings_requires_auth(client: AsyncClient):
    response = await client.get("/meetings")
    assert response.status_code == 401


async def test_upload_meeting_saves_metadata(client: AsyncClient, auth_headers: dict[str, str]):
    response = await client.post(
        "/meetings/upload",
        headers=auth_headers,
        data={"title": "Weekly sync"},
        files={"file": ("weekly.mp3", b"fake audio bytes", "audio/mpeg")},
    )

    assert response.status_code == 202
    body = response.json()
    assert body["title"] == "Weekly sync"
    assert body["original_filename"] == "weekly.mp3"
    assert body["file_type"] == "mp3"
    assert body["status"] == "uploaded"

    list_response = await client.get("/meetings", headers=auth_headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1


async def test_upload_accepts_browser_recording_format(
    client: AsyncClient,
    auth_headers: dict[str, str],
):
    response = await client.post(
        "/meetings/upload",
        headers=auth_headers,
        data={"title": "Browser mic test"},
        files={"file": ("browser-recording.webm", b"fake webm bytes", "audio/webm")},
    )

    assert response.status_code == 202
    assert response.json()["file_type"] == "webm"


async def test_upload_rejects_unknown_extension(
    client: AsyncClient,
    auth_headers: dict[str, str],
):
    response = await client.post(
        "/meetings/upload",
        headers=auth_headers,
        files={"file": ("notes.txt", b"nope", "text/plain")},
    )

    assert response.status_code == 400
