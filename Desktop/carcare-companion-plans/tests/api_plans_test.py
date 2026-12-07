"""
End-to-end API test for plans, limits, payments, admin approval and expiry.
Runs against a real PHP + MySQL/MariaDB server (never production).

  API=http://127.0.0.1:8099 DB_CMD="mariadb --socket=/tmp/my.sock -uroot cc" python3 tests/api_plans_test.py

DB_CMD is a shell command that runs SQL from stdin on the test database (used to make an
admin and to simulate an expired subscription).
"""
import os, re, subprocess, sys, threading, uuid, datetime
import requests

API = os.environ.get("API", "http://127.0.0.1:8099").rstrip("/")
DB_CMD = os.environ["DB_CMD"]
COOKIE = "carscare_session"
results = []


def sql(q):
    out = subprocess.run(DB_CMD + " -N -B", input=q, shell=True, capture_output=True, text=True, check=True)
    return out.stdout.strip()


class Client:
    def __init__(self):
        self.token = None

    def call(self, method, path, body=None):
        headers = {"Content-Type": "application/json"}
        if self.token:
            headers["Cookie"] = f"{COOKIE}={self.token}"
        r = requests.request(method, f"{API}/api/{path}", json=body, headers=headers, timeout=20)
        m = re.search(COOKIE + r"=([0-9a-f]{64})", r.headers.get("Set-Cookie", ""))
        if m:
            self.token = m.group(1)
        try:
            data = r.json()
        except Exception:
            data = {"raw": r.text}
        return r.status_code, data


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {detail}"))


def register(c, **extra):
    email = f"t{uuid.uuid4().hex[:10]}@example.com"
    st, d = c.call("POST", "auth/register", {"email": email, "password": "secret123", "full_name": "کاربر تست", "phone": None, **extra})
    return email, st, d


def vehicle(c, n=1):
    return c.call("POST", "vehicles", {"brand": "پژو", "model": f"۲۰۶-{n}", "year": 2020, "plate_number": None, "current_mileage": 1000, "purchase_date": None})


def service(c, vid):
    return c.call("POST", "maintenance", {"vehicle_id": vid, "service_type": "تعویض روغن موتور", "title": "روغن", "description": None, "service_date": "2026-01-01", "mileage": 1000, "cost": 500000, "notes": None})


def reminder(c, vid):
    return c.call("POST", "reminders", {"vehicle_id": vid, "title": "سرویس بعدی", "description": None, "reminder_type": "date", "target_date": "2027-01-01", "target_mileage": None})


# ---------- Free plan ----------
free = Client()
_, st, d = register(free)
check("free: register 201 without order", st == 201 and d["data"].get("order_id") is None, d)
st, d = free.call("GET", "billing/status")
check("free: plan is free", d["data"]["plan"]["id"] == "free", d)
st, v1 = vehicle(free, 1)
check("free: 1st vehicle allowed", st == 201, v1)
vid = v1["data"]["id"]
st, d = vehicle(free, 2)
check("free: 2nd vehicle blocked by server (403 upgrade_required)", st == 403 and d["error"]["code"] == "upgrade_required", d)
check("free: service 1 allowed", service(free, vid)[0] == 201)
check("free: service 2 allowed", service(free, vid)[0] == 201)
st, d = service(free, vid)
check("free: service 3 blocked by server", st == 403 and d["error"]["code"] == "upgrade_required", d)
st, d = reminder(free, vid)
check("free: create reminder blocked by server", st == 403 and d["error"]["code"] == "upgrade_required", d)
st, d = free.call("GET", "reminders")
check("free: list reminders blocked by server", st == 403, d)

# Concurrency: parallel creates must not exceed the limit
race = Client(); register(race)
codes = []
ths = [threading.Thread(target=lambda i=i: codes.append(vehicle(race, i)[0])) for i in range(6)]
[t.start() for t in ths]; [t.join() for t in ths]
check("free: 6 parallel vehicle creates -> exactly 1 succeeds", codes.count(201) == 1, codes)

# ---------- Paid plan via registration ----------
paid = Client()
email, st, d = register(paid, plan_id="duo", months=3)
order_id = d["data"].get("order_id")
check("paid: register with plan returns order_id", st == 201 and order_id, d)
st, d = paid.call("GET", f"billing/orders/{order_id}")
check("paid: amount computed on server = 279000*3", d["data"]["order"]["amount"] == 837000, d)
check("paid: card number shown", d["data"]["payment"]["card_number"] == "6104337585794231", d)
check("paid: activation message shown", d["data"]["payment"]["message"] == "بعد از واریز طی 1 ساعت آینده حسابش فعال میشه", d)
st, d = paid.call("GET", "billing/status")
check("paid: still free before approval", d["data"]["plan"]["id"] == "free", d)

