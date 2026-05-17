import sqlite3
import os
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def get_password_hash(password):
    return pwd_context.hash(password)

def reset_passwords():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    new_pwd_hash = get_password_hash("password123")
    
    # Reset specific users
    users_to_reset = ['reporter2', 'testuser']
    for username in users_to_reset:
        cursor.execute("UPDATE users SET hashed_password = ? WHERE username = ?", (new_pwd_hash, username))
        if cursor.rowcount > 0:
            print(f"Reset password for {username} to 'password123'")
        else:
            print(f"User {username} not found")
            # If not found, try by email if they gave email
            email = f"{username}@example.com"
            cursor.execute("UPDATE users SET hashed_password = ? WHERE email = ?", (new_pwd_hash, email))
            if cursor.rowcount > 0:
                print(f"Reset password for email {email} to 'password123'")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    reset_passwords()
    print("Done resetting passwords.")
