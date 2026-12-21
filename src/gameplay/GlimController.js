/**
 * Glim Player Controller + Pip Companion + 3D Gravity-Walk
 * Uses real rigged MCE V5 GLBs (GL_CREATURE_001_GLIM_V5_LOD0 + GL_CHAR_003_PIP_V5_LOD0).
 */
import * as THREE from 'three';
import { createMovementPowers } from '@engine/index.mjs';
import {
  createSurfaceBody,
  updateSurfaceCamera
} from '@engine/index.mjs';
import { PLAYER_SPEC, COMPANION_SPEC } from '../data/castRegistry.js';

export const AURA_COLORS = {
  aqua: 0x56f0ff,
  gold: 0xffd66e,
  amethyst: 0xd085ff,
  emerald: 0x52f59f
};

export class GlimController {
  constructor(scene, camera, charEngine, audio, world) {
    this.scene = scene;
    this.camera = camera;
    this.charEngine = charEngine;
    this.audio = audio;

    this.root = new THREE.Group();
    this.root.position.set(0, 0, 5.5);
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


    this.world = world;

    this.body = createSurfaceBody(
      THREE, world.surfaceField, this.root.position
    );

    this.visualFrame = new THREE.Quaternion();
    this.firstPerson = true;
    this.powers = createMovementPowers();
    this.touchRun = false;
    this.grip = true;
    this.blocked = false;

    this.facingYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0;
    this.camDist = 3.6;

    this.gravityMode = 'floor';
    this.stepTimer = 0;

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.touchLook = { x: 0, y: 0 };

    this.jumpQueued = false;
    this.lastPointer = { x: 0, y: 0 };

    this.modelPivot.visible = false;

    this._bindInput();
  }

  async init() {
    this.glimRecord = await this.charEngine.spawn(PLAYER_SPEC.id, PLAYER_SPEC.glb, {
      position: [0, 0, 0],
      scale: PLAYER_SPEC.scale
    });
    this.modelPivot.add(this.glimRecord.root);

    this.pipRecord = await this.charEngine.spawn(COMPANION_SPEC.id, COMPANION_SPEC.glb, {
      position: [0, 0, 0],
      scale: COMPANION_SPEC.scale
    });
    this.pipAnchor.add(this.pipRecord.root);
    this.pipAnchor.position.copy(this.root.position).add(new THREE.Vector3(1.5, 2.2, 0.8));
  }


