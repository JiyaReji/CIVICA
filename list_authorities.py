import sys
import os
from sqlalchemy.orm import Session

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from app.models import models, database

def list_authorities():
    db = next(database.get_db())
    authorities = db.query(models.Authority).all()
    
    if not authorities:
        print("No authorities found in the database.")
        return

    print(f"{'Username':<20} | {'Email':<30} | {'Department':<20}")
    print("-" * 75)
    for auth in authorities:
        print(f"{auth.username:<20} | {auth.email:<30} | {auth.department:<20}")

if __name__ == "__main__":
    list_authorities()
