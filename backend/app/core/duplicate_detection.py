"""
Duplicate complaint detection: prevent multiple submissions for same location + issue type.
Backward-compatible: when disabled or no match, returns None. When duplicate found, returns existing issue info.
"""
from __future__ import annotations

import math
from datetime import datetime, timedelta
from typing import Optional, Tuple, Any

from sqlalchemy.orm import Session
from sqlalchemy import and_

# Import models via app to avoid circular imports at module load
def _get_models():
    from ..models import models
    return models


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Approximate distance in km between two (lat, lon) points."""
    R = 6371  # Earth radius km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def check_duplicate(
    db: Session,
    issue_type: str,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    address: Optional[str] = None,
    radius_km: float = 0.5,
    lookback_days: int = 30,
    same_issue_type_only: bool = True,
) -> Optional[Tuple[int, str]]:
    """
    Check if a complaint with same issue type at same/similar location already exists.
    Returns (existing_issue_id, "Duplicate of issue #N") if duplicate, else None.
    """
    models = _get_models()
    Issue = models.Issue
    if not issue_type or not str(issue_type).strip():
        return None

    since = datetime.utcnow() - timedelta(days=lookback_days)
    issue_type_clean = str(issue_type).strip()

    # Build query: recent issues of same type
    q = db.query(Issue).filter(
        Issue.created_at >= since,
        Issue.issue_type == issue_type_clean,
    )
    if same_issue_type_only:
        pass  # already filtered by issue_type
    candidates = q.all()

    if not candidates:
        return None

    # If we have coordinates, filter by radius
    if latitude is not None and longitude is not None:
        for issue in candidates:
            if issue.latitude is not None and issue.longitude is not None:
                dist = _haversine_km(latitude, longitude, issue.latitude, issue.longitude)
                if dist <= radius_km:
                    return (issue.id, f"Duplicate of issue #{issue.id}")
        return None

    # Fallback: match by address string (normalized: lower, strip)
    if address and str(address).strip():
        addr_lower = str(address).strip().lower()
        for issue in candidates:
            if issue.address and addr_lower in issue.address.lower():
                return (issue.id, f"Duplicate of issue #{issue.id}")
            if issue.city and issue.district and (addr_lower in (issue.city or "").lower() or addr_lower in (issue.district or "").lower()):
                # Weak match: same city/district + same issue type
                if issue.address and addr_lower in (issue.address or "").lower():
                    return (issue.id, f"Duplicate of issue #{issue.id}")

    return None
