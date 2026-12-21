// CH-05 · คิวเต็มและลำดับ 4 : 1 ภายใต้ภาระงาน — ส่งผ่าน API พร้อมกันหลายบัญชี · หยุด/เปิด Dispatcher ด้วย test API
import { chromium, BASE, reset, pause, cookieOf, batch, api, results, waitFinal, jpg, sleep, log, telemetry, SHOTS } from './common.mjs';
import path from 'node:path';
const S1 = await cookieOf('staff1'); const S2 = await cookieOf('staff2'); const AD = await cookieOf('admin1'); const R = await cookieOf('reviewer1');
const files = (n, tag) => Array.from({ length: n }, (_, i) => jpg(`p5_nh0_nm0_nv0_${tag}_${String(i).padStart(3, '0')}.jpg`));
async function fillTo(P) { let k = 0; while (k < P) { const n = Math.min(30, P - k); const r = await batch(S1, files(n, `f${k}`)); if (r.status !== 201) throw new Error('fill ' + r.status); k += n; } }

log('#1 P = 190 · staff1 กับ staff2 ส่งปกติชุดละ 8 พร้อมกัน (แยกกันผ่านได้ · รวมกันเกิน) · ทำ 5 รอบ');
for (let t = 0; t < 5; t++) {
  await reset(); await pause(true); await fillTo(190);
  const [a, b] = await Promise.all([batch(S1, files(8, `c1_${t}`)), batch(S2, files(8, `c2_${t}`))]);
  const p = (await telemetry(AD)).pending;
  log(`  รอบ ${t + 1}: staff1 ${a.status}${a.headers['retry-after'] ? ' RA=' + a.headers['retry-after'] : ''} · staff2 ${b.status}${b.headers['retry-after'] ? ' RA=' + b.headers['retry-after'] : ''} · pending หลัง = ${p}`);
}
log('  รอบพิเศษ: P = 190 · ส่งพร้อมกัน 10 คำขอ (staff1/staff2 สลับ) ชุดละ 2');
await reset(); await pause(true); await fillTo(190);
const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => batch(i % 2 ? S2 : S1, files(2, `m${i}`))));
log('   สถานะ:', rs.map((r) => r.status).join(','), '· pending หลัง =', (await telemetry(AD)).pending);

log('\n#2 Retry-After ที่ P = 200');
await reset(); await pause(true); await fillTo(200);
for (const n of [1, 8, 9, 16, 17, 24, 25, 30]) { const r = await batch(S2, files(n, `ra${n}`)); log(`  n=${n} (P+n−200=${n}) → ${r.status} Retry-After=${r.headers['retry-after']} · ${r.json?.error ?? ''}`); }
log('  P = 195 · n=14 (เกิน 9):', await (async () => { await reset(); await pause(true); await fillTo(195); const r = await batch(S1, files(14, 'x')); return `${r.status} RA=${r.headers['retry-after']}`; })());
const r31 = await batch(S1, files(31, 'y'));
log('  P = 195 · n=31 (เกิน G1 ด้วย):', r31.status, r31.json?.error);
const ru = await batch(S1, files(5, 'urg'), true);
log('  P = 195 · ชุดด่วน 5:', ru.status, '· pending =', (await telemetry(AD)).pending);
// หน้าเว็บ: ข้อความ 429
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1000, height: 460 } });
await ctx.addCookies([{ name: 'hw_session', value: S2.split('=')[1], url: BASE }]);
const page = await ctx.newPage(); await page.goto('/submit');
await page.getByTestId('submit-files').setInputFiles(files(17, 'ui'));
await page.getByTestId('submit-send').click();
await page.getByTestId('submit-error').waitFor();
log('  หน้าเว็บ (P=195, n=17):', await page.getByTestId('submit-error').innerText());
await page.screenshot({ path: path.join(SHOTS, 'ch05-02-retry-after-ui.png') });
await browser.close();

log('\n#3 ลองซ้ำกับ consec_urgent: หยุด · ปกติ 10 (N) · ด่วน 5 poison (P) · ด่วน 5 (U) · เปิด');
await reset(); await pause(true);
await batch(S1, files(10, 'n'));
await batch(S1, Array.from({ length: 5 }, (_, i) => jpg(`poison_p5_nh0_nm0_nv0_${i}.jpg`)), true);
await batch(S1, files(5, 'u'), true);
await pause(false);
let rows = (await waitFinal(S1, 20)).sort((a, b) => a.seq - b.seq);
log('  ลำดับตาม data-seq:', rows.map((r) => (r.name.startsWith('poison') ? 'P' : r.urgent ? 'U' : 'N')).join(''));
log('  seq:', rows.map((r) => r.seq).join(','), '· สถานะ:', JSON.stringify(rows.reduce((c, r) => ((c[`${r.status}/a${r.attempts}`] = (c[`${r.status}/a${r.attempts}`] || 0) + 1), c), {})));
const normal3 = rows.filter((r) => !r.urgent)[2].seq; const lastUrg = Math.max(...rows.filter((r) => r.urgent).map((r) => r.seq));
log(`  ปกติรายการที่ 3 seq=${normal3} · ด่วนสุดท้าย seq=${lastUrg} → ด่วนทั้ง 10 ถูกหยิบก่อนปกติรายการที่ 3? ${lastUrg < normal3}`);
log('  เทียบไม่มี poison: หยุด · ปกติ 10 · ด่วน 5 · ด่วน 5 · เปิด');
await reset(); await pause(true);
await batch(S1, files(10, 'n')); await batch(S1, files(5, 'u1'), true); await batch(S1, files(5, 'u2'), true);
await pause(false);
rows = (await waitFinal(S1, 20)).sort((a, b) => a.seq - b.seq);
log('  ลำดับตาม data-seq:', rows.map((r) => (r.urgent ? 'U' : 'N')).join(''));

log('\n#4 หยุด/เปิด Dispatcher สลับทุก 150 ms × 20 ครั้ง ระหว่างประมวลผล ปกติ 30 + ด่วน 5');
await reset(); await pause(true);
await batch(S1, files(30, 'tg')); await batch(S2, files(5, 'tgu'), true);
const t0 = Date.now();
for (let i = 0; i < 20; i++) { await pause(i % 2 === 0 ? false : true); await sleep(150); }
await pause(false);
rows = await waitFinal(R, 35, 90000);
const seqs = rows.map((r) => r.seq).sort((a, b) => a - b);
const st = rows.reduce((c, r) => ((c[`${r.status}/a${r.attempts}`] = (c[`${r.status}/a${r.attempts}`] || 0) + 1), c), {});
log(`  เสร็จใน ${Date.now() - t0} ms · สถานะ ${JSON.stringify(st)} · seq ไม่ซ้ำ ${new Set(seqs).size}/35 · min ${seqs[0]} max ${seqs.at(-1)}`);
log('  ลำดับตาม data-seq:', rows.sort((a, b) => a.seq - b.seq).map((r) => (r.urgent ? 'U' : 'N')).join(''));
log('  telemetry:', JSON.stringify(await telemetry(AD)));
