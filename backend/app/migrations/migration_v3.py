"""
Database Migration v3: Audit and reliability tables.
Adds rejected_media_logs and urgency_audit_logs for CIVICA++ workflow.
Safe to run multiple times (creates tables only if not exist).
"""
import sqlite3
from pathlib import Path


def get_db_path():
    backend_dir = Path(__file__).resolve().parent.parent.parent
    return backend_dir / "civica_v2.db"


def run_migration():
    db_path = get_db_path()
    if not db_path.exists():
        print("Database not found. Run the app first to create it.")
        return False
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    try:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS rejected_media_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                media_path VARCHAR NOT NULL,
                media_type VARCHAR,
                rejection_reason TEXT NOT NULL,
                confidence_score REAL,
                detection_method VARCHAR,
                user_id INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS urgency_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                issue_id INTEGER NOT NULL,
                urgency_level VARCHAR NOT NULL,
                components_json TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (issue_id) REFERENCES issues (id)
            )
        """)
        conn.commit()
        print("Migration v3 applied: rejected_media_logs, urgency_audit_logs")
        return True
    except Exception as e:
        print(f"Migration v3 error: {e}")
        return False
    finally:
        conn.close()


if __name__ == "__main__":
    run_migration()
