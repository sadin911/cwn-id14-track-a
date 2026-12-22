# Requirements · SiteGate (แทร็ก A ข้อ 7)

อ้างอิง: [USER-STORIES.md](USER-STORIES.md) · โจทย์ `05_Final_Homework/problems/07_sitegate.md` · โจทย์กลาง `05_Final_Homework/README.md`
เลขผู้สอบ 14 · แทร็ก A · ค่าทศนิยมและร้อยละทุกจุดเทียบด้วยจำนวนเต็ม (เช่น `NV × 100 > 50 × P`, อัตราปกติเป็นจำนวนเต็ม ×10)

## 1. Functional Requirements (FR)

| รหัส | ข้อกำหนด | ที่มา (US) |
|---|---|---|
| FR-01 | เข้าสู่ระบบด้วยชื่อผู้ใช้/รหัสผ่าน (`/login`) 4 บัญชี: `staff1`(U1) · `staff2`(U2) · `reviewer1` · `admin1` · รหัสผิดแสดง `login-error` · ออกจากระบบได้ · หน้าแรกพาไปตามบทบาท | US-01 |
| FR-02 | หน้า `/submit` เลือกหลายไฟล์ (`submit-files`) · ติ๊ก `submit-urgent` ได้ทั้งชุด · ปุ่ม `submit-send` · แสดงข้อผิดพลาดใน `submit-error` | US-02 · US-04 |
| FR-03 | ตรวจขนาดชุด (G1) และชุดด่วน (G3) ก่อนบันทึก · ปฏิเสธทั้งชุด ไม่บันทึกรายการใดเลย | US-02 · US-04 |
| FR-04 | ตรวจชนิดไฟล์จาก magic bytes (JPEG `FF D8 FF` · PNG 8 ไบต์ signature) และขนาด ≤ 5×1024×1024 ไบต์ (G2) · ผิดข้อใด ปฏิเสธทั้งชุด | US-03 |
| FR-05 | บันทึกทุกรายการเป็น 1 แถวต่อ 1 รูปในตาราง `items` สถานะ `QUEUED` (Outbox) พร้อม `unit` ของผู้ส่ง · ธง `urgent` | US-02 · US-04 |
| FR-06 | Dispatcher หยิบรายการด้วย `FOR UPDATE SKIP LOCKED` ตามลำดับ 4 : 1 (G4) · ตั้ง `PROCESSING` · `attempts` + 1 · กำหนด `seq` ครั้งแรกที่ถูกหยิบ | US-15 |
| FR-07 | ส่ง HTTP `POST /predict` ไป `AI_BASE_URL` ทีละรูป พร้อม `Authorization: Bearer <AI_API_KEY>` · `X-Filename` · `X-Attempt` · อ่าน `X-Upstream` และ `X-Request-Id` จากคำตอบแล้วบันทึกตามที่ได้รับ | US-20 |
| FR-08 | ลองซ้ำรวมไม่เกิน 3 ครั้ง (G5) เมื่อ HTTP ไม่ใช่ 200 · เกิน 60 วินาที · แปลงคำตอบไม่ได้ · ครบ 3 ครั้งเป็น `ERROR` | US-17 |
| FR-09 | แปลง `raw` → `answer {P,NH,NM,NV}` โดยนับกรอบที่ `conf ≥ conf_threshold` ของ 4 คลาส `Person` · `NO-Hardhat` · `NO-Mask` · `NO-Safety Vest` | US-05 ถึง US-08 |
| FR-10 | คิดสถานะ `OK`/`WARN`/`ALERT`/`INVALID` ที่เว็บด้วย R1–R4 และ G7 (โค้ดชุดเดียวกันทั้งโหมดจำลองและ GPU) | US-05 ถึง US-09 |
| FR-11 | หน้า `/results` แสดงทุกรายการที่มีสิทธิ์เห็นในหน้าเดียว ไม่แบ่งหน้า รายการใหม่อยู่บน · แต่ละ `result-row` มี `data-item` `data-unit` `data-urgent` `data-status` `data-original-status` `data-seq` `data-attempts` `data-upstream` `data-request-id` | US-04 · US-10 · US-15 |
| FR-12 | ผู้ตรวจทานแก้สถานะได้ (`override-open` → `override-status` · `override-reason` · `override-submit`) · เหตุผลหลังตัดช่องว่างหัวท้าย ≥ 10 ตัวอักษร (นับ Unicode code point) · ข้อผิดพลาดใน `override-error` | US-10 |
| FR-13 | เก็บประวัติการแก้ในตาราง `overrides` (สถานะเดิม · สถานะใหม่ · เหตุผล · ผู้แก้ · เวลา) และคง `data-original-status` เป็นสถานะจากโมเดล | US-10 |
| FR-14 | หน้า `/report` (วันตั้งต้น = วันนี้ Asia/Bangkok · `report-date`) แสดง `report-row` 1 แถวต่อหน่วยงาน มี `data-ok-rate` `data-alert` `data-total` `data-n-ok` `data-n-warn` `data-n-alert` `data-n-invalid` `data-n-error` | US-12 · US-13 |
| FR-15 | ปุ่ม `report-export-csv` ดาวน์โหลด CSV คอลัมน์ `date,unit,total,ok,warn,alert,invalid,error,ok_rate` | US-14 |
| FR-16 | หน้า `/telemetry` แสดง `telemetry-pending` และ `upstream-row` (`data-upstream` · `data-state` `up`/`down` · `data-count`) | US-21 · US-16 |
| FR-17 | ปฏิเสธชุดปกติเมื่อ P + n > 200 ด้วย HTTP 429 + `Retry-After` (G6) · ชุดด่วนไม่ถูกนับและไม่ถูกปฏิเสธ | US-16 |
| FR-18 | ควบคุมสิทธิ์ตามบทบาท (G12): ผู้ส่งงานเห็นเฉพาะหน่วยงานตนเอง · ผู้ตรวจทานเห็นทุกหน่วย · ผู้ดูแลระบบเข้าได้เฉพาะ `/telemetry` · ไม่มีสิทธิ์ → พากลับ `/login` (หน้า) หรือ 401/403 (API) | US-11 |
| FR-19 | `build-stamp` ท้ายทุกหน้า: `STUDENT_TAG` · `AI_MODE` · commit สั้น · เวลา UTC ของเซิร์ฟเวอร์ (โหมด GPU เพิ่ม instance id) | ข้อกำหนดโจทย์กลาง |
| FR-20 | API สำหรับทดสอบ (เปิดเมื่อ `ENABLE_TEST_API=1` และมี `X-Test-Key`): `POST /api/test/reset` · `POST /api/test/dispatcher` | ข้อกำหนดโจทย์กลาง |
| FR-21 | `GET /api/health` ตอบ 200 `{"status":"ok"}` | ข้อกำหนดโจทย์กลาง |
| FR-22 | โหมดจำลอง: `mock-ai-0/1` ตอบจากชื่อไฟล์ `p<P>_nh<NH>_nm<NM>_nv<NV>` (ไม่ตรง = `p3_nh0_nm0_nv0`) · `poison` → HTTP 500 เสมอ · `fail2` → 500 ใน 2 ครั้งแรก | US-17 · US-05 ถึง US-08 |
| FR-23 | NGINX โหมดจำลอง `least_conn` + Passive Failover + ตรวจ API key + `log_format hw` + header `X-Request-Id` / `X-Upstream` | US-20 |
| FR-24 | โหมด `BUG_MODE=1` ทำให้กติกาผิด 3 ข้อ (R2 · R3 · G3) ที่ค่าขอบ เพื่อใช้ทดสอบชุดทดสอบ (ดู [BUGS-SECRET.md](BUGS-SECRET.md)) | ข้อกำหนดโจทย์กลาง (A4/D5) |

