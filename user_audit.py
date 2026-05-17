import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def full_user_audit():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- FULL USER AUDIT ---")
    cursor.execute("SELECT id, username, email, hashed_password, is_authority, full_name FROM users")
    users = cursor.fetchall()
    for user in users:
        print(f"ID: {user[0]}")
        print(f"  Username: {user[1]}")
        print(f"  Email: {user[2]}")
        print(f"  Password Hash: {'[SET]' if user[3] else '[EMPTY]'}")
        print(f"  Is Authority: {user[4]}")
        print(f"  Full Name: {user[5]}")
        print("-" * 20)
        
    conn.close()

if __name__ == "__main__":
    full_user_audit()
