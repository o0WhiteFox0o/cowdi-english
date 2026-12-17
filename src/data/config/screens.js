/**
 * Cấu hình tĩnh Hệ thống Màn học Đợt 1 (SDD-SCREEN-SYSTEM v1.0).
 * Đợt 2 sẽ tải cấu hình động từ server (GET /api/screens/config); file này thành dự phòng offline.
 */

export const SCREEN_CONFIG = {
  status: {
    'T-01': 'on',
    'T-02': 'on',
    'T-04': 'on',
    'T-05': 'on',
    'T-06': 'on',
    'T-07': 'off',     // Tắt Quiz cũ — dùng màn Đấu Boss mới F-06 cho tất cả nhóm
    'T-08': 'on',
    'F-01': 'on',
    'F-02': 'on',
    'F-03': 'on',
    'F-04': 'on',
    'F-05': 'on',
    'F-06': 'on',
    'F-07': 'on',
    'F-08': 'on',
    'F-09': 'on',
    'F-10': 'on',
    'F-11': 'on',
  },
  weights: {
    beginner:     { friendly: 1.0,  focus: 0.0  },
    intermediate: { friendly: 0.5,  focus: 0.5  },
    exam:         { friendly: 0.25, focus: 0.75 },
  },
};

export const SLOT_META = {
  intro:  { label: 'Gặp từ', color: '#E9A400', icon: 'book' },
  listen: { label: 'Nghe',   color: '#2F7FD1', icon: 'ear' },
  read:   { label: 'Đọc',    color: '#B26B00', icon: 'redbook' },
  write:  { label: 'Viết',   color: '#6D4FC2', icon: 'pencil' },
  speak:  { label: 'Nói',    color: '#C43D7A', icon: 'speak' },
  boss:   { label: 'Boss',   color: '#4A3420', icon: 'target' },
};

/** Mô tả màn Boss (boss_stage = { mode, label_vi }) — tên màn, KHÔNG phải tên Boss.
 *  Mọi label_vi ≤ 10 ký tự, đồng nhất phong cách, không bao giờ bị cắt "..." trong lưới 6 màn. */
export const BOSS_STAGE_META = {
  'T-07': { mode: 'quiz', label_vi: 'Giải đố' },
  'F-06': { mode: 'fog',  label_vi: 'Giải sương' },
};

export function resolveBossStage(code) {
  return BOSS_STAGE_META[code] || BOSS_STAGE_META['F-06'];
}

/** Tên ngắn ≤ 11 ký tự cho lưới 6 ô trong StageIntro (ui/stage-intro §3, test U7). */
export const SHORT_NAME = {
  'T-01': 'Từ vựng',   'T-02': 'Thẻ lật',    'T-04': 'Đọc hiểu',  'T-05': 'Nghe chọn',
  'T-06': 'Nói theo',  'T-07': 'Giải đố',    'T-08': 'Viết câu',
  'F-01': 'Thẻ từ',    'F-02': 'Ghép chữ',   'F-03': 'Nghe từ',   'F-04': 'Qua cầu',
  'F-05': 'Săn chữ',   'F-06': 'Giải sương', 'F-07': 'Chợ nổi',   'F-08': 'Lật cặp',
  'F-09': 'Xếp ghe',   'F-10': 'Trò chuyện', 'F-11': 'Đúng/Sai',
};

/** 1 dòng luật chơi cố định theo mã màn cho ScreenIntro (STD 4.1 · STD-STORY-VOICE v2.0) */
export const SCREEN_PLAY_RULES = {
  'T-01': 'Bạn hãy nghe và xem kỹ từng từ mới của bài học.',
  'T-02': 'Bạn hãy nghe phát âm, đoán nghĩa rồi lật thẻ kiểm tra.',
  'T-04': 'Bạn hãy đọc kỹ đoạn văn rồi trả lời câu hỏi hiểu bài.',
  'T-05': 'Bạn hãy nghe câu tiếng Anh rồi chọn nghĩa tiếng Việt đúng.',
  'T-06': 'Bạn hãy nghe câu mẫu rồi đọc rõ từng từ theo mẫu.',
  'T-07': 'Bạn hãy trả lời các câu hỏi tổng hợp của bài học.',
  'T-08': 'Bạn hãy sắp xếp hoặc viết lại câu tiếng Anh đúng nghĩa.',
  'F-01': 'Bạn hãy xem và nghe lần lượt từng thẻ từ mới.',
  'F-02': 'Bạn hãy nghe từ và chạm từng chữ cái ghép đúng chính tả.',
  'F-03': 'Bạn hãy nghe phát âm rồi chọn đúng từ tiếng Anh.',
  'F-04': 'Bạn hãy nghe câu mẫu rồi đọc rõ theo nhịp đếm.',
  'F-05': 'Bạn hãy nghe từ khoá rồi chạm đúng ô sương trong đoạn văn.',
  'F-06': 'Bạn hãy trả lời đúng các câu hỏi để đẩy lùi màn sương.',
  'F-07': 'Bạn hãy nghe khách đặt hàng rồi chọn giỏ đúng số lượng.',
  'F-08': 'Bạn hãy lật hai thẻ để ghép đúng từ với nghĩa tiếng Việt.',
  'F-09': 'Bạn hãy chạm từng thẻ từ theo đúng thứ tự của câu.',
  'F-10': 'Bạn hãy nghe câu hỏi của nhân vật rồi nói câu trả lời.',
  'F-11': 'Bạn hãy đọc câu trên thẻ rồi chọn Đúng hoặc Sai.',
};

export const SCREEN_SYSTEM_FF_KEY = 'cowdi_ff_screenSystemV1';

/**
 * Đọc cờ bật/tắt screenSystemV1 (U3 §3.2):
 * - Cờ localStorage (`cowdi_ff_screenSystemV1`) CHỈ có tác dụng khi tài khoản là staff/admin;
 *   người dùng thường bỏ qua localStorage để tránh lệch giao diện giữa các máy.
 * - Fallback: import.meta.env.VITE_FF_SCREEN_SYSTEM_V1 → true.
 */
export function isScreenSystemEnabled(isStaff = false) {
  if (isStaff) {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(SCREEN_SYSTEM_FF_KEY);
        if (raw === '1' || raw === 'true') return true;
        if (raw === '0' || raw === 'false') return false;
      }
    } catch { /* bỏ qua */ }
  }
  try {
    const envVal = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_FF_SCREEN_SYSTEM_V1 : undefined;
    if (envVal === '1' || envVal === 'true') return true;
    if (envVal === '0' || envVal === 'false') return false;
  } catch { /* bỏ qua */ }
  return true;
}

export function setScreenSystemEnabled(enabled) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SCREEN_SYSTEM_FF_KEY, enabled ? '1' : '0');
    }
  } catch { /* bỏ qua */ }
}
