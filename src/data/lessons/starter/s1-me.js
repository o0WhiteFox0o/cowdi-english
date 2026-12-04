// Track: starter — Unit S1 Xin chào · Bài 2: Em là ai (format: picture, v2)

export const S1_ME_LESSON = {
  id: 's1-me',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u1',
  category: 'person',
  title: 'Em là ai',
  description: 'Gọi tên 6 người quen xung quanh em',
  icon: '🧒',

  words: [
    { word: 'boy',    meaning: 'bé trai',   emoji: '👦', image: null, audio: null },
    { word: 'girl',   meaning: 'bé gái',    emoji: '👧', image: null, audio: null },
    { word: 'baby',   meaning: 'em bé',     emoji: '👶', image: null, audio: null },
    { word: 'man',    meaning: 'chú / ông', emoji: '👨', image: null, audio: null },
    { word: 'woman',  meaning: 'cô / bà',   emoji: '👩', image: null, audio: null },
    { word: 'friend', meaning: 'người bạn', emoji: '🤝', image: null, audio: null },
  ],

  pattern: {
    en: 'This is a ___.',
    vi: 'Đây là một ___.',
    image: null,
    sceneBrief: 'Cowdi đứng cạnh một bé trai, bé gái và em bé ở công viên sáng sủa, không có chữ.',
  },

  story: {
    intro_vi: 'Trong sân Vườn Sữa, {lan} giới thiệu bạn bè quanh mình. Bạn hãy làm quen từng người.',
    dialogue: { speaker_id: 'lan', text_en: 'Hello, I am your friend.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào hình để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng hình.',
    match:     'Bạn hãy ghép chữ vào đúng hình.',
    pattern:   'Bạn hãy chọn hình điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi nói theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Xem ảnh gia đình cùng con và chỉ vào từng người để con nói "boy", "girl", "baby" hay "friend".',
};

export default S1_ME_LESSON;
