// server/routes/dictSync.js
// Cụm API đồng bộ Sổ từ Cowdi Dict (SDD-COWDI-DICT v1.0, §5 & §6)
// Tuân thủ Kinh tế v2: tuyệt đối KHÔNG cộng Sữa/XP/Gem hay gọi postLedger() từ đây.

import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

export const MAX_SAVED_WORDS_PER_USER = 5000;
export const MAX_SYNC_BATCH_SIZE = 100;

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
    sourceDomain: row.source_domain || '',
    sourceTitle: row.source_title || '',
    lookupCount: Number(row.lookup_count || 1),
    savedAt: toIsoUtc(row.client_saved_at),
    updatedAt: toIsoUtc(row.updated_at),
  };
}

/** Suy ra bản đồ trạng thái từ (new | learning | known | review) từ user_progress */
export function buildWordStatusMapFromProgress(progressRow) {
  const map = {};
  if (!progressRow) return map;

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
          if (!k || !p || typeof p !== 'object') continue;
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
        const sourceDomain = sanitizeDomain(rawItem.sourceDomain);
        const sourceTitle = stripHtmlAndTrim(rawItem.sourceTitle, 255);
        const sourceType = rawItem.sourceType === 'web' ? 'web' : 'extension';
        const lookupCount = Math.max(1, Math.min(9999, Number(rawItem.lookupCount) || 1));
        const clientSavedAt = toMySqlUtcDatetime(rawItem.savedAt);

        await db.execute(
          `INSERT INTO user_saved_words
             (user_id, word_id, word, phonetic, pos, meaning_vi, context_sentence,
              source_domain, source_title, source_type, lookup_count, client_saved_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())
           ON DUPLICATE KEY UPDATE
             word = VALUES(word),
             phonetic = IF(VALUES(phonetic) <> '', VALUES(phonetic), phonetic),
             pos = IF(VALUES(pos) <> '', VALUES(pos), pos),
             meaning_vi = VALUES(meaning_vi),
             context_sentence = COALESCE(VALUES(context_sentence), context_sentence),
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
            sourceDomain,
            sourceTitle,
            sourceType,
            lookupCount,
            clientSavedAt,
          ]
        );

        if (!existing) currentCount += 1;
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
          `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence,
                  source_domain, source_title, lookup_count, client_saved_at, updated_at
             FROM user_saved_words
            WHERE user_id = ? AND updated_at >= ?
            ORDER BY updated_at DESC
            LIMIT 5000`,
          [userId, sinceSql]
        );
      } else {
        [rows] = await db.execute(
          `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence,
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
          'SELECT word_progress, srs_data FROM user_progress WHERE user_id = ?',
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
        `SELECT word_id, word, phonetic, pos, meaning_vi, context_sentence,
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
