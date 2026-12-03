// Track: starter — Unit S1 Xin chào · Bài 3: Số 1 đến 5 (format: picture, v2)

export const S1_NUM_1_LESSON = {
  id: 's1-num-1',
  contentVersion: 2,
  track: 'starter',
  format: 'picture',
  level: 'starter',
  cefrLevel: 'A1',
  unit: 's1-u1',
  category: 'number',
  title: 'Số 1 đến 5',
  description: 'Đếm từ 1 đến 5 bằng tiếng Anh',
  icon: '1️⃣',

  words: [
    { word: 'one',   meaning: 'số một', emoji: '1️⃣', image: null, audio: null },
    { word: 'two',   meaning: 'số hai', emoji: '2️⃣', image: null, audio: null },
    { word: 'three', meaning: 'số ba',  emoji: '3️⃣', image: null, audio: null },
    { word: 'four',  meaning: 'số bốn', emoji: '4️⃣', image: null, audio: null },
    { word: 'five',  meaning: 'số năm', emoji: '5️⃣', image: null, audio: null },
  ],

  pattern: {
    en: 'I see ___.',
    vi: 'Em thấy ___.',
    image: null,
    sceneBrief: 'Cowdi giơ năm ngón tay đếm năm quả táo đầy màu sắc trên nền sáng, không có chữ.',
  },

  story: {
    intro_vi: 'Trên bàn gỗ có một rổ táo chín đỏ. Bạn hãy cùng bé {mai} đếm từ một đến năm.',
    dialogue: { speaker_id: 'mai', text_en: 'One, two, three, four, five.' },
  },

  instructionsVi: {
    look:      'Bạn hãy chạm vào số để nghe.',
    listen:    'Bạn hãy nghe và chọn đúng số.',
    match:     'Bạn hãy ghép chữ vào đúng số.',
    pattern:   'Bạn hãy chọn số điền vào câu.',
    repeat:    'Bạn hãy nghe mẫu rồi đếm theo.',
    challenge: 'Bạn hãy trả lời đúng bốn câu.',
  },

  parentTip: 'Giơ 1 đến 5 ngón tay bất kỳ và để con đếm nhanh "one, two, three, four, five".',
};

export default S1_NUM_1_LESSON;
