// ════════════════════════════════════════════════════════════════
// QUESTION QUALITY VALIDATOR — Cowdi English
// Chuẩn: docs/05-implementation/content/STD-QUESTION-QUALITY-v1.0.md §5.1
// Pure JS — chạy được cả trong Node lẫn trình duyệt, không phụ thuộc DOM/fs.
// ════════════════════════════════════════════════════════════════

import { getWordCategory } from '../src/data/lexicon/categories.js';
import { areSynonymsOrVariants } from '../src/data/lexicon/synonyms.js';
import { isAmbiguousEmoji, CATEGORY_LOCK_PROMPT_RE } from '../src/data/lexicon/ambiguous-emoji.js';

export const QUESTION_CODES = {
  AUDIO_MISSING: 'Q-L2-AUDIO',
  LISTEN_PROMPT_MISMATCH: 'Q-L2-PROMPT',
  IMAGE_MISSING: 'Q-L2-IMAGE',
  ANSWER_LEAK: 'Q-L3-LEAK',
  EMOJI_IN_PROMPT: 'Q-L3-EMOJI',
  OPTION_COUNT: 'Q-OPT-COUNT',
  OPTION_DUP: 'Q-OPT-DUP',
  OPTION_ALL_OF_ABOVE: 'Q-OPT-ALL',
  CATEGORY_MISMATCH: 'Q-L5-CAT',
  LANG_MIX: 'Q-L5-LANG',
  SYNONYM_DISTRACTOR: 'Q-L1-SYN',
  AMBIGUOUS_EMOJI: 'Q-AMBIG-EMOJI',
  LENGTH_BIAS: 'Q-LEN',
  POSITION_BIAS: 'Q-POS',
  EXPLANATION_WEAK: 'Q-EXPL',
  PIC_PATTERN_SCENE: 'Q-PIC-PATTERN-SCENE',
  PIC_PATTERN_L1: 'Q-PIC-PATTERN-L1',
};

/**
 * Các nhóm từ dễ nhầm hình khi chỉ dùng emoji (STD-QUESTION-QUALITY §3.2 & D2/D3).
 * Khi cả 2 từ chưa có ảnh riêng (`image`), không được xuất hiện cùng trong một câu hỏi.
 */
export const AMBIGUOUS_WORDS = [
  ['cow', 'buffalo'],
  ['friend', 'boy', 'girl'],
];

export const PATTERN_FILL_BLOCKED_CATEGORIES = new Set(['greeting', 'adjective']);
export const PATTERN_FILL_EXCLUDED_WORDS = new Set(['friend']);

export const NUMBER_WORD_COUNTS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function normWordKey(w) {
  return String(typeof w === 'string' ? w : (w?.word || '')).trim().toLowerCase();
}

/** Hai từ có thuộc cùng nhóm dễ nhầm hình khi thiếu ảnh riêng không? */
export function areVisuallyAmbiguous(a, b) {
  const wa = normWordKey(a);
  const wb = normWordKey(b);
  if (!wa || !wb || wa === wb) return false;
  // Khi cả hai đã có ảnh riêng (/image/words/*.webp), không còn nhầm emoji
  const hasRealImgA = typeof a === 'object' && Boolean(a?.image);
  const hasRealImgB = typeof b === 'object' && Boolean(b?.image);
  if (hasRealImgA && hasRealImgB) return false;
  return AMBIGUOUS_WORDS.some((group) => group.includes(wa) && group.includes(wb));
}

/** Kiểm tra 1 từ có dùng được làm đích cho pattern-fill bằng dữ kiện hình hiện có không. */
export function isPatternFillWordEligible(wordObj, pattern = null) {
  if (!wordObj || !pattern?.en || !String(pattern.en).includes('___')) return false;
  const wordKey = normWordKey(wordObj);
  if (!wordKey) return false;
  // Nếu bài có tranh cảnh riêng cho từng từ (sceneImages[word]) → luôn hợp lệ
  if (pattern.sceneImages && pattern.sceneImages[wordKey]) return true;
  const cat = String(wordObj.category || '').toLowerCase();
  if (PATTERN_FILL_BLOCKED_CATEGORIES.has(cat)) return false;
  if (!wordObj.image && PATTERN_FILL_EXCLUDED_WORDS.has(wordKey)) return false;
  const hasVisual = Boolean(
    wordObj.image ||
    wordObj.swatch ||
    wordObj.emoji ||
    NUMBER_WORD_COUNTS[wordKey]
  );
  return hasVisual;
}

