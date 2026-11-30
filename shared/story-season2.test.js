import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getUnitBossDef,
  SEASON2_UNITS,
  SEASON2_LESSONS,
  BOSS_STAGE,
  narratorStage,
  unitBoss,
  bossFogLevel,
} from './story-season2.js';
import { getStoryPetImage, getUnitBossInfo } from '../src/features/lesson/story/petImage.js';
import { getSlotIntro } from '../src/features/lesson/screens/intro.js';
import { fillCast } from './human-cast.js';

const SLOTS = ['intro', 'listen', 'read', 'write', 'speak', 'boss'];
// Đếm sau khi thay token nhân vật (độ dài người học thật sự đọc).
const wordCount = (s) => String(fillCast(s) || '').trim().split(/\s+/).filter(Boolean).length;

test('S1: 39 bài × 6 slot đều có vi (≤25 chữ), en (≤8 từ), và không trùng câu dẫn', () => {
  const lessons = Object.entries(SEASON2_LESSONS);
  assert.equal(lessons.length, 39);

  const seenVi = new Set();
  for (const [id, l] of lessons) {
    assert.ok(l.intro_vi && wordCount(l.intro_vi) <= 25, `${id}.intro_vi quá dài hoặc thiếu`);
    assert.ok(l.dialogue?.speaker_id, `${id}.dialogue.speaker_id thiếu`);
    assert.ok(l.dialogue?.text_en && wordCount(l.dialogue.text_en) <= 8, `${id}.dialogue.text_en thiếu hoặc quá 8 từ`);
    assert.ok(l.scene_id, `${id}.scene_id thiếu`);

    for (const slot of SLOTS) {
      const entry = l.slots?.[slot];
      assert.ok(entry && entry.vi, `Thiếu ${id}.slots.${slot}.vi`);
      assert.ok(wordCount(entry.vi) <= 25, `${id}.slots.${slot}.vi > 25 chữ`);
      if (entry.en) assert.ok(wordCount(entry.en) <= 8, `${id}.slots.${slot}.en > 8 từ`);
      assert.equal(seenVi.has(entry.vi), false, `Trùng câu dẫn tại ${id}.${slot}: ${entry.vi}`);
      seenVi.add(entry.vi);
    }
  }
  assert.equal(seenVi.size, 234);
});

test('S2: narratorStage — pet khác luôn C4, pet đồng hành giữ đúng cấp', () => {
  assert.equal(narratorStage('storm', 'cowdi', 2), 4);
  assert.equal(narratorStage('cowdi', 'cowdi', 2), 2);
  assert.equal(narratorStage('bamboo', 'flippy', 1), 4);
  assert.equal(narratorStage('flippy', 'flippy', 5), 5);
});

test('S3: unitBoss đổi sang alt khi trùng pet đồng hành; stage luôn bằng 5 (C5 Legendary)', () => {
  const b1Swap = unitBoss('int-u1', 'flippy');
  assert.equal(b1Swap.pet, 'pingu');
  assert.equal(b1Swap.stage, BOSS_STAGE);
  assert.equal(b1Swap.stage, 5);

  const b1Normal = unitBoss('int-u1', 'cowdi');
  assert.equal(b1Normal.pet, 'flippy');
  assert.equal(b1Normal.stage, 5);

  const b2Swap = unitBoss('int-u2', 'owlbert');
  assert.equal(b2Swap.pet, 'mimi');
  assert.equal(b2Swap.stage, 5);

  const b3Swap = unitBoss('int-u3', 'bamboo_spirit');
  assert.equal(b3Swap.pet, 'bamboo');
  assert.equal(b3Swap.stage, 5);
});

test('S4: getStoryPetImage với pet khác không bao giờ trả ảnh egg/baby/junior và file tồn tại', () => {
  const pets = ['cowdi', 'flippy', 'pingu', 'owlbert', 'mimi', 'bamboo', 'bamboo_spirit', 'storm'];
  const forbidden = /(egg|baby|junior)/i;

  for (const petId of pets) {
    const companionId = petId === 'cowdi' ? 'flippy' : 'cowdi';
    const img = getStoryPetImage(petId, { companionId, companionC: 1 });
    assert.ok(img, `Thiếu ảnh C4 cho ${petId}`);
    assert.equal(forbidden.test(img), false, `Pet khác ${petId} trả nhầm ảnh cấp thấp: ${img}`);
    assert.equal(fs.existsSync(`public${img}`), true, `File ảnh không tồn tại: public${img}`);
  }

  // Pet đồng hành giữ đúng cấp hiện tại (C1 = egg)
  const ownC1 = getStoryPetImage('cowdi', { companionId: 'cowdi', companionC: 1 });
  assert.match(ownC1, /egg/i);

  // Boss C5 của cả 3 unit đều trả ảnh Legendary tồn tại trên đĩa
  for (const unitId of Object.keys(SEASON2_UNITS)) {
    const info = getUnitBossInfo(unitId, 'cowdi');
    assert.ok(info?.image, `Thiếu ảnh Boss C5 cho ${unitId}`);
    assert.match(info.image, /legendary/i);
    assert.equal(fs.existsSync(`public${info.image}`), true, `File Boss không tồn tại: public${info.image}`);
  }
});

