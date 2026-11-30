import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static SPA build for Namecheap cPanel shared hosting.
// `npm run build` emits a fully self-contained dist/ folder (no Node runtime required).
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2019',
  },
});
