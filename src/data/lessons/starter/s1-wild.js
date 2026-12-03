// Track: starter — Unit S3 Con vật · Bài 3: Động vật hoang dã (format: picture, v2)

export const S1_WILD_LESSON = {
  id: 's1-wild',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u3',
  category: 'animal',
  title: 'Động vật rừng xanh',
  description: 'Khám phá tên 6 con vật hoang dã thường gặp ở sở thú',
  icon: '🦁',

  words: [
    { word: 'lion',     meaning: 'con sư tử', emoji: '🦁', image: null, audio: null },
    { word: 'tiger',    meaning: 'con hổ',    emoji: '🐯', image: null, audio: null },
    { word: 'elephant', meaning: 'con voi',   emoji: '🐘', image: null, audio: null },
    { word: 'monkey',   meaning: 'con khỉ',   emoji: '🐵', image: null, audio: null },
    { word: 'bear',     meaning: 'con gấu',   emoji: '🐻', image: null, audio: null },
    { word: 'snake',    meaning: 'con rắn',   emoji: '🐍', image: null, audio: null },
  ],

  pattern: {
    en: 'Look at the ___!',
    vi: 'Nhìn ___ kìa!',
    image: null,
    sceneBrief: 'Cowdi đội mũ thám hiểm cầm ống nhòm đứng trong công viên thú dễ thương với sư tử, hổ, voi, khỉ, gấu và rắn vui vẻ, không có chữ.',
  },

  story: {
    intro_vi: 'Foxie dẫn cả nhóm xem tranh các loài thú rừng xanh. Bạn hãy học tên từng loài thú.',
    dialogue: { speaker_id: 'foxie', text_en: 'Many animals live in forests.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào hình để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng hình.',
    match:     'Bạn hãy ghép chữ vào đúng hình.',
    pattern:   'Bạn hãy chọn hình điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Khi đi thảo cầm viên hoặc xem phim hoạt hình, khuyến khích con nói "Look at the elephant!" hoặc "Look at the monkey!".',
};

export default S1_WILD_LESSON;
