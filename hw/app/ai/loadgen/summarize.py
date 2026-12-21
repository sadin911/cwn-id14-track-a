"""คำนวณ summary.json จาก loadgen_raw.jsonl ด้วยนิยามเดียวกับ hw_checker (แทร็ก A)
usage: python summarize.py results/serving/loadgen_raw.jsonl results/serving/failover_timeline.json > results/serving/summary.json
"""
import datetime, json, math, sys
from collections import defaultdict

SLO = {"p95_latency_ms": 500, "error_rate_pct_lt": 1.0}
ts = lambda s: datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=datetime.timezone.utc).timestamp() if s else None
def p_nearest(xs, q):
    xs = sorted(xs); return xs[math.ceil(q * len(xs)) - 1] if xs else None

rows = [json.loads(l) for l in open(sys.argv[1])]
tl = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
out = {"slo": SLO}
groups = defaultdict(list)
for r in rows:
    groups[(r["config"], r["n"], r["run"])].append(r)
for cfg in ("c1", "c2", "c3"):
    levels = []
    for (c, n, run), rs in sorted(groups.items(), key=lambda kv: (kv[0][1], kv[0][2])):
        if c != cfg:
            continue
        L = ts(rs[0]["level_start"])
        cnt = [r for r in rs if L + 10 <= ts(r["t_start"]) < L + 70]
        ok = [r for r in cnt if r["error"] is None]
        err = (len(cnt) - len(ok)) / len(cnt) * 100 if cnt else 100.0
        p95 = p_nearest([(ts(r["t_end"]) - ts(r["t_start"])) * 1000 for r in ok], 0.95)
        levels.append({"n": n, "run": run, "requests": len(cnt), "error_rate_pct": round(err, 4), "throughput_rps": round(len(ok) / 60, 4),
                       "p95_ms": round(p95, 2) if p95 is not None else None,
                       "pass": bool(cnt) and p95 is not None and p95 <= SLO["p95_latency_ms"] and err < 1.0})
    first = [l for l in levels if l["run"] == 1]
    out[cfg] = {"capacity": max([l["n"] for l in first if l["pass"]], default=0), "levels": levels}
fo = [r for r in rows if r["config"] == "failover" and r.get("run", 1) == 1]   # hw_checker ใช้รอบแรก
if fo and tl:
    t0 = ts(tl["t0_utc"]); stop = ts(tl["stop_utc"]) - t0 if tl.get("stop_utc") else 30.0
    def win(r):   # ข้อกำหนด: คำขอที่เริ่มก่อนวินาทีที่ 30 แต่ยังไม่จบตอนหยุด upstream นับเป็นของช่วง [30, 40)
        s = ts(r["t_start"]) - t0; en = ts(r["t_end"]) - t0 if r.get("t_end") else float("inf")
        return 30.0 if s < 30 and en >= stop else s
    e = lambda lo, hi: sum(1 for r in fo if r["error"] and lo <= win(r) < hi)
    out["failover"] = {"n_users": tl["n_users"], "errors_0_30": e(0, 30), "errors_30_40": e(30, 40), "errors_40_90": e(40, 90), "pass": e(40, 90) == 0}
print(json.dumps(out, indent=2))
