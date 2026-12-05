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
    vi: 'Có {mayForget} từ cần nhắc lại. Bạn hãy mở ôn nhé.',
    when: { screen: ['notebook'], notebookState: 'may_forget', needs: ['mayForget'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.forget.3',
    event: 'notebook_enter',
    vi: 'Mình thấy {mayForget} từ hơi mờ. Bạn hãy ôn cùng mình.',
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
    vi: 'Thêm {toMilestone} từ nữa là chạm mốc {nextMilestone} từ rồi!',
    when: { screen: ['notebook'], notebookState: 'near_milestone', needs: ['toMilestone', 'nextMilestone'] },
    reviewed: false,
  },
  {
    id: 'nb.enter.mile.3',
    event: 'notebook_enter',
    vi: 'Chỉ còn {toMilestone} từ tới mốc {nextMilestone}. Bạn hãy ôn nhé.',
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
    vi: 'Hôm nay sổ rất gọn. Bạn hãy chạm mình để nghe lại từ nhé.',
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
    vi: 'Nghe nè: {word}… {meaning}!',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.4',
    event: 'notebook_tap_word',
    vi: 'Mình nhắc nhé: {word} là {meaning}.',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.5',
    event: 'notebook_tap_word',
    vi: 'Từ quen nè: {word} — {meaning}!',
    when: { screen: ['notebook'], needs: ['word', 'meaning'] },
    reviewed: false,
  },
  {
    id: 'nb.tap.6',
    event: 'notebook_tap_word',
    vi: '{word}… {meaning}. Bạn hãy đọc theo mình nhé!',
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
    vi: 'Tuyệt quá, {word} đã vào sổ nhớ rồi!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.3',
    event: 'word_remembered',
    vi: 'Từ {word} đã thuộc nằm lòng rồi nhé!',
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
    vi: 'Ghi thêm {word} vào góc Đã nhớ nè!',
    when: { screen: ['notebook'], needs: ['word'] },
    reviewed: false,
  },
  {
    id: 'nb.rem.6',
    event: 'word_remembered',
    vi: 'Giỏi lắm, {word} giờ là từ quen rồi!',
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
    vi: 'Chúc mừng bạn! Đạt mốc {remembered} từ đã nhớ!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.3',
    event: 'notebook_milestone',
    vi: 'Tuyệt vời! Sổ của mình đã có {remembered} từ thuộc!',
    when: { screen: ['notebook'], needs: ['remembered'] },
    reviewed: false,
  },
  {
    id: 'nb.mile.4',
    event: 'notebook_milestone',
    vi: 'Mốc mới rồi! {remembered} từ đã nằm gọn trong đầu!',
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
    vi: 'Cột mốc {remembered} từ! Mình tự hào về bạn lắm!',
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
    vi: 'Cả nhà ôn cùng nhau vui quá! Bạn đúng {score}/{total} từ.',
    when: { screen: ['notebook'], by: 'parent', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.3',
    event: 'notebook_done',
    vi: 'Bạn và ba mẹ hoàn thành {score}/{total} từ rồi!',
    when: { screen: ['notebook'], by: 'parent', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.4',
    event: 'notebook_done',
    vi: 'Ôn với ba mẹ thật ấm áp. Hẹn lần sau nhé!',
    when: { screen: ['notebook'], by: 'parent' },
    reviewed: false,
  },
  {
    id: 'nb.done.parent.5',
    event: 'notebook_done',
    vi: 'Ba mẹ đồng hành tuyệt quá! Bạn đúng {score} trên {total} từ.',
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
    vi: 'Xong lượt rồi! Bạn trả lời đúng {score}/{total} từ.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.3',
    event: 'notebook_done',
    vi: 'Bạn tự ôn giỏi quá! Đúng {score}/{total} từ nè.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.4',
    event: 'notebook_done',
    vi: 'Mình thích ôn cùng bạn. Kết quả {score}/{total} từ!',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.5',
    event: 'notebook_done',
    vi: 'Bạn đã hoàn thành {total} từ, đúng {score} từ đó!',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
  {
    id: 'nb.done.self.6',
    event: 'notebook_done',
    vi: 'Hoan hô bạn! {score}/{total} từ rồi, mai ôn tiếp nhé.',
    when: { screen: ['notebook'], by: 'self', needs: ['score', 'total'] },
    reviewed: false,
  },
];

export default notebook;
