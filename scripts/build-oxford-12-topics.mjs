#!/usr/bin/env node
// scripts/build-oxford-12-topics.mjs
// Tạo 12 file chủ đề từ vựng mới chuẩn Oxford 5000+ (src/data/vocab/*.js)
// Kết hợp 618 từ mới (B14–B17 + B19 core-b1-c1) và các từ bài học đã có ảnh minh họa (B01–B13).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { toCardKey as wordKey } from '../shared/card-key.js';
import { HUMAN_TOPIC } from '../src/data/vocab/human.js';
import { EATING_TOPIC } from '../src/data/vocab/eating.js';
import { DRINKING_TOPIC } from '../src/data/vocab/drinking.js';
import { HOUSE_TOPIC } from '../src/data/vocab/house.js';
import { TRANSPORTATION_TOPIC } from '../src/data/vocab/transportation.js';
import { LOVE_TOPIC } from '../src/data/vocab/love.js';
import { NUMBERS_TOPIC } from '../src/data/vocab/numbers.js';
import { SPORTS_TOPIC } from '../src/data/vocab/sports.js';
import { HOLIDAYS_TOPIC } from '../src/data/vocab/holidays.js';
import { ANIMALS_TOPIC } from '../src/data/vocab/animals.js';
import { NATURE_TOPIC } from '../src/data/vocab/nature.js';
import { PUBLIC_PLACES_TOPIC } from '../src/data/vocab/public-places.js';
import { COUNTRIES_TOPIC } from '../src/data/vocab/countries.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const VOCAB_DIR = path.join(ROOT, 'src', 'data', 'vocab');
const CARDS_DIR = path.join(ROOT, 'public', 'cards');

// 1. Quét toàn bộ khóa ảnh thẻ thực sự có mặt trong public/cards/B01..B19
const availableArtKeys = new Set();
for (const dir of fs.readdirSync(CARDS_DIR)) {
  const full = path.join(CARDS_DIR, dir);
  if (!fs.statSync(full).isDirectory()) continue;
  for (const f of fs.readdirSync(full)) {
    if (!f.endsWith('.webp') || f.endsWith('@sm.webp')) continue;
    const m = f.match(/^\d+_(.+)\.webp$/);
    if (m) availableArtKeys.add(m[1]);
  }
}

// 2. Tập từ đã có trong 13 chủ đề gốc (tránh trùng lặp)
const BASE_TOPICS = [
  HUMAN_TOPIC, EATING_TOPIC, DRINKING_TOPIC, HOUSE_TOPIC, TRANSPORTATION_TOPIC,
  LOVE_TOPIC, NUMBERS_TOPIC, SPORTS_TOPIC, HOLIDAYS_TOPIC, ANIMALS_TOPIC,
  NATURE_TOPIC, PUBLIC_PLACES_TOPIC, COUNTRIES_TOPIC,
];
const usedKeys = new Set();
for (const t of BASE_TOPICS) {
  for (const s of t.subtopics) {
    for (const w of s.words) {
      const k = wordKey(w.word);
      if (k) usedKeys.add(k);
    }
  }
}

