import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import { io as ioClient } from 'socket.io-client';
import { attachRealtime } from '../realtime/index.js';
import {
  clearMatchmakingQueue,
  scanMatchmakingQueue,
  setMatchmakingWaitMsForTest,
} from '../realtime/matchmaking.js';
import {
  setFriendRoomTimings,
  resetFriendRoomTimings,
  clearFriendRoomRuntimes,
} from '../realtime/friend-room.js';
import {
  createFriendRoom,
  respondFriendRoom,
  finalizeFriendRoomMatch,
} from '../utils/arena-manager.js';

const TEST_SECRET = process.env.JWT_SECRET || 'cowdi_test_secret';
process.env.JWT_SECRET = TEST_SECRET;

function signToken(userId) {
  return jwt.sign({ id: userId, email: `u${userId}@test.local`, display_name: `User ${userId}` }, TEST_SECRET, {
    expiresIn: '1h',
  });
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

function createMockDb() {
  const ledgerRows = [];
  const handleExec = async (sql, params = []) => {
    if (sql.includes('SELECT * FROM arena_profiles')) {
      const uid = Number(params[0]);
      return [[{
        user_id: uid,
        tickets: 5,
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
      return [[{ tickets: 5, lp: 250, wins_this_week: 0 }]];
    }
    if (sql.includes('FROM users u')) {
      const uid = Number(params[0]);
      return [[{
        display_name: `User ${uid}`,
        pet_data: JSON.stringify({ activePet: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } } }),
      }]];
    }
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 0 }]];
    if (sql.includes('INSERT INTO wallet_ledger')) {
      ledgerRows.push(params);
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('INSERT INTO arena_matches')) return [{ insertId: 7777 }];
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
    ledgerRows,
    execute: handleExec,
    getConnection: async () => conn,
  };
}

test('Realtime (1): Token sai bị từ chối khi handshake', async () => {
  const server = http.createServer();
  attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const badClient = ioClient(baseUrl, {
    path: '/socket.io',
    auth: { token: 'invalid.jwt.token' },
    transports: ['websocket'],
    reconnection: false,
  });

  try {
    const err = await waitForEvent(badClient, 'connect_error', 3000);
    assert.equal(err.message, 'unauthorized');
  } finally {
    badClient.disconnect();
    await new Promise((r) => server.close(r));
  }
});

test('Realtime (2): Vượt rate limit (> 10 sự kiện/giây) bị ack rate_limited', async () => {
  const server = http.createServer();
  attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const c = ioClient(baseUrl, {
    path: '/socket.io',
    auth: { token: signToken(301) },
    transports: ['websocket'],
  });

  try {
    await waitForEvent(c, 'connect');
    const results = await Promise.all(
      Array.from({ length: 14 }, () => emitAck(c, 'lobby:join', {}))
    );
    const rateLimitedHits = results.filter((r) => r && r.ok === false && r.error === 'rate_limited');
    assert.ok(rateLimitedHits.length >= 1, 'Phải chặn khi vượt 10 sự kiện/giây');
  } finally {
    c.disconnect();
    await new Promise((r) => server.close(r));
  }
});

test('Realtime (3): Hàng đợi timeout sau hết hạn và thưởng phòng chỉ cấp 1 lần', async () => {
  clearMatchmakingQueue();
  setMatchmakingWaitMsForTest(120);

  const server = http.createServer();
  const io = attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Test timeout trên hàng đợi (không có đối thủ -> nhận matchmaking:timeout)
  const cSolo = ioClient(baseUrl, {
    path: '/socket.io',
    auth: { token: signToken(401) },
    transports: ['websocket'],
  });

  try {
    await waitForEvent(cSolo, 'connect');
    // Chống phụ thuộc DB thật: giả lập timeout trực tiếp qua scanMatchmakingQueue khi expiresAt đã qua
    // (Nếu có MySQL local thì matchmaking:join cũng chạy thật; ở đây dùng mockDb kiểm tra cả finalize 1 lần)
    const timeoutP = waitForEvent(cSolo, 'matchmaking:timeout', 2500);
    // Thử join thật; nếu DB local không có user 401 thì vẫn kiểm tra finalizeFriendRoomMatch bên dưới
    const joinRes = await emitAck(cSolo, 'matchmaking:join', {});
    if (joinRes.ok) {
      await new Promise((r) => setTimeout(r, 160));
      await scanMatchmakingQueue(io, createMockDb());
      const tEvt = await timeoutP;
      assert.ok(tEvt.waitMs > 0);
    } else {
      // Hủy wait timeoutP tránh unhandled nếu DB local không có user 401
      timeoutP.catch(() => {});
    }

    // Kiểm tra thưởng chỉ cấp 1 lần dù gọi finalizeFriendRoomMatch 2 lần liên tiếp
    const mockDb = createMockDb();
    const quizData = Array.from({ length: 10 }, () => ({
      category: 'vocabulary',
      question: 'Q?',
      options: ['A', 'B', 'C', 'D'],
      correct: 0,
    }));
    const room = await createFriendRoom({
      userId: 101,
      friendId: 202,
      hasTicket: true,
      quizData,
      petSnapshot: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 50, grammar: 50, listen: 50, speak: 50 } },
    }, mockDb);
    await respondFriendRoom(room.roomId, 202, {
      accept: true,
      petSnapshot: { speciesId: 'mushroom', evolution: 2, skills: { vocab: 20, grammar: 20, listen: 20, speak: 20 } },
    }, mockDb);

    const res1 = await finalizeFriendRoomMatch(room.roomId, mockDb);
    const ledgerCountAfter1 = mockDb.ledgerRows.length;
    const res2 = await finalizeFriendRoomMatch(room.roomId, mockDb);
    assert.equal(res1.matchId, res2.matchId);
    assert.equal(mockDb.ledgerRows.length, ledgerCountAfter1);
  } finally {
    setMatchmakingWaitMsForTest(null);
    clearMatchmakingQueue();
    resetFriendRoomTimings();
    clearFriendRoomRuntimes();
    cSolo.disconnect();
    await new Promise((r) => server.close(r));
  }
});