## 2. Business Rules (BR) พร้อมค่าขอบ

### 2.1 กติกากลาง G1–G12

| รหัส | กติกา | ค่าขอบ 3 จุด (ตามโจทย์กลาง) | ที่มา (US) |
|---|---|---|---|
| BR-G1 | ชุดละ 1–30 รายการ | 30 → รับ · 31 → ปฏิเสธทั้งชุด · 0 → ปฏิเสธ | US-02 |
| BR-G2 | ภาพ JPG/PNG ไม่เกิน 5 MB (5×1024×1024 ไบต์) · มีรายการผิดปฏิเสธทั้งชุด | 5×1024×1024 → รับ · +1 ไบต์ → ปฏิเสธ · ต่ำกว่าเส้น (เช่น −1 ไบต์) → รับ (จุดที่ 3 อนุมานจากกติกา) · ส่วนข้อความ 1–500 ตัวอักษรไม่เกี่ยวข้องกับข้อนี้ (รับเฉพาะภาพ) | US-03 |
| BR-G3 | ชุดด่วนติ๊กได้ทั้งชุด ไม่เกิน 5 รายการ | 5 → รับ · 6 → ปฏิเสธทั้งชุด · 1 → รับ (จุดที่ 3 อนุมาน) | US-04 |
| BR-G4 | ลำดับ 4 : 1 · วัดจาก `data-seq` | ด่วนติดกัน 3 → ถัดไปเป็นด่วนได้ · ด่วนติดกัน 4 → ถัดไปต้องเป็นปกติ · ไม่มีปกติรอ → ด่วนติดกันกี่รายการก็ได้ | US-15 |
| BR-G5 | ลองซ้ำรวม 3 ครั้ง · ครบ 3 ครั้งไม่สำเร็จ → `ERROR` ไม่มีครั้งที่ 4 | ล้มเหลว 2 ครั้งแล้วครั้งที่ 3 สำเร็จ → ได้ผลปกติ · ล้มเหลว 3 ครั้ง → `ERROR` · `data-attempts` ไม่เกิน 3 | US-17 |
| BR-G6 | P = จำนวนรายการปกติ `QUEUED` + `PROCESSING` ทั้งระบบ · รับเมื่อ P + n ≤ 200 · เกิน → 429 + `Retry-After` = max(60, ⌈(P + n − 200) ÷ 8⌉ × 60) วินาที · ชุดด่วนไม่นับ | P + n = 199 → รับ · 200 → รับ · 201 → 429 และ `Retry-After: 60` | US-16 |
| BR-G7 | ลำดับสถานะ `INVALID` > `ALERT` > `WARN` > `OK` | `p16_nh1_nm0_nv0` → `INVALID` · `p5_nh0_nm1_nv3` → `ALERT` · ไม่เข้ากติกาใด → `OK` | US-09 |
| BR-G8 | แก้ผลได้เฉพาะผู้ตรวจทาน · เหตุผล ≥ 10 ตัวอักษร (หลังตัดช่องว่างหัวท้าย) · เก็บสถานะเดิม ผู้แก้ และเวลา | 9 ตัวอักษร → ปฏิเสธ · 10 → รับ · 11 → รับ | US-10 |
| BR-G9 | อัตราปกติ = `OK ÷ (OK + WARN + ALERT) × 100` ปัดครึ่งขึ้น 1 ตำแหน่ง · ใช้สถานะหลังแก้ · ไม่นับ `INVALID`/`ERROR` · ตัวหาร 0 → `NA` · วันที่ตามเวลา Asia/Bangkok | ตัวหาร 0 → `NA` · 1 ÷ 16 = 6.25 → `6.3` (ปัดครึ่งขึ้น) · 9 ÷ 10 → `90.0` | US-12 |
| BR-G10 | อัตราปกติ **ต่ำกว่า** 90.0 → แดง | 89.9 → แดง · 90.0 → ไม่แดง · 90.1 → ไม่แดง (ตามโจทย์กลาง "ต่ำกว่าเกณฑ์ 0.1 · เท่ากับ · สูงกว่า 0.1") | US-13 |
| BR-G11 | CSV คอลัมน์ `date,unit,total,ok,warn,alert,invalid,error,ok_rate` | — (ไม่มีตัวเลขค่าขอบ) | US-14 |
| BR-G12 | ผู้ส่งงาน: ส่งและดูผลของหน่วยงานตนเอง · ผู้ตรวจทาน: ดูทุกหน่วย แก้ผล ดูรายงาน · ผู้ดูแลระบบ: ดูหน้า `/telemetry` อย่างเดียว | — (ไม่มีตัวเลขค่าขอบ) | US-11 |

