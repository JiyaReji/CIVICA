import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def final_verify():
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- Final Verification ---")
    cursor.execute("SELECT username, stars, is_coupon_eligible FROM users WHERE username = 'reporter2'")
    user = cursor.fetchone()
    if user:
        print(f"User: {user[0]}, Stars: {user[1]}, Coupon Eligible: {user[2]}")
    else:
        print("User reporter2 not found!")
        
    cursor.execute("SELECT id, status FROM issues WHERE id = 4")
    issue = cursor.fetchone()
    if issue:
        print(f"Issue 4 Status: {issue[1]}")
        
    conn.close()

if __name__ == "__main__":
    final_verify()
