// server/routes/dictSync.js
// Cụm API đồng bộ Sổ từ Cowdi Dict (SDD-COWDI-DICT v1.0, §5 & §6)
// Tuân thủ Kinh tế v2: tuyệt đối KHÔNG cộng Sữa/XP/Gem hay gọi postLedger() từ đây.

import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import {
  recordSeen,
  localDayOf,
  isWordRemembered,
  isWordMayForget,
  normalizeEntry,
} from '../../shared/notebook-core.js';

export const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh';
const EMPTY_NOTEBOOK = { entries: {}, lastQuiz: null, milestonesReached: [] };

function parseNotebook(raw) {
  if (!raw) return { ...EMPTY_NOTEBOOK };
  try {
    const nb = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (nb && typeof nb === 'object' && nb.entries && typeof nb.entries === 'object') return nb;
  } catch {
    // JSON hỏng → coi như sổ trống, không ghi đè (xem applyDictWordsToNotebook)
  }
  return null;
}

/**
 * Sổ tay từ v3.2 × Cowdi Dict: mỗi từ tra/lưu trên web = 1 lần gặp (nguồn 'web'),
 * tính theo NGÀY TRA THẬT trên máy (item.updatedAt), mỗi ngày tối đa 1 lần.
 * Từ mới luôn bắt đầu "Đã gặp 1/SEEN_REMEMBER_THRESHOLD" (tra nhiều lần trong 1 ngày không đẩy lên Đã nhớ).
 * @returns {{ notebook: object, changed: boolean }}
 */
export function applyDictWordsToNotebook(notebook, items, { timeZone = DEFAULT_TIMEZONE, now = Date.now(), legacyKeys = null } = {}) {
  let state = notebook && notebook.entries ? notebook : { ...EMPTY_NOTEBOOK };
  let changed = false;
  for (const it of Array.isArray(items) ? items : []) {
    if (!it?.word || !it?.meaningVi) continue;
    // Từ đã có lịch sử học (word_progress / srs_data) mà sổ chưa chuyển đổi: để client nạp kèm lịch sử,
    // tránh tạo mới ở mức 1/5 làm "tụt" từ đã thuộc.
    const key = normalizeWordId(it.word);
    if (!state.entries[key] && legacyKeys && legacyKeys.has(key)) continue;
    const t = Number.isFinite(Number(it.seenAt)) ? Number(it.seenAt) : Date.parse(it.seenAt || '');
    // Không nhận thời điểm tương lai (đồng hồ máy lệch)
    const at = Number.isFinite(t) && t > 0 ? Math.min(t, now) : now;
    const day = localDayOf(at, timeZone);
    const res = recordSeen(state, it.word, day, {
      meaning: it.meaningVi,
      pos: it.pos || '',
      source: 'web',
      nowIso: new Date(now).toISOString(),
    });
    if (res.nextState !== state) {
      state = res.nextState;
      changed = true;
    }
  }
  return { notebook: state, changed };
}

/** Đọc - ghi cột user_progress.notebook. Không có dòng tiến độ → bỏ qua (client tự nạp khi mở sổ). */
async function updateNotebookFromDict(db, userId, items, timeZone) {
  if (!items.length) return false;
  const [rows] = await db.execute('SELECT notebook, word_progress, srs_data FROM user_progress WHERE user_id = ?', [userId]);
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return false;
  const current = parseNotebook(row.notebook);
  if (!current) return false; // dữ liệu hỏng: không ghi đè
  const legacyKeys = new Set();
  for (const col of [row.word_progress, row.srs_data]) {
    try {
      const obj = typeof col === 'string' ? JSON.parse(col) : col;
      if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) legacyKeys.add(normalizeWordId(k));
    } catch { /* bỏ qua JSON hỏng */ }
  }
  const { notebook, changed } = applyDictWordsToNotebook(current, items, { timeZone, legacyKeys });
  if (!changed) return false;
  await db.execute('UPDATE user_progress SET notebook = ? WHERE user_id = ?', [JSON.stringify(notebook), userId]);
  return true;
}

export const MAX_SAVED_WORDS_PER_USER = 5000;
export const MAX_SYNC_BATCH_SIZE = 100;
export const MAX_DETAIL_JSON_BYTES = 4096;

/**
 * Làm sạch & giới hạn detail_json ≤ 4 KB (§5):
 * { alt[≤5], defs[≤4]{pos,vi,example}, cowdi{topicVi,tip,example,exampleVi}|null, v:1 }
 * Sai cấu trúc → trả null (vẫn lưu từ bình thường).
 */
