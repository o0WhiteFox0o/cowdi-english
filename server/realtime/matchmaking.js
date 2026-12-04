import pool from '../config/database.js';
import { ARENA_CONFIG, ticketsEnforced } from '../../shared/game-config.js';
import { ensureArenaProfile, createMatchedFriendRoom } from '../utils/arena-manager.js';
import { loadUserPetSnapshotFromDb } from '../utils/arena-match-service.js';
import { resolveUserDisplayName } from '../utils/friends-manager.js';
import {
  loadPairStatsForUsers,
  getPairStatsFromMap,
  evaluatePair,
  sameDevice,
} from '../utils/arena-anti-abuse.js';

const SCAN_INTERVAL_MS = 1000;
const STATS_THROTTLE_MS = 5000;
let _overrideWaitMs = null;

export function setMatchmakingWaitMsForTest(ms) {
  _overrideWaitMs = Number.isFinite(ms) && ms > 0 ? ms : null;
}

// userId -> { userId, socketId, displayName, lp, tier, petSnapshot, joinedAt, expiresAt, matched, matching }
const _queue = new Map();
let _scanTimer = null;
let _isScanning = false;
let _lastStatsEmitAt = 0;
let _lastStatsCount = -1;
let _ioRef = null;

/** Chỉ dùng trong test: đưa thẳng 1 người vào hàng đợi. */
export function enqueueForTest(entry) {
  const now = Date.now();
  _queue.set(Number(entry.userId), {
    socketId: null, displayName: 'Test', lp: 0, tier: 'bronze', petSnapshot: { evolution: 0 },
    joinedAt: now, expiresAt: now + 60000, matched: false, matching: false,
    ...entry, userId: Number(entry.userId),
  });
}

export function getMatchmakingStats() {
  return { waitingCount: _queue.size };
}

export function clearMatchmakingQueue() {
  _queue.clear();
  _lastStatsCount = -1;
  _lastStatsEmitAt = 0;
  if (_scanTimer) {
    clearInterval(_scanTimer);
    _scanTimer = null;
  }
}

function broadcastStats(io, force = false) {
  if (!io) return;
  const now = Date.now();
  const count = _queue.size;
  if (!force && now - _lastStatsEmitAt < STATS_THROTTLE_MS) return;
  if (!force && count === _lastStatsCount && now - _lastStatsEmitAt < STATS_THROTTLE_MS * 2) return;
  _lastStatsEmitAt = now;
  _lastStatsCount = count;
  io.to('lobby:arena').emit('matchmaking:stats', { waitingCount: count });
}

function ensureLoop(io) {
  _ioRef = io;
  if (_scanTimer) return;
  _scanTimer = setInterval(() => {
    scanMatchmakingQueue(_ioRef);
  }, SCAN_INTERVAL_MS);
  if (typeof _scanTimer.unref === 'function') _scanTimer.unref();
}

function emitToQueuedSocket(io, entry, eventName, payload) {
  if (!io || !entry) return;
  const target = entry.socketId || `user:${entry.userId}`;
  io.to(target).emit(eventName, payload);
}

/**
 * Quét hàng đợi chung:
 * 1) Ưu tiên ghép cặp trước (chống race nếu vừa kịp ghép đúng lúc hết 15s).
 * 2) Sau đó mới kiểm tra timeout cho những người chưa ghép được.
 */
