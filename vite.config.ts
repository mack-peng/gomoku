import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const minitoolHtml = () => ({
  name: 'minitool-html',
  apply: 'build' as const,
  async closeBundle() {
    const root = path.resolve(__dirname);
    copyFileSync(path.resolve(root, 'minitool.html'), path.resolve(root, 'dist', 'index.html'));
    await build({
      entryPoints: [path.resolve(root, 'src/workers/gomoku.worker.ts')],
      bundle: true,
      format: 'iife',
      target: ['es2017', 'chrome61'],
      minify: true,
      outfile: path.resolve(root, 'dist/assets/worker/gomoku-worker.js'),
      logLevel: 'silent',
    });
  },
});

export default defineConfig({
  base: './',
  server: {
    port: 3001,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  plugins: [react(), minitoolHtml()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    target: ['es2017', 'chrome61'],
    cssTarget: 'chrome61',
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/main.tsx'),
      output: {
        format: 'iife',
        name: 'CuteGomoku',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || '';
          if (name.endsWith('.css')) return 'style.css';
          return 'assets/[name]-[hash][extname]';
        },
      },
    },
  },
});
