# Test Plan · SiteGate (แทร็ก A ข้อ 7)

อ้างอิง: [USER-STORIES](../docs/USER-STORIES.md) · [REQUIREMENTS](../docs/REQUIREMENTS.md) · [DESIGN](../docs/DESIGN.md) · [TEST-DATA](../docs/TEST-DATA.md) · [BACKLOG](../BACKLOG.md) (EXP-01–EXP-06) · สคริปต์ `test/e2e/rules.spec.js` · `test/e2e/system.spec.js` · `test/e2e/hardening.spec.js` · `test/e2e/gaps.spec.js` · `test/unit/rules.test.mjs`

**สถานะการรัน:** E2E ทั้ง 53 ข้อรันแล้วบนเครื่องโฮสต์: โหมดปกติ **53 ผ่าน** (2.8 นาที) · `BUG_MODE=1` **ล้ม 3 · ผ่าน 50** (2.9 นาที) · ล็อกใน [`HOST-RUN.log`](../HOST-RUN.log) · เทสต์หน่วย **16 ผ่าน 0 ล้ม**

## 1. ขอบเขตและวิธีทดสอบ

- **ขอบเขต:** เว็บโหมดจำลอง (`AI_MODE=mock`) เท่านั้น · Test Case E2E ทั้ง 53 ข้อรันกับ `mock-ai-0/1` ผ่าน NGINX ในเครื่องเดียว · **ไม่ครอบคลุม** การทดสอบบน GPU จริง (คุณภาพโมเดล NFR-03/04 · SLO ความจุ NFR-01/02 · Failover บน GPU) ซึ่งวัดแยกในระยะ M/C แล้ว ดู `results/serving/SERVING.md` และ `results/train/COMPARE.md`
- **เครื่องมือ:** Playwright (`@playwright/test` ^1.64) · `workers: 1` (แชร์ฐานข้อมูลเดียวกัน ทดสอบทีละข้อ) · `retries: 0` · timeout ต่อข้อ 120 วินาที · รันไฟล์ตามลำดับชื่อ: `gaps` → `hardening` → `rules` → `system` · บันทึกวิดีโอทุกข้อ แล้วแปลงเป็น GIF ด้วย `test/make-gifs.sh` · เทสต์หน่วยใช้ `node --test` (ไม่ต้องเปิดเว็บ)
- **ก่อนทุกข้อ (E2E):** `POST /api/test/reset` (ล้างข้อมูล) และเปิด Dispatcher
- **การเปิดเว็บ:** `cd app && cp .env.example .env && docker compose up -d --build` โดยไม่แก้ไฟล์ใด (`SESSION_SECRET` ไม่ต้องตั้ง: เว็บสุ่มแล้วเก็บใน `settings.session_secret` ครั้งแรก)
- **การรัน E2E:** `cd test/e2e && npm install && npx playwright test` · เปิดโหมดบั๊กด้วย `BUG_MODE=1` ใน `.env` (ดู [BUG-HUNT.md](BUG-HUNT.md)) · ถ้าพอร์ต 3430 ไม่ว่าง เปิดเว็บที่พอร์ต 3431 ด้วย `-f ../test/evidence/exploration/scripts/port-3431.override.yml` แล้วรันด้วย `BASE_URL=http://127.0.0.1:3431` (`playwright.config.js` อ่าน `BASE_URL`)
- **เงื่อนไขเพิ่มของ `hardening.spec.js`:** เครื่องที่รันต้องมี `docker compose` และรันได้ในโฟลเดอร์ `app/` (TC-FIX-1 ใช้ `docker compose exec db psql` และ `docker compose restart web` · TC-FIX-4 ใช้ `docker compose stop/start mock-ai-0 mock-ai-1`) · ถ้าเปิดเว็บด้วยไฟล์ override พอร์ต 3431 คำสั่ง `docker compose` ใน spec ไม่ได้ใส่ `-f` ของ override แต่ทำงานกับ service ชื่อเดียวกันได้
- **การรันเทสต์หน่วย:** จากโฟลเดอร์ `app/` ของแผน (ที่มี `test/`) รัน `node --test "test/unit/*.test.mjs"` · **ห้ามใช้** `node --test test/unit` (Node 22 ตีชื่อโฟลเดอร์เป็นไฟล์แล้วล้มด้วย `MODULE_NOT_FOUND`)
- รูปแบบ ID: `TC-<กติกา>-<เลข>` · `TC-FIX-<n>` = ข้อบกพร่องที่แก้ (EXP-0n) · `TC-GAP-<n>` = ช่องว่างที่รู้ · `UT-<nn>` = เทสต์หน่วย · วิดีโอของทุกข้ออยู่ที่ `test/evidence/<ID>.webm` แล้วแปลงเป็น GIF

## 2. Test Case: E2E 53 ข้อ + เทสต์หน่วย 16 ข้อ

คอลัมน์ "ผูกกับ" ใช้ FR/BR/NFR/US ตาม [REQUIREMENTS](../docs/REQUIREMENTS.md) · ข้อมูลที่ใช้ดู [TEST-DATA](../docs/TEST-DATA.md) · ทุก TC ใช้รหัสผ่าน `Hw-test-pass` และ `X-Test-Key: hw-test-key` ตาม `.env.example`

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

