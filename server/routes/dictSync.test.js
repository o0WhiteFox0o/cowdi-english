import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  MAX_DETAIL_JSON_BYTES,
  MAX_SAVED_WORDS_PER_USER,
  applyDictWordsToNotebook,
  buildWordStatusMapFromProgress,
  createDictSyncRouter,
  sanitizeDetailJson,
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
          uid, wordId, word, phonetic, pos, meaningVi, contextSentence, detailJson,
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
          detail_json: detailJson ?? prev?.detail_json ?? null,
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

      if (norm.startsWith('SELECT word_progress, srs_data')) {
        return [progressRow ? [progressRow] : []];
      }

      if (norm.startsWith('SELECT notebook, word_progress, srs_data FROM user_progress')) {
        return [progressRow ? [progressRow] : []];
      }

      if (norm.startsWith('UPDATE user_progress SET notebook = ?')) {
        if (progressRow) progressRow.notebook = params[0];
        return [{ affectedRows: progressRow ? 1 : 0 }];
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


// ── Sổ tay từ v3.2 × Cowdi Dict ─────────────────────────────────────────────
const DAY = 86400000;
const at = (iso) => Date.parse(iso);

test('NB-DICT-01: tra 1 từ 5 lần trong cùng ngày → vẫn Đã gặp 1/3, nguồn web', () => {
  let nb = { entries: {} };
  const now = at('2026-12-08T10:00:00Z');
  for (let i = 0; i < 5; i += 1) {
    nb = applyDictWordsToNotebook(nb, [{ word: 'Harvest', meaningVi: 'thu hoạch', seenAt: now - i * 60000 }], { now }).notebook;
  }
  assert.equal(nb.entries.harvest.seenCount, 1);
  assert.equal(nb.entries.harvest.source, 'web');
  assert.equal(nb.entries.harvest.status, 'seen');
});

test('NB-DICT-02: tra ở 5 ngày khác nhau → Đã nhớ', () => {
  let nb = { entries: {} };
  const d0 = at('2026-12-01T03:00:00Z');
  for (let i = 0; i < 5; i += 1) {
    const t = d0 + i * DAY;
    nb = applyDictWordsToNotebook(nb, [{ word: 'ferry', meaningVi: 'phà', seenAt: t }], { now: t }).notebook;
  }
  assert.equal(nb.entries.ferry.seenCount, 5);
  assert.equal(nb.entries.ferry.status, 'remembered');
});

test('NB-DICT-03: ngày tra tính theo giờ Việt Nam (6h sáng VN = 23h hôm trước UTC)', () => {
  const t = at('2026-12-07T23:30:00Z'); // 06:30 ngày 08/12 giờ VN
  const { notebook } = applyDictWordsToNotebook({ entries: {} }, [{ word: 'cow', meaningVi: 'con bò', seenAt: t }], { now: t });
  assert.equal(notebook.entries.cow.firstSeenDay, '2026-12-08');
});

test('NB-DICT-04: wordStatusMap ưu tiên Sổ tay từ (known / review / learning)', () => {
  const map = buildWordStatusMapFromProgress({
    notebook: JSON.stringify({ entries: {
      dog: { word: 'dog', meaning: 'chó', seenCount: 3, correctCount: 0, firstSeenDay: '2026-11-01', lastSeenDay: '2026-11-01' },
      cat: { word: 'cat', meaning: 'mèo', seenCount: 1, correctCount: 0, mayForget: true, firstSeenDay: '2026-11-01', lastSeenDay: '2026-12-07' },
      sun: { word: 'sun', meaning: 'mặt trời', seenCount: 2, correctCount: 1, firstSeenDay: '2026-12-01', lastSeenDay: '2026-12-07' },
    } }),
    word_progress: JSON.stringify({ dog: { points: 0, wrongPending: true }, bird: { points: 1 } }),
  }, '2026-12-08');
  assert.deepEqual(map, { dog: 'known', cat: 'review', sun: 'learning', bird: 'learning' });
});

test('NB-DICT-05: POST /api/dict/sync ghi lần gặp vào user_progress.notebook', async () => {
  const progressRow = { notebook: JSON.stringify({ entries: {}, lastQuiz: null, milestonesReached: [] }) };
  const mockDb = createInMemoryDictDb({ progressRow });
  const router = createDictSyncRouter({
    db: mockDb,
    authMiddleware: (req, _res, next) => { req.user = { id: 7 }; next(); },
  });
  await withServer(router, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/dict/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: [{ wordId: 'resilient', word: 'resilient', meaningVi: 'kiên cường', lookupCount: 4, updatedAt: Date.now() }] }),
    });
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.wordStatusMap.resilient, 'learning');
  });
  const nb = JSON.parse(progressRow.notebook);
  assert.equal(nb.entries.resilient.seenCount, 1);
  assert.equal(nb.entries.resilient.source, 'web');
});

