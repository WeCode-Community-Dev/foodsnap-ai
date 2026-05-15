import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

url = "postgresql+asyncpg://postgres.ilntjdtyyaxzckcjvgwp:0Xk5mydLbOF3ikuL@aws-1-ap-northeast-1.pooler.supabase.com:6543/postgres"

async def test_conn():
    engine = create_async_engine(url)
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1;"))
            print("SUCCESS")
    except Exception as e:
        print(f"FAILED: {e}")
    finally:
        await engine.dispose()

asyncio.run(test_conn())
