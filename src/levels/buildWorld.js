/**
 * Glass Labyrinth — Full 6-Wing Seamless 3D World Builder
 * Uses real 1024px PBR architectural textures, kitbashed Gothic-Escher geometry,
 * and all 8 real 3D item GLBs loaded via GLTFLoader.
 */
import * as THREE from 'three';
import {
  createReflectorStation,
  createDreamGarden,
  createFacetedSpireGeometry,
  createPrismaticSkyline
} from '@engine/index.mjs';
import { ITEM_ASSETS } from '../data/itemRegistry.js';
import { createInstancedBatch, createSurfaceField } from '@engine/index.mjs';
import {
  buildCathedralColumn,
  buildStainedGlassArch,
  buildRotatingAstrolabe,
  buildEscherStaircase,
  buildCrystalCluster,
  buildTeaHousePavilion,
  buildBotanicalFern
} from '../world/architecture.js';

export const WING_SPAWNS = {
  atrium: { name: 'Grand Atrium Hub', pos: new THREE.Vector3(0, 0, 4.5), yaw: Math.PI },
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

  // Preload all 8 real 3D item GLBs once, then clone cleanly
  const itemTemplates = {};
  const keys = Object.keys(ITEM_ASSETS);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    try {
      const gltf = await gltfLoader.loadAsync(ITEM_ASSETS[k].glb);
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
      const fallback = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({ color: ITEM_ASSETS[k].emissive, emissive: ITEM_ASSETS[k].emissive, emissiveIntensity: 0.9 })
      );
      itemTemplates[k] = fallback;
    }
    onProgress(0.1 + (i / keys.length) * 0.2);
  }

  function cloneItem(key, scaleMult = 1.0) {
    const obj = itemTemplates[key].clone(true);
    obj.userData.mskNoCollision = true;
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
    overheadRose.userData.mskCollider = true;
  worldGroup.add(overheadRose);

  // Rotating Celestial Brass Astrolabe above center
  const astrolabe = buildRotatingAstrolabe(mats, 5.8);
  astrolabe.position.set(0, 9.2, 0);
  worldGroup.add(astrolabe);
  animatedObjects.push({ type: 'astrolabe', obj: astrolabe });

  // Central Grand Prism Pedestal (displays collected Solar Prism Keys)
  const centerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.7, 1.0, 8), mats.antiqueBrass);
  centerPlinth.position.y = 0.5;
  centerPlinth.castShadow = centerPlinth.receiveShadow = true;
  worldGroup.add(centerPlinth);

  const hubCompassStar = cloneItem('compassStar', 0.9);
  hubCompassStar.position.set(0, 2.7, 0);
  worldGroup.add(hubCompassStar);
  animatedObjects.push({ type: 'floatSpin', obj: hubCompassStar, baseY: 2.7, speed: 0.8 });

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
  buildRoseArcade(worldGroup);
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
    optics: [],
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

    const lensObj = cloneItem('sunbeamLens', 0.48);
    lensObj.position.set(lpos.x, 1.30, lpos.z);
    lensObj.rotation.y = (idx + 1) * 1.1;
    worldGroup.add(lensObj);

    const statusRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xff6b8b, emissive: 0xff4070, emissiveIntensity: 1.2 })
    );
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.set(lpos.x, 0.14, lpos.z);
    worldGroup.add(statusRing);

    // Physical reflection station with adjustable optical direction.
    const optical = createReflectorStation(THREE, worldGroup, {
      start: new THREE.Vector3(lpos.x, 2.2, lpos.z),
      receiver: receiverPos.clone(),
      sourceOffset: [idx === 0 ? -2.4 : 2.4, 0, 3.2],
      initialSteps: idx + 1
    });
    prismPuzzle.optics.push(optical);

    interactables.push({
      id: `lens_${idx}`,
      type: 'lens',
      index: idx,
      position: new THREE.Vector3(lpos.x, 1.2, lpos.z),
      radius: 3.1,
      label: `Rotate Sunbeam Reflector #${idx + 1}`,
      lensObj,
      statusRing,
      optical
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
      fern.userData.mskNoCollision = true;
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
  // 8. MOONSKAI v0.3 GPU-INSTANCED CRYSTAL FLORA (120 SPIRES IN 1 DRAW CALL!)
  // =========================================================================
  const instTransforms = [];
  const palette = [0x6ef4ff, 0xc878ff, 0xffe48a, 0x56f0a5, 0x76a6ff];
  for (let i = 0; i < 120; i++) {
    const ring = i % 2 === 0 ? 19.6 + (i % 5) * 0.6 : 27.5 + (i % 7) * 2.2;
    const angle = (i / 120) * Math.PI * 2 * 3.0;
    const x = Math.cos(angle) * ring;
    const z = Math.sin(angle) * ring;
    // Keep main walkways clear
    if (Math.abs(x) < 4.5 || Math.abs(z) < 4.5) continue;
    instTransforms.push({
      pos: [x, 0.35 + (i % 3) * 0.25, z],
      rot: [(i % 3 - 1) * 0.16, angle, ((i + 1) % 3 - 1) * 0.14],
      scale: [0.35 + (i % 4) * 0.18, 0.9 + (i % 5) * 0.45, 0.35 + (i % 4) * 0.18],
      color: palette[i % palette.length]
    });
  }
  const instCrystalGeo = createFacetedSpireGeometry(THREE, {
    radius: .42, height: 2.2, sides: 8
  });
  const instCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.14, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05
  });
  const instancedCrystals = createInstancedBatch(THREE, instCrystalGeo, instCrystalMat, instTransforms);
  worldGroup.add(instancedCrystals);

  // =========================================================================
  // 9. 5 BESPOKE HERO ART-PROP SHOWCASE RELICS (TRANSPARENT RGBA STUDIO CUTOUTS)
  // =========================================================================
  const propLoader = new THREE.TextureLoader();
  const heroPropPlacements = [
    { file: `${import.meta.env.BASE_URL}assets/props/png/gl_prop_geode_crystal_cluster.png`, pos: [-40.5, 2.3, -7.8], size: 4.4 },
    { file: `${import.meta.env.BASE_URL}assets/props/png/gl_prop_mirror_portal_arch.png`, pos: [41.0, 2.8, -8.5], size: 5.4 },
    { file: `${import.meta.env.BASE_URL}assets/props/png/gl_prop_crystal_bonsai_tree.png`, pos: [-26.2, 1.9, 32.2], size: 3.6 },
    { file: `${import.meta.env.BASE_URL}assets/props/png/gl_prop_prism_tea_set.png`, pos: [-34.0, 1.85, 34.4], size: 1.9 },
    { file: `${import.meta.env.BASE_URL}assets/props/png/gl_prop_celestial_orrery.png`, pos: [33.0, 6.2, 26.2], size: 4.0 }
  ];
  for (const hp of heroPropPlacements) {
    const tex = propLoader.load(hp.file);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.25,
      metalness: 0.2,
      side: THREE.DoubleSide
    });
    const cross = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(hp.size, hp.size), mat);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(hp.size, hp.size), mat);
    p2.rotation.y = Math.PI / 2;
    cross.add(p1, p2);
    cross.position.set(hp.pos[0], hp.pos[1], hp.pos[2]);
    worldGroup.add(cross);
  }


  // ==========================================================
  // MOONLIT UNDERTERRACE
  // Safe lower exploration layer and physical return staircase.
  // ==========================================================

  const lowerTerrace = new THREE.Mesh(
    new THREE.CylinderGeometry(60, 61, .8, 64),
    mats.botanicalFloor
  );

  lowerTerrace.position.y = -6.4;
  lowerTerrace.receiveShadow = true;
  lowerTerrace.userData.mskNoClimb = true;
  worldGroup.add(lowerTerrace);

  const terraceRim = new THREE.Mesh(
    new THREE.TorusGeometry(59.5, .12, 8, 80),
    mats.antiqueBrass
  );

  terraceRim.rotation.x = Math.PI / 2;
  terraceRim.position.y = -5.94;
  worldGroup.add(terraceRim);

  const returnStairs = buildEscherStaircase(
    mats, 18, 4.6, .34, 1.0
  );

  returnStairs.position.set(0, -6, 35.4);
  worldGroup.add(returnStairs);

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const crystals = buildCrystalCluster(
      mats, 3, 1.2, i % 2 === 0
    );

    crystals.position.set(
      Math.cos(a) * 54,
      -6,
      Math.sin(a) * 54
    );

    worldGroup.add(crystals);
  }

  // ==========================================================
  // MOONSKAI STATIC SURFACE FIELD
  // Real architectural meshes, not rectangular floor estimates.
  // ==========================================================

  for (const entry of animatedObjects)
    entry.obj.userData.mskNoCollision = true;

  worldGroup.updateMatrixWorld(true);

  const surfaceField = createSurfaceField(THREE);

  const solidTypes = new Set([
    'BoxGeometry',
    'CylinderGeometry',
    'ConeGeometry',
    'OctahedronGeometry'
  ]);

  worldGroup.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh) return;

    for (let node = mesh; node; node = node.parent) {
      if (node.userData.mskNoCollision) return;
      if (node === worldGroup) break;
    }

    if (
      !solidTypes.has(mesh.geometry.type) &&
      !mesh.userData.mskCollider
    ) return;

    const size = new THREE.Box3()
      .setFromObject(mesh)
      .getSize(new THREE.Vector3());

    const climb =
      !mesh.userData.mskNoClimb &&
      (
        size.y > 1.8 ||
        mesh.userData.mskCollider ||
        (
          mesh.geometry.type === 'BoxGeometry' &&
          size.x > 2.5 &&
          size.z > 2.5
        )
      );

    surfaceField.add(mesh, { climb });
  });

  console.info(
    'Moonskai physical surfaces registered:',
    surfaceField.size
  );

  // Instanced animated fantasy vegetation.
  const ambientGardens = [
    { position: [-18, -6, 20], radius: 7, flowerCount: 60, butterflyCount: 20, seed: 13 },
    { position: [-10, 0, 10], radius: 3.2, flowerCount: 24, butterflyCount: 8, seed: 29 },
    { position: [-38, 0, 38], radius: 4.5, flowerCount: 36, butterflyCount: 12, seed: 72 }
  ].map(config => {
    const garden = createDreamGarden(THREE, config);
    garden.root.position.set(...config.position);
    worldGroup.add(garden.root);
    return garden;
  });

  const skyline = createPrismaticSkyline(THREE, {
    count: 16, radius: 68, floorY: -6
  });
  worldGroup.add(skyline.root);

  const powerUps = [
    ['superJump', [3, .8, 6], 0xffcf57],
    ['prismDash', [2, .8, -32], 0x55f4ff],
    ['featherfall', [31, .8, 3], 0xc28dff],
    ['superJump', [-18, -5.2, 20], 0x79ff9c]
  ].map(([id, pos, color]) => {
    const obj = new THREE.Mesh(
      new THREE.OctahedronGeometry(.36, 0),
      new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: .9,
        roughness: .22, metalness: .18
      })
    );
    obj.position.set(...pos);
    obj.userData.mskNoCollision = true;
    worldGroup.add(obj);
    return { id, obj, baseY: pos[1], readyAt: 0 };
  });

  onProgress(0.45);


  return {
    ambientGardens,
    powerUps,
    worldGroup,
    surfaceField,
    gravityTargets: {
      wall: escherWall,
      ceiling: escherCeiling
    },
    animatedObjects,
    shards,
    butterflies,
    interactables,
    walkSurfaces,
    puzzles: { prismPuzzle, gravityPuzzle, chimePuzzle },
    getFloorHeight(x, z) {
      // Smooth ramp up to Observatory (SE wing)
      if (x > 13 && z > 13 && x < 28 && z < 28) {
        const d = ((x - 13) + (z - 13)) / 24;
        return THREE.MathUtils.clamp(d, 0, 1) * 4.0;
      }
      if (x >= 22 && z >= 22) return 4.0;
      return 0.0;
    },
    getWingName(x, z, y = 0) {
      if (y < -1.5 && Math.hypot(x + 18, z - 20) < 13)
        return 'Crystal Bloom Garden';
      if (y < -1.5) return 'Moonlit Underterrace';
      if (z < -22) return 'Prism Light-Beam Gallery';
      if (x > 17 && x < 30 && Math.abs(z) < 3.5) return 'Rose Arcade';
      if (x > 22 && z < 16) return 'Escher Gravity-Walk Gallery';
      if (x < -22 && z < 16) return 'Acoustic Chime Hall';
      if (x < -16 && z > 18) return 'Botanical Tea House';
      if (x > 16 && z > 18) return 'Clockwork Observatory';
      return 'Grand Atrium Hub';
    }
  };
}

