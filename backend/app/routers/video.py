"""
Video API Router
Endpoints for video upload and civic issue detection
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, BackgroundTasks
from sqlalchemy.orm import Session
import shutil
import uuid
import json
from pathlib import Path
from typing import Optional
import logging

from ..models import models, database
from ..services.video_service import get_video_service
from ..services.issue_detector import get_issue_detector
from ..core.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/video", tags=["video"])

settings = get_settings()
UPLOAD_DIR = Path(settings.UPLOAD_DIR) / "videos"
UPLOAD_DIR.mkdir(exist_ok=True, parents=True)


@router.post("/upload")
async def upload_video(
    file: UploadFile = File(...),
    description: Optional[str] = Form(None),
    db: Session = Depends(database.get_db)
):
    """Upload and validate video file"""
    try:
        if not file.content_type.startswith("video/"):
            raise HTTPException(status_code=400, detail="Invalid file type")
        
        file_ext = Path(file.filename).suffix or ".mp4"
        video_filename = f"video_{uuid.uuid4()}{file_ext}"
        video_path = UPLOAD_DIR / video_filename
        
        with open(video_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        video_service = get_video_service()
        is_valid, message = video_service.validate_video(str(video_path))
        
        if not is_valid:
            video_path.unlink()
            raise HTTPException(status_code=400, detail=message)
        
        return {
            "success": True,
            "video_id": video_filename,
            "video_path": str(video_path)
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze")
async def analyze_video(
    video_id: str = Form(...),
    db: Session = Depends(database.get_db)
):
    """Analyze video for civic issues"""
    try:
        video_path = UPLOAD_DIR / video_id
        if not video_path.exists():
            raise HTTPException(status_code=404, detail="Video not found")
        
        video_service = get_video_service()
        issue_detector = get_issue_detector()
        result = video_service.process_video(str(video_path), detector=issue_detector)
        
        if not result["success"]:
            raise HTTPException(status_code=500, detail=result.get("error"))
        
        analysis = result["analysis"]
        return {
            "success": True,
            "video_id": video_id,
            "frames_extracted": result["frames_extracted"],
            "analysis": {
                "primary_issue": analysis["primary_issue"],
                "confidence": analysis["confidence"],
                "severity": analysis["severity"],
                "total_detections": analysis["total_detections"]
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
