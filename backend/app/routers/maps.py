"""
Maps API Router
Endpoints for Google Maps integration
"""
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List
import logging

from ..models import models, database
from ..services.maps_service import get_maps_service
from ..core.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(tags=["maps"])
settings = get_settings()


@router.get("/issues")
async def get_map_issues(
    zoom_level: int = Query(12, ge=1, le=20),
    cluster: bool = Query(True),
    db: Session = Depends(database.get_db)
):
    """Get all issues with geolocation for map visualization. Graceful fallback if map service fails."""
    try:
        issues = db.query(models.Issue).filter(
            models.Issue.latitude.isnot(None),
            models.Issue.longitude.isnot(None)
        ).all()
        maps_service = get_maps_service(api_key=settings.GOOGLE_MAPS_API_KEY)
        markers = maps_service.get_issues_for_map(issues)
        if cluster:
            markers = maps_service.cluster_markers(markers, zoom_level=zoom_level)
        return {
            "success": True,
            "total_issues": len(issues),
            "markers": markers,
            "source": "database",
            "maps_api_enabled": maps_service.enabled,
        }
    except Exception as e:
        logger.exception("Map issues failed, returning empty markers")
        return {
            "success": True,
            "total_issues": 0,
            "markers": [],
            "source": "fallback",
            "error": "Map service temporarily unavailable",
        }


@router.get("/nearby")
async def get_nearby_issues(
    latitude: float = Query(...),
    longitude: float = Query(...),
    radius_km: float = Query(5.0),
    db: Session = Depends(database.get_db)
):
    """Get issues within radius of location. Graceful fallback if map service fails."""
    try:
        issues = db.query(models.Issue).filter(
            models.Issue.latitude.isnot(None),
            models.Issue.longitude.isnot(None)
        ).all()
        maps_service = get_maps_service(api_key=settings.GOOGLE_MAPS_API_KEY)
        nearby = maps_service.get_nearby_issues(latitude, longitude, issues, radius_km)
        return {
            "success": True,
            "total_nearby": len(nearby),
            "issues": nearby,
        }
    except Exception as e:
        logger.exception("Nearby issues failed")
        return {"success": True, "total_nearby": 0, "issues": []}
