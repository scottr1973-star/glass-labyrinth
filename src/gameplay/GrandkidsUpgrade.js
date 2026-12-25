/**
 * GL-D09 Grandkids Character Upgrade (Kylie R06+ Standard for All 6 Grandkids)
 * Upgrades Kylie, Jaxsun, Grace Lynn, Hazel, Skyler, and Everly with:
 * - Full gaze attention (rec.attend) + multi-mesh facial/head animation
 * - Lively procedural breathing, talk-bounce synced to real supplied voice MP3s (zero TTS)
 * - Personal starlight aura ring + floating sparkle motes for easy kid discovery
 * - Quick-visit "Meet the Grandkids" buttons in the Rose Menu for all 6 characters
 */

const GRANDKID_COLORS = {
  kylie_kangaroo: 0xff9ad5,
  jaxsun_rabbit: 0x62e6ff,
  grace_lynn_goose: 0xffe48a,
  hazel_hedgehog: 0xb88cff,
  skyler_swan: 0x7effc8,
  everly_emu: 0xffa86b,
};

export function installGrandkidsUpgrade({
  THREE,
  scene,
  friends,
  player,
  audio,
  state,
  openDialogue,
  closeDialogue,
  toggleWingModal,
}) {
  if (!Array.isArray(friends) || friends.length === 0) {
    return { update() {} };
  }

  const enhanced = [];
  const lookVec = new THREE.Vector3();

  for (const npc of friends) {
    const id = npc.spec?.id || '';
    const color = GRANDKID_COLORS[id] || 0x8ef7ff;

    // Personal shimmering starlight aura ring beneath each grandkid
    const auraGroup = new THREE.Group();
    auraGroup.position.copy(npc.basePos);
    auraGroup.position.y += 0.04;

    const ringGeo = new THREE.RingGeometry(0.62, 0.88, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    auraGroup.add(ring);

    // 5 orbiting sparkle motes
    const motes = [];
    const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      auraGroup.add(m);
      motes.push({ mesh: m, phase: (i / 5) * Math.PI * 2 });
    }

    scene.add(auraGroup);

    const baseScaleY = npc.rec?.root?.scale?.y || 1;
    const baseRootY = npc.rec?.root?.position?.y ?? npc.basePos.y;

    enhanced.push({
      npc,
      color,
      auraGroup,
      ring,
      motes,
      baseScaleY,
      baseRootY,
      phase: Math.random() * Math.PI * 2,
      celebrateTimer: 0,
    });
  }

  // Build "Meet the Grandkids" quick-visit buttons inside #rose-menu nav
  const nav = document.querySelector('#rose-menu nav');
  if (nav && !document.getElementById('gl-d09-grandkids-strip')) {
    // Remove legacy single "Meet Kylie" button so we don't duplicate
    for (const btn of Array.from(nav.querySelectorAll('button'))) {
      if (btn.textContent?.trim() === 'Meet Kylie') {
        btn.remove();
      }
    }

    const wrap = document.createElement('div');
    wrap.id = 'gl-d09-grandkids-strip';
    wrap.style.cssText = [
      'display:flex',
      'flex-wrap:wrap',
      'gap:6px',
      'padding:6px 0 8px',
      'margin-bottom:6px',
      'border-bottom:1px solid rgba(255,255,255,0.14)',
      'width:100%',
    ].join(';');

    const title = document.createElement('div');
    title.textContent = 'Meet the Grandkids';
    title.style.cssText =
      'width:100%;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#ffe48a;opacity:0.9;margin-bottom:2px;';
    wrap.appendChild(title);

    for (const entry of enhanced) {
      const { npc } = entry;
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.style.cssText = 'font-size:12px;padding:6px 10px;flex:1 1 auto;';
      btn.textContent = npc.spec?.name || 'Friend';
      btn.onclick = () => {
        if (typeof toggleWingModal === 'function') toggleWingModal(false);
        if (typeof closeDialogue === 'function') closeDialogue();
        audio.unlock();

        // Compute safe spot 2.3m in front of the character's facing direction
        const rotY = npc.spec?.rotationY || 0;
        const offset = new THREE.Vector3(Math.sin(rotY) * 2.3, 0, Math.cos(rotY) * 2.3);
        const dest = npc.basePos.clone().add(offset);
        const faceBack = Math.atan2(npc.basePos.x - dest.x, npc.basePos.z - dest.z);

        player.teleport(dest, faceBack);
        player.camPitch = -0.2;
        entry.celebrateTimer = 1.25;
        openDialogue(npc, 'greeting');
      };
      wrap.appendChild(btn);
    }

    nav.prepend(wrap);
  }

  function update(dt, elapsed, cameraPos, playerPos) {
    for (const entry of enhanced) {
      const { npc, ring, motes, baseScaleY, baseRootY, phase } = entry;
      const rec = npc.rec;
      if (!rec || !rec.root) continue;

      const distSq = cameraPos.distanceToSquared(npc.basePos);
      const near = distSq < 100; // 10m attention radius (upgraded from 8m)

      // 1. Kylie R06+ Gaze & Multi-Mesh Face Attention for ALL 6 grandkids
      if (typeof rec.attend === 'function') {
        if (near) {
          lookVec.copy(cameraPos);
          rec.attend(lookVec, dt);
        } else {
          rec.attend(null, dt);
        }
      }

      // 2. Expressive breathing + voice-synced lively motion (uses real supplied voice audio)
      const isSpeaking =
        state.activeDialogue === npc &&
        audio.activeSpeakerRecord === rec &&
        Boolean(audio.activeVoice);

      const breath = 1 + Math.sin(elapsed * 2.4 + phase) * 0.016;
      const talkPulse = isSpeaking ? Math.abs(Math.sin(elapsed * 11.5 + phase)) * 0.032 : 0;
      rec.root.scale.y = baseScaleY * (breath + talkPulse);

      if (entry.celebrateTimer > 0) {
        entry.celebrateTimer = Math.max(0, entry.celebrateTimer - dt);
        const hop = Math.sin(entry.celebrateTimer * Math.PI * 2.4) * 0.24;
        rec.root.position.y = baseRootY + Math.max(0, hop);
      } else if (isSpeaking) {
        rec.root.position.y = baseRootY + Math.abs(Math.sin(elapsed * 6.5 + phase)) * 0.045;
      } else {
        rec.root.position.y = baseRootY;
      }

      // 3. Shimmering starlight aura ring + orbiting sparkle motes
      const pulse = 0.34 + 0.16 * Math.sin(elapsed * 2.6 + phase) + (isSpeaking ? 0.28 : 0);
      ring.material.opacity = pulse;
      const s = 1 + 0.07 * Math.sin(elapsed * 2.0 + phase);
      ring.scale.set(s, s, 1);

      for (const m of motes) {
        const a = elapsed * 1.15 + m.phase;
        const r = 0.72 + 0.12 * Math.sin(elapsed * 2.2 + m.phase);
        m.mesh.position.set(
          Math.cos(a) * r,
          0.35 + 0.38 * Math.sin(elapsed * 1.8 + m.phase) + (isSpeaking ? 0.2 : 0),
          Math.sin(a) * r
        );
        m.mesh.rotation.y = elapsed * 2.5;
      }
    }
  }

  return { update };
}
