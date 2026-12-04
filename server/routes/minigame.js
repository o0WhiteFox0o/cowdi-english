// ============================================================
// Cowdi English — Mini Games Router (/api/minigame)
// Tách hoàn toàn khỏi /api/arena (không requireAdmin).
// Hỗ trợ chế độ Cowdi Jr. ('practice') và Bản sao bạn bè ('friend_copy').
// ============================================================

import express from 'express';
import pool from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';
import { ARENA_CONFIG, MINIGAME_COPY } from '../../shared/game-config.js';
import { getPracticeMilkRemainingToday } from '../utils/arena-match-service.js';
import {
  getMinigameOpponents,
  startMinigameMatch,
  recordMinigameEvents,
  finishMinigameMatch,
} from '../utils/minigame-copy.js';

export function createMinigameRouter({ db = pool, authMiddleware = requireAuth } = {}) {
  const router = express.Router();
  const rateBuckets = new Map();

  function userRateLimit(keyPrefix, maxHits, windowMs) {
    return (req, res, next) => {
      const uid = req.user?.id || 'anon';
      const key = `${keyPrefix}:${uid}`;
      const now = Date.now();
      const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
      if (list.length >= maxHits) {
        return res.status(429).json({ error: 'Thao tác quá nhanh, vui lòng chờ giây lát.' });
      }
      list.push(now);
      rateBuckets.set(key, list);
      next();
    };
  }

  // GET /api/minigame/status — số Sữa Luyện tập còn lại trong ngày
  router.get('/status', authMiddleware, async (req, res) => {
    try {
      const remainingToday = await getPracticeMilkRemainingToday(req.user.id, db);
      const cap = ARENA_CONFIG.PRACTICE_DAILY_MILK_CAP || 120;
      res.json({
        remainingToday,
        cap,
        earnedToday: Math.max(0, cap - remainingToday),
      });
    } catch (err) {
      console.error('GET /api/minigame/status error:', err);
      res.status(500).json({ error: 'Không thể tải trạng thái luyện tập.' });
    }
  });

  // GET /api/minigame/opponents?gameId=... — danh sách bạn bè & nhãn sức bản sao
  router.get('/opponents', authMiddleware, userRateLimit('mg-opp', 20, 60000), async (req, res) => {
    try {
      const result = await getMinigameOpponents(req.user.id, req.query.gameId, db);
      res.json(result);
    } catch (err) {
      console.error('GET /api/minigame/opponents error:', err);
      res.status(500).json({ error: 'Không thể tải danh sách bạn bè.' });
    }
  });

  // POST /api/minigame/start — tạo ván chơi (rate limit 1 lần / 5s chống CPU DoS)
  router.post(
    '/start',
    authMiddleware,
    userRateLimit('mg-start', 1, MINIGAME_COPY.START_RATE_WINDOW_MS || 5000),
    async (req, res) => {
      try {
        const { mode, gameId, friendId, petInstanceId } = req.body || {};
        const data = await startMinigameMatch(
          req.user.id,
          { mode, gameId, friendId, petInstanceId },
          db
        );
        res.json(data);
      } catch (err) {
        const status = err?.status || 400;
        if (status >= 500) console.error('POST /api/minigame/start error:', err);
        res.status(status).json({
          error: err?.code || 'start_failed',
          messageVi: err?.message || 'Không thể bắt đầu ván chơi.',
        });
      }
    }
  );

  // POST /api/minigame/:id/event — ghi 1 hoặc 1 lô sự kiện trả lời của người chơi
  router.post(
    '/:id/event',
    authMiddleware,
    userRateLimit('mg-event', 30, 10000),
    async (req, res) => {
      try {
        const body = req.body || {};
        const payload = Array.isArray(body.events) ? body.events : [{ atMs: body.atMs, correct: body.correct }];
        const data = await recordMinigameEvents(req.user.id, req.params.id, payload, db);
        res.json(data);
      } catch (err) {
        const status = err?.status || 400;
        res.status(status).json({ error: err?.message || 'Không thể ghi nhận sự kiện.' });
      }
    }
  );

  // POST /api/minigame/:id/finish — chốt kết quả trên server & trả thưởng Sữa
  router.post(
    '/:id/finish',
    authMiddleware,
    userRateLimit('mg-finish', 10, 60000),
    async (req, res) => {
      try {
        const { endAtMs, events } = req.body || {};
        const data = await finishMinigameMatch(
          req.user.id,
          req.params.id,
          { endAtMs, events },
          db
        );
        res.json(data);
      } catch (err) {
        const status = err?.status || 400;
        if (status >= 500) console.error('POST /api/minigame/:id/finish error:', err);
        res.status(status).json({ error: err?.message || 'Không thể hoàn tất ván chơi.' });
      }
    }
  );

  return router;
}

export default createMinigameRouter();
