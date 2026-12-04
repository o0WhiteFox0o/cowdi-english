import '../config/env.js';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';
import { STAFF_ONLY_FEATURES, canUseFeature } from '../../shared/feature-flags.js';

let _tokenVersionEnsured = false;

/**
 * Đảm bảo bảng users có cột token_version (idempotent, MySQL 5.6+).
 * Giúp server không bị 503 khi vừa kéo code mà chưa kịp chạy migration tay.
 */
export async function ensureUsersTokenVersionSchema(db = pool) {
  if (_tokenVersionEnsured && db === pool) return;
  try {
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'users'
          AND COLUMN_NAME = 'token_version'`
    );
    if (Array.isArray(cols) && cols.length === 0) {
      await db.execute('ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 1');
    }
    if (db === pool) _tokenVersionEnsured = true;
  } catch (err) {
    if (db === pool) {
      console.warn('[auth] ensureUsersTokenVersionSchema warning:', err.message);
    }
  }
}

/**
 * Tạo middleware xác thực JWT từ header Authorization: Bearer <token>.
 * Kiểm tra thêm `token_version` (claim `tv`) trong DB để thu hồi phiên tức thì.
 */
export function createRequireAuth({ onHeartbeat = _runHeartbeat, db = pool } = {}) {
  return async function requireAuthMiddleware(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token không hợp lệ hoặc thiếu.' });
    }

    const token = authHeader.slice(7);
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Token hết hạn hoặc không hợp lệ.' });
    }

    if (!payload?.id) {
      return res.status(401).json({ error: 'Token không hợp lệ.' });
    }

    // Kiểm tra token_version từ DB để thu hồi phiên khi logout / đổi quyền
    if (db && typeof db.execute === 'function') {
      try {
        let row = null;
        try {
          const [[r]] = await db.execute(
            'SELECT token_version, is_admin FROM users WHERE id = ?',
            [payload.id]
          );
          row = r || null;
        } catch (colErr) {
          if (colErr?.code === 'ER_BAD_FIELD_ERROR' || String(colErr?.message || '').includes('token_version')) {
            await ensureUsersTokenVersionSchema(db);
            const [[r2]] = await db.execute(
              'SELECT is_admin FROM users WHERE id = ?',
              [payload.id]
            );
            row = r2 ? { ...r2, token_version: 1 } : null;
          } else {
            throw colErr;
          }
        }
        if (!row) {
          return res.status(401).json({ error: 'Tài khoản không còn tồn tại.' });
        }
        const dbVersion = Number(row.token_version ?? 1);
        const tokenVersion = payload.tv !== undefined ? Number(payload.tv) : 1;
        if (process.env.NODE_ENV === 'production' && payload.tv === undefined) {
          return res.status(401).json({ error: 'Phiên đăng nhập cũ không còn hợp lệ.' });
        }
        if (tokenVersion !== dbVersion) {
          return res.status(401).json({ error: 'Phiên đăng nhập đã bị thu hồi.' });
        }
        req.user = {
          ...payload,
          is_admin: row.is_admin ? 1 : 0,
          isAdmin: Boolean(row.is_admin),
        };
      } catch (err) {
        console.error('requireAuth session check error:', err.message);
        return res.status(503).json({ error: 'Không thể xác thực phiên đăng nhập.' });
      }
    } else {
      req.user = payload;
    }

    if (onHeartbeat) onHeartbeat(payload.id);
    next();
  };
}

export const requireAuth = createRequireAuth();

/**
 * Tạo middleware chỉ cho phép admin (chạy SAU requireAuth).
 * Đọc lại is_admin từ DB để tránh JWT cũ bị stale.
 */
export function createRequireAdmin(db = pool) {
  return async function requireAdminMiddleware(req, res, next) {
    if (!req.user?.id) return res.status(401).json({ error: 'Chưa xác thực.' });
    try {
      const [[row]] = await db.execute(
        'SELECT is_admin FROM users WHERE id = ?',
        [req.user.id]
      );
      if (!row || !row.is_admin) {
        return res.status(403).json({ error: 'Không có quyền truy cập.' });
      }
      req.user.is_admin = 1;
      req.user.isAdmin = true;
      next();
    } catch (err) {
      console.error('requireAdmin error:', err);
      res.status(500).json({ error: 'Lỗi kiểm tra quyền.' });
    }
  };
}

export const requireAdmin = createRequireAdmin(pool);

/**
 * Fail-closed Staff Feature Gate (Luật 1 — STD-v1.2).
 * Nếu `feature` không nằm trong `STAFF_ONLY_FEATURES` → luôn trả 403.
 * Nếu cờ đang bật khóa → đọc động `is_admin` từ DB cho mỗi request.
 */
export function createRequireFeature(feature, db = pool) {
  return async function requireFeatureMiddleware(req, res, next) {
    if (typeof feature !== 'string' || !Object.prototype.hasOwnProperty.call(STAFF_ONLY_FEATURES, feature)) {
      return res.status(403).json({ error: 'feature_locked', messageVi: 'Tính năng hiện không khả dụng.' });
    }
    if (!STAFF_ONLY_FEATURES[feature]) {
      return next();
    }
    if (!req.user?.id) {
      return res.status(401).json({ error: 'Chưa xác thực.' });
    }
    try {
      const [[row]] = await db.execute(
        'SELECT is_admin FROM users WHERE id = ?',
        [req.user.id]
      );
      if (!canUseFeature(feature, row)) {
        return res.status(403).json({
          error: 'feature_locked',
          feature,
          messageVi: 'Tính năng đấu trực tiếp đang tạm khóa để bảo trì.',
        });
      }
      req.user.is_admin = 1;
      req.user.isAdmin = true;
      next();
    } catch (err) {
      console.error('requireFeature error:', err.message);
      return res.status(503).json({ error: 'feature_locked', messageVi: 'Không thể kiểm tra quyền tính năng.' });
    }
  };
}

export function requireFeature(feature, db = pool) {
  return createRequireFeature(feature, db);
}

// In-memory throttle: { userId: lastTimestamp }
const _hbCache = new Map();
const HB_INTERVAL_MS = 5 * 60 * 1000; // 5 phút

function _runHeartbeat(uid) {
  if (!uid) return;
  const now = Date.now();
  const last = _hbCache.get(uid) || 0;
  if (now - last < HB_INTERVAL_MS) return;
  _hbCache.set(uid, now);
  Promise.all([
    pool.execute('UPDATE users SET last_seen_at = NOW() WHERE id = ?', [uid]),
    pool.execute(
      `INSERT INTO daily_traffic (user_id, date, hits, last_hit_at)
         VALUES (?, CURDATE(), 1, NOW())
       ON DUPLICATE KEY UPDATE hits = hits + 1, last_hit_at = NOW()`,
      [uid]
    ),
  ]).catch(err => console.error('heartbeat error:', err.message));
}

/**
 * (Tuỳ chọn) Express middleware dùng cho route riêng ngoài requireAuth.
 */
export function heartbeat(req, _res, next) {
  _runHeartbeat(req.user?.id);
  next();
}
