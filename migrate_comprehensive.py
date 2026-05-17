import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def migrate_comprehensive():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # 1. Update Users Table
    cursor.execute("PRAGMA table_info(users)")
    user_cols = [col[1] for col in cursor.fetchall()]
    
    needed_user_cols = {
        'stars': 'INTEGER DEFAULT 0',
        'is_coupon_eligible': 'BOOLEAN DEFAULT 0',
        'profile_image_url': 'TEXT',
        'phone_number': 'TEXT',
        'city': 'TEXT',
        'id_proof_type': 'TEXT',
        'id_proof_number': 'TEXT',
        'is_2fa_enabled': 'BOOLEAN DEFAULT 0',
        'privacy_anonymous': 'BOOLEAN DEFAULT 0',
        'privacy_show_name': 'BOOLEAN DEFAULT 1'
    }
    
    for col, spec in needed_user_cols.items():
        if col not in user_cols:
            print(f"Adding user column: {col}")
            cursor.execute(f"ALTER TABLE users ADD COLUMN {col} {spec}")
            
    # 2. Update Issues Table
    cursor.execute("PRAGMA table_info(issues)")
    issue_cols = [col[1] for col in cursor.fetchall()]
    
    needed_issue_cols = {
        'video_url': 'TEXT',
        'language_detected': 'TEXT',
        'transcription_confidence': 'FLOAT',
        'original_transcription': 'TEXT',
        'ai_detection_passed': 'BOOLEAN DEFAULT 1',
        'ai_detection_score': 'FLOAT',
        'ai_detection_method': 'TEXT',
        'authority_email': 'TEXT',
        'email_sent_at': 'DATETIME',
        'blockchain_hash': 'TEXT'
    }
    
    for col, spec in needed_issue_cols.items():
        if col not in issue_cols:
            print(f"Adding issue column: {col}")
            cursor.execute(f"ALTER TABLE issues ADD COLUMN {col} {spec}")

    # 3. Assign issues to test authority so they show up in dashboard
    cursor.execute("UPDATE issues SET authority_email = 'admin@authority.gov' WHERE authority_email IS NULL OR authority_email = '' OR authority_email = 'authority@gov.in'")
    print(f"Assigned {cursor.rowcount} issues to admin@authority.gov")

    conn.commit()
    conn.close()
    print("Comprehensive migration complete.")

if __name__ == "__main__":
    migrate_comprehensive()
