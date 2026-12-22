// TC-GAP-1..5 · E2E ของช่องว่างที่รู้ (BACKLOG.md / TEST-PLAN §5) · ไม่ซ้ำ TC ใน rules.spec.js และ system.spec.js
const path = require('path');
const { test, expect, KEY, jpg, reset, pause, login, submitUI, rows, settled, apiBatch, videoSaver } = require('./helpers');
const OUT = path.join(__dirname, '..', 'evidence');
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(videoSaver(OUT));
const ok = 'p5_nh0_nm0_nv0';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

test('TC-GAP-1 Test API: ไม่มี X-Test-Key หรือคีย์ผิด ถูกปฏิเสธ 403 และไม่ล้างข้อมูล', async ({ page, request }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg(ok)]);
  await page.goto('/results'); await settled(page, 1);
  for (const url of ['/api/test/reset', '/api/test/dispatcher']) {
    for (const [label, opt] of [['ไม่มีคีย์', { data: { paused: true } }], ['คีย์ผิด', { headers: { 'X-Test-Key': 'wrong-key' }, data: { paused: true } }],
      ['คีย์ว่าง', { headers: { 'X-Test-Key': '' }, data: { paused: true } }]]) {
      const r = await request.post(url, opt);
      expect(r.status(), `${url} ${label}`).toBe(403);
    }
  }
  await page.goto('/results'); await expect(rows(page)).toHaveCount(1);          // reset ที่ถูกปฏิเสธต้องไม่ล้างข้อมูล
  await page.goto('/api/health');
  expect((await request.post('/api/test/dispatcher', { headers: KEY, data: { paused: false } })).status()).toBe(200);   // คีย์ถูกยังใช้ได้
});

test('TC-GAP-2 ไฟล์นามสกุล .jpg ที่เนื้อหาเป็น PDF ถูกปฏิเสธทั้งชุด ทั้งหน้าเว็บและ API', async ({ page }) => {
  await login(page, 'staff1');
  await submitUI(page, [jpg(ok), { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: PDF }]);
  await expect(page.getByTestId('submit-error')).toContainText('fake.jpg');
  const r = await page.request.post('/api/batches', { multipart: { files: { name: 'fake2.jpg', mimeType: 'image/jpeg', buffer: PDF } } });
  expect(r.status()).toBe(400); expect((await r.json()).error).toContain('fake2.jpg');
  await page.goto('/results'); await expect(rows(page)).toHaveCount(0);
});

test('TC-GAP-3 แก้ผลรายการที่ยัง QUEUED ได้ 409 · สถานะไม่เปลี่ยน · เมื่อเสร็จแล้วแก้ได้', async ({ page, request }) => {
  await login(page, 'staff1'); await pause(request, true);
  expect((await apiBatch(page, [jpg('p5_nh1_nm0_nv0')])).status()).toBe(201);
  const item = (await (await page.request.get('/api/results')).json()).rows[0];
  expect(item.status).toBe('QUEUED');
  await page.goto('/results'); await page.getByTestId('logout').click(); await login(page, 'reviewer1');
  const body = { data: { status: 'OK', reason: 'abcdefghijkl' } };
  const r = await page.request.post(`/api/items/${item.id}/override`, body);
  expect(r.status()).toBe(409); expect((await r.json()).error).toContain('ประมวลผลเสร็จแล้วเท่านั้น');
  expect((await (await page.request.get(`/api/items/${item.id}/override`)).json()).rows).toHaveLength(0);
  await pause(request, false);
  await page.goto('/results'); const d = await settled(page, 1); expect(d[0].status).toBe('ALERT');   // ผลเดิมไม่ถูกแก้
  expect((await page.request.post(`/api/items/${item.id}/override`, body)).status()).toBe(200);
});

test('TC-GAP-4 เลือก report-date เป็นวันอื่น ได้ 0 รายการ · กลับวันนี้ตัวเลขกลับมา', async ({ page }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg(ok), jpg(ok + '_b')]);
  await page.goto('/results'); await settled(page, 2);
  await page.getByTestId('logout').click(); await login(page, 'reviewer1'); await page.goto('/report');
  const u1 = page.locator('[data-testid=report-row][data-unit=U1]');
  await expect(u1).toHaveAttribute('data-total', '2');
  const today = await page.getByTestId('report-date').inputValue();
  await page.getByTestId('report-date').fill('2020-01-01');
  await expect(u1).toHaveAttribute('data-total', '0');
  await expect(u1).toHaveAttribute('data-ok-rate', 'NA');
  await expect(page.locator('[data-testid=report-row][data-unit=U2]')).toHaveAttribute('data-total', '0');
  expect(await page.getByTestId('report-export-csv').getAttribute('href')).toContain('date=2020-01-01');
  const csv = await (await page.request.get('/api/report/csv?date=2020-01-01')).text();
  expect(csv.trim().split('\n').slice(1).every((l) => l.split(',')[2] === '0')).toBe(true);
  await page.getByTestId('report-date').fill(today);
  await expect(u1).toHaveAttribute('data-total', '2');
});

// G5: mock รองรับเฉพาะ fail2 (ล้ม 2 ครั้ง สำเร็จครั้งที่ 3) และ poison — ไม่มีโหมด "ล้างครั้งเดียว" และ fail2 มี TC-G5-1 แล้ว
// จึงทดสอบประวัติ GET override แทน (ใช้กับรายการที่ผ่าน retry ได้ด้วย)
test('TC-GAP-5 ประวัติ GET /api/items/:id/override: เรียงตามลำดับ · เก็บสถานะเก่า/ใหม่ · เฉพาะ reviewer', async ({ page, request }) => {
  await login(page, 'staff1'); await submitUI(page, [jpg('fail2_' + ok)]);
  await page.goto('/results'); const d = await settled(page, 1);
  expect(d[0]).toMatchObject({ status: 'OK', attempts: '3' });
  const id = (await (await page.request.get('/api/results')).json()).rows[0].id;
  expect((await page.request.get(`/api/items/${id}/override`)).status()).toBe(403);   // ผู้ส่งดูประวัติไม่ได้
  await page.getByTestId('logout').click();
  expect((await request.get(`/api/items/${id}/override`)).status()).toBe(401);
  await login(page, 'reviewer1');
  expect((await (await page.request.get(`/api/items/${id}/override`)).json()).rows).toEqual([]);
  for (const [status, reason] of [['WARN', 'เหตุผลแรกยาวพอสิบตัว'], ['ALERT', 'second reason ok']])
    expect((await page.request.post(`/api/items/${id}/override`, { data: { status, reason } })).status()).toBe(200);
  const h = (await (await page.request.get(`/api/items/${id}/override`)).json()).rows;
  expect(h.map((x) => [x.old_status, x.new_status, x.by_user])).toEqual([['OK', 'WARN', 'reviewer1'], ['WARN', 'ALERT', 'reviewer1']]);
  expect(h[1].reason).toBe('second reason ok');
  await page.goto('/results'); await expect(rows(page).first()).toHaveAttribute('data-status', 'ALERT');
  await expect(rows(page).first()).toHaveAttribute('data-original-status', 'OK');
});
