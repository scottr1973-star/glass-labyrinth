/**
 * Moonskai Studio v1.0 — Proprietary Browser-Native 3D Game Builder
 * Press F3 (or click ✎ Studio) to open the full Moonskai Studio workspace:
 *  - Left Dock: Live Scene Hierarchy Tree (select, hide, duplicate, delete) + 1-Click Prefab Spawner
 *  - Right Dock: Moonskai Surface Lab (live Principled PBR material editor) + Transform Controls (G/R/S)
 *  - Top Dock: Play / Edit Toggle, Drag-and-Drop .GLB Import, .MSKSCENE Save, & 1-Click .GLB Export
 */
export function createMoonskaiStudio(THREE, TransformControlsClass, GLTFExporterClass, GLTFLoaderClass, {
  camera,
  renderer,
  scene,
  worldRoot,
  editableRoots = [],
  prefabLibrary = {},
  onToggle = () => {},
  onToast = () => {}
} = {}) {
  const controls = new TransformControlsClass(camera, renderer.domElement);
  controls.visible = false;
  controls.enabled = false;
  const gizmoHelper = controls.getHelper ? controls.getHelper() : controls;
  scene.add(gizmoHelper);

  const gltfExporter = new GLTFExporterClass();
  const gltfLoader = new GLTFLoaderClass();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  let active = false;
  let selected = null;
  let spawnCounter = 1;
  const spawnedObjects = [];

  // Root Studio Overlay Container
  const ui = document.createElement('div');
  ui.id = 'moonskai-studio-v1';
  ui.style.cssText = 'position:fixed;inset:0;z-index:38;pointer-events:none;display:none;font-family:ui-sans-serif,system-ui,sans-serif;color:#eef7ff;';

  ui.innerHTML = `
    <!-- Top Studio Bar -->
    <div style="pointer-events:auto;position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;background:rgba(7,14,28,0.92);border:1px solid rgba(142,245,255,0.45);backdrop-filter:blur(16px);box-shadow:0 12px 36px rgba(0,0,0,0.55);font-size:12px;">
      <strong style="color:#ffd875;letter-spacing:0.08em;">✦ MOONSKAI STUDIO v1.0</strong>
      <button id="mks-mode-move" class="mks-btn">Move (G)</button>
      <button id="mks-mode-rot" class="mks-btn">Rotate (R)</button>
      <button id="mks-mode-scale" class="mks-btn">Scale (S)</button>
      <button id="mks-import-glb" class="mks-btn">📂 Import GLB</button>
      <button id="mks-export-glb" class="mks-btn">📦 Export GLB</button>
      <button id="mks-save-msk" class="mks-btn gold">💾 Save .mskscene</button>
      <button id="mks-play-exit" class="mks-btn green">▶ Play (F3)</button>
      <input id="mks-file-input" type="file" accept=".glb,.gltf" style="display:none;" />
    </div>

    <!-- Left Dock: Scene Hierarchy & Prefab Spawner -->
    <aside style="pointer-events:auto;position:fixed;top:68px;left:14px;bottom:56px;width:250px;display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:16px;background:rgba(7,14,28,0.88);border:1px solid rgba(142,245,255,0.3);backdrop-filter:blur(16px);overflow:hidden;">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;color:#8ef5ff;">PREFAB SPAWNER</div>
      <div id="mks-prefabs" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button data-spawn="crystal" class="mks-chip">💎 Crystal</button>
        <button data-spawn="column" class="mks-chip">🏛 Column</button>
        <button data-spawn="arch" class="mks-chip">🌈 Rose Arch</button>
        <button data-spawn="stairs" class="mks-chip">🪜 Escher Stairs</button>
        <button data-spawn="astrolabe" class="mks-chip">⚙ Astrolabe</button>
        <button data-spawn="light" class="mks-chip">💡 Glow Light</button>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
        <span style="font-size:11px;font-weight:800;letter-spacing:0.1em;color:#8ef5ff;">SCENE TREE</span>
        <button id="mks-refresh-tree" class="mks-mini">↻</button>
      </div>
      <div id="mks-tree" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:4px;font-size:11.5px;"></div>
    </aside>

    <!-- Right Dock: Moonskai Surface Lab (PBR Material + Transform) -->
    <aside style="pointer-events:auto;position:fixed;top:68px;right:14px;width:265px;padding:14px;border-radius:16px;background:rgba(7,14,28,0.88);border:1px solid rgba(255,216,117,0.35);backdrop-filter:blur(16px);font-size:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <strong style="color:#ffd875;font-size:11.5px;letter-spacing:0.08em;">MOONSKAI SURFACE LAB</strong>
        <span id="mks-sel-name" style="color:#8ef5ff;font-size:11px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">None</span>
      </div>
      <div id="mks-pos-readout" style="font-family:monospace;font-size:11px;color:#b8d7f5;margin-bottom:10px;">Click any 3D object to edit</div>
      <label class="mks-row">Base Color <input id="mks-mat-color" type="color" value="#6ef4ff" /></label>
      <label class="mks-row">Emissive <input id="mks-mat-emissive" type="color" value="#000000" /></label>
      <label class="mks-col">Roughness <span id="mks-v-rough">0.30</span><input id="mks-mat-rough" type="range" min="0" max="1" step="0.02" value="0.3" /></label>
      <label class="mks-col">Metalness <span id="mks-v-metal">0.20</span><input id="mks-mat-metal" type="range" min="0" max="1" step="0.02" value="0.2" /></label>
      <label class="mks-col">Clearcoat <span id="mks-v-coat">0.50</span><input id="mks-mat-coat" type="range" min="0" max="1" step="0.02" value="0.5" /></label>
      <label class="mks-col">Emissive Glow <span id="mks-v-eglow">0.00</span><input id="mks-mat-eglow" type="range" min="0" max="2.5" step="0.05" value="0" /></label>
      <div style="display:flex;gap:6px;margin-top:10px;">
        <button id="mks-dup" class="mks-btn" style="flex:1;">Duplicate</button>
        <button id="mks-del" class="mks-btn danger" style="flex:1;">Delete</button>
      </div>
    </aside>
  `;

  // Inject compact scoped styles
  const style = document.createElement('style');
  style.textContent = `
    .mks-btn { padding:5px 10px;border-radius:8px;border:1px solid rgba(142,245,255,0.35);background:rgba(255,255,255,0.08);color:#fff;font-size:11.5px;font-weight:600;cursor:pointer; }
    .mks-btn:hover { background:rgba(142,245,255,0.22); }
    .mks-btn.gold { background:linear-gradient(90deg,#ffd875,#ffb648);color:#101824;border:none;font-weight:800; }
    .mks-btn.green { background:linear-gradient(90deg,#52f59f,#2cd4a8);color:#061a14;border:none;font-weight:800; }
    .mks-btn.danger { border-color:rgba(255,110,110,0.45);color:#ffb0b0; }
    .mks-chip { padding:6px 8px;border-radius:8px;border:1px solid rgba(142,245,255,0.25);background:rgba(255,255,255,0.06);color:#e6f6ff;font-size:11px;cursor:pointer;text-align:left; }
    .mks-chip:hover { background:rgba(142,245,255,0.2);border-color:#8ef5ff; }
    .mks-mini { background:none;border:1px solid rgba(255,255,255,0.2);color:#8ef5ff;border-radius:6px;padding:1px 6px;cursor:pointer; }
    .mks-row { display:flex;align-items:center;justify-content:space-between;margin-bottom:7px; }
    .mks-col { display:block;margin-bottom:7px;font-size:11.5px; }
    .mks-col input[type=range] { width:100%;margin-top:2px; }
    .mks-tree-item { display:flex;align-items:center;justify-content:space-between;padding:5px 8px;border-radius:7px;background:rgba(255,255,255,0.05);cursor:pointer; }
    .mks-tree-item:hover, .mks-tree-item.sel { background:rgba(142,245,255,0.22);color:#fff; }
  `;
  document.head.appendChild(style);
  document.body.appendChild(ui);

  const treeEl = ui.querySelector('#mks-tree');
  const selNameEl = ui.querySelector('#mks-sel-name');
  const posReadoutEl = ui.querySelector('#mks-pos-readout');

  function getFirstMaterial(obj) {
    let found = null;
    if (!obj) return null;
    obj.traverse((c) => {
      if (!found && c.isMesh && c.material && !Array.isArray(c.material)) found = c.material;
    });
    return found;
  }

  function syncInspectorFromSelected() {
    if (!selected) {
      selNameEl.textContent = 'None';
      posReadoutEl.textContent = 'Click any 3D object to edit';
      return;
    }
    selNameEl.textContent = selected.name || `Obj_${selected.uuid.slice(0, 5)}`;
    const p = selected.position;
    posReadoutEl.textContent = `XYZ: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
    const mat = getFirstMaterial(selected);
    if (mat) {
      if (mat.color) ui.querySelector('#mks-mat-color').value = '#' + mat.color.getHexString();
      if (mat.emissive) ui.querySelector('#mks-mat-emissive').value = '#' + mat.emissive.getHexString();
      if (typeof mat.roughness === 'number') {
        ui.querySelector('#mks-mat-rough').value = mat.roughness;
        ui.querySelector('#mks-v-rough').textContent = mat.roughness.toFixed(2);
      }
      if (typeof mat.metalness === 'number') {
        ui.querySelector('#mks-mat-metal').value = mat.metalness;
        ui.querySelector('#mks-v-metal').textContent = mat.metalness.toFixed(2);
      }
      if (typeof mat.clearcoat === 'number') {
        ui.querySelector('#mks-mat-coat').value = mat.clearcoat;
        ui.querySelector('#mks-v-coat').textContent = mat.clearcoat.toFixed(2);
      }
      if (typeof mat.emissiveIntensity === 'number') {
        ui.querySelector('#mks-mat-eglow').value = mat.emissiveIntensity;
        ui.querySelector('#mks-v-eglow').textContent = mat.emissiveIntensity.toFixed(2);
      }
    }
  }

  function selectObject(obj) {
    selected = obj;
    if (obj && active) {
      controls.attach(obj);
      controls.visible = true;
    } else {
      controls.detach();
      controls.visible = false;
    }
    syncInspectorFromSelected();
    refreshTree();
  }

  function refreshTree() {
    treeEl.innerHTML = '';
    const items = [];
    editableRoots.forEach((r) => {
      if (!r) return;
      if (r === worldRoot) {
        r.children.slice(-30).forEach((ch) => items.push(ch));
      } else {
        items.push(r);
      }
    });
    spawnedObjects.forEach((s) => { if (!items.includes(s)) items.push(s); });

    items.forEach((obj, idx) => {
      const row = document.createElement('div');
      row.className = 'mks-tree-item' + (obj === selected ? ' sel' : '');
      const label = obj.name || `${obj.type}_${idx + 1}`;
      row.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${label}</span><span style="opacity:0.7;">${obj.visible ? '👁' : '◌'}</span>`;
      row.onclick = () => selectObject(obj);
      treeEl.appendChild(row);
    });
  }

  function spawnPrefab(kind) {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const pos = camera.position.clone().addScaledVector(dir, 7.5);
    pos.y = Math.max(0, pos.y - 1.2);

    let obj = null;
    if (prefabLibrary[kind]) {
      obj = prefabLibrary[kind]();
    } else if (kind === 'light') {
      obj = new THREE.Group();
      const pt = new THREE.PointLight(0x8ef5ff, 6, 18, 1.5);
      const bulb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: 0x8ef5ff })
      );
      obj.add(pt, bulb);
    } else {
      obj = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.9, 0),
        new THREE.MeshPhysicalMaterial({ color: 0x6ef4ff, roughness: 0.15, metalness: 0.15, clearcoat: 1.0 })
      );
    }
    obj.name = `Moonskai_${kind}_${spawnCounter++}`;
    obj.position.copy(pos);
    (worldRoot || scene).add(obj);
    spawnedObjects.push(obj);
    selectObject(obj);
    onToast(`Spawned ${obj.name} in viewport`);
  }

  // Bind Surface Lab Live PBR Sliders
  function applyMat(fn) {
    if (!selected) return;
    selected.traverse((c) => {
      if (c.isMesh && c.material && !Array.isArray(c.material)) {
        // Clone shared material once on edit so we don't accidentally recolor every floor
        if (!c.userData._mksClonedMat) {
          c.material = c.material.clone();
          c.userData._mksClonedMat = true;
        }
        fn(c.material);
        c.material.needsUpdate = true;
      }
    });
  }

  ui.querySelector('#mks-mat-color').oninput = (e) => applyMat((m) => m.color && m.color.set(e.target.value));
  ui.querySelector('#mks-mat-emissive').oninput = (e) => applyMat((m) => m.emissive && m.emissive.set(e.target.value));
  ui.querySelector('#mks-mat-rough').oninput = (e) => {
    const v = parseFloat(e.target.value);
    ui.querySelector('#mks-v-rough').textContent = v.toFixed(2);
    applyMat((m) => { if ('roughness' in m) m.roughness = v; });
  };
  ui.querySelector('#mks-mat-metal').oninput = (e) => {
    const v = parseFloat(e.target.value);
    ui.querySelector('#mks-v-metal').textContent = v.toFixed(2);
    applyMat((m) => { if ('metalness' in m) m.metalness = v; });
  };
  ui.querySelector('#mks-mat-coat').oninput = (e) => {
    const v = parseFloat(e.target.value);
    ui.querySelector('#mks-v-coat').textContent = v.toFixed(2);
    applyMat((m) => { if ('clearcoat' in m) m.clearcoat = v; });
  };
  ui.querySelector('#mks-mat-eglow').oninput = (e) => {
    const v = parseFloat(e.target.value);
    ui.querySelector('#mks-v-eglow').textContent = v.toFixed(2);
    applyMat((m) => { if ('emissiveIntensity' in m) m.emissiveIntensity = v; });
  };

  // Duplicate & Delete
  ui.querySelector('#mks-dup').onclick = () => {
    if (!selected) return;
    const copy = selected.clone(true);
    copy.name = `${selected.name || 'Object'}_Copy_${spawnCounter++}`;
    copy.position.x += 1.6;
    (selected.parent || worldRoot || scene).add(copy);
    spawnedObjects.push(copy);
    selectObject(copy);
  };
  ui.querySelector('#mks-del').onclick = () => {
    if (!selected) return;
    const toRemove = selected;
    selectObject(null);
    if (toRemove.parent) toRemove.parent.remove(toRemove);
    refreshTree();
  };

  // Prefab Buttons
  ui.querySelectorAll('[data-spawn]').forEach((b) => {
    b.onclick = () => spawnPrefab(b.dataset.spawn);
  });
  ui.querySelector('#mks-refresh-tree').onclick = refreshTree;

  // Top Bar Controls
  ui.querySelector('#mks-mode-move').onclick = () => controls.setMode('translate');
  ui.querySelector('#mks-mode-rot').onclick = () => controls.setMode('rotate');
  ui.querySelector('#mks-mode-scale').onclick = () => controls.setMode('scale');
  ui.querySelector('#mks-play-exit').onclick = () => toggle(false);

  // Import GLB (File Picker + Drag-and-Drop onto Canvas)
  const fileInput = ui.querySelector('#mks-file-input');
  ui.querySelector('#mks-import-glb').onclick = () => fileInput.click();
  function importGlbFile(file) {
    const url = URL.createObjectURL(file);
    gltfLoader.load(url, (gltf) => {
      const root = gltf.scene;
      root.name = file.name.replace(/\.(glb|gltf)$/i, '');
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      root.position.copy(camera.position).addScaledVector(dir, 6.5);
      root.position.y = Math.max(0, root.position.y - 1.0);
      (worldRoot || scene).add(root);
      spawnedObjects.push(root);
      selectObject(root);
      URL.revokeObjectURL(url);
      onToast(`Imported ${file.name} into Moonskai Studio!`);
    });
  }
  fileInput.onchange = (e) => { if (e.target.files?.[0]) importGlbFile(e.target.files[0]); };
  renderer.domElement.addEventListener('dragover', (e) => { if (active) e.preventDefault(); });
  renderer.domElement.addEventListener('drop', (e) => {
    if (!active) return;
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && /\.(glb|gltf)$/i.test(file.name)) importGlbFile(file);
  });

  // Export GLB (Selected Object or Entire Spawned Kitbash)
  ui.querySelector('#mks-export-glb').onclick = () => {
    const target = selected || worldRoot || scene;
    gltfExporter.parse(target, (result) => {
      const blob = result instanceof ArrayBuffer
        ? new Blob([result], { type: 'model/gltf-binary' })
        : new Blob([JSON.stringify(result)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(target.name || 'moonskai_export').replace(/\s+/g, '_')}.glb`;
      a.click();
      onToast('Exported .GLB — ready for Blender or any Moonskai game!');
    }, (err) => console.error(err), { binary: true });
  };

  // Save .mskscene Project JSON
  ui.querySelector('#mks-save-msk').onclick = () => {
    const nodes = spawnedObjects.map((o) => ({
      name: o.name,
      position: o.position.toArray().map((n) => Number(n.toFixed(3))),
      rotation: [o.rotation.x, o.rotation.y, o.rotation.z].map((n) => Number(n.toFixed(3))),
      scale: o.scale.toArray().map((n) => Number(n.toFixed(3)))
    }));
    const doc = { format: 'moonskai.scene.v1', engine: 'Moonskai Game Engine v1.0', nodes };
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'glass_labyrinth.mskscene.json';
    a.click();
    onToast('Saved glass_labyrinth.mskscene.json!');
  };

  // Click-to-Select in 3D Viewport
  controls.addEventListener('objectChange', syncInspectorFromSelected);
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!active || controls.dragging || e.target !== renderer.domElement) return;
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
      selectObject(obj);
    }
  });

  function toggle(force) {
    active = typeof force === 'boolean' ? force : !active;
    ui.style.display = active ? 'block' : 'none';
    controls.enabled = active;
    controls.visible = active && Boolean(selected);
    if (!active) controls.detach();
    else refreshTree();
    onToggle(active);
    return active;
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') { e.preventDefault(); toggle(); }
    if (!active) return;
    if (e.code === 'KeyG') controls.setMode('translate');
    if (e.code === 'KeyR') controls.setMode('rotate');
    if (e.code === 'KeyS') controls.setMode('scale');
  });

  return {
    toggle,
    selectObject,
    spawnPrefab,
    get isActive() { return active; },
    get isDragging() { return controls.dragging; }
  };
}
