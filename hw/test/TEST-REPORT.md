# Test Report · SiteGate (แทร็ก A ข้อ 7)

อ้างอิง: [TEST-PLAN.md](TEST-PLAN.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js` · GIF ที่ `hw/evidence/gif/`

## 1. สรุปผล

| รายการ | ค่า |
|---|---|
| โหมดที่ทดสอบ | โหมดจำลอง (`AI_MODE=mock`) · `BUG_MODE=0` · `MOCK_DELAY_MS=200` · เว็บที่พอร์ต 3431 (`port-3431.override.yml` · `BASE_URL=http://127.0.0.1:3431` เพราะพอร์ต 3430 มีงานอื่นใช้อยู่) |
| เครื่องมือ | Playwright (`@playwright/test`) · `workers=1` · `retries=0` |
| Test Case ทั้งหมด | 53 (`rules.spec.js` 19 · `system.spec.js` 23 · `hardening.spec.js` 6 · `gaps.spec.js` 5) |
| **ผ่าน / ไม่ผ่าน** | **53 / 0** (ผ่าน 100%) · รันบนเครื่องโฮสต์ |
| เวลารันรอบที่ผ่านครบ | 2.8 นาที (รวมวิดีโอทุกข้อ · เริ่ม 2026-12-22T03:04:53Z · ล็อกรายข้อ [`HOST-RUN.log`](../HOST-RUN.log)) |
| หลักฐาน | GIF 53 ไฟล์ `hw/evidence/gif/TC-*.gif` จากการรันรอบเดียวกับล็อก |
| ผลการรันกับ `BUG_MODE=1` | ดู [BUG-HUNT.md](BUG-HUNT.md) (ล้ม 3 ข้อ ผ่าน 50 · 2.9 นาที) |

หมายเหตุ: คอลัมน์เวลามาจากรอบ 2026-12-22T03:04:53Z · Test Case ทั้งหมดทดสอบโหมดจำลอง ไม่มีผลของโหมด GPU

## 2. ผลรายข้อ

| # | TC | ทดสอบ / ผลที่คาดหวัง | ผล | เวลา | GIF |
|---|---|---|---|---|---|
| 1 | TC-R1-1 | NH=0 · `p5_nh0_nm0_nv0` → OK | PASS | 2.6s | [evidence/gif/TC-R1-1.gif](../evidence/gif/TC-R1-1.gif) |
| 2 | TC-R1-2 | NH=1 · `p5_nh1_nm0_nv0` → ALERT | PASS | 2.6s | [evidence/gif/TC-R1-2.gif](../evidence/gif/TC-R1-2.gif) |
| 3 | TC-R1-3 | NH=2 · `p5_nh2_nm0_nv0` → ALERT | PASS | 2.6s | [evidence/gif/TC-R1-3.gif](../evidence/gif/TC-R1-3.gif) |
| 4 | TC-R2-1 | NM=0 · `p5_nh0_nm0_nv0` → OK | PASS | 2.6s | [evidence/gif/TC-R2-1.gif](../evidence/gif/TC-R2-1.gif) |
| 5 | TC-R2-2 | NM=1 · `p5_nh0_nm1_nv0` → WARN | PASS | 2.6s | [evidence/gif/TC-R2-2.gif](../evidence/gif/TC-R2-2.gif) |
| 6 | TC-R2-3 | NM=2 · `p5_nh0_nm2_nv0` → ALERT | PASS | 2.6s | [evidence/gif/TC-R2-3.gif](../evidence/gif/TC-R2-3.gif) |
| 7 | TC-R2-4 | NM=3 · `p5_nh0_nm3_nv0` → ALERT | PASS | 2.6s | [evidence/gif/TC-R2-4.gif](../evidence/gif/TC-R2-4.gif) |
| 8 | TC-R3-1 | P=4 NV=1 (25%) · `p4_nh0_nm0_nv1` → WARN | PASS | 2.6s | [evidence/gif/TC-R3-1.gif](../evidence/gif/TC-R3-1.gif) |
| 9 | TC-R3-2 | P=4 NV=2 (50% พอดี) · `p4_nh0_nm0_nv2` → WARN | PASS | 2.6s | [evidence/gif/TC-R3-2.gif](../evidence/gif/TC-R3-2.gif) |
| 10 | TC-R3-3 | P=4 NV=3 (75%) · `p4_nh0_nm0_nv3` → ALERT | PASS | 2.6s | [evidence/gif/TC-R3-3.gif](../evidence/gif/TC-R3-3.gif) |
| 11 | TC-R4-1 | P=0 · `p0_nh0_nm0_nv0` → INVALID | PASS | 2.6s | [evidence/gif/TC-R4-1.gif](../evidence/gif/TC-R4-1.gif) |
| 12 | TC-R4-2 | P=1 · `p1_nh0_nm0_nv0` → OK | PASS | 2.6s | [evidence/gif/TC-R4-2.gif](../evidence/gif/TC-R4-2.gif) |
| 13 | TC-R4-3 | P=2 · `p2_nh0_nm0_nv0` → OK | PASS | 2.6s | [evidence/gif/TC-R4-3.gif](../evidence/gif/TC-R4-3.gif) |
| 14 | TC-R4-4 | P=15 · `p15_nh0_nm0_nv0` → OK | PASS | 2.6s | [evidence/gif/TC-R4-4.gif](../evidence/gif/TC-R4-4.gif) |
| 15 | TC-R4-5 | P=16 · `p16_nh0_nm0_nv0` → INVALID | PASS | 2.6s | [evidence/gif/TC-R4-5.gif](../evidence/gif/TC-R4-5.gif) |
| 16 | TC-R4-6 | P=17 · `p17_nh0_nm0_nv0` → INVALID | PASS | 2.6s | [evidence/gif/TC-R4-6.gif](../evidence/gif/TC-R4-6.gif) |
| 17 | TC-PRI-1 | หลายกติกาชนกัน (G7) P=16 + NH=1 · `p16_nh1_nm0_nv0` → INVALID | PASS | 2.7s | [evidence/gif/TC-PRI-1.gif](../evidence/gif/TC-PRI-1.gif) |
| 18 | TC-PRI-2 | ALERT ชนะ WARN (G7) NM=1 + NV=3 ของ P=5 · `p5_nh0_nm1_nv3` → ALERT | PASS | 2.6s | [evidence/gif/TC-PRI-2.gif](../evidence/gif/TC-PRI-2.gif) |
| 19 | TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ → p3_nh0_nm0_nv0 · `gate` → OK | PASS | 2.6s | [evidence/gif/TC-MOCK-1.gif](../evidence/gif/TC-MOCK-1.gif) |
| 20 | TC-AUTH-1 | ล็อกอินได้ครบ 4 บัญชี ไปหน้าแรกของบทบาท · รหัสผิดเข้าไม่ได้ | PASS | 2.1s | [evidence/gif/TC-AUTH-1.gif](../evidence/gif/TC-AUTH-1.gif) |
| 21 | TC-AUTH-2 | build-stamp แสดงทุกหน้า (tag · mode · commit · เวลา UTC) · 6 หน้า: /login · /submit · /results (staff1) · /results · /report (reviewer1) · /telemetry (admin1) **(D3)** | PASS | 2.0s | [evidence/gif/TC-AUTH-2.gif](../evidence/gif/TC-AUTH-2.gif) |
| 22 | TC-HEALTH-1 | GET /api/health ตอบ 200 และ JSON {"status":"ok"} พอดี โดยไม่ต้องล็อกอิน **(D3 · ข้อใหม่)** | PASS | 1.3s | [evidence/gif/TC-HEALTH-1.gif](../evidence/gif/TC-HEALTH-1.gif) |
| 23 | TC-G1-1 | ชุด 30 รูปรับได้ ได้ผลครบ | PASS | 2.7s | [evidence/gif/TC-G1-1.gif](../evidence/gif/TC-G1-1.gif) |
| 24 | TC-G1-2 | ชุด 31 รูปถูกปฏิเสธทั้งชุด ไม่มีรายการถูกบันทึก | PASS | 1.6s | [evidence/gif/TC-G1-2.gif](../evidence/gif/TC-G1-2.gif) |
| 25 | TC-G1-3 | ไม่เลือกรูปเลยส่งไม่ได้ | PASS | 1.6s | [evidence/gif/TC-G1-3.gif](../evidence/gif/TC-G1-3.gif) |
| 26 | TC-G2-1 | ไฟล์ขนาด 5×1024×1024 ไบต์พอดี รับได้ | PASS | 1.9s | [evidence/gif/TC-G2-1.gif](../evidence/gif/TC-G2-1.gif) |
| 27 | TC-G2-2 | ไฟล์เกิน 5 MB เพียง 1 ไบต์ ปฏิเสธ | PASS | 1.8s | [evidence/gif/TC-G2-2.gif](../evidence/gif/TC-G2-2.gif) |
| 28 | TC-G2-3 | ไฟล์ผิดชนิดแม้ 1 ไฟล์ ปฏิเสธทั้งชุด | PASS | 1.6s | [evidence/gif/TC-G2-3.gif](../evidence/gif/TC-G2-3.gif) |
| 29 | TC-G3-1 | ชุดด่วน 5 รูปรับได้ data-urgent=true | PASS | 2.7s | [evidence/gif/TC-G3-1.gif](../evidence/gif/TC-G3-1.gif) |
| 30 | TC-G3-2 | ชุดด่วน 6 รูปปฏิเสธทั้งชุด | PASS | 1.6s | [evidence/gif/TC-G3-2.gif](../evidence/gif/TC-G3-2.gif) |
| 31 | TC-G4-1 | ด่วนก่อนปกติแต่ไม่ติดกันเกิน 4 ขณะมีปกติรอ | PASS | 2.6s | [evidence/gif/TC-G4-1.gif](../evidence/gif/TC-G4-1.gif) |
| 32 | TC-G5-1 | fail2 ได้ผลปกติที่ครั้งที่ 3 · poison ได้ ERROR ครั้งที่ 3 · รายการอื่นไม่กระทบ | PASS | 2.6s | [evidence/gif/TC-G5-1.gif](../evidence/gif/TC-G5-1.gif) |
| 33 | TC-G6-1 | คิวปกติ 200 รับ · รายการที่ 201 ได้ 429 + Retry-After 60 · ชุดด่วนยังรับ | PASS | 1.9s | [evidence/gif/TC-G6-1.gif](../evidence/gif/TC-G6-1.gif) |
| 34 | TC-G8-1 | แก้ผล: เหตุผล 9 ตัวอักษรไม่ได้ · 10 และ 11 ได้ · สถานะเดิมยังอยู่ · ผู้ส่งแก้ไม่ได้ | PASS | 3.0s | [evidence/gif/TC-G8-1.gif](../evidence/gif/TC-G8-1.gif) |
| 35 | TC-G9-1 | อัตราปกติ 90.0 พอดี ไม่แดง · INVALID และ ERROR ไม่นับในตัวหาร (9 OK + 1 ALERT + 3 INVALID + 1 ERROR → total 14 · n-error 1) · U2 ไม่มีงานแสดง NA **(D3)** | PASS | 2.8s | [evidence/gif/TC-G9-1.gif](../evidence/gif/TC-G9-1.gif) |
| 36 | TC-G10-1 | อัตราปกติ 89.9 (62 ÷ 69 · ต่ำกว่าเกณฑ์ 0.1) แดง **(D3)** | PASS | 3.8s | [evidence/gif/TC-G10-1.gif](../evidence/gif/TC-G10-1.gif) |
| 37 | TC-G10-2 | อัตราปกติ 90.1 (64 ÷ 71 · สูงกว่าเกณฑ์ 0.1) ไม่แดง · ปัดครึ่งขึ้น 1/16 → 6.3 **(D3)** | PASS | 5.1s | [evidence/gif/TC-G10-2.gif](../evidence/gif/TC-G10-2.gif) |
| 38 | TC-G9-2 | อัตราปกติเปลี่ยนตามการแก้ผล (ใช้สถานะหลังแก้) | PASS | 2.9s | [evidence/gif/TC-G9-2.gif](../evidence/gif/TC-G9-2.gif) |
| 39 | TC-G11-1 | ปุ่ม CSV: คอลัมน์ถูกต้องและตัวเลขตรงกับตารางรายงาน | PASS | 2.8s | [evidence/gif/TC-G11-1.gif](../evidence/gif/TC-G11-1.gif) |
| 40 | TC-G12-1 | สิทธิ์ครบตาราง: ไม่ล็อกอิน (หน้า → /login · API 401) · staff1/staff2 (หน้าต้องห้าม → /login · รายงาน/สถานะระบบ/แก้ผล API 403 · staff2 ไม่เห็น U1) · reviewer1 (เห็น U1+U2 · /submit → /login · ส่งงาน API 403) · admin1 (เฉพาะ /telemetry · API 403) **(D3)** | PASS | 4.4s | [evidence/gif/TC-G12-1.gif](../evidence/gif/TC-G12-1.gif) |
| 41 | TC-LB-1 | ส่ง 30 รายการ → upstream 2 แถว data-count>0 ทั้งคู่ และ nginx_access.log มี upstream 2 ที่อยู่ | PASS | 2.8s | [evidence/gif/TC-LB-1.gif](../evidence/gif/TC-LB-1.gif) |
| 42 | TC-FAIL-1 | หยุด mock-ai-1 → รอ 10 วินาที → ส่ง 20 รายการ ได้ผลสุดท้ายไม่ใช่ ERROR ครบ | PASS | 18.3s | [evidence/gif/TC-FAIL-1.gif](../evidence/gif/TC-FAIL-1.gif) |
| 43 | TC-FIX-1 | EXP-01 · รีสตาร์ต `web` ขณะมี `PROCESSING` → กลับเข้าคิวจนจบ · ครบ 3 ครั้งเป็น `ERROR` | PASS | 3.5s | [evidence/gif/TC-FIX-1.gif](../evidence/gif/TC-FIX-1.gif) |
| 44 | TC-FIX-2 | EXP-02 · คุกกี้ของเซสชันจริงที่ลงนามด้วย secret เก่าในซอร์ส → 401 | PASS | 1.5s | [evidence/gif/TC-FIX-2.gif](../evidence/gif/TC-FIX-2.gif) |
| 45 | TC-FIX-3 | EXP-03 · ออกจากระบบแล้วคุกกี้เดิม → 401 · เซสชันหมดอายุ → 401 | PASS | 1.7s | [evidence/gif/TC-FIX-3.gif](../evidence/gif/TC-FIX-3.gif) |
| 46 | TC-FIX-4 | EXP-04 · upstream ล้มทั้งคู่ `/telemetry` ไม่มีแถว `ai` | PASS | 10.3s | [evidence/gif/TC-FIX-4.gif](../evidence/gif/TC-FIX-4.gif) |
| 47 | TC-FIX-5 | EXP-05 · id ผิดรูป 400 · ไม่มีอยู่ 404 (override · image) | PASS | 1.5s | [evidence/gif/TC-FIX-5.gif](../evidence/gif/TC-FIX-5.gif) |
| 48 | TC-FIX-6 | EXP-06 · วันที่ไม่มีจริง 400 (JSON · CSV) | PASS | 1.5s | [evidence/gif/TC-FIX-6.gif](../evidence/gif/TC-FIX-6.gif) |
| 49 | TC-GAP-1 | Test API ไม่มีหรือผิด `X-Test-Key` → 403 | PASS | 2.7s | [evidence/gif/TC-GAP-1.gif](../evidence/gif/TC-GAP-1.gif) |
| 50 | TC-GAP-2 | ไฟล์ `.jpg` ที่เนื้อหาเป็น PDF ถูกปฏิเสธทั้งชุด | PASS | 1.6s | [evidence/gif/TC-GAP-2.gif](../evidence/gif/TC-GAP-2.gif) |
| 51 | TC-GAP-3 | แก้ผลขณะ `QUEUED` → 409 · เสร็จแล้วแก้ได้ | PASS | 2.7s | [evidence/gif/TC-GAP-3.gif](../evidence/gif/TC-GAP-3.gif) |
| 52 | TC-GAP-4 | เลือก `report-date` วันอื่น → 0 รายการ · `NA` | PASS | 2.8s | [evidence/gif/TC-GAP-4.gif](../evidence/gif/TC-GAP-4.gif) |
| 53 | TC-GAP-5 | ประวัติการแก้ผ่าน API · รายการ `fail2` สำเร็จครั้งที่ 3 | PASS | 2.7s | [evidence/gif/TC-GAP-5.gif](../evidence/gif/TC-GAP-5.gif) |

## 3. ข้อบกพร่องที่พบระหว่างการรัน (Defect table)

รอบแรกๆ ของการรันมี Test Case ล้ม 3 เรื่อง ทุกเรื่องแก้แล้ว และรอบก่อนตรวจไขว้ผ่านครบ 41 ข้อ · รอบหลังแก้แผนตามการตรวจไขว้ D3 (เพิ่ม TC-HEALTH-1 · ขยาย TC-AUTH-2 · TC-G9-1 · TC-G10-1 · TC-G10-2 · TC-G12-1) ผ่านครบ 42 ข้อตั้งแต่รอบแรก ไม่มี Test Case ล้ม จึงไม่มีข้อบกพร่องใหม่ และไม่ได้แก้โค้ดเว็บ · จัดประเภทตามระยะ D4: **เว็บผิด** (บั๊กหรือช่องโหว่ของเว็บ) · **แผนผิด** (Test Plan/ผลที่คาดหวังผิด) · **สคริปต์ผิด** (สคริปต์ Playwright ผิด)

| # | พบที่ | อาการ | สาเหตุ | ประเภท | การแก้ไข | สถานะ |
|---|---|---|---|---|---|---|
| D-1 | helper ล็อกอิน (`login` ใน `helpers.js`) | helper ล็อกอินไม่รอให้หน้าเปลี่ยนหลังกดเข้าสู่ระบบ ผลการทดสอบที่ต้องล็อกอินจึงล้มในรอบแรกๆ | helper ไม่รอให้ URL เปลี่ยนออกจาก `/login` หลังกด `login-submit` | **สคริปต์ผิด** | เพิ่ม `page.waitForURL` รอให้ออกจาก `/login` (มีพารามิเตอร์ `wait` ปิดได้สำหรับกรณีรหัสผิด) | แก้แล้ว |
| D-2 | helper ส่งหลายไฟล์ผ่าน API (`apiBatch` ใน `helpers.js` ซึ่งใช้ใน TC-G4-1 · TC-G6-1 และการ seed ของรายงาน) | ฟังก์ชันส่งชุดหลายไฟล์ (multipart) ทำงานผิดในรอบแรกๆ | helper สร้างคำขอ multipart ของหลายไฟล์ไม่ถูกต้อง (ข้อผิดพลาดอยู่ที่สคริปต์ ไม่ใช่ที่เว็บ) | **สคริปต์ผิด** | สร้าง `FormData` + `Blob` แล้วส่งด้วย `fetch` พร้อมคุกกี้เซสชัน (โค้ดปัจจุบันของ `apiBatch`) | แก้แล้ว |
| D-3 | TC-FAIL-1 (หยุด `mock-ai-1`) | หน้า `/telemetry` ไม่แสดง upstream ที่หยุดเป็น `down` | Dispatcher อ่านเฉพาะที่อยู่สุดท้ายใน `X-Upstream` จึงไม่เคยบันทึกที่อยู่ที่เชื่อมต่อไม่ได้ (ที่อยู่ก่อนหน้าในรายการที่คั่นด้วย `, `) ทำให้ upstream ที่ล้มไม่มีเหตุการณ์ล้มเหลวให้คิด `down` | **เว็บผิด / ช่องโหว่** (การออกแบบขาดการบันทึกที่อยู่ที่ล้ม) | `dispatcher.js` แยกที่อยู่ทั้งหมดใน `X-Upstream` (`addrs`) แล้วบันทึกตัวก่อนหน้าเป็น `upstream_events(ok=false)` (`markFailed`) ตัวสุดท้ายเป็นผู้ตอบ | แก้แล้ว |

สรุปตามประเภท: เว็บผิด 1 · แผนผิด 0 · สคริปต์ผิด 2 · ข้อบกพร่องที่ยังเปิดอยู่ 0

บันทึกความจำกัด: ในโฟลเดอร์ส่งงานไม่มีล็อกดิบของรอบที่ล้ม รายละเอียดอาการสรุปจากการแก้ไขที่ทำ ไม่ใช่การคัดลอกจากล็อก

### ข้อบกพร่องจากการทดสอบเชิงสำรวจ (D1) ที่แก้แล้ว

| # | พบที่ | ประเภท | การแก้ | ยืนยันด้วย |
|---|---|---|---|---|
| EXP-01 | รายการค้าง `PROCESSING` หลังรีสตาร์ต `web` | **เว็บผิด** | `dispatcher.js` คืนรายการค้างก่อนเปิด worker | TC-FIX-1 |
| EXP-02 | secret ของคุกกี้อยู่ในซอร์ส | **เว็บผิด** | ส่ง `SESSION_SECRET` จาก compose · ถ้าไม่ตั้งจะสุ่มแล้วเก็บในฐานข้อมูล | TC-FIX-2 |
| EXP-03 | คุกกี้ใช้ได้หลังออกจากระบบ และไม่หมดอายุ | **เว็บผิด** | ตาราง `sessions` อายุ 8 ชั่วโมง | TC-FIX-3 |
| EXP-04 | แถว upstream ปลอม `ai` | **เว็บผิด** | บันทึกเฉพาะ `host:port` | TC-FIX-4 |
| EXP-05 | id ผิดได้ 500 หรือ 409 | **เว็บผิด** | `lib/ids.js` ใช้ใน override และ image | TC-FIX-5 |
| EXP-06 | วันที่ไม่มีจริงได้ 500 | **เว็บผิด** | ตรวจวันจริงก่อน query | TC-FIX-6 |
| D-R2-1 | TC-FIX-2 แยกไม่ออกว่า secret เป็นค่าเก่าหรือไม่ | **สคริปต์ผิด** | ใส่แถวเซสชันจริงก่อนทดสอบ | ตั้ง secret กลับเป็นค่าเก่าแล้ว TC-FIX-2 ล้ม (ได้ 200) |

TC-FIX ทั้ง 6 ข้อล้มเมื่อรันกับเว็บรุ่นก่อนแก้ · TC-FIX-2 ล้มเพราะรุ่นเก่าไม่มีตาราง `sessions` จึงใช้การตั้ง secret กลับเป็นค่าเก่าเป็นหลักฐานแทน · unit test `node --test test/unit/*.test.mjs` ผ่าน 16/16

## 4. สิ่งที่รายงานนี้ไม่ได้ครอบคลุม

- NFR-01 ถึง NFR-04 (p95 · error rate · F1) วัดบน GPU แยกจากรายงานนี้ ผลอยู่ใน `results/serving/SERVING.md` และ `results/train/COMPARE.md`
- ค่าขอบที่ยังไม่มี TC: G2 (5 MB − 1) · G3 (ด่วน 1) · G6 (P + n = 199) · ดู [TEST-PLAN §5](TEST-PLAN.md) (G10 89.9/90.0/90.1 มีครบแล้วหลังตรวจไขว้ D3)
- สิทธิ์ `/telemetry` ของ `reviewer1` ไม่มี TC ยืนยันหรือห้าม เพราะข้อกำหนดไม่ชัด (TEST-PLAN §5 · EXP-09)
- การสำรวจ (D1) ดู [EXPLORATION.md](EXPLORATION.md) · การตรวจไขว้แผน (D3) ดู [PLAN-REVIEW.md](PLAN-REVIEW.md)
