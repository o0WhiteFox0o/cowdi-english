// ============================================================
// Cowdi English — Cấu hình cân bằng Kinh tế & Chiến đấu v2.1
// ------------------------------------------------------------
// Nguồn sự thật: docs/04-design/SDD-ECONOMY-BATTLE-v2.1.md
// Thuật ngữ:     docs/00-general/GLO-ECONOMY-BATTLE-VI-EN.md
//
// Quy ước (mục 0.5.1): mọi key là tiếng Anh, chữ hiển thị tiếng Việt
// nằm ở `labelVi` / `descVi`. Không hard-code số trong logic — mọi hằng
// số cân bằng nằm ở file này. File này là ESM thuần, import được từ cả
// src/ (Vite) và server/ (Node ESM).
//
// Các mục ghi [MỞ] là giá trị mặc định chưa chốt.
// ============================================================

function deepFreeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj)) deepFreeze(v);
  }
  return obj;
}

// ---------- Kỹ năng (thứ tự chuẩn Nghe / Nói / Đọc / Viết) ----------
export const SKILL_KEYS = deepFreeze(['listening', 'speaking', 'reading', 'writing']);

export const SKILLS = deepFreeze({
  listening: { labelVi: 'Nghe', stat: 'hp' },
  speaking:  { labelVi: 'Nói',  stat: 'atk' },   // Nói còn tăng critMult (4.1)
  reading:   { labelVi: 'Đọc',  stat: 'def' },
  writing:   { labelVi: 'Viết', stat: 'agi' },
});

// ---------- Chỉ số (mục 4) ----------
export const STATS = deepFreeze({
  hp:       { labelVi: 'HP' },
  atk:      { labelVi: 'Tấn công' },
  def:      { labelVi: 'Phòng thủ' },
  agi:      { labelVi: 'Nhanh nhẹn' },
  critMult: { labelVi: 'Hệ số crit' },
});

// Hệ số căn bậc hai theo điểm kỹ năng thô (4.1). Không có trần.
export const STAT_FORMULA = deepFreeze({
  hpPerSqrtListening: 4.9,
  atkPerSqrtSpeaking: 0.5,
  defPerSqrtReading: 2.45,
  agiPerSqrtWriting: 1.47,
  critMultBase: 1.4,               // hệ Kim ghi đè bằng ELEMENTS.metal.critMultBase
  critMultPerSqrtSpeaking: 0.012,
});

// ---------- Tiền tệ & vật phẩm (mục 2) ----------
export const CURRENCIES = deepFreeze({
  milk:        { labelVi: 'Sữa',               icon: '🥛' },
  gem:         { labelVi: 'Gem',               icon: '💎' },
  stone:       { labelVi: 'Đá nguyên tố',      icon: '🪨' },
  stone_shard: { labelVi: 'Mảnh đá nguyên tố', icon: '🧩' },
});

export const ECONOMY = deepFreeze({
  // 2.2 — 1 Gem mỗi 2 bài học hoàn thành lần đầu.
  GEM_PER_NEW_LESSONS: 2,
  // 2.2, D2 — Thưởng Gem theo unit (mỗi unit nhận 1 lần).
  GEM_PER_UNIT: 1,
  GEM_PER_UNIT_PERFECT: 2,
  // 2.3 — 1 Đá mỗi 10 bài học hoàn thành lần đầu.
  STONE_PER_NEW_LESSONS: 10,
  // 2.3, D10 — Đá dùng chung 1 loại (chưa tách theo 10 hệ).
  STONE_PER_ELEMENT: false,
  // 2.3 — Gem nạp tiền KHÔNG được thay Đá trực tiếp.
  GEM_CAN_REPLACE_STONE: false,
  // 2.3, D3 — Đổi Gem lấy đá (tối đa 1 lần/tuần, reset thứ Hai).
  GEM_PER_STONE: 15,
  STONE_EXCHANGE_PER_WEEK: 1,
  // 2.3 — Ghép mảnh đá thành đá nguyên tố (10 mảnh = 1 đá).
  SHARDS_PER_STONE: 10,
});

// Lý do ghi ledger (6.1). `purchase` có sẵn dù chưa làm nạp tiền.
export const LEDGER_REASONS = deepFreeze([
  'lesson_first', 'lesson_milestone', 'unit_complete', 'unit_perfect',
  'stone_exchange', 'shard_combine', 'evolve', 'purchase', 'migration', 'coin_migration', 'admin',
  'shop_freeze', 'shop_return_ticket', 'contract_deposit', 'contract_payout', 'shop_clock', 'clock_bonus',
  'invite_activated', 'invite_welcome', 'invite_milestone',
  'gacha_ticket_purchase', 'gacha_pull', 'starter_pull', 'gacha_duplicate', 'gift_card_expired',
  'weekly_quest', 'path_complete', 'arena_boss',
]);

// ---------- Bạn bè & Thưởng mời bạn (SRS-FRIENDS v1.1, BR-01..BR-07) ----------
export const INVITE_REWARDS = deepFreeze({
  MIN_NEW_LESSONS: 3,
  MIN_DISTINCT_DAYS: 2,
  WINDOW_DAYS: 14,
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  SENDER_GEM: 3,
  SENDER_GEM_MAX_PER_MONTH: 10,
  RECEIVER_MILK: 500,
  TICKETS_MAX_PER_MONTH: 3,
  ANTI_FRAUD_HOURS: 24,
  // D1 (29/11/2026): bỏ giới hạn số lượt mời; mã cá nhân không hết hạn,
  // thiệp có lời nhắn hết hạn sau 30 ngày (CARD_EXPIRY_DAYS).
  CARD_EXPIRY_DAYS: 30,
  NEW_ACCOUNT_MAX_AGE_DAYS: 7,
  MILESTONES: [
    { count: 3,  tickets: 1, titleId: 'title_invite_guide',      titleVi: 'Người dẫn đường' },
    { count: 5,  tickets: 1, titleId: null,                      titleVi: null },
    { count: 10, tickets: 2, titleId: 'title_invite_sower',      titleVi: 'Người gieo mầm' },
    { count: 20, tickets: 2, titleId: 'title_invite_ambassador', titleVi: 'Đại sứ Cowdi' },
  ],
});

export const FRIEND_LIMITS = deepFreeze({
  MAX_FRIENDS: 100,
  MAX_PENDING_REQUESTS: 20,
  MAX_REQUESTS_PER_HOUR: 20,
  CODE_LENGTH: 8,
  CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  NICKNAME_MIN: 2,
  NICKNAME_MAX: 20,
  PATH_CACHE_MS: 5 * 60 * 1000,
  MAX_AVATARS_PER_NODE: 3,
});

