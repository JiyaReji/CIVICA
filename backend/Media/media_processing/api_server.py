# media_processing/api_server.py
from fastapi import FastAPI, File, UploadFile, HTTPException
import uvicorn
from pathlib import Path
import shutil
import sys
import os

# Add the parent directory to Python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Model holders and mock defaults. We'll attempt to lazy-load real models on first use.
IMG_MODEL = None
AUDIO_MODEL = None
MOCK_MODE = False
mock_image_to_text = None
mock_audio_to_text = None

def load_models():
    """Attempt to import and instantiate real models. If that fails, fall back to mocks.

    This is done lazily so the ASGI app can start even if heavy ML deps are missing.
    """
    global IMG_MODEL, AUDIO_MODEL, MOCK_MODE, mock_image_to_text, mock_audio_to_text
    if IMG_MODEL is not None or AUDIO_MODEL is not None:
        return
    try:
        from media_processing.image_to_text import ImageToText
        from media_processing.audio_to_text import AudioToText
        IMG_MODEL = ImageToText()
        AUDIO_MODEL = AudioToText(model_size="small")
        MOCK_MODE = False
    except Exception as e:
        from media_processing.mock_processing import mock_image_to_text as _mi, mock_audio_to_text as _ma
        mock_image_to_text = _mi
        mock_audio_to_text = _ma
        IMG_MODEL = None
        AUDIO_MODEL = None
        MOCK_MODE = True
        print("[API] Running in MOCK mode due to:", e)


app = FastAPI(title="Media Processor API", version="1.0")

TEMP_DIR = Path("tmp_media")
TEMP_DIR.mkdir(exist_ok=True)

@app.post("/image")
async def process_image(file: UploadFile = File(...)):
    try:
        # Ensure models are loaded (may set MOCK_MODE)
        load_models()
        ext = Path(file.filename).suffix
        temp_path = TEMP_DIR / f"uploaded_image{ext}"
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        if MOCK_MODE:
            text = mock_image_to_text(str(temp_path))
            return {"text": text, "mock": True, "note": "Running in MOCK mode; install real model dependencies to enable real inference."}
        text = IMG_MODEL.image_to_text(str(temp_path))
        return {"text": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/audio")
async def process_audio(file: UploadFile = File(...)):
    try:
        load_models()
        ext = Path(file.filename).suffix
        temp_path = TEMP_DIR / f"uploaded_audio{ext}"
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
        if MOCK_MODE:
            text = mock_audio_to_text(str(temp_path))
            return {"text": text, "mock": True, "note": "Running in MOCK mode; install real model dependencies to enable real inference."}
        text = AUDIO_MODEL.audio_to_text(str(temp_path))
        return {"text": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8001, reload=False)