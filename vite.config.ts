import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 약관·처리방침 시행일 = 배포(빌드)한 날, 한국 시간 기준
const deployDate = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replaceAll('-', '.');

export default defineConfig({
  plugins: [react()],
  define: { __DEPLOY_DATE__: JSON.stringify(deployDate) },
  build: { rollupOptions: { output: { manualChunks: { 'lunar-calendar': ['lunar-javascript'] } } } },
});
