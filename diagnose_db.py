import sqlite3
import os

databases = ['backend/civica.db', 'backend/civica_v2.db']

for db_path in databases:
    if not os.path.exists(db_path):
        print(f"Skipping {db_path} (not found)")
        continue
    
    print(f"\n>> DATABASE: {db_path}")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    cursor.execute("PRAGMA table_info(users)")
    columns = [col[1] for col in cursor.fetchall()]
    print(f"User Columns: {'stars' in columns and 'stars found' or 'STARS MISSING!'}")
    
    if 'stars' in columns:
        cursor.execute("SELECT username, stars FROM users WHERE stars > 0")
        print(f"Users with stars: {cursor.fetchall()}")
    
    cursor.execute("SELECT id, status, reporter_id FROM issues WHERE status = 'Resolved' LIMIT 3")
    print(f"Resolved Issues: {cursor.fetchall()}")
    conn.close()
