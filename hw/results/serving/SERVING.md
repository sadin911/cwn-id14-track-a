# C5 · สรุปผล Serving (แทร็ก A · ข้อ 7 SiteGate)

ทุกตัวเลขในไฟล์นี้มาจาก `results/serving/summary.json` (คำนวณจาก `loadgen_raw.jsonl.gz` ด้วย `app/ai/loadgen/summarize.py`) และ heartbeat ใน branch `evidence-live` · เครื่อง `67153247` (2× RTX 3090 · Norway) · ช่วง `load` 2026-12-21 16:37–17:17 UTC

## SLO ที่ใช้

| ค่า | เกณฑ์ |
|---|---|
| p95 latency | ≤ **500 ms** |
| error rate | < **1%** |
| ระดับผู้ใช้ | 1 · 2 · 4 · 8 · 16 · 32 · 48 · 64 · 96 · 128 · 192 · 256 (ระดับละ 60 วินาที ตัด 10 วินาทีแรก) |
| ความจุ | ระดับ `n` สูงสุดที่ผ่าน SLO ในรอบแรก (`run = 1`) |

## ค่าที่ตั้งจริง

| ค่า | c1 | c2 | c3 |
|---|---|---|---|
| process | 1 process บน GPU 0 | 1 process บน GPU 0 | **2 process ต่อ GPU × 2 GPU = 4** (GPU 0 `8101` · `8102` · GPU 1 `8201` · `8202`) |
| `MAX_BATCH` | **1** (ไม่รวม batch) | **32** | **32** |
| รอรวม batch (`MAX_WAIT_MS`) | — | 5 ms | 5 ms |
| โมเดล · ขนาดภาพ · conf | `best.pt` · 640 · 0.25 | เหมือนกัน | เหมือนกัน |
| NGINX | `least_conn` · `keepalive 64` | เหมือนกัน | เหมือนกัน |
| `max_fails` · `fail_timeout` | `1` · `10s` | `1` · `10s` | `1` · `10s` |
| `proxy_next_upstream` | `error timeout non_idempotent` · `proxy_next_upstream_tries 0` (รอบ failover แรกใช้ `2` ดูหัวข้อ Failover) | | |

ไฟล์ตั้งค่าจริง: `nginx_c1.conf` · `nginx_c2.conf` · `nginx.conf` (c3) · จำนวน process ของ c3 ยืนยันจาก `server` 4 บรรทัดใน `nginx.conf` และจาก `nginx_access.log.gz` ซึ่งมี upstream เพียง 4 ที่อยู่

## ความจุ 3 แบบ

| แบบ | ความจุ (ผู้ใช้พร้อมกัน) | p95 ที่ระดับความจุ | throughput ที่ระดับความจุ | ระดับถัดไปที่ไม่ผ่าน | error ทุกระดับ |
|---|---|---|---|---|---|
| c1 | **48** | 480 ms | 107.6 rps | 64 → p95 637 ms | 0% |
| c2 | **128** | 492 ms | 312.5 rps | 192 → p95 723 ms | 0% |
| c3 | **256** (ทุกระดับผ่าน) | 416 ms | 683.0 rps | ไม่มี (ระดับสูงสุดที่วัด) | 0% |

| อัตราส่วน | ความจุ | throughput สูงสุด |
|---|---|---|
| c2 ÷ c1 | 128 ÷ 48 = **2.67** | 312.5 ÷ 109.0 = 2.87 |
| c3 ÷ c2 | 256 ÷ 128 = **2.00** (อย่างน้อย เพราะ c3 ยังผ่านที่ระดับสูงสุดที่วัด) | 683.0 ÷ 312.5 = 2.19 |

## คอขวด

| แบบ | คอขวด | ตัวเลขที่อ้าง |
|---|---|---|
| c1 | **การรับทีละภาพ** ไม่ใช่ GPU | throughput คงที่ราว 103–109 rps ตั้งแต่ n = 4 ถึง 96 (`summary.json`) แต่ GPU 0 ใช้เพียง 36–38% (heartbeat `util_pct`) · p95 โตตามคิว: n = 16 → 173 ms · n = 48 → 480 ms · n = 64 → 637 ms |
| c2 | **process เดียว (Python + ถอดรหัสภาพบน CPU)** | throughput หยุดที่ 308–312 rps ตั้งแต่ n = 32 ถึง 256 · GPU 0 ใช้ 62–69% · GPU 1 ว่าง 0% · p95 n = 128 → 492 ms · n = 192 → 723 ms |
| c3 | **ใกล้เต็ม GPU** | throughput ขึ้นถึง 683 rps ที่ n = 256 แต่เพิ่มช้าลง (n = 128 → 660.7 · n = 192 → 673.9 · n = 256 → 683.0) · GPU ทั้ง 2 ใบใช้ 78–89% · p95 ยังต่ำกว่า SLO (416 ms) |

