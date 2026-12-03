// Track: starter — Unit S2 Màu và hình · Bài 3: Hình khối (format: picture, v2)

export const S1_SHAPE_LESSON = {
  id: 's1-shape',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u2',
  category: 'shape',
  title: 'Hình khối',
  description: 'Gọi tên 6 hình khối cơ bản dễ nhận biết',
  icon: '🔷',

  words: [
    { word: 'circle',    meaning: 'hình tròn',     emoji: '⭕', image: null, audio: null },
    { word: 'square',    meaning: 'hình vuông',    emoji: '🔲', image: null, audio: null },
    { word: 'triangle',  meaning: 'hình tam giác', emoji: '🔺', image: null, audio: null },
    { word: 'star',      meaning: 'hình ngôi sao', emoji: '⭐', image: null, audio: null },
    { word: 'heart',     meaning: 'hình trái tim', emoji: '❤️', image: null, audio: null },
    { word: 'rectangle', meaning: 'hình chữ nhật', emoji: '▬',  image: null, audio: null },
  ],

  pattern: {
    en: 'This is a ___.',
    vi: 'Đây là ___.',
    image: null,
    sceneBrief: 'Cowdi chơi xếp khối gỗ gồm hình tròn, vuông, tam giác, ngôi sao, trái tim và chữ nhật trên thảm sáng, không có chữ.',
  },

  story: {
    intro_vi: 'Trên bàn học ở chòi rẫy có các khối gỗ nhỏ. Bạn hãy nhận biết từng hình khối.',
    dialogue: { speaker_id: 'minh', text_en: 'This is a round circle.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào hình để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng hình.',
    match:     'Bạn hãy ghép chữ vào đúng hình.',
    pattern:   'Bạn hãy chọn hình điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Cùng con vẽ hình lên giấy và đoán nhanh: "Is it a circle or a star?" để con nhớ hình thật tự nhiên.',
};

export default S1_SHAPE_LESSON;
