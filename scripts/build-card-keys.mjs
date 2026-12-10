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
export function buildCardKeys(entries, { aliases = STATIC_ALIASES, existingArtKeys = null, existingArtMap = null } = {}) {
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
    const artMeta = existingArtMap ? existingArtMap.get(key) : null;
    const hasArt = Boolean(artMeta || (existingArtKeys && existingArtKeys.has(key)));
    const record = {
      word: rawWord,
      ...(item.lessonId ? { lessonId: item.lessonId } : {}),
      ...(item.topic ? { topic: item.topic } : {}),
      ...(item.subtopic ? { subtopic: item.subtopic } : {}),
      ...(hasArt ? { hasArt: true } : {}),
      ...(artMeta?.artPath && artMeta.artPath !== key ? { artPath: artMeta.artPath } : {}),
      ...(artMeta?.batch ? { batch: artMeta.batch } : {}),
      ...(artMeta?.stt != null ? { stt: artMeta.stt } : {}),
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

function parseArtFilename(fileName) {
  const stem = fileName.slice(0, -5); // bỏ '.webp'
  const sttMatch = stem.match(/^(\d+)[_\-\s]+(.+)$/);
  const stt = sttMatch ? Number.parseInt(sttMatch[1], 10) : null;
  const rawName = sttMatch ? sttMatch[2] : stem;
  const key = toCardKey(rawName.replace(/_/g, ' '));
  return { stem, key, stt: Number.isFinite(stt) ? stt : null };
}

function scanExistingArtMap() {
  const artMap = new Map();
  if (!fs.existsSync(CARDS_DIR)) return artMap;

  const walk = (dir, relPrefix = '') => {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        walk(full, rel);
      } else if (ent.isFile() && ent.name.endsWith('.webp') && !ent.name.endsWith('@sm.webp')) {
        const { stem, key, stt } = parseArtFilename(ent.name);
        if (!key) continue;
        const artPath = relPrefix ? `${relPrefix}/${stem}` : stem;
        const batchMatch = relPrefix.match(/^(B\d+)$/i);
        const batch = batchMatch ? batchMatch[1].toUpperCase() : (relPrefix || null);
        // Ưu tiên ảnh trong thư mục B01..B07 hơn ảnh ngoài
        const prev = artMap.get(key);
        if (!prev || (!prev.batch?.startsWith('B') && batch?.startsWith('B'))) {
          artMap.set(key, { artPath, batch, stt });
        }
      }
    }
  };
  walk(CARDS_DIR);
  return artMap;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const entries = collectAllVocabEntries();
  const artMap = scanExistingArtMap();
  const result = buildCardKeys(entries, { existingArtMap: artMap });
  const totalKeys = Object.keys(result).filter((k) => k !== '_aliases').length;
  fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(
    `[build-card-keys] Exported ${totalKeys} card keys (${artMap.size} with art) to shared/card-keys.json`
  );
}
