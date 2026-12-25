/**
 * GL-D10 Release Polish (Evergreen Public Build)
 * - 3rd-person camera framing & smooth zoom calibration
 * - Dedicated mobile Gravity-Flip touch button + quick Fullscreen toggle
 * - Mobile high-DPI pixel-ratio cap for silky 60 FPS on phones/tablets
 * - Subtle floating prismatic stardust motes around the player
 * - Adds Spiral Alcove & Inverted Kingdom cards into the Wing Fast-Travel Modal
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
  // 1. Mobile / High-DPI Performance Guard (cap pixelRatio so phones stay 60fps)
  if (renderer && typeof renderer.setPixelRatio === 'function') {
    const isTouch = window.matchMedia?.('(pointer: coarse)')?.matches;
    const maxDpr = isTouch ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  }

  // 2. Improved 3rd-Person Camera Framing (heroic distance + smooth wheel zoom)
  if (player) {
    if (typeof player.camDist === 'number') {
      player.camDist = Math.max(player.camDist, 5.4);
    } else {
      player.camDist = 5.4;
    }
    if (typeof player.camPitch === 'number' && Math.abs(player.camPitch) < 0.05) {
      player.camPitch = -0.22;
    }

    window.addEventListener(
      'wheel',
      (e) => {
        if (player.blocked || player.firstPerson) return;
        player.camDist = Math.min(8.2, Math.max(3.6, player.camDist + e.deltaY * 0.0028));
      },
      { passive: true }
    );
  }

  // 3. Dedicated Mobile "Flip" Touch Button inside #touch-controls .touch-btns
  const touchBtns = document.querySelector('#touch-controls .touch-btns');
  if (touchBtns && !document.getElementById('touch-flip')) {
    const flipTouch = document.createElement('button');
    flipTouch.id = 'touch-flip';
    flipTouch.textContent = 'Flip';
    flipTouch.setAttribute('aria-label', 'Gravity Flip Jump');
    flipTouch.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      invertedKingdom?.triggerGravityFlipJump?.();
    });
    touchBtns.appendChild(flipTouch);
  }

  // 4. Quick Fullscreen Button in Top-Right HUD (next to Menu)
  const menuEl = document.getElementById('rose-menu');
  if (menuEl && menuEl.parentElement && document.fullscreenEnabled && !document.getElementById('btn-full-quick')) {
    const fsBtn = document.createElement('button');
    fsBtn.id = 'btn-full-quick';
    fsBtn.className = 'icon-btn';
    fsBtn.title = 'Toggle Fullscreen';
    fsBtn.textContent = '⛶';
    fsBtn.onclick = async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Ignore user-gesture blocks cleanly
      }
    };
    document.addEventListener('fullscreenchange', () => {
      fsBtn.textContent = document.fullscreenElement ? '✕⛶' : '⛶';
    });
    menuEl.parentElement.insertBefore(fsBtn, menuEl);
  }

  // 5. Add Inverted Kingdom & Secret Tie-Dye Spiral Alcove cards to #wing-modal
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

    const spiralCard = document.createElement('button');
    spiralCard.id = 'wing-card-spiral';
    spiralCard.className = 'wing-btn';
    spiralCard.innerHTML =
      '<strong>Tie-Dye Spiral Alcove</strong><span>Atrium Mystery Wall • Step Inside to Explore</span>';
    spiralCard.onclick = () => {
      toggleWingModal?.(false);
      closeDialogue?.();
      audio?.unlock?.();
      if (invertedKingdom?.isActive?.()) {
        invertedKingdom.returnToLabyrinth().then(() => {
          player.teleport(new THREE.Vector3(0, 1.0, 11.2), 0);
        });
      } else {
        player.teleport(new THREE.Vector3(0, 1.0, 11.2), 0);
      }
    };
    wingGrid.appendChild(spiralCard);
  }

  // 6. Lightweight Floating Prismatic Stardust Motes (160 GPU Points — <0.1ms/frame)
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
    opacity: 0.65,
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
