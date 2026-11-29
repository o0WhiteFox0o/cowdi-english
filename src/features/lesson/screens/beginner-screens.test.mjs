/**
 * Bộ kiểm thử tự động cho fix/beginner-screens (B1, B2, B3, B6, B7, B8 + D2/D5/D7 + dev tester flag).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_LESSONS, BEGINNER_UNITS } from '../../../data/lessons/index.js';
import { SCREEN_CONFIG } from '../../../data/config/screens.js';
import { generatePictureChallenge, buildCheckpointQuestions } from '../../../utils/quiz-gen.js';
import {
  AMBIGUOUS_WORDS,
  areVisuallyAmbiguous,
  isPatternFillLessonEligible,
  validatePicturePattern,
  QUESTION_CODES,
} from '../../../../shared/question-rules.js';
import { computeLessonResult } from '../../../../shared/lesson-stars.js';
import {
  isRenderablePictureQuestion,
  filterAndReplaceInvalidQuestions,
  formatWrongPetFeedback,
} from '../../../components/learn/pictureQuestionGuard.js';
import {
  resolveActiveMobileTab,
  isLessonFocusRoute,
  PATH_TAB_PATHS,
  LEARN_PATHS,
  PRACTICE_PATHS,
  PET_PATHS,
  ME_PATHS,
} from '../../../components/layout/navRoutes.js';
import { resolveDevForceTester } from '../../../hooks/devScreenTester.js';
import { pictureToScreenLesson, canUseMixedScreensForPicture } from './pictureAdapter.js';
import { SCREEN_CATALOG } from './catalog.js';
import { mixLesson, pickWeighted } from './mixer.js';
import { isPictureSpellableWord } from './friendly/f02Logic.js';
import { evaluateSpeakAttempt } from './friendly/f04Logic.js';
import { createMemoryDeck } from './friendly/f08Logic.js';

const STARTER_LESSONS = ALL_LESSONS.filter((l) => l.format === 'picture');
const EXPECTED_PICTURE_F = ['F-01', 'F-02', 'F-03', 'F-04', 'F-06', 'F-08'];
const BLOCKED_PICTURE_F = ['F-05', 'F-07', 'F-09', 'F-10', 'F-11'];

test('B1: Kiểm tra Unit S3 — 100% câu image-pick-word & pattern-fill có hình; guard thay thế câu thiếu hình/âm', () => {
  const s3 = BEGINNER_UNITS.find((u) => u.id === 's1-u3');
  assert.ok(s3, 'phải có Unit S3 (s1-u3)');

  for (let run = 0; run < 20; run++) {
    const qs = buildCheckpointQuestions(s3, 10, ALL_LESSONS, 'beginner');
    assert.equal(qs.length, 10, `lượt ${run}: S3 phải đủ 10 câu`);
    for (const q of qs) {
      assert.equal(isRenderablePictureQuestion(q, { ttsAvailable: true }), true, `câu "${q.question}" phải đủ dữ kiện`);
      if (q.kind === 'image-pick-word' || q.kind === 'pattern-fill') {
        const hasVis = Boolean(q.stimulus?.image || q.stimulus?.swatch || q.stimulus?.emoji || q.stimulus?.count);
        assert.equal(hasVis, true, `câu ${q.kind} phải có stimulus hình`);
      }
    }
  }

  // Giả lập câu hỏng thiếu hình & thiếu âm thanh → bị lọc & thay thế, không bao giờ lọt ra UI
  const brokenImg = { kind: 'image-pick-word', type: 'image-pick-word', question: 'Đây là con gì?', options: ['cat', 'dog', 'frog'], correct: 0 };
  const brokenAudio = { kind: 'listen-pick-image', type: 'listen-pick-image', question: 'Nghe và chọn hình đúng', options: ['a', 'b', 'c'], correct: 0 };
  const validReplacement = buildCheckpointQuestions(s3, 4, ALL_LESSONS, 'beginner');
  let warned = false;
  const res = filterAndReplaceInvalidQuestions([brokenImg, brokenAudio, validReplacement[0]], validReplacement.slice(1), {
    ttsAvailable: true,
    context: 'test-b1',
    onWarn: () => { warned = true; },
  });
  assert.equal(warned, true, 'phải ghi cảnh báo khi loại câu hỏng');
  assert.equal(res.droppedCount, 2);
  assert.equal(res.questions.length, 3, 'phải thay thế bằng câu hợp lệ từ pool');
  assert.ok(res.questions.every((q) => isRenderablePictureQuestion(q, { ttsAvailable: true })));

  // Phản hồi sai 1 dòng pet không lặp "Đáp án đúng là"
  const fb = formatWrongPetFeedback({ promptWord: { word: 'frog', meaning: 'con ếch' }, options: ['frog'], correct: 0 });
  assert.equal(fb.plain, 'Đây là frog — con ếch');
  assert.equal(fb.speakText, 'frog');
});

test('B2: Kiểm tra Unit nhóm Mới học — chỉ 3 dạng (listen-pick-image, image-pick-word, pattern-fill), tối đa 3 lựa chọn', () => {
  const allowedKinds = new Set(['listen-pick-image', 'image-pick-word', 'pattern-fill']);
  const playableUnits = BEGINNER_UNITS.filter((u) => !u.comingSoon && u.lessons.length > 0);
  assert.equal(playableUnits.length, 3, 'hiện có 3 unit S1–S3');

  for (const unit of playableUnits) {
    const qs = buildCheckpointQuestions(unit, 10, ALL_LESSONS, 'beginner');
    assert.equal(qs.length, 10, `Unit ${unit.id} phải sinh 10 câu`);
    for (const q of qs) {
      assert.ok(allowedKinds.has(q.kind), `dạng không hợp lệ: ${q.kind}`);
      assert.equal(q.options.length, 3, `Starter phải có đúng 3 lựa chọn, nhận ${q.options.length}`);
      if (q.kind === 'listen-pick-image') {
        assert.ok(q.audioText || q.speak, 'câu nghe phải có audioText/speak để tự phát');
        assert.equal(q.choiceWords?.length, 3, 'listen-pick-image phải có 3 choiceWords để vẽ hình');
      }
    }
  }
});

test('B3: Validator pattern-fill trên toàn bộ 12 bài S1–S3 — 0 lỗi L1, loại AMBIGUOUS_WORDS, s1-hello/s1-size tắt pattern-fill', () => {
  assert.equal(STARTER_LESSONS.length, 12);

  // Kiểm AMBIGUOUS_WORDS hoạt động đúng
  assert.equal(areVisuallyAmbiguous({ word: 'cow', image: null }, { word: 'buffalo', image: null }), true);
  assert.equal(areVisuallyAmbiguous({ word: 'cow', image: '/image/words/cow.webp' }, { word: 'buffalo', image: '/image/words/buffalo.webp' }), false);
  assert.equal(areVisuallyAmbiguous({ word: 'friend', image: null }, { word: 'boy', image: null }), true);

  for (const lesson of STARTER_LESSONS) {
    const words = lesson.words.map((w) => ({ ...w, category: w.category || lesson.category }));
    const qs = generatePictureChallenge(words, lesson.pattern, 12, { optionCount: 3 });
    const vRes = validatePicturePattern(lesson, qs);
    assert.equal(vRes.errors.length, 0, `Bài ${lesson.id} có lỗi L1: ${vRes.errors.map((e) => e.message).join('; ')}`);

    if (lesson.id === 's1-hello' || lesson.id === 's1-size') {
      assert.equal(isPatternFillLessonEligible(lesson), false, `${lesson.id} phải tắt pattern-fill`);
      assert.equal(qs.filter((q) => q.kind === 'pattern-fill').length, 0, `${lesson.id} không được sinh pattern-fill`);
      assert.ok(vRes.warnings.some((w) => w.code === QUESTION_CODES.PIC_PATTERN_SCENE), `${lesson.id} phải báo cảnh báo Q-PIC-PATTERN-SCENE`);
    } else {
      assert.equal(isPatternFillLessonEligible(lesson), true, `${lesson.id} phải chạy được pattern-fill`);
      const pQs = generatePictureChallenge(words, lesson.pattern, 8, { onlyKind: 'pattern-fill', optionCount: 3 });
      assert.ok(pQs.length >= 4, `${lesson.id} phải sinh được câu pattern-fill`);
      for (const q of pQs) {
        assert.equal(q.options.length, 3);
        const choiceSet = new Set(q.choiceWords.map((w) => w.word.toLowerCase()));
        // s1-farm: không bao giờ để cow và buffalo cùng 1 câu
        assert.ok(!(choiceSet.has('cow') && choiceSet.has('buffalo')), 'cow và buffalo không được đứng chung 1 câu');
        // s1-me: không bao giờ có friend
        assert.ok(!choiceSet.has('friend'), 'friend không được làm đích hay nhiễu trong pattern-fill');
        // s1-num-1: dùng N bản emoji đếm
        if (lesson.id === 's1-num-1') {
          assert.ok(q.stimulus?.count >= 1 && q.stimulus?.count <= 5 && q.stimulus?.countEmoji, 's1-num-1 phải có stimulus đếm N emoji');
        }
      }
    }
  }
});

test('B6: Mọi trang có nav đều chỉ có ĐÚNG 1 tab active; route bài học vào Focus mode', () => {
  const allNavRoutes = [
    '/', '/learning-path', '/placement', '/lessons', '/lessons/category/starter', '/vocabulary',
    '/practice', '/review', '/mini-games', '/duel', '/typing',
    '/pet', '/collection', '/shop', '/gacha',
    '/overview', '/progress', '/friends', '/friends/123', '/student-ranking', '/leaderboard', '/account', '/admin', '/admin/screens',
  ];
  const groups = [
    { key: 'path', paths: PATH_TAB_PATHS },
    { key: 'learn', paths: LEARN_PATHS },
    { key: 'practice', paths: PRACTICE_PATHS },
    { key: 'pet', paths: PET_PATHS },
    { key: 'me', paths: ME_PATHS },
  ];

  for (const route of allNavRoutes) {
    const matched = groups.filter((g) => g.paths.some((p) => (p === '/' ? route === '/' : route === p || route.startsWith(`${p}/`))));
    assert.equal(matched.length, 1, `Route "${route}" khớp ${matched.length} nhóm nav (${matched.map((m) => m.key).join(', ')})`);
    assert.equal(resolveActiveMobileTab(route), matched[0].key);
  }

  assert.equal(resolveActiveMobileTab('/'), 'path');
  assert.equal(resolveActiveMobileTab('/learning-path'), 'path');
  assert.equal(isLessonFocusRoute('/lessons/s1-pets'), true);
  assert.equal(isLessonFocusRoute('/lessons/greetings'), true);
  assert.equal(isLessonFocusRoute('/lessons'), false);
  assert.equal(isLessonFocusRoute('/lessons/category/starter'), false);
});

test('B7 & D5: Tài khoản thử + s1-pets chạy 6 màn F; tài khoản thường rơi về PictureLesson; pickWeighted không chọn trọng số 0', () => {
  const s1Pets = ALL_LESSONS.find((l) => l.id === 's1-pets');
  const adapted = pictureToScreenLesson(s1Pets);

  // 1. Tài khoản thử (F = test) → đủ 6 màn F, 0 màn T
  const testerMix = mixLesson({
    lesson: adapted,
    group: 'beginner',
    config: SCREEN_CONFIG,
    isTester: true,
    registry: SCREEN_CATALOG,
    seed: 101,
  });
  assert.equal(canUseMixedScreensForPicture(testerMix), true);
  assert.equal(testerMix.screens.length, 6);
  assert.deepEqual(testerMix.screens.map((s) => s.code).sort(), EXPECTED_PICTURE_F);
  assert.ok(testerMix.screens.every((s) => s.level === 'friendly'));

  // 2. Tài khoản thường (F = test) → KHÔNG có màn T nào, rơi về PictureLesson
  const normalMix = mixLesson({
    lesson: adapted,
    group: 'beginner',
    config: SCREEN_CONFIG,
    isTester: false,
    registry: SCREEN_CATALOG,
    seed: 101,
  });
  assert.equal(normalMix.screens.length, 0);
  assert.ok(normalMix.screens.every((s) => !s.code.startsWith('T-')));
  assert.equal(canUseMixedScreensForPicture(normalMix), false);

  // 3. D5 tổng quát: pickWeighted không bao giờ chọn mức trọng số 0 (kể cả trên bài thường!)
  const zeroPicked = pickWeighted([{ code: 'T-01', level: 'focus' }], { friendly: 1, focus: 0 }, () => 0.5);
  assert.equal(zeroPicked, null);

  const regularLesson = ALL_LESSONS.find((l) => l.id === 'greetings');
  const beginnerNoF = mixLesson({
    lesson: regularLesson,
    group: 'beginner',
    config: SCREEN_CONFIG, // tất cả F = test, chỉ T = on
    isTester: false,
    registry: SCREEN_CATALOG,
    seed: 42,
  });
  assert.ok(beginnerNoF.screens.every((s) => !s.code.startsWith('T-')), `nhóm beginner không có màn F không được chứa T-*: ${beginnerNoF.screens.map((s) => s.code).join(',')}`);
});

test('B8 & D4: pictureToScreenLesson với s1-hello, s1-pets, fixture s1-toy + ma trận 12/12 bài S1–S3', () => {
  const s1Hello = ALL_LESSONS.find((l) => l.id === 's1-hello');
  const s1Pets = ALL_LESSONS.find((l) => l.id === 's1-pets');
  const s1ToyFixture = {
    id: 's1-toy',
    format: 'picture',
    track: 'starter',
    category: 'object',
    title: 'Đồ chơi',
    words: [
      { word: 'ball',       meaning: 'quả bóng', emoji: '⚽', image: null, audio: null },
      { word: 'doll',       meaning: 'búp bê',   emoji: '🪆', image: null, audio: null },
      { word: 'kite',       meaning: 'con diều', emoji: '🪁', image: null, audio: null },
      { word: 'teddy bear', meaning: 'gấu bông', emoji: '🧸', image: null, audio: null },
      { word: 'robot',      meaning: 'rô-bốt',   emoji: '🤖', image: null, audio: null },
      { word: 'toy car',    meaning: 'ô tô đồ chơi', emoji: '🚗', image: null, audio: null },
    ],
    pattern: { en: 'I have a ___.', vi: 'Em có một ___.', image: null },
  };

  // Không mutate bài gốc
  const helloOrigSnap = JSON.stringify(s1Hello);
  const adaptedHello = pictureToScreenLesson(s1Hello);
  assert.equal(JSON.stringify(s1Hello), helloOrigSnap, 'không được sửa dữ liệu bài gốc');
  assert.equal(adaptedHello.variant, 'picture');
  assert.equal(adaptedHello.vocabulary.length, 6);
  assert.equal(adaptedHello.vocabulary[0].emoji, '👋');
  assert.equal(adaptedHello.vocabulary[0].category, 'greeting');

  const adaptedPets = pictureToScreenLesson(s1Pets);
  assert.equal(adaptedPets.variant, 'picture');
  assert.ok(adaptedPets.pictureSpeakItems.length > adaptedPets.vocabulary.length, 's1-pets phải kèm câu mẫu trong pictureSpeakItems');

  const adaptedToy = pictureToScreenLesson(s1ToyFixture);
  assert.equal(adaptedToy.variant, 'picture');
  const spellableToy = adaptedToy.vocabulary.filter(isPictureSpellableWord).map((w) => w.word);
  assert.deepEqual(spellableToy, ['ball', 'doll', 'kite', 'robot'], 'F-02 picture phải loại teddy bear và toy car');

  // F-08 picture deck: giữ emoji/image/swatch và side='pic'
  const deck = createMemoryDeck(
    adaptedPets.vocabulary.slice(0, 4).map((v, i) => ({ pairId: `p-${i}`, wordId: v.word, ...v })),
    () => 0.3,
    { pictureMode: true },
  );
  assert.equal(deck.length, 8);
  assert.equal(deck.filter((c) => c.side === 'pic').length, 4);
  assert.ok(deck.every((c) => Boolean(c.emoji || c.image || c.swatch)));

  // Toàn bộ 12/12 bài S1–S3 đều chạy đủ 6 màn F và chặn T-* & F-05/07/09/10/11
  const catalogByCode = Object.fromEntries(SCREEN_CATALOG.map((s) => [s.code, s]));
  for (const raw of STARTER_LESSONS) {
    const ad = pictureToScreenLesson(raw);
    for (const code of EXPECTED_PICTURE_F) {
      const r = catalogByCode[code].canRun(ad);
      assert.equal(r.ok, true, `Bài ${raw.id} phải chạy được ${code} (thiếu: ${r.missing.join(', ')})`);
    }
    for (const code of BLOCKED_PICTURE_F) {
      assert.equal(catalogByCode[code].canRun(ad).ok, false, `Bài ${raw.id} phải chặn ${code}`);
    }
    for (const s of SCREEN_CATALOG.filter((x) => x.level === 'focus')) {
      assert.equal(s.canRun(ad).ok, false, `Bài ${raw.id} phải chặn ${s.code}`);
    }
  }
});

test('D7 & Mục 2: F-04 beginner không ghi skillsHit khi bấm "Con đã nói"; lesson-stars bỏ speak; cờ dev bỏ qua ở prod', () => {
  // F-04: micUsed=false → passed=true, recordSkillHit=false (kể cả beginner)
  const manualBeginner = evaluateSpeakAttempt({ group: 'beginner', score: 100, micUsed: false });
  assert.deepEqual(manualBeginner, { passed: true, recordSkillHit: false });

  // lesson-stars: màn speak của beginner không tính vào độ chính xác
  const starRes = computeLessonResult({
    group: 'beginner',
    results: [
      { slot: 'intro', total: 6, firstTryCorrect: 6 },
      { slot: 'listen', total: 6, firstTryCorrect: 6 },
      { slot: 'read', total: 4, firstTryCorrect: 4 },
      { slot: 'write', total: 4, firstTryCorrect: 4 },
      { slot: 'speak', total: 5, firstTryCorrect: 0 }, // cố tình 0/5 — không được làm tụt sao!
      { slot: 'boss', total: 6, firstTryCorrect: 6 },
    ],
    bossCorrect: 6,
    bossTotal: 6,
    passRate: 4 / 6,
  });
  assert.equal(starRes.passed, true);
  assert.equal(starRes.accuracy, 1);
  assert.equal(starRes.stars, 3);

  // Cờ dev VITE_DEV_FORCE_SCREEN_TESTER=1: hoạt động ở DEV, LUÔN bị bỏ qua ở production!
  assert.equal(resolveDevForceTester({ isDev: true, envFlag: '1' }), true);
  assert.equal(resolveDevForceTester({ isDev: true, localFlag: '1' }), true);
  assert.equal(resolveDevForceTester({ isDev: true, envFlag: '0', localFlag: '0' }), false);
  assert.equal(resolveDevForceTester({ isDev: false, envFlag: '1', localFlag: '1' }), false);
  assert.equal(resolveDevForceTester({ isDev: false, envFlag: 'true', localFlag: 'true' }), false);
});

test('Guard cấu hình: 11 màn F vẫn giữ nguyên trạng thái test (không bật on)', () => {
  for (let i = 1; i <= 11; i++) {
    const code = `F-${String(i).padStart(2, '0')}`;
    assert.equal(SCREEN_CONFIG.status[code], 'test', `${code} phải giữ trạng thái test`);
  }
});