/** Kiểm tra 1 bài picture có dùng được bước Mẫu câu (pattern-fill) không (10/12 bài S1–S3; trừ s1-hello, s1-size). */
export function isPatternFillLessonEligible(lesson) {
  if (!lesson || lesson.format !== 'picture') return false;
  const pattern = lesson.pattern;
  if (!pattern?.en || !String(pattern.en).includes('___')) return false;
  const words = (lesson.words || []).map((w) => ({ ...w, category: w.category || lesson.category }));
  const eligibleTargets = words.filter((w) => isPatternFillWordEligible(w, pattern));
  if (eligibleTargets.length === 0) return false;
  // Cần ít nhất 1 đích có >= 2 nhiễu hợp lệ cùng nhóm không dễ nhầm và không nằm trong danh sách loại trừ
  return eligibleTargets.some((target) => {
    const validDistractors = words.filter((w) => {
      const k = normWordKey(w);
      if (k === normWordKey(target)) return false;
      if (w.category && target.category && w.category !== target.category) return false;
      if (!w.image && PATTERN_FILL_EXCLUDED_WORDS.has(k)) return false;
      if (areVisuallyAmbiguous(target, w)) return false;
      return true;
    });
    return validDistractors.length >= 2;
  });
}

// Chỉ khớp câu lệnh bảo người học NGHE — không khớp danh từ ghép như "tai nghe", "người nghe", "bài thi nghe"
const LISTEN_INSTRUCTION_RE = /^(?:hãy\s+|lắng\s+)?nghe\b/i;

// Chỉ khớp lời dẫn hỏi trực tiếp về hình/màu/hình dạng hiện trên màn hình
const IMAGE_PROMPT_RE = /\b(hình này|màu này|hình dạng này|bức tranh này)\b/i;

// "Tất cả đều đúng" / "Cả A và B (đều) đúng" / "Không có đáp án nào" (STD §3.4.5)
const ALL_OF_ABOVE_RE = /^(tất cả( các đáp án| đều)? đúng|cả [a-d]( và| lẫn) [a-d]( đều)? đúng|không có đáp án nào( đúng)?|all of the above|none of the above)\.?$/i;

// Câu hỏi về viết hoa / chính tả chữ hoa-thường
const CASE_SENSITIVE_PROMPT_RE = /(viết hoa|chữ hoa|chữ thường|capitalize|capital letter)/i;

// Câu hỏi so sánh Anh-Anh / Anh-Mỹ hoặc sắc thái trang trọng
const VARIANT_OR_NUANCE_PROMPT_RE = /(anh[\s-]anh|anh[\s-]mỹ|british|american|trang trọng|thân mật|khác biệt|phân biệt)/i;

// Câu hỏi kiểm tra ngữ âm/ngữ pháp/chính tả (không áp dụng Q-L5-CAT theo nhóm nghĩa từ đơn)
const NON_SEMANTIC_PROMPT_RE = /(phát âm|trọng âm|chính tả|âm\s+\/|vần|viết đúng|số nhiều|quá khứ|thì\s+|giới từ|mạo từ|ngữ pháp|chỗ trống|___)/i;

// Dấu tiếng Việt đặc trưng
const VI_DIACRITIC_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

// Phương án siêu ngôn ngữ tiếng Việt được phép đứng cạnh phương án tiếng Anh
const METALINGUISTIC_VI_RE = /^(không cần|bỏ trống|không dùng|không có|không cặp nào|không xác định|để trống|tất cả|cả hai|cả [a-d]|không mạo từ|không thể|cần thêm|thêm\s+|chỉ\s+)/i;

// Công thức ngữ pháp (V-ing, to V, S + V...) không tính là lẫn ngôn ngữ
const GRAMMAR_FORMULA_RE = /(^|\s)(S\s*\+|V-?ing|to\s+V|V[123]|V\s+quá|V\s+nguyên|V\s+hiện|V\s+tương|Adj|Adv)(\s|$|\+|,)/;

// Từ vay mượn quốc tế phổ biến trong tiếng Việt
const VI_LOANWORDS = new Set([
  'email', 'wifi', 'wi-fi', 'bluetooth', 'internet', 'web', 'app', 'video', 'radio',
  'tv', 'sms', 'gps', 'pdf', 'usb', 'scooter', 'taxi', 'yoga', 'menu', 'cafe', 'hotel',
  'sport', 'film', 'game', 'club', 'team', 'fan', 'golf', 'tennis', 'judo', 'piano',
  'guitar', 'sofa', 'camera', 'micro', 'virus', 'vitamin', 'stress', 'logic', 'alphabet',
  'ipo', 'ceo', 'kpi', 'hr', 'pr', 'it', 'ai', 'yes', 'no', 'ok',
]);

