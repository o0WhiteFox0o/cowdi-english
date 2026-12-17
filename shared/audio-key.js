// shared/audio-key.js — Hàm tạo khóa đồng nhất cho file âm thanh từ & câu (dùng chung Node + Browser)
import { toCardKey } from './card-key.js';
import { voiceText } from './voice-text.js';

export function wordAudioKey(rawText) {
  const clean = voiceText(rawText);
  if (!clean) return null;
  return toCardKey(clean) || null;
}

/**
 * FNV-1a 64-bit (2×32-bit) thuần JS đồng bộ — khớp 100% giữa Node & trình duyệt (kể cả HTTP localhost).
 */
export function sentenceAudioKey(rawText) {
  const clean = voiceText(rawText).toLowerCase().replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < clean.length; i++) {
    const c = clean.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(4, '0').slice(0, 4);
}
