"""
Database Migration Script for Civica v2.0
Adds new fields and tables for enhanced features
"""
import sqlite3
import os
from pathlib import Path

def get_db_path():
    """Get database path"""
    backend_dir = Path(__file__).parent.parent
    return backend_dir / "civica.db"

def run_migration():
    """Run database migration to add new fields and tables"""
    db_path = get_db_path()
    
    if not db_path.exists():
        print(f"❌ Database not found at {db_path}")
        print("Please run the application first to create the database.")
        return False
    
    print(f"📦 Migrating database: {db_path}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Backup first
        print("📋 Creating backup...")
        backup_path = db_path.with_suffix('.db.backup')
        import shutil
        shutil.copy2(db_path, backup_path)
        print(f"✅ Backup created: {backup_path}")
        
        # Add new columns to issues table
        print("\n🔧 Adding new columns to issues table...")
        
        new_columns = [
            ("video_url", "TEXT"),
            ("language_detected", "TEXT"),
            ("transcription_confidence", "REAL"),
            ("original_transcription", "TEXT"),
            ("ai_detection_passed", "INTEGER DEFAULT 1"),
            ("ai_detection_score", "REAL"),
            ("ai_detection_method", "TEXT"),
        ]
        
        for column_name, column_type in new_columns:
            try:
                cursor.execute(f"ALTER TABLE issues ADD COLUMN {column_name} {column_type}")
                print(f"  ✓ Added column: {column_name}")
            except sqlite3.OperationalError as e:
                if "duplicate column name" in str(e).lower():
                    print(f"  ⊙ Column already exists: {column_name}")
                else:
                    raise
        
        # Create ai_detection_logs table
        print("\n🔧 Creating ai_detection_logs table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS ai_detection_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                image_path TEXT NOT NULL,
                detection_result INTEGER NOT NULL,
                detection_reason TEXT,
                detection_method TEXT,
                confidence_score REAL,
                user_id INTEGER,
                ip_address TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        """)
        print("  ✓ Created ai_detection_logs table")
        
        # Create video_analysis table
        print("\n🔧 Creating video_analysis table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS video_analysis (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                issue_id INTEGER NOT NULL UNIQUE,
                video_path TEXT NOT NULL,
                frames_extracted INTEGER DEFAULT 0,
                detected_objects TEXT,
                analysis_summary TEXT,
                processing_time_seconds REAL,
                primary_issue_type TEXT,
                confidence_score REAL,
                severity_level TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (issue_id) REFERENCES issues(id)
            )
        """)
        print("  ✓ Created video_analysis table")
        
        # Create indexes for performance
        print("\n🔧 Creating indexes...")
        indexes = [
            ("idx_issues_language", "issues", "language_detected"),
            ("idx_issues_ai_detection", "issues", "ai_detection_passed"),
            ("idx_ai_logs_result", "ai_detection_logs", "detection_result"),
            ("idx_ai_logs_created", "ai_detection_logs", "created_at"),
            ("idx_video_analysis_issue", "video_analysis", "issue_id"),
        ]
        
        for idx_name, table_name, column_name in indexes:
            try:
                cursor.execute(f"CREATE INDEX IF NOT EXISTS {idx_name} ON {table_name}({column_name})")
                print(f"  ✓ Created index: {idx_name}")
            except sqlite3.OperationalError as e:
                print(f"  ⊙ Index may already exist: {idx_name}")
        
        # Commit changes
        conn.commit()
        print("\n✅ Migration completed successfully!")
        
        # Verify tables
        print("\n📊 Verifying database schema...")
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = cursor.fetchall()
        print(f"  Tables: {', '.join([t[0] for t in tables])}")
        
        return True
        
    except Exception as e:
        print(f"\n❌ Migration failed: {e}")
        conn.rollback()
        return False
        
    finally:
        conn.close()

def rollback_migration():
    """Rollback migration by restoring from backup"""
    db_path = get_db_path()
    backup_path = db_path.with_suffix('.db.backup')
    
    if not backup_path.exists():
        print("❌ No backup found to rollback")
        return False
    
    print(f"⏮️  Rolling back to backup...")
    import shutil
    shutil.copy2(backup_path, db_path)
    print("✅ Rollback completed")
    return True

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "rollback":
        rollback_migration()
    else:
        success = run_migration()
        if not success:
            print("\n⚠️  Migration failed. You can rollback using: python migration_v2.py rollback")
            sys.exit(1)