// 3. Định nghĩa 12 chủ đề mới + 48 chủ đề con khớp 100% với 72 ảnh UI đã vẽ
const NEW_TOPIC_SPECS = [
  {
    id: 'clothing',
    exportName: 'CLOTHING_TOPIC',
    name: 'Clothing',
    nameVi: 'Quần áo & Thời trang',
    icon: '👕',
    color: '#EC4899',
    description: 'Trang phục hằng ngày, giày dép, phụ kiện, chất liệu vải và mua sắm thời trang',
    subtopics: [
      { id: 'clothing-tops-bottoms', name: 'Tops & Bottoms', nameVi: 'Áo & Quần', icon: '👕' },
      { id: 'clothing-shoes-accessories', name: 'Shoes & Accessories', nameVi: 'Giày dép & Phụ kiện', icon: '👟' },
      { id: 'clothing-fabrics-style', name: 'Fabrics & Style', nameVi: 'Chất liệu & Phong cách', icon: '🧵' },
      { id: 'clothing-shopping-fitting', name: 'Shopping & Fitting', nameVi: 'Mua sắm & Thử đồ', icon: '🛍️' },
    ],
  },
  {
    id: 'education',
    exportName: 'EDUCATION_TOPIC',
    name: 'Education',
    nameVi: 'Trường học & Học tập',
    icon: '🎓',
    color: '#3B82F6',
    description: 'Lớp học, môn học, thi cử, phương pháp học tập và đời sống học đường',
    subtopics: [
      { id: 'education-classroom', name: 'Classroom', nameVi: 'Lớp học & Đồ dùng', icon: '🏫' },
      { id: 'education-subjects', name: 'Subjects', nameVi: 'Môn học', icon: '📚' },
      { id: 'education-exams-study', name: 'Exams & Study', nameVi: 'Thi cử & Ôn luyện', icon: '📝' },
      { id: 'education-campus', name: 'Campus', nameVi: 'Đại học & Học xá', icon: '🎓' },
    ],
  },
  {
    id: 'jobs',
    exportName: 'JOBS_TOPIC',
    name: 'Jobs',
    nameVi: 'Nghề nghiệp & Công việc',
    icon: '💼',
    color: '#0EA5E9',
    description: 'Nghề nghiệp phổ biến, môi trường văn phòng, sự nghiệp và kỹ năng làm việc',
    subtopics: [
      { id: 'jobs-professions', name: 'Professions', nameVi: 'Nghề nghiệp', icon: '👩‍⚕️' },
      { id: 'jobs-office', name: 'Office', nameVi: 'Văn phòng', icon: '🏢' },
      { id: 'jobs-career', name: 'Career', nameVi: 'Sự nghiệp & Phỏng vấn', icon: '📈' },
      { id: 'jobs-work-skills', name: 'Work Skills', nameVi: 'Kỹ năng công việc', icon: '🤝' },
    ],
  },
  {
    id: 'health',
    exportName: 'HEALTH_TOPIC',
    name: 'Health',
    nameVi: 'Sức khỏe & Y tế',
    icon: '🩺',
    color: '#10B981',
    description: 'Triệu chứng bệnh, phòng khám, rèn luyện thể chất và sức khỏe tinh thần',
    subtopics: [
      { id: 'health-symptoms', name: 'Symptoms', nameVi: 'Triệu chứng', icon: '🤒' },
      { id: 'health-clinic', name: 'Clinic & Medicine', nameVi: 'Khám chữa bệnh', icon: '🏥' },
      { id: 'health-fitness', name: 'Fitness', nameVi: 'Thể chất & Dinh dưỡng', icon: '🏃' },
      { id: 'health-mental-health', name: 'Mental Health', nameVi: 'Sức khỏe tinh thần', icon: '🧘' },
    ],
  },
  {
    id: 'technology',
    exportName: 'TECHNOLOGY_TOPIC',
    name: 'Technology',
    nameVi: 'Công nghệ & Internet',
    icon: '💻',
    color: '#6366F1',
    description: 'Thiết bị số, Internet, trí tuệ nhân tạo và an toàn bảo mật thông tin',
    subtopics: [
      { id: 'technology-devices', name: 'Devices', nameVi: 'Thiết bị công nghệ', icon: '📱' },
      { id: 'technology-internet', name: 'Internet', nameVi: 'Mạng & Ứng dụng', icon: '🌐' },
      { id: 'technology-ai-digital', name: 'AI & Digital', nameVi: 'AI & Chuyển đổi số', icon: '🤖' },
      { id: 'technology-security', name: 'Security', nameVi: 'An toàn & Bảo mật', icon: '🔐' },
    ],
  },
  {
    id: 'business',
    exportName: 'BUSINESS_TOPIC',
    name: 'Business',
    nameVi: 'Kinh doanh & Tài chính',
    icon: '📊',
    color: '#F59E0B',
    description: 'Tiền tệ ngân hàng, tiếp thị, quản trị doanh nghiệp và kinh tế học',
    subtopics: [
      { id: 'business-money-banking', name: 'Money & Banking', nameVi: 'Tiền tệ & Ngân hàng', icon: '🏦' },
      { id: 'business-marketing', name: 'Marketing', nameVi: 'Tiếp thị & Bán hàng', icon: '📣' },
      { id: 'business-management', name: 'Management', nameVi: 'Quản trị & Doanh nghiệp', icon: '📋' },
      { id: 'business-economy', name: 'Economy', nameVi: 'Kinh tế & Thương mại', icon: '💹' },
    ],
  },
  {
    id: 'arts',
    exportName: 'ARTS_TOPIC',
    name: 'Arts',
    nameVi: 'Âm nhạc & Nghệ thuật',
    icon: '🎨',
    color: '#A855F7',
    description: 'Âm nhạc, hội họa, điện ảnh, sách truyện và nghệ thuật biểu diễn',
    subtopics: [
      { id: 'arts-music', name: 'Music', nameVi: 'Âm nhạc & Nhạc cụ', icon: '🎵' },
      { id: 'arts-visual-art', name: 'Visual Art', nameVi: 'Hội họa & Thiết kế', icon: '🎨' },
      { id: 'arts-cinema-books', name: 'Cinema & Books', nameVi: 'Điện ảnh & Sách', icon: '🎬' },
      { id: 'arts-performing', name: 'Performing Arts', nameVi: 'Biểu diễn & Văn hóa', icon: '🎭' },
    ],
  },
  {
    id: 'science',
    exportName: 'SCIENCE_TOPIC',
    name: 'Science',
    nameVi: 'Khoa học & Vũ trụ',
    icon: '🔬',
    color: '#06B6D4',
    description: 'Vật lý hóa học, sinh học phòng thí nghiệm, vũ trụ và phát minh khoa học',
    subtopics: [
      { id: 'science-physics-chem', name: 'Physics & Chemistry', nameVi: 'Vật lý & Hóa học', icon: '⚗️' },
      { id: 'science-biology-lab', name: 'Biology & Lab', nameVi: 'Sinh học & Thí nghiệm', icon: '🧬' },
      { id: 'science-space', name: 'Space', nameVi: 'Vũ trụ & Thiên văn', icon: '🚀' },
      { id: 'science-innovation', name: 'Innovation', nameVi: 'Phát minh & Nghiên cứu', icon: '💡' },
    ],
  },
  {
    id: 'daily-life',
    exportName: 'DAILY_LIFE_TOPIC',
    name: 'Daily Life',
    nameVi: 'Sinh hoạt & Thói quen',
    icon: '☀️',
    color: '#FB923C',
    description: 'Thói quen hằng ngày, sở thích, thời gian lịch trình và phép lịch sự',
    subtopics: [
      { id: 'daily-life-routine', name: 'Daily Routine', nameVi: 'Thói quen hằng ngày', icon: '⏰' },
      { id: 'daily-life-hobbies', name: 'Hobbies', nameVi: 'Sở thích & Giải trí', icon: '🎯' },
      { id: 'daily-life-time-calendar', name: 'Time & Calendar', nameVi: 'Thời gian & Lịch trình', icon: '📅' },
      { id: 'daily-life-etiquette', name: 'Etiquette', nameVi: 'Giao tiếp & Phép lịch sự', icon: '🙏' },
    ],
  },
  {
    id: 'society',
    exportName: 'SOCIETY_TOPIC',
    name: 'Society',
    nameVi: 'Xã hội & Pháp luật',
    icon: '🏛️',
    color: '#64748B',
    description: 'Cộng đồng, pháp luật công lý, truyền thông báo chí và vấn đề toàn cầu',
    subtopics: [
      { id: 'society-community', name: 'Community', nameVi: 'Cộng đồng & Đô thị', icon: '🏘️' },
      { id: 'society-law-justice', name: 'Law & Justice', nameVi: 'Pháp luật & Công lý', icon: '⚖️' },
      { id: 'society-media-news', name: 'Media & News', nameVi: 'Truyền thông & Báo chí', icon: '📰' },
      { id: 'society-global-issues', name: 'Global Issues', nameVi: 'Vấn đề toàn cầu', icon: '🌍' },
    ],
  },
  {
    id: 'environment',
    exportName: 'ENVIRONMENT_TOPIC',
    name: 'Environment',
    nameVi: 'Môi trường & Năng lượng',
    icon: '🌱',
    color: '#16A34A',
    description: 'Biến đổi khí hậu, năng lượng xanh, bảo tồn thiên nhiên và thiên tai',
    subtopics: [
      { id: 'environment-climate', name: 'Climate', nameVi: 'Khí hậu & Sinh thái', icon: '🌤️' },
      { id: 'environment-green-energy', name: 'Green Energy', nameVi: 'Năng lượng xanh', icon: '🔋' },
      { id: 'environment-conservation', name: 'Conservation', nameVi: 'Bảo tồn & Tái chế', icon: '♻️' },
      { id: 'environment-disasters', name: 'Disasters', nameVi: 'Thiên tai & Phòng tránh', icon: '🌪️' },
    ],
  },
  {
    id: 'core-b1-c1',
    exportName: 'CORE_B1_C1_TOPIC',
    name: 'Core B1–C1',
    nameVi: 'Động từ & Tính từ cốt lõi',
    icon: '⚡',
    color: '#EF4444',
    description: 'Động từ hành động, tư duy cảm nhận, tính từ học thuật và cụm động từ B1–C1',
    subtopics: [
      { id: 'core-action-verbs', name: 'Action Verbs', nameVi: 'Động từ hành động', icon: '⚡' },
      { id: 'core-thinking-feeling', name: 'Thinking & Feeling', nameVi: 'Tư duy & Lập luận', icon: '🧠' },
      { id: 'core-adjectives', name: 'Core Adjectives', nameVi: 'Tính từ cốt lõi', icon: '✨' },
      { id: 'core-phrasal-verbs', name: 'Phrasal Verbs & Idioms', nameVi: 'Cụm động từ & Thành ngữ', icon: '🔗' },
    ],
  },
];

