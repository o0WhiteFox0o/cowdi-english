/**
 * Load test Socket.IO Đấu trường:
 * - Mặc định chạy với server local: http://localhost:3001
 * - Từ chối chạy nếu URL là cowdi.net trừ khi truyền cờ --i-know-production
 * - Có thể truyền --self-host để tự bật HTTP + Socket.IO server local kiểm thử độc lập
 * - Mặc định mở 300 kết nối (100 vào hàng đợi/lobby, 50 cặp đánh phòng 2 người 10 câu)
 *
 * Ví dụ:
 *   node scripts/load-test-realtime.mjs
 *   node scripts/load-test-realtime.mjs --self-host --fast
 *   node scripts/load-test-realtime.mjs --url=http://localhost:3001
 */

import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { io as ioClient } from 'socket.io-client';

const serverRequire = createRequire(pathToFileURL(path.resolve('server/package.json')).href);
const jwt = serverRequire('jsonwebtoken');

const args = process.argv.slice(2);
const getArg = (prefix, fallback = null) => {
  const hit = args.find((a) => a.startsWith(`${prefix}=`));
  return hit ? hit.slice(prefix.length + 1) : fallback;
};
const hasFlag = (flag) => args.includes(flag);

const targetUrl = getArg('--url', process.env.LOAD_TEST_URL || 'http://localhost:3001');
const allowProd = hasFlag('--i-know-production');
const selfHost = hasFlag('--self-host');
const fastMode = hasFlag('--fast');

if (/cowdi\.net/i.test(targetUrl) && !allowProd) {
  console.error('❌ TỪ CHỐI CHẠY: Script kiểm thử tải không được phép bắn vào cowdi.net nếu thiếu cờ --i-know-production.');
  process.exit(1);
}

const TOTAL_CONNECTIONS = Number(getArg('--connections', 300));
const QUEUE_CONNECTIONS = Number(getArg('--queue', 100));
const ROOM_PAIRS = Number(getArg('--pairs', 50)); // 50 cặp = 100 kết nối
const JWT_SECRET = process.env.JWT_SECRET || 'cowdi_test_secret';

function signToken(userId) {
  return jwt.sign({ id: userId, email: `load${userId}@test.local`, display_name: `LoadUser ${userId}` }, JWT_SECRET, {
    expiresIn: '1h',
  });
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.floor((p / 100) * sortedArr.length));
  return sortedArr[idx];
}

async function fetchHealthRss(baseUrl) {
  try {
    const r = await fetch(`${baseUrl}/health`);
    if (!r.ok) return null;
    const d = await r.json();
    return d?.rssMB ?? null;
  } catch {
    return null;
  }
}

