// shared/voice-text.js — Làm sạch văn bản trước khi đọc (client + script build giọng).
// GEMINI-VOICE-HOWLER-KOKORO v1.0 §6.1 + Addendum v1.1 §3.2.
// MỌI biến đổi văn bản trước khi đọc phải nằm ở đây. Nơi gọi speak() truyền nguyên giá trị trường dữ liệu.

/**
 * Bỏ phần trong ngoặc, đổi "_" và "/" thành dấu phẩy, gộp khoảng trắng.
 * Chuyển nguyên văn từ src/utils/speech.js (SDD-FLASHCARD-AUDIO-UX v1.4) — không đổi hành vi.
 */
export function cleanSpeechText(text) {
  return String(text || '')
    .replace(/\s*[\(\[\{][^()\[\]{}]*[\)\]\}]/g, '')
    .replace(/_+/g, ', ')
    .replace(/\//g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Chuẩn hoá để tính khoá: NFC, nháy cong → thẳng, gộp khoảng trắng. GIỮ chữ hoa và dấu câu (ảnh hưởng ngữ điệu). */
export function normalizeVoiceText(s) {
  return String(s || '')
    .normalize('NFC')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Đường duy nhất từ giá trị trường dữ liệu gốc → văn bản đưa vào TTS / dùng tính khoá. */
export function voiceText(raw) {
  return normalizeVoiceText(cleanSpeechText(raw));
}
