"""
Voice API Router
Endpoints for multilingual voice input processing
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
import shutil
import uuid
from pathlib import Path
from typing import Optional
import logging

from ..models import database
from ..services.voice_service import get_voice_service
from ..core.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/voice", tags=["voice"])

settings = get_settings()
UPLOAD_DIR = Path(settings.UPLOAD_DIR) / "audio"
UPLOAD_DIR.mkdir(exist_ok=True, parents=True)


@router.post("/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
    translate_to_english: bool = Form(True),
    db: Session = Depends(database.get_db)
):
    """
    Transcribe audio file with automatic language detection
    
    Supports: Malayalam, Hindi, English
    """
    try:
        # Validate file type
        if not file.content_type.startswith("audio/"):
            raise HTTPException(
                status_code=400,
                detail="Invalid file type. Please upload an audio file."
            )
        
        # Save uploaded file
        file_ext = Path(file.filename).suffix or ".webm"
        temp_path = UPLOAD_DIR / f"voice_{uuid.uuid4()}{file_ext}"
        
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        logger.info(f"Processing audio file: {temp_path}")
        
        # Get voice service
        voice_service = get_voice_service(model_size=settings.WHISPER_MODEL_SIZE)
        
        # Transcribe
        if language:
            # Use specified language
            result = voice_service.transcribe(str(temp_path), language=language)
            
            # Add translation if requested
            if translate_to_english and language != "en":
                translated = voice_service.transcribe(str(temp_path), task="translate")
                result["translated_text"] = translated.get("text")
        else:
            # Auto-detect language and transcribe
            result = voice_service.transcribe_multilingual(
                str(temp_path),
                translate_to_english=translate_to_english
            )
        
        # Extract structured data
        text_to_analyze = result.get("translated_text") or result.get("text", "")
        structured_data = voice_service.extract_structured_data(
            text_to_analyze,
            result.get("language", "en")
        )
        
        # Clean up temp file
        try:
            temp_path.unlink()
        except:
            pass
        
        return {
            "success": result.get("success", True),
            "transcription": {
                "original_text": result.get("original_text") or result.get("text"),
                "translated_text": result.get("translated_text"),
                "language": result.get("language"),
                "language_name": result.get("language_name"),
                "confidence": result.get("confidence", 0.0)
            },
            "extracted_data": structured_data,
            "filename": file.filename
        }
        
    except Exception as e:
        logger.error(f"Voice transcription error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Transcription failed: {str(e)}"
        )


@router.get("/supported-languages")
async def get_supported_languages():
    """Get list of supported languages"""
    return {
        "languages": [
            {"code": "en", "name": "English"},
            {"code": "hi", "name": "Hindi"},
            {"code": "ml", "name": "Malayalam"}
        ],
        "default": "en"
    }


@router.get("/health")
async def voice_health_check():
    """Check if voice service is available"""
    try:
        voice_service = get_voice_service()
        is_available = voice_service.model is not None
        
        return {
            "status": "healthy" if is_available else "degraded",
            "model_loaded": is_available,
            "model_size": settings.WHISPER_MODEL_SIZE
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }
