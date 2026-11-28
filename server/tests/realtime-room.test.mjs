import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import { io as ioClient } from 'socket.io-client';
import arenaRouter from '../routes/arena.js';
import { attachRealtime } from '../realtime/index.js';
import {
  setFriendRoomTimings,
  resetFriendRoomTimings,
  clearFriendRoomRuntimes,
} from '../realtime/friend-room.js';
import {
  createFriendRoom,
  respondFriendRoom,
  chargeFriendRoomTickets,
  forfeitFriendRoom,
  getFriendRoomRaw,
  refundOrphanedFriendRoomTickets,
} from '../utils/arena-manager.js';
import { BATTLE } from '../../shared/game-config.js';

const TEST_SECRET = process.env.JWT_SECRET || 'cowdi_test_secret';
process.env.JWT_SECRET = TEST_SECRET;

function signToken(userId) {
  return jwt.sign({ id: userId, email: `u${userId}@test.local`, display_name: `User ${userId}` }, TEST_SECRET, {
    expiresIn: '1h',
  });
}

function createMockDb({ ticketsMap = new Map([[101, 5], [202, 5]]) } = {}) {
  const ledgerRows = [];
  const ledgerKeys = new Set();

  const handleExec = async (sql, params = []) => {
    if (sql.includes('SELECT * FROM arena_profiles')) {
      const uid = Number(params[0]);
      return [[{
        user_id: uid,
        tickets: ticketsMap.get(uid) ?? 5,
        lp: 250,
        tier: 'silver',
        wins_this_week: 0,
        claimed_weekly_chests: '[]',
        last_ticket_refill: new Date().toISOString().split('T')[0],
        last_weekly_reset: new Date().toISOString().split('T')[0],
        season_id: 'season_1',
      }]];
    }
    if (sql.includes('SELECT tickets, lp, wins_this_week FROM arena_profiles') || sql.includes('SELECT tickets FROM arena_profiles')) {
      const uid = Number(params[0]);
      return [[{ tickets: ticketsMap.get(uid) ?? 5, lp: 250, wins_this_week: 0 }]];
    }
    if (sql.includes('FROM users u')) {
      const uid = Number(params[0]);
      return [[{
        display_name: `User ${uid}`,
        pet_data: JSON.stringify({ activePet: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } } }),
      }]];
    }
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 0 }]];
    if (sql.includes('INSERT IGNORE INTO wallet_ledger')) {
      const [uid, refId] = params;
      const reason = sql.includes("'arena_room_refund'") ? 'arena_room_refund' : 'arena_friend_room_start';
      const k = `${uid}:${reason}:${refId}`;
      if (ledgerKeys.has(k)) return [{ affectedRows: 0 }];
      ledgerKeys.add(k);
      ledgerRows.push({ userId: uid, currency: 'arena_ticket', amount: reason === 'arena_room_refund' ? 1 : -1, reason, refId });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('UPDATE arena_profiles') && sql.includes('tickets = GREATEST(0, tickets - 1)')) {
      const uid = Number(params[0]);
      ticketsMap.set(uid, Math.max(0, (ticketsMap.get(uid) ?? 5) - 1));
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('UPDATE arena_profiles SET tickets = tickets + 1')) {
      const uid = Number(params[0]);
      ticketsMap.set(uid, (ticketsMap.get(uid) ?? 0) + 1);
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('INSERT INTO wallet_ledger')) {
      ledgerRows.push({ params });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('INSERT INTO arena_matches')) return [{ insertId: 9001 }];
    return [{ affectedRows: 1 }];
  };

  const conn = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: handleExec,
  };

  return {
    ticketsMap,
    ledgerRows,
    execute: handleExec,
    getConnection: async () => conn,
  };
}

function emitAck(sock, event, payload) {
  return new Promise((resolve) => {
    sock.emit(event, payload, (res) => resolve(res));
  });
}