// ---------- Vật phẩm Giữ nhịp (GĐ3, D1) ----------
export const KEEP_RHYTHM_ITEMS = deepFreeze({
  freeze: {
    id: 'streak_freeze',
    nameVi: 'Khăn giữ lửa',
    priceMilk: 400,
    maxInventory: 2,
    maxBuyPerWeek: 2,
    milestoneGifts: [7, 30, 100], // Mốc streak tặng 1 khăn nếu kho < 2 (D13)
  },
  returnTicket: {
    id: 'return_ticket',
    nameVi: 'Vé quay lại',
    priceMilk: 300,
    cooldownDays: 30,
    minBrokenStreak: 7,
    minInactiveDays: 2,
    maxInactiveDays: 14,
    requiredLessons: 2,
    requiredHours: 24,
    restoreRatio: 0.5, // Khôi phục 50% streak cũ
  },
  contract: {
    id: 'streak_contract_7d',
    nameVi: 'Khế ước 7 ngày',
    durationDays: 7,
    rewardMultiplier: 1.5,
    minAccuracy: 70, // Bài làm lại cần >= 70% để tính
    tiers: {
      starter: { id: 'starter', labelVi: 'Khởi động', deposit: 300, lessonsPerDay: 1, payout: 450, profit: 150 },
      diligent: { id: 'diligent', labelVi: 'Chăm chỉ', deposit: 700, lessonsPerDay: 2, payout: 1050, profit: 350 },
      breakthrough: { id: 'breakthrough', labelVi: 'Bứt phá', deposit: 1500, lessonsPerDay: 3, payout: 2250, profit: 750 },
    },
  },
  clock: {
    id: 'cowdi_clock',
    nameVi: 'Đồng hồ Cowdi',
    priceMilk: 1000,
    bonusMilkPercent: 0.10, // +10% Sữa
    maxBonusLessonsPerDay: 3,
    windowMinutes: 60, // ±1 giờ (trong khoảng 60 phút trước và sau giờ đã chọn)
    freeChangePerWeek: 1,
  },
});

// ---------- Tiến hoá (mục 3, 4.2) ----------
// stage = pet.evolution (0–4) ↔ C1–C5.
export const EVOLUTION_STAGES = deepFreeze([
  { stage: 0, code: 'C1', hp: 100, atk: 10 },
  { stage: 1, code: 'C2', hp: 120, atk: 12 },
  { stage: 2, code: 'C3', hp: 150, atk: 15 },
  { stage: 3, code: 'C4', hp: 180, atk: 18 },
  { stage: 4, code: 'C5', hp: 200, atk: 20 },
]);
export const MAX_EVOLUTION = EVOLUTION_STAGES.length - 1;

// Chi phí theo cấp hiện tại `from` (3.2). Tài nguyên bị trừ; điểm kỹ năng chỉ là điều kiện.
//   req.type 'total'    → tổng 4 kỹ năng ≥ min
//   req.type 'perSkill' → từng kỹ năng ≥ PET_BATTLE_DATA[id].evolveReq[req.key]
export const EVOLUTION_COSTS = deepFreeze([
  { from: 0, to: 1, milk: 500,   gem: 0,  stone: 0,  req: { type: 'total', min: 60 } },
  { from: 1, to: 2, milk: 1500,  gem: 1,  stone: 0,  req: { type: 'total', min: 160 } },
  { from: 2, to: 3, milk: 5000,  gem: 25, stone: 1,  req: { type: 'perSkill', key: 'c4' } },
  { from: 3, to: 4, milk: 20000, gem: 50, stone: 10, req: { type: 'perSkill', key: 'c5' } },
]);

// ---------- Độ hiếm (4.3) ----------
// Ánh xạ độ hiếm trong code (pets.js) → độ hiếm thiết kế.
export const RARITY_ALIASES = deepFreeze({ starter: 'common' });

export const RARITIES = deepFreeze({
  common:    { labelVi: 'Thường',      hp: 0,  atk: 0, groupSkillFromStage: 2 }, // C3
  rare:      { labelVi: 'Hiếm',        hp: 8,  atk: 1, groupSkillFromStage: 1 }, // C2
  event:     { labelVi: 'Sự kiện',     hp: 8,  atk: 1, groupSkillFromStage: 1 }, // C2
  epic:      { labelVi: 'Sử thi',      hp: 15, atk: 2, groupSkillFromStage: 0 }, // C1
  legendary: { labelVi: 'Huyền thoại', hp: 25, atk: 3, groupSkillFromStage: 0 }, // C1
});

// ---------- 10 hệ (5.5) ----------
// hpPct/atkPct: nhân (1 + x). def/agi: cộng phẳng. critFlat: crit phẳng không bị triệt tiêu.
export const ELEMENTS = deepFreeze({
  metal: {
    labelVi: 'Kim', hpPct: 0, atkPct: 0.12, def: 0, agi: 0, critFlat: 0.08,
    critMultBase: 1.7,
    descVi: 'Crit gây sát thương mạnh hơn (hệ số gốc ×1.7 thay ×1.4).',
  },
  wood: {
    labelVi: 'Mộc', hpPct: 0.13, atkPct: 0, def: 0, agi: 0, critFlat: 0,
    healOnCorrectPct: 0.01,
    descVi: 'Hồi 1% HP tối đa mỗi câu đúng.',
  },
  water: {
    labelVi: 'Thủy', hpPct: 0.12, atkPct: 0, def: 0, agi: 6, critFlat: 0,
    healOnDodgePct: 0.05,
    descVi: 'Hồi 5% HP tối đa mỗi lần né.',
  },
  fire: {
    labelVi: 'Hỏa', hpPct: 0, atkPct: 0.11, def: 0, agi: 0, critFlat: 0.03,
    burnPct: 0.01, burnTurns: 2,
    descVi: 'Mỗi đòn trúng gây bỏng 1% HP tối đa của đối thủ mỗi lượt trong 2 lượt.',
  },
  earth: {
    labelVi: 'Thổ', hpPct: 0.05, atkPct: 0, def: 12, agi: 0, critFlat: 0,
    critBonusTakenFactor: 0.5,
    descVi: 'Giảm 50% phần sát thương cộng thêm khi bị crit.',
  },
  dark: {
    labelVi: 'Bóng tối', hpPct: 0, atkPct: 0.08, def: 0, agi: 9, critFlat: 0.06,
    lifestealPct: 0.10,
    descVi: 'Hút 10% sát thương gây ra.',
  },
  light: {
    labelVi: 'Ánh sáng', hpPct: 0.03, atkPct: 0, def: 4, agi: 0, critFlat: 0,
    shieldHits: 1,
    descVi: 'Lá chắn chặn đòn trúng đầu tiên.',
  },
  neutral: {
    labelVi: 'Vô', hpPct: 0.13, atkPct: 0.04, def: 4, agi: 3, critFlat: 0,
    descVi: 'Không khắc, không bị khắc.',
  },
  wind: {
    labelVi: 'Phong', hpPct: 0.03, atkPct: 0, def: 0, agi: 14, critFlat: 0.08,
    extraFastAnswers: 2,
    descVi: 'Thêm 2 câu đúng được tính là trả lời nhanh.',
  },
  thunder: {
    labelVi: 'Lôi', hpPct: 0, atkPct: 0.07, def: 0, agi: 5, critFlat: 0.15,
    stunOnCrit: true,
    descVi: 'Crit gây choáng: đối thủ không crit được ở đòn kế tiếp của họ.',
  },
});

