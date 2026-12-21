"""วัดคุณภาพผ่าน NGINX (http://127.0.0.1:8080) · 1 คำขอต่อ 1 รายการ · ส่งพร้อมกัน 4 · ตามลำดับ ORDER · ไม่ส่งซ้ำ

  --set hidden : ชุดวัดผลลับ (ไม่มีเฉลย) → results/quality/{baseline_predictions,predictions}.jsonl
  --set val    : validation ของตัวเอง (มีเฉลยจาก label) → results/train/val_predictions.jsonl (+ truth) และสรุปตัวชี้วัด

ตัวอย่าง:
  python eval.py --set hidden --model baseline --manifest hidden_eval/manifest.csv --items hidden_eval --out results/quality/baseline_predictions.jsonl
  python eval.py --set val --model trained --dataset /workspace/data/css28 --split results/train/split.json --out results/train/val_predictions.jsonl
"""
import argparse, asyncio, json, os, sys, time
from pathlib import Path

import aiohttp
import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CLASSES_USED, answer_from_raw, order, read_manifest, status_from_answer, tag, utc_ms, write_jsonl  # noqa: E402


def find(dirp: Path, iid: str) -> Path:
    for ext in (".jpg", ".jpeg", ".png", ""):
        if (dirp / f"{iid}{ext}").exists():
            return dirp / f"{iid}{ext}"
    raise FileNotFoundError(iid)


async def send(s, url, key, iid, path, model, tg):
    body = path.read_bytes()
    t_send = time.time(); status = 0; raw = None; err = None; rid = ups = None
    try:
        async with s.post(url, data=body, headers={"Authorization": f"Bearer {key}", "Content-Type": "image/png" if path.suffix == ".png" else "image/jpeg"}) as r:
            status, rid, ups = r.status, r.headers.get("X-Request-Id"), r.headers.get("X-Upstream")
            txt = await r.text()
            if status == 200:
                raw = json.loads(txt).get("raw")
            else:
                err = f"HTTP {status}"
    except asyncio.TimeoutError:
        err = "timeout"
    except (aiohttp.ClientError, json.JSONDecodeError) as e:
        err = f"{type(e).__name__}"
    t_recv = time.time()
    ans = answer_from_raw(raw) if raw is not None else None
    if raw is not None and ans is None:
        err = "แปลงคำตอบไม่ได้"
    return {"tag": tg, "id": iid, "model": model, "request_id": rid, "x_upstream": ups, "t_send": utc_ms(t_send), "t_recv": utc_ms(t_recv),
            "status": status, "raw": raw or {}, "answer": ans, "error": err}


def truth_counts(label_path: Path, names):
    ans = {k: 0 for k in CLASSES_USED}
    inv = {v: k for k, v in CLASSES_USED.items()}
    if label_path.exists():
        for line in label_path.read_text().splitlines():
            if line.strip():
                n = names[int(line.split()[0])]
                if n in inv:
                    ans[inv[n]] += 1
    return ans


def metrics(rows):
    """f1_no_hardhat ระดับภาพ + status_agreement ตามหัวข้อ 6 ของโจทย์"""
    tp = sum(1 for r in rows if r["truth"]["NH"] >= 1 and r["answer"] and r["answer"]["NH"] >= 1)
    fp = sum(1 for r in rows if r["truth"]["NH"] == 0 and r["answer"] and r["answer"]["NH"] >= 1)
    fn = sum(1 for r in rows if r["truth"]["NH"] >= 1 and not (r["answer"] and r["answer"]["NH"] >= 1))
    agree = sum(1 for r in rows if r["answer"] and status_from_answer(r["answer"]) == status_from_answer(r["truth"]))
    d = lambda a, b: round(a / b, 3) if b else 0.0
    return {"n": len(rows), "positives": tp + fn, "tp": tp, "fp": fp, "fn": fn, "recall_no_hardhat": d(tp, tp + fn),
            "precision_no_hardhat": d(tp, tp + fp), "f1_no_hardhat": d(2 * tp, 2 * tp + fp + fn),
            "status_agreement": round(agree / len(rows) * 100, 1) if rows else 0.0}


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--set", choices=["hidden", "val"], required=True)
    ap.add_argument("--model", choices=["baseline", "trained"], required=True)
    ap.add_argument("--url", default="http://127.0.0.1:8080/predict")
    ap.add_argument("--manifest"); ap.add_argument("--items")
    ap.add_argument("--dataset"); ap.add_argument("--split")
    ap.add_argument("--out", required=True); ap.add_argument("--concurrency", type=int, default=4)
    a = ap.parse_args()
    key = os.environ.get("AI_API_KEY") or sys.exit("ตั้ง AI_API_KEY ก่อน")
    tg = os.environ.get("STUDENT_TAG") or tag()
    if a.set == "hidden":
        ids = order(read_manifest(a.manifest)); paths = {i: find(Path(a.items), i) for i in ids}; truth = None
    else:
        ds = Path(a.dataset); names = yaml.safe_load((ds / "data.yaml").read_text())["names"]
        names = names if isinstance(names, list) else [names[k] for k in sorted(names)]
        val = json.load(open(a.split))["val"]; ids = order([v["id"] for v in val])
        paths = {i: find(ds / "valid" / "images", i) for i in ids}
        truth = {i: truth_counts(ds / "valid" / "labels" / f"{i}.txt", names) for i in ids}
    sem = asyncio.Semaphore(a.concurrency)
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=60)) as s:
        async def job(i):
            async with sem:
                r = await send(s, a.url, key, i, paths[i], a.model, tg)
                if truth:
                    r["truth"] = truth[i]
                return r
        rows = await asyncio.gather(*(job(i) for i in ids))
    rows.sort(key=lambda r: ids.index(r["id"]))
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    write_jsonl(a.out, rows, mode="a" if a.set == "val" else "w")   # val: baseline + trained อยู่ไฟล์เดียวกัน
    errs = sum(1 for r in rows if r["error"])
    print(f"[eval] set={a.set} model={a.model} n={len(rows)} errors={errs} -> {a.out}", flush=True)
    if truth:
        m = metrics(rows)
        summ = Path(a.out).with_name("val_summary.json")
        allm = json.loads(summ.read_text()) if summ.exists() else {}
        allm[a.model] = m
        summ.write_text(json.dumps(allm, indent=2))
        print(f"[eval] {a.model}: {m}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
