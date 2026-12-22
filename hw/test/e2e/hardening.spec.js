const { execSync } = require('child_process');
const path = require('path');
const crypto = require('crypto');
const { test, expect, jpg, reset, login, settled, apiBatch, videoSaver } = require('./helpers');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3430';
// เปิดหน้าเว็บด้วยคุกกี้ที่กำหนด แล้วต้องถูกพากลับหน้า login
async function rejectedInBrowser(page, value) {
  await page.context().clearCookies();
  await page.context().addCookies([{ name: 'hw_session', value, url: BASE }]);
  await page.goto('/results');
  await expect(page).toHaveURL(/\/login/);
}
const APP = path.join(__dirname, '..', '..', 'app');
const OUT = path.join(__dirname, '..', 'evidence');
const KEY = { 'X-Test-Key': 'hw-test-key' };
test.beforeEach(async ({ request }) => reset(request));
test.afterAll(() => new Promise((r) => setTimeout(r, 11000))); // TC-FIX-4 หยุด mock: รอให้พ้น fail_timeout=10s ของ NGINX ก่อนไฟล์เทสต์ถัดไป
test.afterEach(videoSaver(OUT));

test('TC-FIX-1 รีสตาร์ต web ขณะมี PROCESSING แล้ว recovery ทำให้รายการจบครบ', async ({ page, request }) => {
  test.setTimeout(240000); // รอรีสตาร์ต ≤ 90 วินาที + รอผล ≤ 90 วินาที
  await login(page, 'staff1');
  await request.post('/api/test/dispatcher', { headers: KEY, data: { paused: true } });
  const result = await apiBatch(page, [jpg('p5_nh0_nm0_nv0_recover'), jpg('p5_nh0_nm0_nv0_exhausted')]);
  expect(result.status()).toBe(201);
  const pending = await page.request.get('/api/results');
  const item = (await pending.json()).rows.find((r) => r.name === 'p5_nh0_nm0_nv0_recover.jpg');
  expect(item).toBeTruthy();
  execSync(`docker compose exec -T db psql -U hw -d hw -c "UPDATE items SET status='PROCESSING', attempts=CASE WHEN id=${Number(item.id)} THEN 1 ELSE 3 END"`, { cwd: APP, stdio: 'ignore' });
  execSync('docker compose restart web', { cwd: APP, stdio: 'ignore' });

  await expect.poll(async () => {
    try { return (await request.get('/api/health')).status(); } catch { return 0; }
  }, { timeout: 90000, intervals: [500] }).toBe(200);
  await request.post('/api/test/dispatcher', { headers: KEY, data: { paused: false } });
  await page.goto('/results');
  const data = await settled(page, 2);
  expect(data.every((r) => ['OK', 'WARN', 'ALERT', 'INVALID', 'ERROR'].includes(r.status))).toBe(true);
  const recovered = data.find((r) => r.item === 'p5_nh0_nm0_nv0_recover.jpg');
  expect(recovered).toMatchObject({ status: 'OK', attempts: '2' });
  // ครบ 3 ครั้งแล้ว: เป็น ERROR ไม่มีครั้งที่ 4 (G5)
  expect(data.find((r) => r.item === 'p5_nh0_nm0_nv0_exhausted.jpg')).toMatchObject({ status: 'ERROR', attempts: '3' });
});

test('TC-FIX-2 คุกกี้ที่ลงนามด้วย secret ค่าเริ่มต้นเก่าใช้ไม่ได้', async ({ page, request }) => {
  const sid = 'a'.repeat(43);
  // ใส่แถวเซสชันจริงไว้ก่อน เพื่อให้ 401 มาจากลายเซ็นเท่านั้น ไม่ใช่เพราะไม่มีเซสชัน
  const hash = crypto.createHash('sha256').update(sid).digest('hex');
  await request.get('/api/results', { headers: { cookie: `hw_session=${sid}.${'0'.repeat(64)}` } });
  execSync(`docker compose exec -T db psql -v ON_ERROR_STOP=1 -U hw -d hw -c "INSERT INTO sessions (sid_hash, username, expires_at) VALUES ('${hash}', 'staff1', now() + interval '1 hour') ON CONFLICT DO NOTHING"`, { cwd: APP, stdio: 'ignore' });
  const sig = crypto.createHmac('sha256', 'hw-session-secret-change-me').update(sid).digest('hex');
  const r = await request.get('/api/results', { headers: { cookie: `hw_session=${sid}.${sig}` } });
  expect(r.status()).toBe(401);
  expect(await r.json()).toEqual({ error: 'ต้องเข้าสู่ระบบก่อน' });
  await rejectedInBrowser(page, `${sid}.${sig}`);
});

