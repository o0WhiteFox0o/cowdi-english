import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import passport from '../config/passport.js';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { disconnectUserSockets } from '../realtime/index.js';
import {
  sanitizeInviteCode,
  generateOAuthNonce,
  encodeOAuthState,
  verifyOAuthState,
} from '../utils/oauth-invite-state.js';

const router = express.Router();
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';
const EXCHANGE_CODE_TTL_MS = 30 * 1000;

// In-memory one-time exchange codes (code -> { token, user, invite, expiresAt })
const _exchangeCodes = new Map();

function pruneExchangeCodes(now = Date.now()) {
  for (const [k, entry] of _exchangeCodes.entries()) {
    if (!entry || entry.expiresAt <= now) {
      _exchangeCodes.delete(k);
    }
  }
}

export function createExchangeCode({ token, user, invite = null }) {
  const now = Date.now();
  if (_exchangeCodes.size > 100) pruneExchangeCodes(now);
  const code = crypto.randomBytes(24).toString('base64url');
  _exchangeCodes.set(code, {
    token,
    user,
    invite: invite || null,
    expiresAt: now + EXCHANGE_CODE_TTL_MS,
  });
  return code;
}

export function consumeExchangeCode(rawCode, now = Date.now()) {
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!code || !_exchangeCodes.has(code)) return null;
  const entry = _exchangeCodes.get(code);
  _exchangeCodes.delete(code); // Single-use: xóa ngay dù hết hạn
  if (!entry || entry.expiresAt <= now) return null;
  return entry;
}

function buildJwtForUser(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      is_admin: user.is_admin ? 1 : 0,
      tv: Number(user.token_version ?? 1),
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// ── Bước 1: Redirect người dùng tới Google ──────────────────────────────────
router.get('/google', (req, res, next) => {
  const nonce = generateOAuthNonce();
  const state = encodeOAuthState(req.query.invite, nonce);
  if (req.session) {
    req.session.oauthNonce = nonce;
    req.session.save(() => {
      passport.authenticate('google', {
        scope: ['profile', 'email'],
        prompt: 'select_account',
        state,
      })(req, res, next);
    });
    return;
  }
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
    state,
  })(req, res, next);
});

// ── Bước 2: Google redirect về đây sau khi user đồng ý ──────────────────────
router.get(
  '/google/callback',
  (req, res, next) => {
    const expectedNonce = req.session?.oauthNonce || null;
    if (req.session) delete req.session.oauthNonce;
    const verified = verifyOAuthState(req.query.state, expectedNonce);
    if (!verified.valid) {
      return res.redirect(`${FRONTEND}/?login=failed`);
    }
    req.verifiedOAuthInvite = verified.invite;
    next();
  },
  passport.authenticate('google', { session: false, failureRedirect: `${FRONTEND}/?login=failed` }),
  (req, res) => {
    const token = buildJwtForUser(req.user);
    const invite = req.verifiedOAuthInvite || null;
    const code = createExchangeCode({
      token,
      user: {
        id: req.user.id,
        email: req.user.email,
        display_name: req.user.display_name,
        avatar_url: req.user.avatar_url,
        is_admin: req.user.is_admin ? 1 : 0,
      },
      invite,
    });
    const inviteParam = invite ? `&invite=${invite}` : '';
    res.redirect(`${FRONTEND}/auth-callback?code=${encodeURIComponent(code)}${inviteParam}`);
  }
);

// ── Bước 3: Đổi mã một lần lấy JWT (JWT không nằm trên URL redirect) ───────
router.post('/exchange', (req, res) => {
  const entry = consumeExchangeCode(req.body?.code);
  if (!entry) {
    return res.status(401).json({ error: 'Mã đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
  res.json({
    token: entry.token,
    user: entry.user,
    invite: entry.invite || null,
  });
});

// ── Đăng xuất: tăng token_version trong DB + ngắt toàn bộ Socket.IO ────────
router.post('/logout', requireAuth, async (req, res) => {
  try {
    await pool.execute(
      'UPDATE users SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?',
      [req.user.id]
    );
    disconnectUserSockets(req.user.id);
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /auth/logout error:', err);
    res.status(500).json({ error: 'Không thể thu hồi phiên đăng nhập.' });
  }
});

// ── Kiểm tra session (tuỳ chọn – debug) ─────────────────────────────────────
router.get('/status', requireAuth, (req, res) => {
  res.json({ loggedIn: true, user: req.user });
});

// ── Dev-only login (CHỈ bật khi NODE_ENV !== 'production' && ENABLE_DEV_LOGIN === 'true') ──
if (process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEV_LOGIN === 'true') {
  router.get('/dev-login', async (req, res) => {
    const host = req.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return res.status(403).json({ error: 'Chỉ cho phép đăng nhập thử ở localhost.' });
    }
    const role = req.query.role === 'user' ? 'user' : 'admin';
    const isAdminFlag = role === 'admin' ? 1 : 0;
    const email = role === 'admin' ? 'admin@cowdi.local' : 'learner@cowdi.local';
    const googleSub = role === 'admin' ? 'dev_admin_1' : 'dev_learner_1';
    const displayName = role === 'admin' ? 'Quản trị viên (Dev)' : 'Học viên (Dev)';

    try {
      await pool.execute(
        `INSERT INTO users (google_sub, email, display_name, is_admin)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE display_name = VALUES(display_name), is_admin = VALUES(is_admin)`,
        [googleSub, email, displayName, isAdminFlag]
      );
      const [[user]] = await pool.execute(
        'SELECT id, email, display_name, avatar_url, is_admin, token_version FROM users WHERE email = ?',
        [email]
      );
      await pool.execute('INSERT IGNORE INTO user_progress (user_id) VALUES (?)', [user.id]);

      const token = buildJwtForUser(user);
      const invite = sanitizeInviteCode(req.query.invite);
      const code = createExchangeCode({
        token,
        user: {
          id: user.id,
          email: user.email,
          display_name: user.display_name,
          avatar_url: user.avatar_url,
          is_admin: user.is_admin ? 1 : 0,
        },
        invite,
      });

      res.redirect(`${FRONTEND}/auth-callback?code=${encodeURIComponent(code)}${invite ? `&invite=${invite}` : ''}`);
    } catch (err) {
      console.error('GET /auth/dev-login error:', err);
      res.status(500).json({ error: 'Lỗi đăng nhập dev.' });
    }
  });
}

export default router;
