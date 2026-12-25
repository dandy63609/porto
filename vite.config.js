import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import admin from './admin/server.js';

// A tap leaves :hover stuck on a phone, so every hover style is moved behind "this device really has a mouse".
const hoverOnlyWithMouse = {
  postcssPlugin: 'hover-only-with-mouse',
  Rule(rule, { AtRule }) {
    if (!rule.selector.includes(':hover') || rule.parent.name === 'media' && /hover/.test(rule.parent.params)) return;
    const hover = rule.selectors.filter(s => s.includes(':hover')), rest = rule.selectors.filter(s => !s.includes(':hover'));
    const media = new AtRule({ name: 'media', params: '(hover: hover) and (pointer: fine)' });
    media.append(rule.clone({ selectors: hover }));
    rule.after(media);
    if (rest.length) rule.selectors = rest; else rule.remove();
  }
};

// npm run admin        -> the website and the admin page, on your computer
// npm run build        -> the website in dist/ (what gets put online)
// npm run build:single -> the same with all code inside one index.html, in dist-single/
export default defineConfig(({ mode }) => ({
  base: './',
  optimizeDeps: { entries: ['index.html', 'admin.html'], include: ['pdfjs-dist'] },
  css: { postcss: { plugins: [hoverOnlyWithMouse] } },
  plugins: [react(), admin(), mode === 'single' && viteSingleFile()],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 1000 }
}));
