"""ค่าที่ใช้ร่วมกันของสคริปต์ฝั่ง GPU (ข้อ 7 SiteGate · แทร็ก A)"""
import csv, re, datetime, hashlib, json, os

EXAMINEE, TRACK = 14, "a"
CLASSES_USED = {"P": "Person", "NH": "NO-Hardhat", "NM": "NO-Mask", "NV": "NO-Safety Vest"}


def nonce() -> str:
    n = os.environ.get("NONCE", "").strip()
    if not re.fullmatch(r"[a-z0-9]{6,}", n):
        raise SystemExit("ตั้ง NONCE ของข้อนี้ก่อน (a-z0-9 · จาก Google Sheet ของผู้สอน)")
    return n


def tag(n: str | None = None) -> str:
    return f"hw-{EXAMINEE}{TRACK}-{(n or nonce())[:6]}"


def seed(n: str | None = None) -> int:
    return int(hashlib.sha256((n or nonce()).encode()).hexdigest()[:8], 16)


def order(ids, n: str | None = None):
    n = n or nonce()
    return sorted(ids, key=lambda i: hashlib.sha256(f"{n}:{i}".encode()).hexdigest())


def utc_ms(t: float | None = None) -> str:
    d = datetime.datetime.fromtimestamp(t, datetime.timezone.utc) if t is not None else datetime.datetime.now(datetime.timezone.utc)
    return d.strftime("%Y-%m-%dT%H:%M:%S.") + f"{d.microsecond // 1000:03d}Z"


def sha256_file(path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def read_manifest(path):
    with open(path, newline="") as f:
        return [r["id"] for r in csv.DictReader(f)]


def answer_from_raw(raw):
    """raw → answer: นับกรอบที่ conf >= conf_threshold ของ 4 คลาส (ตรงกับ web/lib/problem.js)"""
    if not isinstance(raw, dict) or not isinstance(raw.get("boxes"), list):
        return None
    th = float(raw["conf_threshold"])
    ans = {k: 0 for k in CLASSES_USED}
    for b in raw["boxes"]:
        if float(b["conf"]) >= th:
            for k, c in CLASSES_USED.items():
                if b["cls"] == c:
                    ans[k] += 1
    return ans


def status_from_answer(a):
    """R1–R4 + G7 (ตรงกับ web/lib/problem.js)"""
    P, NH, NM, NV = a["P"], a["NH"], a["NM"], a["NV"]
    if P == 0 or P >= 16:
        return "INVALID"
    rank = {"OK": 0, "WARN": 1, "ALERT": 2}
    s = "OK"
    def up(x):
        nonlocal s
        s = x if rank[x] > rank[s] else s
    if NH >= 1: up("ALERT")
    if NM >= 2: up("ALERT")
    elif NM == 1: up("WARN")
    if NV >= 1: up("ALERT" if NV * 100 > 50 * P else "WARN")
    return s


def write_jsonl(path, rows, mode="a"):
    with open(path, mode) as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
