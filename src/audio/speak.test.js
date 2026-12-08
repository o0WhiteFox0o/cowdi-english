// Test src/audio/speak.js với speechSynthesis giả (Node không có Web Speech API).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

/* ── speechSynthesis giả ─────────────────────────────────────────── */
class FakeUtterance {
  constructor(text) { this.text = text; this.lang = ''; this.rate = 1; }
}
const fake = {
  spoken: [], cancels: 0, voices: [], speaking: false, pending: false, listeners: new Set(),
  current: null,
  speak(u) { this.spoken.push(u); this.current = u; },
  cancel() {
    this.cancels += 1;
    const u = this.current;
    this.current = null;
    if (u?.onerror) u.onerror({ error: 'interrupted' });
  },
  getVoices() { return this.voices; },
  addEventListener(_t, cb) { this.listeners.add(cb); },
  removeEventListener(_t, cb) { this.listeners.delete(cb); },
  // tiện cho test
  end() { const u = this.current; this.current = null; u?.onstart?.(); u?.onend?.(); },
  fail(code) { const u = this.current; this.current = null; u?.onerror?.({ error: code }); },
};
globalThis.window = { speechSynthesis: fake };
globalThis.SpeechSynthesisUtterance = FakeUtterance;

const { speak, speakQuiet, stopSpeaking, canSpeak, hasVoice, onVoicesChanged, splitByLanguage } =
  await import('./speak.js');

beforeEach(() => {
  fake.spoken = []; fake.cancels = 0; fake.voices = []; fake.current = null; fake.listeners.clear();
});

test('speak: làm sạch qua shared/voice-text, đặt lang/rate, resolve "tts", onEnd 1 lần', async () => {
  let ends = 0; let starts = 0;
  const p = speak('I’m  fine (formal)', { rate: 0.8, onStart: () => starts++, onEnd: () => ends++ });
  assert.equal(fake.spoken.length, 1);
  assert.equal(fake.spoken[0].text, "I'm fine");
  assert.equal(fake.spoken[0].lang, 'en-US');
  assert.equal(fake.spoken[0].rate, 0.8);
  fake.end();
  assert.equal(await p, 'tts');
  assert.equal(starts, 1);
  assert.equal(ends, 1);
});

test('speak: lang "vi" → vi-VN; văn bản rỗng sau làm sạch → "none" + onEnd, không phát', async () => {
  speak('xin chào', { lang: 'vi' });
  assert.equal(fake.spoken[0].lang, 'vi-VN');
  let ends = 0;
  assert.equal(await speak('(chú thích)', { onEnd: () => ends++ }), 'none');
  assert.equal(ends, 1);
  assert.equal(fake.spoken.length, 1);
});

test('speak: giữ hợp đồng lỗi — reject khi bị chặn, resolve khi interrupted/canceled', async () => {
  const blocked = speak('hello');
  fake.fail('not-allowed');
  await assert.rejects(blocked, /not-allowed/);

  const interrupted = speak('one');
  speak('two'); // gọi mới → huỷ bản cũ
  assert.equal(await interrupted, 'tts');
  assert.equal(fake.spoken.at(-1).text, 'two');

  const quiet = speakQuiet('x');
  fake.fail('synthesis-failed');
  assert.equal(await quiet, 'none');
});

test('speak: eagerStart gọi onStart trước khi phát (hành vi speakWord cũ)', () => {
  let starts = 0;
  speak('hi', { eagerStart: true, onStart: () => starts++ });
  assert.equal(starts, 1);
});

test('speak lang "auto": tách đoạn Anh/Việt, đọc lần lượt; stopSpeaking dừng hàng đợi', async () => {
  let ends = 0;
  const p = speak('Apple nghĩa là quả táo.', { lang: 'auto', onEnd: () => ends++ });
  assert.equal(fake.spoken.length, 1);
  stopSpeaking(); // cancel → onerror(interrupted) → hàng đợi phải dừng, không đọc đoạn sau
  assert.equal(await p, 'tts');
  assert.equal(ends, 1);
  assert.equal(fake.spoken.length, 1);
});

test('splitByLanguage: gom đoạn cùng ngôn ngữ, bỏ đoạn chỉ có dấu câu', () => {
  const segs = splitByLanguage('Hello. Xin chào bạn! How are you?');
  assert.deepEqual(segs.map((s) => s.lang), ['en-US', 'vi-VN', 'en-US']);
  // Dấu câu đứng riêng không có chữ Việt → gom vào đoạn tiếng Anh kế tiếp (giữ nguyên hành vi cũ)
  assert.equal(segs[1].text, 'Xin chào bạn');
  assert.equal(segs[2].text, '! How are you?');
  assert.deepEqual(splitByLanguage('...'), []);
});

