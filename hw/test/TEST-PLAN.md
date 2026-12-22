# Test Plan · SiteGate (แทร็ก A ข้อ 7)

อ้างอิง: [USER-STORIES](../docs/USER-STORIES.md) · [REQUIREMENTS](../docs/REQUIREMENTS.md) · [DESIGN](../docs/DESIGN.md) · [TEST-DATA](../docs/TEST-DATA.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js`

## 1. ขอบเขตและวิธีทดสอบ

- **ขอบเขต:** เว็บโหมดจำลอง (`AI_MODE=mock`) เท่านั้น · Test Case ทั้ง 42 ข้อรันกับ `mock-ai-0/1` ผ่าน NGINX ในเครื่องเดียว · **ไม่ครอบคลุม** การทดสอบบน GPU จริง (คุณภาพโมเดล NFR-03/04 · SLO ความจุ NFR-01/02 · Failover บน GPU) ซึ่งวัดแยกในระยะ M/C แล้ว ดู `results/serving/SERVING.md` และ `results/train/COMPARE.md`
- **เครื่องมือ:** Playwright (`@playwright/test` ^1.64) · `workers: 1` (แชร์ฐานข้อมูลเดียวกัน ทดสอบทีละข้อ) · `retries: 0` · timeout ต่อข้อ 120 วินาที · บันทึกวิดีโอทุกข้อ แล้วแปลงเป็น GIF ด้วย `hw/test/make-gifs.sh`
- **ก่อนทุกข้อ:** `POST /api/test/reset` (ล้างข้อมูล) และเปิด Dispatcher
- **การรัน:** `cd hw/app && docker compose up -d --build` แล้ว `cd hw/test/e2e && npm install && npx playwright test` · เปิดโหมดบั๊กด้วย `BUG_MODE=1` ใน `.env` (ดู [BUG-HUNT.md](BUG-HUNT.md)) · ถ้าพอร์ต 3430 ไม่ว่าง เปิดเว็บที่พอร์ต 3431 ด้วย `-f ../test/evidence/exploration/scripts/port-3431.override.yml` แล้วรันด้วย `BASE_URL=http://127.0.0.1:3431` (`playwright.config.js` อ่าน `BASE_URL`)
- รูปแบบ ID: `TC-<กติกา>-<เลข>` · GIF ของทุกข้ออยู่ที่ `hw/evidence/gif/TC-xx.gif`

## 2. Test Case ทั้ง 42 ข้อ

คอลัมน์ "ผูกกับ" ใช้ FR/BR/NFR/US ตาม [REQUIREMENTS](../docs/REQUIREMENTS.md) · ข้อมูลที่ใช้ดู [TEST-DATA](../docs/TEST-DATA.md)

### 2.1 `rules.spec.js` — กติกาเฉพาะ R1–R4 · G7 · mock (19 ข้อ)

ขั้นตอนเหมือนกันทุกข้อ: ล็อกอิน `staff1` → `/submit` เลือกไฟล์ชื่อที่ระบุ 1 ไฟล์ → `submit-send` → `submit-ok` → `/results` → รอแถวเดียวได้สถานะสุดท้าย → อ่าน `data-status`

| ID | ทดสอบ | ไฟล์ที่ส่ง | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-R1-1 | R1 · NH = 0 | `p5_nh0_nm0_nv0` | `OK` | FR-09 · FR-10 · BR-R1 · US-05 |
| TC-R1-2 | R1 · NH = 1 | `p5_nh1_nm0_nv0` | `ALERT` | FR-10 · BR-R1 · US-05 |
| TC-R1-3 | R1 · NH = 2 | `p5_nh2_nm0_nv0` | `ALERT` | FR-10 · BR-R1 · US-05 |
| TC-R2-1 | R2 · NM = 0 | `p5_nh0_nm0_nv0` | `OK` | FR-10 · BR-R2 · US-06 |
| TC-R2-2 | R2 · NM = 1 | `p5_nh0_nm1_nv0` | `WARN` | FR-10 · BR-R2 · US-06 |
| TC-R2-3 | R2 · NM = 2 | `p5_nh0_nm2_nv0` | `ALERT` | FR-10 · BR-R2 · US-06 |
| TC-R2-4 | R2 · NM = 3 | `p5_nh0_nm3_nv0` | `ALERT` | FR-10 · BR-R2 · US-06 |
| TC-R3-1 | R3 · P = 4 NV = 1 (25%) | `p4_nh0_nm0_nv1` | `WARN` | FR-10 · BR-R3 · NFR-10 · US-07 |
| TC-R3-2 | R3 · P = 4 NV = 2 (50% พอดี) | `p4_nh0_nm0_nv2` | `WARN` | FR-10 · BR-R3 · NFR-10 · US-07 |
| TC-R3-3 | R3 · P = 4 NV = 3 (75%) | `p4_nh0_nm0_nv3` | `ALERT` | FR-10 · BR-R3 · US-07 |
| TC-R4-1 | R4 · P = 0 | `p0_nh0_nm0_nv0` | `INVALID` | FR-10 · BR-R4 · US-08 |
| TC-R4-2 | R4 · P = 1 | `p1_nh0_nm0_nv0` | `OK` | FR-10 · BR-R4 · US-08 |
| TC-R4-3 | R4 · P = 2 | `p2_nh0_nm0_nv0` | `OK` | FR-10 · BR-R4 · US-08 |
| TC-R4-4 | R4 · P = 15 | `p15_nh0_nm0_nv0` | `OK` | FR-10 · BR-R4 · US-08 |
| TC-R4-5 | R4 · P = 16 | `p16_nh0_nm0_nv0` | `INVALID` | FR-10 · BR-R4 · US-08 |
| TC-R4-6 | R4 · P = 17 | `p17_nh0_nm0_nv0` | `INVALID` | FR-10 · BR-R4 · US-08 |
| TC-PRI-1 | G7 · INVALID ชนะ ALERT | `p16_nh1_nm0_nv0` | `INVALID` | FR-10 · BR-G7 · US-09 |
| TC-PRI-2 | G7 · ALERT ชนะ WARN | `p5_nh0_nm1_nv3` | `ALERT` | FR-10 · BR-G7 · US-09 |
| TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ → `p3_nh0_nm0_nv0` | `gate.jpg` | `OK` | FR-22 · FR-09 · US-05 |

### 2.2 `system.spec.js` — กติกากลาง G1–G12 · บัญชี · Health · Load balance · Failover (23 ข้อ)

ข้อที่เพิ่มหรือแก้หลังการตรวจไขว้ D3 (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) มีเครื่องหมาย **(D3)**

| ID | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-AUTH-1 | ล็อกอิน 4 บัญชี · รหัสผิด | วนล็อกอิน `staff1` `staff2` `reviewer1` `admin1` ตรวจ URL หลังเข้า แล้วออกจากระบบ · ล็อกอิน `staff1` ด้วย `wrong-pass` | ไป `/submit` `/submit` `/results` `/telemetry` · รหัสผิด `login-error` แสดง อยู่ที่ `/login` | FR-01 · BR-G12 · NFR-08 · US-01 |
| TC-AUTH-2 **(D3)** | `build-stamp` ทุกหน้า | เปิด `/login` · `staff1` เปิด `/submit` `/results` · `reviewer1` เปิด `/results` `/report` · `admin1` เปิด `/telemetry` | ทุกหน้า (6 หน้า) URL ตรงกับที่เปิด และ `build-stamp` ตรงรูปแบบ `hw-14a-… mock … <ISO UTC>Z` | FR-19 |
| TC-HEALTH-1 **(D3)** | `GET /api/health` | ยิง `GET /api/health` โดยไม่มีคุกกี้ · เปิด `/api/health` ในเบราว์เซอร์ | HTTP `200` · JSON เท่ากับ `{"status":"ok"}` พอดี · หน้าเบราว์เซอร์แสดง `"status":"ok"` | FR-21 · NFR-05 |
| TC-G1-1 | ชุด 30 รูปรับ | `staff1` ส่ง 30 ไฟล์ OK · รอผล | `submit-ok` · 30 แถว ทุกแถว `OK` (รอสูงสุด 90 วินาที) | FR-02 · FR-05 · BR-G1 · NFR-06 · US-02 · US-18 |
| TC-G1-2 | ชุด 31 รูปปฏิเสธ | ส่ง 31 ไฟล์ · ไป `/results` | `submit-error` มี "30" · 0 แถว | FR-03 · BR-G1 · US-02 |
| TC-G1-3 | ไม่เลือกรูป | ไม่ใส่ไฟล์ กดส่ง | `submit-error` แสดง | FR-03 · BR-G1 · US-02 |
| TC-G2-1 | ไฟล์ 5×1024×1024 ไบต์ | ส่ง PNG 5,242,880 ไบต์ | `submit-ok` | FR-04 · BR-G2 · US-03 |
| TC-G2-2 | ไฟล์ +1 ไบต์ | ส่ง PNG 5,242,881 ไบต์ | `submit-error` มี "5 MB" | FR-04 · BR-G2 · US-03 |
| TC-G2-3 | ผิดชนิดแม้ 1 ไฟล์ | ส่ง JPG + `note.txt` + JPG | `submit-error` มี `note.txt` · 0 แถว | FR-04 · BR-G2 · US-03 |
| TC-G3-1 | ชุดด่วน 5 รับ | ติ๊กด่วน ส่ง 5 ไฟล์ | `submit-ok` · ทุกแถว `data-urgent="true"` | FR-02 · FR-03 · BR-G3 · US-04 |
| TC-G3-2 | ชุดด่วน 6 ปฏิเสธ | ติ๊กด่วน ส่ง 6 ไฟล์ | `submit-error` มี "5" · 0 แถว | FR-03 · BR-G3 · US-04 |
| TC-G4-1 | ลำดับ 4 : 1 | หยุด Dispatcher → ส่งปกติ 10 + ด่วน 5 + ด่วน 5 (ผ่าน API) → เปิด Dispatcher → รอครบ 20 → เรียงตาม `data-seq` | ไม่มีด่วนติดกัน 5 ขณะมีปกติรอ · ด่วน 10 รายการถูกหยิบก่อนปกติรายการที่ 3 · `data-seq` = 1…20 | FR-06 · FR-11 · BR-G4 · US-15 |
| TC-G5-1 | ลองซ้ำ 3 ครั้ง | ส่ง `fail2_…` · `poison_…` · ไฟล์ปกติ ในชุดเดียว | `fail2` → `OK` `attempts=3` · `poison` → `ERROR` `attempts=3` · ปกติ → `OK` `attempts=1` | FR-08 · FR-22 · BR-G5 · NFR-09 · US-17 |
| TC-G6-1 | เพดาน 429 | หยุด Dispatcher → ส่งปกติ 6×30 + 20 (= 200) → ส่ง 1 รูป → ส่งด่วน 2 → ส่ง 1 รูปผ่านหน้าเว็บ → `admin1` เปิด `/telemetry` | 200 รับ (201) · รูปที่ 201 → 429 + `Retry-After: 60` · ชุดด่วนรับ (201) · `submit-error` มี "วินาที" · `telemetry-pending` = `200` | FR-16 · FR-17 · BR-G6 · US-16 |
| TC-G8-1 | แก้ผล | `staff1` ส่ง `p5_nh1_nm0_nv0` (ไม่เห็น `override-open`) → `reviewer1` แก้เป็น `OK` ด้วยเหตุผล 9 ตัว (ปฏิเสธ) · 10 ตัว (รับ) · แก้เป็น `WARN` ด้วย 11 ตัว (รับ) | `data-status` ตามที่แก้ · `data-original-status` = `ALERT` ตลอด | FR-12 · FR-13 · BR-G8 · NFR-10 · US-10 |
| TC-G9-1 **(D3)** | อัตราปกติ 90.0 · ไม่นับ INVALID และ ERROR · NA | seed U1: 9 OK + 1 ALERT + 3 INVALID + 1 ERROR (`poison_…` ลองครบ 3 ครั้ง) → `/report` | U1 `90.0` (9 ÷ 10) · `none` · total 14 · n-ok 9 · n-invalid 3 · n-error 1 · U2 `NA` `none` (ถ้านับ ERROR ในตัวหารจะได้ 9 ÷ 11 = 81.8 แดง · ถ้านับ INVALID ด้วยจะได้ 9 ÷ 14 = 64.3) | FR-14 · BR-G9 · BR-G10 · US-12 · US-13 |
| TC-G10-1 **(D3)** | อัตรา 89.9 แดง (ต่ำกว่าเกณฑ์ 0.1) | seed U1: 62 OK + 7 ALERT | 62 ÷ 69 = 89.855…% → `89.9` · `red` | FR-14 · BR-G10 · US-13 |
| TC-G10-2 **(D3)** | อัตรา 90.1 ไม่แดง (สูงกว่าเกณฑ์ 0.1) · ปัดครึ่งขึ้น | seed 64 OK + 7 ALERT → ตรวจ · reset · seed 1 OK + 15 ALERT | 64 ÷ 71 = 90.140…% → `90.1` `none` · แล้ว 1 ÷ 16 = 6.25 → `6.3` | FR-14 · BR-G9 · BR-G10 · NFR-10 · US-12 · US-13 |
| TC-G9-2 | อัตราเปลี่ยนตามการแก้ผล | seed 9 OK + 1 ALERT (90.0) → `reviewer1` แก้ ALERT → OK → `/report` | `100.0` | FR-12 · FR-14 · BR-G9 · US-12 |
| TC-G11-1 | CSV | seed 4 OK + 1 ALERT + 2 WARN + 1 INVALID → กด `report-export-csv` | หัวคอลัมน์ถูก · แถว U1 `8,4,2,1,1,0,57.1` · แถว U2 `0,0,0,0,0,0,NA` · ตรงกับ `report-row` | FR-15 · BR-G11 · US-14 |
| TC-G12-1 **(D3)** | ตารางสิทธิ์ 3 บทบาท + ไม่ล็อกอิน · หน้าเว็บและ API ตรง | ไม่ล็อกอินเปิด 4 หน้าและยิง API 6 จุด → `staff1` ส่ง 1 รูป แล้วเปิดหน้า/ยิง API ต้องห้าม → `staff2` → `reviewer1` → `admin1` (ข้อมูลตาม [TEST-DATA §11](../docs/TEST-DATA.md)) | **ไม่ล็อกอิน:** `/submit` `/results` `/report` `/telemetry` → `/login` · `GET /api/results` `/api/report` `/api/report/csv` `/api/telemetry` · `POST /api/batches` · `POST /api/items/<id>/override` → `401` · **`staff1`:** `/telemetry` `/report` → `/login` · `GET /api/report` `/api/report/csv` `/api/telemetry` · `POST …/override` → `403` · **`staff2`:** ไม่เห็นของ U1 · `POST …/override` (รายการของ U1) → `403` · **`reviewer1`:** เห็น U1+U2 · `/submit` → `/login` · `POST /api/batches` → `403` · **`admin1`:** `/submit` `/results` `/report` → `/login` · `POST /api/batches` · `GET /api/results` `/api/report` `/api/report/csv` · `POST …/override` → `403` · เปิด `/telemetry` ได้ | FR-18 · BR-G12 · BR-G8 · NFR-08 · US-11 |
| TC-LB-1 | `least_conn` กระจาย 2 upstream | ล้างล็อก NGINX · ส่ง 30 รูป · `admin1` เปิด `/telemetry` · อ่าน `nginx_access.log` | `upstream-row` 2 แถว `data-count` > 0 ทั้งคู่ · ล็อกมี `$upstream_addr` 2 ค่า | FR-16 · FR-23 · NFR-12 · US-20 · US-21 |
| TC-FAIL-1 | Failover (mock) | `docker compose stop mock-ai-1` → รอ 10 วินาที → ส่ง 20 รูป → รอผล → `admin1` เปิด `/telemetry` → `docker compose start mock-ai-1` | 20 รายการไม่มี `ERROR` · `upstream-row[data-state=down]` = 1 แถว | FR-07 · FR-08 · FR-16 · FR-23 · NFR-07 · US-20 |

## 3. การครอบคลุม: ทุก FR และ BR มี Test Case ≥ 1

### 3.1 FR → TC

| FR | TC ที่ครอบคลุม |
|---|---|
| FR-01 | TC-AUTH-1 |
| FR-02 | TC-G1-1 · TC-G3-1 |
| FR-03 | TC-G1-2 · TC-G1-3 · TC-G3-2 |
| FR-04 | TC-G2-1 · TC-G2-2 · TC-G2-3 |
| FR-05 | TC-G1-1 · TC-G6-1 |
| FR-06 | TC-G4-1 |
| FR-07 | TC-FAIL-1 · ทุก TC ที่ได้สถานะสุดท้าย (ส่งผ่าน `/predict` จริง) |
| FR-08 | TC-G5-1 · TC-FAIL-1 |
| FR-09 | TC-R1-1 · TC-MOCK-1 · ทุก TC ของ R1–R4 (นับกรอบ conf ≥ threshold: กรอบ `Person` conf 0.15 ของ mock ต้องไม่ถูกนับ ถ้านับ P จะเกินและผลของ TC-R4-4 `p15` จะเป็น `INVALID`) |
| FR-10 | TC-R1-1…R4-6 · TC-PRI-1 · TC-PRI-2 |
| FR-11 | TC-G4-1 (อ่าน `data-seq` · `data-urgent`) · TC-G3-1 · TC-G5-1 (`data-attempts`) |
| FR-12 | TC-G8-1 · TC-G9-2 |
| FR-13 | TC-G8-1 (`data-original-status`) |
| FR-14 | TC-G9-1 (`data-n-error` · `data-n-ok` · `data-n-invalid` · `data-total`) · TC-G9-2 · TC-G10-1 · TC-G10-2 |
| FR-15 | TC-G11-1 |
| FR-16 | TC-G6-1 (`telemetry-pending`) · TC-LB-1 · TC-FAIL-1 |
| FR-17 | TC-G6-1 |
| FR-18 | TC-G12-1 (หน้าเว็บ → `/login` และ API 401/403 ครบ 3 บทบาท + ไม่ล็อกอิน) · TC-AUTH-1 |
| FR-19 | TC-AUTH-2 (6 หน้า: `/login` `/submit` `/results` `/report` `/telemetry`) |
| FR-20 | ทุก TC (ใช้ `reset` และ `dispatcher` ใน `beforeEach` และ TC-G4-1/G6-1) |
| FR-21 | TC-HEALTH-1 (เพิ่มหลังตรวจไขว้ D3) |
| FR-22 | TC-MOCK-1 · TC-G5-1 |
| FR-23 | TC-LB-1 · TC-FAIL-1 |
| FR-24 | ชุดทดสอบทั้งชุดรันกับ `BUG_MODE=1` (ดู [BUG-HUNT.md](BUG-HUNT.md)) → ล้ม TC-R2-3 · TC-R3-2 · TC-G3-2 |

### 3.2 BR → TC

| BR | TC | ค่าขอบที่ทดสอบ |
|---|---|---|
| BR-G1 | TC-G1-1 · TC-G1-2 · TC-G1-3 | 30 · 31 · 0 |
| BR-G2 | TC-G2-1 · TC-G2-2 · TC-G2-3 | 5×1024×1024 · +1 ไบต์ · ผิดชนิด (ไม่มีจุด −1 ไบต์) |
| BR-G3 | TC-G3-1 · TC-G3-2 | 5 · 6 (ไม่มีจุด 1) |
| BR-G4 | TC-G4-1 | ด่วนติดกัน 4 → ปกติ · ด่วนทั้งหมดก่อนปกติรายการที่ 3 · หมดปกติ/ไม่มีปกติรอ (ทางอ้อม) |
| BR-G5 | TC-G5-1 | ล้มเหลว 2 แล้วสำเร็จ · ล้มเหลว 3 → `ERROR` · `attempts` = 3 |
| BR-G6 | TC-G6-1 | 200 · 201 (+ ด่วนไม่นับ) (ไม่มีจุด 199) |
| BR-G7 | TC-PRI-1 · TC-PRI-2 | INVALID > ALERT > WARN |
| BR-G8 | TC-G8-1 · TC-G12-1 (ผู้ส่งงาน/ผู้ดูแลระบบยิง `POST …/override` → 403) | 9 · 10 · 11 |
| BR-G9 | TC-G9-1 · TC-G9-2 · TC-G10-2 | ตัวหาร 0 → NA · ปัดครึ่งขึ้น 6.25 → 6.3 · ใช้สถานะหลังแก้ · ไม่นับ INVALID และ ERROR (TC-G9-1) |
| BR-G10 | TC-G10-1 · TC-G9-1 · TC-G10-2 | 89.9 แดง · 90.0 ไม่แดง · 90.1 ไม่แดง (ครบ 3 จุดตามโจทย์กลาง) |
| BR-G11 | TC-G11-1 | หัวคอลัมน์ + ตัวเลขตรง |
| BR-G12 | TC-G12-1 · TC-AUTH-1 | 3 บทบาท + ไม่ล็อกอิน · หน้าเว็บและ API ตรง |
| BR-R1 | TC-R1-1 · TC-R1-2 · TC-R1-3 | NH 0 · 1 · 2 |
| BR-R2 | TC-R2-1 · TC-R2-2 · TC-R2-3 · TC-R2-4 | NM 0 · 1 · 2 · 3 |
| BR-R3 | TC-R3-1 · TC-R3-2 · TC-R3-3 | 25% · 50% · 75% |
| BR-R4 | TC-R4-1…R4-6 | P 0 · 1 · 2 · 15 · 16 · 17 |

### 3.3 NFR และ US

| NFR | การตรวจ |
|---|---|
| NFR-01 · 02 · 03 · 04 | นอกขอบเขตของแผนนี้ (ต้องวัดบน GPU ระยะ M/C) |
| NFR-05 | TC-HEALTH-1 ตรวจคำตอบของ `/api/health` · ไม่ได้จับเวลา 600 วินาที |
| NFR-06 | TC-G1-1 (รอสูงสุด 90 วินาที) |
| NFR-07 | TC-FAIL-1 |
| NFR-08 | TC-AUTH-1 · TC-G12-1 (401 ของเว็บเมื่อไม่ล็อกอิน · การตรวจ 401 ของ NGINX เมื่อ API key ผิดยังไม่มี TC) |
| NFR-09 | ไม่มี TC (ไม่ได้จำลอง timeout 60 วินาที) |
| NFR-10 | TC-R3-2 · TC-G8-1 · TC-G10-2 |
| NFR-11 | ไม่มี TC เฉพาะ |
| NFR-12 | TC-LB-1 |

US ที่เป็น Must ทุกเรื่องมี TC ≥ 1 ยกเว้น US-19 (คุณภาพโมเดล) ซึ่งตรวจนอกแผนนี้ และ US-18 ที่ตรวจเฉพาะส่วนชุด 30 รายการ (TC-G1-1) ในโหมดจำลอง

## 4. Test Case ขั้นต่ำของไฟล์โจทย์ (ข้อ 9)

| ต้องมี | อยู่ใน |
|---|---|
| TC-R1-1…3 · TC-R2-1…4 · TC-R3-1…3 · TC-R4-1…6 · TC-PRI-1 · TC-MOCK-1 | ครบ 18 ข้อใน §2.1 (บวก TC-PRI-2 ที่เพิ่มเอง) |

รวม **42 ข้อ** (19 + 23) มากกว่าขั้นต่ำ 30 ข้อของระยะ D2

## 5. ช่องว่างที่รู้ (บันทึกอย่างตรงไปตรงมา)

| เรื่อง | รายละเอียด |
|---|---|
| ค่าขอบที่ไม่ได้ทดสอบ | G2 (5 MB − 1) · G3 (ด่วน 1) · G6 (P + n = 199) |
| `/api/health` | มี TC-HEALTH-1 แล้ว · ไม่ได้จับเวลา 600 วินาทีหลัง `docker compose up` |
| 60 วินาทีของชุด 30 รายการ | TC-G1-1 รอได้ถึง 90 วินาที ผ่านถ้าครบภายในนั้น ไม่ได้ assert ที่ 60 |
| API key | ยังไม่ทดสอบ 401 เมื่อ key ผิด |
| Timeout 60 วินาที | ไม่ได้จำลอง |
| สิทธิ์ `/telemetry` ของ `reviewer1` | โค้ดปัจจุบันอนุญาต · **ตัดสินว่าข้อกำหนดไม่ชัด จึงไม่แก้เว็บและไม่มี TC ยืนยันหรือห้าม** · เหตุผล: BR-G12/FR-18 และ G12 ของโจทย์กลางจำกัดสิ่งที่ *ผู้ดูแลระบบ* ทำได้ (ดู `/telemetry` อย่างเดียว) แต่ไม่มีข้อใดห้าม *ผู้ตรวจทาน* เปิด `/telemetry` · V14 ของโจทย์กลางตรวจเฉพาะ `staff1` เปิด `/telemetry` ไม่ได้ · ตรงกับ EXP-09 ใน [EXPLORATION.md](EXPLORATION.md) (ข้อกำหนดไม่ชัด) · ต้องถามเจ้าของงานก่อนเปลี่ยน |
| โหมด GPU | ไม่ครอบคลุม |
| ค่าขอบกลางอื่นที่ผู้ตรวจไขว้ชี้ (D3 · ระดับกลาง) | G1 29 รูป · G3 ด่วน 4 รูป · G5 ล้มเหลว 1 ครั้งแล้วสำเร็จ (`attempts=2`) · G6 สูตร `Retry-After` เมื่อ n > 8 และชุด n > 1 ข้ามเพดาน · ยังไม่มี TC |
| magic bytes (FR-04) | TC-G2-3 ใช้ `note.txt` (`text/plain`) · ยังไม่มี TC ไฟล์นามสกุล `.jpg` ที่เนื้อหาไม่ใช่ JPEG |
| นับตัวอักษรไทยแบบ code point (FR-12 · NFR-10) | TC-G8-1 ใช้อักษรอังกฤษ · ไม่ได้ตรวจผู้แก้/เวลา/เหตุผลในประวัติการแก้ (FR-13) |
| `/results` (FR-11 · NFR-11) | ไม่ได้ตรวจ `data-upstream`/`data-request-id` เทียบ `nginx_access.log` · ลำดับใหม่อยู่บน · ≥ 300 แถวไม่แบ่งหน้า |
| `report-date` (FR-14) | ไม่ได้ทดลองเปลี่ยนวันที่ของรายงาน |
| Test API ไม่มี `X-Test-Key` (FR-20 · NFR-08) | ยังไม่มี TC ตรวจว่าถูกปฏิเสธ |
| ลำดับการรัน TC-FAIL-1 → TC-LB-1 | หลัง `docker compose start mock-ai-1` ไม่รอ readiness และ `fail_timeout` ของ NGINX · ลำดับในไฟล์ปัจจุบันรัน TC-LB-1 ก่อน จึงผ่าน แต่ถ้าสลับลำดับอาจล้ม |

## 5.1 การทดสอบเชิงสำรวจและตรวจไขว้

- Charter และการสำรวจ: [CHARTERS.md](CHARTERS.md) · [EXPLORATION.md](EXPLORATION.md) (สำรวจครบ 5 Charter แล้ว)
- ตรวจไขว้แผน: [PLAN-REVIEW.md](PLAN-REVIEW.md) (ตรวจโดย Google Gemini ผ่าน Antigravity · พบรุนแรงสูง 3 ข้อ แก้ครบแล้ว)

## 6. Exit Criteria (เป็นตัวเลข)

| # | เกณฑ์ | เป้า | สถานะปัจจุบัน |
|---|---|---|---|
| EX-1 | Test Case ที่ผ่านในโหมดปกติ (`BUG_MODE=0`) | 42 ÷ 42 = **100%** | 42 ผ่าน (ดู [TEST-REPORT.md](TEST-REPORT.md)) |
| EX-2 | บั๊กที่ใส่ไว้ถูกจับได้เมื่อ `BUG_MODE=1` | **3 ÷ 3** (TC-R2-3 · TC-R3-2 · TC-G3-2 ล้ม) และไม่มี TC อื่นล้ม (39 ผ่าน) | 3 ÷ 3 · 39 ผ่าน (ดู [BUG-HUNT.md](BUG-HUNT.md)) |
| EX-3 | ทุก FR และ BR มี TC ≥ 1 | **24 ÷ 24 FR** และ **16 ÷ 16 BR** (G1–G12 · R1–R4) | 24 ÷ 24 FR (FR-21 มี TC-HEALTH-1 แล้ว · FR-20 และ FR-24 ตรวจผ่านทั้งชุดตาม §3.1) · 16 ÷ 16 BR |
| EX-4 | ค่าขอบของ R1–R4 ทดสอบครบ 3 จุดต่อเส้น | **100%** (R1 3 · R2 4 · R3 3 · R4 6 จุดย่อย) | ครบ |
| EX-5 | GIF ต่อ TC | 42 ไฟล์ `TC-*.gif` ใน `hw/evidence/gif/` · ไฟล์ละ ≤ 3 MB · ยาว ≤ 20 วินาที · รวม ≤ 90 MB | 42 ไฟล์ · ใหญ่สุด 0.77 MB (TC-G10-2) · ยาวสุด 17.8 วินาที (TC-FAIL-1) · รวม 11 MB |
| EX-6 | เวลารันชุดทดสอบทั้งหมดในโหมดปกติ | ≤ 5 นาที | 2.1 นาที |
| EX-7 | Test Case ที่ล้มเพราะ "เว็บผิด" ที่ยังไม่แก้ | **0** | 0 |
| EX-8 | Charter ที่สำรวจแล้ว | ≥ 4 จาก 4 | **5 จาก 5** (ดู [EXPLORATION.md](EXPLORATION.md)) |
| EX-9 | แผนผ่านการตรวจไขว้ | ข้อบกพร่องรุนแรงสูงที่ยังไม่แก้ 0 ข้อ | ตรวจแล้ว (Google Gemini · Antigravity) · พบสูง 3 ข้อ (H-1…H-3) แก้ครบ · **เหลือ 0** (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) |
| — | p95 · error rate · F1 ฯลฯ บน GPU | นอกขอบเขตของแผนนี้ (ระยะ M/C) | วัดแล้วในระยะ M/C · ดู [DELIVERY](../DELIVERY.md) หัวข้อ 5 |

เงื่อนไข "พร้อมส่งมอบ" ของส่วนเว็บโหมดจำลอง: EX-1 ถึง EX-9 ครบตามตารางข้างบน (รอบรันล่าสุดหลังแก้แผนตามการตรวจไขว้ D3) · งานบน GPU อยู่นอกแผนนี้
