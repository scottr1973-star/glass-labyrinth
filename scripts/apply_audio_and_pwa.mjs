#!/usr/bin/env node
/**
 * Idempotent installer for Glass Labyrinth Audio & Evergreen PWA Patch.
 * - Wires PWA manifest, icons, mobile web app meta tags, and Service Worker in index.html
 * - Keeps evergreen "Glass Labyrinth | Moonskai Labs" branding
 * - Wires audio.setRoom(...) into src/main.js when wingBanner anchor is present
 *   (AudioManager also observes #hud-wing-name automatically as a built-in fallback)
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const indexPath = path.join(root, 'index.html');
const mainPath = path.join(root, 'src', 'main.js');

// 1. Patch index.html for full installable evergreen PWA
if (!fs.existsSync(indexPath)) {
  throw new Error('index.html not found in project root.');
}

let html = fs.readFileSync(indexPath, 'utf8');
let htmlChanged = false;

const pwaHeadBlock = `  <!-- Glass Labyrinth Evergreen PWA -->
  <link rel="manifest" href="./manifest.webmanifest" />
  <meta name="theme-color" content="#140f2d" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Glass Labyrinth" />
  <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png" />
  <link rel="apple-touch-icon" href="./icons/icon-192.png" />`;

if (!html.includes('manifest.webmanifest')) {
  if (!html.includes('</head>')) {
    throw new Error('Could not find </head> in index.html');
  }
  html = html.replace('</head>', `${pwaHeadBlock}\n</head>`);
  htmlChanged = true;
}

const swRegisterBlock = `  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  </script>`;

if (!html.includes("serviceWorker.register('./sw.js')")) {
  if (!html.includes('</body>')) {
    throw new Error('Could not find </body> in index.html');
  }
  html = html.replace('</body>', `${swRegisterBlock}\n</body>`);
  htmlChanged = true;
}

if (htmlChanged) {
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('✓ Patched index.html with Evergreen PWA manifest, icons, and Service Worker');
} else {
  console.log('✓ index.html already has Glass Labyrinth PWA wired');
}

// 2. Wire audio.setRoom(wingName) in src/main.js if anchor exists
if (fs.existsSync(mainPath)) {
  let mainSrc = fs.readFileSync(mainPath, 'utf8');
  if (mainSrc.includes('audio.setRoom(')) {
    console.log('✓ src/main.js already wires audio.setRoom()');
  } else {
    const anchor = 'wingBanner.textContent = world.getWingName(pPos.x, pPos.z);';
    if (mainSrc.includes(anchor)) {
      mainSrc = mainSrc.replace(
        anchor,
        `const currentWingName = world.getWingName(pPos.x, pPos.z);\n    wingBanner.textContent = currentWingName;\n    audio.setRoom(currentWingName);`
      );
      fs.writeFileSync(mainPath, mainSrc, 'utf8');
      console.log('✓ Patched src/main.js to drive room-specific whimsical music');
    } else {
      console.log('ℹ src/main.js uses custom wing banner code — AudioManager auto-observer will track #hud-wing-name');
    }
  }
}
