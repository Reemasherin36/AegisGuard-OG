"""Create the first admin:  python -m backend.db.seed_admin you@example.com "Your Name" """
import getpass, sys
from backend.api import security
from backend.db.database import conn

if __name__ == "__main__":
    email, name = sys.argv[1].lower(), sys.argv[2]
    pw = getpass.getpass("Admin password (min 10 chars): ")
    assert len(pw) >= 10, "password too short"
    with conn() as c:
        c.execute("INSERT OR REPLACE INTO users(email,display_name,password_hash,role,status) VALUES (?,?,?,?,?)",
                  (email, name, security.hash_password(pw), "admin", "active"))
    print("admin created:", email)
