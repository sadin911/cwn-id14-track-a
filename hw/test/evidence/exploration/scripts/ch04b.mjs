// CH-04 ข้อ 2 (ซ้ำ) · 90.1 = 91 OK + 10 ALERT ของ U2 · ส่งทีละชุดและรอให้คิวว่างก่อน (กัน 429 ของ G6)
import { chromium, BASE, reset, cookieOf, batch, api, waitFinal, jpg, sleep, log, SHOTS } from './common.mjs';
import path from 'node:path';
const S2 = await cookieOf('staff2'); const R = await cookieOf('reviewer1');
await reset();
const files = [];
for (let i = 0; i < 91; i++) files.push(jpg(`p5_nh0_nm0_nv0_o_U2_${String(i).padStart(3, '0')}.jpg`));
for (let i = 0; i < 10; i++) files.push(jpg(`p5_nh1_nm0_nv0_a_U2_${String(i).padStart(3, '0')}.jpg`));
for (let i = 0; i < files.length; i += 30) { const r = await batch(S2, files.slice(i, i + 30)); log('  batch', i / 30 + 1, r.status); await waitFinal(R, Math.min(i + 30, files.length), 90000); }
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1100, height: 420 } });
await ctx.addCookies([{ name: 'hw_session', value: R.split('=')[1], url: BASE }]);
const page = await ctx.newPage(); await page.goto('/report'); await sleep(2600);
log('UI:', JSON.stringify(await page.getByTestId('report-row').evaluateAll((els) => els.map((e) => ({ u: e.dataset.unit, rate: e.dataset.okRate, alert: e.dataset.alert, total: e.dataset.total })))));
log('CSV:', (await api('GET', '/api/report/csv', R)).text.trim().split('\n').join(' | '));
await browser.close();
