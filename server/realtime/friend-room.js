import pool from '../config/database.js';
import {
  getFriendRoomRaw,
  getFriendRoomState,
  submitFriendRoomStep,
  hasAnsweredFriendRoomQuestion,
  finalizeFriendRoomMatch,
  forfeitFriendRoom,
} from '../utils/arena-manager.js';

let JOIN_WAIT_MS = 10000;
let COUNTDOWN_MS = 3000;
let ROUND_DURATION_MS = 15000;
let RECONNECT_GRACE_MS = 20000;

// Cho phép test ghi đè thời gian chờ (không dùng trong production)
export function setFriendRoomTimings({ joinWaitMs, countdownMs, roundMs, reconnectGraceMs } = {}) {
  if (Number.isFinite(joinWaitMs) && joinWaitMs > 0) JOIN_WAIT_MS = joinWaitMs;
  if (Number.isFinite(countdownMs) && countdownMs >= 0) COUNTDOWN_MS = countdownMs;
  if (Number.isFinite(roundMs) && roundMs > 0) ROUND_DURATION_MS = roundMs;
  if (Number.isFinite(reconnectGraceMs) && reconnectGraceMs > 0) RECONNECT_GRACE_MS = reconnectGraceMs;
}

export function resetFriendRoomTimings() {
  JOIN_WAIT_MS = 10000;
  COUNTDOWN_MS = 3000;
  ROUND_DURATION_MS = 15000;
  RECONNECT_GRACE_MS = 20000;
}

// roomId -> runtime state
const _runtimes = new Map();

export function clearFriendRoomRuntimes() {
  for (const rt of _runtimes.values()) {
    if (rt.joinWaitTimer) clearTimeout(rt.joinWaitTimer);
    if (rt.countdownTimer) clearTimeout(rt.countdownTimer);
    if (rt.roundTimer) clearTimeout(rt.roundTimer);
    if (rt.reconnectTimers.challenger) clearTimeout(rt.reconnectTimers.challenger);
    if (rt.reconnectTimers.opponent) clearTimeout(rt.reconnectTimers.opponent);
  }
  _runtimes.clear();
}

function getOrCreateRuntime(roomId) {
  let rt = _runtimes.get(roomId);
  if (!rt) {
    rt = {
      roomId,
      currentIndex: 0,
      roundDeadlineAt: null,
      joinWaitTimer: null,
      countdownTimer: null,
      countdownEndsAt: null,
      roundTimer: null,
      roundStarted: false,
      settlingIndex: -1,
      finalizing: false,
      joinedSides: { challenger: false, opponent: false },
      sockets: { challenger: null, opponent: null },
      reconnectTimers: { challenger: null, opponent: null },
    };
    _runtimes.set(roomId, rt);
  }
  return rt;
}

function getPublicQuestion(room, index) {
  const q = room?.quizData?.[index];
  if (!q) return null;
  return {
    questionIndex: index,
    question: q.question,
    options: q.options,
    category: q.category || 'vocabulary',
    word: q.word || null,
    audioText: q.audioText || null,
  };
}

/**
 * Tạo state gọn cho room:state / room:join (KHÔNG gửi cả quizData, chỉ gửi câu hiện tại).
 */
function buildSocketRoomState(room, rt, userId) {
  const base = getFriendRoomState(room.roomId, userId);
  const { quizData, ...rest } = base;
  return {
    ...rest,
    totalQuestions: Array.isArray(quizData) ? quizData.length : 0,
    currentIndex: rt.currentIndex,
    deadlineAt: rt.roundDeadlineAt,
    countdownEndsAt: rt.countdownEndsAt,
    question: rt.roundStarted ? getPublicQuestion(room, rt.currentIndex) : null,
  };
}

function cleanupRuntime(roomId) {
  const rt = _runtimes.get(roomId);
  if (!rt) return;
  if (rt.joinWaitTimer) clearTimeout(rt.joinWaitTimer);
  if (rt.countdownTimer) clearTimeout(rt.countdownTimer);
  if (rt.roundTimer) clearTimeout(rt.roundTimer);
  if (rt.reconnectTimers.challenger) clearTimeout(rt.reconnectTimers.challenger);
  if (rt.reconnectTimers.opponent) clearTimeout(rt.reconnectTimers.opponent);
  _runtimes.delete(roomId);
}