test('tiếng Việt: chọn giọng vi; máy có giọng nhưng không có vi → không đọc ("none")', async () => {
  // Chưa nạp danh sách giọng → vẫn đọc, để trình duyệt tự chọn theo lang
  speak('Xin chào', { lang: 'vi-VN' });
  assert.equal(fake.spoken.length, 1);
  assert.equal(fake.spoken[0].voice, undefined);

  // Có giọng vi (kể cả dạng Android 'vi_VN') → gán đúng giọng
  const viVoice = { lang: 'vi_VN', name: 'Vietnamese' };
  fake.voices = [{ lang: 'en-US', name: 'English' }, viVoice];
  speak('Xin chào', { lang: 'vi-VN' });
  assert.equal(fake.spoken.at(-1).voice, viVoice);

  // Chỉ có giọng Anh → không đọc tiếng Việt bằng giọng Tây
  fake.voices = [{ lang: 'en-US', name: 'English' }];
  const before = fake.spoken.length;
  let ends = 0;
  assert.equal(await speak('Sáng sớm ở Vườn Sữa.', { lang: 'vi-VN', onEnd: () => ends++ }), 'none');
  assert.equal(fake.spoken.length, before);
  assert.equal(ends, 1);

  // Tiếng Anh (VOICE-IPHONE-FIX): luôn đặt giọng cụ thể, không để Safari tự chọn
  speak('Hello', { lang: 'en-US' });
  assert.equal(fake.spoken.at(-1).voice?.name, 'English');
});

test('lang "auto": máy không có giọng vi → bỏ đoạn tiếng Việt, vẫn đọc đoạn tiếng Anh', () => {
  fake.voices = [{ lang: 'en-US' }];
  speak('Xin chào bạn. Hello friend.', { lang: 'auto' });
  assert.equal(fake.spoken.length, 1);
  assert.equal(fake.spoken[0].lang, 'en-US');
  assert.match(fake.spoken[0].text, /Hello friend/);
});

test('canSpeak / hasVoice / onVoicesChanged', () => {
  assert.equal(canSpeak('en'), true); // giữ kiểm tra cũ: có speechSynthesis là đủ
  assert.equal(canSpeak('vi'), false);
  fake.voices = [{ lang: 'vi-VN' }, { lang: 'en-US' }];
  assert.equal(hasVoice('vi'), true);
  assert.equal(canSpeak('vi'), true);
  const off = onVoicesChanged(() => {});
  assert.equal(fake.listeners.size, 1);
  off();
  assert.equal(fake.listeners.size, 0);
});

/* ── GEMINI-VOICE-IPHONE-FIX v1.0: chọn giọng tiếng Anh ─────────────── */
const { pickEnglishVoice, scoreEnglishVoice } = await import('./speak.js');
const V = (name, lang, extra = {}) => ({ name, lang, localService: true, ...extra });
const IPHONE_VI = [
  V('Linh', 'vi-VN'), V('Albert', 'en-US'), V('Bubbles', 'en-US'), V('Eddy (English (US))', 'en-US'),
  V('Flo (English (US))', 'en-US'), V('Grandma (English (US))', 'en-US'), V('Zarvox', 'en-US'),
  V('Daniel', 'en-GB'), V('Samantha', 'en-US'), V('Karen', 'en-AU'),
];

test('iPhone: chọn Samantha, không chọn giọng vui/Eloquence/giọng Việt', async () => {
  fake.voices = IPHONE_VI;
  const p = speak('mango');
  assert.equal(fake.spoken[0].voice.name, 'Samantha');
  assert.equal(fake.spoken[0].lang, 'en-US');
  fake.end(); await p;
});

test('Ưu tiên bản Enhanced/Premium', () => {
  fake.voices = [V('Samantha', 'en-US'), V('Ava (Premium)', 'en-US')];
  assert.equal(pickEnglishVoice().name, 'Ava (Premium)');
});

test('Chỉ có giọng xấu + giọng Việt → không đọc tiếng Anh (null), canSpeak en = false', async () => {
  fake.voices = [V('Linh', 'vi-VN'), V('Albert', 'en-US'), V('Zarvox', 'en-US')];
  assert.equal(pickEnglishVoice(), null);
  assert.equal(canSpeak('en'), false);
  assert.equal(await speak('mango'), 'none');
  assert.equal(fake.spoken.length, 0);
});

test('Danh sách chưa nạp → vẫn đọc theo lang như cũ', async () => {
  fake.voices = [];
  const p = speak('cat');
  assert.equal(fake.spoken[0].voice, undefined);
  assert.equal(fake.spoken[0].lang, 'en-US');
  fake.end(); await p;
});

test('Android Chrome: chọn Google US English', () => {
  fake.voices = [V('Tiếng Việt Việt Nam', 'vi-VN'), V('English United Kingdom', 'en-GB'), V('Google US English', 'en-US', { localService: false })];
  assert.equal(pickEnglishVoice().name, 'Google US English');
  assert.equal(scoreEnglishVoice(V('Grandpa (English (UK))', 'en-GB')), -1);
});
