// Helper đọc tiếng Anh ngắn (TTS) cho nút Nghe trong <PetSpeech>, đồng bộ nhép miệng PetRig.
// PR-A2a: đọc qua src/audio/speak.js (không đổi hành vi: trả boolean, onEnd luôn được gọi).
import { canSpeak, speakQuiet } from '../audio/speak';
import { voiceText } from '../../shared/voice-text';

export function speakEnglishText(text, { rate = 0.85, onStart, onEnd } = {}) {
  if (!text || !canSpeak('en') || !voiceText(text)) {
    onEnd?.();
    return false;
  }
  speakQuiet(text, { lang: 'en', rate, onStart, onEnd, eagerStart: true, scope: 'shared-pet' });
  return true;
}
