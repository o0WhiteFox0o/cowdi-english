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
 * Chuyển `cardKey` (và tuỳ chọn `artPath` dạng `B01/001_bowl` hoặc `extra/baby`)
 * sang đường dẫn ảnh tĩnh WebP (960px & 480px @sm).
 * @param {string} key
 * @param {string} [artPath]
 */
export function getCardArtUrls(key, artPath) {
  if (!isValidCardKey(key)) return null;
  const rel = typeof artPath === 'string' && artPath.trim()
    ? artPath.trim().replace(/^\/+/, '').replace(/\.webp$/i, '')
    : key;
  // Tự gắn ?v=<commit> trên bản build web để phá cache 30 ngày của trình duyệt/SW khi vẽ lại thẻ mới
  /* global __BUILD_ID__ */
  const rev = typeof __BUILD_ID__ !== 'undefined'
    ? encodeURIComponent(String(__BUILD_ID__).split('·').pop().trim())
    : '';
  const q = rev ? `?v=${rev}` : '';
  return {
    lg: `/cards/${rel}.webp${q}`,
    sm: `/cards/${rel}@sm.webp${q}`,
    srcSet: `/cards/${rel}@sm.webp${q} 480w, /cards/${rel}.webp${q} 960w`,
  };
}
