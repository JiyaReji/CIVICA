import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def final_verify():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- User Stars (Top 5) ---")
    cursor.execute("SELECT username, stars FROM users WHERE stars > 0 ORDER BY stars DESC LIMIT 5")
    rows = cursor.fetchall()
    for row in rows:
        print(f"User: {row[0]}, Stars: {row[1]}")
    
    if not rows:
        print("No users have stars yet in civica.db.")
    
    conn.close()

if __name__ == "__main__":
    final_verify()
