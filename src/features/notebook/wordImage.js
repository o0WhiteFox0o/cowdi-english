// src/features/notebook/wordImage.js — Tranh cho từng từ trong Sổ tay từ v5.0 (§3.3)
// Hàm thuần, thứ tự ưu tiên: card (hasArt) -> illustration (đường dẫn ảnh, bỏ emoji) -> mindmap -> letter.

import cardKeys from '../../../shared/card-keys.json' with { type: 'json' };
import { resolveCardKey, toCardKey } from '../../../shared/card-key.js';
import { normalizeWordKey } from '../../../shared/notebook-core.js';
import { getCowdiWordMap } from './wordMapHelper.js';

export function isImageUrl(val) {
  if (!val || typeof val !== 'string') return false;
  const s = val.trim();
  return s.startsWith('/') || /^https?:\/\//i.test(s) || /\.(webp|png|jpe?g|svg|avif)$/i.test(s);
}

/**
 * Lấy ảnh hiển thị cho một từ.
 * @param {string} rawKey
 * @param {{ wordMap?: Record<string, any>, size?: 'sm'|'lg' }} [opts]
 * @returns {{ kind: 'card'|'illustration'|'mindmap'|'letter', src?: string, letter?: string }}
 */
export function getWordImage(rawKey, opts = {}) {
  const key = normalizeWordKey(rawKey);
  const wordMap = opts.wordMap || getCowdiWordMap();
  const size = opts.size === 'lg' ? 'lg' : 'sm';

  // 1. shared/card-keys.json (hasArt: true) -> /cards/${artPath}@sm.webp (hoặc .webp cho thẻ lớn)
  const resolved = resolveCardKey(toCardKey(rawKey), cardKeys);
  const cardInfo = resolved?.entry || null;
  if (cardInfo?.hasArt && cardInfo.artPath) {
    const suffix = size === 'lg' ? '.webp' : '@sm.webp';
    return { kind: 'card', src: `/cards/${cardInfo.artPath}${suffix}` };
  }

  // 2. illustration của từ trong bài học / chủ đề nếu là đường dẫn ảnh (tuyệt đối bỏ qua emoji)
  const dictInfo = wordMap[key] || wordMap[rawKey] || null;
  if (dictInfo && isImageUrl(dictInfo.illustration)) {
    return { kind: 'illustration', src: dictInfo.illustration.trim() };
  }

  // 3. Tranh nhánh sơ đồ chủ đề nếu nhánh đã có tranh
  if (dictInfo && isImageUrl(dictInfo.mindmapImage)) {
    return { kind: 'mindmap', src: dictInfo.mindmapImage.trim() };
  }

  // 4. Ô chữ cái đầu viết hoa (không dùng emoji)
  const letterMatch = String(rawKey || dictInfo?.word || '').trim().match(/[A-Za-zÀ-ỹ]/);
  const letter = letterMatch ? letterMatch[0].toUpperCase() : '?';
  return { kind: 'letter', letter };
}
