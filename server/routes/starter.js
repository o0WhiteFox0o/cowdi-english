// ============================================================
// Cowdi English — Starter Pet API (GEMINI-INVITE-STARTER-FIX v1.0 §3.2)
// Server giữ trạng thái "chờ chọn pet khởi đầu" thay cho client/localStorage.
// Mount tại /api/starter
// ============================================================

import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { ensureInviteClaimsSchema, getStarterStatus } from '../utils/invite-claims.js';
import { chooseInviteStarter, grantDefaultStarter } from '../utils/gacha-manager.js';

export function createStarterRouter({
  db = pool,
  authMiddleware = requireAuth,
  ensureSchema = ensureInviteClaimsSchema,
} = {}) {
  const router = express.Router();
  const schemaReady = async () => {
    try { await ensureSchema(db); } catch (err) {
      console.warn('[starter] ensureInviteClaimsSchema warning:', err.message);
    }
  };

  // GET /api/starter/status → { hasPet, eligible, pendingInvite, choiceMade, claimCode }
  router.get('/status', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      res.json(await getStarterStatus(req.user.id, { db }));
    } catch (err) {
      console.error('GET /api/starter/status error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // POST /api/starter/choose { choice: 'cowdi' | 'pull' } — idempotent
  router.post('/choose', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const result = await chooseInviteStarter({ userId: req.user.id, choice: req.body?.choice, db });
      if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
      if (!result.already) {
        db.execute(
          `INSERT INTO app_events (user_id, name, props) VALUES (?, 'starter_chosen', ?)`,
          [req.user.id, JSON.stringify({ choice: result.starter?.choice, speciesId: result.starter?.speciesId })]
        ).catch(() => {});
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/starter/choose error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  // POST /api/starter/default — Cowdi cho người tự đăng ký (D3), idempotent
  router.post('/default', authMiddleware, async (req, res) => {
    try {
      await schemaReady();
      const result = await grantDefaultStarter({ userId: req.user.id, db });
      if (!result.ok) {
        return res.status(result.status || 400).json({ error: result.error, pendingInvite: result.pendingInvite || null });
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/starter/default error:', err);
      res.status(500).json({ error: 'Lỗi server.' });
    }
  });

  return router;
}

export default createStarterRouter();
