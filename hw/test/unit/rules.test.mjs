// Unit test: กติกา R1–R4 · G7 (statusFromAnswer) · interpretRaw · G1–G3/G6/G8 (rules.js) · G9 (okRateX10)
// รัน: node --test test/unit/rules.test.mjs (หรือ "test/unit/*.test.mjs"; Node 22 ไม่รับชื่อโฟลเดอร์เปล่า ๆ)   (ต้อง Node >= 22.15 สำหรับ module.registerHooks)
// หมายเหตุ: lib/report.js import './db.js' ซึ่ง import 'pg' (ไม่ได้ติดตั้งนอก docker) —
//   ไฟล์นี้จึงแทน 'pg' ด้วย stub ว่างผ่าน module.registerHooks เฉพาะตอนโหลด report.js
//   ไม่แตะโค้ดเว็บ และไม่เชื่อมฐานข้อมูล (okRateX10/fmtRate เป็นฟังก์ชันบริสุทธิ์)
import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app/web/lib');
const lib = (f) => pathToFileURL(path.join(LIB, f)).href;

const { statusFromAnswer, interpretRaw, higher } = await import(lib('problem.js'));
const { countChars, checkBatch, sniff, retryAfter, queueCap, MAX_BYTES } = await import(lib('rules.js'));

// stub 'pg' ถ้ายังหาไม่เจอ แล้วโหลด report.js
let hook;
try { import.meta.resolve('pg'); } catch {
  hook = module.registerHooks({
    resolve(spec, ctx, next) {
      if (spec === 'pg') return { url: 'data:text/javascript,export default {Pool:class{query(){throw new Error("stub")}}}', shortCircuit: true };
      return next(spec, ctx);
    },
  });
}
const { okRateX10, fmtRate } = await import(lib('report.js'));
hook?.deregister();

const A = (P, NH = 0, NM = 0, NV = 0) => ({ P, NH, NM, NV });
const st = (...a) => statusFromAnswer(A(...a));

test('R4 · จำนวนคน 0 และ >=16 = INVALID, 1 และ 15 ไม่', () => {
  assert.equal(st(0), 'INVALID');
  assert.equal(st(1), 'OK');
  assert.equal(st(15), 'OK');
  assert.equal(st(16), 'INVALID');
  assert.equal(st(17), 'INVALID');
});

test('R1 · NO-Hardhat >=1 = ALERT', () => {
  assert.equal(st(5, 0), 'OK');
  assert.equal(st(5, 1), 'ALERT');
  assert.equal(st(5, 4), 'ALERT');
});

test('R2 · NO-Mask: 0 OK, 1 WARN, 2 ALERT', () => {
  assert.equal(st(5, 0, 0), 'OK');
  assert.equal(st(5, 0, 1), 'WARN');
  assert.equal(st(5, 0, 2), 'ALERT');
  assert.equal(st(5, 0, 3), 'ALERT');
});

test('R3 · NO-Vest: >50% ของ P = ALERT, =50% = WARN (จำนวนเต็ม)', () => {
  assert.equal(st(5, 0, 0, 0), 'OK');
  assert.equal(st(5, 0, 0, 2), 'WARN');  // 40%
  assert.equal(st(5, 0, 0, 3), 'ALERT'); // 60%
  assert.equal(st(4, 0, 0, 2), 'WARN');  // 50% พอดี
  assert.equal(st(4, 0, 0, 3), 'ALERT'); // 75%
  assert.equal(st(2, 0, 0, 1), 'WARN');  // 50% พอดี
  assert.equal(st(1, 0, 0, 1), 'ALERT'); // 100%
  assert.equal(st(15, 0, 0, 7), 'WARN'); // 46.7%
  assert.equal(st(15, 0, 0, 8), 'ALERT'); // 53.3%
});

test('G7 · INVALID > ALERT > WARN > OK', () => {
  assert.equal(st(16, 1, 0, 0), 'INVALID');
  assert.equal(st(0, 1, 3, 3), 'INVALID');
  assert.equal(st(5, 0, 1, 3), 'ALERT'); // WARN + ALERT
  assert.equal(st(5, 1, 1, 0), 'ALERT');
  assert.equal(st(5, 0, 1, 2), 'WARN');  // WARN + WARN (NV 40%)
  assert.equal(st(5, 0, 0, 0), 'OK');
  assert.equal(higher('OK', 'WARN'), 'WARN');
  assert.equal(higher('ALERT', 'WARN'), 'ALERT');
  assert.equal(higher('ALERT', 'INVALID'), 'INVALID');
  assert.equal(higher('OK', 'OK'), 'OK');
});