for m, ok in [(1, True), (3, True), (6, True), (12, True), (2, False), (24, False)]:
    tmp = Client(); register(tmp)
    st, d = tmp.call("POST", "billing/orders", {"plan_id": "solo", "months": m, "amount": 1})
    check(f"order months={m} {'accepted' if ok else 'rejected'}", (st == 201) == ok, d)
    if ok:
        check(f"order months={m} ignores client amount", d["data"]["order"]["amount"] == 199000 * m, d)
st, d = Client().call("POST", "billing/orders", {"plan_id": "duo", "months": 1})
check("order requires login", st == 401, d)
st, d = paid.call("POST", "billing/orders", {"plan_id": "free", "months": 1})
check("order for free plan rejected", st == 422, d)

st, d = paid.call("POST", f"billing/orders/{order_id}/submit", {"tracking_code": "123456789", "card_last4": "4231", "payer_name": "تست"})
check("paid: declare payment -> submitted", st == 200 and d["data"]["order"]["status"] == "submitted", d)

st, d = paid.call("GET", "admin/orders?status=submitted")
check("non-admin cannot list admin orders", st == 403, d)
st, d = paid.call("POST", f"admin/orders/{order_id}/approve", {})
check("non-admin cannot approve", st == 403, d)
st, d = paid.call("PATCH", "profile", {"full_name": "کاربر تست", "phone": None, "role": "admin"})
st, d = paid.call("GET", "admin/orders")
check("user cannot self-promote via profile", st == 403, d)

admin = Client()
admin_email, _, _ = register(admin)
sql(f"UPDATE profiles SET role='admin' WHERE email='{admin_email}';")
st, d = admin.call("GET", "admin/orders?status=submitted")
check("admin sees submitted order", st == 200 and any(o["id"] == order_id for o in d["data"]), d)
st, d = admin.call("POST", f"admin/orders/{order_id}/approve", {})
check("admin approves", st == 200 and d["data"]["status"] == "approved", d)
exp = datetime.datetime.fromisoformat(d["data"]["subscription"]["expires_at"])
days = (exp - datetime.datetime.now(datetime.UTC).replace(tzinfo=None)).days
check("subscription length ≈ 3 months (89-92 days)", 88 <= days <= 92, days)
st, d = admin.call("POST", f"admin/orders/{order_id}/approve", {})
check("double approval rejected", st == 409, d)

st, d = paid.call("GET", "billing/status")
check("paid: plan now duo", d["data"]["plan"]["id"] == "duo", d)
st, pv = vehicle(paid, 1); st2, _ = vehicle(paid, 2); st3, d3 = vehicle(paid, 3)
check("duo: 2 vehicles allowed, 3rd blocked", st == 201 and st2 == 201 and st3 == 403, (st, st2, d3))
pvid = pv["data"]["id"]
check("duo: 3+ services allowed", all(service(paid, pvid)[0] == 201 for _ in range(3)))
st, d = reminder(paid, pvid)
check("duo: reminders allowed", st == 201, d)

# Renewal of same plan stacks on current expiry
st, d = paid.call("POST", "billing/orders", {"plan_id": "duo", "months": 1})
o2 = d["data"]["order"]["id"]
paid.call("POST", f"billing/orders/{o2}/submit", {"tracking_code": "99887766", "card_last4": "1111"})
st, d = admin.call("POST", f"admin/orders/{o2}/approve", {})
exp2 = datetime.datetime.fromisoformat(d["data"]["subscription"]["expires_at"])
check("renewal extends from previous expiry (+1 month)", 27 <= (exp2 - exp).days <= 31, (exp, exp2))

# Rejection
rej = Client(); register(rej)
st, d = rej.call("POST", "billing/orders", {"plan_id": "fleet", "months": 6})
ro = d["data"]["order"]["id"]
rej.call("POST", f"billing/orders/{ro}/submit", {"tracking_code": "55555", "card_last4": "2222"})
st, d = admin.call("POST", f"admin/orders/{ro}/reject", {})
check("reject requires note", st == 422, d)
st, d = admin.call("POST", f"admin/orders/{ro}/reject", {"note": "واریز پیدا نشد"})
check("admin rejects", st == 200, d)
st, d = rej.call("GET", "billing/status")
check("rejected user stays free", d["data"]["plan"]["id"] == "free", d)

# ---------- Expiry ----------
sql(f"UPDATE subscriptions s JOIN users u ON u.id=s.user_id SET s.starts_at=UTC_TIMESTAMP()-INTERVAL 40 DAY, s.expires_at=UTC_TIMESTAMP()-INTERVAL 1 MINUTE WHERE u.email='{email}';")
st, d = paid.call("GET", "billing/status")
check("expired: automatically back to free", d["data"]["plan"]["id"] == "free", d)
st, d = paid.call("GET", "reminders")
check("expired: reminders blocked again", st == 403, d)
st, d = vehicle(paid, 9)
check("expired: new vehicle blocked (free limit)", st == 403, d)
st, d = paid.call("GET", "vehicles")
check("expired: existing data kept (2 vehicles readable)", st == 200 and len(d["data"]) == 2, d)

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
