import { destroySession, clearCookie } from '@/lib/auth.js';
export const dynamic = 'force-dynamic';
export async function POST() {
  await destroySession(); // ลบเฉพาะเซสชันของคุกกี้นี้ในฐานข้อมูล คุกกี้เดิมจึงใช้ต่อไม่ได้
  const res = Response.json({ ok: true });
  res.headers.append('Set-Cookie', clearCookie());
  return res;
}
