แบบทดสอบจบการศึกษา Teaching CWN

ชื่อ-นามสกุล: ชลทิศ ดีระดา
รหัสพนักงาน: <ใส่รหัสพนักงาน>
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

ต้องเปิดโหมดจำลองไว้ก่อน (เว็บที่ `:3430`) · ชุดทดสอบมี 41 Test Case · ทดสอบ `BUG_MODE=1` โดยตั้งค่าใน `hw/app/.env` แล้วเปิดระบบใหม่

## เอกสาร

| ระยะ | ไฟล์ |
|---|---|
| A1 User Story | [hw/docs/USER-STORIES.md](hw/docs/USER-STORIES.md) |
| A2 Requirement | [hw/docs/REQUIREMENTS.md](hw/docs/REQUIREMENTS.md) |
| A3 Design | [hw/docs/DESIGN.md](hw/docs/DESIGN.md) |
| A4 ข้อมูลทดสอบ · บั๊กลับ | [hw/docs/TEST-DATA.md](hw/docs/TEST-DATA.md) · [hw/docs/BUGS-SECRET.md](hw/docs/BUGS-SECRET.md) |
| D1 Charter · สำรวจ | [hw/test/CHARTERS.md](hw/test/CHARTERS.md) · [hw/test/EXPLORATION.md](hw/test/EXPLORATION.md) (ยังไม่ได้สำรวจ) |
| D2 Test Plan | [hw/test/TEST-PLAN.md](hw/test/TEST-PLAN.md) |
| D3 ตรวจไขว้ | [hw/test/PLAN-REVIEW.md](hw/test/PLAN-REVIEW.md) (ยังไม่ได้ตรวจ) |
| D4 รายงานทดสอบ · GIF | [hw/test/TEST-REPORT.md](hw/test/TEST-REPORT.md) · `hw/evidence/gif/TC-*.gif` |
| D5 Bug Hunt | [hw/test/BUG-HUNT.md](hw/test/BUG-HUNT.md) · `hw/test/evidence/bughunt/` |

## สถานะงาน (STATUS)

| งาน | สถานะ | หมายเหตุ |
|---|---|---|
| เว็บโหมดจำลอง (`AI_MODE=mock`) | ทำแล้ว | web + db + nginx + mock-ai-0/1 · กติกา R1–R4 · G1–G12 · `BUG_MODE=1` |
| เอกสารระยะ A1–A4 | ทำแล้ว | `hw/docs/` |
| ทดสอบ D2 (Test Plan) · D4 (Playwright + GIF) · D5 (Bug Hunt) | ทำแล้ว | 41 Test Case ผ่านครบในโหมดจำลอง · รัน `BUG_MODE=1` ล้ม 3 ข้อ (TC-R2-3 · TC-R3-2 · TC-G3-2) · GIF ครบ 41 ไฟล์ |
| nonce และ tag `hw-14a-<nonce6>` | ยังไม่ได้ทำ | รอผู้สอนแจกในวัน T0 · ตอนนี้ `STUDENT_TAG=hw-14a-unset` |
| ระยะ M (เทรนโมเดล) | ยังไม่ได้ทำ | ต้องใช้ GPU เช่า |
| ระยะ C (Serving · วัดคุณภาพบนชุดวัดผลลับ · loadgen · Failover บน GPU) | ยังไม่ได้ทำ | ยังไม่มีผล F1 · p95 · ความจุ ใดๆ |
| branch `evidence-live` · Release `hw-final` (`best.pt` · `baseline.pt`) | ยังไม่ได้ทำ | |
| ระยะ B (`plan/` · `agent-team/`) | ยังไม่ได้ทำ | B1–B3 ต้องมาจากการรัน `dag-planner` และ `agent-team` จริง |
| D1 สำรวจด้วย `playwright-cli` | ยังไม่ได้ทำ | มีเฉพาะ Charter |
| D3 ตรวจไขว้ Test Plan ด้วย CLI อีกค่าย | ยังไม่ได้ทำ | |
| E1–E3 ปิดงาน (`results/cost.md` · `evidence/PRECHECK.txt` · `DELIVERY.md`) | ยังไม่ได้ทำ | |
| `submission.json` (`employee_id` · `tag` · `hw_final_commit`) | ยังไม่ครบ | รอรหัสพนักงาน · nonce · commit ของ tag |

ผลของโหมดจำลองไม่ใช่ผลของโมเดลจริง · repository นี้ยังไม่พร้อมส่งตามเกณฑ์ทั้งหมดของโจทย์
