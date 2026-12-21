# Test Report · SiteGate (แทร็ก A ข้อ 7)

อ้างอิง: [TEST-PLAN.md](TEST-PLAN.md) · สคริปต์ `hw/test/e2e/rules.spec.js` · `hw/test/e2e/system.spec.js` · GIF ที่ `hw/evidence/gif/`

## 1. สรุปผล

| รายการ | ค่า |
|---|---|
| โหมดที่ทดสอบ | โหมดจำลอง (`AI_MODE=mock`) · `BUG_MODE=0` · `MOCK_DELAY_MS=200` |
| เครื่องมือ | Playwright (`@playwright/test`) · `workers=1` · `retries=0` |
| Test Case ทั้งหมด | 41 (`rules.spec.js` 19 · `system.spec.js` 22) |
| **ผ่าน / ไม่ผ่าน** | **41 / 0** (ผ่าน 100%) |
| เวลารันรอบที่ผ่านครบ | 1.3 นาที (รวมวิดีโอทุกข้อ) |
| หลักฐาน | GIF 41 ไฟล์ `hw/evidence/gif/TC-*.gif` (แปลงจากวิดีโอ Playwright ด้วย `hw/test/make-gifs.sh`) |
| ผลการรันกับ `BUG_MODE=1` | ดู [BUG-HUNT.md](BUG-HUNT.md) (ล้ม 3 ข้อ ผ่าน 38) |

หมายเหตุ: ไฟล์นี้ไม่มีเวลาต่อ Test Case เพราะรายงานของ Playwright ที่เก็บไว้ในที่นี้เป็นสรุปรวมเท่านั้น · Test Case ทั้งหมดทดสอบโหมดจำลอง ไม่มีผลของโหมด GPU

## 2. ผลรายข้อ

