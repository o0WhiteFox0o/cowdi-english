// Track: advanced — C1 Writing: Argumentative Essays

export const ADV_C1_WRITING_ESSAYS_LESSON = {
  id: "adv-c1-writing-essays",
  title: "C1 Writing: Argumentative Essays",
  description: "Kỹ thuật viết luận phản biện chặt chẽ, cohesion & hedging",
  level: "advanced",
  icon: "✍️",
  cefrLevel: "C1",
  vstepLevel: "C1",
  vocabulary: [
    { word: "Thesis",         phonetic: "/ˈθiːsɪs/", pos: "noun",        meaning: "Luận điểm chính",        example: "State your thesis in the introduction.",            illustration: "🧭" },
    { word: "Counterargument",phonetic: "/ˈkaʊntərˌɑːɡjumənt/", pos: "noun", meaning: "Luận điểm đối lập", example: "Acknowledge the counterargument fairly.",            illustration: "⚔️" },
    { word: "Rebut",          phonetic: "/rɪˈbʌt/", pos: "verb",         meaning: "Bác bỏ",                 example: "She rebutted his argument with facts.",              illustration: "🗣️" },
    { word: "Cohesion",       phonetic: "/kəʊˈhiːʒn/", pos: "noun",      meaning: "Tính liên kết",          example: "Use linking words for cohesion.",                    illustration: "🔗" },
    { word: "Hedge",          phonetic: "/hedʒ/", pos: "verb",           meaning: "Nói có chừng mực",       example: "Academic writers often hedge their claims.",         illustration: "🛡️" },
    { word: "Albeit",         phonetic: "/ɔːlˈbiːɪt/", pos: "conjunction",      meaning: "Mặc dù",                 example: "The plan worked, albeit slowly.",                    illustration: "🔄" },
    { word: "Furthermore",    phonetic: "/ˌfɜːðəˈmɔːr/", pos: "adverb",    meaning: "Hơn nữa",                example: "Furthermore, the data suggests…",                    illustration: "➕" },
    { word: "Consequently",   phonetic: "/ˈkɒnsɪkwəntli/", pos: "adverb",  meaning: "Do đó",                  example: "Costs rose; consequently, prices increased.",        illustration: "➡️" },
    { word: "Notwithstanding",phonetic: "/ˌnɒtwɪθˈstændɪŋ/", pos: "preposition",meaning: "Tuy nhiên",              example: "Notwithstanding the risks, the project proceeded.",  illustration: "🌪️" },
    { word: "Underpin",       phonetic: "/ˌʌndəˈpɪn/", pos: "verb",      meaning: "Củng cố / làm nền tảng", example: "This theory underpins modern psychology.",           illustration: "🏛️" },
    { word: "Reiterate",      phonetic: "/riˈɪtəreɪt/", pos: "verb",     meaning: "Nhắc lại",               example: "To reiterate, our position remains unchanged.",       illustration: "🔁" },
    { word: "Compelling",     phonetic: "/kəmˈpelɪŋ/", pos: "adjective",      meaning: "Đầy thuyết phục",        example: "She made a compelling case for reform.",             illustration: "💪" },
  ],
  grammar: [
    {
      title: "Hedging language — giảm nhẹ khẳng định",
      explanation: "Dùng 'may/might', 'seem', 'tend to', 'appear to' → tránh quá chắc chắn, tăng tính học thuật.",
      examples: [
        { en: "The results may suggest a causal link.",              vi: "Kết quả có thể gợi ý mối quan hệ nhân quả." },
        { en: "Evidence tends to support this interpretation.",      vi: "Bằng chứng có xu hướng ủng hộ cách hiểu này." },
        { en: "It appears that the policy had limited impact.",      vi: "Có vẻ chính sách này có tác động hạn chế." },
      ],
    },
    {
      title: "Cấu trúc đoạn P-E-E-L",
      explanation: "Point → Evidence → Explanation → Link: mỗi đoạn thân bài có 1 ý chính được minh chứng, giải thích, và liên hệ lại thesis.",
      examples: [
        { en: "First, remote work boosts productivity (Point).",                 vi: "Thứ nhất, làm từ xa tăng năng suất (Ý)." },
        { en: "A 2023 study found a 13% increase (Evidence).",                   vi: "Nghiên cứu 2023 thấy tăng 13% (Dẫn chứng)." },
        { en: "This is because employees save commuting time (Explanation).",    vi: "Điều này vì nhân viên tiết kiệm thời gian đi lại (Giải thích)." },
      ],
    },
  ],
  quiz: [
    { question: "\"Rebut\" gần nghĩa nhất với:",                        options: ["confirm", "refute", "hedge", "reiterate"],           correct: 1 },
    { question: "\"Notwithstanding the risks\" = \"___ the risks\"",    options: ["Because of", "Despite", "Due to", "In order to"],    correct: 1 },
    { question: "Chọn câu hedging phù hợp nhất:",                        options: ["X causes Y.", "X may contribute to Y.", "X is Y.", "X and Y."], correct: 1 },
    { question: "\"Cohesion\" trong writing nghĩa là:",                   options: ["Độ dài", "Sự liên kết ý", "Độ khó", "Số từ mới"],    correct: 1 },
    { question: "\"Furthermore\" thuộc nhóm liên từ:",                   options: ["đối lập", "nguyên nhân", "bổ sung", "ví dụ"],         correct: 2 },
    { question: "\"Consequently\" = \"___\":",                            options: ["However", "Therefore", "For example", "Although"],   correct: 1 },
  ],
};

export default ADV_C1_WRITING_ESSAYS_LESSON;
