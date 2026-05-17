from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..models import models, database
from ..services import integration_service
from datetime import datetime, timedelta

router = APIRouter(tags=["analytics"])


@router.get("/summary")
def get_analytics_summary(db: Session = Depends(database.get_db)):
    """
    Returns live summary statistics for the Dashboard.
    Called by the frontend analytics service.
    """
    total = db.query(models.Issue).count()
    resolved = db.query(models.Issue).filter(
        models.Issue.status == models.IssueStatus.RESOLVED
    ).count()
    pending = db.query(models.Issue).filter(
        models.Issue.status == models.IssueStatus.PENDING
    ).count()
    critical = db.query(models.Issue).filter(
        models.Issue.urgency_level == "Critical"
    ).count()
    high = db.query(models.Issue).filter(
        models.Issue.urgency_level == "High"
    ).count()

    return {
        "total_issues": total,
        "resolved_issues": resolved,
        "pending_issues": pending,
        "critical_issues": critical,
        "high_issues": high,
        "resolution_rate": round((resolved / total * 100), 1) if total > 0 else 0.0,
    }


@router.post("/recheck_complaints")
def recheck_unresolved_complaints(db: Session = Depends(database.get_db)):
    """
    Meant to be called by a daily Cron Job.
    Checks for issues still PENDING/UNRESOLVED after 7 days.
    """
    seven_days_ago = datetime.now() - timedelta(days=7)

    stale_issues = db.query(models.Issue).filter(
        models.Issue.status.in_([models.IssueStatus.PENDING, models.IssueStatus.UNRESOLVED]),
        models.Issue.created_at < seven_days_ago
    ).all()

    resent_count = 0

    for issue in stale_issues:
        print(f"Resending complaint for Issue ID {issue.id}")
        subject = f"ESCALATION: Unresolved Public Issue #{issue.id} - {issue.issue_type}"
        content = (
            f"Reminder: The following issue reported on {issue.created_at.date()} "
            f"remains unresolved.\n\n{issue.complaint_text or ''}"
        )
        try:
            integration_service.send_complaint_email(
                to_email=issue.authority_email,
                subject=subject,
                content=content
            )
            resent_count += 1
        except Exception as e:
            print(f"Failed to resend email for {issue.id}: {e}")

    return {"status": "success", "resent_emails": resent_count}