### 2.3 `hardening.spec.js` — ข้อบกพร่องที่แก้ (EXP-01…EXP-06) · 6 ข้อ · รันแล้ว ผ่าน 6

ทุกข้อเริ่มด้วย `POST /api/test/reset` · ข้อความ API ที่ตรวจเป็นข้อความเดิมของเว็บ (ไม่เปลี่ยน) · คุกกี้เซสชัน = `hw_session=<sid 43 ตัว base64url>.<HMAC-SHA256(secret, sid) hex 64 ตัว>` อายุ 8 ชม. (`Max-Age=28800`) เก็บ sha256(sid) ในตาราง `sessions` · secret = `SESSION_SECRET` ถ้าตั้ง ไม่งั้นสุ่มครั้งแรกแล้วเก็บใน `settings.session_secret` (`app/web/lib/auth.js`) · คอลัมน์ "ขั้นตอน" บรรยายตามโค้ด spec ปัจจุบัน

| ID | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-FIX-1 | รีสตาร์ต `web` ขณะมีรายการ `PROCESSING` (EXP-01) | หยุด Dispatcher → `staff1` ส่ง `…_recover.jpg` และ `…_exhausted.jpg` ผ่าน API → `psql` ตั้งทั้งสองเป็น `PROCESSING` โดย `attempts` = 1 และ 3 → `docker compose restart web` → รอ `/api/health` = 200 (≤ 90 วินาที) → เปิด Dispatcher → `/results` รอ 2 แถว · timeout ของข้อ 240 วินาที | `…_recover` → `OK` `attempts=2` · `…_exhausted` → `ERROR` `attempts=3` (ไม่มีครั้งที่ 4) | FR-05 · FR-06 · FR-08 · FR-11 · FR-20 · FR-21 · BR-G5 · US-15 · US-17 · EXP-01 |
| TC-FIX-2 | คุกกี้ที่ลงนามด้วย secret เก่าในซอร์สใช้ไม่ได้ (EXP-02) | `psql` ใส่แถวเซสชันจริงของ `staff1` ที่ยังไม่หมดอายุ → ลงนาม sid นั้นด้วยค่าเริ่มต้นเก่า → `GET /api/results` → เปิด `/results` ด้วยคุกกี้เดียวกัน | `401` · `{"error":"ต้องเข้าสู่ระบบก่อน"}` · หน้าเว็บกลับไป `/login` · แถวเซสชันมีจริง `401` จึงมาจากลายเซ็นเท่านั้น · ยืนยันแล้วว่าถ้าตั้ง secret เป็นค่าเก่า ข้อนี้ล้ม (ได้ 200) | FR-01 · FR-18 · BR-G12 · NFR-08 · US-01 · US-11 · EXP-02 |
| TC-FIX-3 | ออกจากระบบและเซสชันหมดอายุ (EXP-03) | `staff1` ล็อกอิน → ตรวจอายุคุกกี้ → `POST /api/logout` → ใช้คุกกี้เดิม · ล็อกอินใหม่ → `psql` ตั้ง `expires_at` เป็นอดีต → เรียกซ้ำ → เปิด `/results` ด้วยคุกกี้ที่ออกจากระบบแล้ว | อายุคุกกี้ 28,800 วินาที (± 120) · หลัง logout → `401` · ก่อนหมดอายุ `200` · หลังหมดอายุ `401` · หน้าเว็บกลับไป `/login` | FR-01 · FR-18 · NFR-08 · US-01 · EXP-03 |
| TC-FIX-4 | upstream ล้มทั้งคู่แล้ว `/telemetry` ไม่มีแถว `ai` (EXP-04) | หยุด `mock-ai-0` และ `mock-ai-1` → `staff1` ส่ง 1 รูป → รอสถานะสุดท้าย → `admin1` อ่าน `/api/telemetry` และเปิดหน้า `/telemetry` → เปิด mock คืน รอ `/health` · จบไฟล์แล้วรอ 11 วินาทีให้พ้น `fail_timeout` ของ NGINX | แถวได้สถานะสุดท้าย · telemetry `200` · ไม่มี `ai` ทั้งใน API และ `upstream-row` | FR-07 · FR-08 · FR-16 · FR-23 · BR-G12 · NFR-07 · NFR-12 · US-20 · US-21 · EXP-04 |
| TC-FIX-5 | id ผิดหรือไม่มีอยู่ (EXP-05) | `reviewer1` เรียก `GET` และ `POST …/override` กับ `GET …/image` ด้วย `abc` · `0` · `-1` · `1.5` · `9223372036854775808` แล้วด้วย `9223372036854775807` ที่ไม่มีอยู่ | id ผิดทั้ง 15 คำขอ: `400` `{"error":"ไม่พบรายการ"}` · id ไม่มีอยู่ทั้ง 3 คำขอ: `404` | FR-12 · BR-G8 · US-10 · EXP-05 |
| TC-FIX-6 | วันที่ที่ไม่มีจริง (EXP-06) | `reviewer1` เรียก `/api/report` และ `/api/report/csv` ด้วย `2026-02-30` · `2026-13-45` · `0000-00-00` · `2026/12/22` แล้วด้วย `2024-02-29` | 8 คำขอแรก: `400` `รูปแบบวันที่ไม่ถูกต้อง` · `2024-02-29` (อธิกสุรทิน) → `200` ทั้งสองเส้น | FR-14 · FR-15 · BR-G9 · BR-G11 · US-12 · US-14 · EXP-06 |

