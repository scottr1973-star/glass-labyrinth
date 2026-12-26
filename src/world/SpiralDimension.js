// Glass Labyrinth — GL-D08 World Transformation, GPU Swirling Secret Tie-Dye Spiral,
// Psychedelic Transition Tunnel & Explorable Spiral Dimension
import * as THREE from 'three';

function createSwirlingSpiralShader(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uGlow: { value: 1.15 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uGlow;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        float a = atan(p.y, p.x);

        // True mathematical inward spiral deformation (NOT a flat rotating image!)
        float swirl = 2.6 * exp(-r * 2.4) + 0.55 * sin(r * 10.0 - uTime * 2.4);
        float flowR = fract(r * 1.18 - uTime * 0.16);
        float newA = a + uTime * 0.58 + swirl;

        vec2 warpedUv = vec2(0.5) + vec2(cos(newA), sin(newA)) * (flowR * 0.49);
        vec3 col = texture2D(uMap, clamp(warpedUv, 0.005, 0.995)).rgb;

        // Luminous depth vortex core + stained-glass edge shimmer
        float coreGlow = exp(-r * 5.2) * 0.65;
        float ripple = 0.08 * sin(r * 24.0 - uTime * 4.0);
        col = col * (uGlow + ripple) + vec3(0.45, 0.85, 1.0) * coreGlow;

        // Smooth circular vignette mask so it fits seamlessly inside the ornate brass/glass frame
        float mask = smoothstep(0.50, 0.46, r);
        if (mask < 0.01) discard;
        gl_FragColor = vec4(col, mask);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

function createTunnelVortexShader(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        // Twisting psychedelic tunnel coordinates along tube length (vUv.y) & circumference (vUv.x)
        float twist = vUv.y * 2.2 - uTime * 0.75;
        vec2 uv = vec2(fract(vUv.x * 2.0 + twist), fract(vUv.y * 3.0 - uTime * 1.15));
        vec3 col = texture2D(uMap, uv).rgb;
        float pulse = 1.05 + 0.25 * sin(vUv.y * 22.0 - uTime * 6.0);
        col *= pulse;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
}

function createWavingTapestryMaterial(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Silk hangs from top (uv.y = 1) and billows gently toward bottom (uv.y = 0)
        float hang = 1.0 - uv.y;
        pos.z += sin(pos.y * 1.8 - uTime * 2.4 + pos.x * 1.4) * 0.14 * hang;
        pos.x += cos(pos.y * 1.4 - uTime * 1.9) * 0.05 * hang;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb * 1.12;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

function createWaterfallMaterial(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 uv1 = vec2(vUv.x, fract(vUv.y * 1.6 + uTime * 0.72));
        vec2 uv2 = vec2(fract(vUv.x + 0.25), fract(vUv.y * 2.4 + uTime * 1.05));
        vec3 c = mix(texture2D(uMap, uv1).rgb, texture2D(uMap, uv2).rgb, 0.45);
        float foam = smoothstep(0.15, 0.0, vUv.y) * 0.65;
        vec3 finalCol = c * 1.25 + vec3(0.75, 0.95, 1.0) * foam;
        gl_FragColor = vec4(finalCol, 0.86);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  });
}

export function installSpiralDimension({
  scene,
  camera,
  world,
  streamer,
  audio,
  vfx,
  showToast,
  setPlayerPos,
}) {
  const base = `${(import.meta.env && import.meta.env.BASE_URL) ? import.meta.env.BASE_URL : './'}assets/spiral/`;
  const loader = new THREE.TextureLoader();

  const loadTex = (name, repeat = 1) => {
    const t = loader.load(base + name);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const texSpiral = loadTex('tex_tiedye_spiral_hero.jpg', 1);
  const texStained = loadTex('tex_stained_glass_prism.jpg', 2);
  const texTapestry = loadTex('tex_tiedye_tapestry.jpg', 1);
  const texCrystalFloor = loadTex('tex_crystal_prism_floor.jpg', 4);

  const spiralShaderMat = createSwirlingSpiralShader(texSpiral);
  const tunnelShaderMat = createTunnelVortexShader(texSpiral);
  const tapestryMat = createWavingTapestryMaterial(texTapestry);
  const waterfallMat = createWaterfallMaterial(texSpiral);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.82 });
  const stainedWallMat = new THREE.MeshStandardMaterial({
    map: texStained, emissiveMap: texStained, emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.42, roughness: 0.22, metalness: 0.15,
  });
  const crystalFloorMat = new THREE.MeshStandardMaterial({
    map: texCrystalFloor, roughness: 0.24, metalness: 0.22,
  });

  // =========================================================================
  // 1. TRANSFORM EXISTING ATRIUM & WINGS + PLACE SECRET TIE-DYE SPIRAL WALL
  // =========================================================================
  const atriumDecor = new THREE.Group();
  atriumDecor.name = 'GL_D08_Atrium_Transformation';
  world.worldGroup.add(atriumDecor);

  // Secret Tie-Dye Spiral Wall on an ornate stained-glass alcove in Grand Atrium
  // ZERO "portal" signs — looks like a mesmerizing decorative mural until you walk right in!
  const SECRET_WALL_POS = new THREE.Vector3(0, 3.0, 15.8);
  const secretAlcove = new THREE.Group();
  secretAlcove.position.copy(SECRET_WALL_POS);

  const spiralDisc = new THREE.Mesh(new THREE.CircleGeometry(2.85, 48), spiralShaderMat);
  spiralDisc.userData.mskNoCollision = true;
  secretAlcove.add(spiralDisc);

  const brassFrame = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.18, 16, 48), brassMat);
  brassFrame.userData.mskNoCollision = true;
  secretAlcove.add(brassFrame);

  // Flanking stained-glass pilasters framing the mural
  for (const sx of [-3.4, 3.4]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.4, 0.7), stainedWallMat);
    pil.position.set(sx, 0, -0.2);
    pil.userData.mskNoCollision = true;
    secretAlcove.add(pil);
  }
  const secretGlow = new THREE.PointLight(0xff77ee, 5.5, 14);
  secretGlow.position.set(0, 0, -1.2);
  secretAlcove.add(secretGlow);
  atriumDecor.add(secretAlcove);

  // 6 Billowing Tie-Dye Silk Tapestries hanging around Grand Atrium colonnade
  const tapCoords = [
    [-11.5, 5.6, -8,  0.45],
    [ 11.5, 5.6, -8, -0.45],
    [-12.5, 5.6,  5,  1.15],
    [ 12.5, 5.6,  5, -1.15],
    [-8.5,  5.6, -15, 0.25],
    [ 8.5,  5.6, -15,-0.25],
  ];
  for (const [tx, ty, tz, ry] of tapCoords) {
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4, 8, 12), tapestryMat);
    banner.position.set(tx, ty, tz);
    banner.rotation.y = ry;
    banner.userData.mskNoCollision = true;
    atriumDecor.add(banner);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.rotation.y = ry;
    rod.position.set(tx, ty + 2.25, tz);
    rod.userData.mskNoCollision = true;
    atriumDecor.add(rod);
  }

  // Helper: Glowing Crystal Spire Cluster
  function addCrystalCluster(parent, x, y, z, scale = 1.0, colors = [0x4ef5ff, 0xff5ce1, 0xffd24d]) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    for (let i = 0; i < 5; i++) {
      const col = colors[i % colors.length];
      const h = (2.2 + (i % 3) * 1.1) * scale;
      const r = (0.28 + (i === 0 ? 0.16 : 0)) * scale;
      const mat = new THREE.MeshStandardMaterial({
        color: col, emissive: col, emissiveIntensity: 0.65,
        roughness: 0.14, metalness: 0.15, transparent: true, opacity: 0.9,
      });
      const spire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
      const ang = (i / 5) * Math.PI * 2;
      spire.position.set(i === 0 ? 0 : Math.cos(ang) * 0.55 * scale, h * 0.45, i === 0 ? 0 : Math.sin(ang) * 0.55 * scale);
      spire.rotation.z = i === 0 ? 0 : (Math.cos(ang) * 0.22);
      spire.rotation.x = i === 0 ? 0 : (Math.sin(ang) * 0.22);
      spire.userData.mskNoCollision = true;
      grp.add(spire);
    }
    parent.add(grp);
    return grp;
  }

  // Transform Atrium corners with tall glowing crystal spires
  addCrystalCluster(atriumDecor, -10, 0, -11, 1.25);
  addCrystalCluster(atriumDecor,  10, 0, -11, 1.25);
  addCrystalCluster(atriumDecor, -10, 0,  11, 1.15);
  addCrystalCluster(atriumDecor,  10, 0,  11, 1.15);

  // =========================================================================
  // 2. PSYCHEDELIC TWISTING TRANSITION TUNNEL (Used during World Streaming)
  // =========================================================================
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'GL_D08_Psychedelic_Tunnel';
  tunnelGroup.visible = false;
  scene.add(tunnelGroup);

  const tunnelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 2, -14),
    new THREE.Vector3(-4, -1.5, -28),
    new THREE.Vector3(3, 2.5, -42),
    new THREE.Vector3(0, 0, -56),
  ]);
  const tunnelMesh = new THREE.Mesh(new THREE.TubeGeometry(tunnelCurve, 72, 3.6, 24, false), tunnelShaderMat);
  tunnelGroup.add(tunnelMesh);

  const tunnelRings = [];
  for (let i = 1; i < 11; i++) {
    const pt = tunnelCurve.getPoint(i / 11);
    const tang = tunnelCurve.getTangent(i / 11);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.08, 10, 32),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x56f7ff : 0xff6ef0 })
    );
    ring.position.copy(pt);
    ring.lookAt(pt.clone().add(tang));
    tunnelGroup.add(ring);
    tunnelRings.push(ring);
  }
  const tunnelLight = new THREE.PointLight(0xffffff, 4, 24);
  tunnelGroup.add(tunnelLight);

  // =========================================================================
  // 3. EXPLORABLE SPIRAL DIMENSION (Streamed Region!)
  // =========================================================================
  const spiralGroup = new THREE.Group();
  spiralGroup.name = 'GL_D08_Spiral_Dimension';
  spiralGroup.visible = false;

  const spiralCrystals = [];
  const spiralLaunchPads = [];
  const RETURN_PORTAL_POS = new THREE.Vector3(0, 3.0, 14.2);

  function addSpiralDeck(parent, x, y, z, w, d, h = 0.8, mat = crystalFloorMat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y - h / 2, z);
    m.userData.mskStreamCollider = true;
    m.userData.mskClimb = true;
    parent.add(m);
    return m;
  }

  function addSpiralTree(parent, x, y, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.4 * scale, 1.8 * scale, 0.2 * scale),
      new THREE.Vector3(-0.3 * scale, 3.6 * scale, -0.2 * scale),
      new THREE.Vector3(0.1 * scale, 5.0 * scale, 0),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.24 * scale, 8, false), brassMat);
    trunk.userData.mskNoCollision = true;
    tree.add(trunk);

    const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * scale, 1), stainedWallMat);
    canopy.position.set(0.1 * scale, 5.4 * scale, 0);
    canopy.userData.mskNoCollision = true;
    tree.add(canopy);
    parent.add(tree);
  }

  async function buildSpiralDimensionRegion(parent) {
    // Swirling Tie-Dye Sky Dome enclosing the entire Spiral Dimension
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), tunnelShaderMat);
    skyDome.userData.mskNoCollision = true;
    parent.add(skyDome);

    const amb = new THREE.HemisphereLight(0xffb8ff, 0x2b1d5a, 1.7);
    parent.add(amb);
    const sun = new THREE.DirectionalLight(0xffe7a8, 1.9);
    sun.position.set(18, 32, 16);
    parent.add(sun);

    // Central Spiral Sanctuary Plaza
    addSpiralDeck(parent, 0, 0, 0, 26, 30, 1.0, crystalFloorMat);

    // Return Swirling Spiral Arch back to Grand Atrium
    const retArch = new THREE.Group();
    retArch.position.copy(RETURN_PORTAL_POS);
    const retDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), spiralShaderMat);
    retDisc.userData.mskNoCollision = true;
    retArch.add(retDisc);
    const retFrame = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.16, 14, 48), brassMat);
    retFrame.userData.mskNoCollision = true;
    retArch.add(retFrame);
    parent.add(retArch);

    // 4 Floating Tie-Dye & Crystal Islands + Rainbow Crystal Bridges
    // North High Island (Waterfall Source!)
    addSpiralDeck(parent, 0, 3.2, -26, 16, 14, 1.0, crystalFloorMat);
    addSpiralDeck(parent, 0, 1.6, -16.5, 4.4, 7.5, 0.5, stainedWallMat); // Ramp/Bridge step
    // Cascading Rainbow Light Waterfall pouring off North Island!
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 6.2), waterfallMat);
    wf.position.set(0, 0.3, -18.8);
    wf.userData.mskNoCollision = true;
    parent.add(wf);

    // East Floating Crystal Island
    addSpiralDeck(parent, 24, 2.0, -4, 14, 14, 1.0, crystalFloorMat);
    addSpiralDeck(parent, 15.5, 1.0, -4, 6.5, 4.0, 0.5, stainedWallMat);

    // West Floating Tapestry Garden Island
    addSpiralDeck(parent, -24, 2.0, -4, 14, 14, 1.0, crystalFloorMat);
    addSpiralDeck(parent, -15.5, 1.0, -4, 6.5, 4.0, 0.5, stainedWallMat);

    // High Crown Floating Island (Reachable via Super-Jump Prism Pad!)
    addSpiralDeck(parent, 0, 7.8, -44, 14, 12, 1.0, crystalFloorMat);
    addSpiralDeck(parent, 0, 5.5, -35.5, 4.2, 6.5, 0.5, stainedWallMat);

    // Super-Jump Launch Pad on North Island
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.6, 0.25, 24),
      new THREE.MeshStandardMaterial({ color: 0x4ef7ff, emissive: 0x4ef7ff, emissiveIntensity: 0.9 })
    );
    pad.position.set(0, 3.35, -31);
    pad.userData.mskNoCollision = true;
    parent.add(pad);
    spiralLaunchPads.push(pad.position.clone());

    // Whimsical Spiral Trees, Crystal Spires & Waving Tapestries
    addSpiralTree(parent, -9, 0, -9, 1.15);
    addSpiralTree(parent,  9, 0, -9, 1.15);
    addSpiralTree(parent, -26, 2.0, -7, 1.25);
    addSpiralTree(parent,  26, 2.0, -7, 1.25);
    addSpiralTree(parent,  0, 7.8, -47, 1.4);

    addCrystalCluster(parent, -10, 0, 8, 1.4);
    addCrystalCluster(parent,  10, 0, 8, 1.4);
    addCrystalCluster(parent,  24, 2.0, -8, 1.5);
    addCrystalCluster(parent, -24, 2.0, -8, 1.5);
    addCrystalCluster(parent,  -5, 3.2, -29, 1.6);
    addCrystalCluster(parent,   5, 3.2, -29, 1.6);

    for (const [bx, by, bz, ry] of [[-11, 4.2, 0, Math.PI/2], [11, 4.2, 0, -Math.PI/2], [-6, 7.2, -26, 0], [6, 7.2, -26, 0]]) {
      const tap = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.0, 8, 12), tapestryMat);
      tap.position.set(bx, by, bz);
      tap.rotation.y = ry;
      tap.userData.mskNoCollision = true;
      parent.add(tap);
    }

    // 6 Collectible Glowing Spiral Crystals scattered across the floating islands!
    const crystalSpots = [
      [0, 1.4, -8],
      [24, 3.4, -4],
      [-24, 3.4, -4],
      [0, 4.6, -24],
      [-4, 9.2, -44],
      [4, 9.2, -44],
    ];
    crystalSpots.forEach((pos, idx) => {
      const cMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({ color: 0xff70f0, emissive: 0x62f5ff, emissiveIntensity: 0.95, roughness: 0.12 })
      );
      cMesh.position.set(...pos);
      cMesh.userData.mskNoCollision = true;
      parent.add(cMesh);
      spiralCrystals.push({ id: `spiral_${idx}`, mesh: cMesh, baseY: pos[1], collected: false });
    });
  }

  // Register both regions with Moonskai WorldStreamer
  streamer.registerRegion('atrium', {
    group: world.worldGroup,
    spawn: [0, 1.0, 6],
    label: 'Grand Atrium Hub',
    disposeOnUnload: false,
  });
  streamer.registerRegion('spiral_dimension', {
    group: spiralGroup,
    spawn: [0, 1.2, 8],
    build: buildSpiralDimensionRegion,
    label: 'Spiral Dimension',
    disposeOnUnload: false,
  });
  streamer.setInitialRegion('atrium');

  // =========================================================================
  // 4. TUNNEL TRANSITION STATE MACHINE & PER-FRAME UPDATE
  // =========================================================================
  let tunnelActive = false;
  let tunnelT = 0;
  let tunnelTarget = 'spiral_dimension';
  let tunnelReturnSpawn = [0, 1.2, 10.5];
  let portalCooldown = 0;
  let spiralCollectedCount = 0;

  async function startTunnelTransition(targetRegionId, arrivalSpawn) {
    if (tunnelActive) return;
    tunnelActive = true;
    tunnelT = 0;
    tunnelTarget = targetRegionId;
    tunnelReturnSpawn = arrivalSpawn;
    streamer.setTransitioning(true);

    // Hide current world and display twisting psychedelic tunnel
    world.worldGroup.visible = false;
    spiralGroup.visible = false;
    tunnelGroup.visible = true;

    if (audio && audio.playSfx) audio.playSfx('portal', 0.85);
    if (showToast) {
      showToast(targetRegionId === 'spiral_dimension'
        ? '✦ Secret Discovered! Entering the Spiral Dimension…'
        : '✦ Returning through the Spiral Vortex…', 3800);
    }

    // Stream & build destination region asynchronously while player flies through the tunnel!
    await streamer.ensureBuilt(targetRegionId);
  }

  function update(dt, elapsed, playerPos, playerObj) {
    // Animate GPU shaders every frame
    spiralShaderMat.uniforms.uTime.value = elapsed;
    tunnelShaderMat.uniforms.uTime.value = elapsed;
    tapestryMat.uniforms.uTime.value = elapsed;
    waterfallMat.uniforms.uTime.value = elapsed;

    if (portalCooldown > 0) portalCooldown -= dt;

    // Active Psychedelic Transition Tunnel flight (4.0 seconds)
    if (tunnelActive) {
      tunnelT += dt / 4.0;
      const u = Math.min(0.96, tunnelT);
      const pt = tunnelCurve.getPoint(u);
      const lookPt = tunnelCurve.getPoint(Math.min(0.99, u + 0.05));
      camera.position.copy(pt);
      camera.lookAt(lookPt);
      camera.rotation.z += Math.sin(elapsed * 3.5) * 0.35;
      tunnelLight.position.copy(pt);
      for (const r of tunnelRings) r.rotation.z += dt * 2.4;

      if (tunnelT >= 1.0) {
        tunnelActive = false;
        tunnelGroup.visible = false;
        portalCooldown = 3.0;
        streamer.swapToRegion(tunnelTarget, tunnelReturnSpawn).then(() => {
          streamer.setTransitioning(false);
          if (audio && audio.playSfx) audio.playSfx('shard', 0.7);
        });
      }
      return true; // Owns camera during tunnel flight
    }

    // Check fall recovery safely
    if (streamer.checkFallRecovery() && showToast) {
      showToast('✦ Gravity caught you safely!', 2000);
    }

    const active = streamer.getActiveRegion();

    // Walking straight into the Secret Tie-Dye Spiral Wall in Grand Atrium
    if (active === 'atrium' && portalCooldown <= 0) {
      const dx = playerPos.x - SECRET_WALL_POS.x;
      const dz = playerPos.z - SECRET_WALL_POS.z;
      if (Math.hypot(dx, dz) < 2.4 && Math.abs(playerPos.y - 1.5) < 3.0) {
        startTunnelTransition('spiral_dimension', [0, 1.4, 8]);
        return true;
      }
    }

    // Inside Spiral Dimension: Return Portal, Super-Jump Pad, & Collectible Spiral Crystals
    if (active === 'spiral_dimension') {
      if (portalCooldown <= 0) {
        const dx = playerPos.x - RETURN_PORTAL_POS.x;
        const dz = playerPos.z - RETURN_PORTAL_POS.z;
        if (Math.hypot(dx, dz) < 2.4) {
          startTunnelTransition('atrium', [0, 1.0, 10.5]);
          return true;
        }
      }

      // Super-Jump Launch Pads
      for (const lp of spiralLaunchPads) {
        if (playerPos.distanceTo(lp) < 1.9 && playerObj && playerObj.powers) {
          playerObj.powers.activate('superJump');
          if (audio && audio.playSfx) audio.playSfx('jump', 0.65);
        }
      }

      // Spiral Crystals
      for (const c of spiralCrystals) {
        if (c.collected) continue;
        c.mesh.rotation.y += dt * 2.0;
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.8 + c.baseY) * 0.22;
        if (playerPos.distanceTo(c.mesh.position) < 2.2) {
          c.collected = true;
          c.mesh.visible = false;
          spiralCollectedCount++;
          if (vfx && vfx.emitBurst) vfx.emitBurst(c.mesh.position, { color: 0xff70f0, count: 28, speed: 5.0 });
          if (audio && audio.playSfx) audio.playSfx('shard', 0.72);
          if (showToast) showToast(`✦ Spiral Crystal Found! (${spiralCollectedCount}/${spiralCrystals.length})`, 2600);
        }
      }
    }

    return false;
  }

  return {
    update,
    isInTunnel: () => tunnelActive,
    getActiveRegion: () => streamer.getActiveRegion(),
    enterSpiralDimension: () => startTunnelTransition('spiral_dimension', [0, 1.4, 8]),
  };
}
