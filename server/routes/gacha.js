// ============================================================
// Cowdi English — Gacha API Routes (GĐ6–GĐ7 · D5, D7)
// ============================================================

import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import {
  getGachaInfo,
  buyGachaTicket,
  pullStandardGacha,
  claimBannerEventReward,
} from '../utils/gacha-manager.js';
import { getGiftCardSummary } from '../utils/gift-cards.js';

export function createGachaRouter({ db = pool, authMiddleware = requireAuth } = {}) {
  const router = express.Router();

  // GET /api/gacha/info
  router.get('/info', authMiddleware, async (req, res) => {
    try {
      const info = await getGachaInfo(req.user.id, db);
      res.json(info);
    } catch (err) {
      console.error('GET /api/gacha/info error:', err);
      res.status(500).json({ error: 'Không tải được thông tin Gacha.' });
    }
  });

  // POST /api/gacha/buy-ticket (count: 1 | 10, 50 Gem/vé, không giảm giá)
  router.post('/buy-ticket', authMiddleware, async (req, res) => {
    try {
      const count = req.body?.count !== undefined ? Number(req.body.count) : 1;
      const result = await buyGachaTicket(req.user.id, db, { count });
      if (!result.ok) {
        return res.status(result.status || 400).json({ error: result.error, wallet: result.wallet });
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/gacha/buy-ticket error:', err);
      res.status(500).json({ error: 'Không mua được vé Gacha.' });
    }
  });

  // POST /api/gacha/pull (count: 1 | 10 -> quay bể thường 67/22/8/3 kèm bảo hiểm 60/10)
  router.post('/pull', authMiddleware, async (req, res) => {
    try {
      const count = req.body?.count !== undefined ? Number(req.body.count) : 1;
      const result = await pullStandardGacha(req.user.id, db, { count });
      if (!result.ok) {
        return res.status(result.status || 400).json({ error: result.error, wallet: result.wallet });
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/gacha/pull error:', err);
      res.status(500).json({ error: 'Lỗi khi quay Gacha.' });
    }
  });

  // GET /api/gacha/gift-cards
  router.get('/gift-cards', authMiddleware, async (req, res) => {
    try {
      const summary = await getGiftCardSummary(req.user.id, db);
      res.json(summary);
    } catch (err) {
      console.error('GET /api/gacha/gift-cards error:', err);
      res.status(500).json({ error: 'Không tải được danh sách thẻ tặng pet.' });
    }
  });

  // POST /api/gacha/banner/claim (nhận thưởng nhiệm vụ 15 bài banner hoặc lấy lại Cowdi)
  router.post('/banner/claim', authMiddleware, async (req, res) => {
    try {
      const target = req.body?.target === 'banner' ? 'banner' : 'cowdi';
      const result = await claimBannerEventReward(req.user.id, target, db);
      if (!result.ok) {
        return res.status(400).json({ error: result.error });
      }
      res.json(result);
    } catch (err) {
      console.error('POST /api/gacha/banner/claim error:', err);
      res.status(500).json({ error: 'Không nhận được thưởng sự kiện.' });
    }
  });

  return router;
}

export default createGachaRouter();
