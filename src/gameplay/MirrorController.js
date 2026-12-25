/**
 * GL-D09 Continuous Joystick-Style Mirror Manipulation Controller
 * Replaces stiff 15-degree stepped clicks with smooth continuous drag/joystick & A/D aiming
 * while preserving 100% compatibility with Moonskai optical reflector physics and prebuild tests.
 */

export function createMirrorController({
  THREE,
  world,
  audio,
  vfx,
  quests,
  director,
  showToast,
  unlockPrismKey,
}) {
  let activeMirror = null;
  let dragging = false;
  let dragStartX = 0;
  let continuousAngle = 0;
  let stepAccumulator = 0;
  let keyDir = 0;
  let keyFine = false;

  // Build sleek non-blocking floating Optical Aim Dial HUD
  const ui = document.createElement('div');
  ui.id = 'gl-d09-mirror-dial';
  ui.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:96px',
    'transform:translateX(-50%)',
    'z-index:45',
    'display:none',
    'flex-direction:column',
    'align-items:center',
    'gap:8px',
    'padding:12px 18px',
    'border-radius:18px',
    'background:rgba(12,18,36,0.86)',
    'border:1px solid rgba(255,228,138,0.55)',
    'box-shadow:0 10px 32px rgba(0,0,0,0.45)',
    'backdrop-filter:blur(10px)',
    'color:#fff',
    'font-family:system-ui,sans-serif',
    'user-select:none',
    'touch-action:none',
    'min-width:270px',
  ].join(';');

  ui.innerHTML = `
    <div style="display:flex;width:100%;justify-content:space-between;align-items:center;gap:12px;">
      <span style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#ffe48a;font-weight:700;">Prism Mirror Aim</span>
      <span id="gl-d09-mirror-status" style="font-size:12px;color:#ff8ea8;font-weight:600;">Drag or A/D to Align</span>
    </div>
    <div id="gl-d09-mirror-track" style="position:relative;width:236px;height:42px;border-radius:21px;background:rgba(255,255,255,0.08);border:1px solid rgba(142,247,255,0.35);cursor:ew-resize;display:flex;align-items:center;justify-content:center;">
      <div style="font-size:11px;opacity:0.65;pointer-events:none;">◀ DRAG SMOOTHLY ▶</div>
      <div id="gl-d09-mirror-knob" style="position:absolute;left:50%;top:50%;width:34px;height:34px;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 35%, #fff8d6, #ffcf57 55%, #c47cff);box-shadow:0 0 14px rgba(255,228,138,0.85);pointer-events:none;"></div>
    </div>
    <div style="display:flex;gap:8px;width:100%;justify-content:center;">
      <button id="gl-d09-mirror-left" class="icon-btn" style="padding:6px 14px;font-size:13px;">⟲ Left</button>
      <button id="gl-d09-mirror-done" class="icon-btn" style="padding:6px 16px;font-size:13px;border-color:#45f5ff;">Done (E)</button>
      <button id="gl-d09-mirror-right" class="icon-btn" style="padding:6px 14px;font-size:13px;">Right ⟳</button>
    </div>
  `;
  document.body.appendChild(ui);

  const track = ui.querySelector('#gl-d09-mirror-track');
  const knob = ui.querySelector('#gl-d09-mirror-knob');
  const statusEl = ui.querySelector('#gl-d09-mirror-status');
  const btnLeft = ui.querySelector('#gl-d09-mirror-left');
  const btnRight = ui.querySelector('#gl-d09-mirror-right');
  const btnDone = ui.querySelector('#gl-d09-mirror-done');

  function applyMirrorDelta(deltaRadians) {
    if (!activeMirror) return;
    const it = activeMirror;
    const puz = world.puzzles?.prismPuzzle;
    if (!puz || puz.solved) {
      disengage();
      return;
    }

    continuousAngle += deltaRadians;

    // Visual knob feedback (-92px..+92px wrapped smoothly)
    const knobOffset = Math.sin(continuousAngle * 2.2) * 84;
    knob.style.left = `calc(50% + ${knobOffset.toFixed(1)}px)`;

    let aligned = false;
    const opt = it.optical;

    if (opt && typeof opt.setAngle === 'function') {
      aligned = Boolean(opt.setAngle(continuousAngle));
    } else if (opt && typeof opt.rotate === 'function') {
      // Smooth visual rotation between discrete optical solver ticks (15 deg = PI/12)
      if (it.mesh && it.mesh.rotation) {
        it.mesh.rotation.y += deltaRadians;
      } else if (opt.mesh && opt.mesh.rotation) {
        opt.mesh.rotation.y += deltaRadians;
      }

      const STEP = Math.PI / 12;
      stepAccumulator += deltaRadians;
      let stepped = false;
      while (Math.abs(stepAccumulator) >= STEP) {
        const dir = Math.sign(stepAccumulator);
        stepAccumulator -= dir * STEP;
        // Call optical.rotate() (supports directional or positive step)
        aligned = Boolean(opt.rotate(dir));
        stepped = true;
      }
      if (!stepped) {
        aligned = Boolean(puz.aligned[it.index]);
      }
    }

    puz.aligned[it.index] = aligned;
    const color = aligned ? 0x45f5ff : 0xff6b8b;
    if (it.statusRing?.material) {
      it.statusRing.material.color.setHex(color);
      it.statusRing.material.emissive.setHex(color);
    }

    const count = puz.aligned.filter(Boolean).length;
    if (aligned) {
      statusEl.textContent = `LOCKED! (${count}/3)`;
      statusEl.style.color = '#45f5ff';
      audio.playSfx('beam', 0.55);
      vfx.emitBurst(it.position, { color: 0x45f5ff, count: 28 });

      if (count === 3 && !puz.solved) {
        puz.solved = true;
        quests.complete('q_prism');
        unlockPrismKey('key_prism', 'Prism Light-Beam Gallery', puz.keyMesh);
        vfx.emitShockwave(puz.keyMesh.position, { color: 0xffe48a, maxScale: 9 });
        director.playShot({
          toPos: new THREE.Vector3(6, 5.2, -39),
          lookAt: puz.keyMesh.position,
          duration: 2.8,
        });
        disengage();
      } else {
        showToast(`Reflector aligned! (${count}/3) — press Done or E`);
      }
    } else {
      statusEl.textContent = `Aiming (${count}/3 aligned)`;
      statusEl.style.color = '#ffe48a';
    }
  }

  // Pointer drag on optical track
  track.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragStartX = e.clientX;
    track.setPointerCapture?.(e.pointerId);
  });
  track.addEventListener('pointermove', (e) => {
    if (!dragging || !activeMirror) return;
    const dx = e.clientX - dragStartX;
    dragStartX = e.clientX;
    applyMirrorDelta(dx * 0.014);
  });
  const endDrag = () => { dragging = false; };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // Holdable left/right buttons for mobile convenience
  let holdDir = 0;
  const bindHold = (el, dir) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); holdDir = dir; });
    el.addEventListener('pointerup', () => { holdDir = 0; });
    el.addEventListener('pointerleave', () => { holdDir = 0; });
    el.addEventListener('pointercancel', () => { holdDir = 0; });
  };
  bindHold(btnLeft, -1);
  bindHold(btnRight, 1);
  btnDone.addEventListener('click', () => disengage());

  // Keyboard smooth aiming while engaged
  window.addEventListener('keydown', (e) => {
    if (!activeMirror) return;
    if (e.code === 'Escape') {
      disengage();
      return;
    }
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keyDir = -1;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keyDir = 1;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keyFine = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'KeyD' || e.code === 'ArrowRight') {
      keyDir = 0;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keyFine = false;
  });

  function engage(it) {
    const puz = world.puzzles?.prismPuzzle;
    if (puz?.solved) {
      showToast('The Prism Gallery is already complete!');
      return false;
    }
    if (activeMirror === it) {
      disengage();
      return true;
    }
    activeMirror = it;
    stepAccumulator = 0;
    continuousAngle = it.optical?.angle ?? it.mesh?.rotation?.y ?? 0;
    ui.style.display = 'flex';
    const count = puz ? puz.aligned.filter(Boolean).length : 0;
    statusEl.textContent = puz?.aligned[it.index]
      ? `LOCKED! (${count}/3)`
      : `Drag or A/D to Align (${count}/3)`;
    statusEl.style.color = puz?.aligned[it.index] ? '#45f5ff' : '#ffe48a';
    audio.playSfx('beam', 0.35);
    return true;
  }

  function disengage() {
    activeMirror = null;
    dragging = false;
    holdDir = 0;
    keyDir = 0;
    ui.style.display = 'none';
  }

  function update(dt, playerPos) {
    if (!activeMirror) return;
    // Auto-close if player walks far away
    if (playerPos && activeMirror.position && playerPos.distanceTo(activeMirror.position) > 6.5) {
      disengage();
      return;
    }
    const dir = holdDir || keyDir;
    if (dir !== 0) {
      const speed = keyFine ? 0.55 : 1.45;
      applyMirrorDelta(dir * speed * dt);
    }
  }

  return {
    engage,
    disengage,
    update,
    isActive: () => Boolean(activeMirror),
  };
}