export function sanitizeDetailJson(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const alt = Array.isArray(raw.alt)
    ? raw.alt.map((s) => stripHtmlAndTrim(s, 200)).filter(Boolean).slice(0, 5)
    : [];
  const defs = Array.isArray(raw.defs)
    ? raw.defs
        .filter((d) => d && typeof d === 'object' && !Array.isArray(d))
        .map((d) => {
          const item = {
            pos: stripHtmlAndTrim(d.pos, 40),
            vi: stripHtmlAndTrim(d.vi, 300),
          };
          const ex = stripHtmlAndTrim(d.example, 300);
          if (ex) item.example = ex;
          return item;
        })
        .filter((d) => d.vi)
        .slice(0, 4)
    : [];
  let cowdi = null;
  if (raw.cowdi && typeof raw.cowdi === 'object' && !Array.isArray(raw.cowdi)) {
    const c = {
      topicVi: stripHtmlAndTrim(raw.cowdi.topicVi, 120),
      tip: stripHtmlAndTrim(raw.cowdi.tip, 400),
      example: stripHtmlAndTrim(raw.cowdi.example, 300),
      exampleVi: stripHtmlAndTrim(raw.cowdi.exampleVi, 300),
    };
    if (c.topicVi || c.tip || c.example || c.exampleVi) cowdi = c;
  }

  if (!alt.length && !defs.length && !cowdi) return null;

  const obj = { alt, defs, cowdi, v: 1 };
  const byteLen = (o) => Buffer.byteLength(JSON.stringify(o), 'utf8');

  // Quá 4 KB: bước 1 bỏ defs[].example
  if (byteLen(obj) > MAX_DETAIL_JSON_BYTES) {
    for (const d of obj.defs) delete d.example;
  }
  // Bước 2: cắt bớt defs từ cuối
  while (byteLen(obj) > MAX_DETAIL_JSON_BYTES && obj.defs.length > 0) {
    obj.defs.pop();
  }
  // Bước 3: cắt bớt alt từ cuối
  while (byteLen(obj) > MAX_DETAIL_JSON_BYTES && obj.alt.length > 0) {
    obj.alt.pop();
  }
  // Bước 4: cắt ngắn cowdi nếu vẫn vượt
  if (byteLen(obj) > MAX_DETAIL_JSON_BYTES && obj.cowdi) {
    obj.cowdi = {
      topicVi: obj.cowdi.topicVi.slice(0, 80),
      tip: obj.cowdi.tip.slice(0, 200),
      example: obj.cowdi.example.slice(0, 150),
      exampleVi: obj.cowdi.exampleVi.slice(0, 150),
    };
  }
  const jsonStr = JSON.stringify(obj);
  if (Buffer.byteLength(jsonStr, 'utf8') > MAX_DETAIL_JSON_BYTES) return null;
  return { obj, jsonStr };
}

