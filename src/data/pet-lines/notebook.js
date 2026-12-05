// Kho câu thoại của pet trong Sổ tay từ (Addendum v3.3 mục 4.2).
// Quy tắc giọng văn: STD-HUMAN-VOICE-v1.0 — gọi người học là "bạn", câu yêu cầu dùng "Bạn hãy…",
// không chứa cụm trong BANNED_PHRASES, ≤ 60 ký tự sau khi điền biến.
// Toàn bộ câu đánh dấu reviewed: false cho tới khi Sonny duyệt trước khi merge.

const notebook = [
  // ── notebook_enter (vào bìa sổ) — nhánh có từ có thể quên ──────────────
  {
    id: 'nb.enter.forget.1',
    event: 'notebook_enter',
    vi: 'Có {mayForget} từ mình sắp quên. Bạn hãy ôn cùng mình.',
    when: { screen: ['notebook'], notebookState: 'may_forget', needs: ['mayForget'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.forget.2',
    event: 'notebook_enter',
    vi: 'Có {mayForget} từ lâu rồi chưa gặp. Bạn hãy ôn lại.',
    when: { screen: ['notebook'], notebookState: 'may_forget', needs: ['mayForget'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.forget.3',
    event: 'notebook_enter',
    vi: 'Mình sợ quên {mayForget} từ. Bạn hãy ôn với mình.',
    when: { screen: ['notebook'], notebookState: 'may_forget', needs: ['mayForget'] },
    reviewed: false,
  },

  // ── notebook_enter (vào bìa sổ) — nhánh gần mốc thành tích ─────────────
  {
    id: 'nb.enter.mile.1',
    event: 'notebook_enter',
    vi: 'Còn {toMilestone} từ nữa là mình nhớ được {nextMilestone} từ.',
    when: { screen: ['notebook'], notebookState: 'near_milestone', needs: ['toMilestone', 'nextMilestone'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.mile.2',
    event: 'notebook_enter',
    vi: 'Thêm {toMilestone} từ nữa là đủ {nextMilestone} từ.',
    when: { screen: ['notebook'], notebookState: 'near_milestone', needs: ['toMilestone', 'nextMilestone'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.mile.3',
    event: 'notebook_enter',
    vi: 'Chỉ còn {toMilestone} từ tới mốc {nextMilestone}. Bạn hãy cố lên.',
    when: { screen: ['notebook'], notebookState: 'near_milestone', needs: ['toMilestone', 'nextMilestone'] },
    reviewed: false,
  },

  // ── notebook_enter (vào bìa sổ) — nhánh sổ gọn gàng ────────────────────
  {
    id: 'nb.enter.clean.1',
    event: 'notebook_enter',
    vi: 'Sổ của mình hôm nay gọn gàng quá.',
    when: { screen: ['notebook'], notebookState: 'clean' },
    reviewed: false,
  },
  {
    id: 'nb.enter.clean.2',
    event: 'notebook_enter',
    vi: 'Mình với bạn đã nhớ {remembered} từ rồi đó!',
    when: { screen: ['notebook'], notebookState: 'clean', needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.clean.3',
    event: 'notebook_enter',
    vi: 'Bạn hãy chạm vào mình để nghe lại một từ.',
    when: { screen: ['notebook'], notebookState: 'clean' },
    reviewed: false,
  },

  // ── notebook_tap_word (chạm pet trên bìa đọc 1 từ Đã nhớ) ──────────────
  {
    id: 'nb.tap.1',
    event: 'notebook_tap_word',
    vi: '{word}… là {meaning}. Mình còn nhớ đó!',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.2',
    event: 'notebook_tap_word',
    vi: '{word} nghĩa là {meaning}. Bạn có nhớ không?',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.3',
    event: 'notebook_tap_word',
    vi: '{word}… nghĩa là {meaning}.',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.4',
    event: 'notebook_tap_word',
    vi: 'Nhắc bạn nè: {word} là {meaning}.',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.5',
    event: 'notebook_tap_word',
    vi: 'Từ quen nè: {word} là {meaning}.',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.6',
    event: 'notebook_tap_word',
    vi: '{word}… {meaning}. Bạn hãy đọc theo mình.',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },

  // ── word_remembered (từ vừa chuyển sang Đã nhớ trong lượt dò) ──────────
  {
    id: 'nb.rem.1',
    event: 'word_remembered',
    vi: 'Mình nhớ {word} rồi!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.2',
    event: 'word_remembered',
    vi: '{word} vào nhóm Đã nhớ rồi!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.3',
    event: 'word_remembered',
    vi: 'Bạn thuộc {word} rồi đó!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.4',
    event: 'word_remembered',
    vi: 'Hay quá! Mình với bạn đã nhớ {word}!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.5',
    event: 'word_remembered',
    vi: 'Thêm một từ đã nhớ: {word}!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.6',
    event: 'word_remembered',
    vi: 'Giỏi lắm! Bạn nhớ {word} rồi.',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },

  // ── notebook_milestone (vượt mốc thành tích ở màn kết quả) ─────────────
  {
    id: 'nb.mile.1',
    event: 'notebook_milestone',
    vi: 'Mình với bạn đã nhớ {remembered} từ!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.2',
    event: 'notebook_milestone',
    vi: 'Chúc mừng bạn đã nhớ được {remembered} từ!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.3',
    event: 'notebook_milestone',
    vi: 'Sổ của mình đã có {remembered} từ thuộc rồi!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.4',
    event: 'notebook_milestone',
    vi: '{remembered} từ rồi! Mình nhảy mừng đây.',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.5',
    event: 'notebook_milestone',
    vi: 'Mình vui quá, bạn đã vượt mốc {remembered} từ!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.6',
    event: 'notebook_milestone',
    vi: 'Đủ {remembered} từ rồi! Bạn giỏi thật đó.',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },

  // ── notebook_done (màn kết quả) — by = parent ──────────────────────────
  {
    id: 'nb.done.parent.1',
    event: 'notebook_done',
    vi: 'Cảm ơn ba mẹ đã ôn cùng bạn.',
    when: { screen: ['notebook'], by: 'parent' },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.2',
    event: 'notebook_done',
    vi: 'Bạn đúng {score} trên {total} từ. Cảm ơn ba mẹ.',
    when: { screen: ['notebook'], by: 'parent', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.3',
    event: 'notebook_done',
    vi: 'Bạn và ba mẹ ôn xong {total} từ rồi!',
    when: { screen: ['notebook'], by: 'parent', needs: ['total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.4',
    event: 'notebook_done',
    vi: 'Mai ba mẹ lại ôn cùng bạn.',
    when: { screen: ['notebook'], by: 'parent' },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.5',
    event: 'notebook_done',
    vi: 'Ba mẹ dò bài hay quá! Bạn đúng {score} trên {total} từ.',
    when: { screen: ['notebook'], by: 'parent', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.6',
    event: 'notebook_done',
    vi: 'Xong lượt rồi! Cảm ơn ba mẹ đã dò bài cùng bạn.',
    when: { screen: ['notebook'], by: 'parent' },
    reviewed: false,
  },

  // ── notebook_done (màn kết quả) — by = self ────────────────────────────
  {
    id: 'nb.done.self.1',
    event: 'notebook_done',
    vi: 'Bạn đúng {score} trên {total} từ. Mình vui lắm.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.2',
    event: 'notebook_done',
    vi: 'Xong rồi! Bạn đúng {score} trên {total} từ.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.3',
    event: 'notebook_done',
    vi: 'Bạn tự ôn giỏi quá! Đúng {score} trên {total} từ.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.4',
    event: 'notebook_done',
    vi: 'Mình thích ôn cùng bạn. Bạn đúng {score} trên {total} từ.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.5',
    event: 'notebook_done',
    vi: 'Bạn ôn xong {total} từ, đúng {score} từ.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.6',
    event: 'notebook_done',
    vi: 'Bạn đúng {score} trên {total} từ. Mai mình ôn tiếp.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
];

export default notebook;