function scheduleReconnectForfeit(io, roomId, side, db = pool) {
  const room = getFriendRoomRaw(roomId);
  const rt = _runtimes.get(roomId);
  if (!room || !rt || room.status !== 'accepted') return;

  const missingUid = side === 'challenger'
    ? Number(room.challenger.userId)
    : Number(room.opponent.userId);

  io.to(`room:${roomId}`).emit('room:opponent_reconnecting', {
    roomId,
    side,
    graceMs: RECONNECT_GRACE_MS,
  });

  if (rt.reconnectTimers[side]) clearTimeout(rt.reconnectTimers[side]);
  rt.reconnectTimers[side] = setTimeout(async () => {
    const latestRoom = getFriendRoomRaw(roomId);
    const latestRt = _runtimes.get(roomId);
    if (!latestRoom || !latestRt || latestRoom.status !== 'accepted') return;
    if (latestRt.sockets[side]) return;

    try {
      const forfeitedState = await forfeitFriendRoom(roomId, missingUid, db);
      io.to(`room:${roomId}`).emit('room:result', {
        roomId,
        result: forfeitedState.result,
      });
    } catch (err) {
      console.error('[friend-room] reconnect timeout forfeit error:', err?.message || err);
    } finally {
      cleanupRuntime(roomId);
    }
  }, RECONNECT_GRACE_MS);
  if (typeof rt.reconnectTimers[side].unref === 'function') {
    rt.reconnectTimers[side].unref();
  }
}

function beginCountdownAndStart(io, roomId, db = pool) {
  const room = getFriendRoomRaw(roomId);
  const rt = _runtimes.get(roomId);
  if (!room || !rt || room.status !== 'accepted') return;
  if (rt.roundStarted || rt.countdownTimer) return;

  if (rt.joinWaitTimer) {
    clearTimeout(rt.joinWaitTimer);
    rt.joinWaitTimer = null;
  }

  const startsAt = Date.now() + COUNTDOWN_MS;
  rt.countdownEndsAt = startsAt;
  io.to(`room:${roomId}`).emit('room:countdown', {
    roomId,
    seconds: Math.ceil(COUNTDOWN_MS / 1000),
    startsAt,
  });

  const fireStart = () => {
    rt.countdownTimer = null;
    rt.countdownEndsAt = null;
    const curRoom = getFriendRoomRaw(roomId);
    if (!curRoom || curRoom.status !== 'accepted' || rt.roundStarted) return;
    rt.roundStarted = true;
    startRound(io, roomId, 0, db);
  };

  if (COUNTDOWN_MS === 0) {
    fireStart();
  } else {
    rt.countdownTimer = setTimeout(fireStart, COUNTDOWN_MS);
    if (typeof rt.countdownTimer.unref === 'function') rt.countdownTimer.unref();
  }
}

function startRound(io, roomId, index, db = pool) {
  const room = getFriendRoomRaw(roomId);
  const rt = _runtimes.get(roomId);
  if (!room || !rt || room.status !== 'accepted') return;

  const total = room.quizData?.length || 0;
  if (index >= total) return;

  if (rt.roundTimer) {
    clearTimeout(rt.roundTimer);
    rt.roundTimer = null;
  }

  // Chỉ startRound được ghi servedAt[index] (luôn ghi đè, không giữ giá trị cũ)
  const now = Date.now();
  if (!Array.isArray(room.challenger.servedAt)) room.challenger.servedAt = [];
  if (!Array.isArray(room.opponent.servedAt)) room.opponent.servedAt = [];
  room.challenger.servedAt[index] = now;
  room.opponent.servedAt[index] = now;

  rt.currentIndex = index;
  rt.roundDeadlineAt = now + ROUND_DURATION_MS;
  rt.roundTimer = setTimeout(() => {
    onRoundTimeout(io, roomId, index, db).catch((err) => {
      console.error('[friend-room] round timeout error:', err?.message || err);
    });
  }, ROUND_DURATION_MS);
  if (typeof rt.roundTimer.unref === 'function') rt.roundTimer.unref();

  io.to(`room:${roomId}`).emit('room:question', {
    roomId,
    index,
    totalQuestions: total,
    deadlineAt: rt.roundDeadlineAt,
    question: getPublicQuestion(room, index),
  });
}

