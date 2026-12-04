// ============================================================
// Cowdi English — Arena v2 Routes (GĐ5 · D4, D15, D16, D17)
// ============================================================

import express from 'express';
import { requireAuth, requireFeature } from '../middleware/auth.js';
import {
  ensureArenaProfile,
  findArenaMatch,
  leaveArenaQueue,
  submitArenaMatch,
  claimWeeklyChest,
  sendArenaClover,
  getArenaLeaderboard,
  generateAiBotOpponent,
  createFriendRoom,
  getIncomingFriendRooms,
  getFriendRoomState,
  respondFriendRoom,
  cancelFriendRoom,
  forfeitFriendRoom,
  submitFriendRoomStep,
  submitFriendRoomAnswers,
  loadFriendDigitalTwin,
} from '../utils/arena-manager.js';
import { getWallet } from '../utils/wallet.js';
import {
  startArenaMatch,
  answerArenaMatch,
  finishArenaMatch,
  getPracticeMilkRemainingToday,
  loadUserPetSnapshotFromDb,
} from '../utils/arena-match-service.js';
import {
  getOrInitChallengeBoard,
  refreshChallengeBoard,
} from '../utils/arena-challenge-board.js';
import { getBossDailyStatus } from '../utils/arena-boss.js';
import { generateDuelQuiz } from '../../src/data/quiz/duel-quiz-pool.js';
import { ARENA_CONFIG } from '../../shared/game-config.js';
import { hasFriendRoomRuntime, handleRoomAnswer, publishFriendRoomResult } from '../realtime/friend-room.js';
import pool from '../config/database.js';
import { sanitizeDeviceId } from '../utils/arena-anti-abuse.js';

const router = express.Router();