test('TC-FIX-3 ออกจากระบบแล้วคุกกี้เดิมตอบ 401', async ({ page, request }) => {
  await login(page, 'staff1');
  const cookie = (await page.context().cookies()).find((c) => c.name === 'hw_session');
  expect(cookie).toBeTruthy();
  expect(Math.abs(cookie.expires - Date.now() / 1000 - 28800)).toBeLessThan(120); // อายุ 8 ชั่วโมง
  const logout = await page.request.post('/api/logout');
  expect(logout.status()).toBe(200);
  const oldCookie = await request.get('/api/results', { headers: { cookie: `hw_session=${cookie.value}` } });
  expect(oldCookie.status()).toBe(401);
  expect(await oldCookie.json()).toEqual({ error: 'ต้องเข้าสู่ระบบก่อน' });
  // เซสชันที่หมดอายุฝั่งเซิร์ฟเวอร์ใช้ไม่ได้ แม้ยังไม่ได้ออกจากระบบ
  await login(page, 'staff1');
  expect((await page.request.get('/api/results')).status()).toBe(200);
  execSync('docker compose exec -T db psql -U hw -d hw -c "UPDATE sessions SET expires_at=now() - interval \'1 second\'"', { cwd: APP, stdio: 'ignore' });
  expect((await page.request.get('/api/results')).status()).toBe(401);
  await rejectedInBrowser(page, cookie.value);
});

test('TC-FIX-4 เมื่อหยุด mock ทั้งสองแล้ว telemetry ไม่มี upstream ai และ mocks กลับมาพร้อม', async ({ page, request }) => {
  let stopped = false;
  try {
    execSync('docker compose stop mock-ai-0 mock-ai-1', { cwd: APP, stdio: 'ignore' });
    stopped = true;
    await login(page, 'staff1');
    const submission = await apiBatch(page, [jpg('p5_nh0_nm0_nv0_no_upstream')]);
    expect(submission.status()).toBe(201);
    await page.goto('/results');
    await settled(page, 1);
    await page.getByTestId('logout').click();
    await login(page, 'admin1');
    const telemetry = await page.request.get('/api/telemetry');
    expect(telemetry.status()).toBe(200);
    expect((await telemetry.json()).upstreams.some((u) => u.upstream === 'ai')).toBe(false);
    await page.goto('/telemetry');
    await expect(page.locator('[data-testid=upstream-row][data-upstream=ai]')).toHaveCount(0);
  } finally {
    if (stopped) {
      execSync('docker compose start mock-ai-0 mock-ai-1', { cwd: APP, stdio: 'ignore' });
      for (const service of ['mock-ai-0', 'mock-ai-1']) {
        let ready = false;
        for (let i = 0; i < 30 && !ready; i++) {
          try {
            execSync(`docker compose exec -T ${service} node -e "fetch('http://127.0.0.1:8000/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"`, { cwd: APP, stdio: 'ignore' });
            ready = true;
          } catch { await new Promise((resolve) => setTimeout(resolve, 500)); }
        }
        expect(ready, `${service} should be ready after restart`).toBe(true);
      }
    }
  }
});

test('TC-FIX-5 id ของรายการที่ผิดได้ 400 · ไม่มีอยู่ได้ 404 (EXP-05)', async ({ page }) => {
  await login(page, 'reviewer1');
  const body = { data: { status: 'OK', reason: 'ตรวจสอบรายการแล้ว' } };
  for (const id of ['abc', '0', '-1', '1.5', '9223372036854775808']) {
    for (const r of [await page.request.get(`/api/items/${id}/override`), await page.request.post(`/api/items/${id}/override`, body), await page.request.get(`/api/items/${id}/image`)]) {
      expect(r.status(), `${r.url()}`).toBe(400);
      expect(await r.json()).toEqual({ error: 'ไม่พบรายการ' });
    }
  }
  const none = '9223372036854775807';
  for (const r of [await page.request.get(`/api/items/${none}/override`), await page.request.post(`/api/items/${none}/override`, body), await page.request.get(`/api/items/${none}/image`)]) expect(r.status()).toBe(404);
  await page.goto('/api/items/abc/image');
});

test('TC-FIX-6 วันที่ของรายงานที่ไม่มีจริงได้ 400 ทั้ง JSON และ CSV (EXP-06)', async ({ page }) => {
  await login(page, 'reviewer1');
  for (const ep of ['/api/report', '/api/report/csv']) {
    for (const date of ['2026-02-30', '2026-13-45', '0000-00-00', '2026/12/22']) {
      const r = await page.request.get(`${ep}?date=${encodeURIComponent(date)}`);
      expect(r.status(), `${ep} ${date}`).toBe(400);
      expect(await r.json()).toEqual({ error: 'รูปแบบวันที่ไม่ถูกต้อง' });
    }
    expect((await page.request.get(`${ep}?date=2024-02-29`)).status()).toBe(200);
  }
  await page.goto('/api/report?date=2026-02-30');
});