| # | TC | ทดสอบ / ผลที่คาดหวัง | ผล | GIF |
|---|---|---|---|---|
| 1 | TC-R1-1 | NH=0 · `p5_nh0_nm0_nv0` → OK | PASS | [evidence/gif/TC-R1-1.gif](../evidence/gif/TC-R1-1.gif) |
| 2 | TC-R1-2 | NH=1 · `p5_nh1_nm0_nv0` → ALERT | PASS | [evidence/gif/TC-R1-2.gif](../evidence/gif/TC-R1-2.gif) |
| 3 | TC-R1-3 | NH=2 · `p5_nh2_nm0_nv0` → ALERT | PASS | [evidence/gif/TC-R1-3.gif](../evidence/gif/TC-R1-3.gif) |
| 4 | TC-R2-1 | NM=0 · `p5_nh0_nm0_nv0` → OK | PASS | [evidence/gif/TC-R2-1.gif](../evidence/gif/TC-R2-1.gif) |
| 5 | TC-R2-2 | NM=1 · `p5_nh0_nm1_nv0` → WARN | PASS | [evidence/gif/TC-R2-2.gif](../evidence/gif/TC-R2-2.gif) |
| 6 | TC-R2-3 | NM=2 · `p5_nh0_nm2_nv0` → ALERT | PASS | [evidence/gif/TC-R2-3.gif](../evidence/gif/TC-R2-3.gif) |
| 7 | TC-R2-4 | NM=3 · `p5_nh0_nm3_nv0` → ALERT | PASS | [evidence/gif/TC-R2-4.gif](../evidence/gif/TC-R2-4.gif) |
| 8 | TC-R3-1 | P=4 NV=1 (25%) · `p4_nh0_nm0_nv1` → WARN | PASS | [evidence/gif/TC-R3-1.gif](../evidence/gif/TC-R3-1.gif) |
| 9 | TC-R3-2 | P=4 NV=2 (50% พอดี) · `p4_nh0_nm0_nv2` → WARN | PASS | [evidence/gif/TC-R3-2.gif](../evidence/gif/TC-R3-2.gif) |
| 10 | TC-R3-3 | P=4 NV=3 (75%) · `p4_nh0_nm0_nv3` → ALERT | PASS | [evidence/gif/TC-R3-3.gif](../evidence/gif/TC-R3-3.gif) |
| 11 | TC-R4-1 | P=0 · `p0_nh0_nm0_nv0` → INVALID | PASS | [evidence/gif/TC-R4-1.gif](../evidence/gif/TC-R4-1.gif) |
| 12 | TC-R4-2 | P=1 · `p1_nh0_nm0_nv0` → OK | PASS | [evidence/gif/TC-R4-2.gif](../evidence/gif/TC-R4-2.gif) |
| 13 | TC-R4-3 | P=2 · `p2_nh0_nm0_nv0` → OK | PASS | [evidence/gif/TC-R4-3.gif](../evidence/gif/TC-R4-3.gif) |
| 14 | TC-R4-4 | P=15 · `p15_nh0_nm0_nv0` → OK | PASS | [evidence/gif/TC-R4-4.gif](../evidence/gif/TC-R4-4.gif) |
| 15 | TC-R4-5 | P=16 · `p16_nh0_nm0_nv0` → INVALID | PASS | [evidence/gif/TC-R4-5.gif](../evidence/gif/TC-R4-5.gif) |
| 16 | TC-R4-6 | P=17 · `p17_nh0_nm0_nv0` → INVALID | PASS | [evidence/gif/TC-R4-6.gif](../evidence/gif/TC-R4-6.gif) |
| 17 | TC-PRI-1 | หลายกติกาชนกัน (G7) P=16 + NH=1 · `p16_nh1_nm0_nv0` → INVALID | PASS | [evidence/gif/TC-PRI-1.gif](../evidence/gif/TC-PRI-1.gif) |
| 18 | TC-PRI-2 | ALERT ชนะ WARN (G7) NM=1 + NV=3 ของ P=5 · `p5_nh0_nm1_nv3` → ALERT | PASS | [evidence/gif/TC-PRI-2.gif](../evidence/gif/TC-PRI-2.gif) |
| 19 | TC-MOCK-1 | ชื่อไฟล์ไม่ตรงรูปแบบ → p3_nh0_nm0_nv0 · `gate` → OK | PASS | [evidence/gif/TC-MOCK-1.gif](../evidence/gif/TC-MOCK-1.gif) |
| 20 | TC-AUTH-1 | ล็อกอินได้ครบ 4 บัญชี ไปหน้าแรกของบทบาท · รหัสผิดเข้าไม่ได้ | PASS | [evidence/gif/TC-AUTH-1.gif](../evidence/gif/TC-AUTH-1.gif) |
| 21 | TC-AUTH-2 | build-stamp แสดงทุกหน้า (tag · mode · commit · เวลา UTC) | PASS | [evidence/gif/TC-AUTH-2.gif](../evidence/gif/TC-AUTH-2.gif) |
| 22 | TC-G1-1 | ชุด 30 รูปรับได้ ได้ผลครบ | PASS | [evidence/gif/TC-G1-1.gif](../evidence/gif/TC-G1-1.gif) |
| 23 | TC-G1-2 | ชุด 31 รูปถูกปฏิเสธทั้งชุด ไม่มีรายการถูกบันทึก | PASS | [evidence/gif/TC-G1-2.gif](../evidence/gif/TC-G1-2.gif) |
| 24 | TC-G1-3 | ไม่เลือกรูปเลยส่งไม่ได้ | PASS | [evidence/gif/TC-G1-3.gif](../evidence/gif/TC-G1-3.gif) |
| 25 | TC-G2-1 | ไฟล์ขนาด 5×1024×1024 ไบต์พอดี รับได้ | PASS | [evidence/gif/TC-G2-1.gif](../evidence/gif/TC-G2-1.gif) |
| 26 | TC-G2-2 | ไฟล์เกิน 5 MB เพียง 1 ไบต์ ปฏิเสธ | PASS | [evidence/gif/TC-G2-2.gif](../evidence/gif/TC-G2-2.gif) |
| 27 | TC-G2-3 | ไฟล์ผิดชนิดแม้ 1 ไฟล์ ปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G2-3.gif](../evidence/gif/TC-G2-3.gif) |
| 28 | TC-G3-1 | ชุดด่วน 5 รูปรับได้ data-urgent=true | PASS | [evidence/gif/TC-G3-1.gif](../evidence/gif/TC-G3-1.gif) |
| 29 | TC-G3-2 | ชุดด่วน 6 รูปปฏิเสธทั้งชุด | PASS | [evidence/gif/TC-G3-2.gif](../evidence/gif/TC-G3-2.gif) |
| 30 | TC-G4-1 | ด่วนก่อนปกติแต่ไม่ติดกันเกิน 4 ขณะมีปกติรอ | PASS | [evidence/gif/TC-G4-1.gif](../evidence/gif/TC-G4-1.gif) |
| 31 | TC-G5-1 | fail2 ได้ผลปกติที่ครั้งที่ 3 · poison ได้ ERROR ครั้งที่ 3 · รายการอื่นไม่กระทบ | PASS | [evidence/gif/TC-G5-1.gif](../evidence/gif/TC-G5-1.gif) |
| 32 | TC-G6-1 | คิวปกติ 200 รับ · รายการที่ 201 ได้ 429 + Retry-After 60 · ชุดด่วนยังรับ | PASS | [evidence/gif/TC-G6-1.gif](../evidence/gif/TC-G6-1.gif) |
| 33 | TC-G8-1 | แก้ผล: เหตุผล 9 ตัวอักษรไม่ได้ · 10 และ 11 ได้ · สถานะเดิมยังอยู่ · ผู้ส่งแก้ไม่ได้ | PASS | [evidence/gif/TC-G8-1.gif](../evidence/gif/TC-G8-1.gif) |
| 34 | TC-G9-1 | อัตราปกติ 90.0 พอดี ไม่แดง · INVALID ไม่นับ · U2 ไม่มีงานแสดง NA | PASS | [evidence/gif/TC-G9-1.gif](../evidence/gif/TC-G9-1.gif) |
| 35 | TC-G10-1 | อัตราปกติ 89.5 (ต่ำกว่า 90.0) แดง | PASS | [evidence/gif/TC-G10-1.gif](../evidence/gif/TC-G10-1.gif) |
| 36 | TC-G10-2 | อัตราปกติ 90.9 (สูงกว่า 90.0) ไม่แดง · ปัดครึ่งขึ้น 1/16 → 6.3 | PASS | [evidence/gif/TC-G10-2.gif](../evidence/gif/TC-G10-2.gif) |
| 37 | TC-G9-2 | อัตราปกติเปลี่ยนตามการแก้ผล (ใช้สถานะหลังแก้) | PASS | [evidence/gif/TC-G9-2.gif](../evidence/gif/TC-G9-2.gif) |
| 38 | TC-G11-1 | ปุ่ม CSV: คอลัมน์ถูกต้องและตัวเลขตรงกับตารางรายงาน | PASS | [evidence/gif/TC-G11-1.gif](../evidence/gif/TC-G11-1.gif) |
| 39 | TC-G12-1 | สิทธิ์: staff2 ไม่เห็นของ U1 · admin1 ส่ง/แก้/ดูผลไม่ได้ · staff1 เปิด /telemetry ไม่ได้ · reviewer1 เห็นทั้งสองหน่วย | PASS | [evidence/gif/TC-G12-1.gif](../evidence/gif/TC-G12-1.gif) |
| 40 | TC-LB-1 | ส่ง 30 รายการ → upstream 2 แถว data-count>0 ทั้งคู่ และ nginx_access.log มี upstream 2 ที่อยู่ | PASS | [evidence/gif/TC-LB-1.gif](../evidence/gif/TC-LB-1.gif) |
| 41 | TC-FAIL-1 | หยุด mock-ai-1 → รอ 10 วินาที → ส่ง 20 รายการ ได้ผลสุดท้ายไม่ใช่ ERROR ครบ | PASS | [evidence/gif/TC-FAIL-1.gif](../evidence/gif/TC-FAIL-1.gif) |

