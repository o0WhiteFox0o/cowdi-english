// shared/card-key.js — Khoá ổn định cho thẻ từ Cowdi (web + QR/NFC /w/:key)
// Quy ước GEMINI-FLASHCARD-QR v1.0 §4.1:
// cardKey = word.trim().toLowerCase(), khoảng trắng -> '-', bỏ ký tự ngoài a-z0-9-

export const CARD_KEY_REGEX = /^[a-z0-9-]{1,40}$/;

/**
 * Chuẩn hoá một từ/cụm từ tiếng Anh sang khoá thẻ ổn định (`dragon-fruit`).
 * @param {string} word
 * @returns {string}
 */
export function toCardKey(word) {
  return String(word || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Kiểm tra khoá URL `/w/:key` có hợp lệ theo `^[a-z0-9-]{1,40}$` không.
 * @param {string} key
 * @returns {boolean}
 */
export function isValidCardKey(key) {
  return typeof key === 'string' && CARD_KEY_REGEX.test(key);
}

/**
 * Tra khoá thẻ trong bảng `card-keys.json`, có hỗ trợ `_aliases`.
 * @param {string} rawKey
 * @param {Record<string, any>} cardKeysMap
 * @returns {{ key: string, entry: any } | null}
 */
export function resolveCardKey(rawKey, cardKeysMap) {
  if (!isValidCardKey(rawKey) || !cardKeysMap || typeof cardKeysMap !== 'object') return null;
  const aliases = cardKeysMap._aliases || {};
  const canonical = typeof aliases[rawKey] === 'string' ? aliases[rawKey] : rawKey;
  if (canonical === '_aliases') return null;
  const entry = cardKeysMap[canonical];
  if (!entry || typeof entry !== 'object') return null;
  return { key: canonical, entry };
}

/**
 * Chuyển `cardKey` sang đường dẫn ảnh tĩnh WebP (960px & 480px @sm).
 * @param {string} key
 */
export function getCardArtUrls(key) {
  if (!isValidCardKey(key)) return null;
  return {
    lg: `/cards/${key}.webp`,
    sm: `/cards/${key}@sm.webp`,
    srcSet: `/cards/${key}@sm.webp 480w, /cards/${key}.webp 960w`,
  };
}
