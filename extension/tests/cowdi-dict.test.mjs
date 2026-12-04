import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  findInCowdiLexicon,
  getLemmaCandidates,
  isSingleWordOrShortTerm,
  normalizeWordId,
} from '../src/shared/lemmatizer.js';
import {
  cleanDomain,
  getActiveSavedWordsList,
  setAuthState,
  storageSet,
  toggleDomainDisabled,
  toggleSaveWord,
} from '../src/shared/storage.js';
import { LIMITS, STORAGE_KEYS } from '../src/shared/constants.js';
import { getCachedLookup, setCachedLookup } from '../src/background/cacheStore.js';
import { syncAuthFromWebBridge } from '../src/background/syncClient.js';
import { getAuthState, getSavedWordsStore } from '../src/shared/storage.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const lexiconJson = JSON.parse(
  readFileSync(join(__dirname, '..', 'public', 'cowdi-lexicon.json'), 'utf8')
);

test('TC-DICT-01: Lemmatizer đưa từ chia/số nhiều về nguyên mẫu và khớp kho từ Cowdi', () => {
  assert.ok(getLemmaCandidates('dogs').includes('dog'));
  assert.ok(getLemmaCandidates('chasing').includes('chase'));
  assert.ok(getLemmaCandidates('running').includes('run'));
  assert.ok(getLemmaCandidates('went').includes('go'));
  assert.ok(getLemmaCandidates('children').includes('child'));
  assert.ok(getLemmaCandidates('puppies').includes('puppy'));
  assert.ok(getLemmaCandidates("dog's").includes('dog'));

  const dogMatch = findInCowdiLexicon('Dogs', lexiconJson.entries);
  assert.ok(dogMatch, 'Phải tìm thấy "Dogs" -> "dog" trong cowdi-lexicon.json');
  assert.equal(dogMatch.wordId, 'dog');
  assert.equal(dogMatch.entry.m, 'Chó');
  assert.ok(dogMatch.entry.t.length > 0, 'Phải có memoryTip');
  assert.equal(dogMatch.entry.i, undefined, 'Không được chứa trường emoji illustration');

  // Kiểm tra từ học thuật C1 từ ALL_LESSONS cũng được đóng gói
  const c1Match = findInCowdiLexicon('Advocates', lexiconJson.entries);
  assert.ok(c1Match, 'Phải tìm thấy "Advocates" -> "advocate" từ bài học C1');
  assert.equal(c1Match.entry.p, '/ˈædvəkeɪt/');

  assert.equal(isSingleWordOrShortTerm('resilient'), true);
  assert.equal(isSingleWordOrShortTerm('hot dog'), true);
  assert.equal(isSingleWordOrShortTerm('The dog is chasing its tail.'), false);
  assert.equal(normalizeWordId('  "Resilient!" '), 'resilient');
});

test('TC-DICT-02: LRU Cache lưu kết quả, hết hạn sau TTL 30 ngày và thu hồi khi quá 500 mục', async () => {
  await storageSet(STORAGE_KEYS.CACHE, { order: [], items: {} });
  const t0 = 1_700_000_000_000;

  await setCachedLookup('auto', 'vi', 'Dog', { q: 'Dog', translatedText: 'Chó' }, t0);
  const hit = await getCachedLookup('auto', 'vi', 'dog', t0 + 1000);
  assert.equal(hit?.translatedText, 'Chó');

  // Hết hạn sau 31 ngày
  const expired = await getCachedLookup(
    'auto',
    'vi',
    'dog',
    t0 + LIMITS.CACHE_TTL_MS + 10_000
  );
  assert.equal(expired, null);

  // Kiểm tra giới hạn tối đa 500 mục
  for (let i = 0; i < 505; i += 1) {
    await setCachedLookup('en', 'vi', `word_${i}`, { q: `word_${i}`, translatedText: `nghĩa ${i}` }, t0 + i);
  }
  const evictedFirst = await getCachedLookup('en', 'vi', 'word_0', t0 + 600);
  const newestKept = await getCachedLookup('en', 'vi', 'word_504', t0 + 600);
  assert.equal(evictedFirst, null, 'Mục cũ nhất phải bị thu hồi khi vượt 500 mục');
  assert.equal(newestKept?.translatedText, 'nghĩa 504');
});

test('TC-DICT-05: Bật/tắt tên miền chuẩn hoá www và URL đầy đủ', async () => {
  await storageSet(STORAGE_KEYS.SETTINGS, null);
  assert.equal(cleanDomain('https://www.bbc.com/news/world-123?x=1'), 'bbc.com');

  const afterDisable = await toggleDomainDisabled('https://www.bbc.com/news');
  assert.deepEqual(afterDisable.disabledDomains, ['bbc.com']);

  const afterEnable = await toggleDomainDisabled('bbc.com');
  assert.deepEqual(afterEnable.disabledDomains, []);
});