// Âm tiết tiếng Việt không dấu phổ biến (tránh gắn nhầm tiếng Việt không dấu thành tiếng Anh)
const VI_NO_DIACRITIC_SYLLABLES = new Set([
  'a', 'ai', 'an', 'anh', 'ao', 'ba', 'ban', 'bang', 'bao', 'bay', 'be', 'ben', 'bi', 'bien', 'binh', 'bo', 'bon', 'bong', 'buon',
  'ca', 'cac', 'cam', 'can', 'cao', 'cau', 'cha', 'cham', 'chan', 'chao', 'chau', 'che', 'chi', 'chia', 'chim', 'chin', 'cho', 'choi', 'chung', 'chua', 'chuyen',
  'co', 'con', 'cong', 'cua', 'cung', 'cu', 'da', 'dai', 'dan', 'dang', 'danh', 'dao', 'dau', 'day', 'de', 'dem', 'den', 'di', 'dinh', 'do', 'doanh', 'doc', 'doi', 'don', 'dong', 'du', 'dung', 'duoc', 'duong',
  'em', 'ga', 'gai', 'gan', 'gap', 'ghe', 'ghi', 'gia', 'giai', 'giam', 'giao', 'gio', 'gioi', 'giua', 'go', 'goi', 'gom', 'ha', 'hai', 'ham', 'han', 'hang', 'hao', 'hay', 'he', 'hen', 'het', 'hien', 'hieu', 'hinh', 'hoa', 'hoac', 'hoc', 'hoi', 'hom', 'hon', 'hop',
  'in', 'it', 'ke', 'kem', 'kenh', 'keo', 'ket', 'kha', 'khac', 'khach', 'kham', 'khao', 'khe', 'khi', 'kho', 'khoa', 'khoang', 'khong', 'khu', 'khuyen', 'kia', 'kiem', 'kien', 'kim', 'kinh',
  'la', 'lai', 'lam', 'lan', 'lang', 'lao', 'lau', 'le', 'len', 'lien', 'lo', 'loai', 'loi', 'lon', 'long', 'luat', 'luc', 'luon', 'luong', 'ly',
  'ma', 'mai', 'man', 'mang', 'manh', 'mat', 'mau', 'may', 'me', 'men', 'mi', 'mien', 'minh', 'mo', 'moi', 'mon', 'mong', 'mot', 'mua', 'muc', 'mui', 'muon', 'muoi', 'my',
  'na', 'nam', 'nang', 'nao', 'nay', 'ne', 'nem', 'nen', 'neu', 'ngai', 'ngan', 'ngang', 'ngay', 'nghe', 'nghi', 'nghia', 'ngo', 'ngoai', 'ngon', 'ngu', 'nguoi', 'nha', 'nhac', 'nham', 'nhan', 'nhanh', 'nhau', 'nhe', 'nhieu', 'nhin', 'nho', 'nhom', 'nhu', 'nhung', 'niem', 'no', 'noi', 'non', 'nong', 'nu', 'nuoc', 'nuoi',
  'oan', 'oi', 'om', 'on', 'ong', 'pha', 'phai', 'pham', 'phan', 'phap', 'phat', 'phep', 'phi', 'phim', 'pho', 'phong', 'phu', 'phuc', 'phut', 'phuong',
  'qua', 'quan', 'quang', 'quay', 'que', 'quen', 'quoc', 'quy', 'quyen',
  'ra', 'ran', 'rang', 'rat', 're', 'ren', 'rieng', 'ro', 'roi', 'rong', 'ru', 'rui', 'rung',
  'sa', 'sach', 'sai', 'san', 'sang', 'sao', 'sau', 'se', 'sen', 'si', 'sinh', 'so', 'soi', 'son', 'song', 'su', 'sua', 'suc', 'suoi', 'suong',
  'ta', 'tac', 'tai', 'tam', 'tan', 'tang', 'tao', 'tap', 'tat', 'tau', 'tay', 'te', 'ten', 'tet', 'tha', 'tham', 'than', 'thang', 'thanh', 'thao', 'thap', 'that', 'thay', 'the', 'them', 'theo', 'thi', 'thich', 'thien', 'thiet', 'thieu', 'thinh', 'tho', 'thoi', 'thon', 'thong', 'thu', 'thua', 'thuan', 'thuc', 'thue', 'thuo', 'thuoc', 'thuong', 'thuy', 'thuyen',
  'ti', 'tich', 'tien', 'tieng', 'tiep', 'tiet', 'tieu', 'tim', 'tin', 'tinh', 'to', 'toa', 'toan', 'toc', 'toi', 'tom', 'ton', 'tong', 'tot', 'tra', 'trai', 'tram', 'tran', 'trang', 'tranh', 'trao', 'trau', 'tre', 'tren', 'tri', 'trien', 'trieu', 'trinh', 'tro', 'troi', 'tron', 'trong', 'tru', 'trua', 'truc', 'trung', 'truoc', 'truong', 'tu', 'tua', 'tuan', 'tuc', 'tui', 'tung', 'tuoi', 'tuong', 'tuy', 'tuyen',
  'ua', 'uoc', 'uong', 'uu', 'va', 'vai', 'van', 'vang', 'vao', 'vat', 'vay', 've', 'ven', 'vet', 'vi', 'via', 'viec', 'vien', 'viet', 'vinh', 'vo', 'voi', 'von', 'vong', 'vu', 'vua', 'vui', 'vung', 'vuon', 'vuot', 'xa', 'xanh', 'xau', 'xay', 'xe', 'xem', 'xep', 'xi', 'xin', 'xoa', 'xong', 'xu', 'xua', 'xuan', 'xuat', 'xung', 'xuong', 'xuoi', 'y', 'yeu',
]);

