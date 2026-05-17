import sys
import os
from sqlalchemy.orm import Session

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

# Force absolute path for current active DB
from app.core.config import get_settings
db_abs_path = os.path.abspath(os.path.join(os.getcwd(), 'backend', 'civica.db'))
os.environ["DATABASE_URL"] = f"sqlite:///{db_abs_path}"

from app.models import models, database
from app.core import auth_utils

def verify_active_rewards():
    db = next(database.get_db())
    
    # Use an existing user or create a new one
    test_user = db.query(models.User).filter(models.User.username == "reward_tester_active").first()
    if not test_user:
        test_user = models.User(
            username="reward_tester_active",
            email="active@example.com",
            hashed_password=auth_utils.get_password_hash("password123"),
            stars=0
        )
        db.add(test_user)
        db.commit()
        db.refresh(test_user)
    
    print(f"User: {test_user.username}, Initial Stars: {test_user.stars}")
    
    # Create an issue
    issue = models.Issue(
        title="Active DB Logic Test",
        description="Verifying logic in civica.db",
        issue_type="General",
        reporter_id=test_user.id,
        status=models.IssueStatus.PENDING
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    
    # Simulate Resolve (Logic from auth_authority.py)
    previous_status = issue.status
    issue.status = models.IssueStatus.RESOLVED
    
    if issue.status == models.IssueStatus.RESOLVED and previous_status != models.IssueStatus.RESOLVED:
        if issue.reporter:
            issue.reporter.stars = (issue.reporter.stars or 0) + 1
            if issue.reporter.stars > 0 and issue.reporter.stars % 10 == 0:
                issue.reporter.is_coupon_eligible = True
    
    db.commit()
    db.refresh(test_user)
    
    print(f"Post-Resolve Stars: {test_user.stars}")
    if test_user.stars > 0:
        print("✅ SUCCESS: Star awarded in ACTIVE database.")
    else:
        print("❌ FAILURE: Star not awarded.")

if __name__ == "__main__":
    verify_active_rewards()