test('TC-DICT-06 & DEC-DICT-06: Lưu/bỏ lưu sổ từ kèm câu ngữ cảnh và tôn trọng trần 500 khách / 5.000 học viên', async () => {
  await storageSet(STORAGE_KEYS.SAVED_LOCAL, { itemsByWordId: {} });
  await setAuthState({ token: null, user: null, lastSyncAt: null, wordStatusMap: {} });

  const save1 = await toggleSaveWord({
    word: 'Resilient',
    phonetic: '/rɪˈzɪliənt/',
    pos: 'tính từ',
    meaningVi: 'kiên cường',
    contextSentence: 'Children are remarkably resilient.',
    sourceDomain: 'https://www.bbc.com/future/article',
  });
  assert.equal(save1.ok, true);
  assert.equal(save1.saved, true);

  let list = await getActiveSavedWordsList();
  assert.equal(list.length, 1);
  assert.equal(list[0].sourceDomain, 'bbc.com');
  assert.equal(list[0].contextSentence, 'Children are remarkably resilient.');

  // Bấm lần 2 sẽ bỏ lưu
  const unsave = await toggleSaveWord({ word: 'resilient' });
  assert.equal(unsave.ok, true);
  assert.equal(unsave.saved, false);
  list = await getActiveSavedWordsList();
  assert.equal(list.length, 0);

  // Kiểm tra hằng số giới hạn đã chốt DEC-DICT-06
  assert.equal(LIMITS.MAX_GUEST_SAVED, 500);
  assert.equal(LIMITS.MAX_USER_SAVED, 5000);
});

test('TC-DICT-07: Khách lưu từ local -> Đăng nhập Cowdi -> Tự động đồng bộ gộp lên tài khoản', async () => {
  await storageSet(STORAGE_KEYS.SAVED_LOCAL, { itemsByWordId: {} });
  await setAuthState({ token: null, user: null, lastSyncAt: null, wordStatusMap: {} });

  // 1. Lúc chưa đăng nhập: lưu 2 từ ở máy (syncStatus = 'pending')
  await toggleSaveWord({
    word: 'Nuanced',
    phonetic: '/ˈnjuːɑːnst/',
    meaningVi: 'có sắc thái tinh tế',
    contextSentence: 'He gave a nuanced analysis.',
    sourceDomain: 'economist.com',
  });

  // 2. Giả lập fetch tới /auth/status và /api/dict/sync khi người dùng đăng nhập Web Cowdi
  const origFetch = globalThis.fetch;
  let syncedChanges = [];
  globalThis.fetch = async (url, opts = {}) => {
    if (String(url).endsWith('/auth/status')) {
      return new Response(
        JSON.stringify({
          loggedIn: true,
          user: { id: 7, display_name: 'Sonny', avatar_url: '' },
        }),
        { status: 200 }
      );
    }
    if (String(url).endsWith('/api/dict/sync')) {
      const body = JSON.parse(opts.body);
      syncedChanges = body.changes;
      return new Response(
        JSON.stringify({
          ok: true,
          serverTime: '2026-12-01T10:00:00.000Z',
          totalSaved: 2,
          limit: 5000,
          items: [
            {
              wordId: 'empirical',
              word: 'Empirical',
              meaningVi: 'dựa trên thực nghiệm',
              savedAt: '2026-12-01T09:00:00.000Z',
              updatedAt: '2026-12-01T09:00:00.000Z',
            },
          ],
          wordStatusMap: { nuanced: 'learning' },
        }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  try {
    const res = await syncAuthFromWebBridge({
      token: 'fake_jwt_token',
      apiBase: 'http://localhost:3001',
      webOrigin: 'http://localhost:5173',
    });
    assert.equal(res.ok, true);
    assert.equal(res.loggedIn, true);
    assert.equal(syncedChanges.length, 1);
    assert.equal(syncedChanges[0].wordId, 'nuanced');

    // Cả từ cũ trên máy ('nuanced') lẫn từ kéo từ server về ('empirical') đều ở trạng thái 'synced'
    const store = await getSavedWordsStore();
    assert.equal(store.itemsByWordId.nuanced.syncStatus, 'synced');
    assert.equal(store.itemsByWordId.empirical.syncStatus, 'synced');

    const auth = await getAuthState();
    assert.equal(auth.wordStatusMap.nuanced, 'learning');
  } finally {
    globalThis.fetch = origFetch;
  }
});