### 2.2 กติกาเฉพาะโจทย์ R1–R4

| รหัส | เงื่อนไข | สถานะ | ค่าขอบ 3 จุด (ตามไฟล์โจทย์ ตาราง "ค่าขอบ") | ที่มา (US) |
|---|---|---|---|---|
| BR-R1 | NH ≥ 1 | `ALERT` | เส้น NH = 1: `p5_nh0_nm0_nv0` → `OK` · `p5_nh1_nm0_nv0` → `ALERT` · `p5_nh2_nm0_nv0` → `ALERT` | US-05 |
| BR-R2 | NM = 1 → `WARN` · NM ≥ 2 → `ALERT` | `WARN`/`ALERT` | เส้น NM = 1: `p5_nh0_nm0_nv0` → `OK` · `p5_nh0_nm1_nv0` → `WARN` · `p5_nh0_nm2_nv0` → `ALERT` · เส้น NM = 2: `p5_nh0_nm1_nv0` → `WARN` · `p5_nh0_nm2_nv0` → `ALERT` · `p5_nh0_nm3_nv0` → `ALERT` | US-06 |
| BR-R3 | NV ≥ 1 และ NV × 100 ≤ 50 × P → `WARN` · NV ≥ 1 และ NV × 100 > 50 × P → `ALERT` | `WARN`/`ALERT` | เส้น NV ÷ P = 50%: `p4_nh0_nm0_nv1` (25%) → `WARN` · `p4_nh0_nm0_nv2` (50%) → `WARN` · `p4_nh0_nm0_nv3` (75%) → `ALERT` | US-07 |
| BR-R4 | P = 0 หรือ P ≥ 16 | `INVALID` | เส้น P = 1: `p0_nh0_nm0_nv0` → `INVALID` · `p1_nh0_nm0_nv0` → `OK` · `p2_nh0_nm0_nv0` → `OK` · เส้น P = 16: `p15_nh0_nm0_nv0` → `OK` · `p16_nh0_nm0_nv0` → `INVALID` · `p17_nh0_nm0_nv0` → `INVALID` | US-08 |

