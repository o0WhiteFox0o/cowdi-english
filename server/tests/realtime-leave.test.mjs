// Rời trận vs mất kết nối trong phòng đấu 2 người (Socket.IO)
// - Rời chủ động (room:leave hoặc REST /forfeit) → đối thủ nhận room:result NGAY, reason 'left'
// - Mất kết nối / tạm rời trang (disconnect, room:away) → đối thủ nhận room:opponent_reconnecting
//   kèm deadlineAt; quay lại kịp (room:join) → room:opponent_reconnected; quá hạn → 'disconnect_timeout'
// Cần MySQL local có user 101/202 (forfeit ghi arena_matches qua pool thật), giống realtime-room.test.mjs.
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
  hasFriendRoomRuntime,
} from '../realtime/friend-room.js';
import { createFriendRoom, respondFriendRoom } from '../utils/arena-manager.js';

const TEST_SECRET = process.env.JWT_SECRET || 'cowdi_test_secret';
process.env.JWT_SECRET = TEST_SECRET;

const sign = (id) => jwt.sign({ id, email: `u${id}@test.local` }, TEST_SECRET, { expiresIn: '1h' });

function mockDb() {
  const today = new Date().toISOString().split('T')[0];
  const exec = async (sql, params = []) => {
    if (sql.includes('SELECT * FROM arena_profiles')) {
      return [[{
        user_id: Number(params[0]), tickets: 5, lp: 250, tier: 'silver', wins_this_week: 0,
        claimed_weekly_chests: '[]', last_ticket_refill: today, last_weekly_reset: today, season_id: 'season_1',
      }]];
    }
    if (sql.includes('FROM users u')) {
      return [[{ display_name: `User ${params[0]}`, pet_data: JSON.stringify({ activePet: { speciesId: 'cowdi', evolution: 1 } }) }]];
    }
    if (sql.trim().startsWith('SELECT')) return [[]];
    return [{ affectedRows: 1 }];
  };
  const conn = { beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {}, execute: exec };
  return { execute: exec, getConnection: async () => conn };
}

const emitAck = (sock, ev, payload) => new Promise((r) => sock.emit(ev, payload, r));
function waitFor(sock, ev, ms = 3000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout waiting for ${ev}`)), ms);
    sock.once(ev, (d) => { clearTimeout(t); resolve(d); });
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function setup() {
  clearFriendRoomRuntimes();
  setFriendRoomTimings({ joinWaitMs: 300, countdownMs: 20, roundMs: 4000, reconnectGraceMs: 400 });
  const app = express();
  app.use(express.json());
  app.use('/api/arena', arenaRouter);
  const server = http.createServer(app);
  attachRealtime(server, { jwtSecret: TEST_SECRET, corsOrigin: '*' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const db = mockDb();
  const room = await createFriendRoom({ userId: 101, friendId: 202, hasTicket: false, petSnapshot: {} }, db);
  await respondFriendRoom(room.roomId, 202, { accept: true }, db);

  const connect = (uid) => ioClient(baseUrl, { path: '/socket.io', auth: { token: sign(uid) }, transports: ['websocket'], reconnection: false });
  const c1 = connect(101);
  const c2 = connect(202);
  await Promise.all([waitFor(c1, 'connect'), waitFor(c2, 'connect')]);
  const q0 = waitFor(c1, 'room:question');
  await emitAck(c1, 'room:join', { roomId: room.roomId });
  await emitAck(c2, 'room:join', { roomId: room.roomId });
  await q0;

  const teardown = async (...extra) => {
    resetFriendRoomTimings();
    clearFriendRoomRuntimes();
    for (const s of [c1, c2, ...extra]) if (s) s.disconnect();
    await new Promise((r) => server.close(r));
  };
  return { baseUrl, roomId: room.roomId, c1, c2, connect, teardown };
}

test('RL-1: room:leave → đối thủ nhận kết quả ngay, lý do "left", phòng được dọn', async () => {
  const ctx = await setup();
  try {
    const resultP = waitFor(ctx.c2, 'room:result', 2000);
    const ack = await emitAck(ctx.c1, 'room:leave', { roomId: ctx.roomId });
    assert.equal(ack.ok, true);
    const evt = await resultP;
    assert.equal(evt.result.winner, 'opponent');
    assert.equal(Number(evt.result.forfeitedBy), 101);
    assert.equal(evt.result.forfeitReason, 'left');
    assert.equal(hasFriendRoomRuntime(ctx.roomId), false);
  } finally {
    await ctx.teardown();
  }
});

test('RL-2: REST /forfeit (dự phòng khi socket offline) cũng báo đối thủ qua Socket.IO — không còn chờ mãi', async () => {
  const ctx = await setup();
  try {
    const resultP = waitFor(ctx.c1, 'room:result', 2000);
    const res = await fetch(`${ctx.baseUrl}/api/arena/friend-room/${ctx.roomId}/forfeit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sign(202)}` },
    });
    assert.equal(res.status, 200);
    const evt = await resultP;
    assert.equal(evt.result.winner, 'challenger');
    assert.equal(evt.result.forfeitReason, 'left');
    assert.equal(hasFriendRoomRuntime(ctx.roomId), false);
  } finally {
    await ctx.teardown();
  }
});

test('RL-3: Mất kết nối rồi vào lại kịp → đối thủ thấy "đang mất kết nối" (có deadlineAt) rồi "đã quay lại", trận tiếp tục', async () => {
  const ctx = await setup();
  let c2b;
  try {
    const awayP = waitFor(ctx.c1, 'room:opponent_reconnecting', 2000);
    ctx.c2.disconnect();
    const away = await awayP;
    assert.equal(away.side, 'opponent');
    assert.ok(away.deadlineAt > Date.now());

    const backP = waitFor(ctx.c1, 'room:opponent_reconnected', 2000);
    c2b = ctx.connect(202);
    await waitFor(c2b, 'connect');
    const join = await emitAck(c2b, 'room:join', { roomId: ctx.roomId });
    assert.equal(join.ok, true);
    assert.equal(join.data.room.status, 'accepted');
    await backP;

    await sleep(600); // quá thời gian giữ chỗ 400ms mà vẫn không bị xử thua
    assert.equal(hasFriendRoomRuntime(ctx.roomId), true);
  } finally {
    await ctx.teardown(c2b);
  }
});

test('RL-4: Tạm rời trang (room:away) không quay lại → hết giữ chỗ xử thua, lý do "disconnect_timeout"', async () => {
  const ctx = await setup();
  try {
    const awayP = waitFor(ctx.c2, 'room:opponent_reconnecting', 2000);
    const resultP = waitFor(ctx.c2, 'room:result', 3000);
    ctx.c1.emit('room:away', { roomId: ctx.roomId });
    const away = await awayP;
    assert.equal(away.side, 'challenger');
    const evt = await resultP;
    assert.equal(evt.result.winner, 'opponent');
    assert.equal(evt.result.forfeitReason, 'disconnect_timeout');
  } finally {
    await ctx.teardown();
  }
});