async function onRoundTimeout(io, roomId, index, db = pool) {
  const room = getFriendRoomRaw(roomId);
  const rt = _runtimes.get(roomId);
  if (!room || !rt || room.status !== 'accepted') return;
  if (rt.currentIndex !== index) return;

  if (room.challenger.answers?.[index] === undefined) {
    submitFriendRoomStep(roomId, room.challenger.userId, { questionIndex: index, choice: -1, socketMode: true });
  }
  if (room.opponent.answers?.[index] === undefined) {
    submitFriendRoomStep(roomId, room.opponent.userId, { questionIndex: index, choice: -1, socketMode: true });
  }
  await settleRoundAndAdvance(io, roomId, index, db);
}

async function settleRoundAndAdvance(io, roomId, index, db = pool) {
  const room = getFriendRoomRaw(roomId);
  const rt = _runtimes.get(roomId);
  if (!room || !rt || room.status !== 'accepted') return;
  if (rt.settlingIndex >= index) return;
  rt.settlingIndex = index;

  if (rt.roundTimer) {
    clearTimeout(rt.roundTimer);
    rt.roundTimer = null;
  }

  const total = room.quizData?.length || 0;
  const nextIndex = index + 1 < total ? index + 1 : null;
  const q = room.quizData?.[index];

  // Payload gọn < 1 KB: chỉ gửi kết quả lượt vừa chốt + HP hai bên + nextIndex
  io.to(`room:${roomId}`).emit('room:round', {
    roomId,
    index,
    lastRound: {
      challengerCorrect: Boolean(room.challenger.answers?.[index]),
      opponentCorrect: Boolean(room.opponent.answers?.[index]),
      correctOption: Number.isInteger(q?.correct) ? q.correct : null,
    },
    hp: {
      challenger: room.liveBattle?.challengerHpPct ?? 100,
      opponent: room.liveBattle?.opponentHpPct ?? 100,
    },
    nextIndex,
  });

  if (nextIndex !== null) {
    startRound(io, roomId, nextIndex, db);
    return;
  }

  if (rt.finalizing) return;
  rt.finalizing = true;
  try {
    const result = await finalizeFriendRoomMatch(roomId, db);
    io.to(`room:${roomId}`).emit('room:result', { roomId, result });
  } catch (err) {
    console.error('[friend-room] finalize error:', err?.message || err);
  } finally {
    cleanupRuntime(roomId);
  }
}

/**
 * Module phòng đấu 2 người qua Socket.IO (chờ cả 2 room:join tối đa 10s, countdown 3s, mỗi câu 15s, giữ chỗ 20s).
 */
