// CH-04 · การปัดเศษและวันที่ของรายงาน — seed ผ่าน API แล้วอ่าน /report (Playwright) · /api/report · /api/report/csv
import { chromium, BASE, reset, cookieOf, batch, api, results, waitFinal, jpg, sleep, log, dc, SHOTS } from './common.mjs';
import path from 'node:path';
const S = { U1: await cookieOf('staff1'), U2: await cookieOf('staff2') }; const R = await cookieOf('reviewer1');
const NAME = { OK: 'p5_nh0_nm0_nv0_o', ALERT: 'p5_nh1_nm0_nv0_a', WARN: 'p5_nh0_nm1_nv0_w', INVALID: 'p0_nh0_nm0_nv0_i' };
async function seed(unit, spec) { // spec = {OK: n, ALERT: n, ...}
  const files = []; for (const [st, n] of Object.entries(spec)) for (let i = 0; i < n; i++) files.push(jpg(`${NAME[st]}_${unit}_${String(i).padStart(3, '0')}.jpg`));
  for (let i = 0; i < files.length; i += 30) { const r = await batch(S[unit], files.slice(i, i + 30)); if (r.status !== 201) log('  seed fail', r.status, r.json); }
  return files.length;
}
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1100, height: 420 } });
await ctx.addCookies([{ name: 'hw_session', value: R.split('=')[1], url: BASE }]);
const page = await ctx.newPage();
async function uiRows(date) {
  await page.goto('/report');
  if (date !== undefined) await page.getByTestId('report-date').fill(date);
  await sleep(2600);
  return page.getByTestId('report-row').evaluateAll((els) => els.map((e) => `${e.dataset.unit}: rate=${e.dataset.okRate} alert=${e.dataset.alert} total=${e.dataset.total} ok/warn/alert/inv/err=${e.dataset.nOk}/${e.dataset.nWarn}/${e.dataset.nAlert}/${e.dataset.nInvalid}/${e.dataset.nError}`));
}
const csv = async (q = '') => (await api('GET', '/api/report/csv' + q, R)).text.trim().split('\n').join(' | ');

log('#1 x.x5: U1 = 1 OK + 15 ALERT (6.25) · U2 = 3 OK + 13 ALERT (18.75)');
await reset();
let n = (await seed('U1', { OK: 1, ALERT: 15 })) + (await seed('U2', { OK: 3, ALERT: 13 }));
await waitFinal(R, n);
log('  UI:', (await uiRows()).join(' || '));
log('  CSV:', await csv());
await page.screenshot({ path: path.join(SHOTS, 'ch04-01-report-rounding-6.3-18.8.png') });

log('\n#2a U1 = 107 OK + 12 ALERT (89.92) · U2 = 91 OK + 10 ALERT (90.10)');
await reset();
n = (await seed('U1', { OK: 107, ALERT: 12 })) + (await seed('U2', { OK: 91, ALERT: 10 }));
await waitFinal(R, n, 120000);
log('  UI:', (await uiRows()).join(' || '));
log('  CSV:', await csv());
log('#2b U1 = 9 OK + 1 ALERT (90.0) · หมายเหตุ: U2 ของ #2a โดน 429 บางชุดเพราะส่งเร็วกว่าคิวระบาย — ทำ 90.1 ซ้ำใน ch04b.mjs');
await reset();
n = await seed('U1', { OK: 9, ALERT: 1 });
await waitFinal(R, n);
log('  UI:', (await uiRows()).join(' || '));

log('\n#5 แก้ผลเป็น INVALID / แก้กลับ / แก้รายการ ERROR (ต่อจาก 9 OK + 1 ALERT ของ U1)');
let rows = await results(R);
const alertRow = rows.find((r) => r.status === 'ALERT');
const ov = (id, status) => api('POST', `/api/items/${id}/override`, R, { json: { status, reason: 'สำรวจผลต่อรายงาน CH-04' } }).then((r) => r.status);
log('  ALERT → INVALID:', await ov(alertRow.id, 'INVALID'), '|', (await uiRows())[0]);
const okRow = rows.find((r) => r.status === 'OK');
log('  OK → INVALID อีก 1:', await ov(okRow.id, 'INVALID'), '|', (await uiRows())[0]);
log('  INVALID → ALERT (กลับค่าเดิม):', await ov(alertRow.id, 'ALERT'), '|', (await uiRows())[0]);
log('  INVALID → OK (กลับค่าเดิม):', await ov(okRow.id, 'OK'), '|', (await uiRows())[0]);
await batch(S.U1, [jpg('poison_p5_nh0_nm0_nv0_e.jpg')]);
rows = await waitFinal(R, 11);
const errRow = rows.find((r) => r.status === 'ERROR');
log('  เพิ่ม poison → ERROR:', (await uiRows())[0]);
log('  ERROR → OK:', await ov(errRow.id, 'OK'), '|', (await uiRows())[0]);
log('  ERROR(แก้แล้ว) → ERROR? (ไม่อยู่ในรายการที่เลือกได้):', await ov(errRow.id, 'ERROR'));
log('  CSV:', await csv());

log('\n#3 ใกล้เที่ยงคืนเวลาไทย: แก้ created_at ของ 2 รายการด้วย psql (23:59:59 และ 00:00:00 เวลาไทย)');
await reset();
await seed('U1', { OK: 2 });
rows = await waitFinal(R, 2);
const [a, b] = rows.map((r) => r.id).sort((x, y) => x - y);
const sql = `UPDATE items SET created_at='2026-12-20 16:59:59.999+00' WHERE id=${a}; UPDATE items SET created_at='2026-12-20 17:00:00+00' WHERE id=${b};`;
log('  psql:', dc(`exec -T db psql -U hw -d hw -c "${sql}"`).trim().replace(/\n/g, ' '));
for (const d of ['2026-12-20', '2026-12-21']) { log(`  ${d} UI:`, (await uiRows(d))[0], '| API:', JSON.stringify((await api('GET', '/api/report?date=' + d, R)).json.rows[0]).slice(0, 80)); }

log('\n#4 เลือกวันที่ไม่มีข้อมูล');
log('  2026-01-01 UI:', (await uiRows('2026-01-01')).join(' || '));
await page.screenshot({ path: path.join(SHOTS, 'ch04-04-report-other-date-NA.png') });
const href = await page.getByTestId('report-export-csv').getAttribute('href');
log('  ลิงก์ CSV หลังเปลี่ยนวัน:', href);
log('  ล้างช่องวันที่ (ค่าว่าง) UI:', (await uiRows('')).join(' || '), '· ลิงก์ CSV:', await page.getByTestId('report-export-csv').getAttribute('href'));

log('\n#6 วันที่รูปแบบผิด');
for (const d of ['2026-13-45', '2026-02-30', '2026-2-3', 'abc', '20261221', "2026-12-21'", '0000-00-00', '9999-12-31']) {
  const r1 = await api('GET', '/api/report?date=' + encodeURIComponent(d), R); const r2 = await api('GET', '/api/report/csv?date=' + encodeURIComponent(d), R);
  log(`  ${d}: /api/report ${r1.status} ${r1.text.slice(0, 60)} · csv ${r2.status}`);
}
await browser.close();
