import io
from PIL import Image
from fastapi import UploadFile, HTTPException, status

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB
MAX_DIMENSION = 1024

def process_image(file: UploadFile) -> tuple[bytes, str]:
    """
    Processes an uploaded image: validates type/size, strips EXIF, resizes, and converts to JPEG.
    Returns: (processed_jpeg_bytes, original_filename)
    """
    # 1. Validate content type
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG and PNG images are accepted"
        )

    # 2. Validate raw size <= 5MB BEFORE processing
    # We need to read the file to check size
    file_bytes = file.file.read()
    if len(file_bytes) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds 5MB limit"
        )

    try:
        # 3. Open with Pillow
        img = Image.open(io.BytesIO(file_bytes))
        
        # 4. Convert to RGB if needed (PNG can be RGBA, JPEG needs RGB)
        if img.mode != "RGB":
            img = img.convert("RGB")

        # 5. STRIP ALL EXIF/METADATA
        # Recreating the image from raw pixel data guarantees all metadata is removed.
        clean_image = Image.new(img.mode, img.size)
        clean_image.putdata(list(img.getdata()))

        # 6. Resize: if max(width, height) > 1024, scale proportionally
        width, height = clean_image.size
        if max(width, height) > MAX_DIMENSION:
            if width > height:
                new_width = MAX_DIMENSION
                new_height = int(height * (MAX_DIMENSION / width))
            else:
                new_height = MAX_DIMENSION
                new_width = int(width * (MAX_DIMENSION / height))
            
            clean_image = clean_image.resize((new_width, new_height), Image.Resampling.LANCZOS)

        # 7. Save to BytesIO as JPEG, quality=80, optimize=True
        output = io.BytesIO()
        clean_image.save(output, format="JPEG", quality=80, optimize=True)
        
        return output.getvalue(), file.filename

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to process image: {str(e)}"
        )
