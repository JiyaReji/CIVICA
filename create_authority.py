import sys
import os
from sqlalchemy.orm import Session

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

# Force reload settings to ensure civica.db is picked up with absolute path
from app.core.config import get_settings
db_abs_path = os.path.abspath(os.path.join(os.getcwd(), 'backend', 'civica.db'))
os.environ["DATABASE_URL"] = f"sqlite:///{db_abs_path}"

from app.models import models, database
from app.core import auth_utils

def create_authority():
    db = next(database.get_db())
    
    email = "admin@authority.gov"
    password = "authority_password123"
    username = "Head_Authority"
    
    # Check if exists
    existing = db.query(models.Authority).filter(models.Authority.email == email).first()
    if existing:
        db.delete(existing)
        db.commit()
        
    hashed_password = auth_utils.get_password_hash(password)
    new_auth = models.Authority(
        username=username,
        email=email,
        full_name="Department Head",
        department="General",
        jurisdiction="City Wide",
        badge_number="AUTH-001",
        hashed_password=hashed_password
    )
    
    db.add(new_auth)
    db.commit()
    print(f"Created Authority Login:")
    print(f"Email: {email}")
    print(f"Password: {password}")

if __name__ == "__main__":
    create_authority()
