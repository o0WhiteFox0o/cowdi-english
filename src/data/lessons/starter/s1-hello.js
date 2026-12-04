// Track: starter — Unit S1 Xin chào · Bài 1: Chào hỏi (format: picture, v2)

export const S1_HELLO_LESSON = {
  id: 's1-hello',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u1',
  category: 'greeting',
  title: 'Xin chào',
  description: 'Chào hỏi và nói cảm ơn bằng 6 từ đơn giản',
  icon: '👋',

  words: [
    { word: 'hello',     meaning: 'xin chào',   emoji: '👋', image: null, audio: null },
    { word: 'please',    meaning: 'làm ơn',     emoji: '🥺', image: null, audio: null },
    { word: 'bye',       meaning: 'tạm biệt',   emoji: '🖐️', image: null, audio: null },
    { word: 'yes',       meaning: 'có / vâng',  emoji: '✅', image: null, audio: null },
    { word: 'no',        meaning: 'không',      emoji: '❌', image: null, audio: null },
    { word: 'thank you', meaning: 'cảm ơn',     emoji: '🙏', image: null, audio: null },
  ],

  pattern: {
    en: 'Say ___!',
    vi: 'Nói ___ nào!',
    image: null,
    sceneBrief: 'Cowdi vẫy tay chào bạn nhỏ trước cổng nhà nắng đẹp, nền sáng, không có chữ.',
  },

  story: {
    intro_vi: 'Sáng sớm ở Vườn Sữa, bé {mai} gặp Bamboo đầu ngõ. Bạn hãy học lời chào hỏi lễ phép.',
    dialogue: { speaker_id: 'bamboo', text_en: 'Hello! Nice to meet you.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào hình để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng hình.',
    match:     'Bạn hãy ghép chữ vào đúng hình.',
    pattern:   'Bạn hãy chọn hình điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Mỗi sáng thức dậy và trước khi đi học, vẫy tay nói "Hello!" và "Bye!" cùng con để tạo thói quen.',
};

export default S1_HELLO_LESSON;
