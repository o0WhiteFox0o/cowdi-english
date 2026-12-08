// shared/card-keys.test.js — Unit test cho khoá thẻ, build-card-keys, pendingCardWords, recordSeen('card')
import test from 'node:test';
import assert from 'node:assert/strict';
import { toCardKey, isValidCardKey, resolveCardKey } from './card-key.js';
import { buildCardKeys } from '../scripts/build-card-keys.mjs';
import {
  addPendingCardWord,
  readPendingCardWords,
  consumePendingCardWords,
  saveCardReturnTo,
  consumeCardReturnTo,
  MAX_PENDING_CARD_WORDS,
} from '../src/features/card/pendingCardWords.js';
import { recordSeen } from './notebook-core.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

test('toCardKey & isValidCardKey: chuẩn hoá đúng và chặn khoá xấu/XSS/quá dài', () => {
  assert.equal(toCardKey('Mango'), 'mango');
  assert.equal(toCardKey('  Dragon  Fruit '), 'dragon-fruit');
  assert.equal(toCardKey('Cheers!'), 'cheers');
  assert.equal(isValidCardKey('dragon-fruit'), true);
  assert.equal(isValidCardKey('<script>'), false);
  assert.equal(isValidCardKey('a'.repeat(41)), false);
  assert.equal(isValidCardKey('a'.repeat(200)), false);
  assert.equal(isValidCardKey('UPPER'), false);
});

test('buildCardKeys: phát hiện trùng khoá giữa 2 từ khác nhau và dừng build', () => {
  assert.throws(
    () =>
      buildCardKeys([
        { word: 'ice cream', source: 'lesson:1' },
        { word: 'ice-cream', source: 'topic:eating' },
      ]),
    /Trùng khoá "ice-cream"/
  );

  // Cùng 1 từ ở 2 nguồn (lesson + topic) thì gộp metadata, không báo lỗi
  const ok = buildCardKeys([
    { word: 'mango', lessonId: 'fruits-1', topic: 'fruits', source: 'lesson:fruits-1' },
    { word: 'Mango', topic: 'eating', subtopic: 'eating-fruit', source: 'topic:eating' },
  ]);
  assert.equal(ok.mango.word, 'mango');
  assert.equal(ok.mango.lessonId, 'fruits-1');
  assert.equal(ok.mango.subtopic, 'eating-fruit');

  // Kiểm alias
  const withAlias = buildCardKeys(
    [{ word: 'watermelon', topic: 'fruits', source: 'lesson:1' }],
    { aliases: { watermelons: 'watermelon' } }
  );
  const resolved = resolveCardKey('watermelons', withAlias);
  assert.equal(resolved?.key, 'watermelon');
});

test('pendingCardWords: giữ nhiều thẻ quét trước đăng nhập, không trùng, tối đa 50 khoá', () => {
  const storage = createMemoryStorage();
  addPendingCardWord('mango', '2026-12-08', storage);
  addPendingCardWord('cow', '2026-12-08', storage);
  addPendingCardWord('buffalo', '2026-12-08', storage);
  addPendingCardWord('mango', '2026-12-08', storage);

  const list = readPendingCardWords(storage);
  assert.equal(list.length, 3);
  assert.deepEqual(
    list.map((x) => x.key),
    ['cow', 'buffalo', 'mango']
  );

  for (let i = 0; i < 60; i++) {
    addPendingCardWord(`word-${i}`, '2026-12-08', storage);
  }
  assert.equal(readPendingCardWords(storage).length, MAX_PENDING_CARD_WORDS);

  const consumed = consumePendingCardWords(storage);
  assert.equal(consumed.length, MAX_PENDING_CARD_WORDS);
  assert.equal(readPendingCardWords(storage).length, 0);

  saveCardReturnTo('mango', storage);
  assert.equal(consumeCardReturnTo(storage), '/w/mango');
  assert.equal(consumeCardReturnTo(storage), null);
});

test('recordSeen với source="card": quét cùng 1 thẻ 3 lần/ngày chỉ tăng seenCount 1 lần', () => {
  let nb = { entries: {}, lastQuiz: null, milestonesReached: [] };
  nb = recordSeen(nb, 'mango', '2026-12-08', { meaning: 'quả xoài', source: 'card' }).nextState;
  nb = recordSeen(nb, 'mango', '2026-12-08', { meaning: 'quả xoài', source: 'card' }).nextState;
  nb = recordSeen(nb, 'mango', '2026-12-08', { meaning: 'quả xoài', source: 'card' }).nextState;
  assert.equal(nb.entries.mango.seenCount, 1);
  assert.equal(nb.entries.mango.source, 'card');

  nb = recordSeen(nb, 'mango', '2026-12-09', { meaning: 'quả xoài', source: 'card' }).nextState;
  assert.equal(nb.entries.mango.seenCount, 2);
});