## 3. ข้อบกพร่องที่พบระหว่างการรัน (Defect table)

รอบแรกๆ ของการรันมี Test Case ล้ม 3 เรื่อง ทุกเรื่องแก้แล้ว และรอบสุดท้ายผ่านครบ 41 ข้อ · จัดประเภทตามระยะ D4: **เว็บผิด** (บั๊กหรือช่องโหว่ของเว็บ) · **แผนผิด** (Test Plan/ผลที่คาดหวังผิด) · **สคริปต์ผิด** (สคริปต์ Playwright ผิด)

| # | พบที่ | อาการ | สาเหตุ | ประเภท | การแก้ไข | สถานะ |
|---|---|---|---|---|---|---|
| D-1 | helper ล็อกอิน (`login` ใน `helpers.js`) | helper ล็อกอินไม่รอให้หน้าเปลี่ยนหลังกดเข้าสู่ระบบ ผลการทดสอบที่ต้องล็อกอินจึงล้มในรอบแรกๆ | helper ไม่รอให้ URL เปลี่ยนออกจาก `/login` หลังกด `login-submit` | **สคริปต์ผิด** | เพิ่ม `page.waitForURL` รอให้ออกจาก `/login` (มีพารามิเตอร์ `wait` ปิดได้สำหรับกรณีรหัสผิด) | แก้แล้ว |
| D-2 | helper ส่งหลายไฟล์ผ่าน API (`apiBatch` ใน `helpers.js` ซึ่งใช้ใน TC-G4-1 · TC-G6-1 และการ seed ของรายงาน) | ฟังก์ชันส่งชุดหลายไฟล์ (multipart) ทำงานผิดในรอบแรกๆ | helper สร้างคำขอ multipart ของหลายไฟล์ไม่ถูกต้อง (ข้อผิดพลาดอยู่ที่สคริปต์ ไม่ใช่ที่เว็บ) | **สคริปต์ผิด** | สร้าง `FormData` + `Blob` แล้วส่งด้วย `fetch` พร้อมคุกกี้เซสชัน (โค้ดปัจจุบันของ `apiBatch`) | แก้แล้ว |
| D-3 | TC-FAIL-1 (หยุด `mock-ai-1`) | หน้า `/telemetry` ไม่แสดง upstream ที่หยุดเป็น `down` | Dispatcher อ่านเฉพาะที่อยู่สุดท้ายใน `X-Upstream` จึงไม่เคยบันทึกที่อยู่ที่เชื่อมต่อไม่ได้ (ที่อยู่ก่อนหน้าในรายการที่คั่นด้วย `, `) ทำให้ upstream ที่ล้มไม่มีเหตุการณ์ล้มเหลวให้คิด `down` | **เว็บผิด / ช่องโหว่** (การออกแบบขาดการบันทึกที่อยู่ที่ล้ม) | `dispatcher.js` แยกที่อยู่ทั้งหมดใน `X-Upstream` (`addrs`) แล้วบันทึกตัวก่อนหน้าเป็น `upstream_events(ok=false)` (`markFailed`) ตัวสุดท้ายเป็นผู้ตอบ | แก้แล้ว |

สรุปตามประเภท: เว็บผิด 1 · แผนผิด 0 · สคริปต์ผิด 2 · ข้อบกพร่องที่ยังเปิดอยู่ 0

บันทึกความจำกัด: ในโฟลเดอร์ส่งงานไม่มีล็อกดิบของรอบที่ล้ม รายละเอียดอาการสรุปจากการแก้ไขที่ทำ ไม่ใช่การคัดลอกจากล็อก

## 4. สิ่งที่รายงานนี้ไม่ได้ครอบคลุม

- NFR-01 ถึง NFR-04 (p95 · error rate · F1) ต้องวัดบน GPU ในระยะ M/C ยังไม่ได้ทำ
- ค่าขอบที่ยังไม่มี TC: G2 (5 MB − 1) · G3 (ด่วน 1) · G6 (P + n = 199) · G10 (89.9 และ 90.1) · ดู [TEST-PLAN §5](TEST-PLAN.md)
- การสำรวจเชิงสำรวจ (D1) และการตรวจไขว้แผน (D3) ยังไม่ได้ทำ
