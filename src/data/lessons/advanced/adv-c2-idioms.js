// Track: advanced — C2 Idioms & Nuanced Expression

export const ADV_C2_IDIOMS_LESSON = {
  id: "adv-c2-idioms",
  title: "C2 Idioms & Nuanced Expression",
  description: "Thành ngữ & cách diễn đạt tinh tế của người bản xứ trình độ cao",
  level: "advanced",
  icon: "🎭",
  cefrLevel: "C2",
  vstepLevel: "C1",
  vocabulary: [
    { word: "Beat around the bush", phonetic: "/biːt əˈraʊnd ðə bʊʃ/", pos: "phrase", meaning: "Nói vòng vo", example: "Stop beating around the bush and give me your answer.", illustration: "🌳" },
    { word: "Bite the bullet",   phonetic: "/baɪt ðə ˈbʊlɪt/", pos: "phrase",   meaning: "Cắn răng chịu đựng / dũng cảm làm điều khó", example: "I just bit the bullet and quit my job.", illustration: "🦷" },
    { word: "The tip of the iceberg", phonetic: "/ðə tɪp əv ði ˈaɪsbɜːɡ/", pos: "noun", meaning: "Chỉ là phần nổi", example: "These complaints are just the tip of the iceberg.", illustration: "🧊" },
    { word: "Throw in the towel", phonetic: "/θrəʊ ɪn ðə ˈtaʊəl/", pos: "phrase", meaning: "Bỏ cuộc", example: "After five failed attempts, he threw in the towel.", illustration: "🏳️" },
    { word: "Burn the midnight oil", phonetic: "/bɜːn ðə ˈmɪdnaɪt ɔɪl/", pos: "phrase", meaning: "Thức khuya làm việc", example: "She's been burning the midnight oil before finals.", illustration: "🌙" },
    { word: "A blessing in disguise", phonetic: "/ə ˈblesɪŋ ɪn dɪsˈɡaɪz/", pos: "noun", meaning: "Trong rủi có may", example: "Losing that client was a blessing in disguise.", illustration: "🎁" },
    { word: "Piece of cake",     phonetic: "/piːs əv keɪk/", pos: "phrase",     meaning: "Dễ như ăn kẹo",          example: "The final exam was a piece of cake.",               illustration: "🍰" },
    { word: "On thin ice",        phonetic: "/ɒn θɪn aɪs/", pos: "phrase",      meaning: "Trong tình thế nguy hiểm", example: "After missing two deadlines, he's on thin ice.",   illustration: "⚠️" },
    { word: "Spill the beans",    phonetic: "/spɪl ðə biːnz/", pos: "phrase",   meaning: "Lộ bí mật",              example: "Don't spill the beans about the surprise party!",    illustration: "🫘" },
    { word: "Hit the nail on the head", phonetic: "/hɪt ðə neɪl ɒn ðə hed/", pos: "phrase", meaning: "Nói chính xác điểm mấu chốt", example: "You've hit the nail on the head.", illustration: "🎯" },
    { word: "Under the weather", phonetic: "/ˈʌndə ðə ˈweðər/", pos: "adjective",  meaning: "Không khoẻ",             example: "I'm feeling a bit under the weather today.",         illustration: "🤒" },
    { word: "Cut corners",        phonetic: "/kʌt ˈkɔːnəz/", pos: "phrase",     meaning: "Làm qua loa để tiết kiệm", example: "Don't cut corners on safety measures.",              illustration: "✂️" },
  ],
  grammar: [
    {
      title: "Ellipsis & substitution (văn nói bản ngữ)",
      explanation: "Bỏ từ đã rõ ngữ cảnh (ellipsis) hoặc thay bằng 'so/do/not' (substitution) — khiến câu tự nhiên, gọn.",
      examples: [
        { en: "A: Will it rain? — B: I hope not.",               vi: "A: Trời có mưa không? — B: Hy vọng là không." },
        { en: "I asked, but he didn't (answer).",                 vi: "Tôi đã hỏi, nhưng anh ấy không (trả lời)." },
        { en: "She can speak French, and so can I.",              vi: "Cô ấy biết tiếng Pháp, và tôi cũng vậy." },
      ],
    },
    {
      title: "Phrasal verbs tách rời & thứ tự",
      explanation: "Với phrasal verb có tân ngữ là danh từ → tân ngữ có thể ở giữa hoặc sau. Với đại từ → bắt buộc ở giữa.",
      examples: [
        { en: "Turn the lights off. / Turn off the lights.",       vi: "Cả hai đều đúng." },
        { en: "Turn them off. (NOT: Turn off them)",                vi: "Với đại từ, phải đặt giữa động từ và giới từ." },
        { en: "He brought up an interesting point.",                vi: "Anh ấy đưa ra một ý thú vị." },
      ],
    },
  ],
  quiz: [
    { question: "\"Throw in the towel\" nghĩa là:",                      options: ["Thắng lợi", "Bỏ cuộc", "Giúp đỡ", "Khởi đầu"],       correct: 1 },
    { question: "\"Piece of cake\" nghĩa là:",                            options: ["Rất khó", "Rất dễ", "Ngon miệng", "Đắt tiền"],      correct: 1 },
    { question: "\"He's on thin ice\" = ___:",                            options: ["An toàn", "Gặp may", "Trong tình thế nguy hiểm", "Lạnh cóng"], correct: 2 },
    { question: "Bạn muốn nói \"đừng lộ bí mật\":",                        options: ["Cut corners", "Spill the beans", "Beat around the bush", "Bite the bullet"], correct: 1 },
    { question: "Câu nào đúng với đại từ?",                               options: ["Turn off them.", "Turn them off.", "Them turn off.", "Off turn them."], correct: 1 },
    { question: "\"A blessing in disguise\" = ___",                        options: ["Điềm gở", "Trong rủi có may", "Tin vui", "Lời chúc phúc"], correct: 1 },
  ],
};

export default ADV_C2_IDIOMS_LESSON;
