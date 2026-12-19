# Moonskai Game Engine Suite v0.3 — "Studio Pro" Architecture

Built to be a fast, zero-bloat, browser-first 3D game engine (`< 1 MB` pure ES modules vs. 10–30 MB Unity/Godot WebGL exports) that brings the best ideas from **Godot 4**, **Unity**, **Blender EEVEE Next**, **PlayCanvas**, and **Babylon.js** into one cohesive Three.js foundation.

## What Was Incorporated Into v0.3 (`engine/engines/`)
| Inspiration | Engine Module | What It Gives Moonskai Games |
|---|---|---|
| **Godot 4 Signals** | `engines/signals/index.mjs` | Decoupled `on / once / off / emit` event bus so gameplay, HUD, audio, and puzzles never tangle. |
| **Unity Prefabs & ECS** | `engines/ecs/index.mjs` | `definePrefab`, `instantiate`, `query`, and `serialize()` to JSON for data-driven levels and future visual editors. |
| **Blender EEVEE Next** | `engines/probes/index.mjs` + `engines/studio/index.mjs` | Real **Stained-Glass Caustic Gobo SpotLights** (`SpotLight.map`), on-demand **`CubeCamera` Reflection Probes**, ACESFilmic tone mapping, and selective `UnrealBloomPass`. |
| **PlayCanvas / GPU Batching** | `engines/probes/index.mjs` (`createInstancedBatch`) | Packs 120+ glowing crystal spires/props into **1 GPU draw call** for 60 FPS on phones and laptops. |
| **Babylon.js / Unity Inspector** | `engines/inspector/index.mjs` | Live **`F2` Studio Inspector** for tuning Exposure, Bloom Strength/Threshold, Gobo intensity, rebaking IBL probes, exporting scene JSON, and monitoring live FPS/Draws/Tris/Entities. |
| **Moonskai Character Engine V5** | `engines/characters/index.mjs` | 1-draw-call `OPAQUE` rigged GLB loader with `AnimationMixer` crossfade and live Web Audio RMS `Talk_Jaw` lip-sync. |
| **Escher Gravity-Walk** | `engines/gravity/index.mjs` | Smooth quaternion surface-normal walking across floors, walls, and ceilings. |

## Next Milestones Toward v1.0 ("Go-To Browser Game Builder")
1. **Visual Scene Editor Mode (PlayCanvas-style)**: Add `TransformControls` gizmos in `F2` Studio Inspector so you can click-drag any prop, character, or light in the browser and click **Export JSON** to save the level layout.
2. **WebGPU + TSL Node Shaders**: Upgrade `engines/studio` to detect `navigator.gpu` and run Three.js `WebGPURenderer` when available, falling back automatically to WebGL2.
3. **WASM Physics Adapter**: Optional drop-in Rapier/Havok rigidbody module for Photon Racer & action games while keeping lightweight AABB/Gravity-Walk for puzzle adventures.