export function register(io, socket) {
  const userId = Number(socket.data.userId);

  socket.on('room:join', (payload = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    const roomId = String(payload?.roomId || '').trim();
    if (!roomId) {
      reply({ ok: false, error: 'missing_room_id' });
      return;
    }

    const room = getFriendRoomRaw(roomId);
    if (!room) {
      reply({ ok: false, error: 'room_not_found' });
      return;
    }

    const isChallenger = Number(room.challenger.userId) === userId;
    const isOpponent = Number(room.opponent.userId) === userId;
    if (!isChallenger && !isOpponent) {
      reply({ ok: false, error: 'forbidden' });
      return;
    }

    const side = isChallenger ? 'challenger' : 'opponent';
    const rt = getOrCreateRuntime(roomId);

    socket.join(`room:${roomId}`);
    rt.sockets[side] = socket.id;
    rt.joinedSides[side] = true;

    // Huỷ timer xử thua nếu người chơi quay lại trong vòng 20 giây
    if (rt.reconnectTimers[side]) {
      clearTimeout(rt.reconnectTimers[side]);
      rt.reconnectTimers[side] = null;
      socket.to(`room:${roomId}`).emit('room:opponent_reconnected', { roomId, side });
    }

    if (room.status === 'accepted' && !rt.roundStarted && !rt.countdownTimer) {
      if (rt.joinedSides.challenger && rt.joinedSides.opponent) {
        beginCountdownAndStart(io, roomId, pool);
      } else if (!rt.joinWaitTimer) {
        // Chờ bên kia room:join tối đa 10s; quá 10s chưa vào -> xử như rớt mạng (giữ chỗ 20s rồi forfeit)
        const missingSide = side === 'challenger' ? 'opponent' : 'challenger';
        rt.joinWaitTimer = setTimeout(() => {
          rt.joinWaitTimer = null;
          const curRoom = getFriendRoomRaw(roomId);
          const curRt = _runtimes.get(roomId);
          if (!curRoom || !curRt || curRoom.status !== 'accepted') return;
          if (!curRt.joinedSides[missingSide]) {
            scheduleReconnectForfeit(io, roomId, missingSide, pool);
          }
        }, JOIN_WAIT_MS);
        if (typeof rt.joinWaitTimer.unref === 'function') rt.joinWaitTimer.unref();
      }
    }

    const state = buildSocketRoomState(room, rt, userId);
    socket.emit('room:state', state);
    reply({ ok: true, data: { room: state } });
  });

  socket.on('room:answer', async (payload = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    const roomId = String(payload?.roomId || '').trim();
    const room = getFriendRoomRaw(roomId);
    const rt = _runtimes.get(roomId);
    if (!room || !rt) {
      reply({ ok: false, error: 'room_not_found' });
      return;
    }
    if (room.status !== 'accepted') {
      reply({ ok: false, error: 'room_not_active' });
      return;
    }

    const isChallenger = Number(room.challenger.userId) === userId;
    const isOpponent = Number(room.opponent.userId) === userId;
    if (!isChallenger && !isOpponent) {
      reply({ ok: false, error: 'forbidden' });
      return;
    }
    const side = isChallenger ? 'challenger' : 'opponent';

    const idx = Number(payload?.index);
    const now = Date.now();
    if (
      !rt.roundStarted ||
      !Number.isInteger(idx) ||
      idx !== rt.currentIndex ||
      !rt.roundDeadlineAt ||
      now > rt.roundDeadlineAt + 300
    ) {
      reply({ ok: false, error: 'not_current_question' });
      return;
    }

    // Chống chấm 2 lần nếu client gửi lại cùng câu hỏi
    if (hasAnsweredFriendRoomQuestion(roomId, userId, idx)) {
      reply({ ok: true, data: { duplicate: true, index: idx } });
      return;
    }

    const choice = Number.isInteger(payload?.choice) ? payload.choice : -1;
    submitFriendRoomStep(roomId, userId, { questionIndex: idx, choice, socketMode: true });
    reply({ ok: true, data: { index: idx } });

    // Chỉ báo đối thủ là bên này đã trả lời — không lộ đúng/sai trước khi lượt chốt
    socket.to(`room:${roomId}`).emit('room:progress', {
      roomId,
      side,
      index: idx,
      answered: true,
    });

    // Nếu cả 2 bên đều đã trả lời câu `idx` -> chốt lượt ngay và qua câu mới
    if (
      room.challenger.answers?.[idx] !== undefined &&
      room.opponent.answers?.[idx] !== undefined
    ) {
      await settleRoundAndAdvance(io, roomId, idx, pool);
    }
  });

  // Hoạt ảnh trang trí (biểu cảm, cỏ ba lá...) gửi kiểu volatile
  socket.on('room:fx', (payload = {}) => {
    const roomId = String(payload?.roomId || '').trim();
    const room = getFriendRoomRaw(roomId);
    if (!room) return;
    const isChallenger = Number(room.challenger.userId) === userId;
    const isOpponent = Number(room.opponent.userId) === userId;
    if (!isChallenger && !isOpponent) return;
    const side = isChallenger ? 'challenger' : 'opponent';
    socket.to(`room:${roomId}`).volatile.emit('room:fx', {
      roomId,
      side,
      kind: String(payload?.kind || 'cheer').slice(0, 32),
    });
  });

  socket.on('disconnect', () => {
    for (const [roomId, rt] of _runtimes.entries()) {
      const side = rt.sockets.challenger === socket.id
        ? 'challenger'
        : rt.sockets.opponent === socket.id
          ? 'opponent'
          : null;
      if (!side) continue;

      rt.sockets[side] = null;
      const room = getFriendRoomRaw(roomId);
      if (!room || room.status !== 'accepted') continue;

      scheduleReconnectForfeit(io, roomId, side, pool);
    }
  });
}