test('PR4-DICT-01: sanitizeDetailJson cắt <= 4 KB, xoá <script> và bỏ qua cấu trúc sai', () => {
  // 10 KB detail payload
  const huge = {
    alt: Array.from({ length: 8 }, (_, i) => `<b>nghĩa ${i}</b> ${'x'.repeat(180)}`),
    defs: Array.from({ length: 6 }, (_, i) => ({
      pos: 'noun',
      vi: `<script>alert(1)</script> nghĩa chi tiết ${i} ${'a'.repeat(280)}`,
      example: `<img onerror=x> example sentence ${i} ${'b'.repeat(280)}`,
    })),
    cowdi: {
      topicVi: 'Động vật',
      tip: '<i>mẹo</i> ' + 'c'.repeat(390),
      example: 'ex ' + 'd'.repeat(290),
      exampleVi: 'vi ' + 'e'.repeat(290),
    },
  };
  const clean = sanitizeDetailJson(huge);
  assert.ok(clean);
  assert.ok(Buffer.byteLength(clean.jsonStr, 'utf8') <= MAX_DETAIL_JSON_BYTES);
  assert.ok(!clean.jsonStr.includes('<script>'));
  assert.ok(!clean.jsonStr.includes('<img'));
  assert.equal(clean.obj.v, 1);
  assert.ok(clean.obj.alt.length <= 5);
  assert.ok(clean.obj.defs.length <= 4);

  // Cấu trúc sai -> null
  assert.equal(sanitizeDetailJson('not-an-object'), null);
  assert.equal(sanitizeDetailJson([]), null);
  assert.equal(sanitizeDetailJson({}), null);
});

test('PR4-DICT-02: POST /api/dict/saved lưu detail_json, bản ghi cũ không có detail_json vẫn trả null an toàn', async () => {
  const mockDb = createInMemoryDictDb();
  // Chèn sẵn 1 bản ghi cũ không có detail_json
  mockDb.rowsByUser.set(9, new Map([
    ['legacy', {
      word_id: 'legacy',
      word: 'legacy',
      phonetic: '',
      pos: 'noun',
      meaning_vi: 'di sản',
      context_sentence: null,
      source_domain: 'bbc.com',
      source_title: '',
      lookup_count: 1,
      client_saved_at: '2026-12-01 00:00:00',
      updated_at: '2026-12-01 00:00:00',
    }],
  ]));
  const router = createDictSyncRouter({
    db: mockDb,
    authMiddleware: (req, _res, next) => { req.user = { id: 9 }; next(); },
  });
  await withServer(router, async (baseUrl) => {
    const postRes = await fetch(`${baseUrl}/api/dict/saved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wordId: 'lantern',
        word: 'lantern',
        meaningVi: 'đèn lồng',
        detail: {
          alt: ['lồng đèn', '<b>đèn bão</b>'],
          defs: [{ pos: 'n', vi: 'đèn lồng <script>bad()</script>', example: 'Hold the lantern.' }],
          cowdi: null,
          v: 1,
        },
      }),
    });
    const postData = await postRes.json();
    assert.equal(postData.ok, true);
    assert.equal(postData.detail.alt[1], 'đèn bão');
    assert.ok(!postData.detail.defs[0].vi.includes('<script>'));

    const getRes = await fetch(`${baseUrl}/api/dict/saved`);
    const getData = await getRes.json();
    assert.equal(getData.ok, true);
    const legacyRow = getData.items.find((x) => x.wordId === 'legacy');
    const lanternRow = getData.items.find((x) => x.wordId === 'lantern');
    assert.equal(legacyRow.detail, null);
    assert.equal(lanternRow.detail.v, 1);
    assert.equal(lanternRow.detail.defs[0].example, 'Hold the lantern.');
  });
});
