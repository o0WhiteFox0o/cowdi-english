// src/data/vocab/levels/levels.test.mjs — Unit test cho toàn bộ 12 chủ đề PR 5 (§6)
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import humanTopic from '../human.js';
import eatingTopic from '../eating.js';
import houseTopic from '../house.js';
import animalsTopic from '../animals.js';
import natureTopic from '../nature.js';
import numbersTopic from '../numbers.js';
import holidaysTopic from '../holidays.js';
import sportsTopic from '../sports.js';
import transportationTopic from '../transportation.js';
import drinkingTopic from '../drinking.js';
import publicPlacesTopic from '../public-places.js';
import countriesTopic from '../countries.js';

import { HUMAN_LEVELS } from './human.js';
import { EATING_LEVELS } from './eating.js';
import { HOUSE_LEVELS } from './house.js';
import { ANIMALS_LEVELS } from './animals.js';
import { NATURE_LEVELS } from './nature.js';
import { NUMBERS_LEVELS } from './numbers.js';
import { HOLIDAYS_LEVELS } from './holidays.js';
import { SPORTS_LEVELS } from './sports.js';
import { TRANSPORTATION_LEVELS } from './transportation.js';
import { DRINKING_LEVELS } from './drinking.js';
import { PUBLIC_PLACES_LEVELS } from './public-places.js';
import { COUNTRIES_LEVELS } from './countries.js';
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

const LOTS = [
  ['Lô 1 (human)', humanTopic, HUMAN_LEVELS],
  ['Lô 2 (eating)', eatingTopic, EATING_LEVELS],
  ['Lô 3 (house)', houseTopic, HOUSE_LEVELS],
  ['Lô 4 (animals)', animalsTopic, ANIMALS_LEVELS],
  ['Lô 5 (nature)', natureTopic, NATURE_LEVELS],
  ['Lô 6 (numbers)', numbersTopic, NUMBERS_LEVELS],
  ['Lô 7 (holidays)', holidaysTopic, HOLIDAYS_LEVELS],
  ['Lô 8 (sports)', sportsTopic, SPORTS_LEVELS],
  ['Lô 9 (transportation)', transportationTopic, TRANSPORTATION_LEVELS],
  ['Lô 10 (drinking)', drinkingTopic, DRINKING_LEVELS],
  ['Lô 11 (public-places)', publicPlacesTopic, PUBLIC_PLACES_LEVELS],
  ['Lô 12 (countries)', countriesTopic, COUNTRIES_LEVELS],
];

describe('src/data/vocab/levels — Trình độ CEFR cho 12 chủ đề từ vựng (PR 5 §6)', () => {
  for (const [label, topic, levelsMap] of LOTS) {
    it(`${label}: mọi khoá đều khớp 100% với chủ đề tương ứng, giá trị thuộc A1–C2`, () => {
      const topicKeys = collectTopicWordKeys(topic);
      const levelKeys = Object.keys(levelsMap);

      for (const k of levelKeys) {
        assert.ok(topicKeys.has(k), `Khoá "${k}" không tồn tại trong ${label}`);
        assert.ok(VALID_CEFR.has(levelsMap[k]), `Giá trị "${levelsMap[k]}" của "${k}" không thuộc A1–C2`);
      }
      for (const tk of topicKeys) {
        assert.ok(Object.prototype.hasOwnProperty.call(levelsMap, tk), `Thiếu trình độ cho từ "${tk}" trong ${label}`);
      }
    });
  }

  it('wordTier() nạp đủ dữ liệu trình độ từ 12 chủ đề', () => {
    assert.equal(wordTier('eyebrow').tier, 3);
    assert.equal(wordTier('pomelo').tier, 4);
    assert.equal(wordTier('ottoman').tier, 5);
    assert.equal(wordTier('manatee').tier, 5);
    assert.equal(wordTier('sommelier').tier, 5);
    assert.equal(wordTier('mausoleum').tier, 5);
  });
});