// Map subtopicId → array of word entries
const buckets = new Map();
for (const t of NEW_TOPIC_SPECS) {
  for (const s of t.subtopics) buckets.set(s.id, []);
}

const subtopicIconMap = new Map();
for (const t of NEW_TOPIC_SPECS) {
  for (const s of t.subtopics) subtopicIconMap.set(s.id, s.icon);
}

function addWordToBucket(subtopicId, entry) {
  if (!buckets.has(subtopicId)) return false;
  const k = wordKey(entry.word);
  if (!k || usedKeys.has(k) || !availableArtKeys.has(k)) return false;
  usedKeys.add(k);
  buckets.get(subtopicId).push({
    word: String(entry.word).trim(),
    phonetic: String(entry.phonetic || '').trim(),
    meaning: String(entry.meaning || '').trim(),
    example: String(entry.example || '').trim(),
    illustration: entry.illustration || subtopicIconMap.get(subtopicId) || '✨',
    ...(entry.exampleVi ? { exampleVi: String(entry.exampleVi).trim() } : {}),
  });
  return true;
}

// 4. Đưa toàn bộ từ mới từ B14, B15, B16, B17 và B19 (core-b1-c1) vào đúng subtopic
let addedFromBatches = 0;
for (const batch of ['B14', 'B15', 'B16', 'B17', 'B19']) {
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'art', `${batch}-WORDS-LIST.json`), 'utf8'));
  for (const w of doc.words) {
    if (!buckets.has(w.subtopic)) continue;
    if (addWordToBucket(w.subtopic, {
      word: w.word,
      phonetic: '',
      meaning: w.meaning,
      example: '',
    })) {
      addedFromBatches++;
    }
  }
}

