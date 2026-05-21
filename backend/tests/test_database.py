import pytest
from sqlalchemy import text
from app.database import engine

@pytest.mark.asyncio
async def test_database_connection():
    """Test that we can connect to the database and tables exist."""
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname='public';"))
        tables = [row[0] for row in result.all()]
        
        expected_tables = ["users", "food_logs", "food_items", "nutrition_cache", "food_aliases", "alembic_version"]
        
        for table in expected_tables:
            assert table in tables, f"Table {table} not found in database."

