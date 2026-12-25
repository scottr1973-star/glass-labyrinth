// Moonskai Game Engine — Reusable World Streaming & Region Memory Manager (GL-D08)
// Manages region-owned assets, safe transition swaps, state preservation, and fall recovery.

export function createWorldStreamer(THREE, { scene, surfaceField, getPlayerPos, setPlayerPos, onRegionChanged }) {
  const regions = new Map();
  let activeRegionId = null;
  let transitioning = false;

  function registerRegion(id, { group, spawn, build = null, disposeOnUnload = false, label = id }) {
    regions.set(id, {
      id,
      label,
      group,
      spawn: new THREE.Vector3(...spawn),
      build,
      built: Boolean(group && group.children.length > 0),
      disposeOnUnload,
      colliders: [],
    });
  }

  function _collectRegionSurfaces(region) {
    region.colliders = [];
    if (!region.group) return;
    region.group.traverse((obj) => {
      if (obj.isMesh && obj.userData && obj.userData.mskStreamCollider) {
        region.colliders.push(obj);
      }
    });
  }

  function _setRegionActive(region, active) {
    if (!region || !region.group) return;
    region.group.visible = active;
    if (active) {
      if (!region.group.parent) scene.add(region.group);
      region.group.updateMatrixWorld(true);
      if (surfaceField && typeof surfaceField.add === 'function') {
        for (const m of region.colliders) {
          surfaceField.add(m, { climb: Boolean(m.userData.mskClimb) });
        }
      }
    } else if (region.disposeOnUnload) {
      // Optionally release GPU memory on heavy regions when streaming out
      region.group.traverse((obj) => {
        if (obj.isMesh) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material && obj.material.userData && obj.material.userData.regionOwned) {
            obj.material.dispose();
          }
        }
      });
      if (region.group.parent) scene.remove(region.group);
      region.built = false;
    }
  }

  function setInitialRegion(id) {
    activeRegionId = id;
    const reg = regions.get(id);
    if (reg) {
      _collectRegionSurfaces(reg);
      if (reg.group) reg.group.visible = true;
    }
  }

  async function ensureBuilt(id) {
    const reg = regions.get(id);
    if (!reg) throw new Error(`Unknown region: ${id}`);
    if (!reg.built && typeof reg.build === 'function') {
      await reg.build(reg.group);
      reg.built = true;
      _collectRegionSurfaces(reg);
    }
    return reg;
  }

  async function swapToRegion(targetId, customSpawn = null) {
    const prev = regions.get(activeRegionId);
    const next = await ensureBuilt(targetId);
    if (prev && prev !== next) {
      _setRegionActive(prev, false);
    }
    _setRegionActive(next, true);
    activeRegionId = targetId;

    const dest = customSpawn ? new THREE.Vector3(...customSpawn) : next.spawn.clone();
    setPlayerPos(dest);
    if (typeof onRegionChanged === 'function') {
      onRegionChanged(targetId, next.label);
    }
    return next;
  }

  function checkFallRecovery() {
    if (transitioning) return false;
    const pos = getPlayerPos();
    if (!pos) return false;
    const floorLimit = activeRegionId === 'spiral_dimension' ? -16 : -22;
    if (pos.y < floorLimit) {
      const reg = regions.get(activeRegionId);
      if (reg) {
        setPlayerPos(reg.spawn.clone());
        return true;
      }
    }
    return false;
  }

  return {
    registerRegion,
    setInitialRegion,
    ensureBuilt,
    swapToRegion,
    checkFallRecovery,
    getActiveRegion: () => activeRegionId,
    isTransitioning: () => transitioning,
    setTransitioning: (v) => { transitioning = Boolean(v); },
  };
}
