import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { safeJson, formatArenaError } from '../../src/utils/safeJson.js';
import { startArenaMatch, cleanupExpiredArenaMatches } from '../utils/arena-match-service.js';

test('Hotfix B1-1: safeJson đọc JSON hợp lệ bình thường', async () => {
  const res = new Response(JSON.stringify({ ok: true, matchId: 42 }), { status: 200 });
  const data = await safeJson(res);
  assert.deepEqual(data, { ok: true, matchId: 42 });
});

test('Hotfix B1-2: safeJson trả { __nonJson: true, status } khi server trả HTML 502', async () => {
  const res = new Response('<html><body>502 Bad Gateway</body></html>', { status: 502 });
  const data = await safeJson(res);
  assert.deepEqual(data, { __nonJson: true, status: 502 });
  const msg = formatArenaError(null, res, data);
  assert.match(msg, /Máy chủ đang khởi động lại.*mã 502/);
});

test('Hotfix B1-3: formatArenaError phân biệt TypeError (mất mạng) và 429', () => {
  const netMsg = formatArenaError(new TypeError('Failed to fetch'), null, null);
  assert.equal(netMsg, 'Mất kết nối mạng, đang thử lại…');

  const rateMsg = formatArenaError(null, { status: 429 }, { error: 'Quá nhiều yêu cầu.' });
  assert.equal(rateMsg, 'Quá nhiều yêu cầu.');
});

test('Hotfix B2-1: Middleware 404 /api/* và error handler luôn trả JSON (không trả HTML)', async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API không tồn tại: ${req.method} ${req.originalUrl}` });
  });
  app.use((err, _req, res, _next) => {
    const status = err?.status || err?.statusCode || (err?.type === 'entity.parse.failed' ? 400 : 500);
    const message = err?.type === 'entity.parse.failed' ? 'Dữ liệu JSON không hợp lệ.' : (err?.message || 'Lỗi server.');
    res.status(status).json({ error: message });
  });

  const server = app.listen(0);
  const port = server.address().port;
  try {
    const r404 = await fetch(`http://127.0.0.1:${port}/api/khong-ton-tai`, { method: 'POST' });
    assert.equal(r404.status, 404);
    const j404 = await r404.json();
    assert.match(j404.error, /API không tồn tại: POST \/api\/khong-ton-tai/);

    const rBadJson = await fetch(`http://127.0.0.1:${port}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad-json',
    });
    assert.equal(rBadJson.status, 400);
    const jBad = await rBadJson.json();
    assert.equal(jBad.error, 'Dữ liệu JSON không hợp lệ.');
  } finally {
    server.close();
  }
});

test('Hotfix B2-2: startArenaMatch idempotent theo clientRequestId (không trừ vé lần 2)', async () => {
  let tickets = 3;
  const matches = [];
  const questions = [];

  const mockDb = {
    async execute(sql, params = []) {
      const q = sql.replace(/\s+/g, ' ').trim();
      if (q.startsWith('SELECT * FROM arena_matches WHERE challenger_id = ? AND client_request_id = ?')) {
        const found = matches.find((m) => m.challenger_id === params[0] && m.client_request_id === params[1]);
        return [[found].filter(Boolean)];
      }
      if (q.startsWith('SELECT question_index, question_json, answered_at_ms FROM arena_match_questions')) {
        return [questions.filter((row) => row.match_id === params[0])];
      }
      if (q.startsWith('SELECT pet_data FROM user_progress')) {
        return [[{ pet_data: JSON.stringify({ activePetId: 'cowdi_1', collection: { cowdi_1: { speciesId: 'cowdi', evolution: 1, skills: {} } } }) }]];
      }
      if (q.startsWith('SELECT * FROM arena_profiles WHERE user_id = ?')) {
        return [[{ user_id: params[0], tickets, lp: 100, tier: 'bronze', wins_this_week: 0, claimed_weekly_chests: '[]', season_id: 'season_1', updated_at: new Date() }]];
      }
      if (q.includes('FROM arena_profiles ap')) {
        return [[]];
      }
      return [[]];
    },
    async getConnection() {
      return {
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},
        async execute(sql, params = []) {
          const q = sql.replace(/\s+/g, ' ').trim();
          if (q.startsWith('SELECT tickets, lp, tier FROM arena_profiles')) {
            return [[{ tickets, lp: 100, tier: 'bronze' }]];
          }
          if (q.startsWith('UPDATE arena_profiles SET tickets = tickets - 1')) {
            tickets -= 1;
            return [{ affectedRows: 1 }];
          }
          if (q.startsWith('INSERT INTO arena_matches')) {
            const id = matches.length + 101;
            matches.push({
              id,
              challenger_id: params[0],
              opponent_id: params[1],
              is_bot: params[2],
              has_ticket: params[3],
              mode: params[5],
              deadline_at: params[6],
              challenger_pet_json: params[7],
              opponent_pet_json: params[8],
              client_request_id: params[11],
            });
            return [{ insertId: id }];
          }
          if (q.startsWith('INSERT INTO arena_match_questions')) {
            // Bulk insert: 6 params per question
            for (let i = 0; i < params.length; i += 6) {
              questions.push({
                match_id: params[i],
                question_index: params[i + 1],
                question_json: params[i + 2],
                answered_at_ms: null,
              });
            }
            return [{ affectedRows: params.length / 6 }];
          }
          return [{ affectedRows: 1 }];
        },
      };
    },
  };

  const first = await startArenaMatch(1, { mode: 'ranked', enforceTickets: true, clientRequestId: 'uuid-123' }, mockDb);
  assert.equal(first.matchId, 101);
  assert.equal(tickets, 2);

  const second = await startArenaMatch(1, { mode: 'ranked', enforceTickets: true, clientRequestId: 'uuid-123' }, mockDb);
  assert.equal(second.matchId, 101);
  assert.equal(second.idempotent, true);
  assert.equal(tickets, 2);
});

test('Hotfix B3-1: cleanupExpiredArenaMatches dùng UTC_TIMESTAMP() và giữ pending khi deadline_at = now + 5 phút', async () => {
  const futureDeadline = new Date(Date.now() + 5 * 60 * 1000);
  const match = { id: 501, challenger_id: 9, status: 'pending', deadline_at: futureDeadline };
  let capturedSql = '';

  const mockDb = {
    async execute(sql) {
      capturedSql = sql;
      assert.match(sql, /UTC_TIMESTAMP\(\)/);
      assert.doesNotMatch(sql, /\bNOW\(\)/);
      // Giả lập MySQL so sánh theo UTC: deadline_at (+5m) > UTC_TIMESTAMP() - 60s -> không trả về
      const cutoffUtcMs = Date.now() - 60 * 1000;
      const expired = match.deadline_at.getTime() < cutoffUtcMs ? [match] : [];
      return [expired];
    },
  };

  const settled = await cleanupExpiredArenaMatches(mockDb);
  assert.equal(settled, 0);
  assert.equal(match.status, 'pending');
  assert.ok(capturedSql.includes('UTC_TIMESTAMP()'));
});
