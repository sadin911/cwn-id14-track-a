"""M1: split.json + DATA-CARD.md + สำเนา data.yaml · ใช้ Training Set 2,605 และ Validation Set 114 ทั้งหมด · ไม่แตะ Test Set
usage: python make_split.py /workspace/data/css28 results/train"""
import json, sys
from collections import Counter
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import sha256_file, tag  # noqa: E402

ds, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
y = yaml.safe_load((ds / "data.yaml").read_text())
names = y["names"] if isinstance(y["names"], list) else [y["names"][k] for k in sorted(y["names"])]
(out / "data.yaml").write_text((ds / "data.yaml").read_text())
split, stats = {}, {}
for key, sub in (("train", "train"), ("val", "valid")):
    imgs = sorted(p for p in (ds / sub / "images").iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png"))
    split[key] = [{"id": p.stem, "sha256": sha256_file(p)} for p in imgs]
    c = Counter(); per_img_nh = 0
    for p in imgs:
        lab = ds / sub / "labels" / f"{p.stem}.txt"
        cls = [names[int(l.split()[0])] for l in lab.read_text().splitlines() if l.strip()] if lab.exists() else []
        c.update(cls); per_img_nh += "NO-Hardhat" in cls
    stats[key] = {"images": len(imgs), "boxes": sum(c.values()), "per_class": dict(c), "images_with_no_hardhat": per_img_nh}
assert len(split["train"]) == 2605 and len(split["val"]) == 114, f"จำนวนไม่ตรงโจทย์: {len(split['train'])} / {len(split['val'])}"
(out / "split.json").write_text(json.dumps(split))
rows = "\n".join(f"| {n} | {stats['train']['per_class'].get(n, 0)} | {stats['val']['per_class'].get(n, 0)} |" for n in names)
(out / "DATA-CARD.md").write_text(f"""# DATA-CARD · {tag()}

| เรื่อง | ค่า |
|---|---|
| Dataset | construction-site-safety รุ่น 28 (Roboflow Universe · CC BY 4.0) · รูปแบบ YOLO |
| Training Set | {stats['train']['images']} ภาพ · {stats['train']['boxes']} กรอบ (ใช้ทั้งหมด) |
| Validation Set | {stats['val']['images']} ภาพ · {stats['val']['boxes']} กรอบ (ใช้เลือก checkpoint และ conf_threshold) |
| Test Set | ไม่ใช้ (ห้ามตามโจทย์) |
| ภาพบวกจริง (มี NO-Hardhat ≥ 1) | train {stats['train']['images_with_no_hardhat']} · val {stats['val']['images_with_no_hardhat']} |
| คลาส | {len(names)} คลาสตาม data.yaml · โจทย์ใช้ Person · NO-Hardhat · NO-Mask · NO-Safety Vest |

## จำนวนกรอบต่อคลาส

| คลาส | train | val |
|---|---|---|
{rows}

หมายเหตุ: ภาพใน Training Set เป็นภาพตัดต่อ (Mosaic) ส่วน Validation Set เป็นภาพเดี่ยว
""")
print(json.dumps(stats, indent=1, ensure_ascii=False))