function parseDetailColumn(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function ensureSavedWordsSchema(db = pool) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS user_saved_words (
      id                BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id           INT UNSIGNED    NOT NULL,
      word_id           VARCHAR(128)    NOT NULL,
      word              VARCHAR(128)    NOT NULL,
      phonetic          VARCHAR(128)    NOT NULL DEFAULT '',
      pos               VARCHAR(64)     NOT NULL DEFAULT '',
      meaning_vi        VARCHAR(500)    NOT NULL,
      context_sentence  TEXT            DEFAULT NULL,
      detail_json       JSON            NULL,
      source_domain     VARCHAR(191)    NOT NULL DEFAULT '',
      source_title      VARCHAR(255)    NOT NULL DEFAULT '',
      source_type       ENUM('extension', 'web') NOT NULL DEFAULT 'extension',
      lookup_count      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
      client_saved_at   DATETIME        NOT NULL,
      created_at        TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at        DATETIME        NOT NULL,
      UNIQUE KEY uq_saved_user_word (user_id, word_id),
      KEY idx_saved_user_updated (user_id, updated_at),
      CONSTRAINT fk_saved_words_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  try {
    await db.query('ALTER TABLE user_saved_words ADD COLUMN detail_json JSON NULL AFTER context_sentence');
  } catch (err) {
    if (err?.code !== 'ER_DUP_FIELDNAME' && err?.errno !== 1060) {
      // ignore if already exists or mock DB
    }
  }
}

export function normalizeWordId(raw) {
  return String(raw || '')
    .trim()
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function stripHtmlAndTrim(raw, maxLen) {
  return String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeDomain(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    if (s.includes('://')) {
      return new URL(s).hostname.toLowerCase().replace(/^www\./, '').slice(0, 191);
    }
  } catch {
    // ignore invalid URL
  }
  const host = s.toLowerCase().replace(/^www\./, '').split(/[/?#]/)[0];
  return /^[a-z0-9.\-]+$/.test(host) ? host.slice(0, 191) : '';
}

function toMySqlUtcDatetime(msOrIso) {
  let d = msOrIso ? new Date(msOrIso) : new Date();
  if (Number.isNaN(d.getTime())) d = new Date();
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function toIsoUtc(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  const s = String(val).trim();
  if (s.endsWith('Z')) return s;
  const parsed = new Date(s.replace(' ', 'T') + 'Z');
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function formatSavedWordRow(row) {
  return {
    wordId: row.word_id,
    word: row.word,
    phonetic: row.phonetic || '',
    pos: row.pos || '',
    meaningVi: row.meaning_vi || '',
    contextSentence: row.context_sentence || '',
    detail: parseDetailColumn(row.detail_json),
    sourceDomain: row.source_domain || '',
    sourceTitle: row.source_title || '',
    lookupCount: Number(row.lookup_count || 1),
    savedAt: toIsoUtc(row.client_saved_at),
    updatedAt: toIsoUtc(row.updated_at),
  };
}

/** Suy ra bản đồ trạng thái từ (new | learning | known | review) từ user_progress */
export function buildWordStatusMapFromProgress(progressRow, today = null) {
  const map = {};
  if (!progressRow) return map;

  // 0. Nguồn chuẩn: Sổ tay từ v3.2 (Đã nhớ → known, Có thể quên → review, Đã gặp → learning)
  //    để Cowdi Dict hiện CÙNG trạng thái với trang Sổ tay từ trên web.
  const nb = parseNotebook(progressRow.notebook);
  if (nb && nb.entries) {
    const day = today || localDayOf(Date.now(), DEFAULT_TIMEZONE);
    for (const [rawKey, raw] of Object.entries(nb.entries)) {
      const e = normalizeEntry(raw, day);
      const k = normalizeWordId(e?.word || rawKey);
      if (!e || !k) continue;
      if (isWordRemembered(e)) map[k] = 'known';
      else if (isWordMayForget(e, day)) map[k] = 'review';
      else map[k] = 'learning';
    }
  }

  // 1. Nguồn chính: word_progress (Flashcard v1.4)
  if (progressRow.word_progress) {
    try {
      const wp =
        typeof progressRow.word_progress === 'string'
          ? JSON.parse(progressRow.word_progress)
          : progressRow.word_progress;
      if (wp && typeof wp === 'object') {
        for (const [rawKey, p] of Object.entries(wp)) {
          const k = normalizeWordId(rawKey);
          if (!k || map[k] || !p || typeof p !== 'object') continue;
          if (p.wrongPending) map[k] = 'review';
          else if ((p.points || 0) >= 4) map[k] = 'known';
          else if ((p.points || 0) > 0) map[k] = 'learning';
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  // 2. Dự phòng từ srs_data (SM-2 trên ReviewPage)
  if (progressRow.srs_data) {
    try {
      const srs =
        typeof progressRow.srs_data === 'string'
          ? JSON.parse(progressRow.srs_data)
          : progressRow.srs_data;
      if (srs && typeof srs === 'object') {
        for (const [rawKey, c] of Object.entries(srs)) {
          const k = normalizeWordId(rawKey);
          if (!k || map[k] || !c || typeof c !== 'object') continue;
          if ((c.repetitions || 0) >= 3 && (c.interval || 0) >= 7) {
            map[k] = 'known';
          } else if ((c.repetitions || 0) > 0) {
            map[k] = 'learning';
          } else {
            map[k] = 'review';
          }
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  return map;
}

/** Bộ giới hạn tần suất theo userId trong bộ nhớ */
function createPerUserRateLimiter(maxPerMinute) {
  const buckets = new Map();
  return function rateLimitMiddleware(req, res, next) {
    const uid = req.user?.id || req.ip || 'anon';
    const now = Date.now();
    let entry = buckets.get(uid);
    if (!entry || now - entry.windowStart >= 60_000) {
      entry = { windowStart: now, count: 0 };
      buckets.set(uid, entry);
    }
    entry.count += 1;
    if (entry.count > maxPerMinute) {
      return res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Thao tác quá nhanh, vui lòng thử lại sau ít giây.',
      });
    }
    next();
  };
}

export function createDictSyncRouter({
  db = pool,
  authMiddleware = requireAuth,
} = {}) {
  const router = express.Router();
  const syncLimiter = createPerUserRateLimiter(20);
  const readLimiter = createPerUserRateLimiter(60);

  // ── POST /api/dict/sync — Đồng bộ vi sai (Delta Sync) & Upsert Sổ từ ──────
  router.post('/sync', authMiddleware, syncLimiter, async (req, res) => {
    try {
      const userId = req.user.id;
      const changes = req.body?.changes ?? [];
      const lastSyncAtRaw = req.body?.lastSyncAt || null;

      if (!Array.isArray(changes) || changes.length > MAX_SYNC_BATCH_SIZE) {
        return res.status(400).json({
          ok: false,
          code: 'INVALID_PAYLOAD',
          error: `Danh sách changes phải là mảng tối đa ${MAX_SYNC_BATCH_SIZE} mục.`,
        });
      }

      // Đếm số lượng hiện tại để kiểm soát trần 5.000 từ/user
      const [[countRow]] = await db.execute(
        'SELECT COUNT(*) AS cnt FROM user_saved_words WHERE user_id = ?',
        [userId]
      );
      let currentCount = Number(countRow?.cnt || 0);
      let limitReached = false;
      const seenForNotebook = [];
      const timeZone = String(req.headers['x-timezone'] || DEFAULT_TIMEZONE);

      for (const rawItem of changes) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const wordId = normalizeWordId(rawItem.wordId || rawItem.word);
        if (!wordId || wordId.length > 128 || !/[a-zA-Z]/.test(wordId)) continue;

        if (rawItem.deleted) {
          const [delRes] = await db.execute(
            'DELETE FROM user_saved_words WHERE user_id = ? AND word_id = ?',
            [userId, wordId]
          );
          if (delRes?.affectedRows > 0) {
            currentCount = Math.max(0, currentCount - delRes.affectedRows);
          }
          continue;
        }

        const meaningVi = stripHtmlAndTrim(rawItem.meaningVi, 500);
        if (!meaningVi) continue;

        const [[existing]] = await db.execute(
          'SELECT id FROM user_saved_words WHERE user_id = ? AND word_id = ?',
          [userId, wordId]
        );

        if (!existing && currentCount >= MAX_SAVED_WORDS_PER_USER) {
          limitReached = true;
          continue;
        }

        const word = stripHtmlAndTrim(rawItem.word || wordId, 128) || wordId;
        const phonetic = stripHtmlAndTrim(rawItem.phonetic, 128);
        const pos = stripHtmlAndTrim(rawItem.pos, 64);
        const contextSentence = stripHtmlAndTrim(rawItem.contextSentence, 600) || null;
        const cleanDetail = sanitizeDetailJson(rawItem.detail);
        const detailJson = cleanDetail ? cleanDetail.jsonStr : null;
        const sourceDomain = sanitizeDomain(rawItem.sourceDomain);
        const sourceTitle = stripHtmlAndTrim(rawItem.sourceTitle, 255);
        const sourceType = rawItem.sourceType === 'web' ? 'web' : 'extension';
        const lookupCount = Math.max(1, Math.min(9999, Number(rawItem.lookupCount) || 1));
        const clientSavedAt = toMySqlUtcDatetime(rawItem.savedAt);

        await db.execute(
          `INSERT INTO user_saved_words
             (user_id, word_id, word, phonetic, pos, meaning_vi, context_sentence, detail_json,
              source_domain, source_title, source_type, lookup_count, client_saved_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())
           ON DUPLICATE KEY UPDATE
             word = VALUES(word),
             phonetic = IF(VALUES(phonetic) <> '', VALUES(phonetic), phonetic),
             pos = IF(VALUES(pos) <> '', VALUES(pos), pos),
             meaning_vi = VALUES(meaning_vi),
             context_sentence = COALESCE(VALUES(context_sentence), context_sentence),
             detail_json = COALESCE(VALUES(detail_json), detail_json),
             source_domain = IF(VALUES(source_domain) <> '', VALUES(source_domain), source_domain),
             source_title = IF(VALUES(source_title) <> '', VALUES(source_title), source_title),
             lookup_count = GREATEST(lookup_count, VALUES(lookup_count)),
             updated_at = UTC_TIMESTAMP()`,
          [
            userId,
            wordId,
            word,
            phonetic,
            pos,
            meaningVi,
            contextSentence,
            detailJson,
            sourceDomain,
            sourceTitle,
            sourceType,
            lookupCount,
            clientSavedAt,
          ]
        );

        if (!existing) currentCount += 1;
        seenForNotebook.push({ word, meaningVi, pos, seenAt: rawItem.updatedAt ?? rawItem.savedAt });
      }

      // Ghi lần gặp vào Sổ tay từ ngay khi tra trên web (không cần mở trang /notebook).
      // Lỗi ở bước này không được làm hỏng đồng bộ sổ từ của Cowdi Dict.
      try {
        await updateNotebookFromDict(db, userId, seenForNotebook, timeZone);
      } catch (nbErr) {
        console.warn('dict/sync → notebook skipped:', nbErr?.message || nbErr);
      }

      if (limitReached && changes.some((c) => !c?.deleted)) {
        return res.status(409).json({
          ok: false,
          code: 'SAVED_LIMIT_REACHED',
          totalSaved: currentCount,
          limit: MAX_SAVED_WORDS_PER_USER,
          error: `Sổ từ đã đầy (${MAX_SAVED_WORDS_PER_USER}/${MAX_SAVED_WORDS_PER_USER}), hãy ôn và dọn bớt các từ đã thuộc.`,
        });
      }

      // Truy vấn Delta Sync theo lastSyncAt (hoặc toàn bộ nếu đồng bộ lần đầu)
      let rows;
      if (lastSyncAtRaw && !Number.isNaN(new Date(lastSyncAtRaw).getTime())) {
        const sinceSql = toMySqlUtcDatetime(lastSyncAtRaw);
        [rows] = await db.execute(
          `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence, detail_json,
                  source_domain, source_title, lookup_count, client_saved_at, updated_at
             FROM user_saved_words
            WHERE user_id = ? AND updated_at >= ?
            ORDER BY updated_at DESC
            LIMIT 5000`,
          [userId, sinceSql]
        );
      } else {
        [rows] = await db.execute(
          `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence, detail_json,
                  source_domain, source_title, lookup_count, client_saved_at, updated_at
             FROM user_saved_words
            WHERE user_id = ?
            ORDER BY updated_at DESC
            LIMIT 5000`,
          [userId]
        );
      }

      // Đọc tiến độ từ vựng từ user_progress để trả về wordStatusMap
      let wordStatusMap = {};
      try {
        const [[progRow]] = await db.execute(
          'SELECT word_progress, srs_data, notebook FROM user_progress WHERE user_id = ?',
          [userId]
        );
        wordStatusMap = buildWordStatusMapFromProgress(progRow);
      } catch {
        // cột word_progress có thể chưa migrate trên môi trường rất cũ -> an toàn bỏ qua
      }

      return res.json({
        ok: true,
        serverTime: new Date().toISOString(),
        totalSaved: currentCount,
        limit: MAX_SAVED_WORDS_PER_USER,
        items: (rows || []).map(formatSavedWordRow),
        wordStatusMap,
      });
    } catch (err) {
      console.error('POST /api/dict/sync error:', err);
      return res.status(500).json({ ok: false, error: 'Lỗi đồng bộ sổ từ.' });
    }
  });

  // ── POST /api/dict/saved — Lưu / cập nhật 1 từ kèm detail_json (§5) ───────
  router.post('/saved', authMiddleware, syncLimiter, async (req, res) => {
    try {
      const userId = req.user.id;
      const rawItem = req.body || {};
      const wordId = normalizeWordId(rawItem.wordId || rawItem.word);
      const meaningVi = stripHtmlAndTrim(rawItem.meaningVi, 500);
      if (!wordId || wordId.length > 128 || !/[a-zA-Z]/.test(wordId) || !meaningVi) {
        return res.status(400).json({ ok: false, code: 'INVALID_PAYLOAD', error: 'Thiếu từ hoặc nghĩa tiếng Việt.' });
      }
      const word = stripHtmlAndTrim(rawItem.word || wordId, 128) || wordId;
      const phonetic = stripHtmlAndTrim(rawItem.phonetic, 128);
      const pos = stripHtmlAndTrim(rawItem.pos, 64);
      const contextSentence = stripHtmlAndTrim(rawItem.contextSentence, 600) || null;
      const cleanDetail = sanitizeDetailJson(rawItem.detail);
      const detailJson = cleanDetail ? cleanDetail.jsonStr : null;
      const sourceDomain = sanitizeDomain(rawItem.sourceDomain);
      const sourceTitle = stripHtmlAndTrim(rawItem.sourceTitle, 255);
      const sourceType = rawItem.sourceType === 'web' ? 'web' : 'extension';
      const lookupCount = Math.max(1, Math.min(9999, Number(rawItem.lookupCount) || 1));
      const clientSavedAt = toMySqlUtcDatetime(rawItem.savedAt);

      await db.execute(
        `INSERT INTO user_saved_words
           (user_id, word_id, word, phonetic, pos, meaning_vi, context_sentence, detail_json,
            source_domain, source_title, source_type, lookup_count, client_saved_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE
           word = VALUES(word),
           phonetic = IF(VALUES(phonetic) <> '', VALUES(phonetic), phonetic),
           pos = IF(VALUES(pos) <> '', VALUES(pos), pos),
           meaning_vi = VALUES(meaning_vi),
           context_sentence = COALESCE(VALUES(context_sentence), context_sentence),
           detail_json = COALESCE(VALUES(detail_json), detail_json),
           source_domain = IF(VALUES(source_domain) <> '', VALUES(source_domain), source_domain),
           source_title = IF(VALUES(source_title) <> '', VALUES(source_title), source_title),
           lookup_count = GREATEST(lookup_count, VALUES(lookup_count)),
           updated_at = UTC_TIMESTAMP()`,
        [
          userId, wordId, word, phonetic, pos, meaningVi, contextSentence, detailJson,
          sourceDomain, sourceTitle, sourceType, lookupCount, clientSavedAt,
        ]
      );

      try {
        const timeZone = String(req.headers['x-timezone'] || DEFAULT_TIMEZONE);
        await updateNotebookFromDict(db, userId, [{ word, meaningVi, pos, seenAt: rawItem.updatedAt ?? rawItem.savedAt }], timeZone);
      } catch { /* ignore */ }

      return res.json({ ok: true, wordId, detail: cleanDetail ? cleanDetail.obj : null });
    } catch (err) {
      console.error('POST /api/dict/saved error:', err);
      return res.status(500).json({ ok: false, error: 'Lỗi lưu từ.' });
    }
  });

  // ── GET /api/dict/saved — Lấy danh sách sổ từ cho Extension & ReviewPage ──
  router.get('/saved', authMiddleware, readLimiter, async (req, res) => {
    try {
      const userId = req.user.id;
      const limit = Math.max(1, Math.min(500, Number(req.query.limit) || 100));
      const offset = Math.max(0, Number(req.query.offset) || 0);

      const [[countRow]] = await db.execute(
        'SELECT COUNT(*) AS cnt FROM user_saved_words WHERE user_id = ?',
        [userId]
      );
      const [rows] = await db.query(
        `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence, detail_json,
                source_domain, source_title, lookup_count, client_saved_at, updated_at
           FROM user_saved_words
          WHERE user_id = ?
          ORDER BY updated_at DESC
          LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
        [userId]
      );

      return res.json({
        ok: true,
        total: Number(countRow?.cnt || 0),
        limit,
        offset,
        items: (rows || []).map(formatSavedWordRow),
      });
    } catch (err) {
      console.error('GET /api/dict/saved error:', err);
      return res.status(500).json({ ok: false, error: 'Lỗi tải sổ từ đã lưu.' });
    }
  });

  // ── DELETE /api/dict/saved/:wordId — Xoá 1 từ khỏi sổ từ ──────────────────
  router.delete('/saved/:wordId', authMiddleware, readLimiter, async (req, res) => {
    try {
      const userId = req.user.id;
      const wordId = normalizeWordId(req.params.wordId);
      if (!wordId) {
        return res.status(400).json({ ok: false, code: 'INVALID_PAYLOAD', error: 'Từ không hợp lệ.' });
      }
      const [result] = await db.execute(
        'DELETE FROM user_saved_words WHERE user_id = ? AND word_id = ?',
        [userId, wordId]
      );
      return res.json({ ok: true, deleted: Number(result?.affectedRows || 0) });
    } catch (err) {
      console.error('DELETE /api/dict/saved/:wordId error:', err);
      return res.status(500).json({ ok: false, error: 'Lỗi xoá từ đã lưu.' });
    }
  });

  return router;
}

export default createDictSyncRouter();
