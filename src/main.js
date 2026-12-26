/**
 * Glass Labyrinth — Main Entry Point
 * Powered by Three.js + Moonskai Game Engine Suite v0.2
 * Features:
 *  - All 19 Real Rigged MCE V5 Characters (LOD0) + 76 Real Voice WAVs + Talk_Jaw Lip-Sync
 *  - All 8 Real 1024px PBR Architectural Texture Sets (Albedo + Normal + ORM)
 *  - All 8 Real 3D Item GLBs + 8 Real Transparent PNG HUD Icons + 16 Real SFX WAVs
 *  - EffectComposer + UnrealBloomPass + PMREMGenerator Environment Reflections
 *  - 6 Interconnected Wings + 3 Interactive Puzzles + Tea House Cosmetics + Auto-Save
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

import { createStudioEngine, createCharacterEngine, createSignalBus, createEcsWorld, createGoboSpotlight, createReflectionProbe, createStudioInspector, createLevelEditor, createCameraDirector, createVfxEngine, createQuestEngine, createQualityScaler } from '@engine/index.mjs';
import { NPC_CAST } from './data/castRegistry.js';
import { AudioManager } from './audio/AudioManager.js';
import { createPbrMaterialLibrary } from './world/pbrMaterials.js';
import { buildGlassLabyrinthWorld, WING_SPAWNS } from './levels/buildWorld.js';
import { createWorldStreamer } from './world/WorldStreamer.js';
import { installGrandkidsUpgrade } from './gameplay/GrandkidsUpgrade.js';
import { createMirrorController } from './gameplay/MirrorController.js';
import { installInvertedKingdom } from './world/InvertedKingdom.js';
import { installReleasePolish } from './gameplay/ReleasePolish.js';
import { GlimController } from './gameplay/GlimController.js';

const SAVE_KEY = 'moonskai_glass_labyrinth_v02_save';

const state = {
  shards: new Set(),
  butterflies: new Set(),
  keysUnlocked: new Set(),
  finaleCompleted: false,
  preset: 'sunlit',
  aura: 'aqua',
  activeDialogue: null,
  dialogueStep: 0,
  modalOpen: false
};

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    (data.shards || []).forEach((s) => state.shards.add(s));
    (data.butterflies || []).forEach((b) => state.butterflies.add(b));
    (data.keysUnlocked || []).forEach((k) => state.keysUnlocked.add(k));
    if (data.preset) state.preset = data.preset;
    if (data.aura) state.aura = data.aura;
    state.finaleCompleted = Boolean(data.finaleCompleted);
  } catch {}
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      shards: [...state.shards],
      butterflies: [...state.butterflies],
      keysUnlocked: [...state.keysUnlocked],
      preset: state.preset,
      aura: state.aura,
      finaleCompleted: state.finaleCompleted
    }));
  } catch {}
}

function showToast(msg, duration = 3200) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hud-hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hud-hidden'), duration);
}

function setLoadingProgress(pct, text) {
  const bar = document.getElementById('loading-bar');
  const status = document.getElementById('loading-status');
  if (bar) bar.style.width = `${Math.round(pct * 100)}%`;
  if (status && text) status.textContent = text;
}

function updateHudCounters() {
  document.getElementById('hud-shards').textContent = state.shards.size;
  document.getElementById('hud-keys').textContent = state.keysUnlocked.size;
  document.getElementById('hud-butterflies').textContent = state.butterflies.size;

  const obj = document.getElementById('hud-objective');
  if (state.finaleCompleted) {
    obj.textContent = '✦ Grand Prism Restored — Explore freely!';
  } else if (state.keysUnlocked.size >= 3) {
    obj.textContent = 'All 3 Keys found! Visit the Observatory (SE)!';
  } else {
    obj.textContent = `Restore the Grand Prism (${state.keysUnlocked.size}/3 Keys)`;
  }
}

async function boot() {
  loadSave();
  // v11.3 Hard Splash-Screen Failsafe: never stay stuck on loading screen
  let _splashHidden = false;
  const hideSplashNow = () => {
    if (_splashHidden) return;
    _splashHidden = true;
    document.getElementById('loading-screen')?.classList.add('hud-hidden');
    document.getElementById('hud-top')?.classList.remove('hud-hidden');
    document.getElementById('controls-bar')?.classList.remove('hud-hidden');
  };
  // v11.4: Splash hides strictly after Frame 1 renders cleanly!

  const canvas = document.getElementById('gl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 260);

  // Studio Engine (Moonskai v0.2) — Procedural PMREM IBL + Sun/Fill/Rim + Atmosphere Presets
  const studio = createStudioEngine(THREE, scene, renderer);
  studio.applyPreset(state.preset);
  if (studio.lights?.sun) {
    const sun = studio.lights.sun;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 52;
    sun.shadow.camera.bottom = -52;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0005;
  }

  // v11.3 Direct-Render Zero-Freeze Mode: skip unused EffectComposer GPU framebuffers completely
  const bloomPass = { enabled: false, strength: 0, radius: 0, threshold: 1 };

  // Moonskai Engine v0.4 — Quality Scaler, Camera Director, GPU VFX, Quests
  const quality = createQualityScaler(renderer, bloomPass);
  const director = createCameraDirector(THREE, camera);
  const vfx = createVfxEngine(THREE, scene);

  // Moonskai Engine v0.3 — Godot-style Signal Bus + Unity-style ECS World
  const signals = createSignalBus();
  const ecs = createEcsWorld();
  ecs.definePrefab('npc', (data) => ({ transform: data.position, role: data.role, wing: data.wing }));
  ecs.definePrefab('shard', (data) => ({ collectible: true, id: data.id }));

  // Moonskai Engine v0.3 — Blender EEVEE-style Stained-Glass Caustic Gobo SpotLight
  const atriumGobo = createGoboSpotlight(THREE, {
    textureUrl: './assets/textures/gobo_stained_glass_caustic.jpg',
    position: [0, 17.5, 0],
    target: [0, 0, 0],
    intensity: 175,
    distance: 42,
    angle: Math.PI / 2.6,
    penumbra: 0.55
  });
  atriumGobo.addTo(scene);

  // Moonskai Engine v0.3 — On-Demand Local Reflection Probe (CubeCamera)
  const reflectionProbe = createReflectionProbe(THREE, { resolution: 256, position: [0, 3.8, 0] });

  // Atmospheric floating prism dust motes
  const moteGeo = new THREE.BufferGeometry();
  const moteCount = 360;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 110;
    motePos[i * 3 + 1] = 0.8 + Math.random() * 18;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 110;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0xaef6ff, size: 0.16, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(motes);

  // Managers
  const audio = new AudioManager();
  const gltfLoader = new GLTFLoader();
  const charEngine = createCharacterEngine(THREE, GLTFLoader);
  const mats = createPbrMaterialLibrary(renderer);

  setLoadingProgress(0.08, 'Building the 6 interconnected Glass Labyrinth wings…');
  const world = await buildGlassLabyrinthWorld(scene, mats, gltfLoader, (p) => {
    setLoadingProgress(p, 'Loading 3D collectible GLBs & 1024px PBR architectural textures…');
  });

  // Restore saved shard/butterfly state
  world.shards.forEach((s) => {
    if (state.shards.has(s.id)) { s.collected = true; s.obj.visible = false; }
  });
  world.butterflies.forEach((b) => {
    if (state.butterflies.has(b.id)) { b.collected = true; b.obj.visible = false; }
  });

  let mirrorController = null;

  // v11.4 Instant-Render: Create player controller synchronously so 3D world renders IMMEDIATELY!
  setLoadingProgress(0.65, 'Entering the Grand Atrium…');
  const player = new GlimController(scene, camera, charEngine, audio);
  player.setAura(state.aura);
  // Temporary prism orb while Glim & Pip GLBs stream in asynchronously
  const tempGlimOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({ color: 0x56f0ff, emissive: 0x22aacc, emissiveIntensity: 0.7, roughness: 0.2 })
  );
  tempGlimOrb.position.y = 0.9;
  player.modelPivot.add(tempGlimOrb);

  // Instant-Boot: Load Kylie & Jaxsun in parallel first (~2s), stream the remaining 21 NPCs in the background!
  const npcInstances = [];
  const priorityIds = new Set(['kylie_kangaroo', 'jaxsun_rabbit']);
  const prioritySpecs = NPC_CAST.filter((sp) => priorityIds.has(sp.id));
  const grandkidRest = new Set(['grace_lynn_goose', 'hazel_hedgehog', 'skyler_swan', 'everly_emu']);
  const backgroundSpecs = [
    ...NPC_CAST.filter((sp) => grandkidRest.has(sp.id)),
    ...NPC_CAST.filter((sp) => !priorityIds.has(sp.id) && !grandkidRest.has(sp.id))
  ];

  async function spawnOneNpc(spec) {
    try {
      const rec = await Promise.race([
        charEngine.spawn(spec.id, spec.glb, { position: spec.position, scale: spec.scale }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('npc timeout')), 12000))
      ]);
      rec.root.rotation.y = spec.rotationY || 0;
      scene.add(rec.root);
      const entry = { spec, rec, basePos: new THREE.Vector3(...spec.position) };
      npcInstances.push(entry);
      ecs.instantiate('npc', { name: spec.name, position: spec.position, role: spec.role, wing: spec.wing });
      return entry;
    } catch (err) {
      console.warn('Could not load NPC:', spec.name, err);
      return null;
    }
  }

  setLoadingProgress(0.88, 'Lighting the stained-glass cathedral…');
  // v11.4: Do NOT block Frame 1 on network GLBs — stream Glim, Pip, Kylie & Jaxsun right after first render!

  // Register NPCs & Shards into Moonskai ECS + bake initial Reflection Probe
  world.shards.forEach((s) => ecs.instantiate('shard', { name: s.id, id: s.id }));
  // Direct render mode: skip HalfFloat CubeCamera bake for 100% mobile/desktop WebGL stability

  // Moonskai Engine v0.3 — Live F2 Studio Inspector (Babylon/Unity style)
  let inspector = { toggle() {}, tick() {} };
  try {
    inspector = createStudioInspector({
      renderer,
      scene,
      bloomPass,
      goboLight: atriumGobo?.light,
      reflectionProbe,
      ecs
    });
  } catch (e) { console.warn('StudioInspector warn:', e); }
  const btnStudio = document.getElementById('btn-studio');
  if (btnStudio) btnStudio.onclick = () => inspector.toggle();
  // Moonskai Engine v0.4 — 5-Quest Adventure Graph
  const quests = createQuestEngine(signals);
  quests.register({ id: 'q_shards', title: 'Gather Radiant Shards', description: 'Collect 5 Radiant Shards across the wings', target: 5, progress: Math.min(5, state.shards.size) });
  quests.register({ id: 'q_prism', title: 'Refract the North Sunbeams', description: 'Align all 3 Sunbeam Focusing Lenses in the North Wing', target: 1, progress: state.keysUnlocked.has('key_prism') ? 1 : 0 });
  quests.register({ id: 'q_gravity', title: 'Defy Escher\'s Gravity', description: 'Activate all 3 Gravity-Flip Pads in the East Gallery', target: 1, progress: state.keysUnlocked.has('key_gravity') ? 1 : 0 });
  quests.register({ id: 'q_chime', title: 'Resonate the Geode Chimes', description: 'Ring C5 → E5 → G5 → C6 in the West Geode Hall', target: 1, progress: state.keysUnlocked.has('key_chime') ? 1 : 0 });
  quests.register({ id: 'q_finale', title: 'Restore the Grand Compass Star', description: 'Deliver all 3 Keys to the Clockwork Observatory (SE)', target: 1, progress: state.finaleCompleted ? 1 : 0 });

  function renderQuestJournal() {
    const ul = document.getElementById('quest-list');
    if (!ul) return;
    ul.innerHTML = quests.getAll().map((q) => `
      <li class="${q.completed ? 'done' : ''}">
        <b>${q.completed ? '✓ ' : '◇ '}${q.title}</b>
        <span>${q.description} (${q.progress}/${q.target})</span>
      </li>
    `).join('');
  }
  renderQuestJournal();
  signals.on('quest:updated', renderQuestJournal);
  signals.on('quest:completed', (q) => {
    renderQuestJournal();
    showToast(`✦ Quest Completed: ${q.title}!`, 3800);
  });

  // Moonskai Engine v0.4 — Visual Level Editor (F3 TransformControls)
  let levelEditor = { toggle() {}, isDragging: false, isActive: false };
  try {
    levelEditor = createLevelEditor(THREE, TransformControls, {
      camera,
      renderer,
      scene,
      editableRoots: [world.worldGroup],
      onToggle: (on) => showToast(on ? '✎ Visual Level Editor Active — Click any prop/NPC (G/R/S)' : 'Returned to Play Mode')
    });
  } catch (e) { console.warn('LevelEditor warn:', e); }

  const btnEdit = document.getElementById('btn-edit');
  if (btnEdit) btnEdit.onclick = () => levelEditor.toggle();

  const questPanel = document.getElementById('quest-panel');
  const toggleQuests = () => questPanel.classList.toggle('hud-hidden');
  const btnQuests = document.getElementById('btn-quests');
  if (btnQuests) btnQuests.onclick = toggleQuests;
  const qClose = document.getElementById('quest-close');
  if (qClose) qClose.onclick = () => questPanel.classList.add('hud-hidden');

  const btnQuality = document.getElementById('btn-quality');
  if (btnQuality) {
    btnQuality.textContent = `⚡ ${quality.tier[0].toUpperCase() + quality.tier.slice(1)}`;
    btnQuality.onclick = () => {
      const next = quality.cycle();
      btnQuality.textContent = `⚡ ${next[0].toUpperCase() + next.slice(1)}`;
      showToast(`Graphics Quality: ${next.toUpperCase()}`);
    };
  }

  signals.on('key:unlocked', ({ title }) => showToast(`✦ Solar Prism Key Unlocked: ${title}! (${state.keysUnlocked.size}/3)`, 4500));

  // Prepare HUD counters (revealed right after first 3D frame renders!)
  setLoadingProgress(1.0, 'Welcome to the Glass Labyrinth!');
  updateHudCounters();

  // =========================================================================
  // DIALOGUE & INTERACTION SYSTEM
  // =========================================================================
  const dialogueBox = document.getElementById('dialogue-box');
  const dSpeaker = document.getElementById('dialogue-speaker');
  const dRole = document.getElementById('dialogue-role');
  const dText = document.getElementById('dialogue-text');

  function openDialogue(npc, lineType = 'greeting') {
    state.activeDialogue = npc;
    state.dialogueStep = lineType === 'greeting' ? 0 : 1;
    dSpeaker.textContent = npc.spec.name;
    dRole.textContent = npc.spec.role;
    dText.textContent = npc.spec.lines[lineType] || npc.spec.lines.greeting;
    dialogueBox.classList.remove('hud-hidden');

    if (npc.rec.actions.Wave) npc.rec.play('Wave', 0.2);
    else if (npc.rec.actions.Talk) npc.rec.play('Talk', 0.2);
    audio.playVoice(npc.spec.voices[lineType] || npc.spec.voices.greeting, npc.rec);
  }

  function closeDialogue() {
    if (state.activeDialogue && state.activeDialogue.rec.actions.Idle) {
      state.activeDialogue.rec.play('Idle', 0.25);
    }
    state.activeDialogue = null;
    dialogueBox.classList.add('hud-hidden');
    audio.stopVoice();
  }

  document.getElementById('dialogue-close').onclick = closeDialogue;
  document.getElementById('dialogue-next').onclick = () => {
    if (!state.activeDialogue) return;
    const order = ['greeting', 'banter', 'discovery'];
    state.dialogueStep = (state.dialogueStep + 1) % order.length;
    if (state.dialogueStep === 0) closeDialogue();
    else openDialogue(state.activeDialogue, order[state.dialogueStep]);
  };
  document.getElementById('dialogue-hint').onclick = () => {
    if (state.activeDialogue) openDialogue(state.activeDialogue, 'hint');
  };

  function unlockPrismKey(keyId, title, meshToHide = null) {
    if (state.keysUnlocked.has(keyId)) return;
    state.keysUnlocked.add(keyId);
    if (meshToHide) meshToHide.visible = true;
    audio.playSfx('key', 0.72);
    signals.emit('key:unlocked', { keyId, title });
    world.updateGrandPrismKeys?.(state.keysUnlocked.size);
    updateHudCounters();
    saveProgress();
  }

  function handleInteract(nearest) {
    if (!nearest) return;
    audio.unlock();

    if (nearest.kind === 'npc') {
      openDialogue(nearest.target, 'greeting');
      return;
    }

    const it = nearest.target;
    if (it.type === 'lens') {
      if (mirrorController && mirrorController.engage(it)) return;
      const puz = world.puzzles.prismPuzzle;
      it.lensObj.rotation.y += Math.PI / 3;
      puz.aligned[it.index] = true;
      it.beam.visible = true;
      it.statusRing.material.color.setHex(0x45f5ff);
      it.statusRing.material.emissive.setHex(0x45f5ff);
      audio.playSfx('beam', 0.6);
      const count = puz.aligned.filter(Boolean).length;
      showToast(`Sunbeam Lens #${it.index + 1} locked onto Crystal Receiver! (${count}/3)`);
      vfx.emitBurst(it.position, { color: 0xffe48a, count: 32 });
      if (count === 3 && !puz.solved) {
        puz.solved = true;
        quests.complete('q_prism');
        unlockPrismKey('key_prism', 'Prism Light-Beam Gallery', puz.keyMesh);
        vfx.emitShockwave(puz.keyMesh.position, { color: 0xffe48a, maxScale: 9 });
        director.playShot({
          toPos: new THREE.Vector3(6, 5.2, -39),
          lookAt: puz.keyMesh.position,
          duration: 2.8
        });
      }
    } else if (it.type === 'gravityPad') {
      const puz = world.puzzles.gravityPuzzle;
      player.setGravityMode(it.mode);
      puz.activated[it.index] = true;
      it.padMesh.material.emissive.setHex(0x45f5ff);
      const count = puz.activated.filter(Boolean).length;
      showToast(`Gravity Shifted: ${it.mode.toUpperCase()} (${count}/3 Escher Seals)`);
      vfx.emitShockwave(it.position, { color: 0xc878ff, maxScale: 7.5 });
      if (count === 3 && !puz.solved) {
        puz.solved = true;
        quests.complete('q_gravity');
        unlockPrismKey('key_gravity', 'Escher Gravity-Walk Gallery', puz.keyMesh);
        director.playShot({
          toPos: new THREE.Vector3(35, 6.0, 9.5),
          lookAt: puz.keyMesh.position,
          duration: 2.8
        });
      }
    } else if (it.type === 'chime') {
      const puz = world.puzzles.chimePuzzle;
      audio.playSfx(it.note, 0.7);
      it.bellObj.rotation.z = 0.28;
      setTimeout(() => { it.bellObj.rotation.z = 0; }, 220);
      const expected = puz.target[puz.sequence.length];
      if (it.note === expected) {
        puz.sequence.push(it.note);
        showToast(`Harmonic Note ${it.note.toUpperCase()} resonated! (${puz.sequence.length}/4)`);
        vfx.emitShockwave(it.position, { color: 0x56f0ff, maxScale: 6.0 });
        if (puz.sequence.length === 4 && !puz.solved) {
          puz.solved = true;
          quests.complete('q_chime');
          unlockPrismKey('key_chime', 'Acoustic Chime Hall', puz.keyMesh);
          vfx.emitBurst(puz.keyMesh.position, { color: 0x56f0ff, count: 44, speed: 7 });
          director.playShot({
            toPos: new THREE.Vector3(-34, 5.5, 6.5),
            lookAt: puz.keyMesh.position,
            duration: 2.8
          });
        }
      } else {
        puz.sequence = it.note === 'c5' ? ['c5'] : [];
        showToast('Resonance reset — ring ascending C5 → E5 → G5 → C6!');
      }
    } else if (it.type === 'finale') {
      if (state.keysUnlocked.size < 3) {
        showToast(`Bring all 3 Solar Prism Keys to awaken the Grand Compass Star (${state.keysUnlocked.size}/3)`);
      } else {
        state.finaleCompleted = true;
        quests.complete('q_finale');
        bloomPass.strength = 0.72;
        audio.playSfx('key', 0.85);
        vfx.emitBurst(it.starMesh.position, { color: 0xffe07d, count: 65, speed: 9, life: 1.5 });
        vfx.emitBurst(it.starMesh.position, { color: 0x56f0ff, count: 55, speed: 8, life: 1.4 });
        vfx.emitShockwave(it.starMesh.position, { color: 0xd085ff, maxScale: 14, life: 1.2 });
        director.playShot({
          toPos: new THREE.Vector3(24, 11.5, 24),
          lookAt: it.starMesh.position,
          duration: 4.2
        });
        showToast('✦ AURORA PRISM FINALE! You restored the entire Glass Labyrinth!', 6000);
        updateHudCounters();
        saveProgress();
      }
    }
  }

  // =========================================================================
  // UI BUTTONS & SHORTCUTS
  // =========================================================================
  const presets = ['sunlit', 'sunset', 'moonlit'];
  const presetLabels = { sunlit: '☀ Sunlit', sunset: '🌇 Sunset', moonlit: '🌙 Moonlit' };
  const btnPreset = document.getElementById('btn-preset');
  function applyPreset(name) {
    state.preset = name;
    studio.applyPreset(name);
    world.setSkyPreset?.(name);
    btnPreset.textContent = presetLabels[name] || name;
    saveProgress();
  }
  world.updateGrandPrismKeys?.(state.keysUnlocked.size);
  applyPreset(state.preset);
  btnPreset.onclick = () => {
    const next = presets[(presets.indexOf(state.preset) + 1) % presets.length];
    applyPreset(next);
  };

  const wingModal = document.getElementById('wing-modal');
  function toggleWingModal(force) {
    state.modalOpen = typeof force === 'boolean' ? force : !state.modalOpen;
    wingModal.classList.toggle('hud-hidden', !state.modalOpen);
  }
  document.getElementById('btn-map').onclick = () => toggleWingModal();
  document.getElementById('wing-modal-close').onclick = () => toggleWingModal(false);

  document.querySelectorAll('.wing-btn').forEach((btn) => {
    btn.onclick = () => {
      const sp = WING_SPAWNS[btn.dataset.wing];
      if (sp) {
        player.teleport(sp.pos, sp.yaw);
        showToast(`Glided to ${sp.name}`);
      }
      toggleWingModal(false);
    };
  });

  document.querySelectorAll('.aura-btn').forEach((btn) => {
    if (btn.dataset.aura === state.aura) btn.classList.add('active');
    else btn.classList.remove('active');
    btn.onclick = () => {
      document.querySelectorAll('.aura-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.aura = btn.dataset.aura;
      player.setAura(state.aura);
      audio.playSfx('shard', 0.5);
      showToast(`Glim's Prism Aura set to ${btn.textContent}!`);
      saveProgress();
    };
  });

  document.getElementById('btn-audio').onclick = (e) => {
    const muted = audio.toggleMute();
    e.target.textContent = muted ? '🔇' : '🔊';
  };

  let currentNearest = null;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE') {
      if (state.activeDialogue) document.getElementById('dialogue-next').click();
      else handleInteract(currentNearest);
    } else if (e.code === 'KeyM') {
      toggleWingModal();
    } else if (e.code === 'KeyJ') {
      toggleQuests();
    } else if (e.code === 'Escape') {
      closeDialogue();
      toggleWingModal(false);
    } else if (e.code === 'Digit1') applyPreset('sunlit');
    else if (e.code === 'Digit2') applyPreset('sunset');
    else if (e.code === 'Digit3') applyPreset('moonlit');
  });

  const touchInteract = document.getElementById('touch-interact');
  if (touchInteract) {
    touchInteract.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); handleInteract(currentNearest); });
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    // Direct renderer resize already applied
  });

  // =========================================================================
  // MAIN ANIMATION LOOP
  // =========================================================================
  // GL-D08: Moonskai World Streaming + Secret Tie-Dye Spiral + Spiral Dimension
  const worldStreamer = createWorldStreamer(THREE, {
    scene,
    surfaceField: world.surfaceField,
    getPlayerPos: () => player.root.position,
    setPlayerPos: (v) => {
      player.root.position.copy(v);
      if (player.velocity) player.velocity.set(0, 0, 0);
    },
    onRegionChanged: (_id, label) => {
      const b = document.getElementById('hud-wing-name');
      if (b) b.textContent = label;
    }
  });
  // Trippy swirling tie-dye SpiralDimension disabled for clean, headache-free stained-glass Grand Atrium
  const spiralDim = { update() { return false; } };

    // GL-D09 Adventure Expansion: All 6 Grandkids R06+ Upgrade, Continuous Mirror Aim, Inverted Kingdom & Gravity-Flip Jump
  let grandkidsUpgrade = { update() {}, registerNpc() {} };
  try { grandkidsUpgrade = installGrandkidsUpgrade({
    THREE, scene, friends: npcInstances, player, audio, state, openDialogue, closeDialogue, toggleWingModal
  }); } catch (e) { console.warn("GrandkidsUpgrade warn:", e); }

  // v11.3 Zero-Freeze Streaming:
  // 1) Load the other 4 Grandkids gently 1-by-1 AFTER gameplay is smoothly running (2.5s delay, 500ms gap)
  // 2) Load the remaining 17 wing NPCs ONLY when the player walks within 42m of them (1 at a time!)
  const otherGrandkids = backgroundSpecs.filter((sp) => grandkidRest.has(sp.id));
  const lazyWingSpecs = backgroundSpecs.filter((sp) => !grandkidRest.has(sp.id));
  const spawnedLazyIds = new Set();
  let lazyBusy = false;

  // v11.4 Progressive Non-Blocking Cast Streaming (runs AFTER 3D world is live at 60fps!)
  setTimeout(async () => {
    try {
      await player.init();
      player.setAura(state.aura);
      tempGlimOrb.visible = false;
    } catch (e) { console.warn('Glim/Pip stream warn:', e); }
    for (const sp of [...prioritySpecs, ...otherGrandkids]) {
      const entry = await spawnOneNpc(sp);
      if (entry) grandkidsUpgrade?.registerNpc?.(entry);
      await new Promise((res) => setTimeout(res, 450));
    }
  }, 400);

  function pumpProximityNpcs(pPos) {
    if (lazyBusy || lazyWingSpecs.length === 0) return;
    for (const sp of lazyWingSpecs) {
      if (spawnedLazyIds.has(sp.id)) continue;
      const dx = pPos.x - sp.position[0];
      const dz = pPos.z - sp.position[2];
      if (dx * dx + dz * dz < 42 * 42) {
        spawnedLazyIds.add(sp.id);
        lazyBusy = true;
        spawnOneNpc(sp).then((entry) => {
          if (entry) grandkidsUpgrade?.registerNpc?.(entry);
        }).finally(() => {
          setTimeout(() => { lazyBusy = false; }, 350);
        });
        break;
      }
    }
  }
  try {
    mirrorController = createMirrorController({
      THREE, world, audio, vfx, quests, director, showToast, unlockPrismKey
    });
  } catch (e) { console.warn('MirrorController warn:', e); }
  let invertedKingdom = { update() {} };
  try { invertedKingdom = installInvertedKingdom({
    THREE, scene, world, streamer: worldStreamer, player, audio, vfx, showToast, toggleWingModal, closeDialogue
  }); } catch (e) { console.warn("InvertedKingdom warn:", e); }

    // GL-D10 Release Polish: 3rd-person framing, mobile dual-joystick & Flip button, fullscreen, prismatic stardust
  let releasePolish = { update() {} };
  try { releasePolish = installReleasePolish({
    THREE, scene, renderer, player, invertedKingdom, audio, toggleWingModal, closeDialogue
  }); } catch (e) { console.warn("ReleasePolish warn:", e); }

    const clock = new THREE.Clock();
  const promptEl = document.getElementById('interact-prompt');
  const promptText = document.getElementById('interact-text');
  const wingBanner = document.getElementById('hud-wing-name');

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    let tunnelOwnsCam = false;
    try { tunnelOwnsCam = spiralDim.update(dt, elapsed, player.root.position, player); } catch {}
    try { grandkidsUpgrade.update(dt, elapsed, camera.position, player.root.position); } catch {}
    try { mirrorController?.update?.(dt, player.root.position); } catch {}
    try { invertedKingdom?.update?.(dt, elapsed, player.root.position); } catch {}
    try { releasePolish?.update?.(dt, elapsed, player.root.position); } catch {}
    const directorOwnsCam = tunnelOwnsCam || director.update(dt);
    if (!directorOwnsCam && !levelEditor.isDragging) {
      player.update(dt, elapsed, world, state.modalOpen || levelEditor.isActive);
    }
    vfx.update(dt);
    charEngine.update(dt);
    audio.updateLipSync();

    // Animate astrolabes, floating crystals, lanterns, and butterflies
    for (const anim of world.animatedObjects) {
      if (anim.type === 'astrolabe') {
        for (const r of anim.obj.userData.rings) {
          r.rotation.x += r.userData.rotSpeed[0] * dt;
          r.rotation.y += r.userData.rotSpeed[1] * dt;
          r.rotation.z += r.userData.rotSpeed[2] * dt;
        }
      } else if (anim.type === 'grandPrism') {
        const d = anim.obj.userData;
        if (d?.prismCore) {
          d.prismCore.rotation.y += 0.55 * dt;
          d.prismCore.position.y = 2.75 + Math.sin(elapsed * 1.8) * 0.18;
        }
        if (d?.runeRingA) d.runeRingA.rotation.z += 0.7 * dt;
        if (d?.runeRingB) d.runeRingB.rotation.z -= 0.52 * dt;
      } else if (anim.type === 'floatSpin' && anim.obj.visible) {
        anim.obj.rotation.y += anim.speed * dt;
        anim.obj.position.y = anim.baseY + Math.sin(elapsed * 2.1) * 0.18;
      }
    }

    // Gentle dust drift
    motes.rotation.y = elapsed * 0.015;

    const pPos = player.root.position;
    pumpProximityNpcs(pPos);
    const currentWingName = world.getWingName(pPos.x, pPos.z);
    wingBanner.textContent = currentWingName;
    audio.setRoom(currentWingName);

    // Collect Radiant Shards
    for (const s of world.shards) {
      if (s.collected) continue;
      s.obj.rotation.y += 1.6 * dt;
      s.obj.position.y = s.baseY + Math.sin(elapsed * 2.6 + s.baseY) * 0.16;
      if (pPos.distanceTo(s.obj.position) < 2.2) {
        s.collected = true;
        s.obj.visible = false;
        state.shards.add(s.id);
        quests.setProgress('q_shards', state.shards.size);
        vfx.emitBurst(s.obj.position, { color: 0x56f0ff, count: 22, speed: 4.2 });
        audio.playSfx('shard', 0.58);
        updateHudCounters();
        saveProgress();
      }
    }

    // Collect fluttering Kaleidoscope Butterflies
    for (const b of world.butterflies) {
      if (b.collected) continue;
      b.obj.position.set(
        b.origin.x + Math.sin(elapsed * 1.1 + b.phase) * 2.4,
        b.origin.y + Math.sin(elapsed * 2.8 + b.phase) * 0.55,
        b.origin.z + Math.cos(elapsed * 0.9 + b.phase) * 2.4
      );
      b.obj.rotation.y = elapsed * 1.2 + b.phase;
      if (pPos.distanceTo(b.obj.position) < 2.6) {
        b.collected = true;
        b.obj.visible = false;
        state.butterflies.add(b.id);
        audio.playSfx('shard', 0.65);
        showToast(`✦ Kaleidoscope Butterfly Discovered! (${state.butterflies.size}/6)`);
        updateHudCounters();
        saveProgress();
      }
    }

    // Find nearest interactable (NPC or Puzzle object)
    let best = null;
    let bestDist = Infinity;
    for (const npc of npcInstances) {
      const d = pPos.distanceTo(npc.basePos);
      if (d < 4.0 && d < bestDist) {
        bestDist = d;
        best = { kind: 'npc', target: npc, label: `Talk to ${npc.spec.name} (${npc.spec.role})` };
      }
    }
    for (const it of world.interactables) {
      const d = pPos.distanceTo(it.position);
      if (d < it.radius && d < bestDist) {
        bestDist = d;
        best = { kind: 'world', target: it, label: it.label };
      }
    }

    currentNearest = best;
    if (best && !state.activeDialogue && !state.modalOpen) {
      promptText.textContent = best.label;
      promptEl.classList.remove('hud-hidden');
    } else {
      promptEl.classList.add('hud-hidden');
    }

    // Gently sway the Stained-Glass Rainbow Caustic Gobo across the Grand Atrium
    atriumGobo.target.position.x = Math.sin(elapsed * 0.25) * 3.2;
    atriumGobo.target.position.z = Math.cos(elapsed * 0.25) * 3.2;
    try { inspector.tick(); } catch {}
    // Direct hardware-safe WebGL render (100% immune to HalfFloat EffectComposer black screens)
    try { renderer.render(scene, camera); } catch (e) { console.error('Render error:', e); }

    if (!animate._revealed) {
      animate._revealed = true;
      hideSplashNow();
    }
  }

  animate();
}

boot().catch((err) => {
  console.error('Glass Labyrinth boot error:', err);
  const st = document.getElementById('loading-status');
  if (st) st.textContent = 'Boot notice: ' + (err?.message || err) + ' — tap anywhere to enter';
  const ls = document.getElementById('loading-screen');
  if (ls) {
    ls.style.cursor = 'pointer';
    ls.onclick = () => {
      ls.classList.add('hud-hidden');
      document.getElementById('hud-top')?.classList.remove('hud-hidden');
      document.getElementById('controls-bar')?.classList.remove('hud-hidden');
    };
  }
});
