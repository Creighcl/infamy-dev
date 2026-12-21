/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const FUNCTIONS_EMULATOR = 'http://127.0.0.1:5001/infamy-dev/us-central1';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/highscore/json': {
        target: FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/highscore\/json/, '/exportJson'),
      },
      '/highscore/xml': {
        target: FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/highscore\/xml/, '/exportXml'),
      },
      '/highscore/add': {
        target: FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/highscore\/add/, '/addHighScore'),
      },
      '/highscore/remove': {
        target: FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/highscore\/remove/, '/removeHighScore'),
      },
      '/highscore/reset': {
        target: FUNCTIONS_EMULATOR,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/highscore\/reset/, '/resetHighScore'),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    exclude: ['node_modules', 'functions/**'],
  },
});
