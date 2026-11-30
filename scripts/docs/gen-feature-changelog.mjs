#!/usr/bin/env node
/**
 * Sinh Nhật ký thay đổi theo Chức năng (CHG-*) từ lịch sử Git.
 *
 * Quy tắc: docs/00-general/DOCP-COWDI-v2.0.md §7 · Danh mục chức năng: docs/00-general/REG-FEATURES.md
 *
 * Cách chạy:  npm run docs:changelog
 *
 * - Mỗi chức năng có 1 file docs/01-project-management/changelog/CHG-<MÃ>.md.
 * - Script CHỈ ghi đè phần nằm giữa 2 dấu mốc <!-- AUTO:START --> và <!-- AUTO:END -->.
 *   Phần người viết (tóm tắt quá trình phát triển, quyết định, ghi chú) nằm ngoài dấu mốc được giữ nguyên.
 * - File CHG-INDEX.md là bảng tổng hợp theo ngày: ngày nào, ai, chức năng gì, làm gì.
 * - Commit được gán chức năng theo "scope" của Conventional Commits, ví dụ `feat(arena): ...` → ARENA.
 *   Commit cũ không có scope được gán theo từ khoá. Muốn gán đúng → đặt scope đúng mã chức năng khi commit.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'docs/01-project-management/changelog');

// ── 1. Danh mục chức năng (đồng bộ với REG-FEATURES.md) ──────────────────────
export const FEATURES = [
  { id: 'FT-01', code: 'PLATFORM', name: 'Nền tảng, giao diện chung & tài khoản' },
  { id: 'FT-02', code: 'PATH', name: 'Lộ trình học, 3 nhóm người học & kiểm tra đầu vào' },
  { id: 'FT-03', code: 'LESSON', name: 'Bài học, nội dung & ôn tập' },
  { id: 'FT-04', code: 'QUESTION', name: 'Chất lượng ngân hàng câu hỏi' },
  { id: 'FT-05', code: 'SCREEN', name: 'Hệ thống Màn học (màn T/F, trộn 6 màn)' },
  { id: 'FT-06', code: 'STORY', name: 'Kịch bản dẫn nhập & cốt truyện' },
  { id: 'FT-07', code: 'FLASHCARD', name: 'Flashcard & từ vựng' },
  { id: 'FT-08', code: 'PET', name: 'Pet: bộ sưu tập, hình ảnh, chuyển động, Pet Director' },
  { id: 'FT-09', code: 'ECONOMY', name: 'Kinh tế: ví Sữa/Gem/Đá, cửa hàng, streak, đồ trang trí' },
  { id: 'FT-10', code: 'ARENA', name: 'Đấu trường & Duel' },
  { id: 'FT-11', code: 'GACHA', name: 'Gacha & quay pet' },
  { id: 'FT-12', code: 'FRIENDS', name: 'Bạn bè, mời bạn & chia sẻ' },
  { id: 'FT-13', code: 'ART', name: 'Mỹ thuật, icon & ảnh minh hoạ' },
  { id: 'FT-14', code: 'OPS', name: 'Build, cơ sở dữ liệu, deploy & PWA' },
  { id: 'FT-15', code: 'DOCS', name: 'Tài liệu & quản trị dự án' },
];

// ── 2. Tên người: tên Git → tên hiển thị (sửa ở đây khi có nhân sự mới) ──────
const PEOPLE = {
  'Nguyen Hong Son': 'Sonny',
  Sonny: 'Sonny',
  o0WhiteFox0o: 'Sonny',
  'Tran Trong Phuc': 'Trần Trọng Phúc',
  'Larry Ng': 'Larry Ng',
};

// ── 3. Gán chức năng theo scope ─────────────────────────────────────────────
const SCOPE = {
  PLATFORM: ['ui', 'nav', 'account', 'hud', 'sync', 'emoji'],
  PATH: ['path', 'learning-path', 'onboarding', 'server'],
  LESSON: ['content', 'lesson'],
  QUESTION: ['qa', 'validation', 'quiz-gen', 'placement'],
  SCREEN: ['screen-system', 'screens', 'lesson-session', 'mobile-speech', 'f06', 'boss,placement'],
  STORY: ['story', 'stage-intro'],
  FLASHCARD: ['flashcard', 'vocab'],
  PET: ['pet', 'pet-motion', 'pet-director', 'pet-rig', 'pet-stage', 'pet-mgmt', 'pet-lines'],
  ECONOMY: ['shop', 'wallet', 'economy', 'economy-v2', 'foundation', 'config', 'balance', 'cosmetics', 'dex'],
  ARENA: ['arena', 'arena,admin', 'mini-games', 'duel'],
  GACHA: ['gacha'],
  FRIENDS: ['friends', 'invite', 'share'],
  ART: ['art'],
  OPS: ['deploy', 'db', 'db,test', 'build', 'pwa', 'release', 'test', 'admin', 'data'],
  DOCS: ['task', 'progress', 'ieee', 'audit', 'docs,ux', 'docs', 'docs-restructure'],
};
const SCOPE_TO_CODE = new Map();
for (const [code, list] of Object.entries(SCOPE)) for (const s of list) SCOPE_TO_CODE.set(s, code);
// Mã chức năng viết thường luôn là scope hợp lệ: feat(arena) · docs(screen) · fix(ops)
for (const f of FEATURES) SCOPE_TO_CODE.set(f.code.toLowerCase(), f.code);

// Từ khoá cho commit không có scope (commit cũ trước 11/2026). Thứ tự = độ ưu tiên.
const KEYWORDS = [
  ['STORY', /story|dẫn nhập|kịch bản|lời dẫn/i],
  ['SCREEN', /sceen|screen/i],
  ['FLASHCARD', /flashcard|auto read|vocab|từ vựng/i],
  ['ARENA', /duel|đấu trường|arena/i],
  ['FRIENDS', /share|chiến lượt|friend|kết bạn|invite/i],
  ['PET', /pet|bamboo|storm|draco|pumpkin|ginseng|foxie|flippy|leafy|leo image|pingu/i],
  ['LESSON', /lesson|lession|bài học|ielts|minigame|ghép cặp|quiz|skill nói|lessons/i],
  ['PATH', /lộ trình|lo trinh|tiến trình|exp\b/i],
  ['OPS', /deploy|host|hiệu năng|pwa|build|server/i],
  ['DOCS', /seo|security|ieee|tiêu chuẩn|báo cáo|document|reference|memory|tài liệu|report/i],
  ['ART', /image|icon|ảnh/i],
];

const TYPE_VI = {
  feat: 'Tính năng', fix: 'Sửa lỗi', docs: 'Tài liệu', chore: 'Bảo trì', refactor: 'Tái cấu trúc',
  style: 'Giao diện', test: 'Kiểm thử', content: 'Nội dung', build: 'Build', perf: 'Hiệu năng',
  'docs+feat': 'Tính năng + Tài liệu',
};

// Commit scope chung (ui, docs…) nhưng nội dung rõ ràng thuộc chức năng khác.
const REFINE = [
  ['STORY', /stageintro|story|boss/i],
  ['SCREEN', /screen[- ]system|screenSystem|6-screen|\bF-\d\d|\bT-0\d/i],
  ['ECONOMY', /shop|wallet|milk/i],
  ['PATH', /map connectors|learning path|unit header|\bpath\b/i],
];

const firstMatch = (list, text) => (list.find(([, re]) => re.test(text)) || [])[0] || null;

export function classify(subject) {
  const m = subject.match(/^([a-z+]+)(?:\(([^)]*)\))?!?:\s*(.*)$/);
  if (!m) return { code: firstMatch(KEYWORDS, subject) || 'PLATFORM', type: '—', text: subject };
  const [, type, scope = '', rest] = m;
  const key = scope.trim().toLowerCase();
  let code = SCOPE_TO_CODE.get(key) || SCOPE_TO_CODE.get(key.split(',')[0]);
  if (!code) code = firstMatch(KEYWORDS, rest) || (type === 'docs' ? 'DOCS' : 'PLATFORM');
  if (code === 'PLATFORM' || code === 'DOCS') code = firstMatch(REFINE, rest) || code;
  return { code, type: TYPE_VI[type] || type, text: rest };
}

// ── 4. Đọc Git ───────────────────────────────────────────────────────────────
function readCommits() {
  const out = execFileSync('git', ['log', '--no-merges', '--date=short', '--format=%ad%x1f%an%x1f%h%x1f%s'], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  return out.trim().split('\n').filter(Boolean).map(line => {
    const [date, author, hash, subject] = line.split('\x1f');
    return { date, author: PEOPLE[author] || author, hash, subject, ...classify(subject) };
  });
}

const esc = s => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

function autoBlock(rows, withFeature) {
  const head = withFeature
    ? '| Ngày | Người | Chức năng | Loại | Nội dung (theo commit) | Commit |\n|---|---|---|---|---|---|'
    : '| Ngày | Người | Loại | Nội dung (theo commit) | Commit |\n|---|---|---|---|---|';
  const body = rows.map(r => withFeature
    ? `| ${r.date} | ${r.author} | [${r.code}](CHG-${r.code}.md) | ${r.type} | ${esc(r.text)} | \`${r.hash}\` |`
    : `| ${r.date} | ${r.author} | ${r.type} | ${esc(r.text)} | \`${r.hash}\` |`).join('\n');
  const people = {};
  for (const r of rows) people[r.author] = (people[r.author] || 0) + 1;
  const first = rows.at(-1)?.date ?? '—';
  const last = rows[0]?.date ?? '—';
  const summary = `> Sinh tự động bởi \`npm run docs:changelog\` — **không sửa tay trong khối này**.\n` +
    `> Số commit: **${rows.length}** · Từ **${first}** đến **${last}** · Người đóng góp: ` +
    Object.entries(people).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} (${n})`).join(', ') + '\n';
  return `<!-- AUTO:START -->\n${summary}\n${head}\n${body}\n<!-- AUTO:END -->`;
}

function upsert(file, skeleton, block) {
  let txt = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : skeleton;
  if (txt.includes('<!-- AUTO:START -->')) {
    txt = txt.replace(/<!-- AUTO:START -->[\s\S]*?<!-- AUTO:END -->/, block);
  } else {
    txt = `${txt.trimEnd()}\n\n${block}\n`;
  }
  fs.writeFileSync(file, txt);
}

function skeletonFor(f) {
  return `# CHG-${f.code} — Nhật ký thay đổi: ${f.name}

| Mục | Giá trị |
|---|---|
| Mã chức năng | \`${f.id}\` · \`${f.code}\` |
| Loại tài liệu | CHG — Nhật ký thay đổi theo chức năng (tài liệu sống) |
| Hồ sơ chức năng | [REG-FEATURES §${f.id}](../../00-general/REG-FEATURES.md#${f.id.toLowerCase()}) |

## 1. Quá trình phát triển (người viết tóm tắt)

> Viết theo mốc: ngày · ai · thay đổi gì · vì sao. Mới nhất ở trên.

| Ngày | Người | Mốc / thay đổi chính | Tài liệu / commit |
|---|---|---|---|

## 2. Toàn bộ commit (tự động)
`;
}


// Lần sửa nội dung gần nhất của từng tài liệu (bỏ qua commit chỉ đổi tên/sửa link hàng loạt).
const IGNORE_FOR_DOC_DATE = /^docs\(docs-restructure\)/;
function docLastUpdates() {
  const files = execFileSync('git', ['ls-files', 'docs', 'README.md', 'TASK.md'], { cwd: ROOT, encoding: 'utf8' })
    .trim().split('\n')
    .filter(f => f.endsWith('.md') && !f.includes('/changelog/') && !f.includes('/briefs/') && !f.includes('/_archive/'));
  return files.map(f => {
    const log = execFileSync('git', ['log', '--follow', '--date=short', '--format=%ad%x1f%an%x1f%h%x1f%s', '--', f], {
      cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    }).trim().split('\n').filter(Boolean).map(l => l.split('\x1f'));
    const real = log.find(([, , , subj]) => !IGNORE_FOR_DOC_DATE.test(subj)) || log[0];
    if (!real) return { f, date: '—', author: '—', hash: '', subject: 'chưa commit' };
    const [date, author, hash, subject] = real;
    return { f, date, author: PEOPLE[author] || author, hash, subject, count: log.length };
  }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.f.localeCompare(b.f));
}

// ── 5. Chạy ──────────────────────────────────────────────────────────────────
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const commits = readCommits();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const f of FEATURES) {
    const rows = commits.filter(c => c.code === f.code);
    upsert(path.join(OUT_DIR, `CHG-${f.code}.md`), skeletonFor(f), autoBlock(rows, false));
  }
  const counts = FEATURES.map(f => `| \`${f.id}\` | [${f.code}](CHG-${f.code}.md) | ${f.name} | ${commits.filter(c => c.code === f.code).length} | ${commits.find(c => c.code === f.code)?.date ?? '—'} |`).join('\n');
  const indexSkeleton = `# CHG-INDEX — Nhật ký thay đổi toàn dự án theo ngày

> Trả lời nhanh: **ngày nào · ai · cập nhật chức năng gì · làm gì**. Xem từng chức năng ở các file \`CHG-<MÃ>.md\` cùng thư mục.
> Quy tắc: [DOCP-COWDI-v2.0 §7](../../00-general/DOCP-COWDI-v2.0.md) · Danh mục chức năng: [REG-FEATURES](../../00-general/REG-FEATURES.md)

## 1. Theo chức năng
<!-- COUNTS:START -->
<!-- COUNTS:END -->

## 3. Theo ngày (mới nhất ở trên)
`;
  const indexFile = path.join(OUT_DIR, 'CHG-INDEX.md');
  upsert(indexFile, indexSkeleton, autoBlock(commits, true));
  let idx = fs.readFileSync(indexFile, 'utf8');
  idx = idx.replace(/<!-- COUNTS:START -->[\s\S]*?<!-- COUNTS:END -->/,
    `<!-- COUNTS:START -->\n| Mã | Chức năng | Tên | Số commit | Cập nhật gần nhất |\n|---|---|---|---|---|\n${counts}\n<!-- COUNTS:END -->`);
  const docs = docLastUpdates();
  const docTable = '| Tài liệu | Sửa nội dung gần nhất | Người | Commit | Số lần sửa |\n|---|---|---|---|---|\n' +
    docs.map(d => `| [${d.f.replace(/^docs\//, '')}](${path.relative(OUT_DIR, path.join(ROOT, d.f)).split(path.sep).join('/')}) | ${d.date} | ${d.author} | ${d.hash ? '`' + d.hash + '` ' + esc(d.subject).slice(0, 80) : d.subject} | ${d.count ?? 0} |`).join('\n');
  if (!idx.includes('<!-- DOCS:START -->')) idx = idx.replace('## 3. Theo ngày', '## 2. Tài liệu được sửa gần nhất\n<!-- DOCS:START -->\n<!-- DOCS:END -->\n\n## 3. Theo ngày');
  idx = idx.replace(/<!-- DOCS:START -->[\s\S]*?<!-- DOCS:END -->/,
    `<!-- DOCS:START -->\n> Bỏ qua commit \`docs(docs-restructure)\` (chỉ đổi tên / sửa link hàng loạt) để thấy người sửa nội dung thật.\n\n${docTable}\n<!-- DOCS:END -->`);
  fs.writeFileSync(indexFile, idx);
  console.log(`CHG: ${commits.length} commit → ${FEATURES.length} chức năng · ${path.relative(ROOT, OUT_DIR)}`);
}