// Rate limiter cơ bản theo user (P0-2):
// - start: 1 lần / 1.5s
// - answer: 2 lần / 1s
// - finish: 5 lần / phút
const rateBuckets = new Map();
function userRateLimit(keyPrefix, maxHits, windowMs) {
  return (req, res, next) => {
    const uid = req.user?.id || 'anon';
    const key = `${keyPrefix}:${uid}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxHits) {
      return res.status(429).json({ error: 'Thao tác quá nhanh, vui lòng thử lại sau giây lát.' });
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

/**
 * GET /api/arena/profile
 * Lấy hồ sơ Đấu trường: số vé, LP, bậc hiện tại, số trận thắng tuần, rương tuần đã nhận.
 */
router.get('/profile', requireAuth, async (req, res) => {
  try {
    const profile = await ensureArenaProfile(req.user.id);
    const wallet = await getWallet(req.user.id);
    res.json({
      profile,
      wallet,
    });
  } catch (err) {
    console.error('GET /api/arena/profile error:', err);
    res.status(500).json({ error: 'Không thể tải thông tin Đấu trường.' });
  }
});

const requirePvp = requireFeature('pvp');

/**
 * POST /api/arena/matchmake
 * Ghép trận Đấu trường v2 (REST dự phòng/đồng bộ lại khi Socket.IO offline):
 * - Ghép cặp ngẫu nhiên hoặc mời bạn trực tiếp hoặc luyện tập AI.
 */
router.post('/matchmake', requireAuth, requirePvp, async (req, res) => {
  try {
    const { petInstanceId, practice, allowBotFallback, friendId } = req.body || {};
    const myPetSnap = await loadUserPetSnapshotFromDb(req.user.id, petInstanceId);

    if (practice) {
      return res.json({
        status: 'matched',
        match: generateAiBotOpponent(myPetSnap),
      });
    }

    const result = await findArenaMatch(req.user.id, myPetSnap, {
      allowBotFallback: allowBotFallback !== undefined ? Boolean(allowBotFallback) : true,
      friendId: friendId ? Number(friendId) : null,
      quizData: generateDuelQuiz(10, 'all'),
    });

    res.json(result);
  } catch (err) {
    console.error('POST /api/arena/matchmake error:', err);
    res.status(500).json({ error: err.message || 'Không thể tìm đối thủ.' });
  }
});

/**
 * POST /api/arena/matchmake/cancel
 * Rời hàng đợi ghép cặp Đấu trường.
 */
router.post('/matchmake/cancel', requireAuth, requirePvp, (req, res) => {
  leaveArenaQueue(req.user.id);
  res.json({ ok: true });
});

/**
 * GET /api/arena/practice-status
 * Trả số Sữa Luyện tập còn lại trong ngày (giờ VN) từ server.
 */
router.get('/practice-status', requireAuth, async (req, res) => {
  try {
    const remainingToday = await getPracticeMilkRemainingToday(req.user.id);
    const cap = ARENA_CONFIG.PRACTICE_DAILY_MILK_CAP || 120;
    res.json({ remainingToday, cap, earnedToday: Math.max(0, cap - remainingToday) });
  } catch (err) {
    console.error('GET /api/arena/practice-status error:', err);
    res.status(500).json({ error: 'Không thể tải trạng thái luyện tập.' });
  }
});

/**
 * GET /api/arena/friend-twin/:friendId/preview
 * Xem thông tin Bản sao số bạn bè trước khi đấu (kiểm tra IDOR, cảnh báo chênh cấp/LP, hạn mức 2 trận/ngày).
 */
router.get('/friend-twin/:friendId/preview', requireAuth, async (req, res) => {
  try {
    const [myProfile, myPetSnap, twin] = await Promise.all([
      ensureArenaProfile(req.user.id),
      loadUserPetSnapshotFromDb(req.user.id, req.query.petInstanceId || null),
      loadFriendDigitalTwin(req.user.id, req.params.friendId),
    ]);
    const myEvo = Math.max(0, Number(myPetSnap?.evolution) || 0);
    const oppEvo = Math.max(0, Number(twin.petSnapshot?.evolution) || 0);
    const evoDiff = Math.abs(myEvo - oppEvo);
    const lpDiff = Math.abs(Number(myProfile?.lp || 0) - Number(twin.lp || 0));
    res.json({
      friendId: twin.opponentId,
      friendName: twin.friendName,
      displayName: twin.displayName,
      lp: twin.lp,
      tier: twin.tier,
      petSnapshot: twin.petSnapshot,
      cosmetics: twin.cosmetics || {},
      dailyRewardedCount: twin.dailyRewardedCount,
      dailyLimit: twin.dailyLimit,
      canPlay: twin.dailyRewardedCount < twin.dailyLimit,
      evoDiff,
      lpDiff,
      hasGapWarning: evoDiff > 1 || lpDiff > 150,
    });
  } catch (err) {
    console.error('GET /api/arena/friend-twin/:friendId/preview error:', err);
    res.status(err.status || 400).json({
      error: err.message || 'Không thể tải Bản sao số của bạn bè.',
      code: err.code || undefined,
    });
  }
});

/**
 * GET /api/arena/challenge-board
 * Lấy Bảng Thách đấu 3 Đối thủ ngẫu nhiên hôm nay (F5 không đổi, mở cho mọi user).
 */
router.get('/challenge-board', requireAuth, async (req, res) => {
  try {
    const board = await getOrInitChallengeBoard(req.user.id, {
      petInstanceId: req.query.petInstanceId || null,
    });
    res.json(board);
  } catch (err) {
    console.error('GET /api/arena/challenge-board error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Không thể tải Bảng Thách đấu 3 Đối thủ.',
      code: err.code || undefined,
    });
  }
});

/**
 * POST /api/arena/challenge-board/refresh
 * Làm mới 3 đối thủ ngẫu nhiên — giới hạn tối đa 5 lần/ngày VN (khoá FOR UPDATE).
 */
router.post('/challenge-board/refresh', requireAuth, userRateLimit('board_refresh', 1, 1000), async (req, res) => {
  try {
    const board = await refreshChallengeBoard(req.user.id, {
      petInstanceId: req.body?.petInstanceId || null,
    });
    res.json(board);
  } catch (err) {
    if (err?.code !== 'daily_refresh_limit') {
      console.error('POST /api/arena/challenge-board/refresh error:', err);
    }
    res.status(err.status || 400).json({
      error: err.message || 'Không thể làm mới bảng đối thủ.',
      code: err.code || undefined,
    });
  }
});

/**
 * GET /api/arena/boss/status
 * Lấy Boss hệ hôm nay theo giờ VN + tiến độ quà 30%/60%/100% đã nhận trong ngày.
 */
router.get('/boss/status', requireAuth, async (req, res) => {
  try {
    const status = await getBossDailyStatus(req.user.id);
    res.json(status);
  } catch (err) {
    console.error('GET /api/arena/boss/status error:', err);
    res.status(500).json({ error: 'Không thể tải thông tin Boss Nguyên tố.' });
  }
});

/**
 * POST /api/arena/match/start
 * Server tạo trận, đọc snapshot pet từ DB, sinh câu hỏi (không kèm đáp án),
 * trừ vé ngay nếu mode='ranked' | 'friend_twin' | 'challenge_board'.
 */
router.post('/match/start', requireAuth, userRateLimit('match_start', 1, 1500), async (req, res) => {
  try {
    const {
      mode = 'ranked',
      friendId,
      slotIndex,
      opponentId,
      bossTier,
      petInstanceId,
      friendRoomId,
      category,
      clientRequestId,
    } = req.body || {};
    const out = await startArenaMatch(req.user.id, {
      mode,
      friendId,
      slotIndex,
      opponentId,
      bossTier,
      petInstanceId,
      friendRoomId,
      category,
      clientRequestId,
    });
    res.json(out);
  } catch (err) {
    console.error('POST /api/arena/match/start error:', err);
    res.status(err.status || 400).json({
      error: err.message || 'Không thể bắt đầu trận đấu.',
      code: err.code || undefined,
    });
  }
});

/**
 * POST /api/arena/match/:id/answer
 * Server chấm câu hỏi, đo thời gian, chạy battle-engine cho lượt đó.
 */
router.post('/match/:id/answer', requireAuth, userRateLimit('match_answer', 2, 1000), async (req, res) => {
  try {
    const { questionIndex, choice } = req.body || {};
    const out = await answerArenaMatch(req.user.id, req.params.id, {
      questionIndex,
      choice,
    });
    res.json(out);
  } catch (err) {
    if (err?.code !== 'not_current_question') console.error('POST /api/arena/match/:id/answer error:', err);
    res.status(err.status || 400).json({ error: err.message || 'Không thể chấm câu trả lời.', code: err.code || undefined });
  }
});

/**
 * POST /api/arena/match/:id/finish (idempotent)
 * Chốt kết quả trận đấu, cấp Sữa/LP/thắng tuần đúng 1 lần.
 */
router.post('/match/:id/finish', requireAuth, userRateLimit('match_finish', 5, 60000), async (req, res) => {
  try {
    const out = await finishArenaMatch(req.user.id, req.params.id);
    res.json(out);
  } catch (err) {
    console.error('POST /api/arena/match/:id/finish error:', err);
    res.status(err.status || 400).json({ error: err.message || 'Không thể chốt kết quả trận đấu.' });
  }
});

/**
 * POST /api/arena/submit (Cũ — đã vô hiệu hoá ở P0-2)
 */
router.post('/submit', requireAuth, (_req, res) => {
  return res.status(410).json({
    error: 'POST /api/arena/submit đã ngưng hỗ trợ (410 Gone). Vui lòng dùng /api/arena/match/start, /answer, /finish.',
  });
});

/**
 * POST /api/arena/claim-chest
 * Mở rương tuần theo số trận thắng có vé.
 */
router.post('/claim-chest', requireAuth, async (req, res) => {
  try {
    const { chestId } = req.body;
    if (!chestId) {
      return res.status(400).json({ error: 'Thiếu chestId.' });
    }

    const result = await claimWeeklyChest(req.user.id, chestId);
    res.json(result);
  } catch (err) {
    console.error('POST /api/arena/claim-chest error:', err);
    res.status(400).json({ error: err.message || 'Không thể nhận rương.' });
  }
});

/**
 * POST /api/arena/clover
 * Tặng cỏ ba lá cho đối thủ sau trận đấu.
 */
router.post('/clover', requireAuth, async (req, res) => {
  try {
    const { receiverId } = req.body;
    if (!receiverId) {
      return res.status(400).json({ error: 'Thiếu receiverId.' });
    }

    const result = await sendArenaClover(req.user.id, Number(receiverId));
    res.json(result);
  } catch (err) {
    console.error('POST /api/arena/clover error:', err);
    res.status(400).json({ error: err.message || 'Không thể tặng cỏ ba lá.' });
  }
});

/**
 * GET /api/arena/leaderboard
 * Bảng xếp hạng Đấu trường theo LP.
 */
router.get('/leaderboard', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const leaderboard = await getArenaLeaderboard(limit);
    res.json({ leaderboard });
  } catch (err) {
    console.error('GET /api/arena/leaderboard error:', err);
    res.status(500).json({ error: 'Không thể tải bảng xếp hạng.' });
  }
});

// ── Phòng mời bạn đồng bộ 2 người (REST dự phòng/đồng bộ lại khi Socket.IO offline) ──

router.post('/friend-room', requireAuth, requirePvp, async (req, res) => {
  try {
    // Không nhận bộ câu hỏi từ client (client tự tạo thì biết sẵn đáp án) → server luôn tự sinh.
    // Pet: chỉ nhận instanceId để chọn pet trong DB, không nhận chỉ số.
    const { friendId, hasTicket, petSnapshot, petInstanceId } = req.body || {};
    const room = await createFriendRoom({
      userId: req.user.id,
      friendId,
      hasTicket: Boolean(hasTicket),
      petSnapshot: { instanceId: petInstanceId || petSnapshot?.instanceId || null },
      deviceId: sanitizeDeviceId(req.get('x-device-id')),
    });
    res.json({ room });
  } catch (err) {
    console.error('POST /api/arena/friend-room error:', err);
    res.status(400).json({ error: err.message || 'Không thể tạo phòng mời bạn.' });
  }
});

router.get('/friend-room/incoming', requireAuth, requirePvp, (req, res) => {
  try {
    const rooms = getIncomingFriendRooms(req.user.id);
    res.json({ rooms });
  } catch (err) {
    console.error('GET /api/arena/friend-room/incoming error:', err);
    res.status(500).json({ error: 'Không thể tải lời mời thách đấu.' });
  }
});

router.get('/friend-room/:roomId', requireAuth, requirePvp, (req, res) => {
  try {
    const room = getFriendRoomState(req.params.roomId, req.user.id);
    const since = req.query.since !== undefined ? Number(req.query.since) : null;
    if (since !== null && Number.isFinite(since) && since === Number(room.version || 1)) {
      return res.status(204).end();
    }
    res.json({ room });
  } catch (err) {
    res.status(404).json({ error: err.message || 'Không tìm thấy phòng đấu.' });
  }
});

router.post('/friend-room/:roomId/respond', requireAuth, requirePvp, async (req, res) => {
  try {
    const { accept, petSnapshot } = req.body || {};
    const room = await respondFriendRoom(req.params.roomId, req.user.id, {
      accept: Boolean(accept),
      petSnapshot,
      deviceId: sanitizeDeviceId(req.get('x-device-id')),
    });
    res.json({ room });
  } catch (err) {
    console.error('POST /api/arena/friend-room/respond error:', err);
    res.status(400).json({ error: err.message || 'Không thể phản hồi lời mời.' });
  }
});

router.post('/friend-room/:roomId/cancel', requireAuth, requirePvp, (req, res) => {
  try {
    const out = cancelFriendRoom(req.params.roomId, req.user.id);
    res.json(out);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Không thể huỷ phòng.' });
  }
});

router.post('/friend-room/:roomId/forfeit', requireAuth, requirePvp, async (req, res) => {
  try {
    const room = await forfeitFriendRoom(req.params.roomId, req.user.id, undefined, { reason: 'left' });
    // Báo ngay cho đối thủ đang ở phòng Socket.IO (trước đây REST forfeit không báo → đối thủ chờ mãi)
    if (room?.result) publishFriendRoomResult(req.params.roomId, room.result);
    res.json({ room });
  } catch (err) {
    console.error('POST /api/arena/friend-room/forfeit error:', err);
    res.status(400).json({ error: err.message || 'Không thể xử lý rời trận.' });
  }
});

router.post('/friend-room/:roomId/answer', requireAuth, requirePvp, async (req, res) => {
  try {
    const { questionIndex, choice } = req.body || {};
    const rid = req.params.roomId;
    if (hasFriendRoomRuntime(rid)) {
      const out = await handleRoomAnswer(rid, req.user.id, Number(questionIndex), choice);
      if (!out.ok) {
        return res.status(out.status || 400).json({ error: out.error });
      }
      const room = getFriendRoomState(rid, req.user.id);
      return res.json({ room, ...out.data });
    }
    const room = submitFriendRoomStep(rid, req.user.id, {
      questionIndex,
      choice,
    });
    res.json({ room });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Không thể đồng bộ đáp án câu.' });
  }
});

router.post('/friend-room/:roomId/submit', requireAuth, requirePvp, async (req, res) => {
  try {
    if (hasFriendRoomRuntime(req.params.roomId)) {
      return res.status(409).json({ error: 'socket_mode_room' });
    }
    const { answers, times } = req.body || {};
    const out = await submitFriendRoomAnswers(req.params.roomId, req.user.id, { answers, times });
    res.json(out);
  } catch (err) {
    console.error('POST /api/arena/friend-room/submit error:', err);
    res.status(400).json({ error: err.message || 'Không thể nộp kết quả phòng đấu.' });
  }
});

export default router;