// ---------- Vòng khắc (5.4) ----------
// attacker → danh sách hệ mà attacker khắc.
export const COUNTERS = deepFreeze({
  metal: ['wood'],
  wood: ['earth'],
  earth: ['water'],
  water: ['fire'],
  fire: ['metal'],
  light: ['dark'],
  dark: ['light'],
  wind: ['thunder'],
  thunder: ['wind'],
  neutral: [],
});

export const COUNTER_MULT = deepFreeze({ strong: 1.2, weak: 0.8, normal: 1 });

// ---------- 7 nhóm & kỹ năng nhóm (5.6) — cùng nhóm cùng giá trị ----------
export const GROUPS = deepFreeze({
  farm:   { labelVi: 'Nông trại', skill: 'wellFed' },
  herb:   { labelVi: 'Thảo mộc',  skill: 'deepRoots' },
  hunter: { labelVi: 'Thú săn',   skill: 'huntersInstinct' },
  sea:    { labelVi: 'Biển',      skill: 'waveRider' },
  sky:    { labelVi: 'Bầu trời',  skill: 'highGround' },
  dragon: { labelVi: 'Rồng',      skill: 'dragonBlood' },
  spirit: { labelVi: 'Linh thể',  skill: 'spiritAura' },
});

export const GROUP_SKILLS = deepFreeze({
  wellFed: {
    labelVi: 'No đủ', streakMin: 3, healPct: 0.02,
    descVi: 'Từ câu đúng thứ 3 liên tiếp trở đi, mỗi câu đúng hồi 2% HP tối đa.',
  },
  deepRoots: {
    labelVi: 'Bám rễ', hpThreshold: 0.5, damageReduction: 0.30,
    descVi: 'Khi HP dưới 50%, giảm 30% sát thương nhận.',
  },
  huntersInstinct: {
    labelVi: 'Bản năng săn', streakMin: 3, atkBonusPct: 0.10,
    descVi: 'Sau chuỗi 3 câu đúng liên tiếp, +10% Tấn công đến hết trận.',
  },
  waveRider: {
    labelVi: 'Lướt sóng', dodgeFlat: 0.03, critAfterDodge: true,
    descVi: '+3% né; né được thì câu đúng kế tiếp chắc chắn crit.',
  },
  highGround: {
    labelVi: 'Tầm cao', defIgnorePct: 0.20,
    descVi: 'Đòn đánh bỏ qua 20% phòng thủ của đối thủ.',
  },
  dragonBlood: {
    labelVi: 'Long huyết', critMultBonus: 0.1, effectMultOnCrit: 2,
    descVi: 'Hệ số crit +0.1; đòn crit làm hiệu ứng hệ (bỏng, hồi, hút…) mạnh gấp đôi.',
  },
  spiritAura: {
    labelVi: 'Linh khí', immunities: 1, damageReduction: 0.04,
    descVi: 'Miễn hiệu ứng xấu đầu tiên (bỏng, choáng); giảm 4% sát thương nhận.',
  },
});

// ---------- Chiến đấu (5.1, 5.3) ----------
export const BATTLE = deepFreeze({
  // Luật Đấu trường / Bản sao số: tối đa 15 câu; hết 15 câu cả 2 còn máu → tính % HP còn lại
  DUEL_QUESTIONS: 15,
  // Luật KO: 1 bên hết máu (HP <= 0) → kết thúc trận ngay
  STOP_AT_ZERO: true,
  // 5.1 — ghép trận chênh tối đa 1 cấp tiến hoá.
  MATCH_MAX_STAGE_DIFF: 1,
  // 5.3 — trả lời nhanh (< 3 giây) luôn crit.
  FAST_ANSWER_MS: 3000,
  // 5.3 — mỗi điểm chênh AGI = 0.5% né/crit.
  AGI_DIFF_FACTOR: 0.005,
});

