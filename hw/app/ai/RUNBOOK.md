# RUNBOOK · ข้อ 7 SiteGate บนเครื่องที่เช่า (เครดิตจำกัด → ทำตามลำดับนี้ ไม่ลองผิดลองถูกบนเครื่อง)

ทุกสคริปต์ในโฟลเดอร์นี้ซ้อมบนเครื่องเราแล้ว (ดู "ซ้อมแล้ว" ท้ายไฟล์) · ช่วงเวลาเป็นค่าประมาณบน 2× GPU ระดับ RTX 3090

| ช่วง (PHASE) | คำสั่ง | เวลาประมาณ |
|---|---|---|
| setup | `pip install -r requirements.txt` · clone `evidence-live` · เปิด `recorder.py` · `python train/download.py /workspace/data/css28` | 10 นาที |
| data | `python train/make_split.py /workspace/data/css28 ~/hw/results/train` | 1 นาที |
| train | `CUDA_VISIBLE_DEVICES=0 python train/train.py --data /workspace/data/css28 --out ~/hw/results/train --weights ~/hw/weights --epochs 30` (หยุดเองเมื่อเกิน 50 นาที) · timelapse ทุก 20 วินาที | 30–50 นาที |
| select | `python train/select_conf.py --data /workspace/data/css28 --weights ~/hw/weights/best.pt --out ~/hw/results/train` | 1 นาที |
| serve | `bash serve/cluster.sh up c3 --per-gpu 2` → ต่อเว็บบนเครื่องเรา (SSH tunnel 8080) ส่ง 10 รายการแรกของ ORDER | 5 นาที |
| eval | baseline: `MODEL_PATH=~/hw/weights/baseline.pt bash serve/cluster.sh up c3 --per-gpu 2` แล้ว `python eval/eval.py --set hidden --model baseline ...` · val ด้วย `--set val` · จากนั้นสลับเป็น best.pt แล้วรัน `--model trained` ทั้ง 2 ชุด | 5 นาที |
| load | `cluster.sh up c1` → `loadgen.py --config c1` · `up c2` → `--config c2` · `up c3` → `--config c3` (แต่ละแบบหยุดเองเมื่อไม่ผ่าน SLO 2 ขั้นติดกัน) | 15–25 นาที |
| failover | `python loadgen/loadgen.py --failover --users <⌊capacity_c3 × 0.5⌋> --stop-cmd "bash serve/cluster.sh kill-gpu 1" ...` | 2 นาที |
| teardown | `python loadgen/summarize.py ... > summary.json` · รวม timelapse · คัดลอก `~/hw/results/` กลับ · รอ recorder push · **ลบเครื่อง** | 10 นาที |

## กติกาที่สคริปต์บังคับไว้แล้ว

- `common.py`: ป้ายเครื่อง `hw-14a-<nonce6>` · seed = int(sha256(NONCE)[:8], 16) · ORDER = เรียง id ด้วย sha256(NONCE:id)
- `serve/server.py`: คืนทุกกรอบที่ conf ≥ 0.10 พร้อม `conf_threshold` ที่เลือกจาก validation
- `serve/cluster.sh`: upstream เฉพาะ 127.0.0.1 · พอร์ต 81xx = GPU 0 · 82xx = GPU 1 · `least_conn` + `proxy_next_upstream error timeout non_idempotent` · ล็อกไฟล์เดียวต่อเนื่องที่ `~/hw/results/serving/`
- API key อยู่ที่ `~/hw/api_key.env` และ `/root/hw/secrets/api_key_map.conf` (chmod 600) **ไม่อยู่ใน nginx.conf ที่ส่ง** · cluster.sh จะหยุดถ้าพบ key ในไฟล์ conf
- `loadgen/loadgen.py`: protocol ตายตัว (warm-up 10 + วัด 60 วินาที · nearest-rank · timeout 60 วินาที) · บันทึกทุกคำขอ · ห้ามตั้ง `LOADGEN_TIME_SCALE` ตอนวัดจริง

## ซ้อมแล้ว (2026-12-21 บนเครื่องเรา · ไม่ใช่หลักฐาน)

- loadgen + failover ยิงผ่าน NGINX ของโหมดจำลอง: `request_id` ทุกคำขอพบใน `nginx_access.log` · `X-Upstream` ตรงกัน · เวลา `t_end` ต่างจาก `$msec` ไม่เกิน 6 ms
- train.py บนชุดข้อมูลจำลอง 24 ภาพ 10 epoch: ได้ train-log / val-log / baseline.pt (epoch 3) / best.pt / curves.png / model-card.json
- select_conf.py · server.py (micro-batching รวมได้ batch 32) · eval.py --set hidden
- cluster.sh ใน container nginx:1.27 (NGINX_MODE=native · FAKE=1): c1 / c2 / c3 (8 พอร์ต) · reload · failover kill-gpu 1 → error ช่วง 40–90 วินาที = 0 · ไม่มี key → 401 · key ผิด → 401
- ยังไม่ได้ซ้อม: udocker บนเครื่อง Vast จริง (ใช้วิธีเดียวกับ LAB 6) · CUDA · ข้อมูลจริงจาก Roboflow

## ของจากผู้สอน (t0_kit · ได้รับ 2026-12-21)

- `recorder.py` รุ่น 1.0-rc1 · sha256 `954d3c36115e00a9f0d90f5f1024283e3d6addc6126e3ac0ead50517545d4f3a` (ตรวจแล้วตรง) · **ห้ามแก้**
- ชุดวัดผลลับ 82 ภาพ · sha256 ทุกไฟล์ตรง `manifest.csv` แล้ว · commit เฉพาะ `hw/results/quality/manifest.csv` · ไฟล์ input ไม่ commit
- image: `pytorch/pytorch:<รุ่น>-cuda12.x-cudnn9-runtime` (ไม่ใช้ `vastai/pytorch`) · ตรวจ `python3 -c "import torch;print(torch.cuda.is_available(), torch.cuda.device_count())"` ต้องได้ `True 2`

## คำสั่งบนเครื่องที่เช่า (ตามลำดับ)

```bash
mkdir -p ~/hw/results && echo setup > ~/hw/PHASE
export GH_EVIDENCE_TOKEN=github_pat_...   # พิมพ์ใน shell ไม่เขียนลงไฟล์
git clone --branch evidence-live --single-branch https://x-access-token:$GH_EVIDENCE_TOKEN@github.com/sadin911/cwn-id14-track-a.git ~/evidence
nohup python3 recorder.py --nonce "$NONCE" --examinee 14a --repo ~/evidence --watch ~/hw/results --phase-file ~/hw/PHASE > ~/recorder.log 2>&1 &
head -1 ~/recorder.log          # ถ้าขึ้น instance_id=None ให้เปิดใหม่พร้อม --instance-id <id>
# วาง vast_instance_start.json (ผลของ show instance --raw ที่ลบ extra_env · jupyter_token · onstart · ssh_key แล้ว) ที่ ~/evidence/evidence/live/
# ก่อนเริ่มแต่ละช่วง: echo train > ~/hw/PHASE · eval · load · failover · teardown
# weights ของ Release ต้องอยู่ใน ~/hw/results/train/weights/ ก่อน teardown (train.py คัดลอกให้แล้ว)
# ปิดงาน: kill <pid ของ recorder> (ไม่ใช้ -9) แล้วรอ ~/recorder.log ขึ้น "exit on signal ... final_push=ok" ก่อนลบเครื่อง
```