#### 2.3.1 ส่วนที่ TC-FIX ยังไม่ครอบคลุม

- TC-FIX-1 ไม่ตรวจ `pending` และข้อความ `error` ของการกู้คืน
- TC-FIX-3 ไม่ตรวจคุกกี้ผิดรูปแบบ และ `HttpOnly`
- TC-FIX-4 ไม่ตรวจว่าแถวเป็น `ERROR` · รอ NGINX 11 วินาทีท้ายไฟล์ ไม่ได้ probe ทีละ upstream
- TC-FIX-6 ไม่ตรวจ `2000-02-29` · `2100-02-29` · `0001-01-01` · `9999-12-31`

### 2.4 `gaps.spec.js` — ช่องว่างที่รู้จาก §5 ของแผน D1 · 5 ข้อ · รันแล้ว ผ่าน 5

| ID | ทดสอบ | ขั้นตอน | ผลที่คาดหวัง | ผูกกับ |
|---|---|---|---|---|
| TC-GAP-1 | Test API ไม่มีคีย์ / คีย์ผิด / คีย์ว่าง ถูกปฏิเสธและไม่ล้างข้อมูล | `staff1` ส่ง `p5_nh0_nm0_nv0` 1 รูปผ่านหน้าเว็บ รอผล → `POST /api/test/reset` และ `POST /api/test/dispatcher` (body `{"paused":true}`) แบบไม่มี `X-Test-Key` · `X-Test-Key: wrong-key` · `X-Test-Key: ""` (6 คำขอ) → เปิด `/results` → `POST /api/test/dispatcher` ด้วยคีย์ถูก `{"paused":false}` | 6 คำขอ → `403` ทุกคำขอ · `/results` ยังมี `result-row` 1 แถว (reset ไม่ทำงาน) · คีย์ถูก → `200` | FR-20 · NFR-08 |
| TC-GAP-2 | ไฟล์นามสกุล `.jpg` ที่เนื้อหาเป็น PDF ถูกปฏิเสธทั้งชุด (magic bytes) | `staff1` ส่งผ่านหน้าเว็บ: JPG ถูก + `fake.jpg` (เนื้อหา `%PDF-1.4…` · MIME `image/jpeg`) → ส่ง `fake2.jpg` (PDF) ผ่าน `POST /api/batches` → `/results` | หน้าเว็บ: `submit-error` มี `fake.jpg` · API: `400` และ `error` มี `fake2.jpg` · `/results` 0 แถว (JPG ที่ถูกในชุดเดียวกันไม่ถูกบันทึก) | FR-03 · FR-04 · BR-G2 · US-03 |
| TC-GAP-3 | แก้ผลรายการที่ยัง `QUEUED` ได้ `409` และไม่บันทึกประวัติ · เสร็จแล้วแก้ได้ | หยุด Dispatcher → `staff1` ส่ง `p5_nh1_nm0_nv0` ผ่าน API → ตรวจสถานะ `QUEUED` → `reviewer1` `POST …/override` `{"status":"OK","reason":"abcdefghijkl"}` (12 ตัว) → `GET …/override` → เปิด Dispatcher → รอผล → `POST …/override` เดิมอีกครั้ง | ส่งชุด `201` · ครั้งแรก `409` · `error` มี `ประมวลผลเสร็จแล้วเท่านั้น` · ประวัติ 0 แถว · หลังเปิด Dispatcher `data-status="ALERT"` (ผลเดิมจาก R1 ไม่ถูกแก้) · แก้ครั้งที่สอง `200` | FR-12 · FR-13 · BR-G8 · BR-R1 · US-10 |
| TC-GAP-4 | เปลี่ยน `report-date` เป็นวันอื่นแล้วกลับวันนี้ | `staff1` ส่ง 2 รูป OK รอผล → `reviewer1` เปิด `/report` → อ่าน U1 → กรอก `report-date` = `2020-01-01` → ตรวจ `report-export-csv` (`href`) และ `GET /api/report/csv?date=2020-01-01` → กรอกวันนี้ (ค่าตั้งต้นเดิม) | วันนี้: U1 `data-total="2"` · `2020-01-01`: U1 `data-total="0"` `data-ok-rate="NA"` · U2 `data-total="0"` · `href` มี `date=2020-01-01` · CSV ทุกแถวข้อมูลคอลัมน์ `total` = `0` · กลับวันนี้ U1 `data-total="2"` | FR-14 · FR-15 · BR-G9 (ตัวหาร 0 → `NA` · วันที่ตาม Asia/Bangkok) · BR-G11 · US-12 · US-14 |
| TC-GAP-5 | ประวัติ `GET /api/items/:id/override`: สิทธิ์ · ลำดับ · สถานะเก่า/ใหม่ · ผู้แก้ · เหตุผล | `staff1` ส่ง `fail2_p5_nh0_nm0_nv0` ผ่านหน้าเว็บ รอผล → `staff1` `GET …/override` → ออกจากระบบแล้ว `GET` โดยไม่มีคุกกี้ → `reviewer1` `GET` → แก้เป็น `WARN` (เหตุผลไทย `เหตุผลแรกยาวพอสิบตัว` 20 code point) → แก้เป็น `ALERT` (`second reason ok`) → `GET` → `/results` | ผล `OK` `attempts="3"` · `staff1` → `403` · ไม่ล็อกอิน → `401` · ก่อนแก้ `rows` = `[]` · แก้ทั้ง 2 ครั้ง `200` · ประวัติเรียงตามลำดับ `[OK→WARN, reviewer1]` `[WARN→ALERT, reviewer1]` · `reason` แถวที่ 2 = `second reason ok` · แถวแรกของ `/results` `data-status="ALERT"` `data-original-status="OK"` | FR-12 · FR-13 · FR-18 · FR-22 · BR-G5 · BR-G8 · BR-G12 · US-10 · US-17 |