// ---------- Hệ, nhóm, điều kiện tiến hoá từng pet (3.3, 5.7) ----------
// evolveReq: [Nghe, Nói, Đọc, Viết] để lên C4 / C5.
// Độ hiếm KHÔNG lặp ở đây — lấy từ PET_REGISTRY[id].rarity (src/data/pets.js).
export const PET_BATTLE_DATA = deepFreeze({
  cowdi:    { element: 'neutral', group: 'farm', rarity: 'starter',   evolveReq: { c4: [250, 60, 150, 60],  c5: [600, 150, 400, 150] } },
  bamboo:   { element: 'neutral', group: 'farm', rarity: 'epic',   evolveReq: { c4: [250, 60, 150, 60],  c5: [600, 150, 400, 150] } },
  bun:      { element: 'metal',   group: 'farm', rarity: 'epic',   evolveReq: { c4: [150, 250, 60, 60],  c5: [400, 600, 150, 150] } },
  paddy:    { element: 'wood',    group: 'herb', rarity: 'common',   evolveReq: { c4: [250, 60, 150, 60],  c5: [600, 150, 400, 150] } },
  sprout:   { element: 'wood',    group: 'herb', rarity: 'rare',   evolveReq: { c4: [150, 60, 60, 250],  c5: [400, 150, 150, 600] } },
  mushroom: { element: 'earth',   group: 'herb', rarity: 'rare',   evolveReq: { c4: [150, 60, 250, 60],  c5: [400, 150, 600, 150] } },
  radish:   { element: 'earth',   group: 'herb', rarity: 'rare',   evolveReq: { c4: [150, 60, 250, 60],  c5: [400, 150, 600, 150] } },
  ginseng:  { element: 'earth',   group: 'herb', rarity: 'epic',   evolveReq: { c4: [250, 60, 150, 60],  c5: [600, 150, 400, 150] } },
  foxie:    { element: 'fire',    group: 'hunter', rarity: 'common', evolveReq: { c4: [60, 250, 60, 150],  c5: [150, 600, 150, 400] } },
  leo:      { element: 'metal',   group: 'hunter', rarity: 'epic', evolveReq: { c4: [150, 250, 60, 60],  c5: [400, 600, 150, 150] } },
  shadow:   { element: 'dark',    group: 'hunter', rarity: 'epic', evolveReq: { c4: [60, 150, 60, 250],  c5: [150, 400, 150, 600] } },
  pingu:    { element: 'water',   group: 'sea', rarity: 'common',    evolveReq: { c4: [150, 60, 60, 250],  c5: [400, 150, 150, 600] } },
  leafy:    { element: 'wood',    group: 'sea', rarity: 'common',    evolveReq: { c4: [150, 60, 250, 60],  c5: [400, 150, 600, 150] } },
  flippy:   { element: 'water',   group: 'sea', rarity: 'rare',    evolveReq: { c4: [250, 60, 60, 150],  c5: [600, 150, 150, 400] } },
  mimi:     { element: 'wind',    group: 'sky', rarity: 'rare',    evolveReq: { c4: [60, 60, 150, 250],  c5: [150, 150, 400, 600] } },
  owlbert:  { element: 'wind',    group: 'sky', rarity: 'rare',    evolveReq: { c4: [60, 60, 250, 150],  c5: [150, 150, 600, 400] } },
  storm:    { element: 'thunder', group: 'sky', rarity: 'epic',    evolveReq: { c4: [60, 150, 60, 250],  c5: [150, 400, 150, 600] } },
  sparky:   { element: 'fire',    group: 'dragon', rarity: 'rare', evolveReq: { c4: [60, 250, 60, 150],  c5: [150, 600, 150, 400] } },
  draco:    { element: 'fire',    group: 'dragon', rarity: 'legendary', evolveReq: { c4: [150, 250, 60, 60],  c5: [400, 600, 150, 150] } },
  pumpkin:       { element: 'dark',    group: 'spirit', rarity: 'event', evolveReq: { c4: [60, 60, 150, 250],  c5: [150, 150, 400, 600] } },
  monk:          { element: 'light',   group: 'spirit', rarity: 'event', evolveReq: { c4: [150, 60, 250, 60],  c5: [400, 150, 600, 150] } },
  prisma:        { element: 'light',   group: 'spirit', rarity: 'legendary', evolveReq: { c4: [250, 60, 150, 60],  c5: [600, 150, 400, 150] } },
  bamboo_spirit: { element: 'wood',    group: 'spirit', rarity: 'epic', evolveReq: { c4: [150, 250, 60, 60],  c5: [400, 600, 150, 150] } },
});

// Gợi ý 4.3 — power score cho leaderboard (Phase 2 mới dùng).
export const POWER_SCORE = deepFreeze({ hpDiv: 10, atkMul: 1, defDiv: 2, agiDiv: 2 });

// ============================================================
// HỆ THỐNG ĐẤU TRƯỜNG V2 (GĐ5 · D4, D15, D16, D17)
// ============================================================

export const TRIGGER_TYPES = deepFreeze({
  energy_full:  { priority: 1, labelVi: 'Tuyệt kỹ!', defaultVal: 5 },
  low_hp:       { priority: 2, labelVi: 'Cứu nguy!', defaultVal: 0.30 },
  combo_streak: { priority: 3, labelVi: '3 câu liên tiếp!', defaultVal: 3 },
  skill_match:  { priority: 4, labelVi: 'Đúng sở trường!', defaultVal: 1 },
  fast_answer:  { priority: 5, labelVi: 'Nhanh như chớp!', defaultVal: 5000 },
});

export const TRIGGER_PRIORITY_ORDER = deepFreeze([
  'energy_full',
  'low_hp',
  'combo_streak',
  'skill_match',
  'fast_answer',
]);

