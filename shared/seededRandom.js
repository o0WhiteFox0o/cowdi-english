/**
 * Bộ sinh số ngẫu nhiên theo seed thuần JS (không dùng Math.random()).
 * Dùng chung cho cả Client và Server (U3 §3.3).
 */

export function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = (typeof seed === 'number' ? seed : hashString(seed)) >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const createRng = mulberry32;

export function seededShuffle(arr, rng) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Tạo seed xác định cho 1 bài học + số lượt học (U3 §3.2 & §3.3):
 * - Lượt 1: `stage:<lessonId>` (giữ tương thích với các bài đã trộn trước đó)
 * - Lượt >= 2: `stage:<lessonId>:attempt:<attemptNo>`
 */
export function buildAttemptSeed(lessonId, attemptNo = 1) {
  const n = Math.max(1, Math.floor(Number(attemptNo) || 1));
  if (n <= 1) return hashString(`stage:${lessonId || 'default'}`);
  return hashString(`stage:${lessonId || 'default'}:attempt:${n}`);
}
