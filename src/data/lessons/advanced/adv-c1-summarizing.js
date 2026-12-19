// Track: advanced — C1 Summarizing Long Texts

export const ADV_C1_SUMMARIZING_LESSON = {
  id: "adv-c1-summarizing",
  title: "C1 Summarizing",
  description: "Tóm tắt văn bản dài, lọc ý chính và ý phụ",
  level: "advanced",
  icon: "📝",
  cefrLevel: "C1",
  vstepLevel: "C1",
  vocabulary: [
    { word: "Main idea", phonetic: "/meɪn aɪˈdiə/", pos: "noun", meaning: "Ý chính", example: "Identify the main idea first.", illustration: "🎯" },
    { word: "Supporting detail", phonetic: "/səˈpɔːtɪŋ/", pos: "noun", meaning: "Chi tiết phụ trợ", example: "Drop minor supporting details when summarizing.", illustration: "📍" },
    { word: "Gist", phonetic: "/dʒɪst/", pos: "noun", meaning: "Ý cốt lõi", example: "Get the gist of the article.", illustration: "💡" },
    { word: "Skim", phonetic: "/skɪm/", pos: "verb", meaning: "Đọc lướt", example: "Skim to find the topic sentence.", illustration: "⚡" },
    { word: "Scan", phonetic: "/skæn/", pos: "verb", meaning: "Đọc tìm thông tin", example: "Scan for keywords related to dates.", illustration: "🔍" },
    { word: "Topic sentence", phonetic: "/ˈtɒpɪk ˈsentəns/", pos: "noun", meaning: "Câu chủ đề", example: "Each paragraph has a topic sentence.", illustration: "📌" },
    { word: "Conclusion", phonetic: "/kənˈkluːʒən/", pos: "noun", meaning: "Kết luận", example: "The conclusion echoes the thesis.", illustration: "🏁" },
    { word: "Condense", phonetic: "/kənˈdens/", pos: "verb", meaning: "Cô đọng", example: "Condense the article to one paragraph.", illustration: "🗜️" },
    { word: "Outline", phonetic: "/ˈaʊtlaɪn/", pos: "verb", meaning: "Đề cương", example: "Create an outline before summarizing.", illustration: "🗂️" },
    { word: "Excerpt", phonetic: "/ˈeksɜːpt/", pos: "noun", meaning: "Trích đoạn", example: "The excerpt captures the author's tone.", illustration: "📑" },
    { word: "Distill", phonetic: "/dɪˈstɪl/", pos: "verb", meaning: "Cô đặc, chiết xuất ý", example: "Distill the chapter into 3 bullet points.", illustration: "🧪" },
    { word: "Overview", phonetic: "/ˈəʊvəvjuː/", pos: "noun", meaning: "Cái nhìn tổng quan", example: "Provide an overview before details.", illustration: "🌐" }
  ],
  grammar: [
    {
      title: "Reporting structures dài",
      explanation: "\"The author argues / contends / maintains / asserts that...\".",
      examples: [
        { en: "The author contends that progress is uneven.", vi: "Tác giả lập luận rằng tiến bộ không đồng đều." },
        { en: "She maintains that policy reform is overdue.", vi: "Cô ấy khẳng định cải cách chính sách đã quá muộn." },
        { en: "The article asserts the importance of regulation.", vi: "Bài báo khẳng định tầm quan trọng của quy định." }
      ]
    },
    {
      title: "Cụm bắt đầu summary",
      explanation: "\"In essence,...\", \"Broadly speaking,...\", \"To summarize,...\", \"On the whole,...\".",
      examples: [
        { en: "In essence, the report calls for collaboration.", vi: "Về bản chất, báo cáo kêu gọi hợp tác." },
        { en: "Broadly speaking, three themes emerge.", vi: "Nhìn chung, ba chủ đề nổi lên." },
        { en: "On the whole, the findings are encouraging.", vi: "Tổng thể, kết quả là đáng khích lệ." }
      ]
    }
  ],
  quiz: [
    { question: "\"Get the gist\" nghĩa:", options: ["Đọc từng từ", "Nắm ý cốt lõi", "Sao chép", "Phản biện"], correct: 1 },
    { question: "Tóm tắt nên:", options: ["Giữ mọi chi tiết", "Lược bỏ chi tiết phụ, giữ ý chính", "Chỉ chép phần kết", "Dài hơn bản gốc"], correct: 1 },
    { question: "\"Distill\" trong viết:", options: ["Pha loãng", "Cô đặc/chắt lọc ý", "Sao chép", "Trang trí"], correct: 1 },
    { question: "Topic sentence thường ở:", options: ["Cuối đoạn", "Đầu đoạn (thường)", "Giữa đoạn", "Ngoài đoạn"], correct: 1 },
    { question: "\"In essence\" giới thiệu:", options: ["Chi tiết phụ", "Bản chất ý chính", "Ví dụ trái ngược", "Câu hỏi mở"], correct: 1 }
  ]
};

export default ADV_C1_SUMMARIZING_LESSON;
