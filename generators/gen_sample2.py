import json, random, sys
OUT = sys.argv[1]
rng = random.Random(11)
# program, BAC $M, SPI now, CPI now, requirements total
P = [
 ("Surveillance Modernization", 48, 0.93, 0.96, 112),
 ("Weather Data Integration", 22, 1.01, 1.04, 64),
 ("Flight Data Exchange", 65, 0.84, 0.88, 140),
 ("Ground Systems Upgrade", 90, 0.99, 0.98, 128),
 ("Communications Refresh", 30, 1.03, 1.02, 72),
 ("Safety Analytics", 18, 0.97, 1.05, 54),
 ("Cloud Migration", 75, 0.89, 0.91, 120),
 ("Cyber Hardening", 40, 1.00, 0.94, 96),
]
months = []
y, m = 2025, 12
for k in range(12):
    months.append(f"{y}-{m:02d}-01"); m += 1
    if m == 13: y, m = y + 1, 1
evm = []
for name, bac, spi, cpi, _ in P:
    for k in range(12):
        t = (k + 1) / 12
        s = 3*t*t - 2*t**3
        pv = bac * 0.55 * s
        sp = 1 + (spi - 1) * (t ** 1.3) + rng.uniform(-.004, .004)
        cp = 1 + (cpi - 1) * (t ** 1.3) + rng.uniform(-.004, .004)
        if k == 11: sp, cp = spi, cpi
        ev = pv * sp
        ac = ev / cp
        evm.append({"program": name, "month": months[k], "bac": bac,
                    "pv": round(pv, 2), "ev": round(ev, 2), "ac": round(ac, 2)})
reqs = []
for name, bac, spi, cpi, tot in P:
    vf = min(.62, max(.22, .30 + (spi - .85) * 1.7 + rng.uniform(-.03, .03)))
    ver = round(tot * vf)
    tst = round(tot * rng.uniform(.14, .22))
    dsg = round(tot * rng.uniform(.18, .26))
    ns = tot - ver - tst - dsg
    reqs.append({"program": name, "total": tot, "verified": ver, "in_test": tst,
                 "in_design": dsg, "not_started": ns})
def dump(n, rows, what):
    meta = [{"label": "Origin", "value": "Synthetic sample data for illustration. Not real program data."},
            {"label": "Made by", "value": "gen_sample2.py (random seed 11), as-of 2026-11-30"},
            {"label": "Contents", "value": what}]
    json.dump({"rows": rows, "meta": meta}, open(f"{OUT}/{n}.json", "w"))
dump("evm", evm, "Cumulative planned value (pv), earned value (ev) and actual cost (ac) in $M by program and month, Dec 2025 to Nov 2026, with budget at completion (bac). Cost index = ev/ac, schedule index = ev/pv")
dump("reqs", reqs, "Requirement counts by program and verification stage: verified, in test, in design, not started")
print(len(evm), len(reqs), [r["not_started"] for r in reqs])
