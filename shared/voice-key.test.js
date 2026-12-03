import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cleanSpeechText, normalizeVoiceText, voiceText } from './voice-text.js';
import { voiceKey, voiceKeyInput, VOICE_KEY_VERSION } from './voice-key.js';

// 20 mẫu: nháy cong, khoảng trắng kép, chữ có dấu, ngoặc, gạch dưới, gạch chéo, NFD
const SAMPLES = [
  'apple',
  'Apple',
  'I’m fine, thank you.',
  '“Hello,” she said.',
  'Good   morning,\tteacher!',
  '  trailing space  ',
  'Cần Thơ is in the Mekong Delta.',
  'Cần Thơ'.normalize('NFD') + ' market',
  'thầy Sơn',
  'read (past)',
  'I ___ a student.',
  'he/she/it',
  'Mr. Son lives at 12 Main St.',
  'e.g. 3 a.m.',
  'Q&A 50% @home #1',
  'NASA',
  "Don't worry, be happy!",
  'What’s your name?',
  'a [note] cat {x}',
  'Line\nbreak sentence.',
];

test('voice-text: cleanSpeechText giữ hành vi cũ của speech.js', () => {
  assert.equal(cleanSpeechText('read (past)'), 'read');
  assert.equal(cleanSpeechText('I ___ a student.'), 'I , a student.');
  assert.equal(cleanSpeechText('he/she'), 'he, she');
  assert.equal(cleanSpeechText(null), '');
});

test('voice-text: normalizeVoiceText giữ chữ hoa & dấu câu, đổi nháy cong, NFC', () => {
  assert.equal(normalizeVoiceText('I’m  “OK”.'), 'I\'m "OK".');
  assert.equal(normalizeVoiceText('Cần'.normalize('NFD')), 'Cần'.normalize('NFC'));
  assert.notEqual(voiceText('Apple'), voiceText('apple'));
});

test('K1: khoá WebCrypto (client) = khoá node:crypto (build) cho 20 mẫu', async () => {
  assert.equal(SAMPLES.length, 20);
  for (const s of SAMPLES) {
    for (const speed of [0.6, 0.8, 0.85, 0.9, 0.95]) {
      const nodeKey = createHash('sha256').update(voiceKeyInput(s, 'af_heart', speed), 'utf8').digest('hex').slice(0, 16);
      const webKey = await voiceKey(s, 'af_heart', speed);
      assert.equal(webKey, nodeKey, `lệch khoá: ${JSON.stringify(s)} @${speed}`);
      assert.match(webKey, /^[0-9a-f]{16}$/);
    }
  }
});

test('voiceKey: cùng nội dung sau chuẩn hoá → cùng khoá; khác voice/speed → khác khoá', async () => {
  const k = (t, v = 'af_heart', sp = 0.8) => voiceKey(t, v, sp);
  assert.equal(await k('I’m fine'), await k("I'm  fine "));
  assert.equal(await k('Cần Thơ'.normalize('NFD')), await k('Cần Thơ'));
  assert.notEqual(await k('apple'), await k('apple', 'af_bella'));
  assert.notEqual(await k('apple', 'af_heart', 0.8), await k('apple', 'af_heart', 0.6));
  assert.ok(voiceKeyInput('x', 'af_heart', 0.8).startsWith(`${VOICE_KEY_VERSION}|af_heart|0.80|`));
});
