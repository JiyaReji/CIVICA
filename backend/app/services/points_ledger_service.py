"""
Points ledger: append-only audit of point deltas for fraud detection and leaderboard accuracy.
"""
from typing import Optional

from sqlalchemy.orm import Session

from ..models import models


def add_points_ledger_entry(
    db: Session,
    user_id: int,
    reason: str,
    delta: int,
    issue_id: Optional[int] = None,
) -> None:
    """
    Record a points delta (award or deduction). Call on complaint submit, reaction, vote, etc.
    reason: e.g. "complaint_submitted", "reaction", "vote", "reopened", "rejected"
    NOTE: This function does NOT commit - the caller is responsible for committing.
    """
    entry = models.PointsLedger(
        user_id=user_id,
        reason=(reason or "unknown")[:128],
        issue_id=issue_id,
        delta=delta,
    )
    db.add(entry)
    # DO NOT commit here - let the caller commit all changes atomically


def get_user_points_total(db: Session, user_id: int) -> int:
    """Sum of all deltas for a user (for leaderboard)."""
    from sqlalchemy import func
    row = db.query(func.sum(models.PointsLedger.delta)).filter(
        models.PointsLedger.user_id == user_id
    ).scalar()
    return int(row or 0)
