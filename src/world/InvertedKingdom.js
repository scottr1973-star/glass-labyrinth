/**
 * GL-D09 Floating Sky Isles & Inverted Kingdom + Gravity-Flip Jumping
 * - Streamed region ('inverted') wired directly into Moonskai WorldStreamer (GL-D08 API)
 * - 7 Floating Crystal Sky Islands with walkable top decks AND walkable crystal undersides
 * - Upside-Down Inverted Crystal Citadel hanging beneath the central island
 * - Gravity-Flip Jump (G key or HUD button) casts along local UP to flip onto island undersides
 * - 6 Collectible Inverted Crown Shards (3 topside, 3 underside) + starlight finale
 * - Upside-Down Mirror Archway in East Gravity Gallery + quick-travel in Rose Menu
 */

export function installInvertedKingdom({
  THREE,
  scene,
  world,
  streamer,
  player,
  audio,
  vfx,
  showToast,
  toggleWingModal,
  closeDialogue,
}) {
  const loader = new THREE.TextureLoader();
  const texAurora = loader.load('./assets/inverted/tex_inverted_sky_aurora.jpg');
  texAurora.colorSpace = THREE.SRGBColorSpace;
  texAurora.wrapS = texAurora.wrapT = THREE.RepeatWrapping;

  const texIsle = loader.load('./assets/inverted/tex_floating_isle_crystal.jpg');
  texIsle.colorSpace = THREE.SRGBColorSpace;
  texIsle.wrapS = texIsle.wrapT = THREE.RepeatWrapping;
  texIsle.repeat.set(2, 2);

  // =========================================================================
  // 1. EAST GRAVITY GALLERY — UPSIDE-DOWN MIRROR ARCHWAY PORTAL
  // =========================================================================
  const archwayPos = new THREE.Vector3(38, 0, 12);
  const archwayGroup = new THREE.Group();
  archwayGroup.position.copy(archwayPos);

  const archFrameMat = new THREE.MeshStandardMaterial({
    color: 0xd9b8ff,
    emissive: 0x5c2b9e,
    emissiveIntensity: 0.55,
    metalness: 0.72,
    roughness: 0.22,
  });
  const archTorus = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.2, 16, 48, Math.PI),
    archFrameMat
  );
  archTorus.position.y = 2.4;
  archwayGroup.add(archTorus);

  for (const sx of [-2.35, 2.35]) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 2.4, 12),
      archFrameMat
    );
    pillar.position.set(sx, 1.2, 0);
    archwayGroup.add(pillar);
  }

  const portalMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTex: { value: texAurora },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uTex;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        vec2 uv = vec2(0.5 + 0.42 * cos(a + uTime * 0.55 - r * 2.2), 0.5 + 0.42 * sin(a + uTime * 0.55 - r * 2.2));
        vec3 col = texture2D(uTex, uv).rgb;
        float rim = smoothstep(0.65, 1.0, r);
        col += vec3(0.45, 0.85, 1.0) * rim * 0.75;
        float alpha = smoothstep(1.02, 0.78, r) * 0.92;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(2.15, 40), portalMat);
  portalDisc.position.y = 2.4;
  archwayGroup.add(portalDisc);

  const archwayLight = new THREE.PointLight(0xa46cff, 2.2, 16);
  archwayLight.position.set(0, 2.8, 0.8);
  archwayGroup.add(archwayLight);

  world.worldGroup.add(archwayGroup);

  // =========================================================================
  // 2. FLOATING SKY ISLES & INVERTED KINGDOM STREAMED REGION
  // =========================================================================
  let inInverted = false;
  let portalCooldown = 0;
  let shardsCollected = 0;
  const crownShards = [];
  let invertedSkyMesh = null;
  const returnPortalPos = new THREE.Vector3(0, 2.5, -7.8);
  const animatedNodes = [];
  const invertedGroup = new THREE.Group();
  invertedGroup.visible = false;

  const ISLAND_SPECS = [
    // Central Sanctuary Island (has full Upside-Down Citadel underneath!)
    { pos: [0, 0, 0], radius: 9.5, thickness: 2.2, central: true },
    // 6 Surrounding Floating Crystal Sky Islands at varied heights
    { pos: [17, 2.4, -7], radius: 5.2, thickness: 1.7 },
    { pos: [14, 5.2, 13], radius: 4.8, thickness: 1.6 },
    { pos: [-16, 3.0, 11], radius: 5.0, thickness: 1.7 },
    { pos: [-18, 6.0, -9], radius: 4.6, thickness: 1.6 },
    { pos: [0, 8.2, -21], radius: 5.5, thickness: 1.8 },
    { pos: [0, 7.6, 22], radius: 5.2, thickness: 1.7 },
  ];

  function markSurface(mesh) {
    mesh.userData.mskStreamCollider = true;
    mesh.userData.mskClimb = true;
    return mesh;
  }

  function buildInvertedRegion(group) {
    // Aurora Cosmos Sky Dome
    const skyMat = new THREE.MeshBasicMaterial({
      map: texAurora,
      side: THREE.BackSide,
      depthWrite: false,
    });
    invertedSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(145, 36, 24), skyMat);
    group.add(invertedSkyMesh);

    // Rich ambient + celestial key lights
    group.add(new THREE.HemisphereLight(0x9ee8ff, 0x7b42c8, 1.35));
    const dirLight = new THREE.DirectionalLight(0xffe8c2, 1.1);
    dirLight.position.set(24, 38, 18);
    group.add(dirLight);
    const underLight = new THREE.DirectionalLight(0x6cf2ff, 0.85);
    underLight.position.set(-18, -32, -14);
    group.add(underLight);

    const topMat = new THREE.MeshStandardMaterial({
      map: texIsle,
      roughness: 0.28,
      metalness: 0.25,
    });
    const underMat = new THREE.MeshStandardMaterial({
      map: texIsle,
      color: 0xd9b0ff,
      emissive: 0x3b1866,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.45,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xffe48a,
      emissive: 0x5c3c00,
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.2,
    });
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x7ef7ff,
      emissive: 0x1e6b8c,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.84,
      roughness: 0.15,
      metalness: 0.35,
    });

    // Build all 7 Floating Islands (each has walkable top + walkable underside)
    ISLAND_SPECS.forEach((spec, idx) => {
      const [ix, iy, iz] = spec.pos;
      const r = spec.radius;
      const th = spec.thickness;

      // Top walkable crystal disc
      const topMesh = markSurface(
        new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.96, th * 0.55, 24), topMat)
      );
      topMesh.position.set(ix, iy - th * 0.275, iz);
      group.add(topMesh);

      // Underside walkable crystal terrace (for Gravity-Flip Jumping!)
      const underMesh = markSurface(
        new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.86, th * 0.55, 24), underMat)
      );
      underMesh.position.set(ix, iy - th * 0.82, iz);
      group.add(underMesh);

      // Golden filigree rim ring
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, 0.14, 10, 42), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(ix, iy - 0.05, iz);
      group.add(rim);

      // Glowing underside gravity ring beacon so kids see flip-able undersides clearly
      const flipRing = new THREE.Mesh(
        new THREE.RingGeometry(r * 0.42, r * 0.54, 32),
        new THREE.MeshBasicMaterial({
          color: 0xc878ff,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flipRing.rotation.x = Math.PI / 2;
      flipRing.position.set(ix, iy - th - 0.12, iz);
      group.add(flipRing);

      // Decorative crystal spires on perimeter
      for (let s = 0; s < (spec.central ? 6 : 3); s++) {
        const ang = (s / (spec.central ? 6 : 3)) * Math.PI * 2 + idx * 0.7;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 2.6 + (s % 2) * 1.1, 6),
          new THREE.MeshStandardMaterial({
            color: s % 2 === 0 ? 0x6ef2ff : 0xff8fe6,
            emissive: s % 2 === 0 ? 0x164a66 : 0x5c184c,
            emissiveIntensity: 0.5,
            roughness: 0.15,
            metalness: 0.3,
          })
        );
        spire.position.set(ix + Math.cos(ang) * (r - 1.1), iy + 1.3, iz + Math.sin(ang) * (r - 1.1));
        group.add(spire);
      }

      // Central Island: build the Upside-Down Inverted Crystal Citadel hanging underneath!
      if (spec.central) {
        const citadel = new THREE.Group();
        citadel.position.set(ix, iy - th - 0.1, iz);

        const towerMat = new THREE.MeshStandardMaterial({
          color: 0x9cf0ff,
          emissive: 0x2c4b8c,
          emissiveIntensity: 0.55,
          roughness: 0.18,
          metalness: 0.4,
        });
        for (let t = 0; t < 4; t++) {
          const a = (t / 4) * Math.PI * 2 + Math.PI / 4;
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 5.4, 8), towerMat);
          tower.position.set(Math.cos(a) * 4.6, -2.7, Math.sin(a) * 4.6);
          citadel.add(tower);

          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 8), rimMat);
          cap.rotation.x = Math.PI;
          cap.position.set(Math.cos(a) * 4.6, -6.5, Math.sin(a) * 4.6);
          citadel.add(cap);
        }

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(2.0, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshStandardMaterial({
            color: 0xffe48a,
            emissive: 0xaa6c1e,
            emissiveIntensity: 0.7,
            roughness: 0.15,
            metalness: 0.5,
          })
        );
        dome.rotation.x = Math.PI;
        dome.position.y = -0.2;
        citadel.add(dome);

        group.add(citadel);
      }
    });

    // Build shimmering Prism Light Bridges connecting central island to outer islands
    for (let i = 1; i < ISLAND_SPECS.length; i++) {
      const a = new THREE.Vector3(...ISLAND_SPECS[0].pos);
      const b = new THREE.Vector3(...ISLAND_SPECS[i].pos);
      const dist = b.distanceTo(a);
      const mid = a.clone().add(b).multiplyScalar(0.5);

      const bridgeLen = Math.max(2, dist - ISLAND_SPECS[0].radius * 0.85 - ISLAND_SPECS[i].radius * 0.85);
      const bridge = markSurface(
        new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, bridgeLen), bridgeMat)
      );
      bridge.position.copy(mid);
      bridge.lookAt(b);
      group.add(bridge);
    }

    // 6 Collectible Inverted Crown Shards (3 on island tops, 3 on undersides!)
    const shardPositions = [
      { pos: [17, 3.6, -7], upsideDown: false },
      { pos: [-16, 4.2, 11], upsideDown: false },
      { pos: [0, 9.4, -21], upsideDown: false },
      { pos: [0, -3.5, 0], upsideDown: true },
      { pos: [14, 2.3, 13], upsideDown: true },
      { pos: [-18, 3.1, -9], upsideDown: true },
    ];

    crownShards.length = 0;
    const shardGeo = new THREE.OctahedronGeometry(0.68, 0);
    shardPositions.forEach((sp, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: sp.upsideDown ? 0xd088ff : 0xffe48a,
        emissive: sp.upsideDown ? 0x6b28cc : 0xb36f00,
        emissiveIntensity: 0.85,
        roughness: 0.12,
        metalness: 0.4,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      mesh.position.set(...sp.pos);
      group.add(mesh);
      crownShards.push({
        mesh,
        baseY: sp.pos[1],
        upsideDown: sp.upsideDown,
        collected: false,
        phase: i * 1.1,
      });
    });

    // Return Mirror Portal back to East Gravity Gallery
    const retGroup = new THREE.Group();
    retGroup.position.copy(returnPortalPos);
    const retRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.18, 14, 40), rimMat);
    retGroup.add(retRing);
    const retDisc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 36), portalMat);
    retGroup.add(retDisc);
    group.add(retGroup);
    animatedNodes.push(retRing);
  }

  streamer.registerRegion('inverted', {
    group: invertedGroup,
    spawn: [0, 1.4, 5.2],
    build: buildInvertedRegion,
    label: 'Inverted Kingdom · Sky Isles',
  });

  async function enterInvertedKingdom() {
    if (inInverted) return;
    inInverted = true;
    portalCooldown = 2.2;
    audio.playSfx('portal', 0.72);
    await streamer.swapToRegion('inverted');
    player.body.reset(new THREE.Vector3(0, 1.4, 5.2));
    player.visualFrame.identity();
    showToast('Welcome to the Inverted Kingdom! Press G (or Flip) to leap onto island undersides!');
  }

  async function returnToLabyrinth() {
    if (!inInverted) return;
    inInverted = false;
    portalCooldown = 2.2;
    player.body.release();
    audio.playSfx('portal', 0.72);
    await streamer.swapToRegion('atrium', [34, 1.0, 12]);
    player.body.reset(new THREE.Vector3(34, 1.0, 12));
    player.visualFrame.identity();
    showToast('Returned to the East Gravity Gallery!');
  }

  // =========================================================================
  // 3. UNIVERSAL GRAVITY-FLIP JUMP (G KEY + TOUCH BUTTON)
  // =========================================================================
  function triggerGravityFlipJump() {
    audio.unlock();
    const isInvertedNow = player.gravityMode === 'ceiling' || player.gravityMode === 'wall';

    if (isInvertedNow) {
      player.body.release();
      player.powers?.activate?.('featherfall');
      audio.playSfx('gravity', 0.65);
      vfx.emitShockwave(player.root.position.clone(), { color: 0x6ef2ff, maxScale: 5.5 });
      showToast('Gravity restored — upright!');
      return true;
    }

    const origin = player.root.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    const upDir = new THREE.Vector3(0, 1, 0);
    const hit = world.surfaceField.cast(origin, upDir, 24);

    if (hit && player.body.attach(hit)) {
      if (!player.grip) player.toggleGrip();
      audio.playSfx('gravity', 0.72);
      vfx.emitShockwave(player.root.position.clone(), { color: 0xc878ff, maxScale: 6.5 });
      showToast('Gravity Flipped! Walking upside-down!');
      return true;
    }

    showToast('Move underneath a floating island or ceiling to Gravity-Flip!');
    return false;
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) {
      triggerGravityFlipJump();
    }
  });

  // Add compact Gravity-Flip button to controls bar if present
  const controlsBar = document.getElementById('controls-bar');
  if (controlsBar && !document.getElementById('btn-gravity-flip')) {
    const flipBtn = document.createElement('button');
    flipBtn.id = 'btn-gravity-flip';
    flipBtn.className = 'icon-btn';
    flipBtn.textContent = 'Flip (G)';
    flipBtn.title = 'Gravity-Flip onto floating island undersides';
    flipBtn.onclick = () => triggerGravityFlipJump();
    controlsBar.appendChild(flipBtn);
  }

  // Add "Inverted Kingdom" quick-travel button to Rose Menu
  const nav = document.querySelector('#rose-menu nav');
  if (nav && !document.getElementById('btn-visit-inverted')) {
    const invBtn = document.createElement('button');
    invBtn.id = 'btn-visit-inverted';
    invBtn.className = 'icon-btn';
    invBtn.textContent = 'Inverted Kingdom';
    invBtn.onclick = () => {
      if (typeof toggleWingModal === 'function') toggleWingModal(false);
      if (typeof closeDialogue === 'function') closeDialogue();
      audio.unlock();
      enterInvertedKingdom();
    };
    nav.appendChild(invBtn);
  }

  function update(dt, elapsed, playerPos) {
    portalMat.uniforms.uTime.value = elapsed;
    if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);

    if (invertedSkyMesh && inInverted) {
      invertedSkyMesh.rotation.y = elapsed * 0.012;
    }
    for (const node of animatedNodes) {
      node.rotation.z = elapsed * 0.45;
    }

    if (!inInverted) {
      if (
        portalCooldown <= 0 &&
        streamer.getActiveRegion() === 'atrium' &&
        playerPos.distanceTo(archwayPos) < 2.6
      ) {
        enterInvertedKingdom();
      }
      return;
    }

    // Inside Inverted Kingdom: animate & collect Crown Shards
    for (const shard of crownShards) {
      if (shard.collected) continue;
      shard.mesh.rotation.y = elapsed * 1.6 + shard.phase;
      shard.mesh.position.y = shard.baseY + Math.sin(elapsed * 2.2 + shard.phase) * 0.25;

      if (playerPos.distanceTo(shard.mesh.position) < 2.0) {
        shard.collected = true;
        shard.mesh.visible = false;
        shardsCollected++;
        audio.playSfx('key', 0.65);
        vfx.emitBurst(shard.mesh.position.clone(), {
          color: shard.upsideDown ? 0xd088ff : 0xffe48a,
          count: 36,
        });
        if (shardsCollected === crownShards.length) {
          showToast('All 6 Inverted Crown Shards collected! You mastered the Sky Isles!');
          vfx.emitShockwave(playerPos.clone(), { color: 0xffe48a, maxScale: 12 });
        } else {
          showToast(`Inverted Crown Shard ${shardsCollected}/${crownShards.length} collected!`);
        }
      }
    }

    // Check return portal
    if (portalCooldown <= 0 && playerPos.distanceTo(returnPortalPos) < 2.5) {
      returnToLabyrinth();
    }
  }

  return {
    update,
    isActive: () => inInverted,
    triggerGravityFlipJump,
    enterInvertedKingdom,
    returnToLabyrinth,
  };
}
