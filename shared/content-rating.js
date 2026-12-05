// shared/content-rating.js — Lọc từ vựng theo độ tuổi, dùng chung cho client và server
// Nguồn: claude/GEMINI-VOCAB-CONTENT-RATING-v1.0.md

export const RATING_ADULT = 'adult';

export const isAdultWord = (w) => w?.rating === RATING_ADULT;

/** Lọc cây chủ đề theo quyền xem. Bỏ subtopic/topic rỗng sau khi lọc. Không sửa mảng gốc. */
export function filterTopics(topics, { adult = false } = {}) {
  if (adult) return topics;
  return topics
    .map((t) => ({
      ...t,
      subtopics: t.subtopics
        .map((s) => ({ ...s, words: s.words.filter((w) => !isAdultWord(w)) }))
        .filter((s) => s.words.length > 0),
    }))
    .filter((t) => t.subtopics.length > 0);
}

export const filterWords = (words, { adult = false } = {}) =>
  adult ? words : words.filter((w) => !isAdultWord(w));

/** Đấu trường, bạn bè, mọi chế độ nhiều người: luôn bỏ từ adult. */
export const filterWordsShared = (words) => words.filter((w) => !isAdultWord(w));