function getPrompt(q) {
  return String(q?.promptVi ?? q?.question ?? q?.prompt ?? '').trim();
}

function getAudio(q) {
  return q?.audioText || q?.speak || q?.audioUrl || q?.audio || q?.stimulus?.audioText || q?.stimulus?.audioUrl || null;
}

function getVisual(q) {
  const s = q?.stimulus || {};
  const pw = q?.promptWord || {};
  return {
    image: q?.image || s.image || pw.image || null,
    emoji: q?.emoji || s.emoji || pw.emoji || null,
    swatch: q?.swatch || s.swatch || pw.swatch || null,
    count: s.count || null,
  };
}

function normalizeOption(opt, { preserveCase = false } = {}) {
  let s = String(opt ?? '').trim().replace(/\s+/g, ' ');
  // Bỏ dấu câu cuối (., !, ?) nhưng GIỮ dấu nháy đơn ' để phân biệt "Its" ≠ "It's" ≠ "its'"
  s = s.replace(/[.!?]+$/g, '').trim();
  return preserveCase ? s : s.toLowerCase();
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function classifyOptionLang(opt) {
  const s = String(opt || '').trim();
  if (!s) return 'neutral';
  // Số / ký hiệu / thời gian / mã / chữ cái đơn lẻ (FF, OO, X, Y, A / a)
  if (/^[\d\s.,:%/$€£+\-–—()]+$/.test(s)) return 'neutral';
  if (/^[A-Za-z]{1,2}(\s*\/\s*[A-Za-z]{1,2})*$/.test(s)) return 'neutral';
  if (/^[A-Z]{2,5}$/.test(s)) return 'neutral'; // Acronym: IPO, CEO, UK, US
  if (METALINGUISTIC_VI_RE.test(s)) return 'meta';
  if (GRAMMAR_FORMULA_RE.test(s)) return 'neutral';
  // Dạng song ngữ "word (nghĩa)" hoặc "A = B" hoặc chứa dấu ngoặc giải thích
  if (/[=–—]/.test(s) || /\([^)]+\)/.test(s)) return 'bilingual';
  const hasVi = VI_DIACRITIC_RE.test(s);
  if (hasVi) return 'vi';
  // Kiểm tra từng token ASCII: nếu toàn bộ là âm tiết Việt không dấu hoặc từ vay mượn → tiếng Việt/neutral
  const tokens = s.toLowerCase().match(/[a-z-]+/g) || [];
  if (tokens.length === 0) return 'neutral';
  const allViOrLoan = tokens.every((t) => VI_NO_DIACRITIC_SYLLABLES.has(t) || VI_LOANWORDS.has(t));
  if (allViOrLoan) return 'neutral';
  return 'en';
}

function isPureMeaningPrompt(prompt) {
  return /nghĩa là/i.test(prompt);
}

/**
 * Kiểm tra một câu hỏi đơn lẻ theo 14 mã của STD-QUESTION-QUALITY v1.0.
 * @param {object} q - Câu hỏi (hỗ trợ cả khung cũ `{ question, options, correct }` và khung chuẩn `{ promptVi, stimulus, ... }`)
 * @param {object} [opts]
 * @param {boolean} [opts.strict=false] - true với bài contentVersion === 2 (Q-EXPL thành lỗi)
 * @param {string}  [opts.questionType] - ghi đè type (ví dụ 'heading' cho phép 5 options)
 * @returns {{ errors: Array<{code:string, message:string}>, warnings: Array<{code:string, message:string}> }}
 */
