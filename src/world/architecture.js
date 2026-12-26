/**
 * Glass Labyrinth v11.0 — High-Craft Architectural & Monument Builders
 * Fluted cathedral columns, stained-glass rose arches, Grand Prism Monument,
 * Escher staircases, rotating brass astrolabes, crystal spire islets,
 * glowing crystal lanterns, volumetric sunbeams, and solid 3D hero sculptures.
 */
import * as THREE from 'three';

export function buildCathedralColumn(mats, height = 11.5, radius = 0.62) {
  const g = new THREE.Group();

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.65, radius * 1.85, 0.55, 8), mats.atriumMarble);
  base1.position.y = 0.275;
  base1.castShadow = base1.receiveShadow = true;
  g.add(base1);

  const brassRingLow = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.18, 0.11, 10, 24), mats.antiqueBrass);
  brassRingLow.rotation.x = Math.PI / 2;
  brassRingLow.position.y = 0.62;
  g.add(brassRingLow);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 1.05, height - 1.5, 16), mats.escherGlassFloor);
  shaft.position.y = 0.65 + (height - 1.5) / 2;
  shaft.castShadow = shaft.receiveShadow = true;
  g.add(shaft);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, height - 1.7, 0.11), mats.antiqueBrass);
    rib.position.set(Math.cos(a) * radius * 0.96, 0.65 + (height - 1.5) / 2, Math.sin(a) * radius * 0.96);
    g.add(rib);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.55, radius * 0.95, 0.85, 8), mats.antiqueBrass);
  cap.position.y = height - 0.425;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

export function buildGrandPrismMonument(mats) {
  const g = new THREE.Group();

  // Tier 1: Wide white-marble octagonal dais
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.45, 0.36, 16), mats.atriumMarble);
  tier1.position.y = 0.18;
  tier1.receiveShadow = tier1.castShadow = true;
  g.add(tier1);

  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.09, 10, 48), mats.antiqueBrass);
  rim1.rotation.x = Math.PI / 2;
  rim1.position.y = 0.36;
  g.add(rim1);

  // Tier 2: Stepped marble & gilded pedestal
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.55, 0.46, 12), mats.atriumMarble);
  tier2.position.y = 0.59;
  tier2.receiveShadow = tier2.castShadow = true;
  g.add(tier2);

  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(2.16, 0.08, 10, 36), mats.goldGlow);
  rim2.rotation.x = Math.PI / 2;
  rim2.position.y = 0.84;
  g.add(rim2);

  // Luminous crystal energy pool on top of the dais
  const energyDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.92, 32),
    new THREE.MeshStandardMaterial({
      color: 0x7df8ff,
      emissive: 0x26c6da,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.2
    })
  );
  energyDisc.rotation.x = -Math.PI / 2;
  energyDisc.position.y = 0.84;
  g.add(energyDisc);

  // 4 sculpted brass-and-crystal corner buttress pillars cradling the Grand Prism
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.55, 8), mats.antiqueBrass);
    pil.position.set(Math.cos(a) * 1.95, 1.15, Math.sin(a) * 1.95);
    pil.castShadow = true;
    g.add(pil);

    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.aquaCrystal);
    tip.position.set(Math.cos(a) * 1.95, 2.08, Math.sin(a) * 1.95);
    g.add(tip);
  }

  // Central levitating faceted Grand Prism Crystal + Inner Golden Core + Dual Rune Rings
  const prismCore = new THREE.Group();
  prismCore.position.set(0, 2.75, 0);

  const outerCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshPhysicalMaterial({
      color: 0xb6f8ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88
    })
  );
  outerCrystal.scale.set(0.85, 1.48, 0.85);
  outerCrystal.castShadow = true;
  prismCore.add(outerCrystal);

  const innerGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.goldGlow);
  innerGold.scale.set(0.9, 1.35, 0.9);
  prismCore.add(innerGold);

  const runeRingA = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.055, 10, 48), mats.goldGlow);
  runeRingA.rotation.x = Math.PI * 0.36;
  prismCore.add(runeRingA);

  const runeRingB = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.04, 10, 48), mats.aquaCrystal);
  runeRingB.rotation.x = -Math.PI * 0.32;
  runeRingB.rotation.y = Math.PI * 0.25;
  prismCore.add(runeRingB);

  // 3 Orbiting Solar Prism Key Sockets
  const sockets = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const sockMat = new THREE.MeshStandardMaterial({
      color: 0x94d8ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.7
    });
    const sock = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), sockMat);
    sock.position.set(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95);
    prismCore.add(sock);
    sockets.push(sock);
  }

  g.add(prismCore);

  // Warm upward radiance light
  const glowLight = new THREE.PointLight(0x8ef5ff, 3.2, 16, 1.6);
  glowLight.position.set(0, 2.8, 0);
  g.add(glowLight);

  g.userData = { prismCore, runeRingA, runeRingB, sockets };
  return g;
}

