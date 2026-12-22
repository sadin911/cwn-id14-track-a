import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cfg } from './config.js';
import { q, pool, ready } from './db.js';

// EXP-03 (decision.md ของ B02): เซสชันเก็บเป็นแถวในตาราง sessions · อายุ 8 ชม. คงที่นับจาก login ไม่ต่ออายุ
// คุกกี้ = <sid>.<HMAC-SHA256(sid)> · DB เก็บเฉพาะ sha256(sid) · logout ลบเฉพาะแถวของคุกกี้นั้น
export const COOKIE = 'hw_session';
export const SESSION_TTL_S = 8 * 60 * 60; // 28800 วินาที

const g = globalThis;
const SID_RE = /^[A-Za-z0-9_-]{43}$/; // 32 ไบต์ base64url
const SIG_RE = /^[0-9a-f]{64}$/;

// EXP-02: ใช้ SESSION_SECRET ถ้าตั้งไว้ ไม่งั้นสุ่มครั้งแรกแล้วเก็บใน settings (อยู่ข้ามการรีสตาร์ต · /api/test/reset ไม่ลบ)
// และสร้างตาราง sessions ถ้ายังไม่มี — ทำครั้งเดียวต่อโปรเซสภายใต้ advisory lock
function init() {
  if (!g.__authInit) {
    g.__authInit = (async () => {
      await ready();
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query('SELECT pg_advisory_xact_lock(1405)');
        await c.query(`
          CREATE TABLE IF NOT EXISTS sessions (
            sid_hash text PRIMARY KEY, username text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL);
          CREATE INDEX IF NOT EXISTS sessions_user ON sessions (username);
          CREATE INDEX IF NOT EXISTS sessions_exp ON sessions (expires_at);`);
        let secret = cfg.secret;
        if (!secret) {
          await c.query("INSERT INTO settings (k, v) VALUES ('session_secret', $1) ON CONFLICT DO NOTHING", [crypto.randomBytes(32).toString('hex')]);
          secret = (await c.query("SELECT v FROM settings WHERE k='session_secret'")).rows[0].v;
        }
        await c.query('COMMIT');
        return secret;
      } catch (e) {
        await c.query('ROLLBACK').catch(() => {});
        g.__authInit = null; // ให้ลองใหม่ในคำขอถัดไป
        throw e;
      } finally { c.release(); }
    })();
  }
  return g.__authInit;
}
export const sessionSecret = init;

const sign = (secret, sid) => crypto.createHmac('sha256', secret).update(sid).digest('hex');
const sidHash = (sid) => crypto.createHash('sha256').update(sid).digest('hex');

// คืน sid ถ้าลายเซ็นถูก (เทียบแบบ timingSafeEqual) ไม่งั้น null
async function verify(value) {
  if (typeof value !== 'string') return null;
  const i = value.indexOf('.');
  if (i < 0) return null;
  const sid = value.slice(0, i), sig = value.slice(i + 1);
  if (!SID_RE.test(sid) || !SIG_RE.test(sig)) return null;
  const want = Buffer.from(sign(await init(), sid), 'hex');
  const got = Buffer.from(sig, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want) ? sid : null;
}

// login: สร้างแถวเซสชันใหม่ แล้วคืนค่าคุกกี้ <sid>.<HMAC>
export async function makeCookie(username) {
  const secret = await init();
  const sid = crypto.randomBytes(32).toString('base64url');
  await q('DELETE FROM sessions WHERE expires_at < now()'); // ล้างแถวหมดอายุแบบ opportunistic
  await q("INSERT INTO sessions (sid_hash, username, expires_at) VALUES ($1, $2, now() + make_interval(secs => $3))",
    [sidHash(sid), username, SESSION_TTL_S]);
  return `${sid}.${sign(secret, sid)}`;
}
// ค่า Set-Cookie สำหรับ login (Max-Age ตรงกับอายุฝั่งเซิร์ฟเวอร์)
export const sessionCookie = (value) => `${COOKIE}=${value}; Path=/; Max-Age=${SESSION_TTL_S}; HttpOnly; SameSite=Lax`;
export const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;

// logout: ลบเฉพาะเซสชันของคุกกี้ที่ส่งมา (เครื่องอื่นของผู้ใช้เดียวกันไม่หลุด)
export async function destroySession() {
  const sid = await verify((await cookies()).get(COOKIE)?.value);
  if (sid) await q('DELETE FROM sessions WHERE sid_hash=$1', [sidHash(sid)]);
}

export async function getSession() {
  const sid = await verify((await cookies()).get(COOKIE)?.value);
  if (!sid) return null;
  const r = await q(
    'SELECT u.username, u.role, u.unit FROM sessions s JOIN users u USING (username) WHERE s.sid_hash=$1 AND s.expires_at > now()',
    [sidHash(sid)]);
  return r.rows[0] || null;
}

// API: คืน session หรือ Response (401/403)
export async function apiGuard(roles) {
  const s = await getSession();
  if (!s) return { err: Response.json({ error: 'ต้องเข้าสู่ระบบก่อน' }, { status: 401 }) };
  if (roles && !roles.includes(s.role)) return { err: Response.json({ error: 'ไม่มีสิทธิ์ใช้งานส่วนนี้' }, { status: 403 }) };
  return { s };
}
// หน้าเว็บ: ไม่มีสิทธิ์ → /login
export async function pageGuard(roles) {
  const s = await getSession();
  if (!s || (roles && !roles.includes(s.role))) redirect('/login');
  return s;
}
