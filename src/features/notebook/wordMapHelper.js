// Helper dựng wordMap & kho từ fallback từ dữ liệu từ vựng sẵn có của Cowdi.
import { LESSONS } from '../../data/lessons';
import { VOCAB_TOPICS } from '../../data/vocab-topics';
import { normalizeWordKey } from './notebookStore';
import { isAdultWord } from '../../../shared/content-rating.js';

let cachedWordMap = null;
let cachedLexiconList = null;

export function getCowdiWordMap() {
  if (cachedWordMap) return cachedWordMap;
  const map = {};
  const lex = [];

  for (const lesson of LESSONS) {
    for (const v of lesson.vocabulary || []) {
      if (!v?.word) continue;
      const key = normalizeWordKey(v.word);
      const item = {
        word: v.word,
        meaning: v.meaning || v.vi || '',
        pos: v.pos || v.type || '',
        illustration: v.illustration || v.emoji || '',
      };
      map[key] = item;
      map[v.word] = item;
    }
  }

  for (const topic of VOCAB_TOPICS) {
    for (const sub of topic.subtopics || []) {
      for (const w of sub.words || []) {
        if (!w?.word) continue;
        const key = normalizeWordKey(w.word);
        const existing = map[key];
        const merged = {
          word: existing?.word || w.word,
          meaning: existing?.meaning || w.meaning || w.vi || '',
          pos: existing?.pos || w.pos || w.type || '',
          illustration: existing?.illustration || w.illustration || w.emoji || sub.icon || '',
          // Từ adult vẫn tra được khi người dùng tự lưu, nhưng không vào kho từ dự phòng (đáp án nhiễu, gợi ý)
          adult: existing ? Boolean(existing.adult) : isAdultWord(w),
        };
        map[key] = merged;
        map[w.word] = merged;
      }
    }
  }

  const seenLex = new Set();
  for (const item of Object.values(map)) {
    const key = normalizeWordKey(item.word);
    if (!seenLex.has(key) && item.meaning && !item.adult) {
      seenLex.add(key);
      lex.push(item);
    }
  }

  cachedWordMap = map;
  cachedLexiconList = lex;
  return cachedWordMap;
}

export function getCowdiLexiconFallback() {
  if (!cachedLexiconList) getCowdiWordMap();
  return cachedLexiconList || [];
}
