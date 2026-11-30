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
let _ioRef = null;

export function hasFriendRoomRuntime(roomId) {
  return _runtimes.has(String(roomId || '').trim());
}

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

/**
 * Phát kết quả trận cho cả phòng và dọn runtime (dùng cho mọi đường kết thúc sớm:
 * rời trận qua socket, rời trận qua REST, hết thời gian giữ chỗ).
 */
export function publishFriendRoomResult(roomId, result, io = _ioRef) {
  const rid = String(roomId || '').trim();
  if (io && result) {
    io.to(`room:${rid}`).emit('room:result', { roomId: rid, result });
  }
  cleanupRuntime(rid);
}

/**
 * Người chơi tạm vắng (mất mạng / rời trang / đóng tab): giữ chỗ RECONNECT_GRACE_MS rồi mới xử thua.
 */
function markSideAway(io, roomId, side, socketId, db = pool) {
  const rt = _runtimes.get(roomId);
  if (!rt) return;
  if (socketId && rt.sockets[side] && rt.sockets[side] !== socketId) return; // tab khác vẫn đang giữ phòng
  rt.sockets[side] = null;
  const room = getFriendRoomRaw(roomId);
  if (!room || room.status !== 'accepted') return;
  if (rt.reconnectTimers[side]) return; // đã đang đếm giữ chỗ
  scheduleReconnectForfeit(io, roomId, side, db);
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
    deadlineAt: Date.now() + RECONNECT_GRACE_MS,
  });

  if (rt.reconnectTimers[side]) clearTimeout(rt.reconnectTimers[side]);
  rt.reconnectTimers[side] = setTimeout(async () => {
    const latestRoom = getFriendRoomRaw(roomId);
    const latestRt = _runtimes.get(roomId);
    if (!latestRoom || !latestRt || latestRoom.status !== 'accepted') return;
    if (latestRt.sockets[side]) return;

    try {
      const forfeitedState = await forfeitFriendRoom(roomId, missingUid, db, { reason: 'disconnect_timeout' });
      publishFriendRoomResult(roomId, forfeitedState.result, io);
    } catch (err) {
      console.error('[friend-room] reconnect timeout forfeit error:', err?.message || err);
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
 * Hàm dùng chung cho cả Socket.IO (`room:answer`) và REST fallback (`POST /friend-room/:id/answer`)
 * khi phòng có runtime socket: kiểm tra currentIndex, deadlineAt + 300ms, chống trả lời trùng,
 * phát `room:progress`, và chốt lượt ngay khi đủ 2 bên.
 */
export async function handleRoomAnswer(roomId, userId, idx, choice, { io = _ioRef, db = pool } = {}) {
  const rid = String(roomId || '').trim();
  const uid = Number(userId);
  const room = getFriendRoomRaw(rid);
  const rt = _runtimes.get(rid);
  if (!room || !rt) {
    return { ok: false, status: 404, error: 'room_not_found' };
  }
  if (room.status !== 'accepted') {
    return { ok: false, status: 400, error: 'room_not_active' };
  }

  const isChallenger = Number(room.challenger.userId) === uid;
  const isOpponent = Number(room.opponent.userId) === uid;
  if (!isChallenger && !isOpponent) {
    return { ok: false, status: 403, error: 'forbidden' };
  }
  const side = isChallenger ? 'challenger' : 'opponent';

  const parsedIdx = Number(idx);
  const now = Date.now();
  if (
    !rt.roundStarted ||
    !Number.isInteger(parsedIdx) ||
    parsedIdx !== rt.currentIndex ||
    !rt.roundDeadlineAt ||
    now > rt.roundDeadlineAt + 300
  ) {
    return { ok: false, status: 400, error: 'not_current_question' };
  }

  if (hasAnsweredFriendRoomQuestion(rid, uid, parsedIdx)) {
    return { ok: true, data: { duplicate: true, index: parsedIdx } };
  }

  const parsedChoice = Number.isInteger(choice) ? choice : -1;
  submitFriendRoomStep(rid, uid, { questionIndex: parsedIdx, choice: parsedChoice, socketMode: true });

  if (io) {
    const oppSocketId = side === 'challenger' ? rt.sockets.opponent : rt.sockets.challenger;
    const target = oppSocketId || `room:${rid}`;
    io.to(target).emit('room:progress', {
      roomId: rid,
      side,
      index: parsedIdx,
      answered: true,
    });
  }

  if (
    room.challenger.answers?.[parsedIdx] !== undefined &&
    room.opponent.answers?.[parsedIdx] !== undefined
  ) {
    await settleRoundAndAdvance(io, rid, parsedIdx, db);
  }

  return { ok: true, data: { index: parsedIdx } };
}

/**
 * Module phòng đấu 2 người qua Socket.IO (chờ cả 2 room:join tối đa 10s, countdown 3s, mỗi câu 15s, giữ chỗ 20s).
 */
export function register(io, socket) {
  _ioRef = io;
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
    const out = await handleRoomAnswer(
      payload?.roomId,
      userId,
      Number(payload?.index),
      payload?.choice,
      { io, db: pool }
    );
    if (!out.ok) {
      reply({ ok: false, error: out.error });
    } else {
      reply({ ok: true, data: out.data });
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

  // Rời trận CHỦ ĐỘNG (bấm nút Rời trận): xử thua ngay, báo đối thủ lý do 'left'
  socket.on('room:leave', async (payload = {}, ack) => {
    const reply = (res) => { if (typeof ack === 'function') ack(res); };
    const roomId = String(payload?.roomId || '').trim();
    const room = getFriendRoomRaw(roomId);
    if (!room) {
      reply({ ok: true, data: { alreadyClosed: true } });
      return;
    }
    const isChallenger = Number(room.challenger.userId) === userId;
    const isOpponent = Number(room.opponent.userId) === userId;
    if (!isChallenger && !isOpponent) {
      reply({ ok: false, error: 'forbidden' });
      return;
    }
    socket.leave(`room:${roomId}`);
    try {
      const state = await forfeitFriendRoom(roomId, userId, pool, { reason: 'left' });
      if (state?.result) publishFriendRoomResult(roomId, state.result, io);
      reply({ ok: true, data: { result: state?.result || null } });
    } catch (err) {
      reply({ ok: false, error: err?.message || 'leave_failed' });
    }
  });

  // Tạm rời màn đấu (chuyển trang trong app): xử như mất kết nối, giữ chỗ để quay lại
  socket.on('room:away', (payload = {}) => {
    const roomId = String(payload?.roomId || '').trim();
    const room = getFriendRoomRaw(roomId);
    const rt = _runtimes.get(roomId);
    if (!room || !rt) return;
    const side = Number(room.challenger.userId) === userId
      ? 'challenger'
      : Number(room.opponent.userId) === userId
        ? 'opponent'
        : null;
    if (!side) return;
    socket.leave(`room:${roomId}`);
    markSideAway(io, roomId, side, socket.id, pool);
  });

  socket.on('disconnect', () => {
    for (const [roomId, rt] of _runtimes.entries()) {
      const side = rt.sockets.challenger === socket.id
        ? 'challenger'
        : rt.sockets.opponent === socket.id
          ? 'opponent'
          : null;
      if (!side) continue;
      markSideAway(io, roomId, side, socket.id, pool);
    }
  });
}
