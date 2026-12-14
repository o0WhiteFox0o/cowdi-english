// shared/word-tier.test.js — Unit test cho shared/word-tier.js (Sổ tay từ v5.0 §2)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, wordTier } from './word-tier.js';
import { ALL_LESSONS } from '../src/data/lessons/index.js';

describe('shared/word-tier.js (Sổ tay từ v5.0 §2)', () => {
  it('TIERS đủ 5 bậc từ Cơ bản (A1) đến Nâng cao (C1, C2)', () => {
    assert.equal(TIERS.length, 5);
    assert.deepEqual(TIERS.map((t) => t.id), [1, 2, 3, 4, 5]);
    assert.equal(TIERS[0].vi, 'Cơ bản');
    assert.equal(TIERS[4].vi, 'Nâng cao');
  });

  it('Từ ở bài A1 (vd Hello) → tier 1, cefr A1', () => {
    const res = wordTier('hello');
    assert.equal(res.tier, 1);
    assert.equal(res.cefr, 'A1');
  });

  it('Từ xuất hiện ở cả bài thấp và bài cao → luôn lấy bậc thấp nhất', () => {
    // Tìm 1 từ xuất hiện ở cả bài A1/starter và bài cấp cao hơn
    const a1Words = new Set();
    for (const l of ALL_LESSONS) {
      if (l.cefrLevel === 'A1' || l.level === 'starter' || l.level === 'beginner') {
        for (const v of l.vocabulary || []) {
          const w = String(typeof v === 'string' ? v : v?.word || '').trim().toLowerCase();
          if (w) a1Words.add(w);
        }
      }
    }
    let sharedWord = null;
    for (const l of ALL_LESSONS) {
      if (l.level === 'advanced' || l.cefrLevel === 'C1' || l.cefrLevel === 'C2' || l.cefrLevel === 'B2') {
        for (const v of l.vocabulary || []) {
          const w = String(typeof v === 'string' ? v : v?.word || '').trim().toLowerCase();
          if (w && a1Words.has(w)) { sharedWord = w; break; }
        }
      }
      if (sharedWord) break;
    }
    assert.ok(sharedWord, 'Phải có ít nhất 1 từ dùng chung giữa bài Cơ bản và bài nâng cao');
    assert.equal(wordTier(sharedWord).tier, 1);
  });

  it('Bài beginner không có cefrLevel → vẫn xếp tier 1', () => {
    const beginnerNoCefr = ALL_LESSONS.find((l) => l.level === 'beginner' && !l.cefrLevel && l.vocabulary?.length);
    if (beginnerNoCefr) {
      const firstWord = typeof beginnerNoCefr.vocabulary[0] === 'string'
        ? beginnerNoCefr.vocabulary[0]
        : beginnerNoCefr.vocabulary[0].word;
      assert.equal(wordTier(firstWord).tier, 1);
    }
  });

  it('Từ không nằm trong bài nào → { tier: null, cefr: null }', () => {
    assert.deepEqual(wordTier('xyzzy_not_a_real_cowdi_word'), { tier: null, cefr: null });
    assert.deepEqual(wordTier(''), { tier: null, cefr: null });
  });
});
