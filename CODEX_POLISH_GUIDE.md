# Codex Polish & Deployment Guide — Glass Labyrinth

This repository is already playable end-to-end with all real MCE V5 character GLBs, 1024px PBR architectural texture sets, 3D items, PNG HUD icons, SFX, and voice lines wired into Moonskai Game Engine v0.2.

## High-Impact Polish Tasks for Codex
1. **True Surface-Normal Gravity-Walk Collision**: Upgrade `src/gameplay/GlimController.js` in the East Escher Gallery to raycast local surface normals (`engine/engines/gravity/index.mjs`) so Glim walks seamlessly up the curved glass wall and onto the upside-down Escher staircases with camera-up interpolation.
2. **Dynamic Caustics & Stained-Glass Gobos**: Add an animated caustic projection shader onto the Grand Atrium marble floor and Botanical Mirror Pond, plus stained-glass colored spotlights (`SpotLight.map`) casting rainbow patterns through the rose windows.
3. **LOD0/LOD1 Distance Switcher**: Optionally drop the `_LOD1.glb` variants into `public/assets/characters/` and enable automatic distance-based LOD swapping inside `engine/engines/characters/index.mjs` for 60 FPS on mobile devices.
4. **Ambient Spatial Soundscapes**: Attach `THREE.PositionalAudio` emitters to the Botanical Mirror Pond, Acoustic Chime Hall, and Clockwork Observatory astrolabe.
5. **Always Commit AND Push**: After verifying `npm run build` succeeds with zero errors, always run `git add -A && git commit -m "<summary>" && git push` so live deployments immediately reflect your work!
