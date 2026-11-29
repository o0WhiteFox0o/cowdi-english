/**
 * Guard giao diện cho câu hỏi Starter/picture theo STD-QUESTION-QUALITY §5.3 & P0.1.2.
 * Pure JS — không phụ thuộc DOM/React để chạy unit test (B1).
 */

const ADMIN_LOG_KEY = 'cowdi_admin_question_guard_log';

export function getQuestionStimulus(q) {
  const s = q?.stimulus || {};
  const pw = q?.promptWord || {};
  return {
    image: s.image || q?.image || pw.image || null,
    swatch: s.swatch || q?.swatch || pw.swatch || null,
    emoji: s.emoji || q?.emoji || pw.emoji || null,
    count: s.count || null,
    countEmoji: s.countEmoji || null,
    countMode: s.countMode || null,
    audioText: s.audioText || q?.audioText || q?.speak || null,
    audioUrl: s.audioUrl || q?.audioUrl || q?.audio || pw.audio || null,
  };
}

export function hasQuestionVisual(q) {
  const st = getQuestionStimulus(q);
  return Boolean(st.image || st.swatch || st.emoji || (Number(st.count) > 0));
}

export function hasQuestionAudio(q, ttsAvailable = true) {
  const st = getQuestionStimulus(q);
  if (st.audioUrl) return true;
  if (st.audioText && ttsAvailable) return true;
  return false;
}

/**
 * Kiểm tra 1 câu hỏi có đủ dữ kiện hiển thị không (STD-QUESTION-QUALITY §5.3):
 * - `image-pick-word` / `pattern-fill`: bắt buộc có image/swatch/emoji/count.
 * - `listen-*`: bắt buộc có audioUrl hoặc (audioText && ttsAvailable).
 */
export function isRenderablePictureQuestion(q, { ttsAvailable = true } = {}) {
  if (!q || !Array.isArray(q.options) || q.options.length < 2) return false;
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length) return false;

  const type = String(q.type || q.kind || '').trim();
  if (type === 'image-pick-word' || q.kind === 'pattern-fill') {
    return hasQuestionVisual(q);
  }
  if (type.startsWith('listen-')) {
    return hasQuestionAudio(q, ttsAvailable);
  }
  return true;
}

function recordAdminGuardLog(entry) {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(ADMIN_LOG_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift({ ...entry, at: new Date().toISOString() });
    localStorage.setItem(ADMIN_LOG_KEY, JSON.stringify(list.slice(0, 50)));
  } catch { /* ignore */ }
}

/**
 * Lọc câu hỏng (thiếu hình ở image-pick-word/pattern-fill, thiếu audio ở listen-*),
 * thay bằng câu hợp lệ từ `replacementPool`; nếu vẫn thiếu thì giảm tổng số câu
 * và ghi cảnh báo console + log admin.
 */
export function filterAndReplaceInvalidQuestions(
  questions = [],
  replacementPool = [],
  { ttsAvailable = true, context = 'picture-quiz', onWarn = null } = {},
) {
  const valid = [];
  const dropped = [];
  const usedKeys = new Set();

  const keyOf = (q) => `${q?.kind || q?.type || ''}:${q?.promptWord?.word || q?.question || ''}:${q?.correct ?? ''}`;

  for (const q of questions || []) {
    if (isRenderablePictureQuestion(q, { ttsAvailable })) {
      valid.push(q);
      usedKeys.add(keyOf(q));
    } else {
      dropped.push(q);
    }
  }

  if (dropped.length > 0) {
    const replacements = [];
    for (const cand of replacementPool || []) {
      if (valid.length >= (questions || []).length) break;
      const k = keyOf(cand);
      if (usedKeys.has(k)) continue;
      if (isRenderablePictureQuestion(cand, { ttsAvailable })) {
        valid.push(cand);
        replacements.push(cand);
        usedKeys.add(k);
      }
    }

    const msg = `[QuestionGuard:${context}] Loại ${dropped.length} câu thiếu dữ kiện, thay ${replacements.length} câu (còn ${valid.length}/${(questions || []).length} câu).`;
    if (typeof onWarn === 'function') {
      onWarn(msg, { dropped, replaced: replacements.length, finalCount: valid.length });
    } else {
      console.warn(msg);
    }
    recordAdminGuardLog({ context, droppedCount: dropped.length, replacedCount: replacements.length, finalCount: valid.length });
  }

  return { questions: valid, droppedCount: dropped.length };
}

/**
 * Phản hồi sai 1 dòng duy nhất cho pet (P0.1.4):
 * "Đây là frog — con ếch" (không lặp dòng "Đáp án đúng là ...").
 */
export function formatWrongPetFeedback(q) {
  const pw = q?.promptWord;
  if (pw?.word && pw?.meaning) {
    return {
      prefix: 'Đây là ',
      word: pw.word,
      meaning: pw.meaning,
      speakText: pw.word,
      plain: `Đây là ${pw.word} — ${pw.meaning}`,
    };
  }
  const ans = q?.options?.[q?.correct] || '';
  return {
    prefix: 'Đây là ',
    word: String(ans),
    meaning: '',
    speakText: q?.audioText || q?.speak || String(ans),
    plain: `Đây là ${ans}`,
  };
}
