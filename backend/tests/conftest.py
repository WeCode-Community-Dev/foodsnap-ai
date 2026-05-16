import os
from dotenv import load_dotenv

# Load .env file at the very beginning of the test session
load_dotenv()

import pytest
from app.config import settings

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