export function buildCrystalSpireIslet(mats, scale = 1.0, accentHex = 0x6ef4ff) {
  const g = new THREE.Group();

  // Floating carved marble & brass sky-island base
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.6 * scale, 1.8 * scale, 0.7 * scale, 8), mats.atriumMarble);
  cap.position.y = 0;
  g.add(cap);

  const under = new THREE.Mesh(new THREE.ConeGeometry(1.8 * scale, 3.2 * scale, 8), mats.antiqueBrass);
  under.rotation.x = Math.PI;
  under.position.y = -1.95 * scale;
  g.add(under);

  const brassBand = new THREE.Mesh(new THREE.TorusGeometry(2.62 * scale, 0.1 * scale, 8, 24), mats.antiqueBrass);
  brassBand.rotation.x = Math.PI / 2;
  brassBand.position.y = 0.28 * scale;
  g.add(brassBand);

  // Multi-faceted glowing crystal tower cluster rising from the islet
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });

  const spireSpecs = [
    { x: 0, z: 0, r: 0.62, h: 6.2, rx: 0, rz: 0 },
    { x: 0.85, z: 0.5, r: 0.42, h: 4.1, rx: 0.12, rz: -0.18 },
    { x: -0.82, z: 0.45, r: 0.38, h: 3.6, rx: 0.1, rz: 0.2 },
    { x: 0.15, z: -0.9, r: 0.44, h: 4.5, rx: -0.16, rz: 0.08 }
  ];
  for (const s of spireSpecs) {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r * 0.22 * scale, s.r * scale, s.h * scale, 6),
      crystalMat
    );
    shaft.position.set(s.x * scale, (s.h * 0.5 + 0.2) * scale, s.z * scale);
    shaft.rotation.set(s.rx, 0, s.rz);
    g.add(shaft);
  }

  return g;
}

export function buildCrystalLanternPillar(mats, accentHex = 0xffe48a) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.42, 8), mats.atriumMarble);
  base.position.y = 0.21;
  g.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.3, 8), mats.antiqueBrass);
  post.position.y = 1.55;
  post.castShadow = true;
  g.add(post);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.5, roughness: 0.15 })
  );
  orb.position.y = 2.95;
  g.add(orb);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), mats.antiqueBrass);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 2.95;
  g.add(halo);

  return g;
}

export function buildStainedGlassArch(mats, width = 9.0, height = 10.5, accentColor = 0x6ef4ff) {
  const g = new THREE.Group();
  const half = width / 2;

  const leftCol = buildCathedralColumn(mats, height * 0.72, 0.52);
  leftCol.position.x = -half;
  g.add(leftCol);

  const rightCol = buildCathedralColumn(mats, height * 0.72, 0.52);
  rightCol.position.x = half;
  g.add(rightCol);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(half, 0.34, 12, 32, Math.PI), mats.antiqueBrass);
  arch.position.y = height * 0.72;
  arch.castShadow = true;
  g.add(arch);

  const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.18, 12, 32), mats.antiqueBrass);
  roseFrame.position.set(0, height * 0.72 + half * 0.55, 0);
  g.add(roseFrame);

  const roseDisc = new THREE.Mesh(new THREE.CircleGeometry(1.92, 32), mats.stainedGlassRose);
  roseDisc.position.set(0, height * 0.72 + half * 0.55, 0);
  roseDisc.material.side = THREE.DoubleSide;
  g.add(roseDisc);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.06, 8, 32),
    new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  glowRing.position.copy(roseFrame.position);
  g.add(glowRing);

  return g;
}

export function buildRotatingAstrolabe(mats, radius = 6.4) {
  const root = new THREE.Group();
  const rings = [];
  const specs = [
    { r: radius, tube: 0.16, tilt: [0.35, 0, 0.1], speed: [0.18, 0.25, 0] },
    { r: radius * 0.82, tube: 0.13, tilt: [-0.5, 0.2, 0], speed: [-0.22, 0.14, 0.16] },
    { r: radius * 0.64, tube: 0.11, tilt: [0.15, -0.4, 0.6], speed: [0.3, -0.2, 0.1] }
  ];
  for (const s of specs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 14, 48), mats.antiqueBrass);
    ring.rotation.set(s.tilt[0], s.tilt[1], s.tilt[2]);
    ring.userData.rotSpeed = s.speed;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.goldGlow);
      orb.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
      ring.add(orb);
    }
    root.add(ring);
    rings.push(ring);
  }
  root.userData.rings = rings;
  return root;
}

