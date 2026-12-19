// Track: advanced — C1 Presentations & Public Discourse

export const ADV_C1_PRESENTATIONS_LESSON = {
  id: "adv-c1-presentations",
  title: "C1 Presentations",
  description: "Thuyết trình chuyên nghiệp với ngôn ngữ trang trọng C1",
  level: "advanced",
  icon: "🎤",
  cefrLevel: "C1",
  vstepLevel: "C1",
  vocabulary: [
    { word: "Outline", phonetic: "/ˈaʊtlaɪn/", pos: "verb", meaning: "Đề cương", example: "I'll outline three key findings.", illustration: "📋" },
    { word: "Highlight", phonetic: "/ˈhaɪlaɪt/", pos: "verb", meaning: "Làm nổi bật", example: "Let me highlight a critical point.", illustration: "✨" },
    { word: "Elaborate", phonetic: "/ɪˈlæbəreɪt/", pos: "verb", meaning: "Giải thích chi tiết", example: "Allow me to elaborate on this aspect.", illustration: "🔎" },
    { word: "Recap", phonetic: "/ˈriːkæp/", pos: "verb", meaning: "Tóm tắt nhanh", example: "Let me briefly recap the agenda.", illustration: "🔁" },
    { word: "Concise", phonetic: "/kənˈsaɪs/", pos: "adjective", meaning: "Súc tích", example: "Keep your conclusion concise.", illustration: "✂️" },
    { word: "Articulate", phonetic: "/ɑːˈtɪkjʊlət/", pos: "verb", meaning: "Diễn đạt rõ ràng", example: "She articulates ideas with precision.", illustration: "🗣️" },
    { word: "Anecdote", phonetic: "/ˈænɪkdəʊt/", pos: "noun", meaning: "Giai thoại minh họa", example: "Open with a relevant anecdote.", illustration: "📖" },
    { word: "Visual aid", phonetic: "/ˈvɪʒuəl eɪd/", pos: "noun", meaning: "Tài liệu trực quan", example: "Use visual aids sparingly.", illustration: "🖼️" },
    { word: "Rhetorical question", phonetic: "/rɪˈtɒrɪkl ˈkwestʃən/", pos: "noun", meaning: "Câu hỏi tu từ", example: "Is innovation truly progress?", illustration: "❓" },
    { word: "Takeaway", phonetic: "/ˈteɪkəweɪ/", pos: "noun", meaning: "Điểm rút ra", example: "The key takeaway is collaboration.", illustration: "🎯" },
    { word: "Transition", phonetic: "/trænˈzɪʃən/", pos: "noun", meaning: "Chuyển ý", example: "Use clear transitions between sections.", illustration: "↪️" },
    { word: "Audience rapport", phonetic: "/rəˈpɔː/", pos: "noun", meaning: "Sự kết nối với khán giả", example: "Build rapport early in your talk.", illustration: "🤝" }
  ],
  grammar: [
    {
      title: "Signposting language",
      explanation: "Dùng cụm chỉ dấu: \"Moving on to...\", \"Having said that,...\", \"To put it another way,...\".",
      examples: [
        { en: "Moving on to my second point...", vi: "Chuyển sang điểm thứ hai..." },
        { en: "Having said that, exceptions do exist.", vi: "Mặc dù vậy, vẫn có những ngoại lệ." },
        { en: "To put it another way, results vary by context.", vi: "Nói cách khác, kết quả thay đổi theo bối cảnh." }
      ]
    },
    {
      title: "Câu nhấn mạnh dùng \"do/does/did\"",
      explanation: "Trợ động từ do/does/did trước V để nhấn mạnh: \"I do believe that...\".",
      examples: [
        { en: "I do believe this approach is sound.", vi: "Tôi thực sự tin rằng cách tiếp cận này hợp lý." },
        { en: "We did consider alternative methods.", vi: "Chúng tôi quả thực đã xem xét các phương pháp khác." },
        { en: "She does emphasize the importance of evidence.", vi: "Cô ấy thực sự nhấn mạnh tầm quan trọng của bằng chứng." }
      ]
    }
  ],
  quiz: [
    { question: "\"Articulate ideas\" nghĩa:", options: ["Diễn đạt rõ ràng các ý", "Bỏ qua các ý", "Sao chép ý người khác", "Đoán mò"], correct: 0 },
    { question: "Câu hỏi tu từ:", options: ["Cần trả lời cụ thể", "Không nhằm trả lời, để gây ấn tượng", "Bắt buộc đúng/sai", "Chỉ dùng trong khoa học"], correct: 1 },
    { question: "\"Takeaway\" trong thuyết trình:", options: ["Đồ ăn mang về", "Điểm chính rút ra", "Câu hỏi mở", "Lời chào"], correct: 1 },
    { question: "Signposting giúp:", options: ["Khán giả theo dõi cấu trúc bài", "Làm bài dài hơn", "Trang trí bài nói", "Giảm độ tin cậy"], correct: 0 },
    { question: "\"I ___ believe this is true.\" (nhấn mạnh):", options: ["am", "do", "have", "did being"], correct: 1 }
  ]
};

export default ADV_C1_PRESENTATIONS_LESSON;
