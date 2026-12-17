/**
 * Quản lý lượt học trên server (`lesson_attempts`) — U3 §3.3.
 * Mục tiêu: cùng tài khoản + cùng bài + cùng lượt học = cùng 6 màn, cùng tiến độ trên mọi máy.
 * Tương thích MySQL 5.5+ (RK-005): chỉ dùng DATETIME NULL + NOW(), lưu JSON dưới dạng TEXT.
 */

import { buildAttemptSeed } from '../../shared/seededRandom.js';

const ensuredPools = new WeakSet();

const CREATE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS lesson_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  lesson_id VARCHAR(120) NOT NULL,
  attempt_no INT NOT NULL DEFAULT 1,
  seed BIGINT UNSIGNED NOT NULL,
  mix_json TEXT NOT NULL,
  current_index INT NOT NULL DEFAULT 0,
  results_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  created_at DATETIME NULL,
  updated_at DATETIME NULL,
  INDEX idx_la_user_lesson_status (user_id, lesson_id, status),
  INDEX idx_la_user_lesson_no (user_id, lesson_id, attempt_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
`;

export async function ensureLessonAttemptsTable(pool) {
  if (ensuredPools.has(pool)) return;
  await pool.query(CREATE_TABLE_SQL);
  ensuredPools.add(pool);
}

function safeParseJson(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function serializeAttemptRow(row) {
  if (!row) return null;
  return {
    attemptId: Number(row.id),
    lessonId: row.lesson_id,
    attemptNo: Number(row.attempt_no) || 1,
    seed: Number(row.seed) >>> 0,
    mix: safeParseJson(row.mix_json, null),
    currentIndex: Math.max(0, Number(row.current_index) || 0),
    results: safeParseJson(row.results_json, []),
    status: row.status || 'open',
    updatedAt: row.updated_at || null,
  };
}

/**
 * Lấy lượt học đang mở hoặc tạo lượt mới cho (userId, lessonId).
 * - Nếu `fresh !== true` và đang có lượt `status = 'open'` → trả nguyên lượt đó (server thắng).
 * - Nếu `fresh === true` → đánh dấu lượt mở cũ là `'abandoned'`, tạo lượt mới `attempt_no + 1`.
 */
export async function getOrCreateLessonAttempt(pool, {
  userId,
  lessonId,
  fresh = false,
  seed = null,
  mix = null,
}) {
  if (!userId || !lessonId) {
    const err = new Error('Thiếu userId hoặc lessonId.');
    err.status = 400;
    throw err;
  }
  await ensureLessonAttemptsTable(pool);

  if (!fresh) {
    const [openRows] = await pool.query(
      `SELECT id, lesson_id, attempt_no, seed, mix_json, current_index, results_json, status, updated_at
       FROM lesson_attempts
       WHERE user_id = ? AND lesson_id = ? AND status = 'open'
       ORDER BY id DESC LIMIT 1`,
      [userId, lessonId],
    );
    if (openRows.length > 0) {
      return serializeAttemptRow(openRows[0]);
    }
  } else {
    await pool.query(
      `UPDATE lesson_attempts
       SET status = 'abandoned', updated_at = NOW()
       WHERE user_id = ? AND lesson_id = ? AND status = 'open'`,
      [userId, lessonId],
    );
  }

  const [maxRows] = await pool.query(
    `SELECT COALESCE(MAX(attempt_no), 0) AS max_no
     FROM lesson_attempts
     WHERE user_id = ? AND lesson_id = ?`,
    [userId, lessonId],
  );
  const nextAttemptNo = (Number(maxRows?.[0]?.max_no) || 0) + 1;

  // Nếu client chưa gửi mix hợp lệ thì trả về thông tin attemptNo + seed để client trộn ổn định rồi gửi lại
  const resolvedSeed =
    typeof seed === 'number' && Number.isFinite(seed) && seed >= 0
      ? (seed >>> 0)
      : buildAttemptSeed(lessonId, nextAttemptNo);

  if (!mix || !Array.isArray(mix.screens) || mix.screens.length === 0) {
    return {
      attemptId: null,
      lessonId,
      attemptNo: nextAttemptNo,
      seed: resolvedSeed,
      mix: null,
      currentIndex: 0,
      results: [],
      status: 'pending_mix',
    };
  }

  const mixJson = JSON.stringify({
    screens: mix.screens,
    order: Array.isArray(mix.order) ? mix.order : mix.screens.map((s) => s.slot),
    skipped: Array.isArray(mix.skipped) ? mix.skipped : [],
  });

  const [insertRes] = await pool.query(
    `INSERT INTO lesson_attempts
      (user_id, lesson_id, attempt_no, seed, mix_json, current_index, results_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, '[]', 'open', NOW(), NOW())`,
    [userId, lessonId, nextAttemptNo, resolvedSeed, mixJson],
  );

  return {
    attemptId: Number(insertRes.insertId),
    lessonId,
    attemptNo: nextAttemptNo,
    seed: resolvedSeed,
    mix: safeParseJson(mixJson, mix),
    currentIndex: 0,
    results: [],
    status: 'open',
  };
}

const VALID_ATTEMPT_STATUSES = new Set(['open', 'completed', 'abandoned']);

/**
 * Cập nhật tiến độ màn hiện tại (`currentIndex`, `results`, `status`) sau khi xong mỗi màn.
 */
export async function updateLessonAttempt(pool, {
  userId,
  attemptId,
  currentIndex,
  results,
  status,
}) {
  const idNum = Number(attemptId);
  if (!userId || !Number.isFinite(idNum) || idNum <= 0) {
    const err = new Error('attemptId không hợp lệ.');
    err.status = 400;
    throw err;
  }
  await ensureLessonAttemptsTable(pool);

  const [rows] = await pool.query(
    `SELECT id, user_id, lesson_id, attempt_no, seed, mix_json, current_index, results_json, status
     FROM lesson_attempts
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [idNum, userId],
  );
  if (rows.length === 0) {
    const err = new Error('Không tìm thấy lượt học.');
    err.status = 404;
    throw err;
  }

  const cur = rows[0];
  const nextIndex =
    typeof currentIndex === 'number' && Number.isFinite(currentIndex) && currentIndex >= 0
      ? Math.floor(currentIndex)
      : Number(cur.current_index) || 0;
  const nextResultsJson = Array.isArray(results)
    ? JSON.stringify(results)
    : (cur.results_json || '[]');
  const nextStatus = VALID_ATTEMPT_STATUSES.has(status) ? status : (cur.status || 'open');

  await pool.query(
    `UPDATE lesson_attempts
     SET current_index = ?, results_json = ?, status = ?, updated_at = NOW()
     WHERE id = ? AND user_id = ?`,
    [nextIndex, nextResultsJson, nextStatus, idNum, userId],
  );

  return {
    attemptId: idNum,
    lessonId: cur.lesson_id,
    attemptNo: Number(cur.attempt_no) || 1,
    seed: Number(cur.seed) >>> 0,
    mix: safeParseJson(cur.mix_json, null),
    currentIndex: nextIndex,
    results: safeParseJson(nextResultsJson, []),
    status: nextStatus,
  };
}

/**
 * Lấy lượt học đã hoàn thành gần nhất cho (userId, lessonId) — dùng cho U4 (dải 6 ô trên Lộ trình).
 */
export async function getLatestCompletedAttempt(pool, { userId, lessonId }) {
  if (!userId || !lessonId) return null;
  await ensureLessonAttemptsTable(pool);

  const [rows] = await pool.query(
    `SELECT id, lesson_id, attempt_no, seed, mix_json, current_index, results_json, status, updated_at
     FROM lesson_attempts
     WHERE user_id = ? AND lesson_id = ? AND status = 'completed'
     ORDER BY id DESC LIMIT 1`,
    [userId, lessonId],
  );
  return rows.length > 0 ? serializeAttemptRow(rows[0]) : null;
}