export function validateQuestion(q, opts = {}) {
  const errors = [];
  const warnings = [];
  const { strict = false, questionType = null } = opts;

  const pushErr = (code, message) => errors.push({ code, message });
  const pushWarn = (code, message) => warnings.push({ code, message });

  if (!q || typeof q !== 'object') {
    pushErr(QUESTION_CODES.OPTION_COUNT, 'Câu hỏi rỗng hoặc không phải object');
    return { errors, warnings };
  }

  const prompt = getPrompt(q);
  const type = String(questionType || q.type || q.kind || '').trim();
  const audio = getAudio(q);
  const visual = getVisual(q);
  const options = Array.isArray(q.options) ? q.options : null;
  const correct = q.correct ?? (typeof q.answer === 'number' ? q.answer : undefined);

  // 1. Q-L2-AUDIO & Q-L2-PROMPT
  const isListenType = type.startsWith('listen-');
  const asksListen = LISTEN_INSTRUCTION_RE.test(prompt);
  if ((isListenType || asksListen) && !audio) {
    pushErr(QUESTION_CODES.AUDIO_MISSING, `Câu hỏi yêu cầu nghe ("${prompt.slice(0, 60)}") nhưng thiếu audioText/audioUrl/speak`);
  }
  if (asksListen && type && !isListenType) {
    pushErr(QUESTION_CODES.LISTEN_PROMPT_MISMATCH, `Lời dẫn yêu cầu nghe nhưng type="${type}" không bắt đầu bằng "listen-"`);
  }

  // 2. Q-L2-IMAGE
  const isImageType = type === 'image-pick-word' || q.kind === 'pattern-fill';
  if ((isImageType || IMAGE_PROMPT_RE.test(prompt)) && !visual.image && !visual.emoji && !visual.swatch && !visual.count) {
    pushErr(QUESTION_CODES.IMAGE_MISSING, `Lời dẫn nhắc tới hình/màu ("${prompt.slice(0, 60)}") nhưng thiếu image/emoji/swatch`);
  }

  // 2b. Q-PIC-PATTERN-L1: kiểm tra cặp dễ nhầm hình (AMBIGUOUS_WORDS) trong cùng câu picture
  if (Array.isArray(q.choiceWords) && q.choiceWords.length > 0 && q.promptWord) {
    for (const cw of q.choiceWords) {
      if (areVisuallyAmbiguous(q.promptWord, cw)) {
        pushErr(
          QUESTION_CODES.PIC_PATTERN_L1,
          `Cặp dễ nhầm hình "${q.promptWord.word}" và "${cw.word}" xuất hiện trong cùng câu hỏi`
        );
      }
    }
    if (q.kind === 'pattern-fill') {
      const targetKey = normWordKey(q.promptWord);
      if (!q.promptWord.image && PATTERN_FILL_EXCLUDED_WORDS.has(targetKey)) {
        pushErr(QUESTION_CODES.PIC_PATTERN_L1, `Từ "${q.promptWord.word}" không được làm đích cho pattern-fill khi chưa có ảnh riêng`);
      }
      for (const cw of q.choiceWords) {
        if (!cw?.image && PATTERN_FILL_EXCLUDED_WORDS.has(normWordKey(cw))) {
          pushErr(QUESTION_CODES.PIC_PATTERN_L1, `Từ "${cw.word}" không được làm lựa chọn trong pattern-fill khi chưa có ảnh riêng`);
        }
      }
    }
  }

  // 3. Q-L3-EMOJI
  if (visual.emoji && prompt.includes(visual.emoji)) {
    pushErr(QUESTION_CODES.EMOJI_IN_PROMPT, `Lặp emoji ${visual.emoji} của stimulus ngay trong lời dẫn "${prompt}"`);
  }

  // 4. Q-OPT-COUNT
  const maxOpts = (type === 'heading' || type === 'matching-info') ? 5 : 4;
  const minOpts = 3;
  if (!options || options.length < minOpts || options.length > maxOpts) {
    pushErr(
      QUESTION_CODES.OPTION_COUNT,
      `Số lựa chọn phải trong ${minOpts}–${maxOpts}, đang có ${options ? options.length : 0}`
    );
  }
  const hasValidCorrect = options && Number.isInteger(correct) && correct >= 0 && correct < options.length;
  if (!hasValidCorrect) {
    pushErr(QUESTION_CODES.OPTION_COUNT, `Chỉ số correct=${correct} nằm ngoài phạm vi lựa chọn`);
  }

  // 5. Q-OPT-DUP & Q-OPT-ALL
  if (options && options.length > 0) {
    const rawTrimmed = options.map((o) => String(o ?? '').trim());
    const lowered = rawTrimmed.map((o) => normalizeOption(o, { preserveCase: false }));
    // Câu hỏi kiểm tra viết hoa/dấu câu: tất cả raw đều khác nhau nhưng khi bỏ hoa/dấu câu đều thành 1 chuỗi duy nhất
    const isCapitalizationDrill =
      CASE_SENSITIVE_PROMPT_RE.test(prompt) ||
      (new Set(rawTrimmed).size === options.length && new Set(lowered).size === 1);
    const seen = new Map();
    for (let i = 0; i < options.length; i++) {
      const raw = rawTrimmed[i];
      const norm = isCapitalizationDrill ? raw : lowered[i];
      if (seen.has(norm)) {
        pushErr(QUESTION_CODES.OPTION_DUP, `Trùng lựa chọn "${raw}" (vị trí ${seen.get(norm)} và ${i})`);
      } else {
        seen.set(norm, i);
      }
      if (ALL_OF_ABOVE_RE.test(raw)) {
        pushErr(QUESTION_CODES.OPTION_ALL_OF_ABOVE, `Không dùng phương án "${raw}" (STD §3.4.5)`);
      }
    }
  }

  if (hasValidCorrect) {
    const correctOpt = String(options[correct] ?? '').trim();
    const distractors = options.filter((_, i) => i !== correct).map((o) => String(o ?? '').trim());

    // 6. Q-L3-LEAK (lộ đáp án đúng trong prompt hoặc stimulus.text)
    if (type !== 'word-pick-meaning') {
      // Case A: `"Word" nghĩa là:` có đáp án đúng y hệt `"Word"` (ví dụ "Yoga" -> "Yoga")
      const quotedMeaningMatch = prompt.match(/["“']([^"”']+)["”']\s*(?:\(([^)]+)\)\s*)?nghĩa là/i);
      if (quotedMeaningMatch) {
        const askedTerm = normalizeOption(quotedMeaningMatch[1]);
        const parenHint = quotedMeaningMatch[2] ? normalizeOption(quotedMeaningMatch[2]) : '';
        const normAns = normalizeOption(correctOpt);
        if (askedTerm && normAns && askedTerm === normAns) {
          pushErr(QUESTION_CODES.ANSWER_LEAK, `Lộ đáp án: câu hỏi "${prompt}" có đáp án đúng trùng nguyên từ hỏi "${correctOpt}"`);
        } else if (parenHint && normAns && normAns.length >= 3 && new RegExp(`(^|[^a-zA-ZÀ-ỹ])${escapeRegex(normAns)}([^a-zA-ZÀ-ỹ]|$)`, 'i').test(parenHint)) {
          pushErr(QUESTION_CODES.ANSWER_LEAK, `Lộ đáp án trong gợi ý ngoặc đơn (${quotedMeaningMatch[2]}): đáp án đúng là "${correctOpt}"`);
        }
      } else if (
        type === 'image-pick-word' ||
        type.startsWith('listen-') ||
        type === 'meaning-pick-word'
      ) {
        // Case B: câu hình/nghe/nghĩa->từ nhưng lại ghi thẳng chữ đáp án đúng trong lời dẫn hoặc stimulus.text
        const normAns = normalizeOption(correctOpt);
        const hayText = `${prompt} ${q?.stimulus?.text || ''}`.trim();
        if (normAns.length >= 3 && !isPureMeaningPrompt(prompt)) {
          const leakRe = new RegExp(`(^|[^a-zA-ZÀ-ỹ])${escapeRegex(normAns)}([^a-zA-ZÀ-ỹ]|$)`, 'i');
          // Không báo lỗi nếu đó là listen-pick-image mà options là emoji + meaning (không phải tiếng Anh)
          if (type !== 'listen-pick-image' && leakRe.test(hayText)) {
            pushErr(QUESTION_CODES.ANSWER_LEAK, `Lộ đáp án "${correctOpt}" trong lời dẫn/stimulus "${hayText}"`);
          }
        }
      }
    }

    // 7. Q-L1-SYN (đáp án nhiễu đồng nghĩa hoặc biến thể chính tả Anh-Mỹ)
    if (!VARIANT_OR_NUANCE_PROMPT_RE.test(prompt)) {
      for (const d of distractors) {
        if (areSynonymsOrVariants(correctOpt, d)) {
          pushErr(
            QUESTION_CODES.SYNONYM_DISTRACTOR,
            `Đáp án nhiễu "${d}" đồng nghĩa / biến thể chính tả với đáp án đúng "${correctOpt}"`
          );
        }
      }
    }

    // 8. Q-L5-CAT (đáp án nhiễu khác nhóm nghĩa answerCategory)
    const explicitCat = q.answerCategory || q.promptWord?.category || null;
    if (Array.isArray(q.choiceWords) && q.choiceWords.length === options.length && explicitCat) {
      for (const cw of q.choiceWords) {
        if (cw?.category && cw.category !== explicitCat) {
          pushErr(
            QUESTION_CODES.CATEGORY_MISMATCH,
            `Lựa chọn "${cw.word}" thuộc nhóm "${cw.category}" khác answerCategory="${explicitCat}"`
          );
        }
      }
    } else if (explicitCat) {
      for (const opt of options) {
        const cat = getWordCategory(opt);
        if (cat && cat !== explicitCat) {
          pushErr(
            QUESTION_CODES.CATEGORY_MISMATCH,
            `Lựa chọn "${opt}" thuộc nhóm "${cat}" khác answerCategory="${explicitCat}"`
          );
        }
      }
    } else if (!NON_SEMANTIC_PROMPT_RE.test(prompt)) {
      // Nếu tất cả options là từ đơn tiếng Anh nằm trong từ điển nhóm nghĩa thì kiểm tra đồng nhất nhóm
      const cats = options.map((o) => getWordCategory(o));
      const correctCat = cats[correct];
      if (correctCat && cats.every((c) => Boolean(c))) {
        const mismatched = options.filter((_, idx) => cats[idx] !== correctCat);
        if (mismatched.length > 0) {
          pushErr(
            QUESTION_CODES.CATEGORY_MISMATCH,
            `Đáp án đúng "${correctOpt}" thuộc nhóm "${correctCat}" nhưng nhiễu "${mismatched.join(', ')}" khác nhóm`
          );
        }
      }
    }

    // 9. Q-L5-LANG (lẫn tiếng Anh và tiếng Việt trong cùng danh sách lựa chọn)
    const langs = options.map(classifyOptionLang);
    const hasEn = langs.includes('en');
    const hasVi = langs.includes('vi');
    if (hasEn && hasVi && !langs.includes('bilingual')) {
      // Chặn trường hợp tên riêng ngắn tiếng Anh trong câu tiếng Việt (ví dụ "Tom", "Lan")
      const enOpts = options.filter((_, i) => langs[i] === 'en');
      const allProperNames = enOpts.every((o) => /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(String(o).trim()));
      if (!allProperNames) {
        pushErr(
          QUESTION_CODES.LANG_MIX,
          `Lựa chọn lẫn tiếng Anh và tiếng Việt: [${options.join(' | ')}]`
        );
      }
    }

    // 10. Q-AMBIG-EMOJI (cảnh báo)
    if (visual.emoji && !visual.image && !visual.swatch && isAmbiguousEmoji(visual.emoji)) {
      if (!CATEGORY_LOCK_PROMPT_RE.test(prompt)) {
        pushWarn(
          QUESTION_CODES.AMBIGUOUS_EMOJI,
          `Emoji "${visual.emoji}" dễ hiểu nhầm nhưng lời dẫn "${prompt}" chưa khoá loại đáp án`
        );
      }
    }

    // 11. Q-LEN (cảnh báo: đáp án đúng dài nhất và dài hơn trung bình nhiễu > 50%, lệch ≥ 12 ký tự)
    if (distractors.length >= 2) {
      const correctLen = correctOpt.length;
      const distLens = distractors.map((d) => d.length);
      const maxDistLen = Math.max(...distLens);
      const avgDistLen = distLens.reduce((a, b) => a + b, 0) / distLens.length;
      if (correctLen > maxDistLen && avgDistLen > 0 && correctLen > avgDistLen * 1.5 && correctLen - avgDistLen >= 12) {
        pushWarn(
          QUESTION_CODES.LENGTH_BIAS,
          `Đáp án đúng dài ${correctLen} ký tự (>1.5× trung bình nhiễu ${avgDistLen.toFixed(1)} ký tự)`
        );
      }
    }

    // 12. Q-EXPL (thiếu explanation hoặc chỉ lặp đáp án)
    const expl = String(q.explanation || '').trim();
    const pushExpl = strict ? pushErr : pushWarn;
    if (!expl) {
      pushExpl(QUESTION_CODES.EXPLANATION_WEAK, 'Thiếu explanation');
    } else {
      const normExpl = normalizeOption(expl);
      const normAns = normalizeOption(correctOpt);
      const explWords = expl.split(/\s+/).filter(Boolean).length;
      if (normExpl === normAns || explWords < 3) {
        pushExpl(QUESTION_CODES.EXPLANATION_WEAK, `Explanation quá ngắn hoặc chỉ lặp đáp án ("${expl}")`);
      }
    }
  }

  return { errors, warnings };
}