test('BUG_MODE · ผิดที่ค่าขอบ R2 และ R3 (พฤติกรรมเดิมต้องคงอยู่)', () => {
  const b = (...a) => statusFromAnswer(A(...a), true);
  assert.equal(b(5, 0, 2), 'WARN');   // ปกติ: ALERT
  assert.equal(b(5, 0, 3), 'ALERT');
  assert.equal(b(5, 0, 1), 'WARN');
  assert.equal(b(4, 0, 0, 2), 'ALERT'); // ปกติ WARN
});

test('interpretRaw · นับกรอบที่ conf >= threshold ของ 4 คลาส', () => {
  const raw = {
    conf_threshold: 0.5,
    boxes: [
      { cls: 'Person', conf: 0.9 }, { cls: 'Person', conf: 0.5 }, { cls: 'Person', conf: 0.49 },
      { cls: 'NO-Hardhat', conf: 0.7 }, { cls: 'NO-Mask', conf: 0.6 }, { cls: 'NO-Mask', conf: 0.1 },
      { cls: 'NO-Safety Vest', conf: 0.99 }, { cls: 'Hardhat', conf: 0.99 }, { cls: 'Person', conf: 'x' },
    ],
  };
  assert.deepEqual(interpretRaw(raw), { P: 2, NH: 1, NM: 1, NV: 1 });
  assert.deepEqual(interpretRaw({ conf_threshold: 0.5, boxes: [] }), { P: 0, NH: 0, NM: 0, NV: 0 });
});

test('interpretRaw · แปลงไม่ได้ = null', () => {
  assert.equal(interpretRaw(null), null);
  assert.equal(interpretRaw({}), null);
  assert.equal(interpretRaw({ boxes: 'x', conf_threshold: 0.5 }), null);
  assert.equal(interpretRaw({ boxes: [] }), null);
  assert.equal(interpretRaw({ boxes: [], conf_threshold: 'abc' }), null);
});

test('G8 · เหตุผลต้อง >= 10 ตัวอักษรหลัง trim (นับ code point)', () => {
  const ok = (s) => countChars(s) >= 10;
  assert.equal(countChars('123456789'), 9);
  assert.equal(ok('123456789'), false);
  assert.equal(ok('1234567890'), true);
  assert.equal(ok('12345678901'), true);
  assert.equal(countChars('  123456789  '), 9); // trim หัวท้าย
  assert.equal(ok('         x         '), false);
  assert.equal(countChars(''), 0);
  assert.equal(countChars('   '), 0);
});

test('G8 · อักษรไทยนับเป็น code point (สระ/วรรณยุกต์นับ 1 ตัว)', () => {
  assert.equal(countChars('กขค'), 3);
  assert.equal(countChars('ที่'), 3);                // ท + ี + ่
  assert.equal(countChars('น้ำ'), 3);               // น + ้ + ำ
  const nine = 'ตรวจภาพแล้ว'; // ต ร ว จ ภ า พ แ ล ้ ว = 11
  assert.equal(countChars(nine), 11);
  assert.equal(countChars('ตรวจเทียบภาพ'), 12);
  assert.equal(countChars('ตรวจเทียบภาพต้นฉบับแล้วระบบนับผิด'), [...'ตรวจเทียบภาพต้นฉบับแล้วระบบนับผิด'].length);
  assert.equal(countChars('กกกกกกกกก'), 9);
  assert.equal(countChars('กกกกกกกกกก'), 10);
  // นับต่างจาก .length เมื่อมี surrogate pair (อีโมจิ = 1 code point)
  assert.equal(countChars('😀'.repeat(10)), 10);
  assert.equal('😀'.repeat(10).length, 20);
  assert.equal(countChars(null), 4); // String(null) — พฤติกรรมปัจจุบัน
});

