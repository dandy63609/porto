import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import admin from './admin/server.js';

// npm run admin        -> the website and the admin page, on your computer
// npm run build        -> the website in dist/ (what gets put online)
// npm run build:single -> the same with all code inside one index.html, in dist-single/
export default defineConfig(({ mode }) => ({
  base: './',
  optimizeDeps: { entries: ['index.html', 'admin.html'], include: ['pdfjs-dist'] },
  plugins: [react(), admin(), mode === 'single' && viteSingleFile()],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 1000 }
}));
