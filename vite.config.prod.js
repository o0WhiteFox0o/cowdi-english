import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function computeBuildId() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  let hash = 'local';
  try {
    hash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch { /* ignore */ }
  return `${dd}/${mm} ${hh}:${mi} · ${hash}`;
}

const BUILD_ID = computeBuildId();
const MAX_PRECACHE_BYTES = 8 * 1024 * 1024;

function emitVersionAndCheckPrecache() {
  return {
    name: 'cowdi-version-and-precache-guard',
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist-prod');
      if (!fs.existsSync(outDir)) return;
      fs.writeFileSync(
        path.join(outDir, 'version.json'),
        JSON.stringify({ build: BUILD_ID, generatedAt: new Date().toISOString() }, null, 2) + '\n',
        'utf8'
      );
      // Kiểm tra tổng dung lượng precache trong sw.js (fail build nếu > 8 MB, §1.2c)
      const swPath = path.join(outDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const swText = fs.readFileSync(swPath, 'utf8');
        const urls = [...swText.matchAll(/"url":"([^"]+)"/g)].map((m) => m[1]);
        let total = 0;
        for (const u of urls) {
          const fp = path.join(outDir, u.replace(/^\//, ''));
          if (fs.existsSync(fp)) total += fs.statSync(fp).size;
        }
        const mb = (total / (1024 * 1024)).toFixed(2);
        console.log(`[cowdi-build] BUILD_ID="${BUILD_ID}" | precache: ${urls.length} files (${mb} MB)`);
        if (total > MAX_PRECACHE_BYTES) {
          throw new Error(`[cowdi-build] Precache quá 8 MB (${mb} MB)! Kiểm tra lại globPatterns.`);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['assets/images/logo/MiniLogoCowdi.svg', 'assets/images/logo/Logo_Cowdi.svg'],
      manifest: {
        name: 'Cowdi English',
        short_name: 'Cowdi',
        description: 'Học tiếng Anh mỗi ngày cùng pet ảo — Luyện IELTS, TOEIC và CEFR',
        theme_color: '#FF6B9D',
        background_color: '#FFF8F0',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        lang: 'vi',
        categories: ['education'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
        shortcuts: [
          {
            name: 'Luyện tập ngay',
            short_name: 'Luyện tập',
            url: '/practice',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
          },
          {
            name: 'Mini Games',
            short_name: 'Mini Games',
            url: '/mini-games',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
          },
        ],
      },
      injectManifest: {
        // Chỉ precache app shell (< 8 MB); mọi ảnh /image/**, /cards/**, /audio/** dùng runtime CacheFirst (§1.2c)
        globPatterns: ['**/*.{js,css,html,woff2}', 'pwa-*.{png,webp}', 'assets/images/logo/**'],
        globIgnores: ['**/reset.html', '**/voice-check.html', '**/cards/**', '**/ocr/**', '**/audio/**', '**/image/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      devOptions: {
        enabled: false,
      },
    }),
    emitVersionAndCheckPrecache(),
  ],
  base: '/',
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    'import.meta.env.VITE_API_URL': JSON.stringify('https://cowdi.net'),
  },
  build: {
    outDir: 'dist-prod',
    sourcemap: false,
    cssMinify: true,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            if (id.includes('/src/data/lessons/')) return 'data-lessons';
            if (id.includes('/src/data/vocab/')) return 'data-vocab';
            if (id.includes('/src/data/quiz/')) return 'data-quiz';
            return undefined;
          }
          if (id.includes('react-router')) return 'router';
          if (id.includes('react-dom')) return 'react-dom';
          if (id.includes('/react/')) return 'react';
          return 'vendor';
        },
      },
    },
  },
});
