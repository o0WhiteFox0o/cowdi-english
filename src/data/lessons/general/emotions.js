// Track: general — Unit int-u3 · Cảm xúc (contentVersion 2)
// Chuẩn: docs/05-implementation/content/STD-LESSON-CONTENT-v1.0.md mục 4

const v = (word, phonetic, pos, meaning, example, exampleVi, illustration) =>
  ({ word, phonetic, pos, meaning, example, exampleVi, illustration });

export const EMOTIONS_LESSON = {
  id: 'emotions',
  contentVersion: 2,
  track: 'general',
  level: 'intermediate',
  cefrLevel: 'A2',
  unit: 'int-u3',
  title: 'Cảm xúc',
  description: 'Diễn tả cảm xúc đa dạng, phân biệt tính từ -ed/-ing và giới từ đi kèm',
  icon: '😊',
  objectives: [
    'Diễn tả đúng 20 trạng thái cảm xúc tích cực và tiêu cực trong giao tiếp hằng ngày',
    'Phân biệt rõ tính từ đuôi -ed (cảm xúc của người) và -ing (tính chất của sự vật)',
    'Dùng đúng giới từ đi kèm tính từ cảm xúc (proud of, excited about, grateful for, scared of)',
  ],
  // Kịch bản dẫn nhập: shared/story-season2.js (nguồn duy nhất cho bài Mùa 2).

  vocabulary: [
    v('Happy', '/ˈhæpi/', 'adjective', 'Vui vẻ', 'I feel happy when I see my friends.', 'Mình thấy vui khi gặp bạn bè.', '😊'),
    v('Sad', '/sæd/', 'adjective', 'Buồn', 'She looks sad after saying goodbye.', 'Bạn ấy trông buồn sau khi chia tay.', '😢'),
    v('Angry', '/ˈæŋɡri/', 'adjective', 'Tức giận', 'Try not to get angry too fast.', 'Hãy cố gắng đừng nổi giận quá nhanh.', '😠'),
    v('Scared', '/skerd/', 'adjective', 'Sợ hãi', 'Mai is scared of dark rooms.', 'Mai sợ những căn phòng tối.', '😨'),
    v('Tired', '/ˈtaɪərd/', 'adjective', 'Mệt mỏi', 'I feel tired after a long day.', 'Mình thấy mệt sau một ngày dài.', '😴'),
    v('Excited', '/ɪkˈsaɪtɪd/', 'adjective', 'Hào hứng', 'We are excited about the school trip.', 'Chúng mình rất hào hứng về chuyến đi của trường.', '🤩'),
    v('Bored', '/bɔːrd/', 'adjective', 'Chán nản', 'Minh felt bored on the rainy Sunday.', 'Minh thấy chán vào ngày Chủ Nhật mưa.', '😒'),
    v('Surprised', '/sərˈpraɪzd/', 'adjective', 'Ngạc nhiên', 'Lan was surprised by the birthday card.', 'Lan ngạc nhiên trước tấm thiệp sinh nhật.', '😲'),
    v('Nervous', '/ˈnɜːrvəs/', 'adjective', 'Hồi hộp, lo lắng', 'I am nervous before speaking in class.', 'Mình hơi hồi hộp trước khi phát biểu trên lớp.', '😰'),
    v('Proud', '/praʊd/', 'adjective', 'Tự hào', 'My parents are proud of my progress.', 'Bố mẹ rất tự hào về sự tiến bộ của mình.', '🥹'),
    v('Anxious', '/ˈæŋkʃəs/', 'adjective', 'Lo âu', 'He felt anxious before the final test.', 'Bạn ấy thấy lo âu trước kỳ thi cuối kỳ.', '😟'),
    v('Grateful', '/ˈɡreɪtfəl/', 'adjective', 'Biết ơn', 'I am grateful for your kind support.', 'Mình biết ơn sự hỗ trợ tận tình của bạn.', '🙏'),
    v('Jealous', '/ˈdʒeləs/', 'adjective', 'Ghen tị', 'Do not feel jealous of others.', 'Đừng cảm thấy ghen tị với người khác.', '😒'),
    v('Lonely', '/ˈloʊnli/', 'adjective', 'Cô đơn', 'New students sometimes feel lonely.', 'Học sinh mới đôi khi cảm thấy cô đơn.', '😔'),
    v('Confident', '/ˈkɑːnfɪdənt/', 'adjective', 'Tự tin', 'Practice helps you feel more confident.', 'Luyện tập giúp bạn cảm thấy tự tin hơn.', '😎'),
    v('Frustrated', '/ˈfrʌstreɪtɪd/', 'adjective', 'Bực bội, nản lòng', 'He felt frustrated with the hard puzzle.', 'Bạn ấy bực bội vì câu đố quá khó.', '😤'),
    v('Calm', '/kɑːm/', 'adjective', 'Bình tĩnh', 'Stay calm and breathe slowly.', 'Hãy giữ bình tĩnh và hít thở chậm.', '😌'),
    v('Curious', '/ˈkjʊriəs/', 'adjective', 'Tò mò', 'Mai is curious about how planes fly.', 'Mai tò mò về cách máy bay bay lên.', '🤔'),
    v('Embarrassed', '/ɪmˈberəst/', 'adjective', 'Ngượng ngùng, xấu hổ', 'I felt embarrassed after forgetting a line.', 'Mình thấy ngượng khi quên mất một câu thoại.', '😳'),
    v('Hopeful', '/ˈhoʊpfəl/', 'adjective', 'Đầy hy vọng', 'We are hopeful about the team result.', 'Chúng mình đầy hy vọng về kết quả của đội.', '🤞'),
  ],

  grammar: [
    {
      title: 'Phân biệt tính từ cảm xúc đuôi -ed và -ing',
      explanation: 'Tính từ đuôi "-ed" mô tả cảm xúc bên trong của con người (bored, excited, tired, surprised). Tính từ đuôi "-ing" mô tả tính chất của sự vật/sự việc gây ra cảm xúc đó (boring, exciting, tiring, surprising).',
      examples: [
        { en: 'I am bored because the movie is boring.', vi: 'Mình thấy chán vì bộ phim này chán.' },
        { en: 'Lan is excited about the exciting game.', vi: 'Lan hào hứng với trò chơi đầy thú vị.' },
        { en: 'The long walk was tiring, so we are tired.', vi: 'Chặng đi bộ dài thật mệt, nên chúng mình thấy mệt.' },
        { en: 'Minh was surprised by the surprising news.', vi: 'Minh ngạc nhiên trước tin tức đầy bất ngờ.' },
      ],
      mistakes: [
        { wrong: 'I am boring today.', right: 'I am bored today.', note: '"I am boring" nghĩa là "tôi là người nhàm chán"; nói "tôi thấy chán" phải dùng "I am bored".' },
        { wrong: 'This story is very excited.', right: 'This story is very exciting.', note: '"This story" là sự vật gây hào hứng nên dùng đuôi "-ing": "exciting".' },
      ],
    },
    {
      title: 'Giới từ thường đi kèm tính từ cảm xúc',
      explanation: 'Nhiều tính từ cảm xúc đi với giới từ cố định: proud of (tự hào về), scared of (sợ), jealous of (ghen tị với), excited/nervous/hopeful about (về), grateful for (biết ơn vì), frustrated with (bực bội với).',
      examples: [
        { en: 'Ms. Hoa is proud of our class.', vi: 'Cô Hoa rất tự hào về lớp chúng mình.' },
        { en: 'Minh is excited about the science fair.', vi: 'Minh hào hứng về hội chợ khoa học.' },
        { en: 'I am grateful for your help today.', vi: 'Mình biết ơn sự giúp đỡ của bạn hôm nay.' },
        { en: 'Don\'t be scared of making small mistakes.', vi: 'Đừng sợ mắc những lỗi nhỏ.' },
      ],
      mistakes: [
        { wrong: 'My mom is proud with me.', right: 'My mom is proud of me.', note: '"Proud" luôn đi với giới từ "of", không dùng "with".' },
        { wrong: 'I am grateful about your gift.', right: 'I am grateful for your gift.', note: 'Biết ơn điều gì dùng "grateful for", không dùng "about".' },
      ],
    },
  ],

  reading: {
    title: 'Buổi thuyết trình đầu tiên của Lan',
    passage: [
      'Minh: How do you feel before our talk, Lan? You look a little nervous.',
      'Lan: Honestly, I feel anxious and scared of forgetting my words. I do not want to feel embarrassed.',
      'Minh: Stay calm! You practiced hard, so be confident. Everyone here is curious about our topic.',
      'Lan: Thank you, Minh. I am really grateful for your support. Yesterday I felt tired and frustrated, but today I am hopeful.',
      'Minh: After we finish, Ms. Hoa will be proud of us, and we will feel happy and excited!',
      'Lan: You are right. I am even surprised at how much better I feel already.',
    ].join('\n'),
    translation: [
      'Minh: Bạn thấy thế nào trước bài nói của tụi mình, Lan? Trông bạn hơi hồi hộp.',
      'Lan: Thật lòng thì mình thấy lo âu và sợ quên lời. Mình không muốn bị ngượng đâu.',
      'Minh: Bình tĩnh nào! Bạn đã luyện tập rất chăm rồi, cứ tự tin lên. Mọi người ở đây đều tò mò về chủ đề của mình.',
      'Lan: Cảm ơn Minh. Mình rất biết ơn sự ủng hộ của bạn. Hôm qua mình thấy mệt và nản, nhưng hôm nay mình tràn đầy hy vọng.',
      'Minh: Khi tụi mình nói xong, cô Hoa sẽ tự hào về mình, và tụi mình sẽ thấy vui và hào hứng lắm!',
      'Lan: Bạn nói đúng. Mình còn ngạc nhiên vì thấy nhẹ nhõm hơn hẳn rồi.',
    ].join('\n'),
    highlights: ['Nervous', 'Anxious', 'Scared', 'Embarrassed', 'Calm', 'Confident', 'Curious', 'Grateful', 'Tired', 'Frustrated', 'Hopeful', 'Proud', 'Happy', 'Excited', 'Surprised'],
    questions: [
      {
        question: 'Trước buổi thuyết trình, Lan sợ điều gì nhất?',
        options: ['Sợ trời mưa to', 'Sợ quên lời và bị ngượng', 'Sợ bị cô giáo mắng vì đi trễ', 'Sợ bạn bè bỏ về'],
        correct: 1,
        explanation: 'Lan nói: "I feel anxious and scared of forgetting my words. I do not want to feel embarrassed."',
      },
      {
        question: 'Minh động viên Lan thế nào?',
        options: [
          'Khuyên Lan bỏ buổi thuyết trình hôm nay',
          'Bảo Lan đọc thật nhanh bài nói cho xong',
          'Khuyên Lan bình tĩnh vì mọi người đều quan tâm',
          'Nhờ cô Hoa chuyển lịch sang tuần sau',
        ],
        correct: 2,
        explanation: 'Minh nói: "Stay calm! You practiced hard, so be confident. Everyone here is curious about our topic."',
      },
      {
        question: 'Hôm qua Lan đã cảm thấy thế nào?',
        options: ['Cô đơn và buồn bã', 'Buồn ngủ và chán nản', 'Tức giận và ghen tị', 'Mệt mỏi và nản lòng'],
        correct: 3,
        explanation: 'Lan chia sẻ: "Yesterday I felt tired and frustrated".',
      },
      {
        question: 'Sau khi nghe Minh động viên, tâm trạng của Lan thay đổi ra sao?',
        options: ['Ngạc nhiên vì thấy tốt hơn', 'Cảm thấy lo lắng hơn nhiều', 'Cảm thấy rất tức giận', 'Chỉ muốn đi về nhà ngay'],
        correct: 0,
        explanation: 'Lan nói ở câu cuối: "I am even surprised at how much better I feel already."',
      },
    ],
  },

  quiz: [
    {
      skill: 'vocab',
      question: 'Từ nào diễn tả cảm giác biết ơn ai đó đã giúp mình?',
      options: ['Jealous', 'Grateful', 'Lonely', 'Frustrated'],
      correct: 1,
      explanation: '"Grateful" nghĩa là biết ơn (grateful for…).',
    },
    {
      skill: 'vocab',
      question: '"Curious" mô tả người có thái độ như thế nào?',
      options: ['Rất tức giận', 'Mệt mỏi muốn ngủ', 'Tò mò, muốn tìm hiểu', 'Ngượng ngùng xấu hổ'],
      correct: 2,
      explanation: '"Curious" = tò mò, ham tìm hiểu.',
    },
    {
      skill: 'grammar',
      question: 'Chọn câu đúng khi bạn thấy bộ phim không hay và cảm thấy chán:',
      options: [
        'I am boring because the movie is bored.',
        'I am bored because the movie is bored.',
        'I am bore because the movie is boring.',
        'I am bored because the movie is boring.',
      ],
      correct: 3,
      explanation: 'Cảm xúc của người dùng "-ed" (bored), tính chất bộ phim dùng "-ing" (boring).',
    },
    {
      skill: 'grammar',
      question: 'Điền tính từ đúng: "The long walk was very ___."',
      options: ['tiring', 'tired', 'tire', 'tires'],
      correct: 0,
      explanation: '"The long walk" là sự việc gây ra cảm giác mệt nên dùng đuôi "-ing": "tiring".',
    },
    {
      skill: 'grammar',
      question: 'Điền giới từ đúng: "My parents are proud ___ my progress."',
      options: ['with', 'of', 'for', 'at'],
      correct: 1,
      explanation: 'Cấu trúc chuẩn là "be proud of + danh từ / V-ing".',
    },
    {
      skill: 'grammar',
      question: 'Điền giới từ đúng: "We are excited ___ the weekend trip."',
      options: ['with', 'of', 'about', 'on'],
      correct: 2,
      explanation: '"Excited" đi với giới từ "about" (hào hứng về điều gì).',
    },
    {
      skill: 'usage',
      question: 'Bạn cùng lớp đang rất hồi hộp trước khi lên sân khấu. Câu động viên tự nhiên nhất là:',
      options: [
        'Be scared of your friends.',
        'You are very jealous today.',
        'I am boring with this.',
        'Stay calm! You can do it.',
      ],
      correct: 3,
      explanation: '"Stay calm! You can do it." = Bình tĩnh nào! Bạn làm được mà.',
    },
    {
      skill: 'listening',
      audioText: 'I am grateful for your help today.',
      question: 'Nghe và chọn cảm xúc người nói đang bày tỏ:',
      options: ['Lòng biết ơn', 'Sự tức giận', 'Nỗi cô đơn', 'Sự ghen tị'],
      correct: 0,
      explanation: '"grateful for your help" = biết ơn sự giúp đỡ của bạn.',
    },
    {
      skill: 'listening',
      audioText: 'Lan felt confident after practicing her talk.',
      question: 'Nghe và chọn cảm giác của Lan sau khi luyện tập:',
      options: ['Xấu hổ', 'Tự tin', 'Lo âu', 'Chán nản'],
      correct: 1,
      explanation: '"felt confident" = cảm thấy tự tin.',
    },
  ],

  dialogPrompts: [
    {
      id: 'emo-1',
      npc: 'lan',
      askEn: 'How do you feel today?',
      askVi: 'Hôm nay bạn cảm thấy thế nào?',
      image: null,
      answers: [
        { en: 'I feel happy and calm.', vi: 'Mình thấy vui và bình tĩnh.' },
        { en: 'I am very excited today.', vi: 'Hôm nay mình rất hào hứng.' },
      ],
      keywords: ['happy'],
      replyEn: 'I am glad to hear that!',
      replyVi: 'Nghe vậy mình vui lây luôn!',
    },
    {
      id: 'emo-2',
      npc: 'tom',
      askEn: 'How do you feel after a long run?',
      askVi: 'Sau khi chạy một quãng dài con thấy thế nào?',
      image: null,
      answers: [
        { en: 'I feel tired but proud.', vi: 'Con thấy mệt nhưng rất tự hào.' },
        { en: 'I am a bit tired.', vi: 'Con hơi mệt một chút.' },
      ],
      keywords: ['tired'],
      replyEn: 'Rest well and drink some water!',
      replyVi: 'Nghỉ ngơi và uống chút nước nhé!',
    },
  ],

  trueFalse: [
    {
      en: 'People smile when they feel happy.',
      vi: 'Mọi người mỉm cười khi cảm thấy vui vẻ.',
      image: '/image/art/human_emotions.webp',
      isTrue: true,
      wordIds: ['happy'],
    },
    {
      en: 'You feel sleepy and tired when you are very excited.',
      vi: 'Bạn thấy buồn ngủ và mệt mỏi khi đang rất hào hứng.',
      image: null,
      illustration: '🤩',
      sceneBrief: 'Cowdi mắt sáng rực rỡ, hào hứng vẫy tay vui mừng, không chữ.',
      isTrue: false,
      whyVi: '"Excited" là hào hứng, tràn đầy năng lượng; mệt mỏi là "tired".',
      wordIds: ['excited', 'tired'],
    },
    {
      en: 'Taking a deep breath helps us stay calm.',
      vi: 'Hít thở sâu giúp chúng ta giữ bình tĩnh.',
      image: null,
      illustration: '😌',
      sceneBrief: 'Cowdi nhắm mắt hít thở nhẹ nhàng dưới gốc trúc Vườn Sữa, không chữ.',
      isTrue: true,
      wordIds: ['calm'],
    },
    {
      en: '"Grateful" means feeling angry at a friend.',
      vi: '"Grateful" nghĩa là cảm thấy tức giận với bạn bè.',
      image: null,
      illustration: '🙏',
      sceneBrief: 'Bạn nhỏ mỉm cười biết ơn khi nhận món quà nhỏ, không chữ.',
      isTrue: false,
      whyVi: '"Grateful" nghĩa là biết ơn; tức giận là "angry".',
      wordIds: ['grateful', 'angry'],
    },
    {
      en: 'We feel proud when we finish a hard task.',
      vi: 'Ta cảm thấy tự hào khi hoàn thành một việc khó.',
      image: null,
      illustration: '🥹',
      sceneBrief: 'Cowdi giơ cao ngôi sao vàng sau khi vượt ải, không chữ.',
      isTrue: true,
      wordIds: ['proud'],
    },
    {
      en: '"Sad" and "happy" have the exact same meaning.',
      vi: '"Sad" và "happy" có nghĩa hoàn toàn giống nhau.',
      image: null,
      illustration: '😢',
      sceneBrief: 'Biểu cảm khuôn mặt buồn và mặt vui đặt cạnh nhau, không chữ.',
      isTrue: false,
      whyVi: '"Sad" là buồn còn "happy" là vui — đây là hai từ trái nghĩa nhau.',
      wordIds: ['sad', 'happy'],
    },
  ],
};

export default EMOTIONS_LESSON;
