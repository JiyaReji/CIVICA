"""
Authority status transition validation.
Valid flow: Under Review (Pending) -> Work Started (In Progress) -> Resolved.
Prevents: Resolved -> Under Review (workflow corruption).
"""
from __future__ import annotations

from ..models import models

# Map display names to enum values
STATUS_ALIASES = {
    "under review": models.IssueStatus.PENDING.value,
    "pending": models.IssueStatus.PENDING.value,
    "work started": models.IssueStatus.IN_PROGRESS.value,
    "in progress": models.IssueStatus.IN_PROGRESS.value,
    "resolved": models.IssueStatus.RESOLVED.value,
    "unresolved": models.IssueStatus.UNRESOLVED.value,
}

# Allowed transitions: (current, new)
ALLOWED_TRANSITIONS = {
    (models.IssueStatus.PENDING.value, models.IssueStatus.PENDING.value),
    (models.IssueStatus.PENDING.value, models.IssueStatus.IN_PROGRESS.value),
    (models.IssueStatus.PENDING.value, models.IssueStatus.RESOLVED.value),
    (models.IssueStatus.PENDING.value, models.IssueStatus.UNRESOLVED.value),
    (models.IssueStatus.IN_PROGRESS.value, models.IssueStatus.IN_PROGRESS.value),
    (models.IssueStatus.IN_PROGRESS.value, models.IssueStatus.RESOLVED.value),
    (models.IssueStatus.IN_PROGRESS.value, models.IssueStatus.UNRESOLVED.value),
    (models.IssueStatus.UNRESOLVED.value, models.IssueStatus.UNRESOLVED.value),
    (models.IssueStatus.UNRESOLVED.value, models.IssueStatus.PENDING.value),
    (models.IssueStatus.UNRESOLVED.value, models.IssueStatus.IN_PROGRESS.value),
    (models.IssueStatus.RESOLVED.value, models.IssueStatus.RESOLVED.value),
    (models.IssueStatus.RESOLVED.value, models.IssueStatus.UNRESOLVED.value),
}
DISALLOWED_TRANSITIONS = {
    (models.IssueStatus.RESOLVED.value, models.IssueStatus.PENDING.value),
    (models.IssueStatus.RESOLVED.value, models.IssueStatus.IN_PROGRESS.value),
}


class InvalidStateTransitionError(ValueError):
    """Raised when an issue status transition is not allowed (e.g. Resolved -> Under Review)."""
    def __init__(self, current: str, new: str, message: str = None):
        self.current = current
        self.new = new
        super().__init__(message or f"Invalid status transition: {current} -> {new}")


def normalize_status(value: str) -> str:
    if not value:
        return models.IssueStatus.PENDING.value
    v = str(value).strip().lower()
    return STATUS_ALIASES.get(v, value)


def validate_status_transition(current_status: str, new_status: str) -> None:
    """Raises InvalidStateTransitionError if transition not allowed."""
    cur = normalize_status(current_status)
    new = normalize_status(new_status)
    if (cur, new) in DISALLOWED_TRANSITIONS:
        raise InvalidStateTransitionError(cur, new)
    if (cur, new) not in ALLOWED_TRANSITIONS and cur != new:
        raise InvalidStateTransitionError(cur, new)