การรวม batch (c1 → c2) ได้ความจุ 2.67 เท่าเพราะ 1 รอบของ GPU ประมวลผลได้หลายภาพ · การเพิ่ม GPU และ process (c2 → c3) ได้อย่างน้อย 2 เท่า เพราะแก้คอขวดที่ process เดียว และใช้ GPU ได้ทั้ง 2 ใบ

## Failover (C4)

ยิง 128 ผู้ใช้ (ครึ่งหนึ่งของความจุ c3) นาน 90 วินาที · วินาทีที่ 30 หยุด process ทั้ง 2 ตัวของ GPU 1 (`8201` · `8202`) ด้วย `cluster.sh kill-gpu 1` · เกณฑ์: ช่วง [40, 90) วินาทีต้องไม่มี error · `stopped_upstreams` ใน `failover_timeline.json` มี `8203` · `8204` ด้วย เพราะเป็นรายการพอร์ตที่ส่งให้สคริปต์ (รองรับสูงสุด 4 process ต่อ GPU) รอบนี้ไม่ได้เปิด 2 พอร์ตนั้น

| รอบ | `proxy_next_upstream_tries` | คำขอ | error [0, 30) | error [30, 40) | error [40, 90) | ผล |
|---|---|---|---|---|---|---|
| **1** (`failover_timeline.json` · ใช้ตรวจ) | 2 | 39,820 | 0 | 0 | **3** (HTTP 502 ที่วินาที 62.8 · 73.9 · 84.9) | **ไม่ผ่าน** |
| 2 (`failover_timeline_run2.json`) | 0 | 39,116 | 0 | 0 | 0 | ผ่าน |

**ตามข้อกำหนด `hw_checker` ใช้ผลรอบแรก ผลของข้อนี้จึงเป็น "ไม่ผ่าน"** · `summary.json` คำนวณเฉพาะรอบแรก · รอบที่ 2 แสดงไว้เพื่อยืนยันว่าแก้สาเหตุได้

**สาเหตุของรอบแรก:** `fail_timeout=10s` ทำให้ NGINX ลองส่งไป upstream ที่ตายใหม่ทุก 10 วินาที (เวลา error ห่างกันราว 11 วินาทีตรงกับรอบนี้) · เมื่อตั้ง `proxy_next_upstream_tries 2` คำขอบางรายการถูกส่งไปพอร์ตที่ตาย 2 พอร์ตของ GPU 1 ติดกัน แล้วหมดสิทธิ์ลองใหม่ จึงตอบ 502 · แก้ด้วย `proxy_next_upstream_tries 0` (ลองได้ทุก upstream) · `nginx_error.log` มีบรรทัด `connect() failed (111: Unknown error)` ตามด้วย `upstream server temporarily disabled` คู่ละ 2 บรรทัดต่อคำขอ ที่ 17:19:45 · 17:19:56 · 17:20:07 UTC ตรงกับเวลา error (t0 17:18:42 + 62.8 · 73.9 · 84.9 วินาที)

ภาพ `evidence/gif/gpu-failover.gif` (20 วินาทีสุดท้ายของฉาก): หน้า `/telemetry` แสดง `8201` · `8202` เป็น `down` ขณะจำนวนคำตอบของ GPU 0 ยังเพิ่มต่อ · เวลาบน `build-stamp` คือเวลาที่เปิดหน้า ไม่ใช่เวลาของแต่ละเฟรม · ค่า `util_pct` เฉลี่ยของรอบแรกจาก heartbeat: ช่วง [0, 30) GPU 0 85% · GPU 1 86% · ช่วง [40, 90) GPU 0 83% · GPU 1 0%

## หลักฐาน

`loadgen_raw.jsonl.gz` · `nginx_access.log.gz` · `nginx_error.log` · `nginx.conf` · `nginx_c1.conf` · `nginx_c2.conf` · `failover_timeline.json` · `failover_timeline_run2.json` · `summary.json` · `evidence/gif/gpu-load.gif` · `evidence/gif/gpu-failover.gif`
