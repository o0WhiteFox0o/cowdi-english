/**
 * pictureAdapter.js — Bộ chuyển bài định dạng `picture` (nhóm Mới học) sang khung dữ liệu
 * mà hệ thống 6 màn Thân thiện (F-01, F-02, F-03, F-04, F-06, F-08) đang đọc.
 *
 * Nguyên tắc (GEMINI-BEGINNER-SCREENS-FIX P1.1):
 * - Không sửa file dữ liệu bài gốc (pure function, không mutate `lesson`).
 * - Giữ nguyên `image`, `emoji`, `swatch`, `audio`, `meaning`, `category` của từng từ.
 * - Gắn cờ `variant: 'picture'`.
 */

import { getWordId } from '../../vocab/wordProgress.js';
import { isPatternFillLessonEligible, isPatternFillWordEligible } from '../../../../shared/question-rules.js';

export function isPictureLesson(lesson) {
  return Boolean(lesson && (lesson.format === 'picture' || lesson.variant === 'picture'));
}

/**
 * Đổi bài `format: 'picture'` sang khung bài dùng cho `mixLesson` & `ScreenHost`.
 */
export function pictureToScreenLesson(lesson) {
  if (!lesson || lesson.format !== 'picture') return lesson;

  const rawWords = Array.isArray(lesson.words) ? lesson.words : [];
  const pattern = lesson.pattern || null;
  const patternEligible = isPatternFillLessonEligible(lesson);

  const vocabulary = rawWords
    .filter((w) => w && w.word && w.meaning)
    .map((w) => {
      const cat = w.category || lesson.category || null;
      const wordWithCat = { ...w, category: cat };
      const usePat = patternEligible && isPatternFillWordEligible(wordWithCat, pattern);
      return {
        word: String(w.word).trim(),
        meaning: String(w.meaning).trim(),
        image: w.image || null,
        emoji: w.emoji || null,
        illustration: w.emoji || '🖼️',
        swatch: w.swatch || null,
        audio: w.audio || null,
        category: cat,
        example: usePat && pattern?.en ? pattern.en.replace('___', String(w.word).trim()) : '',
        exampleVi: usePat && pattern?.vi ? pattern.vi.replace('___', String(w.meaning).trim()) : '',
      };
    });

  // Danh sách item nói cho F-04: từ đơn + tối đa 2 câu mẫu (nếu bài dùng được pattern)
  const pictureSpeakItems = vocabulary.map((v) => ({
    en: v.word,
    vi: v.meaning,
    label: v.word,
    image: v.image,
    emoji: v.emoji,
    swatch: v.swatch,
    audio: v.audio,
    wordIds: [getWordId(v)],
    isPatternSentence: false,
  }));

  if (patternEligible && pattern?.en && pattern?.vi) {
    const patternSamples = vocabulary
      .filter((v) => v.example && v.exampleVi)
      .slice(0, 2)
      .map((v) => ({
        en: v.example,
        vi: v.exampleVi,
        label: 'Câu mẫu',
        image: v.image,
        emoji: v.emoji,
        swatch: v.swatch,
        audio: null,
        wordIds: [getWordId(v)],
        isPatternSentence: true,
      }));
    pictureSpeakItems.push(...patternSamples);
  }

  return {
    ...lesson,
    variant: 'picture',
    format: 'picture',
    words: rawWords.map((w) => ({ ...w, category: w.category || lesson.category || null })),
    vocabulary,
    pictureSpeakItems,
    // Không tạo grammar / reading / dialogPrompts / trueFalse giả để F-05, F-07, F-09, F-10, F-11 giữ canRun = false
    grammar: [],
    reading: null,
  };
}

/**
 * Kiểm tra kết quả `mixLesson` có đủ điều kiện chạy hệ thống màn cho bài `picture` không (P1.3):
 * - Có Màn 1 (`intro`) + Boss (`boss`) + >= 2 màn kỹ năng (`listen`, `read`, `write`, `speak`).
 * - 100% là màn Thân thiện (`level === 'friendly'`), không bao giờ chứa màn Tập trung `T-*`.
 */
export function canUseMixedScreensForPicture(mix) {
  const screens = Array.isArray(mix?.screens) ? mix.screens : [];
  if (screens.length === 0) return false;
  if (screens.some((s) => s.level !== 'friendly' || String(s.code || '').startsWith('T-'))) {
    return false;
  }
  const hasIntro = screens.some((s) => s.slot === 'intro');
  const hasBoss = screens.some((s) => s.slot === 'boss');
  const skillCount = screens.filter((s) => ['listen', 'read', 'write', 'speak'].includes(s.slot)).length;
  return hasIntro && hasBoss && skillCount >= 2;
}
