import os
from dotenv import load_dotenv

# Load .env file at the very beginning of the test session
load_dotenv()

import pytest
import pytest_asyncio
import uuid
import asyncio
from httpx import AsyncClient, ASGITransport
from app.config import settings
from app.main import app
from app.database import async_session_factory
from app.models.users import User
from sqlalchemy import delete

TEST_PASSWORD = "testpassword123"

@pytest.fixture(scope="session", autouse=True)
def print_db_url():
    url = settings.DATABASE_URL
    # Mask password: postgresql+asyncpg://user:password@host:port/db
    if "@" in url:
        prefix, suffix = url.split("@")
        if ":" in prefix:
            protocol_user, password = prefix.rsplit(":", 1)
            masked_url = f"{protocol_user}:****@{suffix}"
        else:
            masked_url = f"****@{suffix}"
    else:
        masked_url = url
    
    print(f"\n[TEST SESSION] DATABASE_URL: {masked_url}")

@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for each test session."""
    policy = asyncio.get_event_loop_policy()
    loop = policy.new_event_loop()
    yield loop
    loop.close()

@pytest_asyncio.fixture(scope="session")
async def session_auth_credentials():
    """
    Registers a single test user at the session level and returns their credentials and token
    to avoid hitting rate-limits on third-party services like Supabase.
    """
    user_uuid = str(uuid.uuid4())
    email = f"session_test_{user_uuid}@foodsnap-test.com"
    
    # 1-second safety buffer before registration
    await asyncio.sleep(1.0)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # Register
        reg_res = await ac.post(
            "/api/auth/register",
            json={"email": email, "password": TEST_PASSWORD}
        )
        assert reg_res.status_code == 201, f"Session user registration failed: {reg_res.json()}"
        user_id = reg_res.json()["user_id"]
        
        # Login to retrieve token
        login_res = await ac.post(
            "/api/auth/login",
            json={"email": email, "password": TEST_PASSWORD}
        )
        assert login_res.status_code == 200, f"Session user login failed: {login_res.json()}"
        token = login_res.json()["access_token"]
        
    yield {
        "email": email,
        "password": TEST_PASSWORD,
        "token": token,
        "user_id": user_id
    }
    
    # Cleanup session user from local DB at the end of the test session
    try:
        async with async_session_factory() as session:
            await session.execute(delete(User).where(User.id == uuid.UUID(user_id)))
            await session.commit()
    except Exception as e:
        print(f"\n[CLEANUP] Failed to cleanup session user {email}: {e}")

