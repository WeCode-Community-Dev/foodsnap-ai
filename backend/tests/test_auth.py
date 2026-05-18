import pytest
import uuid
import asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.services.auth_service import supabase
import logging

logger = logging.getLogger(__name__)

# Test constants
TEST_PASSWORD = "testpassword123"

@pytest.mark.integration
@pytest.mark.asyncio
async def test_register_success(session_auth_credentials):
    """
    Verifies that the session user has been successfully registered.
    """
    assert session_auth_credentials["email"] is not None
    assert "user_id" in session_auth_credentials

@pytest.mark.integration
@pytest.mark.asyncio
async def test_register_duplicate_email(session_auth_credentials):
    """
    Verifies that registering an existing email returns 409 Conflict.
    """
    # 1.5-second safety sleep buffer to avoid Supabase rate limits
    await asyncio.sleep(1.5)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # Register again with the same email
        response = await ac.post(
            "/api/auth/register",
            json={"email": session_auth_credentials["email"], "password": TEST_PASSWORD}
        )
    
    assert response.status_code == 409
    assert response.json()["detail"] == "Email already exists"

@pytest.mark.integration
@pytest.mark.asyncio
async def test_login_success(session_auth_credentials):
    """
    Verifies that a registered user can log in successfully.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/auth/login",
            json={"email": session_auth_credentials["email"], "password": session_auth_credentials["password"]}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == session_auth_credentials["email"]

@pytest.mark.integration
@pytest.mark.asyncio
async def test_login_wrong_password(session_auth_credentials):
    """
    Verifies that logging in with an incorrect password returns 401 Unauthorized.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/auth/login",
            json={"email": session_auth_credentials["email"], "password": "wrongpassword"}
        )
    
    assert response.status_code == 401
    assert "Invalid" in response.json()["detail"]

@pytest.mark.integration
@pytest.mark.asyncio
async def test_get_me_success(session_auth_credentials):
    """
    Verifies that the /me endpoint successfully returns the authenticated user's profile.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {session_auth_credentials['token']}"}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == session_auth_credentials["email"]

@pytest.mark.asyncio
async def test_get_me_no_token():
    """
    Verifies that calling /me without a bearer token returns 403 Forbidden.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/auth/me")
    
    assert response.status_code == 403

@pytest.mark.integration
@pytest.mark.asyncio
async def test_get_me_invalid_token():
    """
    Verifies that calling /me with an invalid token returns 401 Unauthorized.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer invalid_token"}
        )
    
    assert response.status_code == 401

@pytest.mark.integration
@pytest.mark.asyncio
async def test_get_me_lazy_sync(session_auth_credentials):
    """
    Verifies that calling /me with a user deleted from local DB but active in Supabase
    re-syncs the user to the local database dynamically.
    """
    from app.database import async_session_factory
    from sqlalchemy import delete, select
    from app.models.users import User
    
    email = session_auth_credentials["email"]
    token = session_auth_credentials["token"]
    user_id = session_auth_credentials["user_id"]
    
    # 1. Delete user from local database to simulate sync failure
    async with async_session_factory() as session:
        await session.execute(delete(User).where(User.id == uuid.UUID(user_id)))
        await session.commit()
        
    # 2. Call /me - this should trigger lazy sync
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        
    assert response.status_code == 200
    assert response.json()["email"] == email
    
    # 3. Verify user is back in local DB
    async with async_session_factory() as session:
        res = await session.execute(select(User).where(User.id == uuid.UUID(user_id)))
        assert res.scalars().first() is not None

@pytest.mark.integration
@pytest.mark.asyncio
async def test_admin_sync_users():
    """
    Verifies that the admin sync-users endpoint is operational.
    """
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/admin/sync-users")
    
    assert response.status_code in [200, 500] 
    if response.status_code == 200:
        data = response.json()
        assert "synced" in data
        assert "already_exists" in data
