import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, 'engine')
    }
  },
  server: {
    port: 5173,
    open: true
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500
  }
});
