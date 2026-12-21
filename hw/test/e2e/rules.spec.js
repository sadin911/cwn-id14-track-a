// TC ของกติกาเฉพาะโจทย์ 7 SiteGate (R1–R4 · G7 · mock) — ชื่อไฟล์ p<P>_nh<NH>_nm<NM>_nv<NV>
const { test, expect, reset, statusOf, videoSaver } = require('./helpers');
const OUT = require('path').join(__dirname, '..', 'evidence');
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(videoSaver(OUT));

const CASES = [
  ['TC-R1-1', 'NH=0', 'p5_nh0_nm0_nv0', 'OK'], ['TC-R1-2', 'NH=1', 'p5_nh1_nm0_nv0', 'ALERT'], ['TC-R1-3', 'NH=2', 'p5_nh2_nm0_nv0', 'ALERT'],
  ['TC-R2-1', 'NM=0', 'p5_nh0_nm0_nv0', 'OK'], ['TC-R2-2', 'NM=1', 'p5_nh0_nm1_nv0', 'WARN'], ['TC-R2-3', 'NM=2', 'p5_nh0_nm2_nv0', 'ALERT'], ['TC-R2-4', 'NM=3', 'p5_nh0_nm3_nv0', 'ALERT'],
  ['TC-R3-1', 'P=4 NV=1 (25%)', 'p4_nh0_nm0_nv1', 'WARN'], ['TC-R3-2', 'P=4 NV=2 (50% พอดี)', 'p4_nh0_nm0_nv2', 'WARN'], ['TC-R3-3', 'P=4 NV=3 (75%)', 'p4_nh0_nm0_nv3', 'ALERT'],
  ['TC-R4-1', 'P=0', 'p0_nh0_nm0_nv0', 'INVALID'], ['TC-R4-2', 'P=1', 'p1_nh0_nm0_nv0', 'OK'], ['TC-R4-3', 'P=2', 'p2_nh0_nm0_nv0', 'OK'],
  ['TC-R4-4', 'P=15', 'p15_nh0_nm0_nv0', 'OK'], ['TC-R4-5', 'P=16', 'p16_nh0_nm0_nv0', 'INVALID'], ['TC-R4-6', 'P=17', 'p17_nh0_nm0_nv0', 'INVALID'],
  ['TC-PRI-1', 'หลายกติกาชนกัน (G7) P=16 + NH=1', 'p16_nh1_nm0_nv0', 'INVALID'],
  ['TC-PRI-2', 'ALERT ชนะ WARN (G7) NM=1 + NV=3 ของ P=5', 'p5_nh0_nm1_nv3', 'ALERT'],
  ['TC-MOCK-1', 'ชื่อไฟล์ไม่ตรงรูปแบบ → p3_nh0_nm0_nv0', 'gate', 'OK'],
];
for (const [id, what, file, want] of CASES) {
  test(`${id} ${what} · ${file} → ${want}`, async ({ page }) => {
    expect(await statusOf(page, file)).toBe(want);
  });
}
