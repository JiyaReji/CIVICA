import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def list_users():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- User Records ---")
    cursor.execute("SELECT id, username, email, hashed_password, is_authority FROM users")
    users = cursor.fetchall()
    for user in users:
        print(f"ID: {user[0]}, Username: {user[1]}, Email: {user[2]}, Hashed Pwd: {'[SET]' if user[3] else '[EMPTY]'}, Is Auth: {user[4]}")
        
    conn.close()

if __name__ == "__main__":
    list_users()
