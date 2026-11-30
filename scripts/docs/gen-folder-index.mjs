#!/usr/bin/env node
/**
 * Sinh danh sách "Tài liệu trong thư mục" cho README của từng thư mục docs/NN-*
 * từ sổ đăng ký docs/00-general/REG-DOCUMENTS.md (nguồn duy nhất).
 *
 * Cách chạy:  npm run docs:update   (chạy cùng gen-feature-changelog)
 * Quy tắc:    docs/00-general/DOCP-COWDI-v2.0.md §9
 *
 * Mọi thứ phía trên dấu mốc <!-- file-index --> trong README được giữ nguyên;
 * phần từ dấu mốc tới cuối file được ghi lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DOCS = path.join(ROOT, 'docs');
const REG = path.join(DOCS, '00-general/REG-DOCUMENTS.md');
const MARK = '<!-- file-index -->';

const reg = fs.readFileSync(REG, 'utf8');
const byFolder = new Map();

for (const line of reg.split('\n')) {
  if (!line.startsWith('| ') || line.startsWith('| Loại') || line.startsWith('|---')) continue;
  const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());
  if (cells.length < 7) continue;
  const [type, title, fileCell, feature, ver, status] = cells;
  const m = fileCell.match(/\]\(([^)]+)\)/);
  if (!m) continue;
  const abs = path.resolve(path.dirname(REG), decodeURIComponent(m[1]));
  const rel = path.relative(DOCS, abs);
  if (rel.startsWith('..')) continue; // README.md, TASK.md ở gốc repo
  const top = rel.split(path.sep)[0];
  if (!/^\d\d-/.test(top)) continue;
  const folder = path.join(DOCS, top);
  // đổi mọi link trong ô File sang đường dẫn tương đối từ README thư mục
  const files = fileCell.replace(/\]\(([^)]+)\)/g, (_, l) => {
    const a = path.resolve(path.dirname(REG), decodeURIComponent(l));
    return `](${path.relative(folder, a).split(path.sep).join('/') || './'})`;
  });
  if (!byFolder.has(top)) byFolder.set(top, []);
  byFolder.get(top).push(`| ${type} | ${title} | ${files} | ${feature} | ${ver} | ${status} |`);
}

let n = 0;
for (const [top, rows] of byFolder) {
  const readme = path.join(DOCS, top, 'README.md');
  const head = fs.existsSync(readme) ? fs.readFileSync(readme, 'utf8') : `# ${top}\n\n`;
  const keep = head.includes(MARK) ? head.slice(0, head.indexOf(MARK)) : `${head.trimEnd()}\n\n`;
  const body = `${MARK}
## Tài liệu trong thư mục

> Sinh tự động từ [REG-DOCUMENTS](${path.relative(path.join(DOCS, top), REG).split(path.sep).join('/')}) bằng \`npm run docs:update\` — **sửa ở REG-DOCUMENTS, không sửa ở đây**.
> Chữ viết tắt: [GLO-ABBREVIATIONS](${path.relative(path.join(DOCS, top), path.join(DOCS, '00-general/GLO-ABBREVIATIONS.md')).split(path.sep).join('/')}).

| Loại | Tài liệu | File | Chức năng | Ver | Trạng thái |
|---|---|---|---|---|---|
${rows.join('\n')}
`;
  fs.writeFileSync(readme, keep + body);
  n++;
}
console.log(`README thư mục: ${n} file cập nhật từ REG-DOCUMENTS`);
