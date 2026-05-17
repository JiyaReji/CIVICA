import sys, os
sys.path.insert(0, 'backend')
os.chdir('backend')

from app.models.database import SessionLocal
from app.models.models import Issue, User, IssueStatus

db = SessionLocal()

print("=== USER jiya22ra131 ===")
user = db.query(User).filter(User.username == 'jiya22ra131').first()
if user:
    print(f"ID: {user.id}, Stars: {user.stars}, Email: {user.email}")
else:
    print("User not found!")

print("\n=== ALL RESOLVED ISSUES ===")
resolved = db.query(Issue).filter(Issue.status == IssueStatus.RESOLVED).all()
for i in resolved:
    print(f"Issue #{i.id}: '{i.title}'")
    print(f"  reporter_id={i.reporter_id}, authority_email={i.authority_email}")
    if i.reporter_id:
        rep = db.query(User).filter(User.id == i.reporter_id).first()
        print(f"  Reporter: {rep.username if rep else 'NOT FOUND'}, stars={rep.stars if rep else 'N/A'}")

print("\n=== ALL ISSUES ===")
all_issues = db.query(Issue).all()
for i in all_issues:
    print(f"#{i.id}: status={i.status}, reporter_id={i.reporter_id}, title={i.title}")

db.close()
