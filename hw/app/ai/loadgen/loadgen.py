"""loadgen ตาม protocol การวัด Serving ของแทร็ก A (ตายตัวตามโจทย์กลาง)

- ผู้ใช้จำลอง closed-loop think time 0 · ผู้ใช้ u ส่งคำขอครั้งที่ j ด้วยรายการ ORDER[(u + j) % len(ORDER)]
- ต่อขั้น: warm-up 10 วินาที + วัด 60 วินาที · timeout ต่อคำขอ 60 วินาที · error = HTTP ไม่ใช่ 200 / timeout / เชื่อมต่อไม่ได้
- หยุดเมื่อไม่ผ่าน SLO 2 ขั้นติดกัน หรือครบทุกขั้น · บันทึกทุกคำขอ (รวม warm-up และ error) ลง loadgen_raw.jsonl
- --failover: ผู้ใช้ N_f คน 90 วินาทีไม่มี warm-up · วินาทีที่ 30 รัน --stop-cmd · เขียน failover_timeline.json

ตัวอย่าง (บนเครื่องที่เช่า):
  python loadgen.py --config c3 --manifest hidden_eval/manifest.csv --items hidden_eval --out results/serving/loadgen_raw.jsonl
  python loadgen.py --failover --users 32 --stop-cmd "bash ../serve/cluster.sh kill-gpu 1" --manifest ... --items ...
"""
import argparse, asyncio, json, math, os, sys, time
from pathlib import Path

import aiohttp

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import order, read_manifest, tag, utc_ms  # noqa: E402

LEVELS_A = [1, 2, 4, 8, 16, 32, 48, 64, 96, 128, 192, 256]
WARMUP, MEASURE, TIMEOUT = 10.0, 60.0, 60.0
S = float(os.environ.get("LOADGEN_TIME_SCALE", "1"))  # ซ้อมบนเครื่องเราเท่านั้น (เช่น 0.1) · วัดจริงต้องเป็น 1


def p_nearest(xs, q):
    xs = sorted(xs)
    return xs[math.ceil(q * len(xs)) - 1] if xs else None


def find_item(items_dir: Path, item_id: str) -> Path:
    for ext in (".jpg", ".jpeg", ".png", ""):
        p = items_dir / f"{item_id}{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(item_id)


async def one(session, url, key, body, ctype):
    t_start = time.time(); t_first = t_end = None; status = 0; err = None; rid = ups = None
    try:
        async with session.post(url, data=body, headers={"Authorization": f"Bearer {key}", "Content-Type": ctype}) as r:
            t_first = time.time()
            status = r.status
            rid, ups = r.headers.get("X-Request-Id"), r.headers.get("X-Upstream")
            await r.read()
            t_end = time.time()
            if status != 200:
                err = f"HTTP {status}"
    except asyncio.TimeoutError:
        err = "timeout"
    except aiohttp.ClientError as e:
        err = f"connect: {type(e).__name__}"
    return dict(request_id=rid, x_upstream=ups, status=status, error=err, t_start=t_start, t_first=t_first, t_end=t_end)


async def run_level(url, key, items, ids, n, duration, rows_meta, stop_at=None):
    """ผู้ใช้ n คน closed-loop จนครบ duration วินาที · คืนรายการผลต่อคำขอ"""
    out = []
    t0 = time.time()
    timeout = aiohttp.ClientTimeout(total=TIMEOUT)
    conn = aiohttp.TCPConnector(limit=0, force_close=False)
    async with aiohttp.ClientSession(timeout=timeout, connector=conn) as s:
        async def user(u):
            j = 0
            while time.time() - t0 < duration:
                iid = ids[(u + j) % len(ids)]
                body, ctype = items[iid]
                r = await one(s, url, key, body, ctype)
                out.append({**rows_meta, "user": u, "item_id": iid, **r})
                j += 1
        await asyncio.gather(*(user(u) for u in range(n)))
    return out


def to_row(r, tg):
    return {"tag": tg, "request_id": r["request_id"], "x_upstream": r["x_upstream"], "status": r["status"], "error": r["error"],
            "config": r["config"], "n": r["n"], "run": r["run"], "user": r["user"], "item_id": r["item_id"],
            "level_start": utc_ms(r["level_start"]), "t_start": utc_ms(r["t_start"]),
            "t_first": utc_ms(r["t_first"]) if r["t_first"] else None, "t_end": utc_ms(r["t_end"]) if r["t_end"] else None}