export const ARENA_CONFIG = deepFreeze({
  // Vé đấu (D4)
  TICKETS: {
    ENFORCE_TICKETS: false, // Tạm tắt phần vé; đổi thành true để mở lại
    DAILY_FREE: 3,
    PER_NEW_LESSON: 2,
    PER_UNIT_100: 3,
    MAX_CAP: 15,
  },
  // Bậc xếp hạng LP (D15)
  TIERS: {
    bronze:   { key: 'bronze',   labelVi: 'Đồng',      minLp: 0,    icon: '🥉', canLoseLp: false },
    silver:   { key: 'silver',   labelVi: 'Bạc',       minLp: 200,  icon: '🥈', canLoseLp: true },
    gold:     { key: 'gold',     labelVi: 'Vàng',      minLp: 500,  icon: '🥇', canLoseLp: true },
    platinum: { key: 'platinum', labelVi: 'Bạch kim',  minLp: 900,  icon: '💠', canLoseLp: true },
    diamond:  { key: 'diamond',  labelVi: 'Kim cương', minLp: 1400, icon: '💎', canLoseLp: true },
    master:   { key: 'master',   labelVi: 'Cao thủ',   minLp: 2000, icon: '👑', canLoseLp: true },
  },
  // Điểm LP trận xếp hạng
  LP: {
    WIN: 20,
    DRAW: 5,
    LOSS: -12,
    BOT_RATIO: 0.5, // Đối thủ luyện tập AI tính 50% LP (+10 / +2 / -6)
  },
  // Thưởng Sữa mỗi trận có vé (qua ledger): +2 Sữa / câu đúng, thắng cộng thêm bonus (thua không cộng thêm)
  REWARD_MILK: {
    PER_CORRECT: 2,
    WIN: 8,
    DRAW: 0,
    LOSS: 0,
  },
  REWARD_MILK_BOT: {
    PER_CORRECT: 2,
    WIN: 4,
    DRAW: 0,
    LOSS: 0,
  },
  // Thời gian chờ tìm người chơi thực trước khi ghép Ghost Bot (ms)
  MATCHMAKING_WAIT_MS: 15000,
  // Rương tuần theo số trận thắng có vé
  WEEKLY_CHESTS: {
    bronze: { id: 'bronze', winsRequired: 5,  labelVi: 'Rương Đồng',  rewardMilk: 30,  rewardGem: 0, rewardStoneShards: 0 },
    silver: { id: 'silver', winsRequired: 15, labelVi: 'Rương Bạc',   rewardMilk: 60,  rewardGem: 1, rewardStoneShards: 0 },
    gold:   { id: 'gold',   winsRequired: 30, labelVi: 'Rương Vàng',  rewardMilk: 100, rewardGem: 2, rewardStoneShards: 2 },
  },
  // Chống lạm dụng
  MAX_DAILY_REWARDED_MATCHES_PER_OPPONENT: 2,
  ENFORCE_DAILY_OPPONENT_LIMIT: true, // Đã mở lại giới hạn 2 trận/ngày với cùng đối thủ
  // Chống gian lận cặp đấu thật (xem server/utils/arena-anti-abuse.js)
  ANTI_ABUSE: {
    PAIR_COOLDOWN_MS: 10 * 60 * 1000, // 10 phút mới ghép ngẫu nhiên lại cùng 1 cặp
    PAIR_MAX_REWARDED_PER_DAY: 2,     // tối đa 2 trận có thưởng/ngày/cặp (2 chiều)
    PAIR_MAX_REWARDED_PER_WEEK: 6,    // tối đa 6 trận có thưởng/tuần/cặp
    SECOND_MATCH_RATIO: 0.5,          // trận có thưởng thứ 2 trong ngày: 50% LP & Sữa
    MIN_OPP_ANSWERED: 5,              // thắng chỉ có thưởng khi đối thủ trả lời ≥5 câu...
    MIN_OPP_CORRECT: 3,               // ...hoặc đúng ≥3 câu
    NEW_ACCOUNT_MIN_DAYS: 3,          // tài khoản < 3 ngày...
    NEW_ACCOUNT_MIN_LESSONS: 3,       // ...hoặc < 3 bài học: thắng chỉ tính như thắng bot
    NEW_ACCOUNT_RATIO: 0.5,
    SUSPICIOUS_MIN_MATCHES_PER_WEEK: 10, // admin: cặp >10 trận/tuần...
    SUSPICIOUS_WIN_SKEW: 0.8,            // ...và 1 bên thắng ≥80% → nghi vấn
  },
  // Cỏ ba lá
  CLOVER: {
    MAX_DAILY_GIVE: 5,
    MILK_PER_CLOVER: 5,
    MAX_DAILY_RECEIVE_MILK: 50,
  },
  // Mùa giải
  SEASON_DURATION_WEEKS: 4,
  // Ngưỡng kích hoạt kỹ năng pet trigger 'fast_answer' (<= 5s); khác với BATTLE.FAST_ANSWER_MS (< 3s) cho đòn Crit
  FAST_ANSWER_TRIGGER_MS: 5000, // <= 5s
  COMBO_STREAK_TRIGGER: 3,      // 3 câu đúng liên tiếp
  LOW_HP_TRIGGER_RATIO: 0.30,   // <= 30% HP
  ENERGY_FULL_TRIGGER: 5,       // 5 câu đúng
  // Trần thưởng Sữa chế độ Luyện tập / Mini Games (D21)
  PRACTICE_DAILY_MILK_CAP: 120,
  // Tỉ lệ câu đúng của Bot theo bậc (D19, AR-02)
  BOT_ACCURACY_BY_TIER: {
    bronze:   0.60,
    silver:   0.65,
    gold:     0.70,
    platinum: 0.75,
    diamond:  0.80,
    master:   0.85,
  },
  // Ẩn UI Ghép cặp cũ trên /duel (không xoá code/route/socket để có thể bật lại khi cần)
  SHOW_MATCHMAKING_UI: false,
  // Bảng Đấu Bản sao số 3 Đối thủ (kiểu OMG3Q — PROC-ARENA-CHALLENGE-BOARD v1.0)
  CHALLENGE_BOARD: {
    SOURCE: 'database',             // 'database': lấy 3 đối thủ ngẫu nhiên từ CSDL (bù AI nếu thiếu); 'digital_twin_ai': 100% AI
    SLOTS: 3,
    DAILY_REFRESH_LIMIT: 5,         // Tối đa 5 lượt làm mới tích trữ
    REFRESH_REGEN_MINUTES: 30,      // Tự hồi +1 lượt làm mới mỗi 30 phút
    LP_WINDOW: 150,
    LP_WINDOW_FALLBACK: 300,
    MAX_STAGE_DIFF: 1,
    CANDIDATE_POOL_LIMIT: 60,
    AUTO_REFRESH_AFTER_MATCH: true, // Q2: Đấu xong tự làm mới miễn phí, không trừ 5 lượt/ngày
    REWARD_MODE: 'bot',             // Q1: 'bot' (50%) hoặc 'ranked' (100%)
  },
  // Đánh Boss Nguyên tố theo Mốc Sát thương 30% / 60% / 100% (Cách B — 0 vé · 0 LP)
  BOSS: {
    DAILY_SCHEDULE: [
      { dayOfWeek: 0, bossId: 'boss_sun_light',   speciesId: 'prisma', element: 'light',   counterElement: 'dark',    nameVi: 'Prisma Tinh Tú' },
      { dayOfWeek: 1, bossId: 'boss_mon_fire',    speciesId: 'draco',  element: 'fire',    counterElement: 'water',   nameVi: 'Draco Bạo Lửa' },
      { dayOfWeek: 2, bossId: 'boss_tue_water',   speciesId: 'flippy', element: 'water',   counterElement: 'earth',   nameVi: 'Flippy Đại Dương' },
      { dayOfWeek: 3, bossId: 'boss_wed_wood',    speciesId: 'leafy',  element: 'wood',    counterElement: 'metal',   nameVi: 'Leafy Cổ Thụ' },
      { dayOfWeek: 4, bossId: 'boss_thu_metal',   speciesId: 'leo',    element: 'metal',   counterElement: 'fire',    nameVi: 'Leo Hoàng Kim' },
      { dayOfWeek: 5, bossId: 'boss_fri_thunder', speciesId: 'storm',  element: 'thunder', counterElement: 'wind',    nameVi: 'Storm Lôi Thần' },
      { dayOfWeek: 6, bossId: 'boss_sat_dark',    speciesId: 'shadow', element: 'dark',    counterElement: 'light',   nameVi: 'Shadow Hắc Ám' },
    ],
    TIERS: {
      normal: {
        id: 'normal',
        labelVi: 'Thường',
        badgeIcon: '🟢',
        recommendedVi: 'Người mới (pet C1–C2)',
        evolution: 1,
        maxHp: 160,
        accuracy: 0.55,
        milestones: [
          { pct: 30,  milk: 5,  shards: 0 },
          { pct: 60,  milk: 10, shards: 0 },
          { pct: 100, milk: 15, shards: 0 },
        ],
      },
      elite: {
        id: 'elite',
        labelVi: 'Tinh Anh',
        badgeIcon: '🟠',
        recommendedVi: 'Trung bình (pet C3–C4)',
        evolution: 3,
        maxHp: 300,
        accuracy: 0.70,
        milestones: [
          { pct: 30,  milk: 10, shards: 0 },
          { pct: 60,  milk: 18, shards: 0 },
          { pct: 100, milk: 25, shards: 1 },
        ],
      },
      legendary: {
        id: 'legendary',
        labelVi: 'Huyền Thoại',
        badgeIcon: '🔴',
        recommendedVi: 'Cao thủ (pet C4–C5)',
        evolution: 4,
        maxHp: 460,
        accuracy: 0.82,
        milestones: [
          { pct: 30,  milk: 15, shards: 0 },
          { pct: 60,  milk: 25, shards: 1 },
          { pct: 100, milk: 40, shards: 2 },
        ],
      },
    },
    EXHAUSTED_DAMAGE_MULT: 0.70,
    STOP_ON_BOSS_DEFEAT: true,
    STOP_ON_PLAYER_DEFEAT: true,
    MAX_DAILY_MILK: 40,
    MAX_DAILY_SHARDS: 2,
  },
});

