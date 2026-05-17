"""
Reset test data and verify the star award via the live API.
"""
import sys, os
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))
os.chdir(os.path.join(os.getcwd(), 'backend'))

from app.models.database import SessionLocal
from app.models.models import Issue, User, IssueStatus

def reset():
    db = SessionLocal()
    try:
        # Reset issue #1 to Pending
        issue = db.query(Issue).filter(Issue.id == 1).first()
        if issue:
            issue.status = IssueStatus.PENDING
            print(f"Reset issue #{issue.id} to Pending")
        
        # Reset reporter stars
        user = db.query(User).filter(User.username == 'aiswaryargh').first()
        if user:
            old_stars = user.stars
            user.stars = 0
            user.is_coupon_eligible = False
            print(f"Reset {user.username} stars from {old_stars} to 0")
        
        db.commit()
        print("Reset complete.")
    finally:
        db.close()

if __name__ == '__main__':
    reset()
