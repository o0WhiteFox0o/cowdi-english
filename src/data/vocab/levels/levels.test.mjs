// src/data/vocab/levels/levels.test.mjs — Unit test cho PR 5 (§6 Trình độ từ chủ đề)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import humanTopic from '../human.js';
import eatingTopic from '../eating.js';
import { HUMAN_LEVELS } from './human.js';
import { EATING_LEVELS } from './eating.js';
import { wordTier } from '../../../../shared/word-tier.js';

const VALID_CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

function collectTopicWordKeys(topic) {
  const keys = new Set();
  for (const sub of topic.subtopics || []) {
    for (const w of sub.words || []) {
      if (w?.word) keys.add(String(w.word).trim().toLowerCase());
    }
  }
  return keys;
}

describe('src/data/vocab/levels — Trình độ CEFR cho từ chủ đề (PR 5 §6)', () => {
  it('Lô 1 (human): mọi khoá đều có trong human.js, phủ đủ 100% từ, giá trị thuộc A1–C2', () => {
    const topicKeys = collectTopicWordKeys(humanTopic);
    const levelKeys = Object.keys(HUMAN_LEVELS);

    for (const k of levelKeys) {
      assert.ok(topicKeys.has(k), `Khoá "${k}" không tồn tại trong src/data/vocab/human.js`);
      assert.ok(VALID_CEFR.has(HUMAN_LEVELS[k]), `Giá trị "${HUMAN_LEVELS[k]}" của "${k}" không thuộc A1–C2`);
    }
    for (const tk of topicKeys) {
      assert.ok(Object.prototype.hasOwnProperty.call(HUMAN_LEVELS, tk), `Thiếu trình độ cho từ "${tk}" trong human.js`);
    }

    // Kiểm tra wordTier() đã nạp bảng HUMAN_LEVELS
    assert.equal(wordTier('eyebrow').tier, 3);
    assert.equal(wordTier('optimistic').tier, 4);
  });

  it('Lô 2 (eating): mọi khoá đều có trong eating.js, phủ đủ 100% từ, giá trị thuộc A1–C2', () => {
    const topicKeys = collectTopicWordKeys(eatingTopic);
    const levelKeys = Object.keys(EATING_LEVELS);

    for (const k of levelKeys) {
      assert.ok(topicKeys.has(k), `Khoá "${k}" không tồn tại trong src/data/vocab/eating.js`);
      assert.ok(VALID_CEFR.has(EATING_LEVELS[k]), `Giá trị "${EATING_LEVELS[k]}" của "${k}" không thuộc A1–C2`);
    }
    for (const tk of topicKeys) {
      assert.ok(Object.prototype.hasOwnProperty.call(EATING_LEVELS, tk), `Thiếu trình độ cho từ "${tk}" trong eating.js`);
    }

    assert.equal(wordTier('avocado').tier, 3);
    assert.equal(wordTier('pomelo').tier, 4);
  });
});
