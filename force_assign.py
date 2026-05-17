import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def force_assign_all():
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    cursor.execute("UPDATE issues SET authority_email = 'admin@authority.gov'")
    print(f"Forced {cursor.rowcount} issues to admin@authority.gov")
    
    # Also reset issue 4 to Pending so we can resolve it again to see the star
    cursor.execute("UPDATE issues SET status = 'Pending' WHERE id = 4")
    print("Reset Issue 4 to Pending.")
    
    # Reset reporter2 stars to 0
    cursor.execute("UPDATE users SET stars = 0 WHERE username = 'reporter2'")
    print("Reset reporter2 stars to 0.")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    force_assign_all()
