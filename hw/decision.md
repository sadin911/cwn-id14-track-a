# decision.md · B02 · วิธียกเลิกและหมดอายุของเซสชัน (EXP-03)

## การตัดสินใจ

ใช้ **ตาราง `sessions` ใน PostgreSQL** เก็บเซสชันทีละแถว ไม่ใช้ตัวเลขรุ่นเซสชันต่อผู้ใช้ในตาราง `users`

- **อายุเซสชัน: 8 ชั่วโมง (28,800 วินาที) นับจากเวลา login แบบคงที่ ไม่ต่ออายุเมื่อใช้งาน**
- ฝั่งเซิร์ฟเวอร์: แต่ละแถวมี `expires_at = created_at + 8 ชั่วโมง` และ `getSession` ตรวจทุกคำขอ
- ฝั่งเบราว์เซอร์: คุกกี้ตั้ง `Max-Age=28800` ให้ตรงกัน แต่ความถูกต้องอิงค่าที่เซิร์ฟเวอร์ ไม่อิงคุกกี้

## ที่เก็บข้อมูล

ตาราง `sessions` ใน PostgreSQL ตัวเดิม สร้างด้วย `CREATE TABLE IF NOT EXISTS` ใน `SCHEMA` ของ `web/lib/db.js` ไม่ต้องมี migration และไม่ต้องเพิ่ม service ใน compose

```sql
CREATE TABLE IF NOT EXISTS sessions (
  sid_hash   text PRIMARY KEY,                 -- sha256 ของ session id สุ่ม 32 ไบต์
  username   text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL              -- created_at + interval '8 hours'
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (username);
CREATE INDEX IF NOT EXISTS sessions_exp ON sessions (expires_at);
```

การทำงานในแต่ละจุด:

- **login** (`api/login/route.js`): สร้าง session id สุ่ม 32 ไบต์ แล้ว INSERT แถวใหม่ ใส่คุกกี้ `<sid>.<HMAC>` พร้อม `Max-Age=28800` คุกกี้ยังเป็น `hw_session` และ `HttpOnly; SameSite=Lax` เหมือนเดิม
- **`getSession`** (`lib/auth.js`): ตรวจลายเซ็น แล้วทำ query เดียว `SELECT u.username,u.role,u.unit FROM sessions s JOIN users u USING(username) WHERE s.sid_hash=$1 AND s.expires_at>now()` ถ้าไม่พบแถวคืน `null` ทำให้ `apiGuard` ตอบ 401 ด้วยข้อความเดิม
- **logout** (`api/logout/route.js`): `DELETE FROM sessions WHERE sid_hash=$1` เฉพาะเซสชันของคุกกี้ที่ส่งมา แล้วล้างคุกกี้ ตอบ `{ ok: true }` เหมือนเดิม
- **ล้างแถวหมดอายุ**: ลบแบบ opportunistic ตอน login (`DELETE ... WHERE expires_at < now()`) ไม่ต้องมี job แยก

## เหตุผล

1. **รองรับหลายเบราว์เซอร์พร้อมกันและ logout แยกเครื่องได้ ซึ่งเป็นข้อกำหนดของงาน** แต่ละ login ได้แถวของตัวเอง logout ลบแถวเดียว เครื่องอื่นของผู้ใช้เดียวกันจึงไม่หลุด ส่วนตัวเลขรุ่นต่อผู้ใช้ทำแบบนี้ไม่ได้: การเพิ่มรุ่นตอน logout ทำให้ทุกเครื่องของผู้ใช้นั้นใช้ไม่ได้พร้อมกัน ถ้าไม่เพิ่มรุ่นตอน logout ก็ยกเลิกคุกกี้เดิมไม่ได้ (ซึ่งเป็นตัวบั๊ก EXP-03 เอง) และตัวเลขเดียวก็บอกอายุของแต่ละเครื่องไม่ได้
2. **ยกเลิกทันทีและหมดอายุอิงนาฬิกาเซิร์ฟเวอร์ โดยไม่เปลี่ยนสัญญาเดิม** ลบแถวแล้วคุกกี้เดิมได้ 401 ทันที และอายุตรวจจาก `expires_at` ซึ่งปลอมไม่ได้ ต่างจาก `t` ใน payload ที่ผู้ใช้เห็นและต้องไว้ใจการแปลง ค่าผิดรูปแบบก็ไม่ทำให้เกิด session เพราะ payload ไม่มี `t` ให้อ่านแล้ว และ query ไม่พบแถวก็คือ 401 ใช้ PostgreSQL ที่มีอยู่แล้ว ค่าใช้จ่ายคือ 1 query ต่อคำขอซึ่งแทนที่ query `users` เดิมด้วย JOIN บน primary key จึงไม่เพิ่มรอบเดินทางไปฐานข้อมูล

## สิ่งที่ไม่เปลี่ยน

- R1–R4, G1–G12, `data-testid`, ข้อความ API ทั้ง 401 (`ต้องเข้าสู่ระบบก่อน`) และ 403 พฤติกรรม `BUG_MODE` ไม่เปลี่ยน
- ไม่แก้ `test/e2e/rules.spec.js` และ `test/e2e/system.spec.js`
- compose และ `.env.example` ไม่ต้องแก้ ตาราง `sessions` สร้างเองตอนเว็บเริ่มทำงาน จึงยังใช้ `cp .env.example .env && docker compose up -d --build` ได้ตามเดิม
- ลายเซ็นคุกกี้ยังใช้ `cfg.secret` ต่อไป การเปลี่ยนที่มาของ secret เป็นงาน EXP-02 (บล็อกอื่น) และไม่ขัดกับการตัดสินใจนี้

## ผลกระทบและข้อควรระวังตอนลงมือ

- **คุกกี้รูปแบบเก่า** (`{u,t}` ไม่มี session id) จะใช้ไม่ได้หลัง deploy ผู้ใช้ต้อง login ใหม่หนึ่งครั้ง ซึ่งยอมรับได้ในโหมดจำลอง
- **ใช้ `expires_at` เทียบกับ `now()` ของฐานข้อมูล** ไม่ใช้ `Date.now()` ของเว็บ เพื่อไม่ให้นาฬิกาสองเครื่องคลาดกัน
- **การเพิ่มเทสต์ (ไฟล์ใหม่ ไม่แตะสองไฟล์ที่ห้ามแก้)**
  - login → logout → ใช้คุกกี้เดิมเรียก API ที่ต้องล็อกอิน ต้องได้ 401
  - login สองเบราว์เซอร์ → logout เครื่อง A → เครื่อง B ยังใช้ได้
  - ตั้ง `expires_at` ย้อนหลังในฐานข้อมูล → คุกกี้เดิมได้ 401
  - คุกกี้ที่ลายเซ็นผิดหรือ payload ผิดรูปแบบ → 401
