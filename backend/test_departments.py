import sys
import os
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

# Add the parent directory to sys.path to import app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Force DEBUG mode for testing to bypass host validation and rate limits
os.environ["DEBUG"] = "True"
os.environ["RATE_LIMIT_ENABLED"] = "False"

from app.main import app
from app.models import models, database
from app.core import auth_utils

client = TestClient(app)

def setup_test_data():
    db = next(database.get_db())
    
    # 1. Clear existing test authorities if any
    test_emails = ["pwd_test@gov.in", "water_test@gov.in", "muni_test@gov.in"]
    db.query(models.Authority).filter(models.Authority.email.in_(test_emails)).delete()
    
    # 2. Create Authorities
    pwd = models.Authority(
        username="pwd_admin",
        email="pwd_test@gov.in",
        hashed_password=auth_utils.get_password_hash("password123"),
        department="PWD",
        full_name="PWD Administrator"
    )
    water = models.Authority(
        username="water_admin",
        email="water_test@gov.in",
        hashed_password=auth_utils.get_password_hash("password123"),
        department="Water Authority",
        full_name="Water Authority Admin"
    )
    muni = models.Authority(
        username="muni_admin",
        email="muni_test@gov.in",
        hashed_password=auth_utils.get_password_hash("password123"),
        department="Municipality",
        full_name="Municipality Admin"
    )
    db.add_all([pwd, water, muni])
    
    # 3. Create Sample Issues
    # Note: We use the emails that posts.py routes to
    issue1 = models.Issue(
        title="Big Pothole",
        description="Huge pothole on Main St",
        issue_type="Pothole",
        authority_email="pwd@gov.in",
        status=models.IssueStatus.PENDING,
        urgency_level="High"
    )
    issue2 = models.Issue(
        title="Water Leak",
        description="Pipe burst near library",
        issue_type="Water Leak",
        authority_email="waterboard@gov.in",
        status=models.IssueStatus.PENDING,
        urgency_level="Critical"
    )
    issue3 = models.Issue(
        title="Garbage Pileup",
        description="Waste not collected for 3 days",
        issue_type="Waste Management",
        authority_email="sanitation@gov.in", # Mapped to Municipality
        status=models.IssueStatus.RESOLVED,
        urgency_level="Normal"
    )
    db.add_all([issue1, issue2, issue3])
    db.commit()
    
    # Verification of data in DB
    issues_in_db = db.query(models.Issue).all()
    print(f"Total issues in DB: {len(issues_in_db)}")
    for i in issues_in_db:
        print(f" - ID: {i.id}, Title: {i.title}, Auth: {i.authority_email}, Status: {i.status}")
        
    print("Test data setup complete.")

def test_department_filtering():
    print("\n--- Testing Department Filtering ---")
    
    departments = [
        {"email": "pwd_test@gov.in", "name": "PWD", "expected_count": 1},
        {"email": "water_test@gov.in", "name": "Water Authority", "expected_count": 1},
        {"email": "muni_test@gov.in", "name": "Municipality", "expected_count": 1}
    ]
    
    for dept in departments:
        print(f"\nLogging in as {dept['name']}...")
        login_res = client.post("/api/authority/login", json={
            "email": dept["email"],
            "password": "password123"
        })
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Test Stats
        print(f"Checking statistics for {dept['name']}...")
        stats_res = client.get("/api/authority/stats", headers=headers)
        assert stats_res.status_code == 200
        stats = stats_res.json()
        print(f"Stats: {stats}")
        assert stats["department_name"] == dept["name"]
        assert stats["total_department_issues"] >= dept["expected_count"]
        
        # Test Dashboard
        print(f"Fetching dashboard for {dept['name']}...")
        dash_res = client.get("/api/authority/dashboard", headers=headers)
        assert dash_res.status_code == 200
        issues = dash_res.json()
        print(f"Found {len(issues)} issues.")
        
        # Verify issue types match department mapping logic
        for issue in issues:
            print(f" - Issue: {issue['title']} ({issue['issue_type']})")
            type_lower = issue["issue_type"].lower()
            if dept["name"] == "PWD":
                assert any(k in type_lower for k in ["pothole", "road", "street", "traffic", "signal", "light"])
            elif dept["name"] == "Water Authority":
                assert any(k in type_lower for k in ["water", "pipe", "leak", "drainage", "sewer", "supply", "sewage"])
            elif dept["name"] == "Municipality":
                assert any(k in type_lower for k in ["waste", "garbage", "trash", "fire", "safety", "health", "hospital"])
                
    print("\nAll department filtering tests PASSED!")

if __name__ == "__main__":
    setup_test_data()
    try:
        test_department_filtering()
    except Exception as e:
        print(f"Test failed: {e}")
        import traceback
        traceback.print_exc()
