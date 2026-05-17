import sqlite3
import os

def migrate():
    # Path to the database
    db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "civica.db"))
    print(f"Connecting to database at: {db_path}")
    
    if not os.path.exists(db_path):
        print("Database file not found. Skipping migration.")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        # Check if is_anonymous column already exists
        cursor.execute("PRAGMA table_info(issues)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'is_anonymous' not in columns:
            print("Adding 'is_anonymous' column to 'issues' table...")
            cursor.execute("ALTER TABLE issues ADD COLUMN is_anonymous BOOLEAN DEFAULT 0")
            conn.commit()
            print("Migration successful: 'is_anonymous' column added.")
        else:
            print("Column 'is_anonymous' already exists in 'issues' table.")

    except Exception as e:
        print(f"Error during migration: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