test('G9 · okRateX10 ปัดครึ่งขึ้น 1 ตำแหน่ง, ตัวหาร 0 = null/NA', () => {
  assert.equal(okRateX10(0, 0, 0), null);
  assert.equal(fmtRate(null), 'NA');
  assert.equal(okRateX10(9, 0, 1), 900);
  assert.equal(fmtRate(okRateX10(9, 0, 1)), '90.0');
  assert.equal(okRateX10(1, 0, 15), 63);       // 6.25 → 6.3
  assert.equal(fmtRate(okRateX10(1, 15, 0)), '6.3');
  assert.equal(okRateX10(10, 0, 0), 1000);
  assert.equal(fmtRate(okRateX10(10, 0, 0)), '100.0');
  assert.equal(okRateX10(0, 3, 0), 0);
  assert.equal(fmtRate(okRateX10(0, 3, 0)), '0.0');
  assert.equal(okRateX10(1, 1, 1), 333);       // 33.33
  assert.equal(okRateX10(2, 1, 0), 667);       // 66.67
  assert.equal(okRateX10(899, 0, 101), 899);   // 89.9 < 90.0
  assert.equal(okRateX10(1, 0, 7), 125);       // 12.5 พอดี
  assert.equal(okRateX10(1, 0, 15) , 63);
  assert.equal(okRateX10(1, 0, 31), 31);       // 3.125 → 3.1
  assert.equal(okRateX10(1, 0, 63), 16);       // 1.5625 → 1.6
});

test('G9/G10 · เกณฑ์แดง: 90.0 ไม่แดง, 89.9 แดง (เทียบจำนวนเต็ม ×10)', async () => {
  const { PROBLEM } = await import(lib('problem.js'));
  assert.equal(PROBLEM.redBelowX10, 900);
  assert.equal(okRateX10(9, 0, 1) < PROBLEM.redBelowX10, false);
  assert.equal(okRateX10(899, 0, 101) < PROBLEM.redBelowX10, true);
  assert.equal(okRateX10(8, 0, 2) < PROBLEM.redBelowX10, true);
});

// ---- G1–G3 · G6 (rules.js) ----
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const files = (n, over = {}) => Array.from({ length: n }, (_, i) => ({ name: `f${i}.png`, size: 10, buf: png, ...over }));

test('G1 · 1–30 รูปต่อชุด', () => {
  assert.ok(checkBatch([], false));
  assert.equal(checkBatch(files(1), false), null);
  assert.equal(checkBatch(files(30), false), null);
  assert.match(checkBatch(files(31), false), /31/);
});

test('G3 · ชุดด่วนไม่เกิน 5 รูป (ไม่ใช่ BUG_MODE)', () => {
  assert.equal(checkBatch(files(5), true), null);
  assert.ok(checkBatch(files(6), true));
  assert.equal(checkBatch(files(6), false), null);
});

test('G2 · ไฟล์ <= 5 MB และต้องเป็น JPG/PNG จริง (sniff)', () => {
  assert.equal(MAX_BYTES, 5 * 1024 * 1024);
  assert.equal(checkBatch(files(1, { size: MAX_BYTES }), false), null);
  assert.ok(checkBatch(files(1, { size: MAX_BYTES + 1 }), false));
  assert.equal(checkBatch(files(1, { buf: jpg }), false), null);
  assert.ok(checkBatch(files(1, { buf: Buffer.from('GIF89a') }), false));
  assert.equal(sniff(jpg), 'image/jpeg');
  assert.equal(sniff(png), 'image/png');
  assert.equal(sniff(Buffer.alloc(2)), null);
  assert.ok(checkBatch([...files(2), { name: 'bad.txt', size: 1, buf: Buffer.from('hello') }], false));
});

test('G6 · เพดานคิว 200 และ Retry-After', () => {
  assert.equal(queueCap(), 200);
  assert.equal(retryAfter(190, 10), 60);   // เกิน 0 → ขั้นต่ำ 60
  assert.equal(retryAfter(200, 1), 60);    // ceil(1/8)=1
  assert.equal(retryAfter(200, 8), 60);
  assert.equal(retryAfter(200, 9), 120);
  assert.equal(retryAfter(200, 30), 240);  // ceil(30/8)=4
});
