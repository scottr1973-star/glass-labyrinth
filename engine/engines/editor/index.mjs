/**
 * Moonskai Visual Level Editor (v0.4 — inspired by PlayCanvas & Unity Scene View)
 * Press F3 to toggle live 3D scene editing: click any tagged object in the viewport,
 * manipulate it with TransformControls (G=Move, R=Rotate, S=Scale), and export
 * clean JSON placement overrides straight back to your repo.
 */
export function createLevelEditor(THREE, TransformControlsClass, {
  camera,
  renderer,
  scene,
  editableRoots = [],
  onToggle = () => {}
} = {}) {
  const controls = new TransformControlsClass(camera, renderer.domElement);
  controls.visible = false;
  controls.enabled = false;
  const helper = controls.getHelper ? controls.getHelper() : controls;
  scene.add(helper);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let active = false;
  let selected = null;
  const edits = new Map();

  // Compact Editor Toolbar
  const bar = document.createElement('div');
  bar.id = 'moonskai-editor-bar';
  bar.style.cssText = `
    position: fixed; bottom: 52px; left: 50%; transform: translateX(-50%); z-index: 36;
    display: none; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px;
    background: rgba(12, 22, 42, 0.9); border: 1px solid rgba(255, 214, 110, 0.55);
    backdrop-filter: blur(14px); color: #fff5d6; font: 600 12px ui-monospace, monospace;
    box-shadow: 0 12px 35px rgba(0, 0, 0, 0.5);
  `;
  bar.innerHTML = `
    <span style="color:#ffd875;">✎ EDITOR MODE</span>
    <span id="mk-ed-sel" style="color:#8ef5ff;">Click any object</span>
    <button data-mode="translate" style="padding:4px 9px;border-radius:7px;border:1px solid #8ef5ff55;background:#ffffff14;color:#fff;cursor:pointer;">Move (G)</button>
    <button data-mode="rotate" style="padding:4px 9px;border-radius:7px;border:1px solid #8ef5ff55;background:#ffffff14;color:#fff;cursor:pointer;">Rotate (R)</button>
    <button data-mode="scale" style="padding:4px 9px;border-radius:7px;border:1px solid #8ef5ff55;background:#ffffff14;color:#fff;cursor:pointer;">Scale (S)</button>
    <button id="mk-ed-export" style="padding:4px 10px;border-radius:7px;border:none;background:#ffd875;color:#111;font-weight:700;cursor:pointer;">Export Layout</button>
    <button id="mk-ed-exit" style="padding:4px 9px;border-radius:7px;border:1px solid #ff888866;background:#ff444422;color:#ffb4b4;cursor:pointer;">Exit (F3)</button>
  `;
  document.body.appendChild(bar);

  const selLabel = bar.querySelector('#mk-ed-sel');

  controls.addEventListener('objectChange', () => {
    if (!selected) return;
    edits.set(selected.uuid, {
      name: selected.name || selected.uuid.slice(0, 8),
      position: selected.position.toArray().map((n) => Number(n.toFixed(3))),
      rotation: [selected.rotation.x, selected.rotation.y, selected.rotation.z].map((n) => Number(n.toFixed(3))),
      scale: selected.scale.toArray().map((n) => Number(n.toFixed(3)))
    });
  });

  function setMode(mode) {
    controls.setMode(mode);
  }

  function toggle(force) {
    active = typeof force === 'boolean' ? force : !active;
    controls.visible = active && Boolean(selected);
    controls.enabled = active;
    if (!active) controls.detach();
    bar.style.display = active ? 'flex' : 'none';
    onToggle(active);
    return active;
  }

  function onPointerDown(e) {
    if (!active || controls.dragging) return;
    if (e.target !== renderer.domElement) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(editableRoots, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj.parent && !editableRoots.includes(obj.parent) && obj.parent !== scene) {
        obj = obj.parent;
      }
      selected = obj;
      controls.attach(selected);
      controls.visible = true;
      selLabel.textContent = selected.name || `Mesh_${selected.uuid.slice(0, 5)}`;
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  bar.querySelectorAll('[data-mode]').forEach((b) => {
    b.onclick = () => setMode(b.dataset.mode);
  });
  bar.querySelector('#mk-ed-exit').onclick = () => toggle(false);
  bar.querySelector('#mk-ed-export').onclick = () => {
    const out = { engine: 'Moonskai Visual Level Editor v0.4', edits: [...edits.values()] };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'moonskai_level_edits.json';
    a.click();
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') { e.preventDefault(); toggle(); }
    if (!active) return;
    if (e.code === 'KeyG') setMode('translate');
    if (e.code === 'KeyR') setMode('rotate');
    if (e.code === 'KeyS') setMode('scale');
  });

  return {
    toggle,
    setMode,
    get isActive() { return active; },
    get isDragging() { return controls.dragging; },
    get edits() { return edits; }
  };
}
