"""
Deep diagnostic: test the full reward flow by simulating a status update
and checking what happens.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.getcwd(), 'backend'))

# Setup environment
os.chdir(os.path.join(os.getcwd(), 'backend'))

from app.models.database import SessionLocal, engine
from app.models import models

def test_reward_flow():
    db = SessionLocal()
    try:
        print("=== REWARD SYSTEM DIAGNOSTIC ===\n")
        
        # 1. List all issues and reporter relationship
        print("1. Issues and reporters:")
        issues = db.query(models.Issue).all()
        for issue in issues:
            print(f"  Issue #{issue.id}: status='{issue.status}', reporter_id={issue.reporter_id}")
            if issue.reporter_id:
                reporter = db.query(models.User).filter(models.User.id == issue.reporter_id).first()
                print(f"    Reporter: {reporter.username if reporter else 'NOT FOUND'}, stars={reporter.stars if reporter else 'N/A'}")
            else:
                print(f"    No reporter linked!")
        
        print("\n2. Testing enum comparison:")
        from app.models.models import IssueStatus
        from app.core.status_transition import normalize_status
        
        test_val = "Resolved"
        normalized = normalize_status(test_val)
        print(f"  normalize_status('{test_val}') = '{normalized}'")
        print(f"  normalized == IssueStatus.RESOLVED: {normalized == IssueStatus.RESOLVED}")
        print(f"  normalized == IssueStatus.RESOLVED.value: {normalized == IssueStatus.RESOLVED.value}")
        
        # Check what issue #1 status looks like
        issue1 = db.query(models.Issue).filter(models.Issue.id == 1).first()
        if issue1:
            print(f"\n3. Issue #1 status type: {type(issue1.status)}, value: '{issue1.status}'")
            print(f"   issue1.status == IssueStatus.RESOLVED: {issue1.status == IssueStatus.RESOLVED}")
            print(f"   issue1.status == 'Resolved': {issue1.status == 'Resolved'}")
        
        print("\n4. Points ledger entries:")
        ledger = db.query(models.PointsLedger).all()
        if ledger:
            for entry in ledger:
                print(f"  user_id={entry.user_id}, reason={entry.reason}, issue_id={entry.issue_id}")
        else:
            print("  No ledger entries found.")
        
        print("\n5. Testing a MANUAL star award on issue #1 (if pending):")
        issue = db.query(models.Issue).filter(models.Issue.id == 1).first()
        if issue:
            if str(issue.status) == "Pending":
                prev_status = issue.status
                issue.status = IssueStatus.RESOLVED
                if issue.reporter:
                    issue.reporter.stars = (issue.reporter.stars or 0) + 1
                    print(f"  Awarded star! New star count: {issue.reporter.stars}")
                    db.commit()
                    print("  Committed to DB.")
                else:
                    print("  issue.reporter is None, cannot award star.")
            else:
                print(f"  Issue #1 is not Pending (status={issue.status}), skipping test.")
        
    finally:
        db.close()

if __name__ == "__main__":
    test_reward_flow()
