import sqlite3
import os

db_path = os.path.join(os.getcwd(), 'backend', 'civica.db')

def diagnose_issue_4():
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    print("--- Issue 4 Details ---")
    cursor.execute("SELECT id, title, status, reporter_id, authority_email FROM issues WHERE id = 4")
    issue = cursor.fetchone()
    if issue:
        print(f"ID: {issue[0]}, Title: {issue[1]}, Status: {issue[2]}, Reporter ID: {issue[3]}, Auth Email: {issue[4]}")
        reporter_id = issue[3]
        if reporter_id:
            cursor.execute("SELECT id, username, stars FROM users WHERE id = ?", (reporter_id,))
            reporter = cursor.fetchone()
            if reporter:
                print(f"Reporter: {reporter[1]}, Stars: {reporter[2]}")
            else:
                print(f"Reporter with ID {reporter_id} not found!")
        else:
            print("No reporter assigned to this issue!")
    else:
        print("Issue 4 not found!")
        
    conn.close()

if __name__ == "__main__":
    diagnose_issue_4()
