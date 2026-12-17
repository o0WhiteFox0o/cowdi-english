import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/', // Đổi từ '/cowdi/' thành '/'
  define: {
    __BUILD_ID__: JSON.stringify('dev'),
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  server: {
    port: 5173,
    strictPort: true,
    open: true,
    proxy: {
      '/storage': 'http://localhost:3001',
    },
  },
});