async function run() {
  let localServer = null;
  let effectiveUrl = targetUrl;

  if (selfHost) {
    process.env.JWT_SECRET = JWT_SECRET;
    const { attachRealtime, getRealtimeStats } = await import(
      pathToFileURL(path.resolve('server/realtime/index.js')).href
    );
    const { setFriendRoomTimings, resetFriendRoomTimings } = await import(
      pathToFileURL(path.resolve('server/realtime/friend-room.js')).href
    );
    if (fastMode) {
      setFriendRoomTimings({ joinWaitMs: 5000, countdownMs: 50, roundMs: 15000, reconnectGraceMs: 20000 });
    }
    localServer = http.createServer((req, res) => {
      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'ok',
          rssMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
          realtime: getRealtimeStats(),
        }));
        return;
      }
      res.writeHead(404);
      res.end();
    });
    attachRealtime(localServer, { jwtSecret: JWT_SECRET, corsOrigin: '*' });
    await new Promise((r) => localServer.listen(0, '127.0.0.1', r));
    effectiveUrl = `http://127.0.0.1:${localServer.address().port}`;
    localServer._resetTimings = resetFriendRoomTimings;
  }

  console.log(`🚀 Bắt đầu Load Test: url=${effectiveUrl}, total=${TOTAL_CONNECTIONS}, queue=${QUEUE_CONNECTIONS}, pairs=${ROOM_PAIRS}`);
  const rssBefore = await fetchHealthRss(effectiveUrl);
  const cpuBefore = process.cpuUsage();
  const ackLatencies = [];
  let errorCount = 0;

  // Mở 300 kết nối Socket.IO theo đợt 30 socket/40ms (tránh nghẽn TCP backlog 1 tick trên Windows)
  const sockets = [];
  const BATCH_SIZE = 30;
  for (let start = 0; start < TOTAL_CONNECTIONS; start += BATCH_SIZE) {
    const end = Math.min(TOTAL_CONNECTIONS, start + BATCH_SIZE);
    const batchPromises = [];
    for (let i = start; i < end; i += 1) {
      batchPromises.push(new Promise((resolve) => {
        const uid = 10000 + i;
        const sock = ioClient(effectiveUrl, {
          path: '/socket.io',
          auth: { token: signToken(uid) },
          transports: ['websocket'],
          reconnection: false,
        });
        const timer = setTimeout(() => {
          errorCount += 1;
          resolve(null);
        }, 15000);
        sock.once('connect', () => {
          clearTimeout(timer);
          sockets.push({ uid, sock });
          resolve(sock);
        });
        sock.once('connect_error', () => {
          clearTimeout(timer);
          errorCount += 1;
          resolve(null);
        });
      }));
    }
    await Promise.all(batchPromises);
    if (end < TOTAL_CONNECTIONS) {
      await new Promise((r) => setTimeout(r, 40));
    }
  }
  console.log(`✅ Đã kết nối: ${sockets.length}/${TOTAL_CONNECTIONS} socket (lỗi kết nối: ${errorCount})`);

  const emitAckTimed = (sock, event, payload) => new Promise((resolve) => {
    const t0 = performance.now();
    sock.timeout(5000).emit(event, payload, (err, res) => {
      const dt = performance.now() - t0;
      ackLatencies.push(dt);
      if (err || !res?.ok) errorCount += 1;
      resolve(res || { ok: false });
    });
  });

  // 100 kết nối vào lobby + hàng đợi (nếu có DB thật); ở self-host kiểm tra lobby:join + presence:list
  const queueGroup = sockets.slice(0, Math.min(QUEUE_CONNECTIONS, sockets.length));
  await Promise.all(
    queueGroup.map(({ sock }) => emitAckTimed(sock, 'lobby:join', {}))
  );

  // Nếu self-host: tạo 50 cặp đánh phòng 2 người 10 câu (mockDb in-memory) và đo độ lệch kết quả
  let mismatchedMatches = 0;
  if (selfHost) {
    const { createFriendRoom, respondFriendRoom } = await import(
      pathToFileURL(path.resolve('server/utils/arena-manager.js')).href
    );
    const mockDb = {
      execute: async (sql, params = []) => {
        if (sql.includes('SELECT * FROM arena_profiles')) {
          return [[{
            user_id: Number(params[0]), tickets: 5, lp: 250, tier: 'silver', wins_this_week: 0,
            claimed_weekly_chests: '[]', last_ticket_refill: '2026-11-29', last_weekly_reset: '2026-11-29', season_id: 'season_1',
          }]];
        }
        if (sql.includes('SELECT tickets, lp, wins_this_week')) return [[{ tickets: 5, lp: 250, wins_this_week: 0 }]];
        if (sql.includes('FROM users u')) {
          return [[{
            display_name: `User ${params[0]}`,
            pet_data: JSON.stringify({ activePet: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } } }),
          }]];
        }
        if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 0 }]];
        if (sql.includes('INSERT INTO arena_matches')) return [{ insertId: 1 }];
        return [{ affectedRows: 1 }];
      },
      getConnection: async () => ({
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        execute: async (sql, params = []) => mockDb.execute(sql, params),
      }),
    };

    const roomSockets = sockets.slice(QUEUE_CONNECTIONS, QUEUE_CONNECTIONS + ROOM_PAIRS * 2);
    const quizData = Array.from({ length: 10 }, (_, idx) => ({
      category: 'vocabulary',
      question: `Load Q${idx + 1}`,
      options: ['A', 'B', 'C', 'D'],
      correct: 0,
    }));

    const pairTasks = [];
    for (let p = 0; p + 1 < roomSockets.length; p += 2) {
      const a = roomSockets[p];
      const b = roomSockets[p + 1];
      pairTasks.push((async () => {
        const created = await createFriendRoom({
          userId: a.uid,
          friendId: b.uid,
          hasTicket: false,
          quizData,
          petSnapshot: { speciesId: 'cowdi', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } },
        }, mockDb);
        await respondFriendRoom(created.roomId, b.uid, {
          accept: true,
          petSnapshot: { speciesId: 'mushroom', evolution: 2, skills: { vocab: 40, grammar: 40, listen: 40, speak: 40 } },
        }, mockDb);

        let resA = null;
        let resB = null;
        const donePromise = new Promise((resolve) => {
          const checkDone = () => {
            if (resA && resB) resolve();
          };
          a.sock.on('room:result', (d) => { resA = d?.result; checkDone(); });
          b.sock.on('room:result', (d) => { resB = d?.result; checkDone(); });
        });

        a.sock.on('room:question', async (qPayload) => {
          if (qPayload?.roomId !== created.roomId) return;
          // Trong fastMode giữ >= 110ms/câu để 10 câu (~1.1s) không chạm trần rate limit 10 sự kiện/giây
          const delayA = fastMode ? 110 + Math.floor(Math.random() * 30) : 1000 + Math.floor(Math.random() * 7000);
          const delayB = fastMode ? 110 + Math.floor(Math.random() * 30) : 1000 + Math.floor(Math.random() * 7000);
          setTimeout(() => {
            emitAckTimed(a.sock, 'room:answer', { roomId: created.roomId, index: qPayload.index, choice: 0 });
          }, delayA);
          setTimeout(() => {
            emitAckTimed(b.sock, 'room:answer', { roomId: created.roomId, index: qPayload.index, choice: Math.random() < 0.5 ? 0 : 1 });
          }, delayB);
        });

        await Promise.all([
          emitAckTimed(a.sock, 'room:join', { roomId: created.roomId }),
          emitAckTimed(b.sock, 'room:join', { roomId: created.roomId }),
        ]);

        await donePromise;
        if (!resA || !resB || resA.winner !== resB.winner || resA.challengerScore !== resB.challengerScore) {
          mismatchedMatches += 1;
        }
      })());
    }
    await Promise.all(pairTasks);
  }

  const rssAfter = await fetchHealthRss(effectiveUrl);
  const cpuDiff = process.cpuUsage(cpuBefore);
  ackLatencies.sort((a, b) => a - b);
  const p50 = Math.round(percentile(ackLatencies, 50) * 100) / 100;
  const p95 = Math.round(percentile(ackLatencies, 95) * 100) / 100;
  const rssDelta = rssBefore != null && rssAfter != null ? rssAfter - rssBefore : null;

  console.log('--- KẾT QUẢ LOAD TEST ---');
  console.log(`RAM (rssMB): trước=${rssBefore ?? 'N/A'} MB -> sau=${rssAfter ?? 'N/A'} MB (tăng=${rssDelta ?? 'N/A'} MB)`);
  console.log(`CPU (load-runner): user=${Math.round(cpuDiff.user / 1000)}ms sys=${Math.round(cpuDiff.system / 1000)}ms`);
  console.log(`Ack latency: count=${ackLatencies.length} p50=${p50}ms p95=${p95}ms`);
  console.log(`Lỗi=${errorCount} | Trận lệch kết quả=${mismatchedMatches}`);

  for (const { sock } of sockets) sock.disconnect();
  if (localServer) {
    localServer._resetTimings?.();
    await new Promise((r) => localServer.close(r));
  }

  const passed =
    errorCount === 0 &&
    mismatchedMatches === 0 &&
    p95 < 200 &&
    (rssDelta === null || rssDelta < 150);

  if (!passed) {
    console.error('❌ KHÔNG ĐẠT NGƯỠNG LOAD TEST!');
    process.exit(1);
  }
  console.log('✅ ĐẠT NGƯỠNG LOAD TEST (RSS tăng < 150 MB, p95 ack < 200 ms, 0 lệch kết quả).');
  process.exit(0);
}

run().catch((err) => {
  console.error('Load test error:', err);
  process.exit(1);
});