export function buildEscherStaircase(mats, steps = 12, width = 3.2, rise = 0.34, run = 0.72) {
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, run * 1.08), mats.escherGlassFloor);
    step.position.set(0, i * rise + 0.12, -i * run);
    step.castShadow = step.receiveShadow = true;
    g.add(step);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.07, 0.09), mats.antiqueBrass);
    trim.position.set(0, i * rise + 0.24, -i * run + run * 0.5);
    g.add(trim);
  }
  const totalLen = Math.hypot(steps * run, steps * rise);
  const angle = Math.atan2(steps * rise, steps * run);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, totalLen, 10), mats.antiqueBrass);
    rail.rotation.x = Math.PI / 2 - angle;
    rail.position.set(side * (width / 2 - 0.1), (steps * rise) / 2 + 1.05, -(steps * run) / 2);
    g.add(rail);
  }
  return g;
}

export function buildCrystalCluster(mats, count = 6, scale = 1.0, useAqua = false) {
  const g = new THREE.Group();
  const mat = useAqua ? mats.aquaCrystal : mats.amethystCrystal;
  for (let i = 0; i < count; i++) {
    const h = (1.6 + (i % 3) * 1.15) * scale;
    const r = (0.28 + (i % 2) * 0.16) * scale;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r, h, 6), mat);
    const a = (i / count) * Math.PI * 2;
    spire.position.set(Math.cos(a) * r * 1.4, h * 0.45, Math.sin(a) * r * 1.4);
    spire.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.09);
    spire.rotation.x = Math.sin(a) * 0.22;
    spire.castShadow = true;
    g.add(spire);
  }
  return g;
}

export function buildCrystalBonsaiTree(mats, scale = 1.0) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * scale, 0.72 * scale, 0.55 * scale, 10), mats.atriumMarble);
  pot.position.y = 0.275 * scale;
  g.add(pot);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 1.9 * scale, 8), mats.darkCedar);
  trunk.position.y = 1.25 * scale;
  trunk.rotation.z = 0.14;
  trunk.castShadow = true;
  g.add(trunk);

  const clusters = [
    [0.35, 2.35, 0.1, 0.72, mats.aquaCrystal],
    [-0.45, 2.1, 0.3, 0.6, mats.botanicalLeaf],
    [0.05, 2.75, -0.25, 0.65, mats.amethystCrystal]
  ];
  for (const [x, y, z, r, mat] of clusters) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    crown.position.set(x * scale, y * scale, z * scale);
    crown.castShadow = true;
    g.add(crown);
  }
  return g;
}

export function buildTeaHousePavilion(mats) {
  const g = new THREE.Group();

  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 9.0), mats.darkCedar);
  deck.position.y = 0.225;
  deck.receiveShadow = true;
  g.add(deck);

  for (const sx of [-4.6, 4.6]) {
    for (const sz of [-3.9, 3.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 5.2, 8), mats.darkCedar);
      post.position.set(sx, 2.8, sz);
      post.castShadow = true;
      g.add(post);
    }
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.4, 0.22), mats.teahouseShoji);
  backWall.position.set(0, 2.6, -3.9);
  g.add(backWall);

  for (const sx of [-4.6, 4.6]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 7.6), mats.teahouseShoji);
    sideWall.position.set(sx, 2.6, 0);
    g.add(sideWall);
  }

  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.2, 4), mats.darkCedar);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.position.y = 6.3;
  roofLower.castShadow = true;
  g.add(roofLower);

  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.5, 4), mats.antiqueBrass);
  roofCap.rotation.y = Math.PI / 4;
  roofCap.position.y = 7.7;
  g.add(roofCap);

  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.3, 0.72, 16), mats.darkCedar);
  table.position.set(0, 0.8, 0.4);
  g.add(table);

  // Solid 3D porcelain & gold prism teapot on the tea table
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mats.aquaCrystal);
  pot.scale.set(1.1, 0.85, 1.1);
  pot.position.set(0, 1.38, 0.4);
  g.add(pot);
  const lid = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.goldGlow);
  lid.position.set(0, 1.72, 0.4);
  g.add(lid);

  return g;
}

export function buildBotanicalFern(mats, scale = 1.0) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 2.4 * scale, 5), mats.botanicalLeaf);
    frond.position.set(Math.cos(a) * 0.7 * scale, 0.9 * scale, Math.sin(a) * 0.7 * scale);
    frond.rotation.z = -Math.cos(a) * 0.65;
    frond.rotation.x = Math.sin(a) * 0.65;
    g.add(frond);
  }
  const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * scale, 0), mats.aquaCrystal);
  bud.position.y = 0.85 * scale;
  g.add(bud);
  return g;
}
