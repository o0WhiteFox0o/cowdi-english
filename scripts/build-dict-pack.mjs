/**
 * scripts/build-dict-pack.mjs
 * Sinh gói từ điển tĩnh extension/public/cowdi-lexicon.json từ cả VOCAB_TOPICS + ALL_LESSONS
 * (không chứa emoji) và bộ icon PNG (16, 32, 48, 128) từ MiniLogoCowdi.svg.
 */
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { VOCAB_TOPICS } from '../src/data/vocab/index.js';
import { filterTopics } from '../shared/content-rating.js';

const INCLUDE_ADULT = process.argv.includes('--include-adult');
import { ALL_LESSONS } from '../src/data/lessons/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const extPublicDir = join(root, 'extension', 'public');
const extIconsDir = join(extPublicDir, 'icons');

mkdirSync(extIconsDir, { recursive: true });

/** Loại bỏ hoàn toàn ký tự emoji/pictograph khỏi chuỗi văn bản */
function stripEmoji(str) {
  return String(str || '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(word) {
  return String(word || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

const entries = {};
let count = 0;

function upsertEntry(rawWord, data) {
  const key = normalizeKey(rawWord);
  if (!key || key.length > 64) return;

  const existing = entries[key];
  const cleanMeaning = stripEmoji(data.meaning);
  if (!cleanMeaning) return;

  if (!existing) {
    const entry = {
      w: stripEmoji(rawWord),
      m: cleanMeaning.normalize('NFC'),
    };
    if (data.phonetic) entry.p = String(data.phonetic).trim();
    if (data.memoryTip) entry.t = stripEmoji(data.memoryTip).normalize('NFC');
    if (data.example) entry.e = stripEmoji(data.example);
    if (data.exampleVi) entry.ev = stripEmoji(data.exampleVi).normalize('NFC');
    if (data.topicVi) entry.tp = stripEmoji(data.topicVi).normalize('NFC');
    entries[key] = entry;
    count += 1;
  } else {
    // Bổ sung trường còn thiếu từ bài học (ví dụ phonetic hoặc exampleVi)
    if (!existing.p && data.phonetic) existing.p = String(data.phonetic).trim();
    if (!existing.t && data.memoryTip) existing.t = stripEmoji(data.memoryTip).normalize('NFC');
    if (!existing.e && data.example) existing.e = stripEmoji(data.example);
    if (!existing.ev && data.exampleVi) existing.ev = stripEmoji(data.exampleVi).normalize('NFC');
    if (!existing.tp && data.topicVi) existing.tp = stripEmoji(data.topicVi).normalize('NFC');
  }
}

// 1. Nguồn 1: 13 chủ đề từ vựng cốt lõi (có memoryTip; mặc định bỏ từ adult trừ khi truyền --include-adult)
for (const topic of filterTopics(VOCAB_TOPICS, { adult: INCLUDE_ADULT })) {
  const topicVi = topic.nameVi || topic.name || '';
  for (const sub of topic.subtopics || []) {
    for (const item of sub.words || []) {
      const firstTranslatedEx = Array.isArray(item.examples)
        ? item.examples.find((ex) => ex?.en && ex?.vi)
        : null;
      upsertEntry(item.word, {
        meaning: item.meaning,
        phonetic: item.phonetic,
        memoryTip: item.memoryTip,
        example: firstTranslatedEx?.en || item.example,
        exampleVi: firstTranslatedEx?.vi || '',
        topicVi,
      });
    }
  }
}

// 2. Nguồn 2: Toàn bộ bài học Starter, General, IELTS, B1, B2, TOEIC, C1-C2
for (const lesson of ALL_LESSONS) {
  const lessonLabel = lesson.cefrLevel
    ? `${lesson.title || ''} (${lesson.cefrLevel})`.trim()
    : lesson.title || '';
  const wordList = lesson.vocabulary || lesson.words || [];
  for (const item of wordList) {
    upsertEntry(item.word, {
      meaning: item.meaning || item.vi,
      phonetic: item.phonetic || item.ipa,
      memoryTip: item.memoryTip || item.tip,
      example: item.example,
      exampleVi: item.exampleVi,
      topicVi: lessonLabel,
    });
  }
}

const lexiconPayload = {
  version: '2.0.0',
  generatedAt: new Date().toISOString(),
  count,
  entries,
};

const lexiconPath = join(extPublicDir, 'cowdi-lexicon.json');
writeFileSync(lexiconPath, JSON.stringify(lexiconPayload));
const sizeKb = (Buffer.byteLength(JSON.stringify(lexiconPayload), 'utf8') / 1024).toFixed(1);
console.log(`Đã tạo cowdi-lexicon.json v2: ${count} mục từ (${sizeKb} KB)`);

// 3. Sinh bộ icon PNG chuẩn MV3 (16, 32, 48, 128) từ MiniLogoCowdi.svg
const svgPath = join(root, 'public', 'assets', 'images', 'logo', 'MiniLogoCowdi.svg');
if (existsSync(svgPath)) {
  const svgBuffer = readFileSync(svgPath);
  for (const size of [16, 32, 48, 128]) {
    const iconOut = join(extIconsDir, `icon-${size}.png`);
    await sharp(svgBuffer)
      .resize(size, size, {
        fit: 'contain',
        background: { r: 255, g: 248, b: 240, alpha: 0 },
      })
      .png()
      .toFile(iconOut);
  }
  console.log('Đã tạo bộ icon Cowdi Dict (16, 32, 48, 128 px)');
}
