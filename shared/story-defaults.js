// shared/story-defaults.js — Lớp dẫn nhập & thoại Boss mặc định theo vùng (STD-STORY-VOICE v2.0).
// Nguồn sự thật duy nhất của Boss vùng (pet_id, alt_pet_id) nằm tại REGIONS[region].boss trong shared/regions.js.

import { REGIONS } from './regions.js';

// Kịch bản thoại của Boss theo từng vùng (không khai báo lặp pet_id ở đây — đọc từ REGIONS[code].boss).
const REGION_BOSS_STORY = {
  BD: {
    lieVi: 'Hỏi lại là xấu hổ.',
    enterVi: 'Flippy đứng gật đầu trong sương, ai hỏi gì cũng đáp "Yes" cho qua.',
    freed: { vi: 'Flippy mỉm cười: "Chưa hiểu thì hỏi lại, có gì đâu mà ngại."', en: 'Could you say that again?' },
  },
  VS: {
    lieVi: 'Rừng cần im lặng mới bình yên.',
    enterVi: 'Linh Trúc mở miệng nhưng không thành tiếng. Cả rặng trúc đứng im.',
    freed: { vi: 'Linh Trúc cất tiếng nói. Rừng xanh sống lại nhờ tiếng gọi nhau.', en: 'Can you hear me?' },
  },
  RM: {
    lieVi: 'Phải lớn mới làm được.',
    enterVi: 'Sprout co mình trong sương: "Cháu còn nhỏ lắm, chưa làm được đâu."',
    freed: { vi: 'Sprout vươn cao đón nắng. Việc nhỏ mấy cũng là một khởi đầu.', en: 'I can do a little.' },
  },
  RT: {
    lieVi: 'Thủ lĩnh không được nói không biết.',
    enterVi: 'Leo đứng chắn lối mòn, không chịu nhận là đang lạc trong sương.',
    freed: { vi: 'Leo gật đầu điềm đạm: "Chưa biết thì nhận là chưa biết."', en: "I don't know yet." },
  },
  BS: {
    lieVi: 'Nói ra thì bị cười; viết thì an toàn.',
    enterVi: 'Pingu chỉ viết chữ lên cát rồi xoá đi, không dám cất tiếng.',
    freed: { vi: 'Pingu cất tiếng hát vang bên bờ sóng.', en: 'Let me try again.' },
  },
  CN: {
    lieVi: 'Nói chuyện là phải thắng.',
    enterVi: 'Foxie tranh phần hơn với mọi người. Cả dãy ghe im lặng.',
    freed: { vi: 'Foxie mỉm cười lắng nghe ý kiến của người đối diện.', en: 'What do you think?' },
  },
  TG: {
    lieVi: 'Đúng luật là đủ.',
    enterVi: 'Owlbert cầm cây bút đỏ gạch từng lỗi nhỏ. Cả tháp im phăng phắc.',
    freed: { vi: 'Owlbert gác bút đỏ xuống và lắng nghe ý người viết trước.', en: 'What do you mean?' },
  },
  CNS: {
    lieVi: 'Phải chuẩn bị thật kỹ mới được nói.',
    enterVi: 'Sparky đứng nhẩm quy tắc mãi trong sương, chưa dám mở lời.',
    freed: { vi: 'Sparky ngẩng cao đầu. Chỗ nào chưa đúng thì sửa dần.', en: 'Here I go!' },
  },
  DDL: {
    lieVi: 'Lễ của mình lạ, đừng kể.',
    enterVi: 'Pumpkin tắt đèn lồng, nép sau làn sương dưới chân đồi.',
    freed: { vi: 'Pumpkin thắp lại đèn lồng và kể chuyện lễ hội quê nhà.', en: 'In my country, we…' },
  },
  CBL: {
    lieVi: 'Giọng chuẩn mới đáng nghe.',
    enterVi: 'Draco đứng gác Cổng Biển Lớn, chỉ mở cổng cho giọng đọc thật chuẩn.',
    freed: { vi: 'Draco cúi đầu chào. Mọi giọng nói chân thành đều đáng quý.', en: 'Words are bridges.' },
  },
};

// Export tổng hợp đọc pet_id/alt_pet_id từ REGIONS[code].boss (tương thích ngược cho test/caller cũ).
export const REGION_BOSS = Object.fromEntries(
  Object.entries(REGIONS).map(([code, reg]) => [
    code,
    {
      pet_id: reg.boss.pet_id,
      alt_pet_id: reg.boss.alt_pet_id,
      pet: reg.boss.pet_id,
      alt: reg.boss.alt_pet_id,
      ...(REGION_BOSS_STORY[code] || {}),
    },
  ]),
);

