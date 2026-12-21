// mock-ai โจทย์ 7 SiteGate · ตอบจากชื่อไฟล์ p<P>_nh<NH>_nm<NM>_nv<NV> (ไม่ตรงรูปแบบ = p3_nh0_nm0_nv0)
// API เดียวกับฝั่ง GPU: POST /predict (body = ไฟล์ภาพ) → {"raw": {...}}
const http = require('http');
const DELAY = Number(process.env.MOCK_DELAY_MS || 200);
const NAME = process.env.MOCK_NAME || 'mock';

function parse(name) {
  const m = /p(\d+)_nh(\d+)_nm(\d+)_nv(\d+)/i.exec(name);
  return m ? { P: +m[1], NH: +m[2], NM: +m[3], NV: +m[4] } : { P: 3, NH: 0, NM: 0, NV: 0 };
}
function boxes(a) {
  const out = []; let i = 0;
  const add = (cls, n) => { for (let k = 0; k < n; k++, i++) out.push({ cls, conf: +(0.9 - (i % 5) * 0.02).toFixed(4), xyxy: [10 + i * 20, 20, 60 + i * 20, 120] }); };
  add('Person', a.P); add('NO-Hardhat', a.NH); add('NO-Mask', a.NM); add('NO-Safety Vest', a.NV);
  out.push({ cls: 'Person', conf: 0.15, xyxy: [400, 400, 430, 460] }); // กรอบ conf ต่ำกว่า threshold ต้องไม่ถูกนับ
  return out;
}

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') { res.end('ok'); return; }
  if (req.method !== 'POST' || !req.url.startsWith('/predict')) { res.statusCode = 404; res.end(); return; }
  req.on('data', () => {}); // ไม่ต้องอ่านภาพ
  req.on('end', () => {
    let name = ''; try { name = decodeURIComponent(req.headers['x-filename'] || ''); } catch {}
    const attempt = Number(req.headers['x-attempt'] || 1);
    setTimeout(() => {
      if (/poison/i.test(name) || (/fail2/i.test(name) && attempt < 3)) { res.statusCode = 500; res.end(JSON.stringify({ error: 'mock failure' })); return; }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ raw: { boxes: boxes(parse(name)), conf_threshold: 0.25, imgsz: 640 }, served_by: NAME }));
    }, DELAY);
  });
}).listen(8000, () => console.log(`[${NAME}] listening :8000 delay=${DELAY}ms`));
