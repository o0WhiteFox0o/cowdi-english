import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCREEN_CATALOG } from './catalog.js';
import { SHORT_NAME, BOSS_STAGE_META } from '../../../data/config/screens.js';
import { resolveLessonStory } from '../story/resolveStory.js';
import { getStoryPetImage, getHumanNpcImage } from '../story/petImage.js';
import { hashString } from './seededRandom.js';
import { computeMiddleOrder } from './mixer.js';
import { loadLessonSession, saveLessonSession, clearLessonSession } from './lessonSession.js';

test('U7: Mọi mã màn trong registry/catalog đều có SHORT_NAME không rỗng và ≤ 11 ký tự; boss_stage ≤ 10 ký tự', () => {
  assert.ok(SCREEN_CATALOG.length >= 18);
  for (const entry of SCREEN_CATALOG) {
    const short = SHORT_NAME[entry.code];
    assert.ok(typeof short === 'string' && short.trim().length > 0, `Thiếu SHORT_NAME cho ${entry.code}`);
    assert.ok(
      short.length <= 11,
      `SHORT_NAME[${entry.code}] ("${short}") dài ${short.length} ký tự (tối đa 11)`,
    );
  }
  for (const [code, meta] of Object.entries(BOSS_STAGE_META)) {
    assert.ok(meta.label_vi && meta.label_vi.length <= 10, `BOSS_STAGE_META[${code}] quá dài: ${meta.label_vi}`);
  }
});

test('U4: Bài chưa có kịch bản ở Bến Sóng (BS): người dẫn Leafy C4, Boss vùng BS = Legendary Pingu', () => {
  const story = resolveLessonStory({
    lesson: { id: 'adv-c1-collocations', title: 'Collocations' },
    unitId: 'int-u6',
    region: 'BS',
    companionId: 'cowdi',
    companionC: 2,
    companionName: 'Cowdi',
  });
  assert.equal(story.dialogue.speaker_id, 'leafy');
  const narratorImg = getStoryPetImage(story.dialogue.speaker_id, { companionId: 'cowdi', companionC: 2 });
  assert.match(narratorImg, /Leafy_Super\.webp$/i);
  assert.equal(fs.existsSync(`public${narratorImg}`), true);

  assert.equal(story.regionBoss.id, 'pingu');
  assert.equal(story.regionBoss.pet_id, 'pingu');
  assert.equal(story.boss.id, 'pingu');
  assert.equal(story.regionBoss.stage, 5);
  assert.match(story.regionBoss.image, /Pingu_Legendary\.webp$/i);
  assert.equal(fs.existsSync(`public${story.regionBoss.image}`), true);
});

test('U5: Bài greetings: tách rõ intro_vi, dialogue.text_en (tiếng Anh), speaker_id và scene_id', () => {
  const story = resolveLessonStory({
    lesson: { id: 'greetings', title: 'Chào hỏi cơ bản' },
    unitId: 'int-u1',
    region: 'BD',
    companionId: 'cowdi',
    companionC: 2,
    companionName: 'Cowdi',
  });
  assert.equal(story.isSeason2, true);
  assert.equal(story.dialogue.speaker_id, 'ong_tu');
  assert.equal(story.dialogue.text_en, 'Good morning! Nice to meet you.');
  assert.equal(story.scene_id, 'bd_ben_go');
  assert.equal(story.scene.name_vi, 'Bến gỗ');
  const npcImg = getHumanNpcImage(story.dialogue.speaker_id);
  assert.equal(npcImg, '/image/npc/ong_tu.webp');
  assert.equal(fs.existsSync(`public${npcImg}`), true);
  assert.ok(story.intro_vi && story.intro_vi.length > 0);
});

