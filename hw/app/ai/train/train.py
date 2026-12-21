"""M2: Fine-tune yolo11s.pt (COCO) 10 คลาส บน GPU 0 · ≤ 60 นาที · seed จาก nonce
บันทึก: train-log.csv (ทุก optimizer step) · val-log.csv (ทุก epoch) · baseline.pt (จบ epoch 3) · best.pt · train-config.json · model-card.json · curves.png

usage: CUDA_VISIBLE_DEVICES=0 python train.py --data /workspace/data/css28 --out results/train --weights /workspace/weights [--epochs 30]
"""
import argparse, csv, json, shutil, sys, time
from pathlib import Path

import torch
import yaml
from ultralytics import YOLO

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import seed, sha256_file, tag, utc_ms  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--data", required=True); ap.add_argument("--out", required=True); ap.add_argument("--weights", required=True)
ap.add_argument("--epochs", type=int, default=30); ap.add_argument("--imgsz", type=int, default=640)
ap.add_argument("--batch", type=int, default=32); ap.add_argument("--budget-min", type=float, default=50.0)
ap.add_argument("--fraction", type=float, default=1.0)  # ซ้อมบนเครื่องเราเท่านั้น
a = ap.parse_args()
assert a.epochs >= 10, "โจทย์บังคับ ≥ 10 epoch"
TAG, SEED = tag(), seed()
ds, out, W = Path(a.data), Path(a.out), Path(a.weights)
out.mkdir(parents=True, exist_ok=True); W.mkdir(parents=True, exist_ok=True)
src = yaml.safe_load((ds / "data.yaml").read_text())
cfg = {"path": str(ds), "train": "train/images", "val": "valid/images", "names": src["names"]}   # ไม่มี test
data_yaml = W / "data_abs.yaml"; data_yaml.write_text(yaml.safe_dump(cfg, sort_keys=False))

tlog = open(out / "train-log.csv", "w", newline=""); tw = csv.writer(tlog); tw.writerow(["tag", "ts_utc", "step", "epoch", "train_loss", "lr", "gpu_mem_mb"])
vlog = open(out / "val-log.csv", "w", newline=""); vw = csv.writer(vlog); vw.writerow(["tag", "ts_utc", "epoch", "step", "val_loss", "val_metric"])
STEP = 0; T0 = time.time(); STARTED = utc_ms()


def on_batch_end(tr):
    global STEP
    STEP += 1
    li = tr.loss_items
    li = [float(v) for v in li.values()] if isinstance(li, dict) else (li.detach().cpu().tolist() if li is not None else [0.0])
    mem = torch.cuda.max_memory_reserved() / 2**20 if torch.cuda.is_available() else 0
    tw.writerow([TAG, utc_ms(), STEP, tr.epoch + 1, f"{sum(li):.6f}", f"{tr.optimizer.param_groups[0]['lr']:.8f}", f"{mem:.0f}"])
    if STEP % 20 == 0:
        tlog.flush()


def on_model_save(tr):
    if tr.epoch + 1 == 3:   # Baseline = checkpoint ที่บันทึกเมื่อจบ epoch ที่ 3 ของการเทรนครั้งเดียวกัน
        shutil.copy(tr.last, W / "baseline.pt"); print(f"[train] baseline.pt saved at end of epoch 3", flush=True)


def tloss_sum(tr):
    t = tr.tloss
    return sum(float(v) for v in t.values()) if isinstance(t, dict) else (float(t.sum()) if t is not None else 0.0)


SEEN = set()


def on_fit_epoch_end(tr):
    if tr.epoch in SEEN or tr.epoch >= tr.epochs:   # ultralytics เรียกซ้ำตอน final validation ของ best.pt หลังจบ → ไม่นับเป็น epoch ใหม่
        return
    SEEN.add(tr.epoch)
    m = tr.metrics
    vl = sum(float(m.get(k, 0)) for k in ("val/box_loss", "val/cls_loss", "val/dfl_loss"))
    vw.writerow([TAG, utc_ms(), tr.epoch + 1, STEP, f"{vl:.6f}", f"{float(m.get('metrics/mAP50(B)', 0)):.6f}"]); vlog.flush()
    el = (time.time() - T0) / 60
    print(f"[progress] epoch {tr.epoch + 1}/{tr.epochs} train_loss={tloss_sum(tr):.3f} "
          f"val_loss={vl:.3f} mAP50={float(m.get('metrics/mAP50(B)', 0)):.4f} elapsed={el:.1f}min", flush=True)
    if el > a.budget_min and tr.epoch + 1 >= 10:   # กันเกิน 60 นาที: จบหลัง epoch นี้
        print(f"[train] budget {a.budget_min} min reached → stop after epoch {tr.epoch + 1}", flush=True)
        tr.epochs = tr.epoch + 1; tr.stop = True


