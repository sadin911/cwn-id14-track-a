"""เลือก conf_threshold 1 ค่าจาก validation เท่านั้น (best.pt · ทุกกรอบ conf ≥ 0.10 · กวาด 0.10–0.90 ทีละ 0.05)
เกณฑ์: f1_no_hardhat สูงสุด · เสมอกันใช้ status_agreement · เขียนค่าลง train-config.json
usage: python select_conf.py --data /workspace/data/css28 --weights /workspace/weights/best.pt --out results/train"""
import argparse, json, sys
from pathlib import Path

import yaml
from ultralytics import YOLO

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CLASSES_USED, status_from_answer  # noqa: E402

ap = argparse.ArgumentParser(); ap.add_argument("--data", required=True); ap.add_argument("--weights", required=True); ap.add_argument("--out", required=True)
ap.add_argument("--imgsz", type=int, default=640)
a = ap.parse_args()
ds = Path(a.data); y = yaml.safe_load((ds / "data.yaml").read_text())
names = y["names"] if isinstance(y["names"], list) else [y["names"][k] for k in sorted(y["names"])]
inv = {v: k for k, v in CLASSES_USED.items()}
imgs = sorted(p for p in (ds / "valid" / "images").iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
truth, preds = [], []
model = YOLO(a.weights)
for p in imgs:
    t = {k: 0 for k in CLASSES_USED}
    lab = ds / "valid" / "labels" / f"{p.stem}.txt"
    for l in (lab.read_text().splitlines() if lab.exists() else []):
        if l.strip() and names[int(l.split()[0])] in inv:
            t[inv[names[int(l.split()[0])]]] += 1
    truth.append(t)
    r = model.predict(str(p), imgsz=a.imgsz, conf=0.10, verbose=False)[0]
    preds.append([(model.names[int(c)], float(s)) for c, s in zip(r.boxes.cls.cpu().numpy(), r.boxes.conf.cpu().numpy())])
sweep = []
for th in [round(0.10 + 0.05 * i, 2) for i in range(17)]:
    ans = [{k: sum(1 for c, s in pr if s >= th and c == v) for k, v in CLASSES_USED.items()} for pr in preds]
    tp = sum(1 for a_, t in zip(ans, truth) if a_["NH"] >= 1 and t["NH"] >= 1); fp = sum(1 for a_, t in zip(ans, truth) if a_["NH"] >= 1 and t["NH"] == 0)
    fn = sum(1 for a_, t in zip(ans, truth) if a_["NH"] == 0 and t["NH"] >= 1)
    f1 = round(2 * tp / (2 * tp + fp + fn), 3) if (2 * tp + fp + fn) else 0.0
    sa = round(sum(status_from_answer(a_) == status_from_answer(t) for a_, t in zip(ans, truth)) / len(ans) * 100, 1)
    sweep.append({"conf_threshold": th, "f1_no_hardhat": f1, "status_agreement": sa, "tp": tp, "fp": fp, "fn": fn})
best = max(sweep, key=lambda s: (s["f1_no_hardhat"], s["status_agreement"], -s["conf_threshold"]))
cfgp = Path(a.out) / "train-config.json"; cfg = json.loads(cfgp.read_text()) if cfgp.exists() else {}
cfg["conf_threshold"] = best["conf_threshold"]; cfg["conf_selection"] = {"metric": "f1_no_hardhat on validation (114) · tie → status_agreement", "sweep": sweep}
cfgp.write_text(json.dumps(cfg, indent=2, ensure_ascii=False))
print(f"[select] conf_threshold={best['conf_threshold']} f1={best['f1_no_hardhat']} status_agreement={best['status_agreement']}")