ไม่เข้ากติกาใด → `OK` · เมื่อชนกันใช้ BR-G7 · เกณฑ์สีแดงของรายงานของข้อนี้: อัตราปกติ < 90.0

## 3. Non-Functional Requirements (NFR)

| รหัส | หมวด | ข้อกำหนด (ตัวเลข) | วิธีตรวจ / ขอบเขต | ที่มา (US) |
|---|---|---|---|---|
| NFR-01 | ประสิทธิภาพ (SLO) | p95 ของ `latency_ms` ≤ **500 ms** และ error rate < **1%** ต่อขั้นโหลด (nearest-rank · วัดตามโปรโตคอลโจทย์กลางผ่าน NGINX 127.0.0.1:8080) | โหมด GPU ระยะ C3 — **นอกขอบเขตของ TEST-PLAN นี้** (โหมดจำลอง) · วัดแล้ว: c3 ที่ 256 ผู้ใช้ p95 416 ms · error 0% (`results/serving/SERVING.md`) | US-18 |
| NFR-02 | ความเร็วที่ผู้ใช้รู้สึก | ในรูปที่ตรวจสำเร็จ ≥ **95 ใน 100** รูปได้คำตอบจากเครื่องภายใน **0.5 วินาที** (เท่ากับ p95 ≤ 500 ms) | โหมด GPU · ผลเดียวกับ NFR-01 | US-18 |
| NFR-03 | คุณภาพโมเดล | `f1_no_hardhat` บนชุดวัดผลลับ **82 ภาพ** ≥ **0.800** (ภาพบวกจริง = เฉลยมี `NO-Hardhat` ≥ 1 · ภาพทายบวก = `answer.NH` ≥ 1 · F1 = 2·TP ÷ (2·TP + FP + FN)) | วัดบน GPU แล้ว: validation 114 ภาพได้ 0.946 · ค่าบนชุดลับรอผู้สอนแจ้ง (ไม่มีเฉลย) | US-19 |
| NFR-04 | คุณภาพเทียบ Baseline | `f1_no_hardhat` ของโมเดลที่เทรน − ของ Baseline (checkpoint จบ epoch 3) ≥ **0.050** · เทรน ≥ 10 epoch · ช่วง `train` ≤ 60 นาที | วัดบน GPU แล้ว: validation ดีกว่า Baseline +0.628 · เทรน 30 epoch · ค่าบนชุดลับรอผู้สอนแจ้ง | US-19 |
| NFR-05 | การเปิดระบบ | หลัง `docker compose up -d --build` `GET /api/health` ตอบ 200 `{"status":"ok"}` ภายใน **600 วินาที** โดยไม่แก้ไฟล์ใด | ตรวจทางอ้อม (ชุดทดสอบรันได้หลังเปิดระบบ) · ไม่ได้จับเวลาจริง | FR-21 |
| NFR-06 | ปริมาณงาน | ชุด **30** รายการได้สถานะสุดท้ายครบภายใน **60 วินาที** (โหมดจำลอง · `MOCK_DELAY_MS=200` · Dispatcher 8 worker) | TC-G1-1 (รอด้วย timeout 90 วินาที ไม่ได้ยืนยัน 60 วินาทีเป๊ะ — ดูช่องว่างใน TEST-PLAN) | US-18 |
| NFR-07 | ความทนทาน / Failover | เมื่อหยุด upstream 1 ตัว คำขอใหม่ต้องไม่ `ERROR` (โหมดจำลอง: 20 รายการหลังหยุด `mock-ai-1` 10 วินาที ได้ `ERROR` = 0) · โหมด GPU: error ช่วง [40, 90) วินาทีของการทดสอบ Failover = 0 | TC-FAIL-1 (จำลอง) · โหมด GPU รอบแรกมี error 3 รายการ (ไม่ผ่าน) · รอบ 2 = 0 | US-20 |
| NFR-08 | ความปลอดภัย | ทุกคำขอ `/predict` ต้องมี API key (`Authorization: Bearer`) ไม่ตรง → 401 · รหัสผ่านเก็บแบบ scrypt + salt · cookie เซสชัน HttpOnly ลงนามด้วย HMAC-SHA256 · API ทดสอบใช้ได้เมื่อ `ENABLE_TEST_API=1` และมี `X-Test-Key` | ตรวจจากโค้ด/ระยะ D (TC ไม่ได้ทดสอบ 401 ของ NGINX โดยตรง) | US-20 |
| NFR-09 | Timeout | คำขอไป NGINX รอไม่เกิน **60 วินาที** (`AbortSignal.timeout(60000)`) เกินนับเป็นล้มเหลวตาม G5 | ตรวจจากโค้ด (ไม่มี TC จำลอง timeout) | US-17 |
| NFR-10 | ความถูกต้องของตัวเลข | เทียบเปอร์เซ็นต์/อัตราด้วยจำนวนเต็ม (ไม่ใช้ float) · นับตัวอักษรแบบ Unicode code point หลังตัดช่องว่างหัวท้าย · ปัดครึ่งขึ้น | TC-G8-1 · TC-G9/G10 · TC-R3-2 | US-07 · US-10 · US-12 |
| NFR-11 | ความจุหน้าแสดงผล | `/results` แสดง ≥ 300 แถวในหน้าเดียว ไม่แบ่งหน้า (โค้ดจำกัดที่ 1,000 แถว) | TC-G6-1 ทำคิว 200 รายการ แต่ไม่ได้ตรวจจำนวนแถวที่แสดง | US-02 |
| NFR-12 | ความสามารถตรวจสอบย้อนหลัง | ทุกรายการเก็บ `request_id` และ `upstream` จาก header ของ NGINX · ล็อกที่ `hw/app/logs/nginx_access.log` รูปแบบ `$request_id\|$msec\|$upstream_addr\|$upstream_response_time\|$request_time\|$status\|$request_method\|$uri\|<tag>` | TC-LB-1 อ่านล็อกจริง | US-20 · US-21 |