### 2.5 `test/unit/rules.test.mjs` — เทสต์หน่วย 16 ข้อ · **รันแล้ว 2026-12-22: 16 ผ่าน · 0 ล้ม** (`node --test "test/unit/*.test.mjs"` · Node 22.23.4)

ทดสอบฟังก์ชันกติกาโดยตรง ไม่ต้องเปิดเว็บ (`pg` ถูกแทนด้วย stub เฉพาะตอนโหลด `report.js`) · ใช้เสริม E2E ที่ค่าขอบซึ่ง E2E ยังไม่มี (ไม่นับรวมใน 53 ข้อ)

| ID | ชื่อเทสต์ | ค่าขอบหลัก | ผูกกับ |
|---|---|---|---|
| UT-01 | R4 · จำนวนคน 0 และ ≥ 16 = INVALID, 1 และ 15 ไม่ | P 0 · 1 · 15 · 16 · 17 | FR-10 · BR-R4 |
| UT-02 | R1 · NO-Hardhat ≥ 1 = ALERT | NH 0 · 1 · 4 | FR-10 · BR-R1 |
| UT-03 | R2 · NO-Mask: 0 OK, 1 WARN, 2 ALERT | NM 0 · 1 · 2 · 3 | FR-10 · BR-R2 |
| UT-04 | R3 · NO-Vest: > 50% ของ P = ALERT, = 50% = WARN (จำนวนเต็ม) | P = 5: NV 2 (40%) → WARN · 3 (60%) → ALERT · P = 4: NV 2 (50%) → WARN · 3 (75%) → ALERT | FR-10 · BR-R3 · NFR-10 |
| UT-05 | G7 · INVALID > ALERT > WARN > OK | กติกาชนกัน | FR-10 · BR-G7 |
| UT-06 | BUG_MODE · ผิดที่ค่าขอบ R2 และ R3 (พฤติกรรมเดิมต้องคงอยู่) | โหมดบั๊ก: NM 1 → WARN · 2 → WARN · 3 → ALERT · P = 4 NV 2 (50%) → ALERT | FR-24 |
| UT-07 | interpretRaw · นับกรอบที่ conf ≥ threshold ของ 4 คลาส | threshold 0.5: conf 0.5 นับ · 0.49 ไม่นับ · คลาส `Hardhat` ไม่นับ · conf ไม่ใช่ตัวเลขไม่นับ | FR-09 |
| UT-08 | interpretRaw · แปลงไม่ได้ = null | raw ผิดรูปแบบ | FR-08 · FR-09 |
| UT-09 | G8 · เหตุผล ≥ 10 ตัวอักษรหลัง trim (นับ code point) | 9 → ปฏิเสธ · 10 → รับ · 11 → รับ · ตัดช่องว่างหัวท้าย | FR-12 · BR-G8 · NFR-10 |
| UT-10 | G8 · อักษรไทยนับเป็น code point (สระ/วรรณยุกต์นับ 1 ตัว) | ไทย 9 · 10 code point · สระ/วรรณยุกต์นับ 1 · อีโมจิ 1 ตัว = 1 | FR-12 · BR-G8 · NFR-10 |
| UT-11 | G9 · okRateX10 ปัดครึ่งขึ้น 1 ตำแหน่ง, ตัวหาร 0 = null/NA | ตัวหาร 0 → `NA` · 9 ÷ 10 → `90.0` · 1 ÷ 16 = 6.25 → `6.3` · 12.5 พอดี · 3.125 → 3.1 · 1.5625 → 1.6 | FR-14 · BR-G9 · NFR-10 |
| UT-12 | G9/G10 · เกณฑ์แดง: 90.0 ไม่แดง, 89.9 แดง (จำนวนเต็ม ×10) | 900 (90.0) → ไม่แดง · 899 (89.9) → แดง · 80.0 → แดง | BR-G10 |
| UT-13 | G1 · 1–30 รูปต่อชุด | 0 · 1 · 30 · 31 | FR-03 · BR-G1 |
| UT-14 | G3 · ชุดด่วนไม่เกิน 5 รูป (ไม่ใช่ BUG_MODE) | 5 · 6 | FR-03 · BR-G3 |
| UT-15 | G2 · ไฟล์ ≤ 5 MB และต้องเป็น JPG/PNG จริง (sniff) | 5,242,880 → รับ · 5,242,881 → ปฏิเสธ · GIF/ข้อความ → ปฏิเสธ | FR-04 · BR-G2 |
| UT-16 | G6 · เพดานคิว 200 และ Retry-After | `Retry-After`: P + n = 200 → 60 · 201 → 60 · 208 → 60 · 209 → 120 · 230 → 240 (เพดาน 200 · ไม่ได้ทดสอบการรับ/ปฏิเสธที่ route) | FR-17 · BR-G6 |

