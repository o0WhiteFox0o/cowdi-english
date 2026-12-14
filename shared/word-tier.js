// shared/word-tier.js
// Xếp bậc trình độ (1..5 theo CEFR) cho từng từ trong Cowdi English (Sổ tay từ v5.0 §2).
// Dựng bản đồ một lần (memo) và luôn lấy bậc thấp nhất trong mọi bài chứa từ.

import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { ALL_VOCAB_LEVELS } from '../src/data/vocab/levels/index.js';
import { normalizeWordKey } from './notebook-core.js';

export const TIERS = [
  { id: 1, vi: 'Cơ bản',    cefr: ['A1'] },
  { id: 2, vi: 'Sơ cấp',    cefr: ['A2'] },
  { id: 3, vi: 'Trung cấp', cefr: ['B1'] },
  { id: 4, vi: 'Trung cao', cefr: ['B2'] },
  { id: 5, vi: 'Nâng cao',  cefr: ['C1', 'C2'] },
];

const CEFR_TO_TIER = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 5,
};

const LEVEL_TO_TIER = {
  starter: 1,
  beginner: 1,
  elementary: 2,
  intermediate: 3,
  'upper-intermediate': 4,
  advanced: 5,
};

let cachedTierMap = null;
const extraVocabLevels = [];

/**
 * Đăng ký thêm bảng trình độ từ chủ đề (PR 5: src/data/vocab/levels/<topic>.js).
 */
export function registerVocabLevels(levelsMap) {
  if (levelsMap && typeof levelsMap === 'object') {
    extraVocabLevels.push(levelsMap);
    cachedTierMap = null;
  }
}

export function cefrToTier(cefr) {
  if (!cefr) return null;
  const norm = String(cefr).trim().toUpperCase();
  return CEFR_TO_TIER[norm] ?? null;
}

export function levelToTier(level) {
  if (!level) return null;
  const norm = String(level).trim().toLowerCase();
  return LEVEL_TO_TIER[norm] ?? null;
}

function buildTierMap() {
  if (cachedTierMap) return cachedTierMap;
  const map = new Map();

  const record = (rawWord, tier, cefr) => {
    const key = normalizeWordKey(rawWord);
    if (!key || !tier) return;
    const cur = map.get(key);
    if (!cur || tier < cur.tier || (tier === cur.tier && !cur.cefr && cefr)) {
      map.set(key, { tier, cefr: cefr || null });
    }
  };

  // 1 & 2. Toàn bộ bài học (ưu tiên cefrLevel, fallback sang level)
  for (const lesson of ALL_LESSONS || []) {
    if (!lesson || !Array.isArray(lesson.vocabulary)) continue;
    const cefr = lesson.cefrLevel ? String(lesson.cefrLevel).trim().toUpperCase() : null;
    const tierFromCefr = cefrToTier(cefr);
    const tier = tierFromCefr ?? levelToTier(lesson.level);
    if (!tier) continue;
    for (const item of lesson.vocabulary) {
      const word = typeof item === 'string' ? item : item?.word;
      if (word) record(word, tier, tierFromCefr ? cefr : null);
    }
  }

  // 3. Từ chủ đề có bảng trình độ (src/data/vocab/levels/<topic>.js — PR 5)
  for (const lvlMap of [...(ALL_VOCAB_LEVELS || []), ...extraVocabLevels]) {
    for (const [word, rawCefr] of Object.entries(lvlMap || {})) {
      const cefr = String(rawCefr || '').trim().toUpperCase();
      const tier = cefrToTier(cefr);
      if (tier) record(word, tier, cefr);
    }
  }

  cachedTierMap = map;
  return map;
}

/**
 * Tra bậc trình độ của một từ (hoặc wordKey).
 * @param {string} wordKey
 * @returns {{ tier: 1|2|3|4|5|null, cefr: string|null }}
 */
export function wordTier(wordKey) {
  const key = normalizeWordKey(wordKey);
  if (!key) return { tier: null, cefr: null };
  const hit = buildTierMap().get(key);
  return hit ? { tier: hit.tier, cefr: hit.cefr } : { tier: null, cefr: null };
}
