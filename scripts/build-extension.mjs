/**
 * scripts/build-extension.mjs
 * Đóng gói tiện ích mở rộng trình duyệt Cowdi Dict (Manifest V3) ra thư mục dist-extension/
 * - Chế độ Dev (mặc định): npm run ext:build
 * - Chế độ Store (.zip sạch quyền cho Chrome Web Store / Edge Add-ons): npm run ext:store
 */
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const isStoreBuild = process.argv.includes('--store');

// 1. Luôn làm mới cowdi-lexicon.json và bộ icon trước khi build
await import('./build-dict-pack.mjs');

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outDir = join(root, 'dist-extension');
const extPublicDir = join(root, 'extension', 'public');

rmSync(outDir, { recursive: true, force: true });

// 2. Build giao diện Popup React (dist-extension/popup/)
await build({
  configFile: false,
  root: join(root, 'extension', 'src', 'popup'),
  base: './',
  publicDir: false,
  plugins: [react()],
  logLevel: 'warn',
  build: {
    outDir: join(outDir, 'popup'),
    emptyOutDir: true,
  },
});

// 3. Build Background Service Worker (dist-extension/background.js — ESM)
await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: false,
    lib: {
      entry: join(root, 'extension', 'src', 'background', 'index.js'),
      formats: ['es'],
      fileName: () => 'background.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

// 4. Build Content Script (dist-extension/content.js — IIFE tự thân kèm CSS trong Shadow DOM)
await build({
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: false,
    lib: {
      entry: join(root, 'extension', 'src', 'content', 'index.js'),
      name: 'CowdiDictContent',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
  },
});

// 5. Sao chép manifest.json, cowdi-lexicon.json và icons/ vào dist-extension/
cpSync(extPublicDir, outDir, { recursive: true });

// 6. Nếu là bản nộp Chrome Web Store (--store): lược bỏ quyền dev thừa & đóng gói .zip
const manifestOutPath = join(outDir, 'manifest.json');
const manifestObj = JSON.parse(readFileSync(manifestOutPath, 'utf8'));

if (isStoreBuild) {
  manifestObj.permissions = (manifestObj.permissions || []).filter((p) => p !== 'scripting');
  manifestObj.host_permissions = [
    'https://translate.googleapis.com/*',
    'https://api.dictionaryapi.dev/*',
    'https://api.mymemory.translated.net/*',
    'https://cowdi.net/*',
    'https://*.cowdi.net/*',
  ];
  manifestObj.externally_connectable = {
    matches: ['https://cowdi.net/*', 'https://*.cowdi.net/*'],
  };
  writeFileSync(manifestOutPath, JSON.stringify(manifestObj, null, 2));
}

const contentSizeKb = (statSync(join(outDir, 'content.js')).size / 1024).toFixed(1);
const bgSizeKb = (statSync(join(outDir, 'background.js')).size / 1024).toFixed(1);

console.log(`\nĐã đóng gói Cowdi Dict (${isStoreBuild ? 'STORE' : 'DEV'}) tại: dist-extension/`);
console.log(`   • content.js    : ${contentSizeKb} KB (mục tiêu < 50 KB)`);
console.log(`   • background.js : ${bgSizeKb} KB`);

if (isStoreBuild) {
  const zipName = `cowdi-dict-store-v${manifestObj.version}.zip`;
  const zipPath = join(root, zipName);
  rmSync(zipPath, { force: true });

  if (process.platform === 'win32') {
    const psScript = [
      'Add-Type -AssemblyName System.IO.Compression;',
      'Add-Type -AssemblyName System.IO.Compression.FileSystem;',
      `$src = (Resolve-Path "${outDir}").Path.TrimEnd('\\', '/');`,
      `$len = $src.Length + 1;`,
      `$fs = [System.IO.File]::Open("${zipPath}", [System.IO.FileMode]::Create);`,
      'try {',
      '  $zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create, $false);',
      '  try {',
      '    Get-ChildItem -Path $src -Recurse -File | ForEach-Object {',
      '      $entry = $_.FullName.Substring($len).Replace("\\", "/");',
      '      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entry, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null;',
      '    }',
      '  } finally { $zip.Dispose() }',
      '} finally { $fs.Dispose() }',
    ].join(' ');
    execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript]);
  } else {
    execFileSync('zip', ['-r', zipPath, '.'], { cwd: outDir });
  }
  const zipSizeKb = (statSync(zipPath).size / 1024).toFixed(1);
  console.log(`   • Gói nộp Store : ${zipName} (${zipSizeKb} KB)`);
} else {
  console.log('Mở chrome://extensions -> Developer mode -> Load unpacked -> chọn dist-extension/');
}