test('U8: Xáo thứ tự 6 màn theo seed = id ải ổn định và 2 ải kề nhau trong cùng unit luôn khác thứ tự', () => {
  const unitLessons = ['greetings', 'family', 'colors', 'numbers'];
  const orders = [];
  let prev = null;
  for (const lid of unitLessons) {
    const order = computeMiddleOrder(hashString(`stage:${lid}`), prev);
    assert.notEqual(order[0], 'speak', `${lid}: speak không được đứng vị trí thứ 2`);
    if (prev) {
      assert.notDeepEqual(order, prev, `${lid} trùng thứ tự màn với ải liền trước`);
    }
    // Ổn định khi gọi lại lần 2
    assert.deepEqual(computeMiddleOrder(hashString(`stage:${lid}`), prev), order);
    orders.push(order);
    prev = order;
  }
});

test('U9: lesson.story trong file bài học được ưu tiên cao nhất (cả bài Season 2 lẫn bài ngoài Season 2)', () => {
  const customS2 = resolveLessonStory({
    lesson: {
      id: 'greetings',
      title: 'Chào hỏi cơ bản',
      story: {
        scene_id: 'bd_ben_go',
        intro_vi: 'Sương dày quá, đò chưa sang sông được. Con giúp ông chào khách trên bến gỗ nha!',
        dialogue: { speaker_id: 'ong_tu', text_en: 'Good morning! Nice to meet you.' },
      },
    },
    unitId: 'int-u1',
    region: 'BD',
  });
  assert.equal(
    customS2.intro_vi,
    'Sương dày quá, đò chưa sang sông được. Con giúp ông chào khách trên bến gỗ nha!',
  );
  assert.equal(customS2.dialogue.speaker_id, 'ong_tu');

  const customFuture = resolveLessonStory({
    lesson: {
      id: 'at-restaurant',
      title: 'Ở nhà hàng',
      story: {
        scene_id: 'region_BS',
        intro_vi: 'Quán ăn ven Bến Sóng đông khách lắm. Con cùng Lan gọi món bằng tiếng Anh nha!',
        dialogue: { speaker_id: 'lan', text_en: 'Can I see the menu, please?' },
      },
    },
    unitId: 'int-u6',
    region: 'BS',
  });
  assert.equal(customFuture.intro_vi, 'Quán ăn ven Bến Sóng đông khách lắm. Con cùng Lan gọi món bằng tiếng Anh nha!');
  assert.equal(customFuture.dialogue.speaker_id, 'lan');
  assert.equal(customFuture.dialogue.text_en, 'Can I see the menu, please?');
});

test('U10: Lưu tiến độ 6 màn vào localStorage — xong màn 1,2,3 bị thoát vẫn vào tiếp đúng màn 4', () => {
  const mem = new Map();
  const mockLocal = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const stateAtScreen4 = {
    seed: 12345,
    mix: {
      screens: [
        { slot: 'intro', code: 'F-01' },
        { slot: 'write', code: 'F-02' },
        { slot: 'read', code: 'F-05' },
        { slot: 'speak', code: 'F-04' },
        { slot: 'listen', code: 'F-03' },
        { slot: 'boss', code: 'F-06' },
      ],
    },
    currentIndex: 3, // đã xong 1, 2, 3 → đang ở màn 4
    results: [{ slot: 'intro' }, { slot: 'write' }, { slot: 'read' }],
  };

  saveLessonSession('user-99', 'greetings', stateAtScreen4, { storage: mockLocal, now: 1000 });
  const resumed = loadLessonSession('user-99', 'greetings', { storage: mockLocal, now: 2000 });
  assert.ok(resumed);
  assert.equal(resumed.currentIndex, 3);
  assert.equal(resumed.results.length, 3);

  // Hết hạn sau > 7 ngày thì tự dọn
  const expired = loadLessonSession('user-99', 'greetings', {
    storage: mockLocal,
    now: 1000 + 8 * 24 * 60 * 60 * 1000,
  });
  assert.equal(expired, null);

  // Sau khi hoàn tất ải → xoá sạch tiến độ dở dang
  saveLessonSession('user-99', 'greetings', stateAtScreen4, { storage: mockLocal, now: 1000 });
  clearLessonSession('user-99', 'greetings', { storage: mockLocal });
  assert.equal(loadLessonSession('user-99', 'greetings', { storage: mockLocal, now: 2000 }), null);
});
