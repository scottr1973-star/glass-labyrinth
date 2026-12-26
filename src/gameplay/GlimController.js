/**
 * Glim Player Controller + Pip Companion + 3D Gravity-Walk + Dual-Joystick Touch Controls
 * Full vertical camera look (look all the way up at domes/sky & down across wings)
 * Uses real rigged R08 GLBs (GL_CREATURE_001_GLIM_R08 + GL_CHAR_003_PIP_R08).
 */
import * as THREE from 'three';
import { PLAYER_SPEC, COMPANION_SPEC } from '../data/castRegistry.js';

export const AURA_COLORS = {
  aqua: 0x56f0ff,
  gold: 0xffd66e,
  amethyst: 0xd085ff,
  emerald: 0x52f59f
};

const MIN_CAM_PITCH = -1.18; // Look all the way up at the cathedral dome & sky!
const MAX_CAM_PITCH = 1.15;  // Look down over the marble floor & wings

export class GlimController {
  constructor(scene, camera, charEngine, audio) {
    this.scene = scene;
    this.camera = camera;
    this.charEngine = charEngine;
    this.audio = audio;

    this.root = new THREE.Group();
    this.root.position.set(0, 0, 7.6);
    scene.add(this.root);

    this.modelPivot = new THREE.Group();
    this.root.add(this.modelPivot);

    // Prism Aura Glow under Glim (customizable at Sora & Oolong's Tea House)
    this.auraLight = new THREE.PointLight(AURA_COLORS.aqua, 2.2, 8.5, 1.8);
    this.auraLight.position.set(0, 1.1, 0);
    this.root.add(this.auraLight);

    this.glimRecord = null;
    this.pipRecord = null;
    this.pipAnchor = new THREE.Group();
    scene.add(this.pipAnchor);

    // Movement & Camera state
    this.velocity = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.22;
    this.camDist = 6.8;
    this.onGround = true;
    this.stepTimer = 0;

    // Gravity-Walk state ('floor' | 'wall' | 'ceiling')
    this.gravityMode = 'floor';
    this.targetQuat = new THREE.Quaternion();
    this.currentQuat = new THREE.Quaternion();

    // Input state (Keyboard + Dual Virtual Joysticks)
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.touchLook = { x: 0, y: 0 };
    this.touchSprint = false;
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };

