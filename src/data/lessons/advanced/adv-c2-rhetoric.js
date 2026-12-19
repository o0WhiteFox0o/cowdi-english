// Track: advanced — C2 Rhetoric & Persuasion

export const ADV_C2_RHETORIC_LESSON = {
  id: "adv-c2-rhetoric",
  title: "C2 Rhetoric & Persuasion",
  description: "Nghệ thuật hùng biện: ethos, pathos, logos và biện pháp tu từ",
  level: "advanced",
  icon: "🎭",
  cefrLevel: "C2",
  vstepLevel: "C2",
  vocabulary: [
    { word: "Ethos", phonetic: "/ˈiːθɒs/", pos: "noun", meaning: "Uy tín diễn giả", example: "Establish ethos by citing experience.", illustration: "👤" },
    { word: "Pathos", phonetic: "/ˈpeɪθɒs/", pos: "noun", meaning: "Cảm xúc khán giả", example: "Pathos appeals to emotions.", illustration: "💖" },
    { word: "Logos", phonetic: "/ˈləʊɡɒs/", pos: "noun", meaning: "Lập luận logic", example: "Logos relies on reasoning and evidence.", illustration: "🧠" },
    { word: "Anaphora", phonetic: "/əˈnæfərə/", pos: "noun", meaning: "Điệp đầu câu", example: "I have a dream... — repetition for impact.", illustration: "🔁" },
    { word: "Antithesis", phonetic: "/ænˈtɪθəsɪs/", pos: "noun", meaning: "Đối lập", example: "Ask not what your country can do for you...", illustration: "↔️" },
    { word: "Hyperbole", phonetic: "/haɪˈpɜːbəli/", pos: "noun", meaning: "Phóng đại", example: "I've told you a million times.", illustration: "📈" },
    { word: "Metaphor", phonetic: "/ˈmetəfɔː/", pos: "noun", meaning: "Ẩn dụ", example: "Time is a thief.", illustration: "🎨" },
    { word: "Allusion", phonetic: "/əˈluːʒən/", pos: "noun", meaning: "Ám chỉ điển tích", example: "An Achilles' heel — allusion to myth.", illustration: "📚" },
    { word: "Parallelism", phonetic: "/ˈpærəlelɪzəm/", pos: "noun", meaning: "Cấu trúc song hành", example: "Of the people, by the people, for the people.", illustration: "⫽" },
    { word: "Rhetorical question", phonetic: "/rɪˈtɒrɪkl/", pos: "noun", meaning: "Câu hỏi tu từ", example: "Who could refuse such an offer?", illustration: "❓" },
    { word: "Persuade", phonetic: "/pəˈsweɪd/", pos: "verb", meaning: "Thuyết phục", example: "Persuade rather than coerce.", illustration: "🗣️" },
    { word: "Sway", phonetic: "/sweɪ/", pos: "verb", meaning: "Lay chuyển ý kiến", example: "His speech swayed the audience.", illustration: "🌊" }
  ],
  grammar: [
    {
      title: "Inversion phong cách trang trọng",
      explanation: "Đảo ngữ với \"Not only..., but also...\", \"Hardly... when...\", \"Only by... can...\".",
      examples: [
        { en: "Not only did she speak eloquently, but she also moved the crowd.", vi: "Không chỉ nói trôi chảy, cô còn lay động đám đông." },
        { en: "Hardly had he finished when applause erupted.", vi: "Vừa dứt lời thì tiếng vỗ tay vang lên." },
        { en: "Only by listening can we truly understand.", vi: "Chỉ bằng việc lắng nghe ta mới thực sự hiểu." }
      ]
    },
    {
      title: "Tricolon (rule of three)",
      explanation: "Liệt kê ba — sức mạnh tu từ: \"life, liberty, and the pursuit of happiness\".",
      examples: [
        { en: "Veni, vidi, vici — I came, I saw, I conquered.", vi: "Tôi đến, tôi thấy, tôi chinh phục." },
        { en: "Government of the people, by the people, for the people.", vi: "Chính quyền của dân, do dân, vì dân." },
        { en: "Education, education, education.", vi: "Giáo dục, giáo dục, giáo dục." }
      ]
    }
  ],
  quiz: [
    { question: "\"Pathos\" là biện pháp dựa vào:", options: ["Logic", "Cảm xúc khán giả", "Uy tín người nói", "Số liệu"], correct: 1 },
    { question: "\"Anaphora\" là:", options: ["Phóng đại", "Lặp đầu các câu/cụm", "Đảo ngữ", "Ẩn dụ"], correct: 1 },
    { question: "\"Hardly ___ when applause began.\":", options: ["he had finished", "had he finished", "did he finish", "he finished"], correct: 1 },
    { question: "\"Time is a thief\" là biện pháp:", options: ["Hyperbole", "Metaphor (ẩn dụ)", "Allusion", "Anaphora"], correct: 1 },
    { question: "Tricolon là cấu trúc:", options: ["Hai vế đối lập", "Ba thành phần song hành", "Câu hỏi tu từ", "Đảo ngữ"], correct: 1 }
  ]
};

export default ADV_C2_RHETORIC_LESSON;