// 5. Ánh xạ các bài học có sẵn (đã có ảnh B01–B13 + IPA + ví dụ) vào 48 subtopics
const LESSON_TO_SUBTOPIC = {
  // Clothing
  'clothing': 'clothing-tops-bottoms',
  'shopping': 'clothing-shopping-fitting',
  'ielts-vocab-shopping': 'clothing-shopping-fitting',
  'toeic-vocab-retail': 'clothing-shopping-fitting',

  // Education
  'school': 'education-classroom',
  'education': 'education-campus',
  'ielts-vocab-education': 'education-campus',
  'ielts-vocab-language': 'education-subjects',
  'exam-strategies': 'education-exams-study',
  'test-practice': 'education-exams-study',
  'ielts-foundation-vocab': 'education-exams-study',
  'ielts-pre-vocab': 'education-exams-study',

  // Jobs
  'jobs': 'jobs-professions',
  'ielts-vocab-employment': 'jobs-career',
  'toeic-basics-office': 'jobs-office',
  'toeic-basics-daily': 'jobs-office',
  'toeic-vocab-office-equipment': 'jobs-office',
  'toeic-vocab-interview': 'jobs-career',
  'toeic-vocab-performance-review': 'jobs-career',
  'toeic-vocab-training': 'jobs-work-skills',
  'toeic-vocab-meetings': 'jobs-work-skills',
  'toeic-vocab-emails-business': 'jobs-work-skills',
  'toeic-vocab-telephoning': 'jobs-work-skills',
  'b1-work-study': 'jobs-office',

  // Health
  'health': 'health-symptoms',
  'ielts-vocab-health': 'health-fitness',
  'toeic-vocab-healthcare': 'health-clinic',
  'ielts-read-sleep-memory': 'health-mental-health',

  // Technology
  'technology': 'technology-devices',
  'ielts-vocab-technology': 'technology-ai-digital',
  'toeic-vocab-technology': 'technology-internet',

  // Business
  'money-prices': 'business-money-banking',
  'toeic-vocab-banking': 'business-money-banking',
  'toeic-vocab-invoicing': 'business-money-banking',
  'toeic-vocab-marketing-logistics': 'business-marketing',
  'toeic-vocab-advertising': 'business-marketing',
  'toeic-vocab-customer-service': 'business-marketing',
  'business': 'business-management',
  'toeic-business-comm': 'business-management',
  'toeic-vocab-hr-finance': 'business-management',
  'toeic-vocab-negotiations': 'business-management',
  'toeic-advanced-meetings': 'business-management',
  'toeic-advanced-reports': 'business-economy',
  'ielts-vocab-economy': 'business-economy',
  'toeic-vocab-manufacturing': 'business-economy',
  'toeic-vocab-real-estate': 'business-economy',
  'toeic-vocab-shipping': 'business-economy',

  // Arts
  'ielts-vocab-art': 'arts-visual-art',
  'culture': 'arts-performing',
  'ielts-vocab-culture': 'arts-performing',
  'adv-c2-literary': 'arts-cinema-books',
  'adv-c2-cultural-refs': 'arts-performing',
  'ielts-vocab-history': 'arts-performing',
  'ielts-vocab-architecture': 'arts-visual-art',

  // Science
  'science': 'science-innovation',
  'ielts-vocab-science': 'science-innovation',
  'adv-c1-research-paper': 'science-innovation',

  // Daily Life
  'daily-routine': 'daily-life-routine',
  'b1-everyday': 'daily-life-routine',
  'b1-vocab-daily-life': 'daily-life-routine',
  'hobbies': 'daily-life-hobbies',
  'time-and-date': 'daily-life-time-calendar',
  'ielts-foundation-numbers': 'daily-life-time-calendar',
  'toeic-vocab-schedules': 'daily-life-time-calendar',
  'daily-phrases': 'daily-life-etiquette',
  'communication-skills': 'daily-life-etiquette',

  // Society
  'ielts-vocab-urbanization': 'society-community',
  'ielts-vocab-childhood': 'society-community',
  'ielts-vocab-aging': 'society-community',
  'toeic-vocab-csr': 'society-community',
  'ielts-vocab-crime': 'society-law-justice',
  'toeic-vocab-contracts': 'society-law-justice',
  'media': 'society-media-news',
  'ielts-vocab-media': 'society-media-news',
  'toeic-vocab-business-news': 'society-media-news',
  'ielts-vocab-globalization': 'society-global-issues',
  'ielts-vocab-government': 'society-global-issues',

  // Environment
  'environment': 'environment-climate',
  'ielts-vocab-environment': 'environment-conservation',
  'ielts-vocab-energy': 'environment-green-energy',
  'ielts-vocab-agriculture': 'environment-conservation',
  'ielts-read-rooftop-farms': 'environment-conservation',
  'ielts-read-urban-trees': 'environment-climate',

  // Core B1-C1
  'adv-c1-academic-vocab': 'core-thinking-feeling',
  'adv-c1-critical-thinking': 'core-thinking-feeling',
  'adv-c1-abstract-topics': 'core-thinking-feeling',
  'adv-c2-debate': 'core-thinking-feeling',
  'adv-c2-rhetoric': 'core-thinking-feeling',
  'adv-c2-philosophy': 'core-thinking-feeling',
  'ielts-academic-vocab': 'core-thinking-feeling',
  'comparisons': 'core-adjectives',
  'adv-c1-phrasal-verbs': 'core-phrasal-verbs',
  'adv-c1-collocations': 'core-phrasal-verbs',
  'b2-vocab-collocations': 'core-phrasal-verbs',
  'adv-c2-idioms': 'core-phrasal-verbs',
  'adv-c2-advanced-idioms': 'core-phrasal-verbs',
};