// GL-D05. Compact box instances from Studio's rose-arcade native scene.
// Map the long axis to the east bridge. Use continuous physical decks under the glass.
function buildRoseArcade(parent) {
 const tiles=[["panel","ruby",-3,0,-7,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-3,8,-7,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,0,-7,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,8,-7,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,0,-7,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,8,-7,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,0,-7,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,8,-7,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,-7,0.25,4,1,0,0,0,1],["window","blue",-3.72,2,-7,0.08,0.84,0.84,0,0,0,1],["window","jade",-3.72,4,-7,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,6,-7,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,-6,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,-7,0.25,4,1,0,0,0,1],["window","blue",3.72,2,-7,0.08,0.84,0.84,0,0,0,1],["window","jade",3.72,4,-7,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,6,-7,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,-6,0.12,4,0.12,0,0,0,1],["panel","blue",-3,0,-5,0.94,0.12,0.94,0,0,0,1],["panel","blue",-3,8,-5,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,0,-5,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,8,-5,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,0,-5,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,8,-5,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,0,-5,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,8,-5,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,-5,0.25,4,1,0,0,0,1],["window","jade",-3.72,2,-5,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,4,-5,0.08,0.84,0.84,0,0,0,1],["window","blue",-3.72,6,-5,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,-4,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,-5,0.25,4,1,0,0,0,1],["window","jade",3.72,2,-5,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,4,-5,0.08,0.84,0.84,0,0,0,1],["window","blue",3.72,6,-5,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,-4,0.12,4,0.12,0,0,0,1],["panel","jade",-3,0,-3,0.94,0.12,0.94,0,0,0,1],["panel","jade",-3,8,-3,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-1,0,-3,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-1,8,-3,0.94,0.12,0.94,0,0,0,1],["panel","blue",1,0,-3,0.94,0.12,0.94,0,0,0,1],["panel","blue",1,8,-3,0.94,0.12,0.94,0,0,0,1],["panel","jade",3,0,-3,0.94,0.12,0.94,0,0,0,1],["panel","jade",3,8,-3,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,-3,0.25,4,1,0,0,0,1],["window","ruby",-3.72,2,-3,0.08,0.84,0.84,0,0,0,1],["window","blue",-3.72,4,-3,0.08,0.84,0.84,0,0,0,1],["window","jade",-3.72,6,-3,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,-2,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,-3,0.25,4,1,0,0,0,1],["window","ruby",3.72,2,-3,0.08,0.84,0.84,0,0,0,1],["window","blue",3.72,4,-3,0.08,0.84,0.84,0,0,0,1],["window","jade",3.72,6,-3,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,-2,0.12,4,0.12,0,0,0,1],["panel","ruby",-3,0,-1,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-3,8,-1,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,0,-1,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,8,-1,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,0,-1,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,8,-1,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,0,-1,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,8,-1,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,-1,0.25,4,1,0,0,0,1],["window","blue",-3.72,2,-1,0.08,0.84,0.84,0,0,0,1],["window","jade",-3.72,4,-1,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,6,-1,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,0,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,-1,0.25,4,1,0,0,0,1],["window","blue",3.72,2,-1,0.08,0.84,0.84,0,0,0,1],["window","jade",3.72,4,-1,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,6,-1,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,0,0.12,4,0.12,0,0,0,1],["panel","blue",-3,0,1,0.94,0.12,0.94,0,0,0,1],["panel","blue",-3,8,1,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,0,1,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,8,1,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,0,1,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,8,1,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,0,1,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,8,1,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,1,0.25,4,1,0,0,0,1],["window","jade",-3.72,2,1,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,4,1,0.08,0.84,0.84,0,0,0,1],["window","blue",-3.72,6,1,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,2,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,1,0.25,4,1,0,0,0,1],["window","jade",3.72,2,1,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,4,1,0.08,0.84,0.84,0,0,0,1],["window","blue",3.72,6,1,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,2,0.12,4,0.12,0,0,0,1],["panel","jade",-3,0,3,0.94,0.12,0.94,0,0,0,1],["panel","jade",-3,8,3,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-1,0,3,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-1,8,3,0.94,0.12,0.94,0,0,0,1],["panel","blue",1,0,3,0.94,0.12,0.94,0,0,0,1],["panel","blue",1,8,3,0.94,0.12,0.94,0,0,0,1],["panel","jade",3,0,3,0.94,0.12,0.94,0,0,0,1],["panel","jade",3,8,3,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,3,0.25,4,1,0,0,0,1],["window","ruby",-3.72,2,3,0.08,0.84,0.84,0,0,0,1],["window","blue",-3.72,4,3,0.08,0.84,0.84,0,0,0,1],["window","jade",-3.72,6,3,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,4,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,3,0.25,4,1,0,0,0,1],["window","ruby",3.72,2,3,0.08,0.84,0.84,0,0,0,1],["window","blue",3.72,4,3,0.08,0.84,0.84,0,0,0,1],["window","jade",3.72,6,3,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,4,0.12,4,0.12,0,0,0,1],["panel","ruby",-3,0,5,0.94,0.12,0.94,0,0,0,1],["panel","ruby",-3,8,5,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,0,5,0.94,0.12,0.94,0,0,0,1],["panel","blue",-1,8,5,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,0,5,0.94,0.12,0.94,0,0,0,1],["panel","jade",1,8,5,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,0,5,0.94,0.12,0.94,0,0,0,1],["panel","ruby",3,8,5,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,5,0.25,4,1,0,0,0,1],["window","blue",-3.72,2,5,0.08,0.84,0.84,0,0,0,1],["window","jade",-3.72,4,5,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,6,5,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,6,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,5,0.25,4,1,0,0,0,1],["window","blue",3.72,2,5,0.08,0.84,0.84,0,0,0,1],["window","jade",3.72,4,5,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,6,5,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,6,0.12,4,0.12,0,0,0,1],["panel","blue",-3,0,7,0.94,0.12,0.94,0,0,0,1],["panel","blue",-3,8,7,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,0,7,0.94,0.12,0.94,0,0,0,1],["panel","jade",-1,8,7,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,0,7,0.94,0.12,0.94,0,0,0,1],["panel","ruby",1,8,7,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,0,7,0.94,0.12,0.94,0,0,0,1],["panel","blue",3,8,7,0.94,0.12,0.94,0,0,0,1],["wall","stone",-4,4,7,0.25,4,1,0,0,0,1],["window","jade",-3.72,2,7,0.08,0.84,0.84,0,0,0,1],["window","ruby",-3.72,4,7,0.08,0.84,0.84,0,0,0,1],["window","blue",-3.72,6,7,0.08,0.84,0.84,0,0,0,1],["column","gold",-3.5,4,8,0.12,4,0.12,0,0,0,1],["wall","stone",4,4,7,0.25,4,1,0,0,0,1],["window","jade",3.72,2,7,0.08,0.84,0.84,0,0,0,1],["window","ruby",3.72,4,7,0.08,0.84,0.84,0,0,0,1],["window","blue",3.72,6,7,0.08,0.84,0.84,0,0,0,1],["column","gold",3.5,4,8,0.12,4,0.12,0,0,0,1],["step","stone",-2,0.3,-6,1,0.2,0.36,0,0,0,1],["inverted","stone",2,7.7,6,1,0.2,0.36,0,0,0,1],["step","stone",-2,0.7,-5.3,1,0.2,0.36,0,0,0,1],["inverted","stone",2,7.3,5.3,1,0.2,0.36,0,0,0,1],["step","stone",-2,1.1,-4.6,1,0.2,0.36,0,0,0,1],["inverted","stone",2,6.9,4.6,1,0.2,0.36,0,0,0,1],["step","stone",-2,1.5,-3.9,1,0.2,0.36,0,0,0,1],["inverted","stone",2,6.5,3.9,1,0.2,0.36,0,0,0,1],["step","stone",-2,1.9,-3.2,1,0.2,0.36,0,0,0,1],["inverted","stone",2,6.1,3.2,1,0.2,0.36,0,0,0,1],["step","stone",-2,2.3,-2.5,1,0.2,0.36,0,0,0,1],["inverted","stone",2,5.7,2.5,1,0.2,0.36,0,0,0,1],["step","stone",-2,2.7,-1.8,1,0.2,0.36,0,0,0,1],["inverted","stone",2,5.3,1.8,1,0.2,0.36,0,0,0,1],["step","stone",-2,3.1,-1.1,1,0.2,0.36,0,0,0,1],["inverted","stone",2,4.9,1.1,1,0.2,0.36,0,0,0,1],["arch","gold",-3.378622,4.380679,-6,0.25,0.45,0.22,0,0,-0.05607,0.998427],["arch","gold",-3.209203,5.122949,-6,0.25,0.45,0.22,0,0,-0.167506,0.985871],["arch","gold",-2.878862,5.808909,-6,0.25,0.45,0.22,0,0,-0.276836,0.960917],["arch","gold",-2.404163,6.404163,-6,0.25,0.45,0.22,0,0,-0.382683,0.92388],["arch","gold",-1.808909,6.878862,-6,0.25,0.45,0.22,0,0,-0.483719,0.875223],["arch","gold",-1.122949,7.209203,-6,0.25,0.45,0.22,0,0,-0.578671,0.815561],["arch","gold",-0.380679,7.378622,-6,0.25,0.45,0.22,0,0,-0.666347,0.745642],["arch","gold",3.378622,4.380679,-6,0.25,0.45,0.22,0,0,0.05607,0.998427],["arch","gold",3.209203,5.122949,-6,0.25,0.45,0.22,0,0,0.167506,0.985871],["arch","gold",2.878862,5.808909,-6,0.25,0.45,0.22,0,0,0.276836,0.960917],["arch","gold",2.404163,6.404163,-6,0.25,0.45,0.22,0,0,0.382683,0.92388],["arch","gold",1.808909,6.878862,-6,0.25,0.45,0.22,0,0,0.483719,0.875223],["arch","gold",1.122949,7.209203,-6,0.25,0.45,0.22,0,0,0.578671,0.815561],["arch","gold",0.380679,7.378622,-6,0.25,0.45,0.22,0,0,0.666347,0.745642],["arch","gold",-3.378622,4.380679,0,0.25,0.45,0.22,0,0,-0.05607,0.998427],["arch","gold",-3.209203,5.122949,0,0.25,0.45,0.22,0,0,-0.167506,0.985871],["arch","gold",-2.878862,5.808909,0,0.25,0.45,0.22,0,0,-0.276836,0.960917],["arch","gold",-2.404163,6.404163,0,0.25,0.45,0.22,0,0,-0.382683,0.92388],["arch","gold",-1.808909,6.878862,0,0.25,0.45,0.22,0,0,-0.483719,0.875223],["arch","gold",-1.122949,7.209203,0,0.25,0.45,0.22,0,0,-0.578671,0.815561],["arch","gold",-0.380679,7.378622,0,0.25,0.45,0.22,0,0,-0.666347,0.745642],["arch","gold",3.378622,4.380679,0,0.25,0.45,0.22,0,0,0.05607,0.998427],["arch","gold",3.209203,5.122949,0,0.25,0.45,0.22,0,0,0.167506,0.985871],["arch","gold",2.878862,5.808909,0,0.25,0.45,0.22,0,0,0.276836,0.960917],["arch","gold",2.404163,6.404163,0,0.25,0.45,0.22,0,0,0.382683,0.92388],["arch","gold",1.808909,6.878862,0,0.25,0.45,0.22,0,0,0.483719,0.875223],["arch","gold",1.122949,7.209203,0,0.25,0.45,0.22,0,0,0.578671,0.815561],["arch","gold",0.380679,7.378622,0,0.25,0.45,0.22,0,0,0.666347,0.745642],["arch","gold",-3.378622,4.380679,6,0.25,0.45,0.22,0,0,-0.05607,0.998427],["arch","gold",-3.209203,5.122949,6,0.25,0.45,0.22,0,0,-0.167506,0.985871],["arch","gold",-2.878862,5.808909,6,0.25,0.45,0.22,0,0,-0.276836,0.960917],["arch","gold",-2.404163,6.404163,6,0.25,0.45,0.22,0,0,-0.382683,0.92388],["arch","gold",-1.808909,6.878862,6,0.25,0.45,0.22,0,0,-0.483719,0.875223],["arch","gold",-1.122949,7.209203,6,0.25,0.45,0.22,0,0,-0.578671,0.815561],["arch","gold",-0.380679,7.378622,6,0.25,0.45,0.22,0,0,-0.666347,0.745642],["arch","gold",3.378622,4.380679,6,0.25,0.45,0.22,0,0,0.05607,0.998427],["arch","gold",3.209203,5.122949,6,0.25,0.45,0.22,0,0,0.167506,0.985871],["arch","gold",2.878862,5.808909,6,0.25,0.45,0.22,0,0,0.276836,0.960917],["arch","gold",2.404163,6.404163,6,0.25,0.45,0.22,0,0,0.382683,0.92388],["arch","gold",1.808909,6.878862,6,0.25,0.45,0.22,0,0,0.483719,0.875223],["arch","gold",1.122949,7.209203,6,0.25,0.45,0.22,0,0,0.578671,0.815561],["arch","gold",0.380679,7.378622,6,0.25,0.45,0.22,0,0,0.666347,0.745642],["crossing","ruby",-3,3.15,0,0.5,0.15,0.76,0,0,0,1],["crossing","blue",-2,3.433333,0,0.5,0.15,0.76,0,0,0,1],["crossing","jade",-1,3.716667,0,0.5,0.15,0.76,0,0,0,1],["crossing","gold",0,4,0,0.5,0.15,0.76,0,0,0,1],["crossing","jade",1,4.283333,0,0.5,0.15,0.76,0,0,0,1],["crossing","blue",2,4.566667,0,0.5,0.15,0.76,0,0,0,1],["crossing","ruby",3,4.85,0,0.5,0.15,0.76,0,0,0,1],["light","gold",-3.31,4.494975,-5.505025,0.065,0.065,0.76,0.382683,0,0,0.92388],["light","gold",-3.31,3.505025,-5.505025,0.065,0.065,0.76,0.92388,0,0,0.382683],["light","gold",-3.31,3.505025,-6.494975,0.065,0.065,0.76,0.92388,0,0,-0.382683],["light","gold",-3.31,4.494975,-6.494975,0.065,0.065,0.76,0.382683,0,0,-0.92388],["light","gold",-3.31,4.494975,6.494975,0.065,0.065,0.76,0.382683,0,0,0.92388],["light","gold",-3.31,3.505025,6.494975,0.065,0.065,0.76,0.92388,0,0,0.382683],["light","gold",-3.31,3.505025,5.505025,0.065,0.065,0.76,0.92388,0,0,-0.382683],["light","gold",-3.31,4.494975,5.505025,0.065,0.065,0.76,0.382683,0,0,-0.92388],["light","gold",3.31,4.494975,-5.505025,0.065,0.065,0.76,0.382683,0,0,0.92388],["light","gold",3.31,3.505025,-5.505025,0.065,0.065,0.76,0.92388,0,0,0.382683],["light","gold",3.31,3.505025,-6.494975,0.065,0.065,0.76,0.92388,0,0,-0.382683],["light","gold",3.31,4.494975,-6.494975,0.065,0.065,0.76,0.382683,0,0,-0.92388],["light","gold",3.31,4.494975,6.494975,0.065,0.065,0.76,0.382683,0,0,0.92388],["light","gold",3.31,3.505025,6.494975,0.065,0.065,0.76,0.92388,0,0,0.382683],["light","gold",3.31,3.505025,5.505025,0.065,0.065,0.76,0.92388,0,0,-0.382683],["light","gold",3.31,4.494975,5.505025,0.065,0.065,0.76,0.382683,0,0,-0.92388]];
 const palette={"stone":"#38445f","gold":"#c89c56","ruby":"#b83b75","blue":"#307ec4","jade":"#289b91","spire":"#66d9e1"};
 const group=new THREE.Group();
 group.name='Rose Arcade';
 group.position.x=23.5;
 group.rotation.y=Math.PI/2;
 group.scale.set(.85,.86,.82);
 parent.add(group);
 const box=new THREE.BoxGeometry(2,2,2);
 const batches=new Map();
 function put(key,position,scale,rotation){
   const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),new THREE.Quaternion(...rotation),new THREE.Vector3(...scale));
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push(matrix);
 }
 function solid(position,scale,material){
   const mesh=new THREE.Mesh(box,material);
   mesh.position.set(...position);mesh.scale.set(...scale);
   mesh.userData.mskCollider=true;
   group.add(mesh);
 }
 const stone=new THREE.MeshStandardMaterial({color:palette.stone,roughness:.42});
 solid([0,8,0],[4,.12,8],stone);
 for(const side of [-1,1])solid([side*4,4,0],[.25,4,8],stone);
 for(const [kind,key,x,y,z,w,h,d,...q] of tiles){
   if(kind==='wall')continue;
   if(['step','inverted','crossing'].includes(kind)){
     solid([x,y,z],[w,h,d],stone);
     put(kind==='crossing'?key:'gold',[x,y,z],[w+.004,h+.004,d+.004],q);
     continue;
   }
   if(kind==='panel'){
     const level=y===0?.012:7.868;
     put(key,[x,level,z],[w,.01,d],q);
     put('gold',[x,level,z],[.052,.016,1.14],[0,.38268343,0,.92387953]);
     put('gold',[x,level,z],[.052,.016,1.14],[0,-.38268343,0,.92387953]);
   }else put(key,[x,y,z],[w,h,d],q);
 }
 for(const [key,matrices] of batches){
   const trim=key==='gold',color=palette[key];
   const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:trim?.13:.52,roughness:trim?.32:.13,metalness:trim?.68:.12});
   const mesh=new THREE.InstancedMesh(box,mat,matrices.length);
   matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
   mesh.userData.mskNoCollision=true;
   group.add(mesh);
 }
 return group;
}
