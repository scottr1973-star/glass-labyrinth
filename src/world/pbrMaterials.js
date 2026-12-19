/**
 * Glass Labyrinth PBR Material Library
 * Loads all 8 real 1024x1024 seamless PBR texture sets (Albedo + Sobel Normal + ORM)
 * and builds studio-grade MeshPhysicalMaterial & MeshStandardMaterial architectural shaders.
 */
import * as THREE from 'three';

export function createPbrMaterialLibrary(renderer) {
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);

  function loadTex(path, isColor = false, repeatX = 1, repeatY = 1) {
    const tex = loader.load(path);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  }

  function makeSet(baseName, {
    repeatX = 1,
    repeatY = 1,
    roughness = 0.85,
    metalness = 0.25,
    normalScale = 0.9,
    clearcoat = 0.0,
    clearcoatRoughness = 0.12,
    emissive = 0x000000,
    emissiveIntensity = 0.0,
    envMapIntensity = 1.15
  } = {}) {
    const map = loadTex(`${import.meta.env.BASE_URL}assets/textures/${baseName}_albedo.jpg`, true, repeatX, repeatY);
    const normalMap = loadTex(`${import.meta.env.BASE_URL}assets/textures/${baseName}_normal.jpg`, false, repeatX, repeatY);
    const ormMap = loadTex(`${import.meta.env.BASE_URL}assets/textures/${baseName}_orm.jpg`, false, repeatX, repeatY);

    const cfg = {
      map,
      normalMap,
      normalScale: new THREE.Vector2(normalScale, normalScale),
      roughnessMap: ormMap,
      metalnessMap: ormMap,
      aoMap: ormMap,
      aoMapIntensity: 0.65,
      roughness,
      metalness,
      envMapIntensity
    };
    if (emissive !== 0x000000) {
      cfg.emissive = new THREE.Color(emissive);
      cfg.emissiveMap = map;
      cfg.emissiveIntensity = emissiveIntensity;
    }
    if (clearcoat > 0) {
      return new THREE.MeshPhysicalMaterial({
        ...cfg,
        clearcoat,
        clearcoatRoughness,
        reflectivity: 0.95
      });
    }
    return new THREE.MeshStandardMaterial(cfg);
  }

  return {
    atriumMarble: makeSet('tex_cathedral_marble_compass', {
      repeatX: 4, repeatY: 4, roughness: 0.42, metalness: 0.35, clearcoat: 0.72, clearcoatRoughness: 0.14, normalScale: 0.75
    }),
    escherGlassFloor: makeSet('tex_escher_glass_floor', {
      repeatX: 4, repeatY: 6, roughness: 0.28, metalness: 0.32, clearcoat: 0.92, clearcoatRoughness: 0.08, normalScale: 0.85, envMapIntensity: 1.4
    }),
    escherWalkway: makeSet('tex_escher_glass_floor', {
      repeatX: 2, repeatY: 5, roughness: 0.26, metalness: 0.30, clearcoat: 0.9, clearcoatRoughness: 0.09
    }),
    stainedGlassRose: makeSet('tex_stained_glass_rose', {
      repeatX: 1, repeatY: 1, roughness: 0.22, metalness: 0.2, clearcoat: 0.9,
      emissive: 0xffffff, emissiveIntensity: 0.75, normalScale: 1.0
    }),
    antiqueBrass: makeSet('tex_antique_brass_filigree', {
      repeatX: 2, repeatY: 2, roughness: 0.38, metalness: 0.92, clearcoat: 0.25, normalScale: 1.05, envMapIntensity: 1.35
    }),
    brassTrim: makeSet('tex_antique_brass_filigree', {
      repeatX: 4, repeatY: 1, roughness: 0.34, metalness: 0.95, normalScale: 0.9
    }),
    botanicalFloor: makeSet('tex_botanical_glasshouse_floor', {
      repeatX: 5, repeatY: 5, roughness: 0.78, metalness: 0.08, clearcoat: 0.2, normalScale: 1.1
    }),
    geodeWall: makeSet('tex_geode_amethyst_wall', {
      repeatX: 3, repeatY: 2, roughness: 0.35, metalness: 0.28, clearcoat: 0.65,
      emissive: 0x6b28b8, emissiveIntensity: 0.32, normalScale: 1.25
    }),
    teahouseShoji: makeSet('tex_teahouse_cedar_shoji', {
      repeatX: 2, repeatY: 1, roughness: 0.62, metalness: 0.1,
      emissive: 0xffa838, emissiveIntensity: 0.55, normalScale: 0.9
    }),
    observatoryDome: makeSet('tex_observatory_starlit_dome', {
      repeatX: 3, repeatY: 2, roughness: 0.25, metalness: 0.45, clearcoat: 0.85,
      emissive: 0x3b6eff, emissiveIntensity: 0.52, normalScale: 0.7
    }),
    clearCrystalGlass: new THREE.MeshPhysicalMaterial({
      color: 0xbef4ff,
      roughness: 0.06,
      metalness: 0.05,
      transmission: 0.72,
      thickness: 0.8,
      ior: 1.48,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.78,
      envMapIntensity: 1.6
    }),
    mirrorWater: new THREE.MeshPhysicalMaterial({
      color: 0x3ad6e8,
      roughness: 0.05,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
      envMapIntensity: 1.8
    }),
    amethystCrystal: new THREE.MeshPhysicalMaterial({
      color: 0xb76eff,
      emissive: 0x5c1ea8,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    }),
    aquaCrystal: new THREE.MeshPhysicalMaterial({
      color: 0x6ef4ff,
      emissive: 0x1ca8c8,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.12,
      clearcoat: 1.0
    }),
    goldGlow: new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffb830,
      emissiveIntensity: 1.25,
      roughness: 0.22,
      metalness: 0.85
    }),
    botanicalLeaf: new THREE.MeshStandardMaterial({
      color: 0x26b878,
      emissive: 0x0a4d34,
      emissiveIntensity: 0.35,
      roughness: 0.48,
      metalness: 0.05,
      side: THREE.DoubleSide
    }),
    darkCedar: new THREE.MeshStandardMaterial({
      color: 0x5c361e,
      roughness: 0.68,
      metalness: 0.05
    })
  };
}
