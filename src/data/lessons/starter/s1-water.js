// Track: starter — Unit S3 Con vật · Bài 4: Sinh vật dưới nước (format: picture, v2)

export const S1_WATER_LESSON = {
  id: 's1-water',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u3',
  category: 'animal',
  title: 'Sinh vật dưới nước',
  description: 'Gọi tên 6 con vật sống ở ao hồ và biển cả',
  icon: '🐢',

  words: [
    { word: 'frog',   meaning: 'con ếch',      emoji: '🐸', image: null, audio: null },
    { word: 'turtle', meaning: 'con rùa',      emoji: '🐢', image: null, audio: null },
    { word: 'crab',   meaning: 'con cua',      emoji: '🦀', image: null, audio: null },
    { word: 'shrimp', meaning: 'con tôm',      emoji: '🦐', image: null, audio: null },
    { word: 'shark',  meaning: 'con cá mập',   emoji: '🦈', image: null, audio: null },
    { word: 'whale',  meaning: 'con cá voi',   emoji: '🐋', image: null, audio: null },
  ],

  pattern: {
    en: 'The ___ can swim.',
    vi: '___ biết bơi.',
    image: null,
    sceneBrief: 'Cowdi đeo kính lặn vui vẻ bên bờ biển trong xanh có ếch, rùa, cua, tôm, cá mập thân thiện và cá voi phun nước, không có chữ.',
  },

  story: {
    intro_vi: 'Mặt nước trong xanh dưới tán tràm có nhiều loài bơi lội. Bạn hãy gọi tên các con vật.',
    dialogue: { speaker_id: 'lan', text_en: 'Fish swim in clear water.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào hình để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng hình.',
    match:     'Bạn hãy ghép chữ vào đúng hình.',
    pattern:   'Bạn hãy chọn hình điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Hỏi con "Can a turtle swim?" hoặc "Can a frog swim?" để con luyện trả lời "Yes!" cùng tiếng Anh.',
};

export default S1_WATER_LESSON;