function waitForEvent(sock, event, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout waiting for ${event}`)), timeoutMs);
    sock.once(event, (data) => {
      clearTimeout(t);
      resolve(data);
    });
  });
}

test('Bước 4 (a) + Hoàn vé khởi động: Trừ vé lúc bắt đầu, không hoàn khi forfeit, hoàn vé khi phòng treo do restart', async () => {
  const ticketsMap = new Map([[101, 5], [202, 5]]);
  const mockDb = createMockDb({ ticketsMap });
  const quizData = Array.from({ length: 10 }, () => ({ category: 'vocabulary', question: 'Q?', options: ['A', 'B', 'C', 'D'], correct: 0 }));

  const roomState = await createFriendRoom({
    userId: 101,
    friendId: 202,
    hasTicket: true,
    quizData,
    petSnapshot: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } },
  }, mockDb);
  await respondFriendRoom(roomState.roomId, 202, {
    accept: true,
    petSnapshot: { speciesId: 'mushroom', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } },
  }, mockDb);

  const rawRoom = getFriendRoomRaw(roomState.roomId);
  await chargeFriendRoomTickets(rawRoom, mockDb, { forceEnforce: true });
  await chargeFriendRoomTickets(rawRoom, mockDb, { forceEnforce: true });
  assert.equal(ticketsMap.get(101), 4);
  assert.equal(ticketsMap.get(202), 4);

  // Đóng tab giữa trận (forfeit) -> không hoàn vé
  await forfeitFriendRoom(roomState.roomId, 101, mockDb);
  assert.equal(ticketsMap.get(101), 4);

  // Giả lập server restart với phòng treo fr_orphan_1 chưa có arena_matches
  const orphanDb = {
    execute: async (sql, params = []) => {
      if (sql.includes("reason = 'arena_friend_room_start'")) {
        return [[{ user_id: 101, ref_id: 'fr_orphan_1:101' }]];
      }
      if (sql.includes('FROM arena_matches WHERE friend_room_id')) {
        return [[]];
      }
      return mockDb.execute(sql, params);
    },
  };
  const refunded1 = await refundOrphanedFriendRoomTickets(orphanDb);
  const refunded2 = await refundOrphanedFriendRoomTickets(orphanDb);
  assert.equal(refunded1, 1);
  assert.equal(refunded2, 0); // INSERT IGNORE ref 'refund:fr_orphan_1:101' không hoàn 2 lần
  assert.equal(ticketsMap.get(101), 5);
});

test('Bước 4 (b, c, d, e + countdown + servedAt + not_current_question): Đầy đủ cơ chế phòng 2 người', async () => {
  clearFriendRoomRuntimes();
  setFriendRoomTimings({ joinWaitMs: 300, countdownMs: 40, roundMs: 4000, reconnectGraceMs: 220 });

  const server = http.createServer();
  attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const mockDb = createMockDb();
  const quizData = Array.from({ length: 10 }, (_, i) => ({
    category: 'vocabulary',
    question: `Question ${i + 1}`,
    options: ['A', 'B', 'C', 'D'],
    correct: 0,
  }));

  let c1;
  let c2;
  try {
    const r1 = await createFriendRoom({
      userId: 101,
      friendId: 202,
      hasTicket: false,
      quizData,
      petSnapshot: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 50, grammar: 50, listen: 50, speak: 50 } },
    }, mockDb);
    await respondFriendRoom(r1.roomId, 202, {
      accept: true,
      petSnapshot: { speciesId: 'mushroom', evolution: 2, skills: { vocab: 50, grammar: 50, listen: 50, speak: 50 } },
    }, mockDb);

    c1 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(101) }, transports: ['websocket'] });
    c2 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(202) }, transports: ['websocket'] });
    await Promise.all([waitForEvent(c1, 'connect'), waitForEvent(c2, 'connect')]);

    // Chờ countdown + câu 0 sau khi cả 2 room:join
    const countdownP = waitForEvent(c1, 'room:countdown');
    const q0P = waitForEvent(c1, 'room:question');
    const join1 = await emitAck(c1, 'room:join', { roomId: r1.roomId });
    const join2 = await emitAck(c2, 'room:join', { roomId: r1.roomId });
    assert.equal(join1.ok, true);
    assert.equal(join2.ok, true);
    assert.equal(join1.data.room.quizData, undefined); // Không gửi cả quizData
    await countdownP;
    const q0 = await q0P;
    assert.equal(q0.index, 0);
    assert.equal(q0.question.correct, undefined);

    // Gửi nhầm câu 1 khi đang ở câu 0 -> not_current_question
    const wrongIdx = await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 1, choice: 0 });
    assert.equal(wrongIdx.ok, false);
    assert.equal(wrongIdx.error, 'not_current_question');

    // Người A (101) trả lời câu 0 sớm (~30ms), người B (202) chờ ~180ms mới trả lời
    const q1P = waitForEvent(c1, 'room:question');
    const a1First = await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 0, choice: 0 });
    const a1Dup = await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 0, choice: 1 });
    assert.equal(a1First.ok, true);
    assert.equal(a1Dup.ok, true);
    assert.equal(a1Dup.data.duplicate, true);

    await new Promise((r) => setTimeout(r, 180));
    const round0P = waitForEvent(c1, 'room:round');
    await emitAck(c2, 'room:answer', { roomId: r1.roomId, index: 0, choice: 1 });
    const round0 = await round0P;
    assert.equal(round0.lastRound.challengerCorrect, true);
    assert.equal(round0.lastRound.opponentCorrect, false);
    assert.ok(Buffer.byteLength(JSON.stringify(round0)) < 1024);

    // Câu 1: người A trả lời sau ~30ms -> timeMs phải tính từ startRound(1) (~200ms chứ không cộng dồn 180ms câu 0)
    const q1 = await q1P;
    assert.equal(q1.index, 1);
    await new Promise((r) => setTimeout(r, 30));
    await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 1, choice: 0 });
    const raw = getFriendRoomRaw(r1.roomId);
    assert.ok(raw.challenger.times[1] < BATTLE.FAST_ANSWER_MS);

    // Chốt nốt câu 1 để sang câu 2
    await emitAck(c2, 'room:answer', { roomId: r1.roomId, index: 1, choice: 0 });

    // (c) Rớt < grace (60ms < 220ms) -> vào lại chơi tiếp được
    const reconnectingP = waitForEvent(c1, 'room:opponent_reconnecting');
    c2.disconnect();
    const reconEvt = await reconnectingP;
    assert.equal(reconEvt.side, 'opponent');

    await new Promise((r) => setTimeout(r, 60));
    c2 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(202) }, transports: ['websocket'] });
    await waitForEvent(c2, 'connect');
    const rejoin = await emitAck(c2, 'room:join', { roomId: r1.roomId });
    assert.equal(rejoin.ok, true);
    assert.equal(rejoin.data.room.status, 'accepted');
    assert.equal(rejoin.data.room.currentIndex, 2);

    // (d) & (e) Rớt > grace (> 220ms) -> bị xử thua và 2 bên nhận kết quả giống hệt nhau
    const resC1P = waitForEvent(c1, 'room:result');
    c2.disconnect();
    const resC1 = await resC1P;
    assert.equal(resC1.result.winner, 'challenger');
    assert.equal(resC1.result.forfeitedBy, 202);

    c2 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(202) }, transports: ['websocket'] });
    await waitForEvent(c2, 'connect');
    const rejoinAfter = await emitAck(c2, 'room:join', { roomId: r1.roomId });
    assert.equal(rejoinAfter.data.room.status, 'completed');
    assert.equal(rejoinAfter.data.room.result.matchId, resC1.result.matchId);
    assert.equal(rejoinAfter.data.room.result.winner, resC1.result.winner);
  } finally {
    resetFriendRoomTimings();
    clearFriendRoomRuntimes();
    if (c1) c1.disconnect();
    if (c2) c2.disconnect();
    await new Promise((r) => server.close(r));
  }
});

test('Vá REST trên phòng socket: câu tương lai -> not_current_question; REST answer hợp lệ chốt lượt; /submit -> 409', async () => {
  clearFriendRoomRuntimes();
  setFriendRoomTimings({ joinWaitMs: 300, countdownMs: 30, roundMs: 4000, reconnectGraceMs: 300 });

  const app = express();
  app.use(express.json());
  app.use('/api/arena', arenaRouter);
  const server = http.createServer(app);
  attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const mockDb = createMockDb();
  const quizData = Array.from({ length: 10 }, (_, i) => ({
    category: 'vocabulary',
    question: `Q${i + 1}`,
    options: ['A', 'B', 'C', 'D'],
    correct: 0,
  }));

  let c1;
  let c2;
  try {
    const r1 = await createFriendRoom({
      userId: 101,
      friendId: 202,
      hasTicket: false,
      quizData,
      petSnapshot: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 50, grammar: 50, listen: 50, speak: 50 } },
    }, mockDb);
    await respondFriendRoom(r1.roomId, 202, {
      accept: true,
      petSnapshot: { speciesId: 'mushroom', evolution: 2, skills: { vocab: 50, grammar: 50, listen: 50, speak: 50 } },
    }, mockDb);

    c1 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(101) }, transports: ['websocket'] });
    c2 = ioClient(baseUrl, { path: '/socket.io', auth: { token: signToken(202) }, transports: ['websocket'] });
    await Promise.all([waitForEvent(c1, 'connect'), waitForEvent(c2, 'connect')]);

    const q0P = waitForEvent(c1, 'room:question');
    await emitAck(c1, 'room:join', { roomId: r1.roomId });
    await emitAck(c2, 'room:join', { roomId: r1.roomId });
    await q0P;

    const tok202 = signToken(202);
    // 1) REST answer câu tương lai (questionIndex = 3 khi đang ở 0) -> 400 'not_current_question'
    const futureRes = await fetch(`${baseUrl}/api/arena/friend-room/${r1.roomId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok202}` },
      body: JSON.stringify({ questionIndex: 3, choice: 0 }),
    });
    assert.equal(futureRes.status, 400);
    const futureJson = await futureRes.json();
    assert.equal(futureJson.error, 'not_current_question');

    // 2) REST /submit trên phòng socket -> 409 'socket_mode_room'
    const submitRes = await fetch(`${baseUrl}/api/arena/friend-room/${r1.roomId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok202}` },
      body: JSON.stringify({ answers: [], times: [] }),
    });
    assert.equal(submitRes.status, 409);
    const submitJson = await submitRes.json();
    assert.equal(submitJson.error, 'socket_mode_room');

    // 3) Đối thủ 101 trả lời câu 0 qua socket, sau đó 202 trả lời câu 0 qua REST -> lượt chốt ngay (room:round)!
    const roundP = waitForEvent(c1, 'room:round');
    await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 0, choice: 0 });
    const restAns = await fetch(`${baseUrl}/api/arena/friend-room/${r1.roomId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok202}` },
      body: JSON.stringify({ questionIndex: 0, choice: 1 }),
    });
    assert.equal(restAns.status, 200);
    const roundEvt = await roundP;
    assert.equal(roundEvt.index, 0);
    assert.equal(roundEvt.lastRound.challengerCorrect, true);
    assert.equal(roundEvt.lastRound.opponentCorrect, false);
  } finally {
    resetFriendRoomTimings();
    clearFriendRoomRuntimes();
    if (c1) c1.disconnect();
    if (c2) c2.disconnect();
    await new Promise((r) => server.close(r));
  }
});
