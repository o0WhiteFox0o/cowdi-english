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
import { GENERIC_BOSS_LINES } from './story-defaults.js';
import { getStoryPetImage, getUnitBossInfo } from '../src/features/lesson/story/petImage.js';
import { getSlotIntro } from '../src/features/lesson/screens/intro.js';
import { fillCast } from './human-cast.js';
import { P3_SEED_INTROS } from '../server/db/seed-screen-intros-p3.js';
import { P4A_SEED_INTROS } from '../server/db/seed-screen-intros-p4a.js';
import { P4B_SEED_INTROS } from '../server/db/seed-screen-intros-p4b.js';
import { S1_SEED_INTROS } from '../server/db/seed-screen-intros-s1.js';
import { SCREEN_SLOT_LEVEL } from '../server/utils/screen-config-manager.js';
import { LESSONS as STARTER_LESSONS } from '../src/data/lessons/starter/index.js';
import { SCREEN_PLAY_RULES } from '../src/data/config/screens.js';
import { common as COMMON_PET_LINES } from '../src/data/pet-lines/index.js';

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

const FILLER = /(?<!\p{L})(nhé|nha|nè|nhỉ|hen|ghê)(?!\p{L})/iu;
const VOICE_MISMATCH =
  /(?<!\p{L})(bạn|mình)\s+(nói|viết|kể|hỏi|gọi)(?!\p{L})|(?<!\p{L})nói (lại|tiếp)(?!\p{L})|đọc to|câu (chuyện )?của bạn/iu;
