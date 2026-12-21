/**
 * Glass Labyrinth Spatial & Voice Audio Manager
 * Plays all 16 real SFX WAVs + all 76 real Character Voice WAVs with live RMS lip-sync envelope.
 */

export const SFX_PATHS = {
  ambient: `${import.meta.env.BASE_URL}assets/sfx/sfx_atrium_ambient_shimmer_loop.wav`,
  wind: `${import.meta.env.BASE_URL}assets/sfx/sfx_wind_chute_updraft_loop.wav`,
  step1: `${import.meta.env.BASE_URL}assets/sfx/sfx_footstep_glass_tile_01.wav`,
  step2: `${import.meta.env.BASE_URL}assets/sfx/sfx_footstep_glass_tile_02.wav`,
  jump: `${import.meta.env.BASE_URL}assets/sfx/sfx_jump_crystalline_hop.wav`,
  land: `${import.meta.env.BASE_URL}assets/sfx/sfx_land_soft_glass.wav`,
  shard: `${import.meta.env.BASE_URL}assets/sfx/sfx_crystal_pickup_chime.wav`,
  key: `${import.meta.env.BASE_URL}assets/sfx/sfx_prism_key_fanfare.wav`,
  gravity: `${import.meta.env.BASE_URL}assets/sfx/sfx_gravity_flip_whoosh.wav`,
  door: `${import.meta.env.BASE_URL}assets/sfx/sfx_mirror_door_slide.wav`,
  portal: `${import.meta.env.BASE_URL}assets/sfx/sfx_portal_shimmer_enter.wav`,
  beam: `${import.meta.env.BASE_URL}assets/sfx/sfx_prism_beam_activate.wav`,
  c5: `${import.meta.env.BASE_URL}assets/sfx/sfx_chime_note_c5.wav`,
  e5: `${import.meta.env.BASE_URL}assets/sfx/sfx_chime_note_e5.wav`,
  g5: `${import.meta.env.BASE_URL}assets/sfx/sfx_chime_note_g5.wav`,
  c6: `${import.meta.env.BASE_URL}assets/sfx/sfx_chime_note_c6.wav`
};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.buffers = new Map();
    this.ambientSource = null;
    this.ambientGain = null;
    this.activeVoice = null;
    this.analyser = null;
    this.analyserData = null;
    this.activeSpeakerRecord = null;
    this.stepToggle = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);
      this.startAmbient();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  async loadBuffer(url) {
    if (this.buffers.has(url)) return this.buffers.get(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.buffers.set(url, buf);
      return buf;
    } catch {
      return null;
    }
  }

  async startAmbient() {
    if (!this.ctx || this.ambientSource) return;
    const buf = await this.loadBuffer(SFX_PATHS.ambient);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.16;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
    this.ambientSource = src;
    this.ambientGain = gain;
  }

  async playSfx(key, volume = 0.55) {
    if (this.muted) return;
    this.unlock();
    const url = SFX_PATHS[key] || key;
    const buf = await this.loadBuffer(url);
    if (!buf || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
  }

  playFootstep() {
    this.stepToggle = !this.stepToggle;
    this.playSfx(this.stepToggle ? 'step1' : 'step2', 0.22);
  }

  async playVoice(url, characterRecord = null) {
    if (this.muted || !url) return;
    this.unlock();
    this.stopVoice();
    const request = this.voiceRequest;
    const buf = await this.loadBuffer(url);
    if (!buf || !this.ctx || this.muted || request !== this.voiceRequest) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.85;
    src.connect(gain);
    gain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.activeVoice = src;
    this.activeSpeakerRecord = characterRecord;
    src.onended = () => {
      if (this.activeVoice !== src) return;
      if (this.activeSpeakerRecord) this.activeSpeakerRecord.setTalkJaw(0);
      this.activeVoice = null;
      this.activeSpeakerRecord = null;
    };
    src.start(0);
  }

  stopVoice() {
    this.voiceRequest = Symbol();
    if (this.activeVoice) {
      try { this.activeVoice.stop(); } catch {}
      this.activeVoice = null;
    }
    if (this.activeSpeakerRecord) {
      this.activeSpeakerRecord.setTalkJaw(0);
      this.activeSpeakerRecord = null;
    }
  }

  updateLipSync() {
    if (!this.activeVoice || !this.activeSpeakerRecord || !this.analyser) return;
    this.analyser.getByteTimeDomainData(this.analyserData);
    let sum = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      const v = (this.analyserData[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / this.analyserData.length);
    const jaw = Math.min(1, rms * 5.2);
    this.activeSpeakerRecord.setTalkJaw(jaw);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientGain) this.ambientGain.gain.value = this.muted ? 0 : 0.16;
    if (this.muted) this.stopVoice();
    return this.muted;
  }
}