test('S5: bossFogLevel giảm dần theo số bài đã qua và về 0 khi qua checkpoint', () => {
  assert.equal(bossFogLevel('int-u3', []), 1);
  assert.equal(bossFogLevel('int-u3', ['clothing', 'house']), 0.5);
  assert.equal(bossFogLevel('int-u3', ['clothing', 'house', 'emotions', 'hobbies'], false), 0.15);
  assert.equal(bossFogLevel('int-u3', [], true), 0);
});

test('S6: getSlotIntro ưu tiên kịch bản bài theo kỹ năng; bài không có kịch bản rơi về kho screen_intro', () => {
  const mockIntros = [
    { id: 901, status: 'approved', screen_code: 'F-03', region: 'BD', text_vi: 'Câu từ kho screen_intro!' },
  ];

  // Bài có kịch bản (greetings, slot listen) → trả câu kịch bản bất kể screen_code
  const fromStory = getSlotIntro({ id: 'greetings' }, 'listen', 'BD', {
    code: 'F-03',
    intros: mockIntros,
    seed: 1,
  });
  assert.equal(fromStory.source, 'story');
  assert.equal(fromStory.vi, fillCast(SEASON2_LESSONS.greetings.slots.listen.vi));
  assert.equal(fromStory.en, fillCast(SEASON2_LESSONS.greetings.slots.listen.en));
  assert.ok(!fromStory.vi.includes('{'), 'Câu dẫn còn sót token chưa thay');

  // Bài không có kịch bản Mùa 2 → rơi về kho screen_intro
  const fromBank = getSlotIntro({ id: 'adv-c1-collocations' }, 'listen', 'BD', {
    code: 'F-03',
    intros: mockIntros,
    seed: 1,
  });
  assert.equal(fromBank.source, 'screen_intro');
  assert.equal(fromBank.vi, 'Câu từ kho screen_intro!');
  assert.equal(fromBank.id, 901);

  // Không có cả 2 → rơi về fallback
  const fromFallback = getSlotIntro({ id: 'adv-c1-collocations' }, 'listen', 'BD', {
    code: 'F-03',
    intros: [],
    seed: 1,
  });
  assert.equal(fromFallback.source, 'fallback');
  assert.ok(fromFallback.vi.length > 0);
});

test('S7: Tập kết mùa int-u10 dùng Boss riêng (Paddy), đổi sang Mimi khi trùng pet đồng hành', () => {
  assert.equal(unitBoss('int-u10', 'cowdi').pet, 'paddy');
  assert.equal(unitBoss('int-u10', 'paddy').pet, 'mimi');
  assert.equal(unitBoss('int-u10', 'cowdi').stage, 5);
  // Tập thường cùng vùng Chợ Nổi (int-u5) vẫn theo Boss vùng
  assert.equal(unitBoss('int-u5', 'cowdi').pet, 'foxie');
  const info = getUnitBossInfo('int-u10', 'cowdi');
  assert.match(info.image, /legendary/i);
});

test('S8: Chỉ tập có finale: true mới được khai báo bossOverride', () => {
  for (const [unitId, unit] of Object.entries(SEASON2_UNITS)) {
    if (unit.bossOverride) assert.equal(unit.finale, true, `${unitId} có bossOverride mà không phải tập kết mùa`);
    assert.ok(getUnitBossDef(unitId)?.pet_id, `${unitId} thiếu Boss`);
  }
  assert.equal(Object.values(SEASON2_UNITS).filter((u) => u.finale).length, 1);
});

test('S9: File bài học Mùa 2 không tự khai báo story (story-season2.js là nguồn duy nhất)', async () => {
  for (const id of Object.keys(SEASON2_LESSONS)) {
    const path = `src/data/lessons/general/${id}.js`;
    if (!fs.existsSync(path)) continue;
    const src = fs.readFileSync(path, 'utf8');
    assert.equal(/\n\s{2}story:\s*\{/.test(src), false, `${path} còn khối story riêng, sẽ ghi đè story-season2`);
  }
});

test('S10: Giọng văn v1.1 — mỗi câu dẫn màn có ngữ cảnh + yêu cầu; "sương" ≤ 3 lần mỗi bài; không từ dịch máy', () => {
  const BANNED = ['dỏng tai', 'le lói', 'giùm', 'bị sương làm nhoè', 'Mình cùng làm quen với các'];
  for (const [id, l] of Object.entries(SEASON2_LESSONS)) {
    const texts = [l.intro_vi, ...SLOTS.map((s) => l.slots[s].vi), l.afterVi].map((t) => fillCast(t));
    for (const slot of SLOTS) {
      const t = fillCast(l.slots[slot].vi);
      const sentences = t.split(/(?<=[.!?…]["”]?)\s+(?=[A-ZĐÀ-Ỹ"“])/u).filter(Boolean);
      assert.ok(sentences.length >= 2, `${id}.${slot}: thiếu ngữ cảnh hoặc yêu cầu → "${t}"`);
      assert.match(sentences.at(-1), /^(Bạn|Mình)\s/u, `${id}.${slot}: câu cuối phải là lời yêu cầu → "${t}"`);
    }
    const fog = texts.join(' ').match(/sương/giu)?.length || 0;
    assert.ok(fog <= 3, `${id}: "sương" xuất hiện ${fog} lần`);
    for (const b of BANNED) assert.ok(!texts.some((t) => t.includes(b)), `${id}: còn cụm "${b}"`);
  }
});