หมายเหตุ: คอลัมน์ "ค่าขอบหลัก" สรุปจาก assert ในไฟล์ (อ่านแล้ว 2026-12-22)

## 3. การครอบคลุม: ทุก FR และ BR มี Test Case ≥ 1

### 3.1 FR → TC

| FR | TC ที่ครอบคลุม (E2E ในสคริปต์) | เทสต์หน่วย |
|---|---|---|
| FR-01 | TC-AUTH-1 · TC-FIX-2 · TC-FIX-3 | — |
| FR-02 | TC-G1-1 · TC-G3-1 | — |
| FR-03 | TC-G1-2 · TC-G1-3 · TC-G3-2 · TC-GAP-2 | UT-13 · UT-14 |
| FR-04 | TC-G2-1 · TC-G2-2 · TC-G2-3 · TC-GAP-2 (magic bytes: `.jpg` ที่เป็น PDF) | UT-15 |
| FR-05 | TC-G1-1 · TC-G6-1 · TC-FIX-1 | — |
| FR-06 | TC-G4-1 · TC-FIX-1 (กู้คืนตอนเริ่ม Dispatcher) | — |
| FR-07 | TC-FAIL-1 · TC-FIX-4 · ทุก TC ที่ได้สถานะสุดท้าย (ส่งผ่าน `/predict` จริง) | — |
| FR-08 | TC-G5-1 · TC-FAIL-1 · TC-FIX-1 · TC-FIX-4 | UT-08 |
| FR-09 | TC-R1-1 · TC-MOCK-1 · ทุก TC ของ R1–R4 (นับกรอบ conf ≥ threshold: กรอบ `Person` conf 0.15 ของ mock ต้องไม่ถูกนับ ถ้านับ P จะเกินและผลของ TC-R4-4 `p15` จะเป็น `INVALID`) | UT-07 · UT-08 |
| FR-10 | TC-R1-1…R4-6 · TC-PRI-1 · TC-PRI-2 | UT-01…UT-05 |
| FR-11 | TC-G4-1 (อ่าน `data-seq` · `data-urgent`) · TC-G3-1 · TC-G5-1 (`data-attempts`) · TC-FIX-1 (`data-attempts`) | — |
| FR-12 | TC-G8-1 · TC-G9-2 · TC-FIX-5 · TC-GAP-3 · TC-GAP-5 | UT-09 · UT-10 |
| FR-13 | TC-G8-1 (`data-original-status`) · TC-GAP-3 (ไม่บันทึกเมื่อ 409) · TC-GAP-5 (สถานะเก่า/ใหม่ · ผู้แก้ · เหตุผล · ลำดับ) | — |
| FR-14 | TC-G9-1 · TC-G9-2 · TC-G10-1 · TC-G10-2 · TC-FIX-6 · TC-GAP-4 (`report-date`) | UT-11 |
| FR-15 | TC-G11-1 · TC-FIX-6 · TC-GAP-4 | — |
| FR-16 | TC-G6-1 (`telemetry-pending`) · TC-LB-1 · TC-FAIL-1 · TC-FIX-4 | — |
| FR-17 | TC-G6-1 | UT-16 |
| FR-18 | TC-G12-1 · TC-AUTH-1 · TC-FIX-2 · TC-FIX-3 · TC-GAP-5 (ประวัติ: ผู้ส่ง 403 · ไม่ล็อกอิน 401) | — |
| FR-19 | TC-AUTH-2 (6 หน้า: `/login` `/submit` `/results` `/report` `/telemetry`) | — |
| FR-20 | ทุก TC (`reset` และ `dispatcher` ใน `beforeEach`) · TC-GAP-1 (ไม่มีคีย์/คีย์ผิด → 403) | — |
| FR-21 | TC-HEALTH-1 · TC-FIX-1 (health กลับหลังรีสตาร์ต) | — |
| FR-22 | TC-MOCK-1 · TC-G5-1 · TC-GAP-5 (`fail2`) | — |
| FR-23 | TC-LB-1 · TC-FAIL-1 · TC-FIX-4 | — |
| FR-24 | ชุดทดสอบทั้งชุดรันกับ `BUG_MODE=1` (ดู [BUG-HUNT.md](BUG-HUNT.md)) → ล้ม TC-R2-3 · TC-R3-2 · TC-G3-2 | UT-06 |