const stripQuotes = (s) => String(s || '').replace(/"[^"]*"|“[^”]*”/g, '');
const splitSentences = (s) =>
  String(s || '')
    .trim()
    .split(/(?<=[.!?…]["”]?)\s+/u)
    .map((part) => part.trim())
    .filter(Boolean);
const resolveBossText = (s) => fillCast(String(s || '').replace(/\{boss\}/g, 'Flippy'));

const SLOT_VERBS = {
  intro: /(?<!\p{L})(làm quen|học|đếm)(?!\p{L})/iu,
  listen: /(?<!\p{L})nghe(?!\p{L})/iu,
  read: /(?<!\p{L})đọc(?!\p{L})/iu,
  write: /(?<!\p{L})(viết|ghép câu)(?!\p{L})/iu,
  speak: /(?<!\p{L})(chào|trả lời|hỏi|nói)(?!\p{L})/iu,
};

function collectAllBossSuites() {
  const suites = Object.entries(SEASON2_UNITS).map(([unitId, unit]) => ({
    label: unitId,
    lines: unit.bossStory?.lines,
  }));
  suites.push({ label: 'GENERIC_BOSS_LINES', lines: GENERIC_BOSS_LINES });
  return suites;
}

test('S10: Giữ V4 ("sương" ≤ 3 lần mỗi bài) và không chứa từ khẩu ngữ / dịch máy / Legendary', () => {
  const BANNED = [
    'dỏng tai',
    'le lói',
    'giùm',
    'bị sương làm nhoè',
    'Mình cùng làm quen với các',
    'chẳng ai dám',
    'vui ghê',
    'xem sao',
    'Legendary',
  ];
  for (const [id, l] of Object.entries(SEASON2_LESSONS)) {
    const texts = [l.intro_vi, ...SLOTS.map((s) => l.slots[s].vi), l.afterVi].map((t) => fillCast(t));
    const fog = texts.join(' ').match(/sương/giu)?.length || 0;
    assert.ok(fog <= 3, `${id}: "sương" xuất hiện ${fog} lần`);
    for (const b of BANNED) assert.ok(!texts.some((t) => t.includes(b)), `${id}: còn cụm "${b}"`);
  }
});

test('S11: Mọi lines.hit / lines.wrong (10 unit + GENERIC_BOSS_LINES) không dùng động từ nói/viết/kể/hỏi lệch màn chạm chọn (V10)', () => {
  for (const { label, lines } of collectAllBossSuites()) {
    assert.ok(lines, `${label}: thiếu bossStory.lines`);
    for (const entry of [...(lines.hit || []), ...(lines.wrong || [])]) {
      const text = resolveBossText(entry.vi);
      assert.equal(VOICE_MISMATCH.test(text), false, `${label}: thoại lệch thao tác → "${text}"`);
    }
  }
});

test('S12: Mọi lines.wrong không hứa "thử lại" khi luồng chuyển câu (V11)', () => {
  for (const { label, lines } of collectAllBossSuites()) {
    for (const entry of lines.wrong || []) {
      const text = resolveBossText(entry.vi);
      assert.equal(/thử lại/iu.test(text), false, `${label}: còn "thử lại" → "${text}"`);
    }
  }
});

test('S13: Mỗi Boss có đúng 3 hit, 2 wrong; mỗi dòng và từng câu ≤ 15 chữ sau fillCast', () => {
  for (const { label, lines } of collectAllBossSuites()) {
    assert.equal(lines?.hit?.length, 3, `${label}: phải có đúng 3 câu hit`);
    assert.equal(lines?.wrong?.length, 2, `${label}: phải có đúng 2 câu wrong`);
    for (const entry of [...lines.hit, ...lines.wrong]) {
      const text = resolveBossText(entry.vi);
      assert.ok(wordCount(text) <= 15, `${label}: dòng phản hồi > 15 chữ (${wordCount(text)}) → "${text}"`);
      for (const sent of splitSentences(text)) {
        assert.ok(wordCount(sent) <= 15, `${label}: câu > 15 chữ → "${sent}"`);
      }
    }
  }
});

test('S14: STD-STORY-VOICE v2.0 (G2) — mỗi câu riêng lẻ ≤ 15 chữ sau fillCast; cả câu dẫn màn ≤ 25 chữ', () => {
  for (const [id, l] of Object.entries(SEASON2_LESSONS)) {
    const fields = [
      ['intro_vi', l.intro_vi],
      ...SLOTS.map((s) => [`slots.${s}.vi`, l.slots[s].vi]),
      ['afterVi', l.afterVi],
    ];
    for (const [field, raw] of fields) {
      const text = fillCast(raw);
      assert.ok(wordCount(text) <= 25, `${id}.${field} > 25 chữ (${wordCount(text)}) → "${text}"`);
      for (const sent of splitSentences(text)) {
        assert.ok(
          wordCount(sent) <= 15,
          `${id}.${field} có câu > 15 chữ (${wordCount(sent)}) → "${sent}"`,
        );
      }
    }
  }
});

test('S15: STD-STORY-VOICE v2.0 (G3) — câu cuối mỗi slots[*].vi bắt đầu bằng "Bạn hãy " và chứa đúng động từ của màn', () => {
  for (const [id, l] of Object.entries(SEASON2_LESSONS)) {
    for (const slot of SLOTS) {
      const text = fillCast(l.slots[slot].vi);
      const sentences = splitSentences(text);
      assert.ok(sentences.length >= 2, `${id}.${slot}: phải có câu cảnh + câu giao việc → "${text}"`);
      const last = sentences.at(-1);
      assert.match(last, /^Bạn hãy /u, `${id}.${slot}: câu cuối phải mở đầu bằng "Bạn hãy " → "${last}"`);
      if (SLOT_VERBS[slot]) {
        assert.match(
          last,
          SLOT_VERBS[slot],
          `${id}.${slot}: câu giao việc thiếu động từ đúng màn → "${last}"`,
        );
      }
    }
  }
});

test('S16: STD-STORY-VOICE v2.0 (G4, G5) — lời dẫn và thoại Boss ngoài ngoặc kép không có từ đệm nhé/nha/nè/nhỉ/hen/ghê và không có dấu "!"', () => {
  const checkNoFillerOrBang = (label, raw) => {
    if (!raw) return;
    const cleaned = stripQuotes(resolveBossText(raw));
    assert.equal(FILLER.test(cleaned), false, `${label}: còn từ đệm → "${raw}"`);
    assert.equal(cleaned.includes('!'), false, `${label}: còn dấu "!" ngoài lời thoại → "${raw}"`);
  };

  for (const [id, l] of Object.entries(SEASON2_LESSONS)) {
    checkNoFillerOrBang(`${id}.intro_vi`, l.intro_vi);
    for (const slot of SLOTS) checkNoFillerOrBang(`${id}.slots.${slot}.vi`, l.slots[slot].vi);
    checkNoFillerOrBang(`${id}.afterVi`, l.afterVi);
  }

  for (const [unitId, unit] of Object.entries(SEASON2_UNITS)) {
    checkNoFillerOrBang(`${unitId}.arrival.vi`, unit.arrival?.vi);
    checkNoFillerOrBang(`${unitId}.homecoming.vi`, unit.homecoming?.vi);
    checkNoFillerOrBang(`${unitId}.epilogue.vi`, unit.epilogue?.vi);
    const lines = unit.bossStory?.lines || {};
    checkNoFillerOrBang(`${unitId}.boss.enter`, lines.enter?.vi);
    checkNoFillerOrBang(`${unitId}.boss.retreat`, lines.retreat?.vi);
    checkNoFillerOrBang(`${unitId}.boss.freed`, lines.freed?.vi);
    checkNoFillerOrBang(`${unitId}.boss.fail`, lines.fail?.vi);
    for (const [i, h] of (lines.hit || []).entries()) checkNoFillerOrBang(`${unitId}.boss.hit[${i}]`, h.vi);
    for (const [i, w] of (lines.wrong || []).entries()) checkNoFillerOrBang(`${unitId}.boss.wrong[${i}]`, w.vi);
  }

  for (const [i, h] of GENERIC_BOSS_LINES.hit.entries()) checkNoFillerOrBang(`GENERIC.hit[${i}]`, h.vi);
  for (const [i, w] of GENERIC_BOSS_LINES.wrong.entries()) checkNoFillerOrBang(`GENERIC.wrong[${i}]`, w.vi);
  checkNoFillerOrBang('GENERIC.retreat', GENERIC_BOSS_LINES.retreat?.vi);
  checkNoFillerOrBang('GENERIC.fail', GENERIC_BOSS_LINES.fail?.vi);
});

test('S17: STD-STORY-VOICE v2.0 (G8) — hit bắt đầu bằng Đúng rồi./Rất tốt./Chính xác., wrong bắt đầu bằng Chưa đúng.', () => {
  for (const { label, lines } of collectAllBossSuites()) {
    for (const [i, entry] of (lines.hit || []).entries()) {
      const text = resolveBossText(entry.vi);
      assert.match(
        text,
        /^(Đúng rồi|Rất tốt|Chính xác)\. /u,
        `${label}.hit[${i}] sai mẫu mở đầu → "${text}"`,
      );
    }
    for (const [i, entry] of (lines.wrong || []).entries()) {
      const text = resolveBossText(entry.vi);
      assert.match(text, /^Chưa đúng\. /u, `${label}.wrong[${i}] sai mẫu mở đầu → "${text}"`);
    }
  }
});

test('S18: Kho 284 câu screen_intro (P3 + P4a + P4b + S1 RM/RT) đạt chuẩn STD-STORY-VOICE v2.0 và không trùng', () => {
  const allRows = [
    ...P3_SEED_INTROS,
    ...P4A_SEED_INTROS,
    ...P4B_SEED_INTROS,
    ...S1_SEED_INTROS,
  ];
  assert.equal(allRows.length, 284);
  const seenText = new Set();

  for (const row of allRows) {
    const text = fillCast(row.textVi);
    assert.equal(text.includes('{'), false, `${row.id}: còn token chưa resolve → "${text}"`);
    assert.equal(seenText.has(text), false, `${row.id}: trùng nội dung → "${text}"`);
    seenText.add(text);

    assert.ok(wordCount(text) <= 25, `${row.id} > 25 chữ (${wordCount(text)}) → "${text}"`);
    const sents = splitSentences(text);
    assert.ok(sents.length >= 2, `${row.id}: phải có câu cảnh + câu giao việc → "${text}"`);
    for (const s of sents) {
      assert.ok(wordCount(s) <= 15, `${row.id}: câu > 15 chữ (${wordCount(s)}) → "${s}"`);
    }

    const last = sents.at(-1);
    assert.match(last, /^Bạn hãy /u, `${row.id}: câu cuối phải bắt đầu bằng "Bạn hãy " → "${last}"`);
    const slot = SCREEN_SLOT_LEVEL[row.screenCode]?.slot || null;
    if (slot && SLOT_VERBS[slot]) {
      assert.match(last, SLOT_VERBS[slot], `${row.id} (${slot}): thiếu động từ đúng màn → "${last}"`);
    }

    const cleaned = stripQuotes(text);
    assert.equal(FILLER.test(cleaned), false, `${row.id}: còn từ đệm → "${text}"`);
    assert.equal(cleaned.includes('!'), false, `${row.id}: còn dấu "!" → "${text}"`);
  }
});

test('S19: 12 bài Mới học Starter (s1-*) có story & instructionsVi đạt chuẩn STD-STORY-VOICE v2.0', () => {
  assert.equal(STARTER_LESSONS.length, 12);
  const seenIntro = new Set();

  for (const lesson of STARTER_LESSONS) {
    assert.ok(lesson.story?.intro_vi, `${lesson.id}: thiếu story.intro_vi`);
    assert.ok(lesson.story?.dialogue?.speaker_id, `${lesson.id}: thiếu story.dialogue.speaker_id`);
    assert.ok(lesson.story?.dialogue?.text_en, `${lesson.id}: thiếu story.dialogue.text_en`);

    const intro = fillCast(lesson.story.intro_vi);
    assert.equal(seenIntro.has(intro), false, `${lesson.id}: trùng story.intro_vi`);
    seenIntro.add(intro);
    assert.ok(wordCount(intro) <= 25, `${lesson.id}.story.intro_vi > 25 chữ`);
    const sents = splitSentences(intro);
    assert.ok(sents.length >= 2, `${lesson.id}.story.intro_vi cần câu cảnh + câu giao việc`);
    for (const s of sents) {
      assert.ok(wordCount(s) <= 15, `${lesson.id}.story.intro_vi có câu > 15 chữ → "${s}"`);
    }
    assert.match(sents.at(-1), /^Bạn hãy /u, `${lesson.id}.story.intro_vi phải kết bằng "Bạn hãy "`);
    assert.equal(FILLER.test(stripQuotes(intro)), false, `${lesson.id}.story.intro_vi còn từ đệm`);
    assert.equal(stripQuotes(intro).includes('!'), false, `${lesson.id}.story.intro_vi còn dấu "!"`);

    for (const [stepKey, inst] of Object.entries(lesson.instructionsVi || {})) {
      assert.match(inst, /^Bạn hãy /u, `${lesson.id}.instructionsVi.${stepKey} phải mở đầu "Bạn hãy "`);
      assert.ok(wordCount(inst) <= 8, `${lesson.id}.instructionsVi.${stepKey} > 8 chữ → "${inst}"`);
      assert.equal(FILLER.test(inst), false, `${lesson.id}.instructionsVi.${stepKey} còn từ đệm`);
      assert.equal(inst.includes('!'), false, `${lesson.id}.instructionsVi.${stepKey} còn dấu "!"`);
      assert.equal(/Cowdi/i.test(inst), false, `${lesson.id}.instructionsVi.${stepKey} còn gắn cứng tên Cowdi`);
    }
  }
});

test('S20: SCREEN_PLAY_RULES và 24 câu dự phòng sintro.* trong common.js đạt chuẩn STD-STORY-VOICE v2.0', () => {
  for (const [code, rule] of Object.entries(SCREEN_PLAY_RULES)) {
    assert.match(rule, /^Bạn hãy /u, `SCREEN_PLAY_RULES[${code}] phải bắt đầu bằng "Bạn hãy "`);
    assert.ok(wordCount(rule) <= 15, `SCREEN_PLAY_RULES[${code}] > 15 chữ → "${rule}"`);
    assert.equal(FILLER.test(rule), false, `SCREEN_PLAY_RULES[${code}] còn từ đệm`);
    assert.equal(rule.includes('!'), false, `SCREEN_PLAY_RULES[${code}] còn dấu "!"`);
  }

  const sintroLines = COMMON_PET_LINES.filter((l) => l.event === 'screen_intro');
  assert.equal(sintroLines.length, 24);
  for (const l of sintroLines) {
    const text = l.vi.replace(/\{petName\}/g, 'Cowdi');
    const sents = splitSentences(text);
    assert.ok(sents.length >= 2, `${l.id}: cần câu cảnh + câu giao việc → "${text}"`);
    for (const s of sents) {
      assert.ok(wordCount(s) <= 15, `${l.id}: câu > 15 chữ → "${s}"`);
    }
    const last = sents.at(-1);
    assert.match(last, /^Bạn hãy /u, `${l.id}: câu cuối phải bắt đầu bằng "Bạn hãy " → "${last}"`);
    const slot = l.when?.slot?.[0];
    if (slot && SLOT_VERBS[slot]) {
      assert.match(last, SLOT_VERBS[slot], `${l.id} (${slot}): thiếu động từ đúng màn → "${last}"`);
    }
    assert.equal(FILLER.test(text), false, `${l.id}: còn từ đệm → "${text}"`);
    assert.equal(text.includes('!'), false, `${l.id}: còn dấu "!" → "${text}"`);
  }
});