    this._bindInput();
  }

  async init() {
    const withTimeout = (p, ms = 10000) =>
      Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

    const trySpawn = async (spec, fallbackGlb) => {
      try {
        return await withTimeout(this.charEngine.spawn(spec.id, spec.glb, { position: [0, 0, 0], scale: spec.scale }), 10000);
      } catch (e1) {
        console.warn('Primary character load failed, trying fallback:', spec.glb, e1);
        if (fallbackGlb) {
          try {
            return await withTimeout(this.charEngine.spawn(spec.id, fallbackGlb, { position: [0, 0, 0], scale: spec.scale }), 8000);
          } catch (e2) {
            console.warn('Fallback character load failed:', fallbackGlb, e2);
          }
        }
        // Safe procedural crystal avatar fallback so boot NEVER freezes
        const root = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55 * (spec.scale || 1), 1),
          new THREE.MeshStandardMaterial({ color: 0x6ef4ff, emissive: 0x1ca8c8, emissiveIntensity: 0.7, roughness: 0.2 })
        );
        body.position.y = 0.85 * (spec.scale || 1);
        root.add(body);
        return { id: spec.id, root, actions: {}, play() {}, setTalkJaw() {} };
      }
    };

    const [glimRec, pipRec] = await Promise.all([
      trySpawn(PLAYER_SPEC, './assets/characters/GL_CREATURE_001_GLIM_V5_LOD0.glb'),
      trySpawn(COMPANION_SPEC, './assets/characters/GL_CHAR_003_PIP_V5_LOD0.glb')
    ]);
    this.glimRecord = glimRec;
    this.modelPivot.add(this.glimRecord.root);

    this.pipRecord = pipRec;
    this.pipAnchor.add(this.pipRecord.root);
    this.pipAnchor.position.copy(this.root.position).add(new THREE.Vector3(1.5, 2.2, 0.8));
  }

  _bindVirtualStick(zoneId, knobId, outVec) {
    const zone = document.getElementById(zoneId);
    const knob = document.getElementById(knobId);
    if (!zone || !knob) return;

    let activeId = null;
    let origin = null;

    const reset = () => {
      activeId = null;
      origin = null;
      outVec.x = 0;
      outVec.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };

    const updateFromClient = (cx, cy) => {
      const maxR = Math.max(32, zone.clientWidth * 0.34);
      let dx = (cx - origin.x) / maxR;
      let dy = (cy - origin.y) / maxR;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        dx /= len;
        dy /= len;
      }
      outVec.x = dx;
      outVec.y = dy;
      knob.style.transform = `translate(${(dx * maxR * 0.78).toFixed(1)}px, ${(dy * maxR * 0.78).toFixed(1)}px)`;
    };

    zone.addEventListener('pointerdown', (e) => {
      if (activeId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      activeId = e.pointerId;
      const rect = zone.getBoundingClientRect();
      origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      try { zone.setPointerCapture(e.pointerId); } catch {}
      this.audio.unlock();
      updateFromClient(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeId || !origin) return;
      e.preventDefault();
      updateFromClient(e.clientX, e.clientY);
    });

    zone.addEventListener('pointerup', (e) => {
      if (e.pointerId === activeId) reset();
    });
    zone.addEventListener('pointercancel', (e) => {
      if (e.pointerId === activeId) reset();
    });
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space' && this.onGround) {
        this.velocity.y = 8.4;
        this.onGround = false;
        this.audio.playSfx('jump', 0.48);
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));

    const canvas = document.getElementById('gl-canvas');
    let dragPointerId = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (dragPointerId !== null) return;
      dragPointerId = e.pointerId;
      this.isDragging = true;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
      this.audio.unlock();
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || e.pointerId !== dragPointerId) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
      this.camYaw -= dx * 0.0055;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0052, MIN_CAM_PITCH, MAX_CAM_PITCH);
    });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === dragPointerId) {
        dragPointerId = null;
        this.isDragging = false;
      }
    });
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === dragPointerId) {
        dragPointerId = null;
        this.isDragging = false;
      }
    });
    canvas.addEventListener('wheel', (e) => {
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 4.0, 13.0);
    }, { passive: true });

    // Dual Virtual Joysticks (Left = Move, Right = Camera Look)
    this._bindVirtualStick('touch-joy-zone', 'touch-joy-knob', this.touchMove);
    this._bindVirtualStick('touch-look-zone', 'touch-look-knob', this.touchLook);

    const touchJump = document.getElementById('touch-jump');
    if (touchJump) {
      touchJump.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.audio.unlock();
        if (this.onGround) {
          this.velocity.y = 8.4;
          this.onGround = false;
          this.audio.playSfx('jump', 0.48);
        }
      });
    }

    const touchSprint = document.getElementById('touch-sprint');
    if (touchSprint) {
      touchSprint.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.touchSprint = !this.touchSprint;
        touchSprint.classList.toggle('active', this.touchSprint);
      });
    }
  }

  setAura(name) {
    const col = AURA_COLORS[name] || AURA_COLORS.aqua;
    this.auraLight.color.setHex(col);
  }

  setGravityMode(mode) {
    this.gravityMode = mode;
    const e = new THREE.Euler(0, 0, 0);
    if (mode === 'wall') e.set(0, 0, Math.PI / 2);
    else if (mode === 'ceiling') e.set(0, 0, Math.PI);
    this.targetQuat.setFromEuler(e);
    this.audio.playSfx('gravity', 0.65);

    const badge = document.getElementById('gravity-badge');
    const label = document.getElementById('gravity-label');
    if (badge && label) {
      badge.classList.remove('hud-hidden');
      label.textContent =
        mode === 'ceiling' ? 'Upside-Down Ceiling Gravity' :
        mode === 'wall' ? 'Sideways Wall Gravity' :
        'Floor Gravity';
    }
  }

  teleport(pos, yaw = 0) {
    this.root.position.copy(pos);
    this.facingYaw = yaw;
    this.camYaw = yaw + Math.PI;
    this.velocity.set(0, 0, 0);
    this.setGravityMode('floor');
    this.audio.playSfx('portal', 0.6);
  }

  update(dt, elapsed, world, modalOpen) {
    // Smooth Gravity-Walk orientation slerp
    this.currentQuat.slerp(this.targetQuat, Math.min(1, dt * 6.5));
    this.modelPivot.quaternion.copy(this.currentQuat);

    // Apply Right Camera-Look Virtual Joystick (pushing UP looks UP toward dome/sky!)
    if (!modalOpen && (Math.abs(this.touchLook.x) > 0.04 || Math.abs(this.touchLook.y) > 0.04)) {
      this.camYaw -= this.touchLook.x * 2.4 * dt;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + this.touchLook.y * 1.85 * dt, MIN_CAM_PITCH, MAX_CAM_PITCH);
    }

    // Subtle hover offset when gravity-flipped inside East Wing
    let gravYOffset = 0;
    if (this.gravityMode === 'wall') gravYOffset = 3.2;
    else if (this.gravityMode === 'ceiling') gravYOffset = 10.2;

    let moveX = this.touchMove.x;
    let moveZ = this.touchMove.y;
    if (!modalOpen) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    }

    const inputLen = Math.hypot(moveX, moveZ);
    const sprinting = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = sprinting ? 11.2 : 6.8;

    if (inputLen > 0.05) {
      moveX /= Math.max(1, inputLen);
      moveZ /= Math.max(1, inputLen);
      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const wx = moveX * cosY + moveZ * sinY;
      const wz = -moveX * sinY + moveZ * cosY;

      this.root.position.x += wx * maxSpeed * dt;
      this.root.position.z += wz * maxSpeed * dt;

      // Clamp to outer Labyrinth bounds
      this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, -51, 51);
      this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, -51, 46);

      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 12);

      if (this.glimRecord) {
        this.glimRecord.play(sprinting && this.glimRecord.actions.Run ? 'Run' : 'Walk', 0.18);
      }

      this.stepTimer += dt * (sprinting ? 1.55 : 1.0);
      if (this.onGround && this.stepTimer > 0.38) {
        this.stepTimer = 0;
        this.audio.playFootstep();
      }
    } else if (this.glimRecord) {
      this.glimRecord.play('Idle', 0.22);
    }

    if (this.glimRecord) {
      this.glimRecord.root.rotation.y = this.facingYaw;
    }

    // Vertical physics + floor height
    const floorY = world.getFloorHeight(this.root.position.x, this.root.position.z) + gravYOffset;
    if (!this.onGround || this.root.position.y > floorY + 0.05) {
      this.velocity.y -= 21.0 * dt;
      this.root.position.y += this.velocity.y * dt;
      if (this.root.position.y <= floorY) {
        this.root.position.y = floorY;
        if (!this.onGround && this.velocity.y < -2.5) this.audio.playSfx('land', 0.35);
        this.velocity.y = 0;
        this.onGround = true;
      }
    } else {
      this.root.position.y = THREE.MathUtils.lerp(this.root.position.y, floorY, Math.min(1, dt * 10));
    }

    // Pip Companion gentle figure-8 orbit near Glim's shoulder
    const pipTarget = new THREE.Vector3(
      this.root.position.x + Math.cos(elapsed * 1.4) * 1.65,
      this.root.position.y + 2.05 + Math.sin(elapsed * 2.6) * 0.28,
      this.root.position.z + Math.sin(elapsed * 1.4) * 1.65
    );
    this.pipAnchor.position.lerp(pipTarget, Math.min(1, dt * 4.5));
    this.pipAnchor.lookAt(this.root.position.x, this.root.position.y + 1.3, this.root.position.z);

    // Smooth third-person spring camera with full skyward look-up (never clips into floor!)
    const lookUpFactor = Math.max(0, -this.camPitch);
    const effDist = this.camDist * (1 - lookUpFactor * 0.26);
    const lookTarget = new THREE.Vector3(
      this.root.position.x,
      this.root.position.y + 1.65 + lookUpFactor * 7.5,
      this.root.position.z
    );
    const camOffset = new THREE.Vector3(
      Math.sin(this.camYaw) * Math.cos(this.camPitch) * effDist,
      Math.sin(this.camPitch) * effDist + 1.05,
      Math.cos(this.camYaw) * Math.cos(this.camPitch) * effDist
    );
    const desiredCamPos = new THREE.Vector3(
      this.root.position.x + camOffset.x,
      Math.max(floorY + 0.65, this.root.position.y + 1.15 + camOffset.y),
      this.root.position.z + camOffset.z
    );
    this.camera.position.lerp(desiredCamPos, Math.min(1, dt * 10.5));
    this.camera.lookAt(lookTarget);
  }
}
