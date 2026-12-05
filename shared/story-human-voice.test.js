// shared/story-human-voice.test.js — STD-HUMAN-VOICE v1.0 (S18–S22, V1–V2)
// Bổ sung cho story-season2.test.js. Kiểm lỗi "văn máy" ở cấp TOÀN KHO, thứ humanizer không kiểm được.
// Giai đoạn chuyển tiếp (STD-HUMAN-VOICE §7):
// - Nội dung Mùa 2 đã duyệt: đánh dấu S18, S19, S22 là { todo: true } để không chặn build.
// - V1–V2: lọc theo COMPLETED_VOCAB_FILES (xoá danh sách khi làm xong toàn bộ 14 file).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SEASON2_LESSONS, SEASON2_UNITS } from './story-season2.js';
import { fillCast } from './human-cast.js';

const norm = (s) => String(fillCast(s) || '').toLowerCase().normalize('NFC');
const words = (s) => norm(s).match(/[\p{L}\p{N}']+/gu) || [];
const stripQuotes = (s) => String(s).replace(/"[^"]*"|“[^”]*”/g, '');
const SLOTS = ['intro', 'listen', 'read', 'write', 'speak', 'boss'];
// Câu chức năng Sonny đã duyệt (lặp có chủ ý, như nhãn nút): bỏ ra trước khi đo lặp
const FUNCTIONAL = /Bạn hãy nhớ đáp án và làm tiếp câu sau\.|Bạn hãy ôn lại rồi quay lại sau\./g;
const narr = (t) => String(t).replace(FUNCTIONAL, '').trim();

// Danh sách file vocab đã viết lại theo E1–E17 (bỏ lọc khi xong toàn bộ 14 file)
const COMPLETED_VOCAB_FILES = new Set(['human.js', 'sports.js', 'holidays.js', 'transportation.js', 'eating.js', 'drinking.js', 'house.js']);

// Gom toàn bộ lời dẫn Mùa 2
const lessons = Object.entries(SEASON2_LESSONS);
const allNarration = [];
for (const [id, l] of lessons) {
  allNarration.push({ id: `${id}.intro_vi`, unit: l.unit, t: l.intro_vi });
  for (const s of SLOTS) if (l.slots?.[s]?.vi) allNarration.push({ id: `${id}.${s}`, unit: l.unit, slot: s, t: l.slots[s].vi });
  if (l.afterVi) allNarration.push({ id: `${id}.afterVi`, unit: l.unit, slot: 'after', t: l.afterVi });
}
for (const [uid, u] of Object.entries(SEASON2_UNITS)) {
  for (const [k, v] of Object.entries(u.bossStory?.lines || {})) {
    for (const x of [].concat(v)) if (x?.vi) allNarration.push({ id: `${uid}.boss.${k}`, unit: uid, slot: `boss-${k}`, t: x.vi });
  }
}

// S18 — Phần ngay sau "Bạn hãy" (4 chữ) không lặp quá 2 lần/unit, 5 lần/mùa
test('S18: lời giao việc không lặp khuôn', { todo: 'Mùa 2 đã duyệt — mở khoá khi viết lại slot Gặp từ & Viết' }, () => {
  const perUnit = new Map(); const season = new Map();
  for (const n of allNarration) {
    const m = norm(narr(n.t)).match(/bạn hãy ((?:[\p{L}']+\s*){1,4})/u);
    if (!m) continue;
    const k = m[1].trim();
    const uk = `${n.unit}|${k}`;
    perUnit.set(uk, [...(perUnit.get(uk) || []), n.id]);
    season.set(k, [...(season.get(k) || []), n.id]);
  }
  const bad = [
    ...[...perUnit].filter(([, v]) => v.length > 2).map(([k, v]) => `unit ${k} ×${v.length}`),
    ...[...season].filter(([, v]) => v.length > 5).map(([k, v]) => `mùa "bạn hãy ${k}" ×${v.length}`),
  ];
  assert.deepEqual(bad, [], bad.join('\n'));
});

// S19 — Cụm 3 chữ bất kỳ không xuất hiện quá 4 lần trong cùng loại câu (afterVi, boss-hit, boss-wrong…) cả mùa
test('S19: không lặp cụm từ trong cùng loại câu', { todo: 'Mùa 2 đã duyệt — mở khoá khi viết lại slot Gặp từ & Viết' }, () => {
  const byType = new Map();
  for (const n of allNarration) {
    if (!n.slot) continue;
    const w = words(stripQuotes(narr(n.t))).filter((x) => !['bạn', 'hãy'].includes(x));
    const grams = new Set();
    for (let i = 0; i + 2 < w.length; i++) grams.add(w.slice(i, i + 3).join(' '));
    for (const g of grams) {
      const k = `${n.slot}|${g}`;
      byType.set(k, (byType.get(k) || 0) + 1);
    }
  }
  const ALLOW = /\|(bằng tiếng anh|lời bằng tiếng|nói bằng tiếng)$/;
  const bad = [...byType].filter(([k, c]) => c > 4 && !ALLOW.test(k)).map(([k, c]) => `${k} ×${c}`);
  assert.deepEqual(bad, [], bad.join('\n'));
});

// S20 — Từ và cấu trúc kiểu AI (bản tiếng Việt của humanizer §1, §3, §12, §13, §16)
const AI_WORDS = /(?<!\p{L})(hành trình|khám phá|kỳ diệu|diệu kỳ|tuyệt vời|chinh phục|đầy màu sắc|bí ẩn|trải nghiệm|vô cùng|thật sự|cùng nhau khám phá|sẵn sàng|không chỉ|mà còn|điều quan trọng (nhất )?là|suy cho cùng|thực chất|đích thực)(?!\p{L})/iu;
test('S20: không dùng từ sáo của văn máy trong lời dẫn', () => {
  const bad = allNarration.filter((n) => AI_WORDS.test(stripQuotes(n.t))).map((n) => `${n.id}: ${n.t}`);
  assert.deepEqual(bad, [], bad.join('\n'));
});

// S21 — Không gạch dài, không ba chấm trang trí trong lời dẫn
test('S21: không dấu gạch dài trong lời dẫn', () => {
  const bad = allNarration.filter((n) => /[—–]/.test(stripQuotes(n.t))).map((n) => n.id);
  assert.deepEqual(bad, []);
});

// S22 — Slot "Gặp từ" không mở bằng liệt kê "A, B, C là…" quá 2 lần cả mùa
test('S22: Gặp từ không cùng một khuôn liệt kê', { todo: 'Mùa 2 đã duyệt — mở khoá khi viết lại slot Gặp từ & Viết' }, () => {
  const hits = allNarration.filter((n) => n.slot === 'intro' && /^[^.]{1,40},[^.]{1,25},[^.]{1,40}\slà\s/u.test(fillCast(n.t)));
  assert.ok(hits.length <= 2, `${hits.length} câu Gặp từ dùng khuôn "A, B, C là…":\n${hits.map((h) => h.id).join('\n')}`);
});

// V1 — Câu ví dụ từ vựng: một khuôn câu (thay từ chính bằng X) không dùng quá 5 lần toàn kho
// V2 — Câu tiếng Việt không viết hoa danh từ chung giữa câu ("một Gối mới")
test('V1–V2: câu ví dụ từ vựng không sinh theo khuôn (các file đã hoàn thành)', async () => {
  if (COMPLETED_VOCAB_FILES.size === 0) return;
  const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/data/vocab');
  const skel = new Map(); const caps = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && COMPLETED_VOCAB_FILES.has(x))) {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of s.matchAll(/word:\s*"([^"]+)"([\s\S]*?)(?=word:\s*"|$)/g)) {
      const [, w, body] = m;
      const meaning = (body.match(/meaning:\s*"([^"]+)"/) || [])[1];
      for (const [, en, vi] of body.matchAll(/"en":"([^"]*)","vi":"([^"]*)"/g)) {
        const k = en.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), 'X');
        skel.set(k, (skel.get(k) || 0) + 1);
        // Danh từ riêng (Halloween, Columbus Day) được viết hoa: nhận biết khi câu tiếng Anh
        // cũng viết hoa từ chính ở giữa câu. Chỉ bắt lỗi với danh từ chung ("một Gối mới").
        const properInEn = en.indexOf(w) > 0;
        if (meaning && !properInEn && /^\p{Lu}/u.test(meaning) && vi.indexOf(meaning) > 0) caps.push(`${f}: ${vi}`);
      }
    }
  }
  const heavy = [...skel].filter(([, c]) => c > 5).sort((a, b) => b[1] - a[1]);
  const msg = `V1: ${heavy.length} khuôn câu dùng >5 lần, tổng ${heavy.reduce((a, [, c]) => a + c, 0)} câu. Ví dụ: ${heavy.slice(0, 3).map(([k, c]) => `"${k}" ×${c}`).join('; ')}\nV2: ${caps.length} câu viết hoa nghĩa tiếng Việt giữa câu.`;
  assert.ok(heavy.length === 0 && caps.length === 0, msg);
});
