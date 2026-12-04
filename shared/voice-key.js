// shared/voice-key.js — Khoá file giọng đọc dựng sẵn (Kokoro), dùng chung client + script build.
// GEMINI-VOICE-HOWLER-KOKORO v1.0 §6.1 (luật V5) + Addendum v1.1 §3.2.
// KHÔNG viết lại logic băm ở chỗ khác.

import { voiceText } from './voice-text.js';

export const VOICE_KEY_VERSION = 1;

/** Chuỗi đầu vào của hàm băm. `raw` = nguyên giá trị trường dữ liệu (word, example, audioText…). */
export function voiceKeyInput(raw, voice, speed) {
  return `${VOICE_KEY_VERSION}|${voice}|${Number(speed).toFixed(2)}|${voiceText(raw)}`;
}

async function sha256Hex(input) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('webcrypto-unavailable');
  const buf = await subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Khoá 16 ký tự hex. Trình duyệt và Node ≥ 19 đều có crypto.subtle. */
export async function voiceKey(raw, voice, speed) {
  return (await sha256Hex(voiceKeyInput(raw, voice, speed))).slice(0, 16);
}