// Thoại chung chuẩn STD-STORY-VOICE v2.0 (bảng B1). {boss} = tên Boss.
export const GENERIC_BOSS_LINES = {
  hit: [
    { vi: 'Đúng rồi. Sương quanh {boss} đã mỏng đi.' },
    { vi: 'Rất tốt. {boss} lùi lại một bước.' },
    { vi: 'Chính xác. Một mảng sương vừa tan.' },
  ],
  wrong: [
    { vi: 'Chưa đúng. Sương dày thêm một chút.' },
    { vi: 'Chưa đúng. Bạn hãy nhớ đáp án và làm tiếp câu sau.' },
  ],
  retreat: { vi: '{boss} lùi lại. Sương quanh đây tan thêm một khúc.' },
  fail: { vi: '{boss} vẫn đứng trong sương. Bạn hãy ôn lại rồi quay lại sau.' },
};

// Người dẫn & thoại mặc định theo unit đặc biệt của nhóm Luyện thi (STD-STORY-VOICE v2.0 không áp cho Luyện thi).
export const UNIT_NARRATOR = {
  'exam-pron': {
    by: 'storm',
    intro_vi: 'Storm dạy "giọng của gió": nghe kỹ từng âm, rồi nói theo nha!',
    dialogue: { speaker_id: 'storm', text_en: 'Listen to the wind!' },
    introVi: 'Storm dạy "giọng của gió": nghe kỹ từng âm, rồi nói theo nha!',
    introEn: 'Listen to the wind!',
  },
  'exam-intro': {
    by: 'ong_tu',
    intro_vi: '{ong_tu} chở {khoa} tới Cổng Biển Lớn. Bạn đi cùng {khoa.title} nha!',
    dialogue: { speaker_id: 'ong_tu', text_en: "Let's go to the gate!" },
    introVi: '{ong_tu} chở {khoa} tới Cổng Biển Lớn. Bạn đi cùng {khoa.title} nha!',
    introEn: "Let's go to the gate!",
  },
};

// Người dẫn mặc định của vùng: host đầu tiên KHÔNG trùng Boss vùng; vùng không có pet host → người chủ nhà.
export function defaultNarrator(region, regions, companionId) {
  const reg = regions?.[region];
  if (!reg) return 'ong_tu';
  const bossPetId = reg.boss?.pet_id;
  const host = (reg.hosts || []).find((h) => h !== bossPetId && h !== companionId)
            || (reg.hosts || []).find((h) => h !== bossPetId);
  return host || reg.humanHost || 'ong_tu';
}

// Boss vùng (C5), đổi sang alt_pet_id nếu trùng pet đồng hành.
export function regionBoss(region, companionId, bossName = null, bossDef = null) {
  const regBoss = bossDef || REGIONS[region]?.boss;
  const story = bossDef ? null : REGION_BOSS_STORY[region];
  if (!regBoss) return null;
  const petId = regBoss.pet_id === companionId ? regBoss.alt_pet_id : regBoss.pet_id;
  const name = bossName || petId;
  const fill = (o) => ({ ...o, vi: o.vi.replaceAll('{boss}', name) });
  const usingAlt = petId !== regBoss.pet_id;
  return {
    pet_id: petId,
    pet: petId,
    stage: 5,
    lieVi: story?.lieVi || '',
    lines: {
      enter: { vi: usingAlt ? `${name} đứng lặng im trong sương, chưa nói một lời.` : (story?.enterVi || `${name} xuất hiện trong làn sương.`) },
      hit: GENERIC_BOSS_LINES.hit.map(fill),
      wrong: GENERIC_BOSS_LINES.wrong.map(fill),
      retreat: fill(GENERIC_BOSS_LINES.retreat),
      fail: fill(GENERIC_BOSS_LINES.fail),
      freed: usingAlt ? { vi: `${name} bước ra khỏi sương và mỉm cười với bạn.` } : (story?.freed || { vi: `${name} mỉm cười với bạn.` }),
    },
  };
}

// Câu Mở ải mặc định theo giọng SGK v2.0 (giữ tên pet đồng hành cho test D4).
export function defaultOpenIntro({ unitId, regionName, companionName, speakerId = 'ong_tu' }) {
  const u = UNIT_NARRATOR[unitId];
  if (u) {
    return {
      intro_vi: u.intro_vi,
      dialogue: { speaker_id: u.dialogue.speaker_id, text_en: u.dialogue.text_en },
      by: u.by,
      vi: u.intro_vi,
      en: u.dialogue.text_en,
    };
  }
  const intro_vi = `Sương Câm đang phủ kín ${regionName}. Bạn hãy cùng ${companionName} tìm lại từng chữ cái.`;
  const text_en = "Let's learn together!";
  return {
    intro_vi,
    dialogue: { speaker_id: speakerId, text_en },
    by: speakerId,
    vi: intro_vi,
    en: text_en,
  };
}
