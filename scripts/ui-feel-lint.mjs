#!/usr/bin/env node
/**
 * ui-feel-lint.mjs — đo "độ mượt" và "dấu vết AI" của giao diện Cowdi.
 * Đặt tại: scripts/ui-feel-lint.mjs
 *
 *   node scripts/ui-feel-lint.mjs                 # in báo cáo
 *   node scripts/ui-feel-lint.mjs --write-baseline  # lưu số hiện tại vào scripts/ui-feel-baseline.json
 *   node scripts/ui-feel-lint.mjs --ratchet         # FAIL nếu bất kỳ chỉ số nào TĂNG so với baseline
 *
 * Cơ chế "bánh cóc" (ratchet): mỗi phase chỉ được giảm số, không được tăng.
 * Sau mỗi phase, chạy lại --write-baseline để khoá mức mới.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'ui-feel-baseline.json');
// File được phép chứa mã màu thô (nơi khai báo token)
const TOKEN_FILES = new Set(['src/styles/cowdi-tokens.css', 'src/styles/tokens.css', 'src/styles/ui-tokens.css']);
// Thư mục admin không tính (công cụ nội bộ, không phải giao diện người học)
const SKIP_DIRS = ['src/admin', 'src/features/admin'];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    const rel = path.relative(ROOT, p).split(path.sep).join('/');
    if (e.isDirectory()) {
      if (!SKIP_DIRS.some((s) => rel.startsWith(s))) walk(p, out);
    } else out.push(rel);
  }
  return out;
}

const files = walk(SRC);
const css = files.filter((f) => f.endsWith('.css'));
const jsx = files.filter((f) => f.endsWith('.jsx'));
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const m = {};          // chỉ số
const top = {};        // file vi phạm nhiều nhất cho từng chỉ số
const bump = (k, f, n = 1) => {
  if (!n) return;
  m[k] = (m[k] || 0) + n;
  (top[k] ||= {})[f] = (top[k][f] || 0) + n;
};
const sets = { fontSize: new Set(), radius: new Set(), shadow: new Set(), duration: new Set(), easing: new Set() };
let reducedMotionFiles = 0;
let animFiles = 0;

const EMOJI = /\p{Extended_Pictographic}/gu;

for (const f of css) {
  const s = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
  bump('M1_transition_all', f, (s.match(/transition\s*:\s*all\b/g) || []).length);
  bump('M2_transition_layout_prop', f,
    (s.match(/transition(-property)?\s*:[^;}]*\b(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*)\b/g) || []).length);
  // keyframes đổi thuộc tính layout
  for (const kf of s.match(/@keyframes[^{]+\{([^{}]*\{[^{}]*\})*[^{}]*\}/g) || []) {
    if (/\b(width|height|top|left|right|bottom|margin|padding)\s*:/.test(kf)) bump('M3_keyframes_layout_prop', f);
  }
  bump('M4_infinite_animation', f, (s.match(/\binfinite\b/g) || []).length);
  const hasAnim = /animation\s*:|transition\s*:/.test(s);
  if (hasAnim) animFiles++;
  if (/prefers-reduced-motion/.test(s)) reducedMotionFiles++;
  bump('M5_ease_default_or_linear', f, (s.match(/(transition|animation)\s*:[^;}]*\b(ease|linear)\s*[;,)}]/g) || []).length);
  if (!TOKEN_FILES.has(f)) {
    bump('T1_raw_color_literal', f, (s.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*\d/g) || []).length);
  }
  for (const v of s.match(/font-size\s*:\s*[^;}]+/g) || []) if (!/var\(/.test(v)) sets.fontSize.add(v.replace(/\s+/g, ''));
  for (const v of s.match(/border-radius\s*:\s*[^;}]+/g) || []) if (!/var\(/.test(v)) sets.radius.add(v.replace(/\s+/g, ''));
  for (const v of s.match(/box-shadow\s*:\s*[^;}]+/g) || []) if (!/var\(|none/.test(v)) sets.shadow.add(v.replace(/\s+/g, ''));
  for (const v of s.match(/\b\d+(\.\d+)?m?s\b/g) || []) sets.duration.add(v);
  bump('T5_important', f, (s.match(/!important/g) || []).length);
  bump('A1_focus_visible', f, (s.match(/:focus-visible/g) || []).length);
  bump('A2_active_state', f, (s.match(/:active\b/g) || []).length);
  bump('X1_backdrop_blur', f, (s.match(/backdrop-filter/g) || []).length);
  bump('X2_gradient', f, (s.match(/(linear|radial|conic)-gradient/g) || []).length);
}

for (const f of jsx) {
  const s = read(f);
  bump('I1_inline_style', f, (s.match(/style=\{\{/g) || []).length);
  // Emoji trong JSX (text node và chuỗi) — trừ file dữ liệu truyện/bài học
  // Icon.jsx chứa bảng ánh xạ emoji → tên icon, không tính
  if (!/\/data\//.test(f) && !f.endsWith('components/Icon.jsx')) bump('I2_emoji_in_ui', f, (s.match(EMOJI) || []).length);
  // Văn bản UI: dấu gạch dài và "nhé" trong text node / chuỗi tiếng Việt
  const strings = s.match(/>[^<>{}\n]{3,}<|'[^'\n]{6,}'|"[^"\n]{6,}"/g) || [];
  for (const t of strings) {
    if (!/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i.test(t)) continue;
    if (t.includes('—')) bump('C1_em_dash_in_copy', f);
    if (/(?<!\p{L})(nhé|nha|nè)(?!\p{L})/iu.test(t)) bump('C2_chatty_particle_in_ui', f);
    if (/!/.test(t.replace(/!==?|!\w/g, ''))) bump('C3_exclamation_in_ui', f);
  }
}

m.T2_distinct_font_size = sets.fontSize.size;
m.T3_distinct_radius = sets.radius.size;
m.T4_distinct_shadow = sets.shadow.size;
m.M6_distinct_duration = sets.duration.size;
m.M7_anim_files_without_reduced_motion = Math.max(0, animFiles - reducedMotionFiles);

// Font: đếm họ chữ tải từ index.html
const html = fs.existsSync(path.join(ROOT, 'index.html')) ? fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') : '';
const fam = new Set();
for (const u of html.match(/fonts\.googleapis\.com\/css2\?[^"']+/g) || []) for (const x of u.matchAll(/family=([^:&]+)/g)) fam.add(x[1]);
m.F1_webfont_families = fam.size;
m.F2_cdn_css_dependency = (html.match(/<link[^>]+(cdn\.jsdelivr|cdnjs|unpkg)[^>]+stylesheet|<link[^>]+stylesheet[^>]+(cdn\.jsdelivr|cdnjs|unpkg)/g) || []).length
  + (html.match(/rel="preload"[^>]+as="style"[^>]+(cdn\.jsdelivr|cdnjs|unpkg)/g) || []).length;

// "Càng ít càng tốt" trừ A1, A2 (càng nhiều càng tốt)
const HIGHER_IS_BETTER = new Set(['A1_focus_visible', 'A2_active_state']);

const keys = Object.keys(m).sort();
const args = new Set(process.argv.slice(2));
const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;

console.log('\nCOWDI UI-FEEL LINT');
console.log('─'.repeat(64));
let worse = 0;
for (const k of keys) {
  const b = base?.[k];
  let mark = '';
  if (b !== undefined) {
    const regress = HIGHER_IS_BETTER.has(k) ? m[k] < b : m[k] > b;
    if (regress) { mark = `  ▲ xấu đi (baseline ${b})`; worse++; }
    else if (m[k] !== b) mark = `  ✓ (baseline ${b})`;
  }
  console.log(`${k.padEnd(42)} ${String(m[k]).padStart(6)}${mark}`);
}
console.log('─'.repeat(64));
if (args.has('--top')) {
  for (const k of Object.keys(top)) {
    const t = Object.entries(top[k]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    console.log(`\n${k}`); for (const [f, n] of t) console.log(`  ${String(n).padStart(5)}  ${f}`);
  }
}
if (args.has('--write-baseline')) {
  fs.writeFileSync(BASELINE, JSON.stringify(m, null, 2) + '\n');
  console.log(`Đã ghi baseline: ${path.relative(ROOT, BASELINE)}`);
}
if (args.has('--ratchet')) {
  if (!base) { console.error('Chưa có baseline. Chạy --write-baseline trước.'); process.exit(2); }
  if (worse) { console.error(`FAIL: ${worse} chỉ số xấu đi so với baseline.`); process.exit(1); }
  console.log('PASS: không chỉ số nào xấu đi.');
}