  _bindInput() {
    const clear = () => {
      this.keys.clear();
      this.jumpQueued = false;

      for (const stick of [this.touchMove, this.touchLook])
        stick.x = stick.y = 0;

      document.querySelectorAll(
        '#touch-joy-knob,#touch-look-knob'
      ).forEach(k => k.style.transform = 'translate(0,0)');
    };

    window.addEventListener('blur', clear);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clear();
    });

    window.addEventListener('keydown', e => {
      if ([
        'Space','ArrowUp','ArrowDown',
        'ArrowLeft','ArrowRight'
      ].includes(e.code)) e.preventDefault();

      if (this.blocked) return;

      this.keys.add(e.code);

      if (e.repeat) return;

      if (e.code === 'Space') this.jumpQueued = true;
      if (e.code === 'KeyV') this.toggleView();
      if (e.code === 'KeyC') this.toggleGrip();
    });

    window.addEventListener(
      'keyup', e => this.keys.delete(e.code)
    );

    const canvas = document.getElementById('gl-canvas');
    let drag = null;

    canvas.addEventListener('pointerdown', e => {
      if (this.blocked || drag !== null) return;

      drag = e.pointerId;
      canvas.setPointerCapture(drag);

      this.lastPointer = {
        x: e.clientX,
        y: e.clientY
      };

      this.audio.unlock();
    });

    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== drag || this.blocked) return;

      this.camYaw -= (e.clientX - this.lastPointer.x) * .005;
      this.camPitch -= (e.clientY - this.lastPointer.y) * .004;

      this.lastPointer = {
        x: e.clientX,
        y: e.clientY
      };
    });

    const stopDrag = e => {
      if (e.pointerId === drag) drag = null;
    };

    for (const event of [
      'pointerup','pointercancel','lostpointercapture'
    ]) canvas.addEventListener(event, stopDrag);

    canvas.addEventListener('wheel', e => {
      this.camDist = THREE.MathUtils.clamp(
        this.camDist + e.deltaY * .003, 2.1, 5.8
      );
    }, { passive: true });

    // Independent pointer capture enables simultaneous
    // movement and camera control on mobile.

    const bindStick = (zoneId, knobId, output) => {
      const zone = document.getElementById(zoneId);
      const knob = document.getElementById(knobId);

      let id = null;

      const move = e => {
        if (id !== e.pointerId || this.blocked) return;

        const rect = zone.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) / 38;
        const y = (e.clientY - rect.top - rect.height / 2) / 38;
        const n = Math.max(1, Math.hypot(x, y));

        output.x = x / n;
        output.y = y / n;

        knob.style.transform =
          `translate(${output.x * 28}px,${output.y * 28}px)`;
      };

      zone.addEventListener('pointerdown', e => {
        if (id !== null || this.blocked) return;

        id = e.pointerId;
        zone.setPointerCapture(id);

        this.audio.unlock();
        move(e);
      });

      zone.addEventListener('pointermove', move);

      const stop = e => {
        if (e.pointerId !== id) return;

        id = null;
        output.x = output.y = 0;
        knob.style.transform = 'translate(0,0)';
      };

      for (const event of [
        'pointerup','pointercancel','lostpointercapture'
      ]) zone.addEventListener(event, stop);
    };

    bindStick(
      'touch-joy-zone',
      'touch-joy-knob',
      this.touchMove
    );

    bindStick(
      'touch-look-zone',
      'touch-look-knob',
      this.touchLook
    );

    document.getElementById('touch-jump')
      .addEventListener('pointerdown', () => {
        if (!this.blocked) this.jumpQueued = true;
      });

    const runButton=document.getElementById('touch-run');
    const toggleRun=()=>{
      if (this.blocked) return;
      this.touchRun = !this.touchRun;
      document.getElementById('touch-run').setAttribute(
        'aria-pressed', String(this.touchRun)
      );
      runButton.textContent=this.touchRun?'Run on':'Run';
    };
    runButton.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();toggleRun();
    });
    runButton.addEventListener('click',e=>{if(e.detail===0 && !e.pointerType)toggleRun()});
    const orient=()=>{
      if(this.blocked)return;
      this.camPitch=0;
      this.camYaw=this.facingYaw+Math.PI;
      this.visualFrame.copy(this.body.frame);
    };
    document.getElementById('touch-orient').addEventListener('pointerdown',orient);
    document.getElementById('btn-orient').addEventListener('click',orient);
    window.addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.repeat)orient()});

    for (const id of ['btn-view','touch-view'])
      document.getElementById(id)
        .addEventListener('click', () => this.toggleView());

    for (const id of ['btn-grip','touch-grip'])
      document.getElementById(id)
        .addEventListener('click', () => this.toggleGrip());
  }

  toggleView() {
    this.firstPerson = !this.firstPerson;

    document.getElementById('btn-view').textContent =
      this.firstPerson ? '3rd person' : '1st person';

    document.getElementById('touch-view').textContent =
      this.firstPerson ? '3rd' : '1st';
  }

  toggleGrip() {
    this.grip = !this.grip;

    if (!this.grip) this.body.release();

    document.getElementById('btn-grip').textContent =
      this.grip ? 'Grip on' : 'Grip off';

    document.getElementById('touch-grip').textContent =
      this.grip ? 'Grip on' : 'Grip off';
  }

  setAura(name) {
    this.auraLight.color.setHex(
      AURA_COLORS[name] || AURA_COLORS.aqua
    );
  }

  setGravityMode(mode) {
    if (mode === 'floor') {
      this.body.release();
    } else {
      const target = this.world.gravityTargets[mode];

      if (!target) return false;

      const direction = mode === 'wall'
        ? new THREE.Vector3(0, 0, -1)
        : new THREE.Vector3(0, 1, 0);

      const origin = this.root.position.clone()
        .add(new THREE.Vector3(0, 1, 0));

      const hit = this.world.surfaceField.cast(
        origin,
        direction,
        25,
        h => h.mesh === target
      );

      if (!this.body.attach(hit)) return false;
      if (!this.grip) this.toggleGrip();
    }

    this.audio.playSfx('gravity', .65);

    return true;
  }

  teleport(pos, yaw = 0) {
    this.body.reset(pos);
    this.visualFrame.identity();

    this.camYaw = yaw + Math.PI;
    this.facingYaw = yaw;

    this.audio.playSfx('portal', .6);
  }

  update(dt, elapsed, world, modalOpen) {
    this.blocked = Boolean(modalOpen);

    let x = 0;
    let z = 0;

    if (!this.blocked) {
      x = this.touchMove.x
        + Number(this.keys.has('KeyD') || this.keys.has('ArrowRight'))
        - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'));

      z = this.touchMove.y
        + Number(this.keys.has('KeyS') || this.keys.has('ArrowDown'))
        - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'));

      this.camYaw -= this.touchLook.x * dt * 2.6;
      this.camPitch -= this.touchLook.y * dt * 2.2;
    }

    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch, -1.48, 1.48
    );

    const yaw = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0), this.camYaw
    );

    const motion = new THREE.Vector3(x, 0, z);

    if (motion.lengthSq() > 1) motion.normalize();

    motion.applyQuaternion(yaw);

    const sprint = this.touchRun || this.keys.has('ShiftLeft')
      || this.keys.has('ShiftRight');

    const old = this.root.position.clone();
    const wasGrounded = this.body.grounded;

    const jumping = this.jumpQueued
      && !this.blocked
      && wasGrounded;

    this.jumpQueued = false;

    if (jumping) this.audio.playSfx('jump', .48);

    this.powers.tick(dt, { paused: this.blocked });
    const movement = this.powers.resolve({ running: sprint });
    const result = this.body.tick(
      dt,
      motion,
      movement.speed,
      this.grip,
      jumping,
      movement
    );

    if (result.rescued)
      this.visualFrame.copy(this.body.frame);

    this.visualFrame.slerp(
      this.body.frame,
      1 - Math.exp(-9 * dt)
    );

    this.modelPivot.quaternion.copy(this.visualFrame);

    const moved = old.distanceTo(this.root.position);

    if (motion.lengthSq() > .01 && moved > .001) {
      const target = Math.atan2(motion.x, motion.z);

      const diff = Math.atan2(
        Math.sin(target - this.facingYaw),
        Math.cos(target - this.facingYaw)
      );

      this.facingYaw += diff * Math.min(1, dt * 12);
    }

    if (this.glimRecord) {
      const actions = this.glimRecord.actions;

      this.glimRecord.root.rotation.y = this.facingYaw;

      const animation =
        !this.body.grounded && actions.Jump
          ? 'Jump'
          : this.body.grounded &&
            moved > .005 &&
            motion.lengthSq() > .01
              ? (sprint && actions.Run ? 'Run' : 'Walk')
              : 'Idle';

      this.glimRecord.play(animation, .15);
    }

    if (
      this.body.grounded &&
      !wasGrounded &&
      !result.rescued
    ) this.audio.playSfx('land', .32);

    if (
      this.body.grounded &&
      moved > .005 &&
      motion.lengthSq() > .01
    ) {
      this.stepTimer += dt * (sprint ? 1.5 : 1);

      if (this.stepTimer > .38) {
        this.stepTimer = 0;
        this.audio.playFootstep();
      }
    }

    const mode = this.body.up.y > .7
      ? 'floor'
      : this.body.up.y < -.7
        ? 'ceiling'
        : 'wall';

    if (mode !== this.gravityMode) {
      this.gravityMode = mode;

      document.getElementById('gravity-badge')
        .classList.remove('hud-hidden');

      document.getElementById('gravity-label').textContent =
        mode === 'floor'
          ? 'Floor gravity'
          : mode === 'wall'
            ? 'Wall gravity'
            : 'Ceiling gravity';
    }

    // Pip accompanies Glim in the current gravitational frame.

    const pipOffset = new THREE.Vector3(
      Math.cos(elapsed * 1.4) * 1.65,
      1.9 + Math.sin(elapsed * 2.6) * .25,
      Math.sin(elapsed * 1.4) * 1.65
    ).applyQuaternion(this.body.frame);

    this.pipAnchor.position.lerp(
      this.root.position.clone().add(pipOffset),
      Math.min(1, dt * 5)
    );

    this.pipAnchor.lookAt(
      this.root.position.clone()
        .addScaledVector(this.body.up, 1.1)
    );

    const distance = updateSurfaceCamera(
      THREE, this.camera, world.surfaceField, {
        position: this.root.position,
        up: this.body.up,
        visualFrame: this.visualFrame,
        yaw: this.camYaw,
        pitch: this.camPitch,
        distance: this.firstPerson ? 0 : this.camDist
      }
    );

    this.modelPivot.visible =
      !this.firstPerson && distance > .85;
  }
}