/**
 * Kiểm tra toàn bộ một bộ câu hỏi (từng câu + Q-POS phân bố vị trí đáp án đúng).
 */
export function validateQuestionSet(questions = [], opts = {}) {
  const errors = [];
  const warnings = [];
  const byQuestion = [];

  for (let i = 0; i < questions.length; i++) {
    const res = validateQuestion(questions[i], opts);
    byQuestion.push(res);
    for (const e of res.errors) errors.push({ index: i, ...e });
    for (const w of res.warnings) warnings.push({ index: i, ...w });
  }

  // Q-POS: kiểm tra phân bố vị trí đáp án đúng và chuỗi ≥3 câu liên tiếp
  const validCorrects = questions
    .map((q) => q?.correct ?? (typeof q?.answer === 'number' ? q.answer : null))
    .filter((c) => Number.isInteger(c) && c >= 0);

  if (validCorrects.length >= 3) {
    // 1) Kiểm tra ≥3 câu liên tiếp cùng vị trí
    let streak = 1;
    let maxStreak = 1;
    let streakVal = validCorrects[0];
    for (let i = 1; i < validCorrects.length; i++) {
      if (validCorrects[i] === validCorrects[i - 1]) {
        streak++;
        if (streak > maxStreak) {
          maxStreak = streak;
          streakVal = validCorrects[i];
        }
      } else {
        streak = 1;
      }
    }
    if (maxStreak >= 3) {
      warnings.push({
        index: -1,
        code: QUESTION_CODES.POSITION_BIAS,
        message: `Có ${maxStreak} câu liên tiếp cùng vị trí đáp án đúng (${String.fromCharCode(65 + streakVal)})`,
      });
    }

    // 2) Kiểm tra tỷ lệ một vị trí > 35% (áp dụng với bộ ≥ 8 câu để tránh nhiễu ở bộ nhỏ 4-6 câu)
    if (validCorrects.length >= 8) {
      const counts = new Map();
      for (const c of validCorrects) counts.set(c, (counts.get(c) || 0) + 1);
      for (const [pos, cnt] of counts.entries()) {
        const pct = cnt / validCorrects.length;
        if (pct > 0.35) {
          warnings.push({
            index: -1,
            code: QUESTION_CODES.POSITION_BIAS,
            message: `Vị trí ${String.fromCharCode(65 + pos)} chiếm ${cnt}/${validCorrects.length} (${Math.round(pct * 100)}%, >35%)`,
          });
        }
      }
    }
  }

  return { errors, warnings, byQuestion };
}

