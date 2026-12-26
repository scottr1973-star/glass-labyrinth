/**
 * Glass Labyrinth v11.0 — Release Polish
 * - Clean 3rd-person camera framing & smooth wheel zoom
 * - Mobile Gravity-Flip touch button + Quick Fullscreen + 1-Tap Photo Mode HUD Toggle (H)
 * - Mobile high-DPI pixel-ratio cap for silky 60 FPS on phones/tablets
 * - Subtle floating prismatic stardust motes around Glim
 * - Adds Inverted Kingdom Sky Isles card into #wing-modal (no headache-inducing Tie-Dye Spiral)
 */

export function installReleasePolish({
  THREE,
  scene,
  renderer,
  player,
  invertedKingdom,
  audio,
  toggleWingModal,
  closeDialogue,
}) {
  // 1. Mobile / High-DPI Performance Guard
  if (renderer && typeof renderer.setPixelRatio === 'function') {
    const isTouch = window.matchMedia?.('(pointer: coarse)')?.matches;
    const maxDpr = isTouch ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  // 2. Heroic 3rd-Person Camera Framing
  if (player) {
    player.camDist = 6.8;
    player.camPitch = 0.28;
  }

  // 3. Dedicated Mobile "Flip" Touch Button inside #touch-controls .touch-btns
  const flipTouch = document.getElementById('touch-flip');
  if (flipTouch) {
    flipTouch.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio?.unlock?.();
      invertedKingdom?.triggerGravityFlipJump?.();
    });
  }

  // 4. Quick Fullscreen Button
  const fsBtn = document.getElementById('btn-full-quick');
  if (fsBtn) {
    if (!document.fullscreenEnabled) {
      fsBtn.style.display = 'none';
    } else {
      fsBtn.onclick = async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
        } catch {}
      };
      document.addEventListener('fullscreenchange', () => {
        fsBtn.textContent = document.fullscreenElement ? '✕⛶' : '⛶';
      });
    }
  }

  // 5. 1-Tap Photo Mode HUD Toggle (Button + H Key)
  let hudHiddenForPhoto = false;
  const hudTop = document.getElementById('hud-top');
  const controlsBar = document.getElementById('controls-bar');
  const btnHudToggle = document.getElementById('btn-hud-toggle');
  const btnHudRestore = document.getElementById('btn-hud-restore');

  function setPhotoMode(hide) {
    hudHiddenForPhoto = hide;
    if (hudTop) hudTop.classList.toggle('hud-hidden', hide);
    if (controlsBar) controlsBar.classList.toggle('hud-hidden', hide);
    if (btnHudRestore) btnHudRestore.classList.toggle('hud-hidden', !hide);
  }

  if (btnHudToggle) btnHudToggle.onclick = () => setPhotoMode(true);
  if (btnHudRestore) btnHudRestore.onclick = () => setPhotoMode(false);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyH') setPhotoMode(!hudHiddenForPhoto);
  });

  // 6. Add Inverted Kingdom Sky Isles card to #wing-modal
  const wingGrid = document.querySelector('#wing-modal .wing-grid');
  if (wingGrid && !document.getElementById('wing-card-inverted')) {
    const invCard = document.createElement('button');
    invCard.id = 'wing-card-inverted';
    invCard.className = 'wing-btn';
    invCard.innerHTML =
      '<strong>Inverted Kingdom · Sky Isles</strong><span>Floating Islands, Upside-Down Citadel &amp; Gravity-Flip Jump</span>';
    invCard.onclick = () => {
      toggleWingModal?.(false);
      closeDialogue?.();
      audio?.unlock?.();
      invertedKingdom?.enterInvertedKingdom?.();
    };
    wingGrid.appendChild(invCard);
  }

  // 7. Lightweight Floating Prismatic Stardust Motes
  const COUNT = 160;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const drifts = new Float32Array(COUNT);
  const palette = [
    new THREE.Color(0xfff5d6),
    new THREE.Color(0x8ef7ff),
    new THREE.Color(0xffb8e6),
    new THREE.Color(0xffe48a),
  ];

  for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    drifts[i] = 0.22 + Math.random() * 0.45;
    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const moteMat = new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  function update(dt, elapsed, playerPos) {
    if (!playerPos) return;
    motePoints.position.set(playerPos.x, 0, playerPos.z);

    const posAttr = moteGeo.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < COUNT; i++) {
      const idx = i * 3;
      arr[idx + 1] += Math.sin(elapsed * 0.9 + i) * drifts[i] * dt;
      arr[idx] += Math.cos(elapsed * 0.65 + i) * 0.16 * dt;
      if (arr[idx + 1] < playerPos.y - 2) {
        arr[idx + 1] = playerPos.y + 11 + Math.random() * 3;
      } else if (arr[idx + 1] > playerPos.y + 15) {
        arr[idx + 1] = playerPos.y + 1 + Math.random() * 2;
      }
    }
    posAttr.needsUpdate = true;
  }

  return { update };
}
