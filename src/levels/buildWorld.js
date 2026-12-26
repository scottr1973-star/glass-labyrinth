/**
 * Glass Labyrinth — Full 6-Wing Seamless 3D World Builder
 * Uses real 1024px PBR architectural textures, kitbashed Gothic-Escher geometry,
 * and all 8 real 3D item GLBs loaded via GLTFLoader.
 */
import * as THREE from 'three';
import { ITEM_ASSETS } from '../data/itemRegistry.js';
import { createInstancedBatch } from '@engine/index.mjs';
import {
  buildCathedralColumn,
  buildGrandPrismMonument,
  buildCrystalSpireIslet,
  buildCrystalLanternPillar,
  buildStainedGlassArch,
  buildRotatingAstrolabe,
  buildEscherStaircase,
  buildCrystalCluster,
  buildCrystalBonsaiTree,
  buildTeaHousePavilion,
  buildBotanicalFern
} from '../world/architecture.js';

function createSkyTexture(mode = 'sunlit') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d');

  const grad = g.createLinearGradient(0, 0, 0, 512);
  if (mode === 'sunset') {
    grad.addColorStop(0.0, '#1e2152');
    grad.addColorStop(0.28, '#693c72');
    grad.addColorStop(0.50, '#d96b68');
    grad.addColorStop(0.62, '#ffb677');
    grad.addColorStop(0.76, '#f6d1a4');
    grad.addColorStop(1.0, '#6a4b68');
  } else if (mode === 'moonlit') {
    grad.addColorStop(0.0, '#040818');
    grad.addColorStop(0.35, '#0b1838');
    grad.addColorStop(0.58, '#162d59');
    grad.addColorStop(0.75, '#1d3a6a');
    grad.addColorStop(1.0, '#091228');
  } else {
    grad.addColorStop(0.0, '#134ea8');
    grad.addColorStop(0.32, '#2d7cd6');
    grad.addColorStop(0.52, '#5ca8eb');
    grad.addColorStop(0.66, '#8ac6f5');
    grad.addColorStop(0.80, '#a6d5f7');
    grad.addColorStop(1.0, '#6aa9e0');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);

  if (mode === 'moonlit') {
    // Crisp starfield + aurora ribbons
    for (let i = 0; i < 420; i++) {
      const sx = (Math.sin(i * 127.1) * 43758.5453) % 1;
      const sy = (Math.sin(i * 311.7) * 43758.5453) % 1;
      const x = Math.abs(sx) * 1024;
      const y = Math.abs(sy) * 290;
      const r = 0.6 + (i % 3) * 0.65;
      g.fillStyle = i % 5 === 0 ? 'rgba(165, 240, 255, 0.92)' : 'rgba(255, 252, 235, 0.85)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    const moon = g.createRadialGradient(760, 145, 6, 760, 145, 90);
    moon.addColorStop(0, 'rgba(255, 254, 240, 1.0)');
    moon.addColorStop(0.22, 'rgba(210, 235, 255, 0.65)');
    moon.addColorStop(1, 'rgba(130, 180, 255, 0.0)');
    g.fillStyle = moon;
    g.fillRect(650, 40, 220, 220);
  } else {
    // Radiant solar halo
    const sunX = mode === 'sunset' ? 740 : 720;
    const sunY = mode === 'sunset' ? 235 : 155;
    const sunGrad = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    sunGrad.addColorStop(0, 'rgba(255, 253, 235, 1.0)');
    sunGrad.addColorStop(0.18, mode === 'sunset' ? 'rgba(255, 210, 130, 0.85)' : 'rgba(255, 244, 200, 0.75)');
    sunGrad.addColorStop(0.55, mode === 'sunset' ? 'rgba(255, 145, 95, 0.28)' : 'rgba(255, 240, 210, 0.22)');
    sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    g.fillStyle = sunGrad;
    g.fillRect(sunX - 160, sunY - 160, 320, 320);

    // Layered soft cumulus clouds along the upper horizon
    for (let i = 0; i < 42; i++) {
      const cx = (i / 42) * 1024 + ((i * 73) % 45) - 22;
      const cy = 205 + ((i * 37) % 68);
      const rx = 46 + (i % 5) * 20;
      const ry = 16 + (i % 4) * 8;
      const cg = g.createRadialGradient(cx, cy - ry * 0.25, rx * 0.1, cx, cy, rx);
      if (mode === 'sunset') {
        cg.addColorStop(0, 'rgba(255, 236, 214, 0.72)');
        cg.addColorStop(0.55, 'rgba(255, 185, 160, 0.35)');
        cg.addColorStop(1, 'rgba(255, 150, 140, 0.0)');
      } else {
        cg.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
        cg.addColorStop(0.55, 'rgba(232, 246, 255, 0.42)');
        cg.addColorStop(1, 'rgba(220, 242, 255, 0.0)');
      }
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const WING_SPAWNS = {
  atrium: { name: 'Grand Atrium Hub', pos: new THREE.Vector3(0, 0, 7.6), yaw: Math.PI },
  prism: { name: 'Prism Light-Beam Gallery', pos: new THREE.Vector3(0, 0, -28), yaw: Math.PI },
  gravity: { name: 'Escher Gravity-Walk Gallery', pos: new THREE.Vector3(31, 0, 0), yaw: -Math.PI / 2 },
  chime: { name: 'Acoustic Chime Hall', pos: new THREE.Vector3(-31, 0, 0), yaw: Math.PI / 2 },
  teahouse: { name: 'Botanical Tea House', pos: new THREE.Vector3(-25, 0, 27), yaw: 2.3 },
  observatory: { name: 'Clockwork Observatory', pos: new THREE.Vector3(28, 4.0, 26), yaw: -2.3 }
};

export async function buildGlassLabyrinthWorld(scene, mats, gltfLoader, onProgress = () => {}) {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'GlassLabyrinthWorld';
  scene.add(worldGroup);

  // Preload all 8 real 3D item GLBs in parallel with 6s timeout so boot never stalls
  const itemTemplates = {};
  const keys = Object.keys(ITEM_ASSETS);
  let loadedItems = 0;
  await Promise.all(keys.map(async (k) => {
    try {
      const gltf = await Promise.race([
        gltfLoader.loadAsync(ITEM_ASSETS[k].glb),
        new Promise((_, rej) => setTimeout(() => rej(new Error('item timeout')), 2500))
      ]);
      const tpl = gltf.scene;
      tpl.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material) {
            o.material.envMapIntensity = 1.25;
            if (o.material.map) o.material.map.colorSpace = THREE.SRGBColorSpace;
          }
        }
      });
      itemTemplates[k] = tpl;
    } catch (err) {
      console.warn('Fallback mesh for item:', k, err);
      itemTemplates[k] = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({ color: ITEM_ASSETS[k].emissive, emissive: ITEM_ASSETS[k].emissive, emissiveIntensity: 0.9 })
      );
    }
    loadedItems++;
    onProgress(0.1 + (loadedItems / keys.length) * 0.25);
  }));

  function cloneItem(key, scaleMult = 1.0) {
    const obj = itemTemplates[key].clone(true);
    obj.scale.setScalar((ITEM_ASSETS[key].scale || 1.0) * scaleMult);
    return obj;
  }

  const animatedObjects = [];
  const shards = [];
  const butterflies = [];
  const interactables = [];
  const walkSurfaces = []; // { minX, maxX, minZ, maxZ, y }

  function addFloorDeck(x, y, z, w, d, mat, thickness = 0.6) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
    mesh.position.set(x, y - thickness / 2, z);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    walkSurfaces.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, y });
    return mesh;
  }

  // =========================================================================
  // 1. GRAND ATRIUM HUB (Center 0, 0, 0)
  // =========================================================================
  const atriumFloor = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 19.2, 0.8, 48), mats.atriumMarble);
  atriumFloor.position.y = -0.4;
  atriumFloor.receiveShadow = true;
  worldGroup.add(atriumFloor);
  walkSurfaces.push({ minX: -18, maxX: 18, minZ: -18, maxZ: 18, y: 0 });

  // Outer gilded brass compass rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(18.4, 0.32, 12, 64), mats.antiqueBrass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.08;
  worldGroup.add(rim);

  // 8 Fluted Cathedral Columns ringing the Grand Atrium
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = buildCathedralColumn(mats, 13.5, 0.68);
    col.position.set(Math.cos(a) * 15.2, 0, Math.sin(a) * 15.2);
    worldGroup.add(col);
  }

  // Overhead Grand Stained-Glass Rose Dome Canopy
  const atriumRing = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.45, 12, 48), mats.antiqueBrass);
  atriumRing.rotation.x = Math.PI / 2;
  atriumRing.position.y = 13.5;
  worldGroup.add(atriumRing);

  const overheadRose = new THREE.Mesh(new THREE.CircleGeometry(7.2, 32), mats.stainedGlassRose);
  overheadRose.rotation.x = Math.PI / 2;
  overheadRose.position.y = 16.5;
  overheadRose.material.side = THREE.DoubleSide;
  worldGroup.add(overheadRose);

  // Rotating Celestial Brass Astrolabe above center
  const astrolabe = buildRotatingAstrolabe(mats, 5.8);
  astrolabe.position.set(0, 9.2, 0);
  worldGroup.add(astrolabe);
  animatedObjects.push({ type: 'astrolabe', obj: astrolabe });

  // Radiant Procedural Sky Dome + Cloud Sea Horizon (adapts to Sunlit / Sunset / Moonlit)
  const skyTextures = {
    sunlit: createSkyTexture('sunlit'),
    sunset: createSkyTexture('sunset'),
    moonlit: createSkyTexture('moonlit')
  };
  const skyDomeMat = new THREE.MeshBasicMaterial({ map: skyTextures.sunlit, side: THREE.BackSide, depthWrite: false, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 40, 24), skyDomeMat);
  worldGroup.add(skyDome);

  const cloudSeaMat = new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const cloudSea = new THREE.Mesh(new THREE.RingGeometry(24, 185, 48), cloudSeaMat);
  cloudSea.rotation.x = -Math.PI / 2;
  cloudSea.position.y = -12.5;
  worldGroup.add(cloudSea);

  // Radiant White-Marble & Brushed-Gold Grand Prism Monument
  const grandPrism = buildGrandPrismMonument(mats);
  worldGroup.add(grandPrism);
  animatedObjects.push({ type: 'grandPrism', obj: grandPrism });

  // Soft Volumetric Sunbeam God-Rays slanting from the overhead rose dome
  const rayMat = new THREE.MeshBasicMaterial({
    color: 0xfff5d6,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.9, 16.5, 14, 1, true), rayMat);
    ray.position.set(Math.cos(a) * 9.5, 8.4, Math.sin(a) * 9.5);
    ray.rotation.z = Math.cos(a) * 0.22;
    ray.rotation.x = -Math.sin(a) * 0.22;
    worldGroup.add(ray);
  }

  // 8 Ornate Crystal Lantern Pillars ringing the Grand Atrium perimeter
  const lanternAccents = [0xffe48a, 0x6ef4ff, 0xc878ff, 0x56f0a5];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const lanternPillar = buildCrystalLanternPillar(mats, lanternAccents[i % lanternAccents.length]);
    lanternPillar.position.set(Math.cos(a) * 13.4, 0, Math.sin(a) * 13.4);
    worldGroup.add(lanternPillar);
  }

  // 5 Ornamental Stained-Glass Portal Arches leading to the 5 wings
  const archSpecs = [
    { pos: [0, 0, -16.5], rotY: 0, color: 0xffe48a },           // North: Prism Gallery
    { pos: [16.5, 0, 0], rotY: Math.PI / 2, color: 0xc878ff },  // East: Gravity Gallery
    { pos: [-16.5, 0, 0], rotY: Math.PI / 2, color: 0x6ef4ff }, // West: Chime Hall
    { pos: [-12.5, 0, 12.5], rotY: Math.PI / 4, color: 0x56f0a5 },  // SW: Tea House
    { pos: [12.5, 0, 12.5], rotY: -Math.PI / 4, color: 0x76a6ff }   // SE: Observatory
  ];
  for (const a of archSpecs) {
    const arch = buildStainedGlassArch(mats, 7.2, 9.2, a.color);
    arch.position.set(a.pos[0], a.pos[1], a.pos[2]);
    arch.rotation.y = a.rotY;
    worldGroup.add(arch);
  }

  // Connecting sunlit glass bridges
  addFloorDeck(0, 0, -23.5, 6.4, 14, mats.escherWalkway);      // North bridge
  addFloorDeck(23.5, 0, 0, 14, 6.4, mats.escherWalkway);       // East bridge
  addFloorDeck(-23.5, 0, 0, 14, 6.4, mats.escherWalkway);      // West bridge
  // Diagonal bridges (SW Tea House & SE Observatory)
  const swBridge = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.5, 16), mats.botanicalFloor);
  swBridge.position.set(-18.5, -0.25, 18.5);
  swBridge.rotation.y = Math.PI / 4;
  swBridge.receiveShadow = true;
  worldGroup.add(swBridge);
  walkSurfaces.push({ minX: -26, maxX: -11, minZ: 11, maxZ: 26, y: 0 });

  const seStairs = buildEscherStaircase(mats, 12, 4.6, 0.34, 0.95);
  seStairs.position.set(14.5, 0, 14.5);
  seStairs.rotation.y = -Math.PI * 0.75;
  worldGroup.add(seStairs);
  walkSurfaces.push({ minX: 11, maxX: 28, minZ: 11, maxZ: 28, y: 2.0, ramp: true });

  // =========================================================================
  // 2. PRISM LIGHT-BEAM GALLERY (NORTH WING: z = -30 to -52)
  // =========================================================================
  addFloorDeck(0, 0, -40, 20, 22, mats.escherGlassFloor);
  const northArch = buildStainedGlassArch(mats, 12, 12.5, 0xffe07d);
  northArch.position.set(0, 0, -50);
  worldGroup.add(northArch);

  // Crystal Receiver Altar at z = -47.5
  const receiverPos = new THREE.Vector3(0, 2.2, -47.5);
  const receiverMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), mats.aquaCrystal);
  receiverMesh.position.copy(receiverPos);
  worldGroup.add(receiverMesh);
  animatedObjects.push({ type: 'floatSpin', obj: receiverMesh, baseY: 2.2, speed: 1.4 });

  // 3 Interactive Sunbeam Focusing Lens Pedestals (using real gl_item_sunbeam_focusing_lens.glb!)
  const prismPuzzle = {
    aligned: [false, false, false],
    solved: false,
    beams: [],
    keyMesh: null
  };
  const lensCoords = [
    new THREE.Vector3(-5.5, 0, -35.5),
    new THREE.Vector3(5.5, 0, -35.5),
    new THREE.Vector3(0, 0, -41.5)
  ];
  lensCoords.forEach((lpos, idx) => {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 1.1, 8), mats.antiqueBrass);
    ped.position.set(lpos.x, 0.55, lpos.z);
    ped.castShadow = ped.receiveShadow = true;
    worldGroup.add(ped);

    const lensObj = cloneItem('sunbeamLens', 1.0);
    lensObj.position.set(lpos.x, 1.85, lpos.z);
    lensObj.rotation.y = (idx + 1) * 1.1;
    worldGroup.add(lensObj);

    const statusRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xff6b8b, emissive: 0xff4070, emissiveIntensity: 1.2 })
    );
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.set(lpos.x, 0.14, lpos.z);
    worldGroup.add(statusRing);

    // Volumetric light beam cylinder from lens to Crystal Receiver
    const start = new THREE.Vector3(lpos.x, 1.9, lpos.z);
    const dir = new THREE.Vector3().subVectors(receiverPos, start);
    const len = dir.length();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, len, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe48a, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beam.position.copy(start).add(receiverPos).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    beam.visible = false;
    worldGroup.add(beam);
    prismPuzzle.beams.push(beam);

    interactables.push({
      id: `lens_${idx}`,
      type: 'lens',
      index: idx,
      position: new THREE.Vector3(lpos.x, 1.2, lpos.z),
      radius: 3.1,
      label: `Align Sunbeam Focusing Lens #${idx + 1}`,
      lensObj,
      statusRing,
      beam
    });
  });

  // Hidden Solar Prism Key #1 (appears when all 3 lenses lock!)
  const prismKey1 = cloneItem('prismKey', 1.2);
  prismKey1.position.set(0, 2.0, -45.2);
  prismKey1.visible = false;
  worldGroup.add(prismKey1);
  prismPuzzle.keyMesh = prismKey1;
  animatedObjects.push({ type: 'floatSpin', obj: prismKey1, baseY: 2.0, speed: 1.8 });

  // =========================================================================
  // 3. ESCHER GRAVITY-WALK GALLERY (EAST WING: x = +30 to +52)
  // =========================================================================
  addFloorDeck(41, 0, 0, 22, 20, mats.escherGlassFloor);

  // Iconic Escher Glass Wall (Right) & Glass Ceiling (Top) for Gravity Walking!
  const escherWall = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 0.6), mats.escherGlassFloor);
  escherWall.position.set(41, 6, -9.8);
  escherWall.receiveShadow = true;
  worldGroup.add(escherWall);

  const escherCeiling = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 18), mats.escherGlassFloor);
  escherCeiling.position.set(41, 12.2, 0);
  worldGroup.add(escherCeiling);

  // Decorative floating Escher staircases
  const escherStair1 = buildEscherStaircase(mats, 10, 3.0, 0.34, 0.72);
  escherStair1.position.set(48, 0, 6);
  worldGroup.add(escherStair1);

  const escherStairUpside = buildEscherStaircase(mats, 10, 3.0, 0.34, 0.72);
  escherStairUpside.position.set(36, 11.8, -5);
  escherStairUpside.rotation.z = Math.PI;
  worldGroup.add(escherStairUpside);

  // 3 Interactive Gravity-Flip Charm Pads (using real gl_item_gravity_flip_charm.glb!)
  const gravityPuzzle = {
    activated: [false, false, false],
    solved: false,
    keyMesh: null
  };
  const gravPads = [
    { pos: new THREE.Vector3(35, 0, 3.5), mode: 'wall', label: 'Flip Gravity → Sideways Wall Walk' },
    { pos: new THREE.Vector3(41, 0, -3.5), mode: 'ceiling', label: 'Flip Gravity → Upside-Down Ceiling Walk' },
    { pos: new THREE.Vector3(47, 0, 1.5), mode: 'floor', label: 'Restore Floor Gravity & Lock Escher Seal' }
  ];
  gravPads.forEach((gp, idx) => {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.55, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: 0x9b4dff, emissive: 0x7a28ff, emissiveIntensity: 0.9, roughness: 0.2 })
    );
    pad.position.set(gp.pos.x, 0.11, gp.pos.z);
    worldGroup.add(pad);

    const charm = cloneItem('gravityCharm', 1.0);
    charm.position.set(gp.pos.x, 1.5, gp.pos.z);
    worldGroup.add(charm);
    animatedObjects.push({ type: 'floatSpin', obj: charm, baseY: 1.5, speed: 1.5 });

    interactables.push({
      id: `grav_${idx}`,
      type: 'gravityPad',
      index: idx,
      mode: gp.mode,
      position: new THREE.Vector3(gp.pos.x, 1.0, gp.pos.z),
      radius: 3.0,
      label: gp.label,
      padMesh: pad
    });
  });

  const prismKey2 = cloneItem('prismKey', 1.2);
  prismKey2.position.set(41, 2.2, 6.2);
  prismKey2.visible = false;
  worldGroup.add(prismKey2);
  gravityPuzzle.keyMesh = prismKey2;
  animatedObjects.push({ type: 'floatSpin', obj: prismKey2, baseY: 2.2, speed: 1.8 });

  // =========================================================================
  // 4. ACOUSTIC CHIME HALL & AMETHYST GEODE CAVERN (WEST WING: x = -30 to -52)
  // =========================================================================
  addFloorDeck(-41, 0, 0, 22, 20, mats.atriumMarble);

  // Curved Amethyst Geode Cavern Wall Backdrop
  const geodeBack = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 11.5, 24, 1, true, Math.PI * 0.65, Math.PI * 0.7), mats.geodeWall);
  geodeBack.position.set(-41, 5.75, 0);
  geodeBack.material.side = THREE.DoubleSide;
  worldGroup.add(geodeBack);

  // Giant faceted crystal clusters
  for (const [cx, cz, sc, aqua] of [[-48, -7, 1.5, false], [-49, 6.5, 1.35, true], [-34, -8, 1.1, false], [-35, 8.5, 1.2, true]]) {
    const cl = buildCrystalCluster(mats, 6, sc, aqua);
    cl.position.set(cx, 0, cz);
    worldGroup.add(cl);
  }

  // 4 Interactive Hanging Echo Chime Bells (using real gl_item_echo_chime_bell.glb + C5/E5/G5/C6 WAVs!)
  const chimePuzzle = {
    sequence: [],
    target: ['c5', 'e5', 'g5', 'c6'],
    solved: false,
    keyMesh: null
  };
  const bellSpecs = [
    { note: 'c5', label: 'Ring Bell 1 (C5 — Cyan)', x: -45.5, z: -4.5, color: 0x45e8ff },
    { note: 'e5', label: 'Ring Bell 2 (E5 — Emerald)', x: -45.5, z: -1.5, color: 0x4dff9e },
    { note: 'g5', label: 'Ring Bell 3 (G5 — Gold)', x: -45.5, z: 1.5, color: 0xffd266 },
    { note: 'c6', label: 'Ring Bell 4 (C6 — Violet)', x: -45.5, z: 4.5, color: 0xc878ff }
  ];
  bellSpecs.forEach((b, idx) => {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.4, 8), mats.antiqueBrass);
    frame.position.set(b.x, 2.2, b.z);
    worldGroup.add(frame);

    const bellObj = cloneItem('chimeBell', 1.0);
    bellObj.position.set(b.x + 0.5, 2.35, b.z);
    worldGroup.add(bellObj);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({ color: b.color, emissive: b.color, emissiveIntensity: 1.4 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(b.x + 0.5, 0.14, b.z);
    worldGroup.add(ring);

    interactables.push({
      id: `chime_${b.note}`,
      type: 'chime',
      note: b.note,
      index: idx,
      position: new THREE.Vector3(b.x + 0.6, 1.2, b.z),
      radius: 2.8,
      label: b.label,
      bellObj,
      ring
    });
  });

  const prismKey3 = cloneItem('prismKey', 1.2);
  prismKey3.position.set(-41, 2.2, 0);
  prismKey3.visible = false;
  worldGroup.add(prismKey3);
  chimePuzzle.keyMesh = prismKey3;
  animatedObjects.push({ type: 'floatSpin', obj: prismKey3, baseY: 2.2, speed: 1.8 });

  // =========================================================================
  // 5. BOTANICAL GLASSHOUSE & TEA HOUSE OF LANTERNS (SOUTH-WEST WING)
  // =========================================================================
  addFloorDeck(-33, 0, 34, 24, 22, mats.botanicalFloor);

  const teaHouse = buildTeaHousePavilion(mats);
  teaHouse.position.set(-34, 0, 34);
  teaHouse.rotation.y = 0.65;
  worldGroup.add(teaHouse);

  // Hanging real Lanterns of Whispers around the Tea House!
  for (const [lx, ly, lz] of [[-29.5, 3.6, 30.5], [-38.5, 3.6, 31.5], [-29.0, 3.6, 38.0], [-38.0, 3.6, 38.5]]) {
    const lantern = cloneItem('lantern', 1.0);
    lantern.position.set(lx, ly, lz);
    worldGroup.add(lantern);
    animatedObjects.push({ type: 'floatSpin', obj: lantern, baseY: ly, speed: 0.6 });
  }

  // Mirror Lily-Pad Pond for Mochi
  const pond = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), mats.mirrorWater);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(-26.5, 0.06, 39.0);
  worldGroup.add(pond);

  // Bioluminescent Glasshouse Ferns
  for (const [fx, fz, sc] of [[-23, 30, 1.1], [-42, 29, 1.3], [-42, 40, 1.2], [-24, 42, 0.95]]) {
    const fern = buildBotanicalFern(mats, sc);
    fern.position.set(fx, 0, fz);
    worldGroup.add(fern);
  }

  // =========================================================================
  // 6. CLOCKWORK OBSERVATORY & CRYSTAL SPIRE FINALE (SOUTH-EAST WING, y = +4)
  // =========================================================================
  addFloorDeck(33, 4.0, 33, 22, 22, mats.atriumMarble);

  // Starlit Celestial Glass Dome Overhead
  const starDome = new THREE.Mesh(
    new THREE.SphereGeometry(13.5, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.observatoryDome
  );
  starDome.position.set(33, 4.0, 33);
  starDome.material.side = THREE.BackSide;
  worldGroup.add(starDome);

  const obsAstrolabe = buildRotatingAstrolabe(mats, 5.2);
  obsAstrolabe.position.set(33, 12.0, 33);
  worldGroup.add(obsAstrolabe);
  animatedObjects.push({ type: 'astrolabe', obj: obsAstrolabe });

  // Grand Compass Star Finale Altar
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 1.1, 8), mats.antiqueBrass);
  altarBase.position.set(33, 4.55, 33);
  worldGroup.add(altarBase);

  const finaleStar = cloneItem('compassStar', 1.35);
  finaleStar.position.set(33, 7.2, 33);
  worldGroup.add(finaleStar);
  animatedObjects.push({ type: 'floatSpin', obj: finaleStar, baseY: 7.2, speed: 1.1 });

  interactables.push({
    id: 'finale_altar',
    type: 'finale',
    position: new THREE.Vector3(33, 5.0, 33),
    radius: 4.0,
    label: 'Restore the Grand Compass Star (Requires 3 Solar Prism Keys)',
    starMesh: finaleStar
  });

  // =========================================================================
  // 7. SCATTER 24 REAL RADIANT SHARD CRYSTALS & 6 KALEIDOSCOPE BUTTERFLIES
  // =========================================================================
  const shardCoords = [
    // Atrium (4)
    [0, 1.2, -10], [10, 1.2, 0], [-10, 1.2, 0], [0, 1.2, 13],
    // Prism Gallery (4)
    [-7, 1.2, -32], [7, 1.2, -32], [-7, 1.2, -45], [7, 1.2, -45],
    // Gravity Gallery (4)
    [34, 1.2, -7], [48, 1.2, -7], [34, 1.2, 7], [48, 1.2, 7],
    // Chime Hall (4)
    [-34, 1.2, -7], [-47, 1.2, -7], [-34, 1.2, 7], [-47, 1.2, 7],
    // Tea House (4)
    [-25, 1.2, 28], [-40, 1.2, 28], [-40, 1.2, 41], [-26, 1.2, 42],
    // Observatory (4)
    [26, 5.2, 28], [40, 5.2, 28], [26, 5.2, 40], [40, 5.2, 40]
  ];
  shardCoords.forEach((c, idx) => {
    const obj = cloneItem('shard', 1.0);
    obj.position.set(c[0], c[1], c[2]);
    worldGroup.add(obj);
    shards.push({ id: `shard_${idx}`, obj, baseY: c[1], collected: false });
  });

  const butterflyCoords = [
    [5, 2.5, -18], [24, 2.6, 2], [-24, 2.6, -2],
    [-30, 2.8, 36], [33, 7.0, 25], [0, 2.8, -42]
  ];
  butterflyCoords.forEach((c, idx) => {
    const obj = cloneItem('butterfly', 1.0);
    obj.position.set(c[0], c[1], c[2]);
    worldGroup.add(obj);
    butterflies.push({
      id: `bfly_${idx}`,
      obj,
      origin: new THREE.Vector3(c[0], c[1], c[2]),
      phase: idx * 1.3,
      collected: false
    });
  });

  // =========================================================================
  // 8. ARCHITECTURAL FLOATING CRYSTAL SPIRE ISLETS (REPLACES PRIMITIVE CONES)
  // =========================================================================
  const isletPalette = [0x6ef4ff, 0xc878ff, 0xffe48a, 0x56f0a5, 0x76a6ff];
  const isletAngles = [0.35, 0.85, 1.25, 1.92, 2.38, 2.82, 3.48, 3.92, 4.35, 5.05, 5.52, 5.95];
  isletAngles.forEach((a, idx) => {
    const dist = idx % 2 === 0 ? 31.5 : 42.0;
    const yOff = idx % 2 === 0 ? -1.8 : 2.8;
    const sc = idx % 2 === 0 ? 1.05 : 1.35;
    const islet = buildCrystalSpireIslet(mats, sc, isletPalette[idx % isletPalette.length]);
    islet.position.set(Math.cos(a) * dist, yOff, Math.sin(a) * dist);
    islet.rotation.y = a;
    worldGroup.add(islet);
    animatedObjects.push({ type: 'floatSpin', obj: islet, baseY: yOff, speed: 0.08 });
  });

  // =========================================================================
  // 9. 100% SOLID 3D HERO SCULPTURES ACROSS ALL WINGS (ZERO X-SHAPED CUTOUTS)
  // =========================================================================
  const heroGeode = buildCrystalCluster(mats, 8, 1.45, false);
  heroGeode.position.set(-40.5, 0, -7.8);
  worldGroup.add(heroGeode);

  const heroMirrorArch = buildStainedGlassArch(mats, 5.2, 6.2, 0xc878ff);
  heroMirrorArch.position.set(41.0, 0, -8.5);
  worldGroup.add(heroMirrorArch);

  const heroBonsai = buildCrystalBonsaiTree(mats, 1.25);
  heroBonsai.position.set(-26.2, 0, 32.2);
  worldGroup.add(heroBonsai);

  const heroOrrery = buildRotatingAstrolabe(mats, 2.1);
  heroOrrery.position.set(33.0, 6.8, 26.2);
  worldGroup.add(heroOrrery);
  animatedObjects.push({ type: 'astrolabe', obj: heroOrrery });

  onProgress(0.45);

  return {
    worldGroup,
    animatedObjects,
    shards,
    butterflies,
    interactables,
    walkSurfaces,
    puzzles: { prismPuzzle, gravityPuzzle, chimePuzzle },
    setSkyPreset(name = 'sunlit') {
      skyDomeMat.map = skyTextures[name] || skyTextures.sunlit;
      skyDomeMat.needsUpdate = true;
      if (name === 'moonlit') {
        cloudSeaMat.color.setHex(0x162d59);
        cloudSeaMat.opacity = 0.5;
        rayMat.color.setHex(0x8fd6ff);
        rayMat.opacity = 0.0;
      } else if (name === 'sunset') {
        cloudSeaMat.color.setHex(0xffc9a6);
        cloudSeaMat.opacity = 0.45;
        rayMat.color.setHex(0xffd099);
        rayMat.opacity = 0.0;
      } else {
        cloudSeaMat.color.setHex(0xe6f4ff);
        cloudSeaMat.opacity = 0.42;
        rayMat.color.setHex(0xfff5d6);
        rayMat.opacity = 0.0;
      }
    },
    updateGrandPrismKeys(keyCount = 0) {
      const socks = grandPrism.userData?.sockets || [];
      socks.forEach((sock, i) => {
        const lit = i < keyCount;
        sock.material.color.setHex(lit ? 0xffe48a : 0x94d8ff);
        sock.material.emissive.setHex(lit ? 0xffb830 : 0x38bdf8);
        sock.material.emissiveIntensity = lit ? 1.85 : 0.7;
      });
    },
    getFloorHeight(x, z) {
      // Smooth ramp up to Observatory (SE wing)
      if (x > 13 && z > 13 && x < 28 && z < 28) {
        const d = ((x - 13) + (z - 13)) / 24;
        return THREE.MathUtils.clamp(d, 0, 1) * 4.0;
      }
      if (x >= 22 && z >= 22) return 4.0;
      return 0.0;
    },
    getWingName(x, z) {
      if (z < -22) return 'Prism Light-Beam Gallery';
      if (x > 22 && z < 16) return 'Escher Gravity-Walk Gallery';
      if (x < -22 && z < 16) return 'Acoustic Chime Hall';
      if (x < -16 && z > 18) return 'Botanical Tea House';
      if (x > 16 && z > 18) return 'Clockwork Observatory';
      return 'Grand Atrium Hub';
    }
  };
}
