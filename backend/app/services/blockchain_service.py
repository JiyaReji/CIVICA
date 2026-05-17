"""
Blockchain / integrity: hash complaint metadata and store on Issue.
Retry with backoff. No external chain dependency - hash is stored for audit and future chain write.
"""
import hashlib
import json
import time
from typing import Optional, Any

from sqlalchemy.orm import Session


def _metadata_for_hash(issue: Any) -> dict:
    """Build canonical dict for hashing (issue type, location, created_at, id)."""
    return {
        "id": getattr(issue, "id", None),
        "issue_type": getattr(issue, "issue_type", None),
        "address": getattr(issue, "address", None),
        "latitude": getattr(issue, "latitude", None),
        "longitude": getattr(issue, "longitude", None),
        "created_at": str(getattr(issue, "created_at", "")),
    }


def hash_metadata(metadata: dict) -> str:
    """SHA-256 hash of canonical JSON (sorted keys)."""
    canonical = json.dumps(metadata, sort_keys=True, default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def persist_issue_hash(
    db: Session,
    issue: Any,
    retry_attempts: int = 3,
    retry_delay_seconds: float = 2.0,
) -> Optional[str]:
    """
    Compute hash of issue metadata, set issue.blockchain_hash, commit.
    Returns hash on success, None on failure (caller can retry later).
    """
    from ..models import models
    for attempt in range(max(1, retry_attempts)):
        try:
            meta = _metadata_for_hash(issue)
            h = hash_metadata(meta)
            issue.blockchain_hash = h
            db.commit()
            return h
        except Exception as e:
            if attempt < retry_attempts - 1:
                time.sleep(retry_delay_seconds)
            else:
                return None
    return None
