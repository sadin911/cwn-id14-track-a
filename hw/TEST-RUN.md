# Test Run · SiteGate R2 · B12

วันที่รัน: 2026-12-22 · Node.js v22.23.4 · Playwright 1.64.0

## Unit tests

คำสั่ง: `node --test test/unit/rules.test.mjs`

ผลจริง: **16 ผ่าน · 0 ล้ม · 16 ทั้งหมด** (duration 316.5 ms)

## Docker / E2E

เตรียมค่าตามคำสั่ง: `cd app && cp .env.example .env && docker compose up -d --build` (ทำจากโฟลเดอร์โปรเจกต์ `app/app` ซึ่งมี compose file)

ผล build: mock-ai-0 และ mock-ai-1 สร้าง image สำเร็จ แต่ build service `web` ล้มในขั้น `RUN npm install --no-audit --no-fund`: `runc run failed ... prestart hook ... rosetta error: failed to open elf at -exec-root=/var/run/docker` (exit code 1). จึงไม่มีเว็บฟังที่ `127.0.0.1:3430` และไม่สามารถยืนยันโหมดแอปจริงได้. หลังการลองทดสอบ รัน `docker compose down` จากโฟลเดอร์โปรเจกต์นี้แล้ว.

ติดตั้ง E2E dependencies ด้วย `cd test/e2e && npm ci` สำเร็จ (3 packages). ทดสอบด้วยคำสั่งต่อไปนี้:

| โหมดที่พยายาม | คำสั่ง | ผล Playwright |
|---|---|---|
| BUG_MODE=0 | `npx playwright test` | **0 ผ่าน · 53 ล้ม · 53 ทั้งหมด** |
| BUG_MODE=1 | `BUG_MODE=1 npx playwright test` | **0 ผ่าน · 53 ล้ม · 53 ทั้งหมด** |

สาเหตุของทุกข้อที่ล้มทั้งสองรอบเหมือนกัน: `connect ECONNREFUSED 127.0.0.1:3430` ที่ `helpers.js:11` ตอน `POST /api/test/reset`; เว็บไม่ขึ้นเพราะ Docker build error ด้านบน. ดังนั้นผล 53 ล้มต่อรอบเป็นความล้มเหลวจากการเชื่อมต่อ ไม่ใช่ผลประเมิน logic ของ test case. สำหรับรอบที่ตั้ง `BUG_MODE=1` ตัวแปรถูกตั้งให้ process ของ Playwright เท่านั้น; เนื่องจากไม่มี web container จึงไม่ได้เปิด BUG_MODE=1 ในแอปและห้ามตีความเป็นผลทดสอบโหมดบั๊กจริง.

ข้อที่ล้มในแต่ละรอบ (ทุกข้อมีสาเหตุเดียวกันตามที่ระบุข้างต้น):

- `gaps.spec.js` (5): TC-GAP-1, TC-GAP-2, TC-GAP-3, TC-GAP-4, TC-GAP-5.
- `hardening.spec.js` (6): TC-FIX-1, TC-FIX-2, TC-FIX-3, TC-FIX-4, TC-FIX-5, TC-FIX-6.
- `rules.spec.js` (19): TC-R1-1, TC-R1-2, TC-R1-3, TC-R2-1, TC-R2-2, TC-R2-3, TC-R2-4, TC-R3-1, TC-R3-2, TC-R3-3, TC-R4-1, TC-R4-2, TC-R4-3, TC-R4-4, TC-R4-5, TC-R4-6, TC-PRI-1, TC-PRI-2, TC-MOCK-1.
- `system.spec.js` (23): TC-AUTH-1, TC-AUTH-2, TC-HEALTH-1, TC-G1-1, TC-G1-2, TC-G1-3, TC-G2-1, TC-G2-2, TC-G2-3, TC-G3-1, TC-G3-2, TC-G4-1, TC-G5-1, TC-G6-1, TC-G8-1, TC-G9-1, TC-G10-1, TC-G10-2, TC-G9-2, TC-G11-1, TC-G12-1, TC-LB-1, TC-FAIL-1.

## เกณฑ์เสร็จ

**ยังไม่ผ่าน**: unit tests ผ่าน 16/16 แต่ไม่สามารถยืนยัน Playwright BUG_MODE=0 หรือ BUG_MODE=1 ได้ เนื่องจาก Docker web build หยุดด้วย Rosetta error; ทั้งสองครั้งของ Playwright จึงล้ม 53/53 จากการเชื่อมต่อไม่ได้.