### 3.2 BR → TC

| BR | TC (ในสคริปต์) | ค่าขอบที่ทดสอบ (ตาม REQUIREMENTS §2) |
|---|---|---|
| BR-G1 | TC-G1-1 · TC-G1-2 · TC-G1-3 · UT-13 | 30 → รับ · 31 → ปฏิเสธ · 0 → ปฏิเสธ (ครบ 3 จุด) |
| BR-G2 | TC-G2-1 · TC-G2-2 · TC-G2-3 · TC-GAP-2 · UT-15 | 5,242,880 → รับ · 5,242,881 → ปฏิเสธ · ผิดชนิด (นามสกุลผิด และนามสกุลถูกแต่เนื้อหาผิด) · **จุด −1 ไบต์ (5,242,879) ยังไม่มีใน E2E** |
| BR-G3 | TC-G3-1 · TC-G3-2 · UT-14 | 5 → รับ · 6 → ปฏิเสธ · **จุด 1 → รับ ยังไม่มีใน E2E** |
| BR-G4 | TC-G4-1 | ด่วนติดกัน 4 → ปกติ · ด่วนทั้งหมดก่อนปกติรายการที่ 3 · ไม่มีปกติรอ (ทางอ้อม) |
| BR-G5 | TC-G5-1 · TC-FIX-1 · TC-GAP-5 | ล้มเหลว 2 แล้วสำเร็จ (`attempts=3`) · ล้มเหลว 3 → `ERROR` · กู้คืนหลังรีสตาร์ต `attempts=2` (≤ 3) · ค้างที่ `attempts=3` ตอนรีสตาร์ต → `ERROR` ไม่มีครั้งที่ 4 |
| BR-G6 | TC-G6-1 · TC-FIX-1 · UT-16 | P + n = 200 → รับ · 201 → 429 `Retry-After: 60` · ด่วนไม่นับ · **จุด 199 ยังไม่มีใน E2E** |
| BR-G7 | TC-PRI-1 · TC-PRI-2 · UT-05 | INVALID > ALERT > WARN > OK |
| BR-G8 | TC-G8-1 · TC-G12-1 · TC-FIX-5 · TC-GAP-3 · TC-GAP-5 · UT-09 · UT-10 | 9 → ปฏิเสธ · 10 → รับ · 11 → รับ · เก็บสถานะเดิม/ผู้แก้/เหตุผล · ไทยนับ code point (UT) |
| BR-G9 | TC-G9-1 · TC-G9-2 · TC-G10-2 · TC-FIX-6 · TC-GAP-4 · UT-11 | ตัวหาร 0 → `NA` · 1 ÷ 16 = 6.25 → `6.3` · 9 ÷ 10 → `90.0` · ใช้สถานะหลังแก้ · ไม่นับ INVALID/ERROR · เลือกวันที่ได้ · 29 ก.พ. 2024 → 200 |
| BR-G10 | TC-G10-1 · TC-G9-1 · TC-G10-2 · UT-12 | 89.9 (62 ÷ 69) → แดง · 90.0 (9 ÷ 10) → ไม่แดง · 90.1 (64 ÷ 71) → ไม่แดง (ครบ 3 จุด) |
| BR-G11 | TC-G11-1 · TC-FIX-6 · TC-GAP-4 | หัวคอลัมน์ + ตัวเลขตรง · CSV ของวันที่เลือก |
| BR-G12 | TC-G12-1 · TC-AUTH-1 · TC-FIX-2 · TC-FIX-3 · TC-FIX-4 · TC-GAP-5 | 3 บทบาท + ไม่ล็อกอิน · หน้าเว็บและ API ตรง · คุกกี้ปลอม/หลัง logout → 401 · คุกกี้ของ session จริงที่ลงนามด้วย secret เก่า → 401 · session หมดอายุ → 401 |
| BR-R1 | TC-R1-1 · TC-R1-2 · TC-R1-3 · UT-02 | NH 0 → OK · 1 → ALERT · 2 → ALERT |
| BR-R2 | TC-R2-1 · TC-R2-2 · TC-R2-3 · TC-R2-4 · UT-03 | NM 0 → OK · 1 → WARN · 2 → ALERT · 3 → ALERT |
| BR-R3 | TC-R3-1 · TC-R3-2 · TC-R3-3 · UT-04 | P = 4: NV 1 (25%) → WARN · 2 (50%) → WARN · 3 (75%) → ALERT |
| BR-R4 | TC-R4-1…R4-6 · UT-01 | P 0 → INVALID · 1 → OK · 2 → OK · 15 → OK · 16 → INVALID · 17 → INVALID |

### 3.3 NFR และ US

