import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function copyGameRuntimeAssets() {
  return {
    name: 'copy-glass-labyrinth-runtime-assets',
    closeBundle() {
      const root = process.cwd();
      const dist = path.resolve(root, 'dist');
      const items = [
        'three_with_gltf.min.js',
        'favicon.ico',
        'favicon.png',
        'manifest.json',
        'sw.js',
        'models',
        'textures',
        'audio',
        'sfx',
        'items',
        'moonskai'
      ];
      for (const item of items) {
        const src = path.resolve(root, item);
        const dest = path.resolve(dist, item);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true, force: true });
        }
      }
    }
  };
}

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500
  },
  plugins: [copyGameRuntimeAssets()]
});
