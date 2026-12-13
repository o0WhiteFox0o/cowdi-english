// Helper dựng wordMap & kho từ fallback từ dữ liệu từ vựng sẵn có của Cowdi (v5.0 §3.4).
import { ALL_LESSONS } from '../../data/lessons/index.js';
import { VOCAB_TOPICS } from '../../data/vocab-topics.js';
import { normalizeWordKey } from './notebookStore.js';
import { isAdultWord } from '../../../shared/content-rating.js';

let cachedWordMap = null;
let cachedLexiconList = null;

function isImagePath(val) {
  if (!val || typeof val !== 'string') return false;
  const s = val.trim();
  return s.startsWith('/') || /^https?:\/\//i.test(s) || /\.(webp|png|jpe?g|svg|avif)$/i.test(s);
}

function normalizeExamples(v) {
  const out = [];
  if (Array.isArray(v?.examples)) {
    for (const ex of v.examples) {
      if (typeof ex === 'string' && ex.trim()) {
        out.push({ en: ex.trim(), vi: '' });
      } else if (ex && typeof ex === 'object' && (ex.en || ex.sentence || ex.text)) {
        out.push({
          en: String(ex.en || ex.sentence || ex.text || '').trim(),
          vi: String(ex.vi || ex.translation || ex.meaning || '').trim(),
        });
      }
    }
  }
  if (!out.length && v?.example) {
    out.push({
      en: String(v.example).trim(),
      vi: String(v.exampleVi || '').trim(),
    });
  }
  return out;
}

export function getCowdiWordMap() {
  if (cachedWordMap) return cachedWordMap;
  const map = {};
  const lex = [];

  for (const lesson of ALL_LESSONS || []) {
    const lessonId = lesson?.id || '';
    const lessonTitle = lesson?.title || lesson?.name || lessonId;
    for (const v of lesson?.vocabulary || []) {
      if (!v?.word) continue;
      const key = normalizeWordKey(v.word);
      const meaning = String(v.meaning || v.vi || '').trim();
      const existing = map[key];
      const examples = normalizeExamples(v);
      const lessonIds = existing?.lessonIds ? [...existing.lessonIds] : [];
      const lessonTitles = existing?.lessonTitles ? [...existing.lessonTitles] : [];
      if (lessonId && !lessonIds.includes(lessonId)) {
        lessonIds.push(lessonId);
        lessonTitles.push(lessonTitle);
      }
      const altMeanings = existing?.altMeanings ? [...existing.altMeanings] : [];
      if (existing?.meaning && meaning && meaning !== existing.meaning && !altMeanings.includes(meaning)) {
        altMeanings.push(meaning);
      }
      const existingIllus = existing?.illustration || '';
      const nextIllus = isImagePath(existingIllus)
        ? existingIllus
        : (isImagePath(v.illustration) ? v.illustration : (existingIllus || v.illustration || v.emoji || ''));

      const item = {
        word: existing?.word || v.word,
        meaning: existing?.meaning || meaning,
        altMeanings,
        pos: existing?.pos || v.pos || v.type || '',
        phonetic: existing?.phonetic || v.phonetic || v.ipa || '',
        illustration: nextIllus,
        examples: existing?.examples?.length ? existing.examples : examples,
        example: existing?.example || examples[0]?.en || '',
        exampleVi: existing?.exampleVi || examples[0]?.vi || '',
        memoryTip: existing?.memoryTip || v.memoryTip || v.tip || '',
        related: existing?.related?.length ? existing.related : (Array.isArray(v.related) ? v.related : []),
        lessonIds,
        lessonTitles,
        adult: existing ? Boolean(existing.adult) : isAdultWord(v),
      };
      map[key] = item;
      map[v.word] = item;
    }
  }

  for (const topic of VOCAB_TOPICS || []) {
    const topicId = topic?.id || '';
    for (const sub of topic?.subtopics || []) {
      const subId = sub?.id || '';
      for (const w of sub?.words || []) {
        if (!w?.word) continue;
        const key = normalizeWordKey(w.word);
        const existing = map[key];
        const meaning = String(w.meaning || w.vi || '').trim();
        const examples = normalizeExamples(w);
        const altMeanings = existing?.altMeanings ? [...existing.altMeanings] : [];
        if (existing?.meaning && meaning && meaning !== existing.meaning && !altMeanings.includes(meaning)) {
          altMeanings.push(meaning);
        }
        const existingIllus = existing?.illustration || '';
        const nextIllus = isImagePath(existingIllus)
          ? existingIllus
          : (isImagePath(w.illustration) ? w.illustration : (existingIllus || w.illustration || w.emoji || sub.icon || ''));

        const merged = {
          word: existing?.word || w.word,
          meaning: existing?.meaning || meaning,
          altMeanings,
          pos: existing?.pos || w.pos || w.type || '',
          phonetic: existing?.phonetic || w.phonetic || w.ipa || '',
          illustration: nextIllus,
          examples: existing?.examples?.length ? existing.examples : examples,
          example: existing?.example || examples[0]?.en || '',
          exampleVi: existing?.exampleVi || examples[0]?.vi || '',
          memoryTip: existing?.memoryTip || w.memoryTip || w.tip || '',
          related: existing?.related?.length ? existing.related : (Array.isArray(w.related) ? w.related : []),
          lessonIds: existing?.lessonIds || [],
          lessonTitles: existing?.lessonTitles || [],
          topicId: existing?.topicId || topicId,
          subtopicId: existing?.subtopicId || subId,
          mindmapImage: existing?.mindmapImage || sub?.mindmapImage || '',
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