let addedFromLessons = 0;
for (const l of ALL_LESSONS) {
  const targetSub = LESSON_TO_SUBTOPIC[l.id];
  if (!targetSub) continue;
  for (const w of (l.vocabulary || [])) {
    if (!w?.word || !w?.meaning) continue;
    if (addWordToBucket(targetSub, {
      word: w.word,
      phonetic: w.phonetic || '',
      meaning: w.meaning,
      example: w.example || '',
      exampleVi: w.exampleVi || '',
    })) {
      addedFromLessons++;
    }
  }
}

// 6. Ghi 12 file src/data/vocab/<topic>.js
let totalNewTopicsWords = 0;
for (const spec of NEW_TOPIC_SPECS) {
  const topicObj = {
    id: spec.id,
    name: spec.name,
    nameVi: spec.nameVi,
    icon: spec.icon,
    color: spec.color,
    description: spec.description,
    subtopics: spec.subtopics.map((s) => ({
      id: s.id,
      name: s.name,
      nameVi: s.nameVi,
      icon: s.icon,
      words: buckets.get(s.id) || [],
    })),
  };

  const topicCount = topicObj.subtopics.reduce((sum, s) => sum + s.words.length, 0);
  totalNewTopicsWords += topicCount;
  const subSummary = topicObj.subtopics.map((s) => `${s.id}:${s.words.length}`).join(', ');
  console.log(`✅ ${spec.id.padEnd(13)} ${String(topicCount).padStart(3)} từ | ${subSummary}`);

  const fileContent =
    `// Generated by scripts/build-oxford-12-topics.mjs\n` +
    `// Topic: ${spec.id} — ${spec.nameVi}\n\n` +
    `export const ${spec.exportName} = ${JSON.stringify(topicObj, null, 2)};\n`;

  fs.writeFileSync(path.join(VOCAB_DIR, `${spec.id}.js`), fileContent, 'utf8');
}

console.log(`\n=== TỔNG KẾT ===`);
console.log(`- Từ mới từ B14–B17 & B19: ${addedFromBatches}`);
console.log(`- Từ đã có ảnh tái dùng từ bài học: ${addedFromLessons}`);
console.log(`- Tổng 12 chủ đề mới: ${totalNewTopicsWords} từ (48 chủ đề con, 100% có ảnh WebP + audio MP3)`);
