// ส่วนที่ต่างกันของโจทย์ — ข้อ 7 SiteGate (แทร็ก A)
export const PROBLEM = {
  id: 7, key: 'sitegate', track: 'A', title: 'SiteGate', subtitle: 'ตรวจอุปกรณ์ความปลอดภัยหน้าประตูไซต์',
  redBelowX10: 900, // G10: อัตราปกติ < 90.0 → แดง (เทียบเป็นจำนวนเต็ม ×10)
  unitLabels: { U1: 'ไซต์ 1', U2: 'ไซต์ 2' },
  itemLabel: 'ภาพ',
};

const CLS = { P: 'Person', NH: 'NO-Hardhat', NM: 'NO-Mask', NV: 'NO-Safety Vest' };

// raw -> answer (นับกรอบที่ conf >= conf_threshold ของ 4 คลาส) · แปลงไม่ได้ = null
export function interpretRaw(raw) {
  if (!raw || !Array.isArray(raw.boxes)) return null;
  const th = Number(raw.conf_threshold);
  if (!Number.isFinite(th)) return null;
  const ans = { P: 0, NH: 0, NM: 0, NV: 0 };
  for (const b of raw.boxes) {
    if (!(Number(b.conf) >= th)) continue;
    for (const k of Object.keys(CLS)) if (b.cls === CLS[k]) ans[k]++;
  }
  return ans;
}

const RANK = { OK: 0, WARN: 1, ALERT: 2, INVALID: 3 };
export const higher = (a, b) => (RANK[a] >= RANK[b] ? a : b);

// R1–R4 + G7 · bug = BUG_MODE (ผิดที่ค่าขอบ 3 ข้อ: R2 · R3 · G3 — ดู docs/BUGS-SECRET.md)
export function statusFromAnswer(a, bug = false) {
  const { P, NH, NM, NV } = a;
  if (P === 0 || P >= 16) return 'INVALID'; // R4
  let s = 'OK';
  if (NH >= 1) s = higher(s, 'ALERT'); // R1
  if (NM >= (bug ? 3 : 2)) s = higher(s, 'ALERT'); else if (NM === 1 || (bug && NM === 2)) s = higher(s, 'WARN'); // R2
  if (NV >= 1) { // R3 · เทียบด้วยจำนวนเต็ม
    const over = bug ? NV * 100 >= 50 * P : NV * 100 > 50 * P;
    s = higher(s, over ? 'ALERT' : 'WARN');
  }
  return s;
}

// แถวที่ UI ใช้แสดงรายละเอียดของผลโมเดล
export const describeAnswer = (a) => (a ? `P=${a.P} NH=${a.NH} NM=${a.NM} NV=${a.NV}` : '—');