หมายเหตุ: NFR-01 ถึง NFR-04 วัดบน GPU จริงแล้ว รายละเอียดอยู่ใน `results/serving/SERVING.md` และ `results/train/COMPARE.md`

## 4. ตาราง User Story → Requirement

| US | FR | BR | NFR |
|---|---|---|---|
| US-01 เข้าสู่ระบบ | FR-01 · FR-18 | BR-G12 | NFR-08 |
| US-02 ส่งชุด 1–30 | FR-02 · FR-03 · FR-05 | BR-G1 | NFR-06 · NFR-11 |
| US-03 ชนิด/ขนาดไฟล์ | FR-04 | BR-G2 | — |
| US-04 งานด่วน ≤ 5 | FR-02 · FR-03 · FR-05 | BR-G3 | — |
| US-05 หมวก | FR-09 · FR-10 | BR-R1 | — |
| US-06 หน้ากาก | FR-09 · FR-10 | BR-R2 | — |
| US-07 เสื้อสะท้อนแสง | FR-09 · FR-10 | BR-R3 | NFR-10 |
| US-08 ภาพใช้ไม่ได้ | FR-09 · FR-10 | BR-R4 | — |
| US-09 ลำดับสถานะ | FR-10 | BR-G7 | — |
| US-10 แก้ผล | FR-12 · FR-13 | BR-G8 | NFR-10 |
| US-11 สิทธิ์ | FR-18 | BR-G12 | NFR-08 |
| US-12 รายงานรายวัน | FR-14 | BR-G9 | NFR-10 |
| US-13 สีแดง | FR-14 | BR-G10 | NFR-10 |
| US-14 CSV | FR-15 | BR-G11 | — |
| US-15 ลำดับ 4 : 1 | FR-06 · FR-11 | BR-G4 | — |
| US-16 เพดาน 429 | FR-16 · FR-17 | BR-G6 | — |
| US-17 ลองซ้ำ 3 ครั้ง | FR-08 · FR-22 | BR-G5 | NFR-09 |
| US-18 ความเร็ว | FR-07 | — | NFR-01 · NFR-02 · NFR-06 |
| US-19 คุณภาพหมวก | FR-09 | — | NFR-03 · NFR-04 |
| US-20 2 GPU + API key + Failover | FR-07 · FR-23 | — | NFR-07 · NFR-08 · NFR-12 |
| US-21 `/telemetry` | FR-16 | BR-G12 | NFR-12 |

ทุก US ที่เป็น Must (US-01 ถึง US-13, US-15 ถึง US-20) มี Requirement ≥ 1 ข้อ · FR-19 ถึง FR-21 · FR-24 ไม่ได้มาจาก US โดยตรงแต่มาจากข้อกำหนดของโจทย์กลาง