/**
 * Kiểm tra danh sách words[] của bài Starter (phát hiện cặp từ đồng nghĩa như hello/hi).
 */
export function validateStarterWords(words = []) {
  const errors = [];
  const warnings = [];
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const a = words[i]?.word;
      const b = words[j]?.word;
      if (areSynonymsOrVariants(a, b)) {
        errors.push({
          code: QUESTION_CODES.SYNONYM_DISTRACTOR,
          message: `Bài Starter có cặp từ đồng nghĩa "${a}" và "${b}" trong cùng danh sách words[]`,
        });
      }
    }
  }
  return { errors, warnings };
}

/**
 * Kiểm tra cấu hình `pattern` và bộ câu `pattern-fill` được sinh ra của bài `picture` (P0.2 & D2/D3):
 * - Bài có `pattern` nhưng không đủ dữ kiện phân biệt (như s1-hello, s1-size) → WARNING `Q-PIC-PATTERN-SCENE` (không chặn build).
 * - Bài khai báo `pattern.sceneImages` nhưng thiếu ảnh hoặc câu `pattern-fill` sinh ra vi phạm L1 / cặp dễ nhầm → ERROR `Q-PIC-PATTERN-L1` (chặn build).
 */
export function validatePicturePattern(lesson, generatedQuestions = []) {
  const errors = [];
  const warnings = [];
  if (!lesson || lesson.format !== 'picture' || !lesson.pattern) {
    return { errors, warnings };
  }

  const eligible = isPatternFillLessonEligible(lesson);
  if (!eligible) {
    warnings.push({
      code: QUESTION_CODES.PIC_PATTERN_SCENE,
      message: `Bài "${lesson.id}" có pattern "${lesson.pattern.en}" nhưng chưa có tranh cảnh / dữ kiện hình phân biệt từng đáp án — bước Mẫu câu và pattern-fill đang tắt an toàn.`,
    });
  } else if (!lesson.pattern.image && !lesson.pattern.sceneImages) {
    // Thông báo nhẹ nếu đang dùng hình của từ đích thay cho tranh cảnh riêng (chỉ để theo dõi tài nguyên R2)
    // Không báo warning gây nhiễu 10 bài đã hợp lệ bằng hình của từ đích
  }

  const patternQs = (generatedQuestions || []).filter((q) => q?.kind === 'pattern-fill');
  if (!eligible && patternQs.length > 0) {
    errors.push({
      code: QUESTION_CODES.PIC_PATTERN_L1,
      message: `Bài "${lesson.id}" không đủ dữ kiện phân biệt nhưng vẫn sinh ${patternQs.length} câu pattern-fill.`,
    });
  }

  for (let i = 0; i < patternQs.length; i++) {
    const q = patternQs[i];
    const check = validateQuestion(q);
    for (const e of check.errors) {
      errors.push({ index: i, code: e.code === QUESTION_CODES.IMAGE_MISSING ? QUESTION_CODES.PIC_PATTERN_L1 : e.code, message: e.message });
    }
  }

  return { errors, warnings };
}