/**
 * Kiểm tra có đang bật luật trừ/yêu cầu vé Đấu trường hay không.
 */
export function ticketsEnforced() {
  return ARENA_CONFIG.TICKETS?.ENFORCE_TICKETS === true;
}

// Kỹ năng kích hoạt tự động theo 5 loại trigger (v0.2) cho 23 pet
export const PET_SKILLS = deepFreeze({
  cowdi: {
    id: 'milk_boost',
    nameVi: 'Sữa Tươi Tăng Lực',
    labelVi: '3 câu liên tiếp!',
    descVi: 'Hồi 15% HP tối đa sau khi trả lời đúng 3 câu liên tiếp.',
    effectType: 'heal',
    effectVal: 0.15,
    activation: {
      trigger: 'combo_streak',
      value: 3,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  bamboo: {
    id: 'bamboo_strike',
    nameVi: 'Trúc Diệp Liên Hoàn',
    labelVi: '3 câu liên tiếp!',
    descVi: 'Gây thêm sát thương bằng 25% Tấn công sau khi đạt chuỗi 3 câu đúng.',
    effectType: 'damage',
    effectVal: 0.25,
    activation: {
      trigger: 'combo_streak',
      value: 3,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  bun: {
    id: 'steamed_shield',
    nameVi: 'Hấp Hơi Nóng Hổi',
    labelVi: '3 câu liên tiếp!',
    descVi: 'Hồi 12% HP và tăng phòng thủ sau 3 câu đúng liên tiếp.',
    effectType: 'heal',
    effectVal: 0.12,
    activation: {
      trigger: 'combo_streak',
      value: 3,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  paddy: {
    id: 'golden_song',
    nameVi: 'Lúa Vàng Thính Giác',
    labelVi: 'Đúng sở trường!',
    descVi: 'Hồi 15% HP khi trả lời đúng câu hỏi kỹ năng Nghe.',
    effectType: 'heal',
    effectVal: 0.15,
    specialty: 'listening',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  sprout: {
    id: 'creative_bud',
    nameVi: 'Mầm Xanh Bút Lực',
    labelVi: 'Đúng sở trường!',
    descVi: 'Gây thêm 20% sát thương khi trả lời đúng câu hỏi kỹ năng Viết.',
    effectType: 'damage',
    effectVal: 0.20,
    specialty: 'writing',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  mushroom: {
    id: 'survival_spore',
    nameVi: 'Bào Tử Sinh Tồn',
    labelVi: 'Cứu nguy!',
    descVi: 'Khi HP dưới 30%, lập tức hồi 25% HP tối đa (1 lần/trận).',
    effectType: 'heal',
    effectVal: 0.25,
    activation: {
      trigger: 'low_hp',
      value: 0.30,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  radish: {
    id: 'deep_root_revive',
    nameVi: 'Củ Trắng Bám Rễ',
    labelVi: 'Cứu nguy!',
    descVi: 'Khi HP dưới 30%, nhận lá chắn chặn 1 đòn và hồi 15% HP (1 lần/trận).',
    effectType: 'heal_shield',
    effectVal: 0.15,
    activation: {
      trigger: 'low_hp',
      value: 0.30,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  ginseng: {
    id: 'millennium_energy',
    nameVi: 'Nhân Sâm Ngàn Năm',
    labelVi: 'Tuyệt kỹ!',
    descVi: 'Khi đầy năng lượng, giải phóng dược lực hồi 35% HP tối đa.',
    effectType: 'heal',
    effectVal: 0.35,
    activation: {
      trigger: 'energy_full',
      value: 5,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  foxie: {
    id: 'swift_flame',
    nameVi: 'Hỏa Tốc Chi Kích',
    labelVi: 'Nhanh như chớp!',
    descVi: 'Trả lời đúng trong 5 giây đầu gây thêm 25% sát thương Hỏa.',
    effectType: 'damage',
    effectVal: 0.25,
    activation: {
      trigger: 'fast_answer',
      value: 5000,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  leo: {
    id: 'roaring_pride',
    nameVi: 'Hùng Âm Vương Giả',
    labelVi: 'Đúng sở trường!',
    descVi: 'Gây thêm 30% sát thương khi trả lời đúng câu hỏi kỹ năng Nói.',
    effectType: 'damage',
    effectVal: 0.30,
    specialty: 'speaking',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  shadow: {
    id: 'night_strike',
    nameVi: 'Ám Dạ Đột Kích',
    labelVi: 'Nhanh như chớp!',
    descVi: 'Trả lời đúng nhanh dưới 5 giây gây thêm 20% sát thương và hút 15% lượng đó.',
    effectType: 'damage_lifesteal',
    effectVal: 0.20,
    activation: {
      trigger: 'fast_answer',
      value: 5000,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  pingu: {
    id: 'glacial_barrier',
    nameVi: 'Khiên Băng Cứu Nguy',
    labelVi: 'Cứu nguy!',
    descVi: 'Khi HP dưới 30%, dựng khiên băng hồi 20% HP và tăng 1 lá chắn (1 lần/trận).',
    effectType: 'heal_shield',
    effectVal: 0.20,
    activation: {
      trigger: 'low_hp',
      value: 0.30,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  leafy: {
    id: 'ancient_shell',
    nameVi: 'Mai Rùa Thảo Mộc',
    labelVi: 'Đúng sở trường!',
    descVi: 'Hồi 15% HP khi trả lời đúng câu hỏi kỹ năng Đọc.',
    effectType: 'heal',
    effectVal: 0.15,
    specialty: 'reading',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  flippy: {
    id: 'tidal_surge',
    nameVi: 'Sóng Biển Dâng Trào',
    labelVi: '3 câu liên tiếp!',
    descVi: 'Đạt chuỗi 3 câu đúng phóng sóng ngầm gây thêm 25% sát thương Thủy.',
    effectType: 'damage',
    effectVal: 0.25,
    activation: {
      trigger: 'combo_streak',
      value: 3,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  mimi: {
    id: 'gale_edge',
    nameVi: 'Gió Lốc Thần Tốc',
    labelVi: 'Nhanh như chớp!',
    descVi: 'Trả lời nhanh trong 5 giây đầu phóng lưỡi dao gió gây thêm 25% sát thương.',
    effectType: 'damage',
    effectVal: 0.25,
    activation: {
      trigger: 'fast_answer',
      value: 5000,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  owlbert: {
    id: 'wise_gaze',
    nameVi: 'Đôi Mắt Trí Tuệ',
    labelVi: 'Đúng sở trường!',
    descVi: 'Gây thêm 30% sát thương khi trả lời đúng câu hỏi kỹ năng Đọc.',
    effectType: 'damage',
    effectVal: 0.30,
    specialty: 'reading',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  storm: {
    id: 'thunder_surge',
    nameVi: 'Sấm Chớp Giáng Trần',
    labelVi: 'Nhanh như chớp!',
    descVi: 'Trả lời đúng nhanh dưới 5 giây gây thêm 25% sát thương Lôi.',
    effectType: 'damage',
    effectVal: 0.25,
    activation: {
      trigger: 'fast_answer',
      value: 5000,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  sparky: {
    id: 'dragon_spark',
    nameVi: 'Hỏa Long Tinh Hoa',
    labelVi: '3 câu liên tiếp!',
    descVi: 'Đạt chuỗi 3 câu đúng phun lửa rồng gây thêm 30% sát thương Hỏa.',
    effectType: 'damage',
    effectVal: 0.30,
    activation: {
      trigger: 'combo_streak',
      value: 3,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
  draco: {
    id: 'ancient_dragon_breath',
    nameVi: 'Hơi Thở Cổ Long',
    labelVi: 'Tuyệt kỹ!',
    descVi: 'Khi đầy 5 năng lượng, thi triển tuyệt kỹ gây 50% sát thương bộc phá (1 lần/trận).',
    effectType: 'damage',
    effectVal: 0.50,
    activation: {
      trigger: 'energy_full',
      value: 5,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  pumpkin: {
    id: 'spectral_fest',
    nameVi: 'Lễ Hội Ma Quái',
    labelVi: 'Tuyệt kỹ!',
    descVi: 'Khi đầy năng lượng, tung lửa ma thuật gây 45% sát thương và gây bỏng đối thủ.',
    effectType: 'damage',
    effectVal: 0.45,
    activation: {
      trigger: 'energy_full',
      value: 5,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  monk: {
    id: 'enlightened_light',
    nameVi: 'Ánh Sáng Giác Ngộ',
    labelVi: 'Cứu nguy!',
    descVi: 'Khi HP dưới 30%, tỏa hào quang hồi 25% HP và tạo 1 lá chắn chặn đòn.',
    effectType: 'heal_shield',
    effectVal: 0.25,
    activation: {
      trigger: 'low_hp',
      value: 0.30,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  prisma: {
    id: 'rainbow_aurora',
    nameVi: 'Cầu Vồng Tinh Tú',
    labelVi: 'Tuyệt kỹ!',
    descVi: 'Khi đầy năng lượng, triệu hồi cầu vồng hồi 30% HP và gây 30% sát thương ánh sáng.',
    effectType: 'heal_damage',
    effectVal: 0.30,
    activation: {
      trigger: 'energy_full',
      value: 5,
      cooldown_turns: 0,
      uses_per_battle: 1,
      min_stage: 'baby',
    },
  },
  bamboo_spirit: {
    id: 'spirit_resonance',
    nameVi: 'Linh Trúc Tâm Giao',
    labelVi: 'Đúng sở trường!',
    descVi: 'Gây thêm 25% sát thương và hồi 10% HP khi trả lời đúng kỹ năng Nói.',
    effectType: 'damage_heal',
    effectVal: 0.25,
    specialty: 'speaking',
    activation: {
      trigger: 'skill_match',
      value: 1,
      cooldown_turns: 2,
      uses_per_battle: null,
      min_stage: 'baby',
    },
  },
});

// ---------- Gacha & Quay khởi đầu (GĐ6–GĐ7 · D5, D6, D7) ----------
export const GACHA_CONFIG = deepFreeze({
  TICKET_PRICE_GEM: 50,         // 50 Gem / vé (Quay 10 = 10 vé = 500 Gem, không giảm giá)
  HAS_PITY: true,               // Có bảo hiểm (thay D5 cũ)
  PITY: {
    LIMITED_HARD: 60,           // Lượt thứ 60 kể từ lần trúng Giới hạn gần nhất chắc chắn ra Giới hạn
    EPIC_PLUS_EVERY: 10,        // Cứ 10 lượt chưa ra Sử thi+ thì lượt thứ 10 chắc chắn Sử thi hoặc Giới hạn (8:3)
    CARRY_OVER_BANNER: true,    // Bộ đếm giữ nguyên khi đổi banner
  },
  MULTI_PULL_COUNT: 10,         // Quay 10 tốn 10 vé, không giảm giá
  EFFECTIVE_RATES: {            // Tỉ lệ thực tế tính cả bảo hiểm (mô phỏng 1 000 000 lượt)
    common: 0.6314,
    rare: 0.2073,
    epic: 0.1155,
    limited: 0.0458,
    epicPlus: 0.1613,
    sampleSize: 1000000,
  },
  HISTORY_LIMIT: 100,           // Lưu tối đa 100 lượt/user
  DUPLICATE_EPIC_GEM: 10,       // Trùng bậc Sử thi -> +10 Gem
  DUPLICATE_COMMON_MILK: 600,   // Trùng đồ Hiếm khi đã đủ hết -> 600 Sữa
  FIRST_FRIEND_SCARF_ID: 'first_friend_scarf',
  FIRST_FRIEND_SCARF_NAME: 'Khăn Bạn Đầu Tiên',

  // Tỉ lệ bể Gacha thường (D5: 67 / 22 / 8 / 3)
  STANDARD_RATES: [
    { tier: 'common',  label: 'Thường',   rate: 0.67, color: '#64748b' },
    { tier: 'rare',    label: 'Hiếm',     rate: 0.22, color: '#0ea5e9' },
    { tier: 'epic',    label: 'Sử thi',   rate: 0.08, color: '#8b5cf6' },
    { tier: 'limited', label: 'Giới hạn', rate: 0.03, color: '#f59e0b' },
  ],

  // Tỉ lệ quay Pet khởi đầu qua thiệp mời (D7: 50 / 30 / 13 / 5 / 2, trừ Cowdi)
  STARTER_POOL_RATES: [
    { rarity: 'common',    label: 'Thường',      rate: 0.50, color: '#64748b' },
    { rarity: 'rare',      label: 'Hiếm',        rate: 0.30, color: '#0ea5e9' },
    { rarity: 'epic',      label: 'Sử thi',      rate: 0.13, color: '#8b5cf6' },
    { rarity: 'event',     label: 'Sự kiện',     rate: 0.05, color: '#ec4899' },
    { rarity: 'legendary', label: 'Huyền thoại', rate: 0.02, color: '#f59e0b' },
  ],

  // Danh sách pet chưa đủ 5/5 hình (bị loại khỏi mọi bể quay cho tới khi bổ sung đủ ảnh)
  INCOMPLETE_IMAGE_PETS: ['mushroom', 'bun'],

  // GĐ7: Thẻ tặng pet (D6) & nguồn vé miễn phí & Banner 3 tuần
  GIFT_CARD_EXPIRY_DAYS: 60,        // Thẻ chưa tặng hết hạn sau 60 ngày -> +10 Gem
  GIFT_CARD_EXPIRED_GEM: 10,        // +10 Gem khi thẻ hết hạn
  GIFT_CARD_MONTHLY_SEND_LIMIT: 3,  // Tối đa 3 thẻ tặng/tháng dương lịch
  GIFT_CARD_INVITE_EXPIRY_DAYS: 7,  // Link mời mang thẻ hết hạn sau 7 ngày -> trả thẻ về held

  WEEKLY_QUEST_NEW_LESSONS: 5,      // Hoàn thành 5 bài mới/tuần -> +1 vé gacha
  WEEKLY_QUEST_GACHA_TICKET: 1,
  PATH_COMPLETE_GACHA_TICKET: 3,    // Hoàn thành 1 lộ trình -> +3 vé gacha

  BANNER_DURATION_DAYS: 21,         // Mỗi banner kéo dài 3 tuần (21 ngày)
  BANNER_EVENT_LESSONS: 15,         // Nhiệm vụ sự kiện 15 bài mới trong thời gian banner
  COWDI_RECOVERY_LESSONS: 15,       // Nhiệm vụ sự kiện 15 bài lấy lại Cowdi (nếu chưa có Cowdi)
  ACTIVE_BANNER: {
    id: 'season_0_preview',
    title: 'Mùa Khởi Hành',
    limitedSpeciesId: null,         // Chờ chốt Pet giới hạn đầu tiên (tên, hệ, nhóm, 8 mức, 5 ảnh)
    featuredEpicSpeciesIds: ['leo', 'shadow'],
    startsAt: '2026-11-29T00:00:00+07:00',
    endsAt: '2026-12-20T23:59:59+07:00',
  },
});

/**
 * Kiểm tra pet đã đủ 5 hình (C1–C5) hay chưa.
 * - Nếu truyền object pet có `evolutions`: kiểm tra cả 5 cấp đều có `image` hợp lệ.
 * - Nếu chỉ có `speciesId`: đối chiếu với `GACHA_CONFIG.INCOMPLETE_IMAGE_PETS`.
 */
export function isPetImageComplete(petOrId) {
  if (!petOrId) return false;
  if (typeof petOrId === 'string') {
    return !GACHA_CONFIG.INCOMPLETE_IMAGE_PETS.includes(petOrId);
  }
  const id = petOrId.id || petOrId.speciesId;
  if (id && GACHA_CONFIG.INCOMPLETE_IMAGE_PETS.includes(id)) {
    // Cho phép nếu runtime (catalog động từ Admin) đã nạp đủ 5 ảnh
    const evos = petOrId.evolutions;
    return Array.isArray(evos) && evos.length === 5 && evos.every((e) => Boolean(e?.image));
  }
  if (Array.isArray(petOrId.evolutions)) {
    return petOrId.evolutions.length === 5 && petOrId.evolutions.every((e) => Boolean(e?.image));
  }
  return true;
}

// ---------- Mini Games: So tài với Bản sao bạn bè (Friend Copy) ----------
export const MINIGAME_COPY = deepFreeze({
  CEFR_WEIGHT: { A1: 1, A2: 1.5, B1: 2.25, B2: 3.4, C1: 5, C2: 7.5 },
  SMOOTHING: 10,
  PRESSURE: 2,                 // GAMMA — độ áp lực khi bạn bè học nhiều hơn
  P_MIN: 0.05,
  P_MAX: 0.95,
  SPEED_COUPLING: 1,
  NOISE: 0.3,
  SIM_RUNS: 300,
  RECENT_RUNS: 5,
  MIN_EVENT_GAP_MS: 300,
  MIN_WIN_DURATION_MS: 3000,
  MAX_EVENTS_PER_MATCH: 200,
  MAX_MATCH_DURATION_MS: 180000,
  START_RATE_WINDOW_MS: 5000,
  PROFILE_CACHE_TTL_MS: 600000,
  FRIEND_LIST_MAX: 100,
  // TODO: Sonny chỉnh lại tốc độ/tỉ lệ đúng mặc định theo telemetry thực tế từng game
  DEFAULTS: {
    'word-catch': { p: 0.72, t: 4200 },
    'sentence-puzzle': { p: 0.68, t: 9000 },
    'memory-match': { p: 0.62, t: 3800 },
    'spelling-bee': { p: 0.65, t: 7500 },
    'speed-match': { p: 0.76, t: 2500 },
    'word-scramble': { p: 0.68, t: 6000 },
  },
});



