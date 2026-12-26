/**
 * Moonskai Studio Engine (v0.2) — Pre-Blender Procedural PBR, Parametric Geometry & Lighting Presets
 * Gives Moonskai Game Engine Blender-grade shading, procedural glass/marble/stained-glass maps,
 * beveled architectural builders, and instant atmosphere switching directly in Three.js.
 */

export const STUDIO_PRESETS = {
  sunlit: { bg: 0x4fa3e3, fog: 0x7abcf0, fogDensity: 0.0022, hemiSky: 0xdff5ff, hemiGnd: 0x3b4d71, sun: 0xfff5e0, sunInt: 1.25, fill: 0x38bdf8, exposure: 1.02 },
  sunset: { bg: 0xd97b66, fog: 0xd98a72, fogDensity: 0.0048, hemiSky: 0xffd5b8, hemiGnd: 0x3d234a, sun: 0xffb36b, sunInt: 1.32, fill: 0xf472b6, exposure: 1.02 },
  moonlit: { bg: 0x0b1630, fog: 0x102042, fogDensity: 0.0055, hemiSky: 0x7dd3fc, hemiGnd: 0x1e1b4b, sun: 0x93c5fd, sunInt: 0.95, fill: 0x818cf8, exposure: 1.12 },
  industrial: { bg: 0x111827, fog: 0x1f2937, fogDensity: 0.016, hemiSky: 0x94a3b8, hemiGnd: 0x0f172a, sun: 0xfde68a, sunInt: 1.25, fill: 0x22c55e, exposure: 1.08 }
};

export function createStudioEngine(THREE, scene, renderer) {
  const disposables = [];

  function track(res) { disposables.push(res); return res; }

  function createGlassTileTexture(size = 512) {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#dff6ff'); grad.addColorStop(0.5, '#b8e7f8'); grad.addColorStop(1, '#d4e8ff');
    g.fillStyle = grad; g.fillRect(0, 0, size, size);
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = size * 0.025;
    for (let i = -size; i < size * 2; i += size * 0.18) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + size, size); g.stroke();
    }
    g.strokeStyle = '#c8a355'; g.lineWidth = size * 0.02;
    g.strokeRect(4, 4, size - 8, size - 8);
    g.lineWidth = size * 0.008;
    g.beginPath(); g.moveTo(size / 2, 0); g.lineTo(size / 2, size); g.moveTo(0, size / 2); g.lineTo(size, size / 2); g.stroke();
    const tex = track(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createStainedGlassTexture(size = 512) {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const g = c.getContext('2d');
    const colors = ['#22d3ee', '#a855f7', '#fbbf24', '#38bdf8', '#f472b6', '#34d399'];
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, size, size);
    const cx = size / 2, cy = size / 2;
    for (let ring = 4; ring >= 1; ring--) {
      const r = ring * (size * 0.115);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = colors[(i + ring * 2) % colors.length];
        g.beginPath(); g.moveTo(cx, cy);
        g.arc(cx, cy, r, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2);
        g.closePath(); g.fill();
        g.strokeStyle = '#d4af37'; g.lineWidth = 4; g.stroke();
      }
    }
    const tex = track(new THREE.CanvasTexture(c));
    tex.anisotropy = 8;
    return tex;
  }

  function createCathedralArch({ width = 6.4, height = 7.2, brassMat, glowColor = 0x38bdf8 } = {}) {
    const grp = new THREE.Group();
    const half = width / 2;
    const pilGeo = track(new THREE.CylinderGeometry(0.35, 0.42, height, 8));
    const pL = new THREE.Mesh(pilGeo, brassMat); pL.position.set(-half, height / 2, 0); pL.castShadow = true;
    const pR = new THREE.Mesh(pilGeo, brassMat); pR.position.set(half, height / 2, 0); pR.castShadow = true;
    const arch = new THREE.Mesh(track(new THREE.TorusGeometry(half, 0.32, 10, 28, Math.PI)), brassMat);
    arch.position.set(0, height, 0);
    const glow = new THREE.Mesh(
      track(new THREE.TorusGeometry(half - 0.35, 0.1, 8, 28, Math.PI)),
      track(new THREE.MeshBasicMaterial({ color: glowColor }))
    );
    glow.position.set(0, height, 0);
    grp.add(pL, pR, arch, glow);
    return grp;
  }

  const hemi = new THREE.HemisphereLight(0xe0f7ff, 0x3b4d71, 1.05);
  const sun = new THREE.DirectionalLight(0xfff6e5, 1.35);
  sun.position.set(28, 48, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const fill = new THREE.PointLight(0x38bdf8, 1.1, 70);
  fill.position.set(0, 14, 0);
  scene.add(hemi, sun, fill);

  function applyPreset(name = 'sunlit') {
    const p = STUDIO_PRESETS[name] || STUDIO_PRESETS.sunlit;
    scene.background = new THREE.Color(p.bg);
    scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGnd);
    sun.color.setHex(p.sun);
    sun.intensity = p.sunInt;
    fill.color.setHex(p.fill);
    if (renderer) renderer.toneMappingExposure = p.exposure;
    return p;
  }

  function dispose() {
    scene.remove(hemi, sun, fill);
    disposables.forEach((d) => d?.dispose?.());
    disposables.length = 0;
  }

  return { applyPreset, createGlassTileTexture, createStainedGlassTexture, createCathedralArch, lights: { hemi, sun, fill }, dispose };
}
