from httpx import AsyncClient


async def test_register_and_login(client: AsyncClient):
    register_response = await client.post(
        "/auth/register",
        json={"email": "USER@example.com", "password": "strong-password"},
    )
    assert register_response.status_code == 201
    assert register_response.json()["email"] == "user@example.com"

    login_response = await client.post(
        "/auth/login",
        json={"email": "user@example.com", "password": "strong-password"},
    )
    assert login_response.status_code == 200
    assert login_response.json()["token_type"] == "bearer"
    assert login_response.json()["access_token"]


async def test_register_duplicate_email_returns_conflict(client: AsyncClient):
    payload = {"email": "dupe@example.com", "password": "strong-password"}
    first_response = await client.post("/auth/register", json=payload)
    second_response = await client.post("/auth/register", json=payload)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


async def test_login_wrong_password_returns_unauthorized(client: AsyncClient):
    await client.post(
        "/auth/register",
        json={"email": "wrong@example.com", "password": "strong-password"},
    )

    response = await client.post(
        "/auth/login",
        json={"email": "wrong@example.com", "password": "bad-password"},
    )

    assert response.status_code == 401