| NFR | การตรวจ |
|---|---|
| NFR-01 · 02 · 03 · 04 | นอกขอบเขตของแผนนี้ (ต้องวัดบน GPU ระยะ M/C) |
| NFR-05 | TC-HEALTH-1 ตรวจคำตอบของ `/api/health` · TC-FIX-1 ตรวจ health กลับภายใน 90 วินาทีหลังรีสตาร์ต `web` · ไม่ได้จับเวลา 600 วินาทีหลัง `docker compose up` |
| NFR-06 | TC-G1-1 (รอสูงสุด 90 วินาที) |
| NFR-07 | TC-FAIL-1 · TC-FIX-4 (ล้มทั้งคู่ไม่สร้าง upstream ปลอม) |
| NFR-08 | TC-AUTH-1 · TC-G12-1 · TC-FIX-2 · TC-FIX-3 · TC-GAP-1 (Test API ต้องมี `X-Test-Key`) · 401 ของ NGINX เมื่อ API key ผิดยังไม่มี TC |
| NFR-09 | ไม่มี TC (ไม่ได้จำลอง timeout 60 วินาที) |
| NFR-10 | TC-R3-2 · TC-G8-1 · TC-G10-2 · UT-04 · UT-09 · UT-10 · UT-11 · UT-12 |
| NFR-11 | ไม่มี TC เฉพาะ |
| NFR-12 | TC-LB-1 · TC-FIX-4 |

US ที่เป็น Must ทุกเรื่องมี TC ≥ 1 ยกเว้น US-19 (คุณภาพโมเดล) ซึ่งตรวจนอกแผนนี้ และ US-18 ที่ตรวจเฉพาะส่วนชุด 30 รายการ (TC-G1-1) ในโหมดจำลอง

### 3.4 EXP (D1) → TC

| EXP | ระดับ (D1) | TC | ผล |
|---|---|---|---|
| EXP-01 | สูง | TC-FIX-1 | แก้แล้ว · ผ่าน |
| EXP-02 | สูง | TC-FIX-2 | แก้แล้ว · ผ่าน |
| EXP-03 | ปานกลาง | TC-FIX-3 | แก้แล้ว · ผ่าน |
| EXP-04 | ต่ำ | TC-FIX-4 | แก้แล้ว · ผ่าน |
| EXP-05 | ต่ำ | TC-FIX-5 | แก้แล้ว (override และ image) · ผ่าน |
| EXP-06 | ต่ำ | TC-FIX-6 · TC-GAP-4 | แก้แล้ว · ผ่าน |

## 4. Test Case ขั้นต่ำของไฟล์โจทย์ (ข้อ 9)

| ต้องมี | อยู่ใน |
|---|---|
| TC-R1-1…3 · TC-R2-1…4 · TC-R3-1…3 · TC-R4-1…6 · TC-PRI-1 · TC-MOCK-1 | ครบ 18 ข้อใน §2.1 (บวก TC-PRI-2 ที่เพิ่มเอง) |

รวม E2E **53 ข้อ** (19 + 23 + 6 + 5) มากกว่าขั้นต่ำ 30 ข้อของระยะ D2 · บวกเทสต์หน่วย 16 ข้อ

## 5. ช่องว่างที่รู้ (บันทึกอย่างตรงไปตรงมา)

### 5.1 ปิดแล้ว (มี TC และรันผ่าน)

| เรื่องจากแผน D1 | ปิดด้วย |
|---|---|
| magic bytes: ไฟล์ `.jpg` ที่เนื้อหาไม่ใช่ JPEG | TC-GAP-2 |
| `report-date` ไม่ได้ทดลองเปลี่ยนวันที่ | TC-GAP-4 |
| Test API ไม่มี `X-Test-Key` | TC-GAP-1 |
| ผู้แก้/เหตุผลในประวัติการแก้ (FR-13) | TC-GAP-5 (ยังไม่ตรวจเวลา `at`) |
| นับตัวอักษรไทยแบบ code point | UT-10 (หน่วย) · E2E ยังใช้เฉพาะข้อความยาวเกินขอบ |

### 5.2 ยังเปิดอยู่

| เรื่อง | รายละเอียด |
|---|---|
| ค่าขอบที่ไม่ได้ทดสอบใน E2E | G2 (5,242,879 ไบต์ → รับ) · G3 (ด่วน 1 รูป → รับ) · G6 (P + n = 199 → รับ) · R1–R4 ครบแล้ว |
| `/api/health` | ไม่ได้จับเวลา 600 วินาทีหลัง `docker compose up` |
| 60 วินาทีของชุด 30 รายการ | TC-G1-1 รอได้ถึง 90 วินาที ผ่านถ้าครบภายในนั้น ไม่ได้ assert ที่ 60 |
| API key ของ NGINX | ยังไม่ทดสอบ 401 เมื่อ key ผิด |
| Timeout 60 วินาที | ไม่ได้จำลอง |
| สิทธิ์ `/telemetry` ของ `reviewer1` | โค้ดปัจจุบันอนุญาต · ข้อกำหนดไม่ชัด (EXP-09) · ไม่แก้เว็บและไม่มี TC ยืนยันหรือห้าม · ต้องถามเจ้าของงานก่อนเปลี่ยน |
| โหมด GPU | ไม่ครอบคลุม |
| ค่าขอบกลางอื่น (D3 · ระดับกลาง) | G1 29 รูป · G3 ด่วน 4 รูป · G5 ล้มเหลว 1 ครั้งแล้วสำเร็จ (`attempts=2`: mock ไม่มีโหมดนี้) · G6 ชุด n > 1 ข้ามเพดานใน E2E (สูตร `Retry-After` เมื่อเกิน 9 และ 30 มีแล้วในระดับหน่วย UT-16) |
| `/results` (FR-11 · NFR-11) | ไม่ได้ตรวจ `data-upstream`/`data-request-id` เทียบ `nginx_access.log` · ลำดับใหม่อยู่บน · ≥ 300 แถวไม่แบ่งหน้า |
| ลำดับการรัน TC-FAIL-1 → TC-LB-1 | หลัง `docker compose start mock-ai-1` ไม่รอ readiness และ `fail_timeout` ของ NGINX (อยู่ใน `system.spec.js` ซึ่งห้ามแก้) · ลำดับในไฟล์ปัจจุบันรัน TC-LB-1 ก่อน และ TC-FAIL-1 เป็นข้อสุดท้ายของไฟล์สุดท้าย จึงไม่กระทบข้ออื่น |
| วันที่ปฏิทินในหน้าเว็บ | TC-FIX-6 ทดสอบที่ API เท่านั้น ไม่ได้กรอกวันไม่มีจริงใน `report-date` |

