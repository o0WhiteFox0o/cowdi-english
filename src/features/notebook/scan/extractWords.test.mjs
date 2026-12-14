// Unit test cho PR 3 — Quét sách (§4.2, §4.3 & §7 mục 17, 18, 21, 22)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractWords, suggestPageTitle, SCAN_MAX_WORDS } from './extractWords.js';
import { getCowdiWordMap } from '../wordMapHelper.js';
import { mergeBookPages, upsertBookPage } from '../../../../shared/notebook-core.js';

describe('Sổ tay từ v5.0 PR 3 — extractWords, suggestPageTitle & bookPages', () => {
  const wordMap = getCowdiWordMap();

  it('§7.17–18: Lọc đúng 6 từ động vật trong trang Unit 5, bỏ look/listen/repeat, gợi ý tên Unit 5', () => {
    const sampleOcr = `
      UNIT 5 · Animals
      1. Look, listen and repeat.
      dog   cat   rabbit
      tiger   monkey   elephant
      2. Point and say.
    `;
    const title = suggestPageTitle(sampleOcr);
    assert.ok(title.startsWith('Unit 5'), `Expected title starting with Unit 5, got: ${title}`);

    const extracted = extractWords(sampleOcr, wordMap);
    const keys = extracted.map((w) => w.key);

    for (const expected of ['dog', 'cat', 'rabbit', 'tiger', 'monkey', 'elephant']) {
      assert.ok(keys.includes(expected), `Thiếu từ "${expected}"`);
    }
    for (const stop of ['look', 'listen', 'repeat', 'point', 'say', 'unit', 'and']) {
      assert.ok(!keys.includes(stop), `Stopword "${stop}" không được xuất hiện`);
    }
  });

  it('§7.22: Ghép cụm 2–3 từ ("thank you", "ice cream"), đưa về dạng gốc (dogs → dog, cats → cat), giới hạn 40 từ', () => {
    const text = 'Thank you for the ice cream! Two dogs and three cats are running near the apples.';
    const res = extractWords(text, wordMap);
    const keys = res.map((w) => w.key);
    assert.ok(keys.includes('thank you'), 'Phải ghép cụm "thank you"');
    assert.ok(keys.includes('dog'), 'Phải lemmatize "dogs" -> "dog"');
    assert.ok(keys.includes('cat'), 'Phải lemmatize "cats" -> "cat"');
    assert.ok(keys.includes('apple'), 'Phải lemmatize "apples" -> "apple"');

    // Giới hạn tối đa 40 từ
    const manyWords = Array.from({ length: 65 }, (_, i) => `worditem${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(' ');
    const capped = extractWords(manyWords, wordMap);
    assert.equal(capped.length, SCAN_MAX_WORDS);
  });

  it('§7.21: Quét lại cùng tên trang (kể cả khác hoa thường / dấu) → gộp vào trang cũ, không tạo nhóm thứ hai', () => {
    const r1 = upsertBookPage([], {
      title: 'Tiếng Anh 3 · Unit 5',
      words: ['dog', 'cat'],
      nowIso: '2026-12-13T08:00:00Z',
    });
    assert.equal(r1.bookPages.length, 1);

    const r2 = upsertBookPage(r1.bookPages, {
      title: 'tieng anh 3 · unit 5',
      words: ['cat', 'tiger', 'rabbit'],
      nowIso: '2026-12-13T09:00:00Z',
    });
    assert.equal(r2.bookPages.length, 1);
    assert.deepEqual(r2.bookPages[0].words.sort(), ['cat', 'dog', 'rabbit', 'tiger']);

    const merged = mergeBookPages(r1.bookPages, r2.bookPages);
    assert.equal(merged.length, 1);
  });
});
