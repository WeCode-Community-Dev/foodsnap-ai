import pytest
import pytest_asyncio
import io
import httpx
from PIL import Image
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.dependencies import get_current_user
from uuid import uuid4

@pytest_asyncio.fixture(autouse=True)
async def setup_overrides():
    mock_id = uuid4()
    app.dependency_overrides[get_current_user] = lambda: mock_id
    yield
    app.dependency_overrides.clear()

@pytest.mark.asyncio
async def test_valid_jpeg_upload():
    # Create a 200x200 red square
    img = Image.new("RGB", (200, 200), color="red")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"image": ("test.jpg", buf, "image/jpeg")}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert "image_url" in data
    assert "file_path" in data
    assert data["image_url"].startswith("http")
    
    # Fetch the image_url and verify it returns 200
    async with httpx.AsyncClient() as client:
        r = await client.get(data["image_url"])
        assert r.status_code == 200

@pytest.mark.asyncio
async def test_reject_non_image():
    buf = io.BytesIO(b"this is not an image")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"image": ("test.txt", buf, "text/plain")}
        )
    
    assert response.status_code == 400
    assert "Only JPEG and PNG images are accepted" in response.json()["detail"]

@pytest.mark.asyncio
async def test_reject_oversized():
    # Create a large image to exceed 5MB
    img = Image.new("RGB", (2000, 2000), color="blue")
    buf = io.BytesIO()
    img.save(buf, format="BMP")
    buf.seek(0)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"image": ("large.bmp", buf, "image/jpeg")} # Lie about content type
        )
    
    assert response.status_code == 413
    assert "Image exceeds 5MB limit" in response.json()["detail"]

@pytest.mark.asyncio
async def test_exif_stripping():
    # Create a JPEG with EXIF data
    img = Image.new("RGB", (100, 100), color="green")
    
    # Add EXIF data
    exif = img.getexif()
    exif[0x0112] = 1  # Orientation
    exif[0x010F] = "TestCamera" # Make
    
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif)
    buf.seek(0)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"image": ("exif.jpg", buf, "image/jpeg")}
        )
    
    assert response.status_code == 200
    image_url = response.json()["image_url"]
    
    async with httpx.AsyncClient() as client:
        download_resp = await client.get(image_url)
        assert download_resp.status_code == 200
    
    clean_buf = io.BytesIO(download_resp.content)
    clean_img = Image.open(clean_buf)
    exif_data = clean_img.getexif()
    
    assert len(exif_data) == 0

@pytest.mark.asyncio
async def test_png_to_jpeg_conversion():
    # Create a PNG with transparency (RGBA)
    img = Image.new("RGBA", (100, 100), color=(255, 0, 0, 128))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"image": ("test.png", buf, "image/png")}
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["image_url"].endswith(".jpg")
    
    async with httpx.AsyncClient() as client:
        download_resp = await client.get(data["image_url"])
        clean_img = Image.open(io.BytesIO(download_resp.content))
        assert clean_img.format == "JPEG"
        assert clean_img.mode == "RGB"
