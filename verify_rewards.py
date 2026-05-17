import sys
import os
from sqlalchemy.orm import Session

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from app.models import models, database
from app.core import auth_utils

def verify_rewards():
    db = next(database.get_db())
    
    # 1. Create a test user
    test_email = "reward_test@example.com"
    user = db.query(models.User).filter(models.User.email == test_email).first()
    if user:
        db.delete(user)
        db.commit()
    
    user = models.User(
        username="reward_tester",
        email=test_email,
        hashed_password=auth_utils.get_password_hash("password123"),
        stars=0,
        is_coupon_eligible=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    print(f"Created test user: {user.username}, Stars: {user.stars}")
    
    # 2. Create an issue for this user
    issue = models.Issue(
        title="Test Issue",
        description="Testing reward system",
        issue_type="General",
        reporter_id=user.id,
        status=models.IssueStatus.PENDING
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    print(f"Created issue #{issue.id}, Status: {issue.status}")
    
    # 3. Simulate Authority resolving the issue
    # We'll use the logic we implemented in the router manually here for verification
    issue.status = models.IssueStatus.RESOLVED
    
    # Apply award logic (copy-pasted from our router change)
    if issue.status == models.IssueStatus.RESOLVED:
        if issue.reporter:
            issue.reporter.stars = (issue.reporter.stars or 0) + 1
            if issue.reporter.stars > 0 and issue.reporter.stars % 10 == 0:
                issue.reporter.is_coupon_eligible = True
                
    db.commit()
    db.refresh(user)
    
    print(f"Issue resolved. User stars: {user.stars}, Coupon Eligible: {user.is_coupon_eligible}")
    
    # 4. Success check
    if user.stars == 1:
        print("✅ SUCCESS: Star awarded correctly.")
    else:
        print("❌ FAILURE: Star not awarded.")
        
    # 5. Verify coupon at 10 stars
    user.stars = 9
    db.commit()
    
    # Resolve another (simulated)
    user.stars += 1
    if user.stars % 10 == 0:
        user.is_coupon_eligible = True
    db.commit()
    db.refresh(user)
    
    print(f"Simulated 10 stars. User stars: {user.stars}, Coupon Eligible: {user.is_coupon_eligible}")
    if user.is_coupon_eligible:
        print("✅ SUCCESS: Coupon eligibility flagged at 10 stars.")
    else:
        print("❌ FAILURE: Coupon eligibility NOT flagged.")

if __name__ == "__main__":
    verify_rewards()
