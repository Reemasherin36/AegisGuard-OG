"""python scripts/smoke_test.py http://localhost:8000 admin@example.com yourpassword"""
import sys, httpx
base, email, pw = sys.argv[1], sys.argv[2], sys.argv[3]
c = httpx.Client(base_url=base)
assert c.get("/health").json()["status"] == "ok"
assert c.post("/auth/login", json={"email": email, "password": pw}).status_code == 200
r = c.post("/run", json={"text": "Allow the Interns VLAN to reach the file server on port 445 only"})
assert "completed" in r.text, r.text[:300]
print("smoke test passed")
