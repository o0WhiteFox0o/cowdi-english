#!/usr/bin/env node
// scripts/report-missing-art.mjs — Sổ tay từ v5.0 (§3.3)
// Liệt kê các từ trong bài học / chủ đề chưa có tranh thẻ, sắp theo số bài chứa từ,
// ghi ra docs/art/MISSING-CARD-ART.md để ưu tiên vẽ.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_LESSONS } from '../src/data/lessons/index.js';
import { VOCAB_TOPICS } from '../src/data/vocab-topics.js';
import { resolveCardKey, toCardKey } from '../shared/card-key.js';
import { normalizeWordKey } from '../shared/notebook-core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARD_KEYS_PATH = path.join(ROOT, 'shared', 'card-keys.json');
const OUT_PATH = path.join(ROOT, 'docs', 'art', 'MISSING-CARD-ART.md');

function main() {
  const cardKeys = JSON.parse(fs.readFileSync(CARD_KEYS_PATH, 'utf8'));
  const wordCounts = new Map();

  const touch = (rawWord, meaning, lessonId) => {
    const key = normalizeWordKey(rawWord);
    if (!key) return;
    const resolved = resolveCardKey(toCardKey(rawWord), cardKeys);
    if (resolved?.entry?.hasArt) return;
    if (!wordCounts.has(key)) {
      wordCounts.set(key, { word: String(rawWord).trim(), meaning: meaning || '', lessons: new Set(), topics: new Set() });
    }
    const rec = wordCounts.get(key);
    if (!rec.meaning && meaning) rec.meaning = meaning;
    if (lessonId) rec.lessons.add(lessonId);
  };

  for (const lesson of ALL_LESSONS || []) {
    for (const v of lesson?.vocabulary || []) {
      if (v?.word) touch(v.word, v.meaning || v.vi || '', lesson.id);
    }
  }
  for (const topic of VOCAB_TOPICS || []) {
    for (const sub of topic?.subtopics || []) {
      for (const w of sub?.words || []) {
        if (!w?.word) continue;
        const key = normalizeWordKey(w.word);
        touch(w.word, w.meaning || w.vi || '', null);
        if (wordCounts.has(key)) wordCounts.get(key).topics.add(topic.id);
      }
    }
  }

  const sorted = [...wordCounts.values()].sort((a, b) => {
    if (b.lessons.size !== a.lessons.size) return b.lessons.size - a.lessons.size;
    return a.word.localeCompare(b.word);
  });

  const lines = [
    '# Danh sách từ chưa có tranh thẻ (ưu tiên theo số bài chứa từ)',
    '',
    `> Sinh tự động bởi \`scripts/report-missing-art.mjs\` · Tổng cộng **${sorted.length}** từ chưa có tranh.`,
    '',
    '| # | Từ | Nghĩa | Số bài học | Chủ đề |',
    '|---:|---|---|---:|---|',
    ...sorted.map((item, idx) =>
      `| ${idx + 1} | ${item.word} | ${String(item.meaning || '').replace(/\|/g, '\\|')} | ${item.lessons.size} | ${[...item.topics].join(', ') || '—'} |`
    ),
    '',
  ];

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, lines.join('\n'), 'utf8');
  console.log(`[report-missing-art] Đã ghi ${sorted.length} từ chưa có tranh -> docs/art/MISSING-CARD-ART.md`);
}

main();
