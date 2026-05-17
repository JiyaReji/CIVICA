import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def audit_reward_system():
    if not os.path.exists(db_path):
        print(f"DB not found at {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- Issue Status & Reporter Stars ---")
    query = """
    SELECT i.id, i.title, i.status, u.username, u.stars 
    FROM issues i
    LEFT JOIN users u ON i.reporter_id = u.id
    """
    cursor.execute(query)
    results = cursor.fetchall()
    
    if not results:
        print("No issues found.")
    else:
        for res in results:
            print(f"Issue {res[0]}: {res[1]}")
            print(f"  Status: {res[2]}")
            print(f"  Reporter: {res[3]} (Stars: {res[4]})")
            print("-" * 20)
            
    conn.close()

if __name__ == "__main__":
    audit_reward_system()
