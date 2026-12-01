import json, random, sys
from datetime import date, timedelta

OUT = sys.argv[1]
rng = random.Random(7)
ASOF = date(2026, 11, 30)

programs = [
    ("Surveillance Modernization", 12),
    ("Weather Data Integration", 0),
    ("Flight Data Exchange", 21),
    ("Ground Systems Upgrade", 3),
    ("Communications Refresh", -2),
    ("Safety Analytics", 6),
    ("Cloud Migration", 15),
    ("Cyber Hardening", 2),
]
names = ["Requirements baseline", "Design review", "Integration test",
         "Security assessment", "User acceptance", "Operational readiness"]

def status(v):
    return "On track" if v <= 5 else ("At risk" if v <= 20 else "Late")

milestones = []
for pi, (p, mu) in enumerate(programs):
    for i, n in enumerate(names):
        base = date(2026, 12, 1) + timedelta(days=pi * 9 + i * 34)
        v = max(-3, round(rng.gauss(mu, 6)))
        fc = base + timedelta(days=v)
        milestones.append({
            "program": p, "milestone": n,
            "baseline_date": base.isoformat(), "forecast_date": fc.isoformat(),
            "variance_days": v, "status": status(v),
        })

titles = ["Vendor delivery delay", "Data feed latency", "Staffing gap",
          "Requirement change", "Integration dependency", "Budget constraint",
          "Security findings backlog", "Test environment availability"]
owners = ["Program Manager", "Lead Engineer", "Data Lead", "Security Lead", "Contracts Lead"]
risks = []
for k in range(32):
    p = programs[rng.randrange(len(programs))][0]
    L = min(5, max(1, round(rng.gauss(3.2, 1.2))))
    I = min(5, max(1, round(rng.gauss(3.3, 1.2))))
    s = L * I
    sev = "High" if s >= 15 else ("Medium" if s >= 8 else "Low")
    risks.append({
        "risk_id": f"R-{101 + k}", "program": p, "title": rng.choice(titles),
        "likelihood": L, "impact": I, "score": s, "severity": sev,
        "trend": rng.choice(["Rising", "Steady", "Falling"]),
        "owner": rng.choice(owners),
        "due_date": (ASOF + timedelta(days=rng.randint(7, 90))).isoformat(),
    })

H = sum(1 for r in risks if r["severity"] == "High")
F = sum(1 for m in milestones if m["status"] != "On track")

def series(end, start):
    out = []
    for k in range(12):
        v = start + (end - start) * k / 11 + rng.uniform(-1.2, 1.2)
        out.append(max(0, round(v)))
    out[-1] = end
    return out

hs = series(H, max(1, H - 6))
fs = series(F, max(2, F - 14))
months = []
y, m = 2025, 12
for k in range(12):
    months.append(date(y, m, 1).isoformat())
    m += 1
    if m == 13: y, m = y + 1, 1
trend = [{"month": months[k], "high_risks": hs[k], "flagged_milestones": fs[k]} for k in range(12)]

def dump(name, rows, what):
    meta = [
        {"label": "Origin", "value": "Synthetic sample data for illustration. Not real program data."},
        {"label": "Made by", "value": "gen_sample.py (random seed 7), as-of 2026-11-30"},
        {"label": "Contents", "value": what},
    ]
    with open(f"{OUT}/{name}.json", "w") as f:
        json.dump({"rows": rows, "meta": meta}, f)

dump("milestones", milestones, "Upcoming milestones per program with baseline and forecast dates, slip in days, status (On track <=5 days, At risk 6-20, Late >20)")
dump("risks", risks, "Open risks with likelihood and impact (1-5), score = likelihood x impact, severity (High >=15, Medium 8-14, Low <8)")
dump("trend", trend, "Monthly counts of open high risks and flagged (at risk or late) milestones, Dec 2025 to Nov 2026")
print(len(milestones), len(risks), "high", H, "flagged", F, hs, fs)
