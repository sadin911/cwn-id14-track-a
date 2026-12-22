แบบทดสอบจบการศึกษา Teaching CWN

ชื่อ-นามสกุล: ชลทิศ ดีระดา
รหัสพนักงาน: 32902
เลขผู้สอบ: 14
repository นี้: แทร็ก A ข้อ 7 SiteGate

แทร็ก A: ข้อ 7 SiteGate
github.com/sadin911/cwn-id14-track-a

แทร็ก B: ข้อ 3 InvoiceFlow
github.com/sadin911/cwn-id14-track-b

---

# SiteGate · ตรวจอุปกรณ์ความปลอดภัยหน้าประตูไซต์ก่อสร้าง

เว็บให้หัวหน้ากะอัปโหลดภาพคนงานเป็นชุด ระบบตรวจหมวกนิรภัย หน้ากาก และเสื้อสะท้อนแสง แล้วแยกสถานะ `OK` · `WARN` · `ALERT` · `INVALID` ให้ผู้จัดการความปลอดภัยแก้ผลและดูรายงานรายวัน (Next.js + PostgreSQL + NGINX `least_conn` + mock-ai 2 ตัว)

## วิธีเปิดโหมดจำลอง (3 คำสั่ง)

```bash
cd hw/app
cp .env.example .env
docker compose up -d --build
```

เปิดเว็บที่ `http://127.0.0.1:3430` · ตรวจสุขภาพที่ `http://127.0.0.1:3430/api/health` · บัญชีทดสอบ `staff1` · `staff2` · `reviewer1` · `admin1` รหัสผ่าน `Hw-test-pass` (เฉพาะโหมดจำลอง)

## วิธีรันชุดทดสอบ

```bash
cd hw/test/e2e
npm install
npx playwright test
```

ต้องเปิดโหมดจำลองไว้ก่อน (เว็บที่ `:3430`) · ชุดทดสอบมี 53 Test Case (TC-FIX สั่ง `docker compose` เอง ต้องรันกับเว็บที่เปิดจาก `hw/app`) · ทดสอบ `BUG_MODE=1` โดยตั้งค่าใน `hw/app/.env` แล้วเปิดระบบใหม่

## เอกสาร

| ระยะ | ไฟล์ |
|---|---|
| A1 User Story | [hw/docs/USER-STORIES.md](hw/docs/USER-STORIES.md) |
| A2 Requirement | [hw/docs/REQUIREMENTS.md](hw/docs/REQUIREMENTS.md) |
| A3 Design | [hw/docs/DESIGN.md](hw/docs/DESIGN.md) |
| A4 ข้อมูลทดสอบ · บั๊กลับ | [hw/docs/TEST-DATA.md](hw/docs/TEST-DATA.md) · [hw/docs/BUGS-SECRET.md](hw/docs/BUGS-SECRET.md) |
| D1 Charter · สำรวจ | [hw/test/CHARTERS.md](hw/test/CHARTERS.md) · [hw/test/EXPLORATION.md](hw/test/EXPLORATION.md) |
| D2 Test Plan | [hw/test/TEST-PLAN.md](hw/test/TEST-PLAN.md) |
| D3 ตรวจไขว้ | [hw/test/PLAN-REVIEW.md](hw/test/PLAN-REVIEW.md) · คำตอบดิบ `hw/results/answers/` |
| D4 รายงานทดสอบ · GIF | [hw/test/TEST-REPORT.md](hw/test/TEST-REPORT.md) · `hw/evidence/gif/TC-*.gif` |
| D5 Bug Hunt | [hw/test/BUG-HUNT.md](hw/test/BUG-HUNT.md) · `hw/test/evidence/bughunt/` |

## สถานะงาน (STATUS)

| งาน | สถานะ | หมายเหตุ |
|---|---|---|
| เว็บโหมดจำลอง (`AI_MODE=mock`) | ทำแล้ว | web + db + nginx + mock-ai-0/1 · กติกา R1–R4 · G1–G12 · `BUG_MODE=1` |
| เอกสารระยะ A1–A4 | ทำแล้ว | `hw/docs/` |
| D1 สำรวจตาม Charter | ทำแล้ว | สำรวจครบ 5 charter · 30 ข้อ · พบ 12 ประเด็น (เว็บผิด 6 · รุนแรงสูง 2) · ใช้สคริปต์ Playwright เพราะเครื่องไม่มี `playwright-cli` |
| D2 · D4 · D5 ทดสอบ | ทำแล้ว | 53 Test Case ผ่านครบในโหมดจำลอง · รัน `BUG_MODE=1` ผ่าน 50 ล้ม 3 ข้อ (TC-R2-3 · TC-R3-2 · TC-G3-2) = จับได้ 3 จาก 3 · GIF ครบ 53 ไฟล์ |
| D3 ตรวจไขว้ Test Plan | ทำแล้ว | Gemini (Antigravity) พบรุนแรงสูง 3 แก้ครบ เหลือ 0 · Codex ตรวจแผนฉบับ 12 บล็อก (`agent-team`): สูง 0 · อนุมัติ |
| ระยะ M (เทรนโมเดล) | ทำแล้ว | YOLO11s · 30 epoch · validation `f1_no_hardhat` 0.946 (Baseline 0.318) · ดู `hw/results/train/COMPARE.md` |
| ระยะ C (Serving บน GPU) | ทำแล้ว | ความจุ c1 48 · c2 128 · c3 256 · E2E 10/10 · failover รอบแรกไม่ผ่าน (ผิดพลาด 3 คำขอช่วง 40–90 วินาที) · รอบ 2 หลังแก้ `proxy_next_upstream_tries` ผ่าน · ดู `hw/results/serving/SERVING.md` |
| branch `evidence-live` | ทำแล้ว | heartbeat · timelapse `train.mp4` · `eval.mp4` · commit ปิดงาน (`instances_empty.txt` · `vast_backcheck.mp4` · `vast_billing.csv`) |
| E1 ปิดงาน · `results/cost.md` | ทำแล้ว | $0.803 (2 instance) ตรงกับ `vast_billing.csv` |
| E3 `hw/DELIVERY.md` | ทำแล้ว | ส่งมอบได้แบบมีเงื่อนไข |
| Release `hw-final` (`best.pt` · `baseline.pt`) | ทำตอนติด tag | |
| ระยะ B (`plan/` · `agent-team/`) | ทำแล้ว (รอบ 2) | **ขอบเขตจริง:** เว็บรุ่นแรกและสคริปต์ AI/GPU สร้างและ commit ไว้ก่อน (21 ธ.ค.) · โฟลเดอร์ `plan/` และ `agent-team/` ที่ส่งนี้คือ **รอบที่ 2 (`sitegate-r2`, 22 ธ.ค.)** ใช้ `dag-planner` + `agent-team` 12 บล็อก 4 สกิล (Claude 2 + Codex 2 บัญชี) เพื่อแก้ข้อบกพร่อง D1 (`EXP-01…06`), เพิ่ม unit/E2E test และตรวจไขว้ Test Plan · [PLAN](hw/plan/PLAN.md) · [REPORT](hw/plan/REPORT.md) |
| `hw/PROMPTS.md` | มีของระยะ B และ D3 | พรอมต์ครบ 12 บล็อกของ `agent-team` และพรอมต์ตรวจไขว้ Test Plan |

ข้อที่ยังไม่ผ่าน: failover รอบแรกไม่ผ่าน · รายละเอียดใน [hw/DELIVERY.md](hw/DELIVERY.md)
