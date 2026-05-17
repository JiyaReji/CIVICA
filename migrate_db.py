import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def migrate():
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("Checking for 'stars' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN stars INTEGER DEFAULT 0")
        print("Added 'stars' column.")
    except sqlite3.OperationalError:
        print("'stars' column already exists or table doesn't exist.")

    try:
        print("Checking for 'is_coupon_eligible' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN is_coupon_eligible BOOLEAN DEFAULT 0")
        print("Added 'is_coupon_eligible' column.")
    except sqlite3.OperationalError:
        print("'is_coupon_eligible' column already exists or table doesn't exist.")
    
    conn.commit()
    conn.close()
    print("Migration complete.")

if __name__ == "__main__":
    migrate()
