/**
 * Glass Labyrinth v11.0 — Living Cast & All 6 Grandkids Showcase
 * - Smooth gaze attention + breathing + voice-synced lively motion for ALL 6 Grandkids & core cast
 * - Personal shimmering starlight aura ring + floating sparkle motes for the 6 Grandkids
 * - Crisp proximity floating nameplates that fade in smoothly as Glim approaches
 * - Quick-visit "Meet the Grandkids" warp buttons inside #wing-modal (#grandkids-warp-slot)
 */

const GRANDKID_COLORS = {
  kylie_kangaroo: 0xff9ad5,
  jaxsun_rabbit: 0x62e6ff,
  grace_lynn_goose: 0xffe48a,
  hazel_hedgehog: 0xb88cff,
  skyler_swan: 0x7effc8,
  everly_emu: 0xffa86b,
};

function createNameplateSprite(THREE, name, role, accentHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');

  // Frosted dark glass pill
  g.fillStyle = 'rgba(10, 22, 44, 0.82)';
  g.beginPath();
  g.roundRect(14, 16, 484, 96, 48);
  g.fill();

  const hexStr = '#' + accentHex.toString(16).padStart(6, '0');
  g.strokeStyle = hexStr;
  g.lineWidth = 4;
  g.stroke();

  g.textAlign = 'center';
  g.fillStyle = '#fff8e6';
  g.font = '700 36px "Segoe UI", system-ui, sans-serif';
  g.fillText(name, 256, 62);

  g.fillStyle = hexStr;
  g.font = '600 22px "Segoe UI", system-ui, sans-serif';
  g.fillText(role, 256, 94);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.85, 0.46, 1);
  return sp;
}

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
  const enhanced = [];
  const grandkidEntries = [];
  const registeredIds = new Set();
  const lookVec = new THREE.Vector3();

  function registerNpc(npc) {
    if (!npc || !npc.spec) return;
    const id = npc.spec.id || '';
    if (registeredIds.has(id)) return;
    registeredIds.add(id);
    const isGrandkid = Object.prototype.hasOwnProperty.call(GRANDKID_COLORS, id);
    const color = GRANDKID_COLORS[id] || 0x8ef7ff;

    let ring = null;
    const motes = [];

    if (isGrandkid) {
      const auraGroup = new THREE.Group();
      auraGroup.position.copy(npc.basePos);
      auraGroup.position.y += 0.04;

      const ringGeo = new THREE.RingGeometry(0.68, 0.94, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      auraGroup.add(ring);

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
    }

    // Crisp proximity floating nameplate
    const nameplate = createNameplateSprite(
      THREE,
      npc.spec?.name || 'Friend',
      npc.spec?.role || 'Labyrinth Resident',
      color
    );
    nameplate.position.set(npc.basePos.x, npc.basePos.y + (isGrandkid ? 2.65 : 2.5), npc.basePos.z);
    scene.add(nameplate);

    const baseScaleY = npc.rec?.root?.scale?.y || 1;
    const baseRootY = npc.rec?.root?.position?.y ?? npc.basePos.y;
    const baseYaw = npc.spec?.rotationY || 0;

    const entry = {
      npc,
      isGrandkid,
      color,
      ring,
      motes,
      nameplate,
      baseScaleY,
      baseRootY,
      baseYaw,
      phase: Math.random() * Math.PI * 2,
      celebrateTimer: 0,
    };
    enhanced.push(entry);
    if (isGrandkid) {
      grandkidEntries.push(entry);
      rebuildGrandkidsStrip();
    }
  }

  function rebuildGrandkidsStrip() {
    const slot = document.getElementById('grandkids-warp-slot');
    if (!slot || grandkidEntries.length === 0) return;
    slot.innerHTML = '';
  if (true) {
    const wrap = document.createElement('div');
    wrap.id = 'gl-d09-grandkids-strip';
    wrap.style.cssText = [
      'display:flex',
      'flex-wrap:wrap',
      'gap:7px',
      'padding:0 0 12px',
      'margin-bottom:12px',
      'border-bottom:1px solid rgba(255,255,255,0.14)',
      'width:100%',
    ].join(';');

    const title = document.createElement('div');
    title.textContent = '✦ Meet the 6 Grandkids (Instant Visit)';
    title.style.cssText =
      'width:100%;font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#ffe48a;margin-bottom:2px;';
    wrap.appendChild(title);

    for (const entry of grandkidEntries) {
      const { npc, color } = entry;
      const hexStr = '#' + color.toString(16).padStart(6, '0');
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.style.cssText = `font-size:12px;padding:7px 11px;flex:1 1 auto;border-color:${hexStr}88;`;
      btn.textContent = npc.spec?.name || 'Friend';
      btn.onclick = () => {
        if (typeof toggleWingModal === 'function') toggleWingModal(false);
        if (typeof closeDialogue === 'function') closeDialogue();
        audio.unlock();

        const rotY = npc.spec?.rotationY || 0;
        const offset = new THREE.Vector3(Math.sin(rotY) * 2.6, 0, Math.cos(rotY) * 2.6);
        const dest = npc.basePos.clone().add(offset);
        const faceBack = Math.atan2(npc.basePos.x - dest.x, npc.basePos.z - dest.z);

        player.teleport(dest, faceBack);
        player.camPitch = 0.24;
        entry.celebrateTimer = 1.25;
        openDialogue(npc, 'greeting');
      };
      wrap.appendChild(btn);
    }

    slot.appendChild(wrap);
  }
  }

  if (Array.isArray(friends)) {
    for (const npc of friends) registerNpc(npc);
  }

  function update(dt, elapsed, cameraPos, playerPos) {
    for (const entry of enhanced) {
      const { npc, isGrandkid, ring, motes, nameplate, baseScaleY, baseRootY, baseYaw, phase } = entry;
      const rec = npc.rec;
      if (!rec || !rec.root) continue;

      const distToPlayer = playerPos ? playerPos.distanceTo(npc.basePos) : 99;
      const near = distToPlayer < 11.5;

      // 1. Smooth gaze / body orientation toward Glim when nearby
      if (typeof rec.attend === 'function') {
        if (near) {
          lookVec.copy(cameraPos);
          rec.attend(lookVec, dt);
        } else {
          rec.attend(null, dt);
        }
      }
      if (near && playerPos) {
        const targetYaw = Math.atan2(playerPos.x - npc.basePos.x, playerPos.z - npc.basePos.z);
        let diff = targetYaw - rec.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rec.root.rotation.y += diff * Math.min(1, dt * 3.5);
      } else {
        let diff = baseYaw - rec.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rec.root.rotation.y += diff * Math.min(1, dt * 1.5);
      }

      // 2. Expressive breathing + voice-synced lively motion
      const isSpeaking =
        state.activeDialogue === npc &&
        audio.activeSpeakerRecord === rec &&
        Boolean(audio.activeVoice);

      const breath = 1 + Math.sin(elapsed * 2.4 + phase) * (isGrandkid ? 0.018 : 0.012);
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

      // 3. Proximity floating nameplate fade
      if (nameplate) {
        const targetOpacity = distToPlayer < 7.5 ? THREE.MathUtils.clamp((7.5 - distToPlayer) / 3.0, 0, 0.92) : 0;
        nameplate.material.opacity = THREE.MathUtils.lerp(nameplate.material.opacity, targetOpacity, Math.min(1, dt * 6));
        nameplate.visible = nameplate.material.opacity > 0.02;
        nameplate.position.y = baseRootY + (isGrandkid ? 2.65 : 2.5) + Math.sin(elapsed * 2.0 + phase) * 0.05;
      }

      // 4. Shimmering starlight aura ring + orbiting sparkle motes (Grandkids)
      if (ring) {
        const pulse = 0.36 + 0.16 * Math.sin(elapsed * 2.6 + phase) + (isSpeaking ? 0.28 : 0);
        ring.material.opacity = pulse;
        const s = 1 + 0.07 * Math.sin(elapsed * 2.0 + phase);
        ring.scale.set(s, s, 1);

        for (const m of motes) {
          const a = elapsed * 1.15 + m.phase;
          const r = 0.78 + 0.12 * Math.sin(elapsed * 2.2 + m.phase);
          m.mesh.position.set(
            Math.cos(a) * r,
            0.35 + 0.38 * Math.sin(elapsed * 1.8 + m.phase) + (isSpeaking ? 0.2 : 0),
            Math.sin(a) * r
          );
          m.mesh.rotation.y = elapsed * 2.5;
        }
      }
    }
  }

  return { update, registerNpc };
}
