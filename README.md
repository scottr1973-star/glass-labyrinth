# Glass Labyrinth — Three.js + Moonskai Game Engine v0.2

A non-violent, whimsical, surreal 3D exploration adventure starring **Glim the Prism-Fox Gecko** and **Pip the Prism Sprite**, built with **Three.js**, **Vite**, and the cohesive **Moonskai Game Engine Suite v0.2**.

## What's Inside This Repository
- **Moonskai Game Engine Suite v0.2 (`engine/`)**: All 12 original v0.1 engine modules plus Studio PBR/IBL lighting (`engines/studio`), 3D Gravity-Walk (`engines/gravity`), MCE V5 Character Runtime (`engines/characters`), and Unified Core Orchestrator (`engines/core`).
- **19 Real Rigged MCE V5 Characters (Full LOD0)** in `public/assets/characters/` — Glim, Pip, Lyra, Orion, Sora, Balthazar, Lumia, Tumble, Vexel, Lumina-Drift, Barnaby, Kiri, Clink, Chronos-Pip, Oolong, Aurelia, Nimbus, Captain Octavius, and Mochi.
- **76 Real Character Voice Clips** (`public/assets/voices/`) wired directly to real-time Web Audio RMS **`Talk_Jaw` lip-sync**.
- **8 Full 1024×1024 Seamless PBR Architectural Texture Sets (24 Maps)** (`public/assets/textures/`: `_albedo.jpg`, Sobel `_normal.jpg`, cavity/roughness `_orm.jpg`).
- **8 Real 3D Collectible & Gadget GLBs + 8 Real 512px Transparent PNG HUD Icons** (`public/assets/items/`).
- **16 Real Studio SFX WAVs** (`public/assets/sfx/`).
- **6 Interconnected Art-Directed Wings** (`src/levels/buildWorld.js`):
  1. **Grand Atrium Hub** — Cathedral marble compass plaza, 8 fluted columns, stained-glass rose canopy, rotating celestial brass astrolabe, 5 portal arches.
  2. **Prism Light-Beam Gallery (North)** — 3 rotatable Sunbeam Focusing Lenses projecting live volumetric beams to the Crystal Receiver → Solar Prism Key #1.
  3. **Escher Gravity-Walk Gallery (East)** — 3 Gravity-Flip Charm pads that smoothly rotate Glim onto the glass walls and upside-down ceiling → Solar Prism Key #2.
  4. **Acoustic Chime Hall & Geode Cavern (West)** — Amethyst crystal cavern with 4 Echo Chime Bells playing `C5 → E5 → G5 → C6` → Solar Prism Key #3.
  5. **Botanical Glasshouse & Tea House of Lanterns (South-West)** — Sea-glass moss pavers, mirror pond, glowing cedar-shoji Tea House, and cosmetic Prism Aura customizer.
  6. **Clockwork Observatory & Crystal Spire Finale (South-East)** — Starlit celestial dome & Grand Compass Star restoration finale.

## Run Locally
```bash
npm install
npm run dev
```

## Push Straight to GitHub
Every file in this repository is under 5 MB (GitHub-safe, no Git LFS required):
```bash
git init
git add .
git commit -m "Initial Glass Labyrinth build with Moonskai Engine v0.2 and real V5 assets"
git branch -M main
git remote add origin https://github.com/<your-username>/glass-labyrinth.git
git push -u origin main
```

## Controls
- **WASD / Arrows**: Move (`Shift` to sprint, `Space` to jump)
- **Mouse Drag / Scroll**: Orbit & zoom third-person camera
- **E**: Interact with lenses, gravity pads, chime bells, altars, or talk to any character
- **M**: Wing Fast-Travel & Tea House Prism Aura shop
- **1 / 2 / 3**: Live lighting presets (Sunlit Cathedral / Golden Sunset / Moonlit Starlight)