def level_stats(rows, level_start, slo_ms):
    counted = [r for r in rows if level_start + WARMUP * S <= r["t_start"] < level_start + (WARMUP + MEASURE) * S]
    ok = [r for r in counted if r["error"] is None]
    err_rate = (len(counted) - len(ok)) / len(counted) * 100 if counted else 100.0
    p95 = p_nearest([(r["t_end"] - r["t_start"]) * 1000 for r in ok], 0.95)
    passed = bool(counted) and p95 is not None and p95 <= slo_ms and err_rate < 1.0
    return dict(requests=len(counted), error_rate_pct=round(err_rate, 3), throughput_rps=round(len(ok) / (MEASURE * S), 3),
                p95_ms=round(p95, 1) if p95 is not None else None, passed=passed)


def next_run(out_path, config, n):
    if not out_path.exists():
        return 1
    runs = [json.loads(l)["run"] for l in out_path.open() if f'"config": "{config}"' in l and json.loads(l)["n"] == n]
    return max(runs, default=0) + 1


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="http://127.0.0.1:8080/predict")
    ap.add_argument("--manifest", required=True); ap.add_argument("--items", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--config", choices=["c1", "c2", "c3"], default="c3")
    ap.add_argument("--levels", default=",".join(map(str, LEVELS_A)))
    ap.add_argument("--slo-p95-ms", type=float, default=500.0)
    ap.add_argument("--failover", action="store_true"); ap.add_argument("--users", type=int, default=0)
    ap.add_argument("--stop-cmd", default=""); ap.add_argument("--timeline", default="")
    ap.add_argument("--stopped-upstreams", default="127.0.0.1:8201,127.0.0.1:8202,127.0.0.1:8203,127.0.0.1:8204")
    a = ap.parse_args()
    key = os.environ.get("AI_API_KEY") or sys.exit("ตั้ง AI_API_KEY ก่อน")
    if S != 1:
        print(f"[loadgen] LOADGEN_TIME_SCALE={S} — โหมดซ้อม ห้ามใช้ผลนี้เป็นหลักฐาน", flush=True)
    tg = os.environ.get("STUDENT_TAG") or tag()
    ids = order(read_manifest(a.manifest))
    items = {}
    for i in ids:
        p = find_item(Path(a.items), i)
        items[i] = (p.read_bytes(), "image/png" if p.suffix == ".png" else "image/jpeg")
    out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)

    if a.failover:
        n = a.users or sys.exit("--failover ต้องมี --users = max(1, floor(capacity_c3 × 0.5))")
        t0 = time.time(); tl = {"tag": tg, "t0_utc": utc_ms(t0), "n_users": n, "stopped_upstreams": a.stopped_upstreams.split(",")}
        meta = {"config": "failover", "n": n, "run": next_run(out, "failover", n), "level_start": t0}
        async def stopper():
            await asyncio.sleep(30.0 * S - (time.time() - t0))
            tl["stop_utc"] = utc_ms()
            if a.stop_cmd:  # รันแบบ async ไม่บล็อก event loop (ไม่งั้นเวลาจบคำขอจะคลาดจาก $msec ของ NGINX)
                proc = await asyncio.create_subprocess_shell(a.stop_cmd)
                await proc.wait()
            print(f"[failover] stopped GPU 1 group at +{time.time() - t0:.1f}s", flush=True)
        res, _ = await asyncio.gather(run_level(a.url, key, items, ids, n, 90.0 * S, meta), stopper())
        tl["restart_utc"] = None
        with out.open("a") as f:
            for r in res:
                f.write(json.dumps(to_row(r, tg)) + "\n")
        bins = {"0_30": (0, 30), "30_40": (30, 40), "40_90": (40, 90)}
        errs = {k: sum(1 for r in res if r["error"] and lo * S <= r["t_start"] - t0 < hi * S) for k, (lo, hi) in bins.items()}
        print(f"[failover] users={n} requests={len(res)} errors={errs} pass={errs['40_90'] == 0}", flush=True)
        Path(a.timeline or out.parent / "failover_timeline.json").write_text(json.dumps(tl, indent=2))
        return

    fails = 0
    for n in [int(x) for x in a.levels.split(",")]:
        start = time.time()
        meta = {"config": a.config, "n": n, "run": next_run(out, a.config, n), "level_start": start}
        res = await run_level(a.url, key, items, ids, n, (WARMUP + MEASURE) * S, meta)
        with out.open("a") as f:
            for r in res:
                f.write(json.dumps(to_row(r, tg)) + "\n")
        st = level_stats(res, start, a.slo_p95_ms)
        print(f"[{a.config}] N={n:>3} run={meta['run']} req={st['requests']:>6} err={st['error_rate_pct']:.2f}% "
              f"p95={st['p95_ms']} ms thr={st['throughput_rps']} rps -> {'PASS' if st['passed'] else 'FAIL'}", flush=True)
        fails = 0 if st["passed"] else fails + 1
        if fails >= 2:
            break


if __name__ == "__main__":
    asyncio.run(main())
