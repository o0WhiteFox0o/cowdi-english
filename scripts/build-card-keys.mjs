#!/usr/bin/env node
// scripts/build-card-keys.mjs — Sinh shared/card-keys.json từ LESSONS + VOCAB_TOPICS
// Chạy trong prebuild. Hai từ khác nhau cho cùng cardKey -> dừng build và báo lỗi (spec §4.1).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { toCardKey, isValidCardKey } from '../shared/card-key.js';
import { VOCAB_TOPICS } from '../src/data/vocab-topics.js';
import { ALL_LESSONS } from '../src/data/lessons/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'shared', 'card-keys.json');
const CARDS_DIR = path.join(ROOT, 'public', 'cards');

// Alias giữ tương thích lâu dài khi đổi khoá từ (không xoá khoá cũ — spec §3.2)
const STATIC_ALIASES = {
  watermelons: 'watermelon',
};

function normalizeWordForCompare(word) {
  return String(word || '')
    .trim()
    .toLowerCase()
    .replace(/[!?.]+$/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Xây bảng card-keys từ danh sách mục { word, lessonId?, topic?, subtopic? }.
 * Ném lỗi nếu 2 từ khác nhau sinh ra cùng một cardKey.
 */
export function buildCardKeys(entries, { aliases = STATIC_ALIASES, existingArtKeys = null } = {}) {
  const map = {};
  const owners = new Map();

  for (const item of entries) {
    const rawWord = String(item?.word || '').trim();
    if (!rawWord) continue;
    const key = toCardKey(rawWord);
    if (!key || !isValidCardKey(key)) continue;

    const norm = normalizeWordForCompare(rawWord);
    if (owners.has(key)) {
      const prev = owners.get(key);
      if (prev.norm !== norm) {
        throw new Error(
          `[build-card-keys] Trùng khoá "${key}" giữa "${prev.word}" (${prev.source}) và "${rawWord}" (${item.source || 'unknown'})`
        );
      }
      // Gộp thêm metadata nếu trước đó còn thiếu
      if (!map[key].lessonId && item.lessonId) map[key].lessonId = item.lessonId;
      if (!map[key].topic && item.topic) map[key].topic = item.topic;
      if (!map[key].subtopic && item.subtopic) map[key].subtopic = item.subtopic;
      continue;
    }

    owners.set(key, { word: rawWord, norm, source: item.source || 'unknown' });
    const record = {
      word: rawWord,
      ...(item.lessonId ? { lessonId: item.lessonId } : {}),
      ...(item.topic ? { topic: item.topic } : {}),
      ...(item.subtopic ? { subtopic: item.subtopic } : {}),
      ...(existingArtKeys && existingArtKeys.has(key) ? { hasArt: true } : {}),
    };
    map[key] = record;
  }

  // Sắp xếp khoá theo bảng chữ cái để diff Git gọn gàng
  const sorted = {};
  for (const k of Object.keys(map).sort()) {
    sorted[k] = map[k];
  }

  // Chỉ giữ alias trỏ tới khoá có thật
  const cleanAliases = {};
  for (const [alias, target] of Object.entries(aliases || {})) {
    if (sorted[target]) cleanAliases[alias] = target;
  }
  sorted._aliases = cleanAliases;
  return sorted;
}

export function collectAllVocabEntries() {
  const entries = [];
  for (const lesson of ALL_LESSONS) {
    for (const v of lesson.vocabulary || []) {
      entries.push({
        word: v.word,
        lessonId: lesson.id,
        topic: lesson.category || undefined,
        source: `lesson:${lesson.id}`,
      });
    }
  }
  for (const topic of VOCAB_TOPICS) {
    for (const sub of topic.subtopics || []) {
      for (const w of sub.words || []) {
        entries.push({
          word: w.word,
          topic: topic.id,
          subtopic: sub.id,
          source: `topic:${topic.id}/${sub.id}`,
        });
      }
    }
  }
  return entries;
}

function scanExistingArtKeys() {
  const keys = new Set();
  if (!fs.existsSync(CARDS_DIR)) return keys;
  for (const f of fs.readdirSync(CARDS_DIR)) {
    if (f.endsWith('.webp') && !f.endsWith('@sm.webp')) {
      keys.add(f.slice(0, -5));
    }
  }
  return keys;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const entries = collectAllVocabEntries();
  const artKeys = scanExistingArtKeys();
  const result = buildCardKeys(entries, { existingArtKeys: artKeys });
  const totalKeys = Object.keys(result).filter((k) => k !== '_aliases').length;
  fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(
    `[build-card-keys] Exported ${totalKeys} card keys (${artKeys.size} with art) to shared/card-keys.json`
  );
}