### 5.3 การทดสอบเชิงสำรวจและตรวจไขว้

- Charter และการสำรวจ: [CHARTERS.md](CHARTERS.md) · [EXPLORATION.md](EXPLORATION.md) (สำรวจครบ 5 Charter แล้ว · EXP-01…EXP-12)
- ตรวจไขว้แผนโดย Gemini: [PLAN-REVIEW.md](PLAN-REVIEW.md) (Google Gemini ผ่าน Antigravity · พบรุนแรงสูง 3 ข้อ แก้ครบแล้ว)
- ตรวจไขว้แผนโดย Codex: §7

## 6. Exit Criteria (เป็นตัวเลข)

| # | เกณฑ์ | เป้า | สถานะปัจจุบัน (2026-12-22) |
|---|---|---|---|
| EX-1 | Test Case E2E ที่ผ่านในโหมดปกติ (`BUG_MODE=0`) | 53 ÷ 53 = **100%** | **53 ÷ 53** (2.8 นาที) |
| EX-1u | เทสต์หน่วยผ่าน | 16 ÷ 16 | **16 ÷ 16 ผ่าน** (รันแล้ว 2026-12-22 · Node 22.23.4) |
| EX-2 | บั๊กที่ใส่ไว้ถูกจับได้เมื่อ `BUG_MODE=1` | **3 ÷ 3** และไม่มี TC อื่นล้ม | **3 ÷ 3** (TC-R2-3 · TC-R3-2 · TC-G3-2) · อีก 50 ข้อผ่าน |
| EX-3 | ทุก FR และ BR มี TC ≥ 1 | **24 ÷ 24 FR** และ **16 ÷ 16 BR** (G1–G12 · R1–R4) | 24 ÷ 24 FR · 16 ÷ 16 BR ด้วย TC ในสคริปต์อย่างเดียว (ตาม §3.1–3.2 · นับจากเอกสาร) |
| EX-4 | ค่าขอบของ R1–R4 ทดสอบครบ 3 จุดต่อเส้น | **100%** (R1 3 · R2 4 · R3 3 · R4 6 จุดย่อย) | ครบในแผน (§2.1) |
| EX-5 | GIF ต่อ TC | 53 ไฟล์ `TC-*.gif` · ไฟล์ละ ≤ 3 MB · ยาว ≤ 20 วินาที | **53 ไฟล์** · ใหญ่สุด 0.78 MB · ยาวสุด 17.8 วินาที |
| EX-6 | เวลารันชุดทดสอบทั้งหมดในโหมดปกติ | ≤ 5 นาที | 2.8 นาที |
| EX-7 | Test Case ที่ล้มเพราะ "เว็บผิด" ที่ยังไม่แก้ | **0** | **0** |
| EX-8 | Charter ที่สำรวจแล้ว | ≥ 4 จาก 4 | **5 จาก 5** |
| EX-9 | แผนผ่านการตรวจไขว้ต่างค่าย | ข้อบกพร่องระดับสูงที่ยังไม่แก้ **0** ข้อ | **0** · Codex อนุมัติ (ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)) |
| EX-10 | EXP-01…EXP-06 มี TC-FIX ที่ผ่าน | 6 ÷ 6 | **6 ÷ 6** |
| — | p95 · error rate · F1 ฯลฯ บน GPU | นอกขอบเขตของแผนนี้ (ระยะ M/C) | วัดแล้วในระยะ M/C |

เงื่อนไข "พร้อมส่งมอบ": EX-1 ถึง EX-10 ครบตามเป้า · **ครบแล้ว**สำหรับโหมดจำลอง

## 7. ตรวจไขว้ต่างค่าย (D3)

ผู้เขียน Claude · ผู้ตรวจ Codex (`cyolo1`) · พบสูง 0 · กลาง 4 · ต่ำ 1 แล้วแก้ · ตรวจซ้ำ **APPROVED** · รายละเอียดและการแก้ทุกข้อใน [PLAN-REVIEW.md](PLAN-REVIEW.md)
