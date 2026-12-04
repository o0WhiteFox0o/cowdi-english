import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  MAX_SAVED_WORDS_PER_USER,
  buildWordStatusMapFromProgress,
  createDictSyncRouter,
  sanitizeDomain,
  stripHtmlAndTrim,
} from './dictSync.js';

/** Mock MySQL in-memory cho bảng user_saved_words và đọc user_progress */
function createInMemoryDictDb({ forcedCount = null, progressRow = null } = {}) {
  const rowsByUser = new Map(); // userId -> Map(wordId -> row)
  const executedSql = [];

  function getUserMap(uid) {
    if (!rowsByUser.has(uid)) rowsByUser.set(uid, new Map());
    return rowsByUser.get(uid);
  }

  return {
    executedSql,
    rowsByUser,
    async execute(sql, params = []) {
      const norm = sql.replace(/\s+/g, ' ').trim();
      executedSql.push(norm);

      if (norm.startsWith('SELECT COUNT(*) AS cnt FROM user_saved_words')) {
        const uid = params[0];
        const cnt = forcedCount !== null ? forcedCount : getUserMap(uid).size;
        return [[{ cnt }]];
      }

      if (norm.startsWith('SELECT id FROM user_saved_words WHERE user_id = ? AND word_id = ?')) {
        const [uid, wordId] = params;
        const found = getUserMap(uid).get(wordId);
        return [found ? [{ id: 1 }] : []];
      }

      if (norm.startsWith('DELETE FROM user_saved_words WHERE user_id = ? AND word_id = ?')) {
        const [uid, wordId] = params;
        const existed = getUserMap(uid).delete(wordId);
        return [{ affectedRows: existed ? 1 : 0 }];
      }

      if (norm.startsWith('INSERT INTO user_saved_words')) {
        const [
          uid, wordId, word, phonetic, pos, meaningVi, contextSentence,
          sourceDomain, sourceTitle, sourceType, lookupCount, clientSavedAt,
        ] = params;
        const map = getUserMap(uid);
        const prev = map.get(wordId);
        const nowIso = new Date().toISOString().slice(0, 19).replace('T', ' ');
        map.set(wordId, {
          word_id: wordId,
          word,
          phonetic: phonetic || prev?.phonetic || '',
          pos: pos || prev?.pos || '',
          meaning_vi: meaningVi,
          context_sentence: contextSentence ?? prev?.context_sentence ?? null,
          source_domain: sourceDomain || prev?.source_domain || '',
          source_title: sourceTitle || prev?.source_title || '',
          source_type: sourceType,
          lookup_count: Math.max(prev?.lookup_count || 0, lookupCount),
          client_saved_at: clientSavedAt,
          updated_at: nowIso,
        });
        return [{ affectedRows: 1 }];
      }

      if (norm.startsWith('SELECT word_id, word, phonetic')) {
        const uid = params[0];
        const items = Array.from(getUserMap(uid).values());
        return [items];
      }

      if (norm.startsWith('SELECT word_progress, srs_data FROM user_progress')) {
        return [progressRow ? [progressRow] : []];
      }

      throw new Error(`Unhandled SQL in mock: ${norm}`);
    },
    async query(sql, params = []) {
      return this.execute(sql, params);
    },
  };
}

async function withServer(router, fn) {
  const app = express();
  app.use(express.json());
  app.use('/api/dict', router);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('TC-DICT-08 & Privacy: stripHtmlAndTrim và sanitizeDomain cắt sạch mã độc & query nhạy cảm', () => {
  assert.equal(
    stripHtmlAndTrim('<img src=x onerror=alert(1)>kiên cường', 500),
    'kiên cường'
  );
  assert.equal(
    sanitizeDomain('https://www.bbc.com/news/world?token=secret123#top'),
    'bbc.com'
  );
  assert.deepEqual(
    buildWordStatusMapFromProgress({
      word_progress: JSON.stringify({
        dog: { points: 5, wrongPending: false },
        chase: { points: 2, wrongPending: false },
        caveat: { points: 0, wrongPending: true },
      }),
    }),
    { dog: 'known', chase: 'learning', caveat: 'review' }
  );
});

test('TC-DICT-07 & TC-DICT-09: POST /api/dict/sync gộp từ, trả wordStatusMap, xoá từ và KHÔNG đụng vào ví Sữa', async () => {
  const mockDb = createInMemoryDictDb({
    progressRow: {
      word_progress: JSON.stringify({ starter: { points: 4, wrongPending: false } }),
    },
  });
  const fakeAuth = (req, _res, next) => {
    req.user = { id: 42 };
    next();
  };
  const router = createDictSyncRouter({ db: mockDb, authMiddleware: fakeAuth });

  await withServer(router, async (baseUrl) => {
    // 1. Đồng bộ thêm 2 từ mới
    const syncRes = await fetch(`${baseUrl}/api/dict/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lastSyncAt: null,
        changes: [
          {
            word: 'Starter',
            phonetic: '/ˈstɑɹtɚ/',
            pos: 'danh từ',
            meaningVi: '<b>người mới bắt đầu</b>',
            contextSentence: "I'm just a slow starter.",
            sourceDomain: 'https://www.bbc.com/learning?token=abc',
            savedAt: Date.now(),
          },
          {
            word: 'Resilient',
            meaningVi: 'kiên cường',
            savedAt: Date.now(),
          },
        ],
      }),
    });
    assert.equal(syncRes.status, 200);
    const body = await syncRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.totalSaved, 2);
    assert.equal(body.limit, MAX_SAVED_WORDS_PER_USER);
    assert.equal(body.wordStatusMap.starter, 'known');

    const savedStarter = body.items.find((x) => x.wordId === 'starter');
    assert.equal(savedStarter.meaningVi, 'người mới bắt đầu');
    assert.equal(savedStarter.sourceDomain, 'bbc.com');

    // 2. Đọc qua GET /api/dict/saved (dùng cho ReviewPage)
    const getRes = await fetch(`${baseUrl}/api/dict/saved?limit=20&offset=0`);
    const getBody = await getRes.json();
    assert.equal(getBody.total, 2);

    // 3. Xoá lẻ 1 từ qua DELETE /api/dict/saved/:wordId
    const delRes = await fetch(`${baseUrl}/api/dict/saved/resilient`, { method: 'DELETE' });
    const delBody = await delRes.json();
    assert.equal(delBody.ok, true);
    assert.equal(delBody.deleted, 1);

    // 4. Đảm bảo không có bất kỳ câu SQL nào chạm tới wallet_ledger / wallet_balances / total_xp
    const touchedEconomy = mockDb.executedSql.some((s) =>
      /wallet_ledger|wallet_balances|total_xp|available_xp/i.test(s)
    );
    assert.equal(touchedEconomy, false, 'Tuyệt đối không được ghi ví Sữa từ API từ điển');
  });
});

test('DEC-DICT-06: Trả mã 409 SAVED_LIMIT_REACHED khi vượt 5.000 từ lưu/tài khoản', async () => {
  const mockDb = createInMemoryDictDb({ forcedCount: 5000 });
  const fakeAuth = (req, _res, next) => {
    req.user = { id: 99 };
    next();
  };
  const router = createDictSyncRouter({ db: mockDb, authMiddleware: fakeAuth });

  await withServer(router, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/dict/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        changes: [{ word: 'overflowword', meaningVi: 'quá trần' }],
      }),
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.equal(body.code, 'SAVED_LIMIT_REACHED');
    assert.equal(body.limit, 5000);
  });
});