model = YOLO("yolo11s.pt")
for ev, fn in (("on_train_batch_end", on_batch_end), ("on_model_save", on_model_save), ("on_fit_epoch_end", on_fit_epoch_end)):
    model.add_callback(ev, fn)
res = model.train(data=str(data_yaml), epochs=a.epochs, imgsz=a.imgsz, batch=a.batch, seed=SEED, deterministic=True, device=0 if torch.cuda.is_available() else "cpu",
                  workers=8, project=str(W), name="run", exist_ok=True, fraction=a.fraction, plots=False, val=True, patience=0)
train_seconds = time.time() - T0
tlog.close(); vlog.close()
run = W / "run" / "weights"
shutil.copy(run / "best.pt", W / "best.pt")
(out / "weights").mkdir(exist_ok=True)   # recorder ต้องเห็น sha256 ของ asset ใน Release ใต้ ~/hw/results/train/weights/ ก่อน teardown (K5)
for n in ("best.pt", "baseline.pt"):
    shutil.copy(W / n, out / "weights" / n)
best_epoch = 0
with open(out / "val-log.csv") as f:
    rows = list(csv.DictReader(f)); best_epoch = int(max(rows, key=lambda r: float(r["val_metric"]))["epoch"]) if rows else 0
files = [{"name": n, "sha256": sha256_file(W / n), "bytes": (W / n).stat().st_size} for n in ("best.pt", "baseline.pt")]
(out / "model-card.json").write_text(json.dumps({"tag": TAG, "base_model": "yolo11s.pt", "train_seconds": round(train_seconds, 1), "best_epoch": best_epoch, "files": files}, indent=2))
tc = {"tag": TAG, "base_model": "yolo11s.pt", "method": "finetune", "seed": SEED, "epochs": len(rows), "epochs_planned": a.epochs, "batch_size": a.batch,
      "learning_rate": 0.01, "optimizer": "auto (ultralytics)", "image_size": a.imgsz, "gpus": 1, "conf_threshold": None,
      "selected_checkpoint": "best.pt (mAP50 สูงสุดบน validation · ultralytics fitness)", "baseline_checkpoint": "baseline.pt (end of epoch 3)",
      "train_seconds": round(train_seconds, 1), "total_optimizer_steps": STEP, "started_utc": STARTED, "finished_utc": utc_ms(),
      "device": torch.cuda.get_device_name(0) if torch.cuda.is_available() else "cpu", "splits_used": {"train": "train (2,605)", "val": "valid (114)", "test": "not used"}}
(out / "train-config.json").write_text(json.dumps(tc, indent=2, ensure_ascii=False))
try:
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    with open(out / "train-log.csv") as f:
        t = list(csv.DictReader(f))
    fig, ax = plt.subplots(1, 2, figsize=(11, 4))
    ax[0].plot([int(r["step"]) for r in t], [float(r["train_loss"]) for r in t], lw=.6, label="train_loss (step)")
    ax[0].plot([int(r["step"]) for r in rows], [float(r["val_loss"]) for r in rows], "o-", label="val_loss (epoch)"); ax[0].legend(); ax[0].set_xlabel("step")
    ax[1].plot([int(r["epoch"]) for r in rows], [float(r["val_metric"]) for r in rows], "o-"); ax[1].set_title("val mAP50"); ax[1].set_xlabel("epoch")
    fig.suptitle(TAG); fig.tight_layout(); fig.savefig(out / "curves.png", dpi=110)
except Exception as e:
    print("curves.png:", e)
print(f"[done] {len(rows)} epochs · {train_seconds / 60:.1f} min · best_epoch {best_epoch} · {[(f['name'], f['sha256'][:12]) for f in files]}", flush=True)
