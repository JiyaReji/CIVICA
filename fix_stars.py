import sqlite3
import os

db_path = os.path.join(os.path.dirname(os.getcwd()), 'Civica', 'backend', 'civica.db')
if not os.path.exists(db_path):
    # Try alternate paths
    for candidate in [
        os.path.join(os.getcwd(), 'backend', 'civica.db'),
        os.path.join(os.getcwd(), 'civica.db'),
    ]:
        if os.path.exists(candidate):
            db_path = candidate
            break

print(f"Using DB: {db_path}")

conn = sqlite3.connect(db_path)
cur = conn.cursor()

print("\n=== ALL USERS ===")
cur.execute("SELECT id, username, email, stars, is_coupon_eligible FROM users")
for row in cur.fetchall():
    print(f"  ID={row[0]}, username={row[1]}, email={row[2]}, stars={row[3]}, coupon={row[4]}")

print("\n=== ALL ISSUES ===")
cur.execute("SELECT id, title, status, reporter_id FROM issues")
for row in cur.fetchall():
    print(f"  Issue #{row[0]}: status={row[2]}, reporter_id={row[3]}, title={row[1]}")

print("\n=== RESOLVED ISSUES - CHECKING STARS ===")
cur.execute("""
    SELECT i.id, i.title, i.status, i.reporter_id, u.username, u.stars
    FROM issues i
    LEFT JOIN users u ON i.reporter_id = u.id
    WHERE i.status = 'Resolved'
""")
resolved = cur.fetchall()
for row in resolved:
    print(f"  Issue #{row[0]}: '{row[1]}' | reporter={row[4]} | stars={row[5]}")
    if row[5] == 0 and row[3]:
        print(f"    --> FIXING: Awarding star to {row[4]} (user_id={row[3]})")
        cur.execute("UPDATE users SET stars = stars + 1 WHERE id = ?", (row[3],))
        cur.execute("SELECT stars FROM users WHERE id = ?", (row[3],))
        new_stars = cur.fetchone()[0]
        print(f"    --> New star count: {new_stars}")
        if new_stars >= 10:
            cur.execute("UPDATE users SET is_coupon_eligible = 1 WHERE id = ?", (row[3],))
            print(f"    --> User is now coupon eligible!")

conn.commit()
conn.close()
print("\nDone.")
