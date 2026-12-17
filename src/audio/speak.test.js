import test from 'node:test';
import assert from 'node:assert/strict';

function setupMockSpeech(initialVoices = []) {
  let voices = [...initialVoices];
  const listeners = [];
  const spoken = [];

  class MockUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  }

  const synth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => {
      spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.name || null });
      u.onstart?.();
      u.onend?.();
    },
    addEventListener: (ev, cb) => { if (ev === 'voiceschanged') listeners.push(cb); },
    removeEventListener: (ev, cb) => {
      const i = listeners.indexOf(cb);
      if (i >= 0) listeners.splice(i, 1);
    },
  };

  globalThis.window = { speechSynthesis: synth, localStorage: { getItem: () => '' } };
  globalThis.SpeechSynthesisUtterance = MockUtterance;

  return {
    spoken,
    setVoices: (next) => {
      voices = [...next];
      listeners.forEach((cb) => cb());
    },
  };
}

test('speak.js P0: tắt tiếng Việt, lọc auto chỉ đọc tiếng Anh, chờ giọng trên iOS', async () => {
  const mock = setupMockSpeech([{ name: 'Samantha', lang: 'en-US', localService: true }]);
  const { speak, canSpeak, VI_TTS_ENABLED } = await import('./speak.js');

  assert.equal(VI_TTS_ENABLED, false);
  assert.equal(canSpeak('vi'), false);

  // 1. lang: 'vi' -> 'none', không gọi speechSynthesis
  const rVi = await speak('Xin chào các bạn', { lang: 'vi' });
  assert.equal(rVi, 'none');
  assert.equal(mock.spoken.length, 0);

  // 2. lang: 'auto' với "Con mèo là cat" -> chỉ đọc 'cat'
  const rAuto = await speak('Con mèo là "cat"', { lang: 'auto' });
  assert.equal(rAuto, 'tts');
  assert.equal(mock.spoken.length, 1);
  assert.ok(mock.spoken[0].text.includes('cat'));
  assert.ok(!mock.spoken[0].text.includes('mèo'));
  assert.equal(mock.spoken[0].voice, 'Samantha');

  // 3. Danh sách giọng rỗng rồi có Samantha sau 100ms -> chờ và đọc bằng Samantha
  mock.spoken.length = 0;
  mock.setVoices([]);
  setTimeout(() => {
    mock.setVoices([{ name: 'Samantha', lang: 'en-US', localService: true }]);
  }, 100);
  const rWait = await speak('apple', { lang: 'en' });
  assert.equal(rWait, 'tts');
  assert.equal(mock.spoken.length, 1);
  assert.equal(mock.spoken[0].voice, 'Samantha');

  // 4. Danh sách giọng rỗng quá timeout -> trả 'none', không đọc bằng giọng mặc định iOS
  mock.spoken.length = 0;
  mock.setVoices([]);
  const rEmpty = await speak('banana', { lang: 'en' });
  assert.equal(rEmpty, 'none');
  assert.equal(mock.spoken.length, 0);
});