export async function scanMatchmakingQueue(io, db = pool) {
  if (!io || _isScanning) return;
  if (_queue.size === 0) {
    broadcastStats(io, false);
    return;
  }

  _isScanning = true;
  try {
    const entries = Array.from(_queue.values()).filter((e) => !e.matched && !e.matching);

    // Tải trước thống kê cặp (2 chiều, ngày/tuần giờ VN) cho luật chống gian lận
    let pairStats = new Map();
    if (entries.length >= 2) {
      try {
        pairStats = await loadPairStatsForUsers(entries.map((e) => e.userId), db);
      } catch {
        /* nếu lỗi DB tạm thời, vẫn cho phép ghép tiếp (createMatchedFriendRoom kiểm tra lại) */
      }
    }

    // Bước 1: Ghép cặp người chơi phù hợp (tiến hoá ±1, LP ±150)
    for (let i = 0; i < entries.length; i += 1) {
      const a = entries[i];
      if (a.matched || a.matching || !_queue.has(a.userId)) continue;
      const evoA = Math.max(0, Number(a.petSnapshot?.evolution) || 0);

      for (let j = i + 1; j < entries.length; j += 1) {
        const b = entries[j];
        if (b.matched || b.matching || !_queue.has(b.userId)) continue;
        const evoB = Math.max(0, Number(b.petSnapshot?.evolution) || 0);
        if (Math.abs(evoA - evoB) > 1) continue;
        if (Math.abs((a.lp || 0) - (b.lp || 0)) > 150) continue;

        // Ghép ngẫu nhiên: không ghép lại cùng cặp trong 10 phút, không ghép cặp đã hết lượt có thưởng
        // hoặc 2 tài khoản cùng thiết bị (người chơi sẽ được ghép người khác / Ghost Bot).
        const verdict = evaluatePair(getPairStatsFromMap(pairStats, a.userId, b.userId), {
          sameDevice: sameDevice(a.deviceId, b.deviceId),
        });
        if (verdict.cooldownActive || !verdict.rewarded) continue;

        a.matching = true;
        b.matching = true;
        try {
          const { challengerRoom, opponentRoom } = await createMatchedFriendRoom(a, b, db);
          a.matched = true;
          b.matched = true;
          _queue.delete(a.userId);
          _queue.delete(b.userId);

          emitToQueuedSocket(io, a, 'matchmaking:matched', { room: challengerRoom });
          emitToQueuedSocket(io, b, 'matchmaking:matched', { room: opponentRoom });
          break;
        } catch (err) {
          a.matching = false;
          b.matching = false;
          console.error('[matchmaking] createMatchedFriendRoom error:', err?.message || err);
        }
      }
    }

    // Bước 2: Hết thời gian chờ (15s theo ARENA_CONFIG.MATCHMAKING_WAIT_MS) -> timeout
    const now = Date.now();
    for (const [uid, entry] of _queue.entries()) {
      if (!entry.matched && !entry.matching && now >= entry.expiresAt) {
        _queue.delete(uid);
        emitToQueuedSocket(io, entry, 'matchmaking:timeout', {
          waitMs: ARENA_CONFIG.MATCHMAKING_WAIT_MS || 15000,
        });
      }
    }

    broadcastStats(io, false);
  } finally {
    _isScanning = false;
  }
}

/**
 * Module hàng đợi ghép Xếp hạng qua Socket.IO.
 */
export function register(io, socket) {
  const userId = Number(socket.data.userId);
  ensureLoop(io);

  socket.on('lobby:join', (_payload, ack) => {
    socket.join('lobby:arena');
    socket.emit('matchmaking:stats', getMatchmakingStats());
    if (typeof ack === 'function') ack({ ok: true, data: getMatchmakingStats() });
  });

  socket.on('lobby:leave', (_payload, ack) => {
    socket.leave('lobby:arena');
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('matchmaking:join', async (payload = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };

    if (_queue.has(userId)) {
      reply({ ok: false, error: 'already_queued' });
      return;
    }

    try {
      const profile = await ensureArenaProfile(userId, pool);
      if (ticketsEnforced() && (profile.tickets || 0) <= 0) {
        reply({ ok: false, error: 'no_tickets' });
        return;
      }

      const petInstanceId = payload?.petInstanceId || null;
      const [petSnap, userResult] = await Promise.all([
        loadUserPetSnapshotFromDb(userId, petInstanceId, pool),
        pool.execute(
          `SELECT u.nickname, up.nickname AS progress_nickname, up.pet_data
             FROM users u
             LEFT JOIN user_progress up ON up.user_id = u.id
            WHERE u.id = ?`,
          [userId]
        ),
      ]);
      const [[userRow]] = userResult;
      const resolvedNick = resolveUserDisplayName({
        petData: userRow?.pet_data,
        userNickname: userRow?.nickname,
        progressNickname: userRow?.progress_nickname,
      });

      // Kiểm tra lại sau await (tránh 2 tab cùng user bấm trong cùng mili-giây)
      if (_queue.has(userId)) {
        reply({ ok: false, error: 'already_queued' });
        return;
      }

      const waitMs = _overrideWaitMs || Number(ARENA_CONFIG.MATCHMAKING_WAIT_MS) || 15000;
      const now = Date.now();
      _queue.set(userId, {
        userId,
        socketId: socket.id,
        deviceId: socket.data.deviceId || null,
        displayName: resolvedNick,
        lp: profile.lp || 0,
        tier: profile.tier || 'bronze',
        petSnapshot: petSnap,
        joinedAt: now,
        expiresAt: now + waitMs,
        matched: false,
        matching: false,
      });

      reply({ ok: true, data: { queuedAt: now, waitMs } });
      await scanMatchmakingQueue(io, pool);
    } catch (err) {
      reply({ ok: false, error: err?.message || 'join_failed' });
    }
  });

  socket.on('matchmaking:leave', (_payload, ack) => {
    const entry = _queue.get(userId);
    if (entry && entry.socketId === socket.id && !entry.matched) {
      _queue.delete(userId);
      broadcastStats(io, false);
    }
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('disconnect', () => {
    const entry = _queue.get(userId);
    if (entry && entry.socketId === socket.id && !entry.matched) {
      _queue.delete(userId);
      broadcastStats(io, false);
    }
  });
}
