import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { io as ioClient } from 'socket.io-client';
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
} from '../utils/arena-manager.js';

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
      const k = `${uid}:arena_ticket:${refId}`;
      if (ledgerKeys.has(k)) return [{ affectedRows: 0 }];
      ledgerKeys.add(k);
      ledgerRows.push({ userId: uid, currency: 'arena_ticket', amount: -1, refId });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('UPDATE arena_profiles') && sql.includes('tickets = GREATEST(0, tickets - 1)')) {
      const uid = Number(params[0]);
      ticketsMap.set(uid, Math.max(0, (ticketsMap.get(uid) ?? 5) - 1));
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

test('Bước 4 (a): Trừ vé ngay khi phòng bắt đầu (idempotent) và đóng tab giữa trận không hoàn vé', async () => {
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
  // Gọi lần 2 vẫn không trừ 2 lần nhờ INSERT IGNORE ref_id = roomId:userId
  await chargeFriendRoomTickets(rawRoom, mockDb, { forceEnforce: true });

  assert.equal(ticketsMap.get(101), 4);
  assert.equal(ticketsMap.get(202), 4);

  // Đóng tab giữa trận (forfeit) -> không trừ thêm và không hoàn vé
  await forfeitFriendRoom(roomState.roomId, 101, mockDb);
  assert.equal(ticketsMap.get(101), 4);
  assert.equal(ticketsMap.get(202), 4);
});

test('Bước 4 (b, c, d, e): Socket room:answer chống chấm 2 lần, rớt < grace vào lại, rớt > grace xử thua, 2 bên nhận kết quả giống nhau', async () => {
  clearFriendRoomRuntimes();
  setFriendRoomTimings({ roundMs: 4000, reconnectGraceMs: 220 });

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
    // 1) Tạo phòng & ghép 2 client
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

    const join1 = await emitAck(c1, 'room:join', { roomId: r1.roomId });
    const join2 = await emitAck(c2, 'room:join', { roomId: r1.roomId });
    assert.equal(join1.ok, true);
    assert.equal(join2.ok, true);
    assert.equal(join1.data.room.question.correct, undefined); // Không lộ đáp án

    // (b) Gửi lại answer 2 lần ở câu 0 -> lần 2 trả duplicate: true, không chấm 2 lần
    const roundP = waitForEvent(c1, 'room:round');
    const a1First = await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 0, choice: 0 });
    const a1Dup = await emitAck(c1, 'room:answer', { roomId: r1.roomId, index: 0, choice: 1 });
    assert.equal(a1First.ok, true);
    assert.equal(a1Dup.ok, true);
    assert.equal(a1Dup.data.duplicate, true);

    const a2 = await emitAck(c2, 'room:answer', { roomId: r1.roomId, index: 0, choice: 1 });
    assert.equal(a2.ok, true);
    const roundPayload = await roundP;
    assert.equal(roundPayload.lastRound.challengerCorrect, true); // giữ nguyên lựa chọn đầu tiên (0)
    assert.equal(roundPayload.lastRound.opponentCorrect, false);
    assert.ok(Buffer.byteLength(JSON.stringify(roundPayload)) < 1024); // gói < 1 KB

    // (c) Rớt mạng < grace (60ms < 220ms) -> vào lại chơi tiếp được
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
    assert.equal(rejoin.data.room.currentIndex, 1);

    // (d) & (e) Rớt mạng quá grace (> 220ms) -> bị xử thua và 2 bên nhận kết quả giống hệt nhau
    const resC1P = waitForEvent(c1, 'room:result');
    c2.disconnect();
    const resC1 = await resC1P;
    assert.equal(resC1.result.winner, 'challenger');
    assert.equal(resC1.result.forfeitedBy, 202);

    // Bên c2 nối lại sau khi trận đã kết thúc -> room:join vẫn nhận đúng cùng kết quả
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
