/**
 * Glass Labyrinth Spatial, Whimsical Room Music & Voice Audio Manager
 * - Soft, natural padded feet-patter footsteps (replaces metallic glass clinking)
 * - Fun, whimsical, room-specific procedural music (replaces constant ambient drone)
 * - Automatic room detection via setRoom() or #hud-wing-name
 * - Strict background/close lifecycle shutdown (visibilitychange, pagehide, beforeunload, freeze)
 * - Preserves all real Character Voice playback + live RMS lip-sync envelope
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

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Gs5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
  C6: 1046.50, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, G6: 1567.98
};

/**
 * Six distinct whimsical, playful, room-specific musical themes.
 * Each theme rotates through 4 phrases with gentle ornaments & breathing rests
 * so the music feels alive, charming, and never drony.
 */
const ROOM_THEMES = {
  atrium: {
    name: 'Grand Atrium',
    bpm: 108,
    lead: 'celesta',
    chord: 'harp',
    bass: 'pizz',
    phrases: [
      ['E5', null, 'G5', 'A5', 'B5', null, 'G5', null, 'Fs5', 'G5', 'E5', null, 'D5', null, null, null],
      ['C5', 'E5', 'G5', null, 'A5', 'B5', 'C6', null, 'B5', 'A5', 'G5', 'E5', 'G5', null, null, null],
      ['A5', null, 'G5', 'Fs5', 'G5', null, 'E5', 'D5', 'E5', 'G5', 'A5', null, 'B5', null, null, null],
      ['C6', null, 'B5', 'G5', 'A5', null, 'E5', null, 'D5', 'E5', 'G5', null, 'C5', null, null, null]
    ],
    basses: [
      ['C3', null, null, null, 'G3', null, null, null, 'A3', null, null, null, 'G3', null, null, null],
      ['F3', null, null, null, 'C3', null, null, null, 'G3', null, null, null, 'C3', null, null, null]
    ],
    chords: [['C4', 'E4', 'G4'], ['G4', 'B4', 'D5'], ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5']]
  },
  prism: {
    name: 'Sunbeam Prism Wing',
    bpm: 118,
    lead: 'flute',
    chord: 'harp',
    bass: 'marimba',
    phrases: [
      ['G5', 'A5', 'B5', null, 'D6', null, 'B5', 'A5', 'G5', null, 'E5', 'G5', 'A5', null, null, null],
      ['B5', null, 'A5', 'G5', 'Fs5', 'G5', 'A5', null, 'B5', 'D6', 'E6', null, 'D6', null, null, null],
      ['E5', 'G5', 'B5', null, 'A5', 'G5', 'Fs5', null, 'G5', 'A5', 'B5', 'G5', 'D5', null, null, null],
      ['D6', null, 'B5', 'G5', 'A5', 'B5', 'A5', null, 'G5', null, 'B5', null, 'G5', null, null, null]
    ],
    basses: [
      ['G3', null, 'D3', null, 'E3', null, 'B3', null, 'C3', null, 'G3', null, 'D3', null, null, null],
      ['G3', null, 'B3', null, 'C3', null, 'D3', null, 'G3', null, 'D3', null, 'G3', null, null, null]
    ],
    chords: [['G4', 'B4', 'D5'], ['E4', 'G4', 'B4'], ['C4', 'E4', 'G4'], ['D4', 'Fs4', 'A4']]
  },
  escher: {
    name: 'Escher Gravity Gallery',
    bpm: 114,
    lead: 'marimba',
    chord: 'pizz',
    bass: 'pizz',
    phrases: [
      ['D5', null, 'F5', 'A5', 'G5', null, 'E5', 'C5', 'D5', 'A5', 'F5', null, 'E5', null, null, null],
      ['A5', 'G5', 'F5', null, 'E5', 'D5', 'C5', null, 'D5', 'E5', 'F5', 'A5', 'B5', null, null, null],
      ['C6', null, 'A5', 'F5', 'G5', null, 'E5', 'D5', 'F5', 'G5', 'A5', null, 'D5', null, null, null],
      ['D5', 'F5', 'A5', 'C6', 'B5', null, 'A5', 'G5', 'F5', null, 'E5', 'C5', 'D5', null, null, null]
    ],
    basses: [
      ['D3', null, 'A3', null, 'C3', null, 'G3', null, 'F3', null, 'C3', null, 'A3', null, null, null],
      ['D3', null, 'F3', null, 'G3', null, 'A3', null, 'D3', null, 'A3', null, 'D3', null, null, null]
    ],
    chords: [['D4', 'F4', 'A4'], ['C4', 'E4', 'G4'], ['G4', 'B4', 'D5'], ['A4', 'C5', 'E5']]
  },
  chime: {
    name: 'Acoustic Chime Hall',
    bpm: 96,
    lead: 'celesta',
    chord: 'celesta',
    bass: 'harp',
    phrases: [
      ['F5', null, 'A5', null, 'C6', null, 'B5', 'A5', 'G5', null, 'A5', null, 'F5', null, null, null],
      ['C5', null, 'F5', 'G5', 'A5', null, 'C6', null, 'D6', null, 'C6', 'A5', 'G5', null, null, null],
      ['A5', null, 'G5', null, 'F5', 'G5', 'A5', null, 'B5', null, 'A5', 'G5', 'C6', null, null, null],
      ['C6', null, 'A5', null, 'G5', null, 'F5', null, 'E5', 'G5', 'C5', null, 'F5', null, null, null]
    ],
    basses: [
      ['F3', null, null, null, 'C3', null, null, null, 'G3', null, null, null, 'F3', null, null, null],
      ['Bb3', null, null, null, 'F3', null, null, null, 'C3', null, null, null, 'F3', null, null, null]
    ],
    chords: [['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'], ['C4', 'E4', 'G4'], ['F4', 'A4', 'C5']]
  },
  garden: {
    name: 'Mirror Garden & Tea House',
    bpm: 102,
    lead: 'flute',
    chord: 'celesta',
    bass: 'harp',
    phrases: [
      ['Eb5', null, 'G5', 'Bb5', 'C6', null, 'Bb5', null, 'G5', 'F5', 'Eb5', null, 'F5', null, null, null],
      ['Bb5', null, 'G5', 'Eb5', 'F5', 'G5', 'Bb5', null, 'C6', 'Bb5', 'G5', null, 'Eb5', null, null, null],
      ['G5', 'Bb5', 'C6', null, 'Eb6', null, 'C6', 'Bb5', 'G5', null, 'F5', 'G5', 'Bb5', null, null, null],
      ['C6', null, 'Bb5', 'G5', 'F5', null, 'Eb5', null, 'G5', 'F5', 'Eb5', null, null, null, null, null]
    ],
    basses: [
      ['Eb3', null, null, null, 'Bb3', null, null, null, 'C3', null, null, null, 'Bb3', null, null, null],
      ['F3', null, null, null, 'Bb3', null, null, null, 'Eb3', null, null, null, 'Bb3', null, null, null]
    ],
    chords: [['Eb4', 'G4', 'Bb4'], ['C4', 'Eb4', 'G4'], ['F4', 'A4', 'C5'], ['Bb4', 'D5', 'F5']]
  },
  sanctum: {
    name: 'Kaleidoscope Sanctum',
    bpm: 106,
    lead: 'marimba',
    chord: 'harp',
    bass: 'marimba',
    phrases: [
      ['A5', null, 'B5', 'Cs5', 'E5', null, 'G5', 'A5', 'B5', null, 'A5', 'G5', 'E5', null, null, null],
      ['E5', 'G5', 'A5', null, 'B5', 'A5', 'G5', null, 'E5', 'D5', 'E5', 'G5', 'A5', null, null, null],
      ['B5', null, 'A5', 'G5', 'E5', 'G5', 'A5', null, 'G5', 'E5', 'D5', null, 'E5', null, null, null],
      ['A5', 'G5', 'E5', null, 'D5', 'E5', 'G5', null, 'A5', null, 'E5', null, 'A5', null, null, null]
    ],
    basses: [
      ['A3', null, 'E3', null, 'G3', null, 'D3', null, 'A3', null, 'E3', null, 'G3', null, null, null],
      ['D3', null, 'A3', null, 'E3', null, 'G3', null, 'A3', null, 'E3', null, 'A3', null, null, null]
    ],
    chords: [['A4', 'Cs5', 'E5'], ['G4', 'B4', 'D5'], ['D4', 'Fs4', 'A4'], ['E4', 'Gs4', 'B4']]
  }
};

function resolveThemeKey(roomName = '') {
  const s = String(roomName || '').toLowerCase();
  if (/escher|gravity|east|stair/.test(s)) return 'escher';
  if (/chime|geode|acoustic|west|bell/.test(s)) return 'chime';
  if (/prism|sunbeam|north|beam|lens|solar/.test(s)) return 'prism';
  if (/garden|mirror|tea|south|flora|petal/.test(s)) return 'garden';
  if (/tie|dye|spiral|sanctum|globe|open|portal|crown|outer/.test(s)) return 'sanctum';
  return 'atrium';
}

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.isHidden = false;
    this.buffers = new Map();
    this.ambientSource = null;
    this.ambientGain = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.activeVoice = null;
    this.analyser = null;
    this.analyserData = null;
    this.activeSpeakerRecord = null;
    this.stepToggle = false;
    this.noiseBuffer = null;

    // Room-specific whimsical music state
    this.currentRoomKey = 'atrium';
    this.musicTimer = null;
    this.stepIndex = 0;
    this.phraseIndex = 0;
    this.lastBannerText = '';
    this.bannerObserver = null;

    this._installLifecycleGuards();
  }

  _installLifecycleGuards() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleVisibility = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        this.isHidden = true;
        this.pauseAll();
      } else {
        this.isHidden = false;
        this.resumeIfActive();
      }
    };

    const handleShutdown = () => {
      this.isHidden = true;
      this.pauseAll(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleShutdown);
    window.addEventListener('beforeunload', handleShutdown);
    window.addEventListener('unload', handleShutdown);
    window.addEventListener('freeze', handleShutdown);

    // Watch #hud-wing-name so room music switches automatically even without manual setRoom() calls
    const attachObserver = () => {
      const el = document.getElementById('hud-wing-name');
      if (!el || this.bannerObserver) return;
      const syncBanner = () => {
        const text = (el.textContent || '').trim();
        if (text && text !== this.lastBannerText) {
          this.lastBannerText = text;
          this.setRoom(text);
        }
      };
      syncBanner();
      this.bannerObserver = new MutationObserver(syncBanner);
      this.bannerObserver.observe(el, { childList: true, characterData: true, subtree: true });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachObserver, { once: true });
    } else {
      attachObserver();
    }
  }

  _buildNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    const length = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted noise for organic cushioned feet-patter texture
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.85;
    }
    this.noiseBuffer = buffer;
  }

  unlock() {
    if (this.isHidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1.0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : 0.22;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : 1.0;
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.musicGain;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.connect(this.masterGain);

      this._buildNoiseBuffer();
      this.startAmbient();
    }
    if (this.ctx.state === 'suspended' && !this.isHidden) {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicTimer && !this.muted && !this.isHidden) {
      this._startMusicLoop();
    }
  }

  pauseAll(hardClose = false) {
    this._stopMusicLoop();
    this.stopVoice();
    if (this.ctx) {
      if (this.masterGain) {
        try {
          this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
        } catch {}
      }
      if (hardClose) {
        try { this.ctx.close().catch(() => {}); } catch {}
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.ambientGain = null;
        this.analyser = null;
        this.noiseBuffer = null;
      } else if (this.ctx.state === 'running') {
        try { this.ctx.suspend().catch(() => {}); } catch {}
      }
    }
  }

  resumeIfActive() {
    if (this.isHidden || this.muted || !this.ctx) return;
    this.ctx.resume().then(() => {
      if (this.isHidden || this.muted || !this.ctx) return;
      if (this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.08);
      }
      this._startMusicLoop();
    }).catch(() => {});
  }

  async loadBuffer(url) {
    if (!this.ctx) return null;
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

  /**
   * Starts the whimsical room-specific music loop instead of the old static ambient drone.
   */
  async startAmbient() {
    if (!this.ctx || this.isHidden || this.muted) return;
    this._startMusicLoop();
  }

  setRoom(roomName) {
    const nextKey = resolveThemeKey(roomName);
    if (nextKey === this.currentRoomKey) return;
    this.currentRoomKey = nextKey;
    this.stepIndex = 0;
    this.phraseIndex = 0;

    if (this.ctx && this.musicGain && !this.muted && !this.isHidden) {
      const now = this.ctx.currentTime;
      // Smooth musical crossfade breath when entering a new room
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.05, now, 0.14);
      this.musicGain.gain.setTargetAtTime(this.activeVoice ? 0.08 : 0.22, now + 0.32, 0.22);
      this._restartMusicLoop();
    }
  }

  _stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _restartMusicLoop() {
    this._stopMusicLoop();
    this._startMusicLoop();
  }

  _startMusicLoop() {
    if (this.musicTimer || !this.ctx || this.muted || this.isHidden) return;
    const theme = ROOM_THEMES[this.currentRoomKey] || ROOM_THEMES.atrium;
    // Eighth-note step interval
    const stepMs = Math.round((60 / theme.bpm) * 500);
    this._playMusicStep();
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.isHidden || this.ctx.state !== 'running') return;
      this._playMusicStep();
    }, stepMs);
  }

  _playMusicStep() {
    if (!this.ctx || !this.musicGain) return;
    const theme = ROOM_THEMES[this.currentRoomKey] || ROOM_THEMES.atrium;
    const phrase = theme.phrases[this.phraseIndex % theme.phrases.length];
    const bassLine = theme.basses[this.phraseIndex % theme.basses.length];
    const step = this.stepIndex;
    const now = this.ctx.currentTime + 0.02;

    // Lead melody note
    const noteName = phrase[step];
    if (noteName && NOTE_FREQ[noteName]) {
      // Subtle playful grace ornament ~18% of the time on strong beats
      const freq = NOTE_FREQ[noteName];
      this._synthVoice(theme.lead, freq, now, 0.42, 0.34);
      if (step % 4 === 0 && Math.random() < 0.18) {
        this._synthVoice('celesta', freq * 2, now + 0.09, 0.28, 0.09);
      }
    }

    // Light bouncy bass note
    const bassName = bassLine[step];
    if (bassName && NOTE_FREQ[bassName]) {
      this._synthVoice(theme.bass, NOTE_FREQ[bassName], now, 0.36, 0.24);
    }

    // Gentle arpeggiated chord sparkle on bar starts (steps 0 and 8)
    if (step === 0 || step === 8) {
      const chordIdx = (this.phraseIndex * 2 + (step === 8 ? 1 : 0)) % theme.chords.length;
      const chord = theme.chords[chordIdx];
      chord.forEach((cn, idx) => {
        if (NOTE_FREQ[cn]) {
          this._synthVoice(theme.chord, NOTE_FREQ[cn], now + idx * 0.055, 0.55, 0.12);
        }
      });
    }

    this.stepIndex++;
    if (this.stepIndex >= 16) {
      this.stepIndex = 0;
      // Rotate through phrases with occasional playful jump so it never feels mechanical
      this.phraseIndex = (this.phraseIndex + 1) % theme.phrases.length;
    }
  }

  _synthVoice(instrument, freq, startTime, duration, volume) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    let overtone = null;
    let overGain = null;

    if (instrument === 'celesta') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone = this.ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, startTime);
      overGain = this.ctx.createGain();
      overGain.gain.setValueAtTime(0.0001, startTime);
      overGain.gain.linearRampToValueAtTime(volume * 0.22, startTime + 0.008);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.7);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 1.4);
    } else if (instrument === 'marimba') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone = this.ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 4, startTime);
      overGain = this.ctx.createGain();
      overGain.gain.setValueAtTime(0.0001, startTime);
      overGain.gain.linearRampToValueAtTime(volume * 0.18, startTime + 0.004);
      overGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 1.15, startTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.72);
    } else if (instrument === 'flute') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 0.85, startTime + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 1.15);
    } else if (instrument === 'pizz') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 1.05, startTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.52);
    } else {
      // Warm plucked harp
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume * 0.9, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 1.25);
    }

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(instrument === 'celesta' ? 4200 : 2400, startTime);

    osc.connect(gain);
    gain.connect(filter);
    filter.connect(this.musicGain);

    if (overtone && overGain) {
      overtone.connect(overGain);
      overGain.connect(filter);
      overtone.start(startTime);
      overtone.stop(startTime + duration * 1.5);
    }

    osc.start(startTime);
    osc.stop(startTime + duration * 1.55);
  }

  async playSfx(key, volume = 0.55) {
    if (this.muted || this.isHidden) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    const url = SFX_PATHS[key] || key;
    const buf = await this.loadBuffer(url);
    if (!buf || !this.ctx || this.muted || this.isHidden) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.sfxGain);
    src.start(0);
  }

  /**
   * Soft, natural feet-patter sound (cushioned low thud + gentle brushed patter).
   * Eliminates the harsh metallic/glass clinking sound while walking.
   */
  playFootstep() {
    if (this.muted || this.isHidden) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain) return;
    this._buildNoiseBuffer();

    this.stepToggle = !this.stepToggle;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;
    const sideOffset = this.stepToggle ? 1.0 : 0.93;

    // 1. Soft cushioned footfall thump (warm low-mid pad)
    const thumpOsc = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thumpOsc.type = 'sine';
    thumpOsc.frequency.setValueAtTime(145 * pitchJitter * sideOffset, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(56 * sideOffset, now + 0.055);

    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.16, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.075);

    // 2. Gentle soft patter/scuff transient (filtered pink noise, zero metallic ring)
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const band = this.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime((this.stepToggle ? 780 : 690) * pitchJitter, now);
      band.Q.setValueAtTime(0.85, now);

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1550, now);

      const patterGain = this.ctx.createGain();
      patterGain.gain.setValueAtTime(0.0001, now);
      patterGain.gain.linearRampToValueAtTime(0.11, now + 0.007);
      patterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      noise.connect(band);
      band.connect(lowpass);
      lowpass.connect(patterGain);
      patterGain.connect(this.sfxGain);

      noise.start(now, Math.random() * 0.12, 0.06);
    }
  }

  _duckMusic(ducked) {
    if (!this.ctx || !this.musicGain || this.muted || this.isHidden) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(ducked ? 0.075 : 0.22, now, 0.12);
  }

  async playVoice(url, characterRecord = null) {
    if (this.muted || this.isHidden || !url) return;
    this.unlock();
    this.stopVoice();
    const request = this.voiceRequest;
    const buf = await this.loadBuffer(url);
    if (!buf || !this.ctx || this.muted || this.isHidden || request !== this.voiceRequest) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.88;
    src.connect(gain);
    gain.connect(this.analyser);
    this.activeVoice = src;
    this.activeSpeakerRecord = characterRecord;
    this._duckMusic(true);
    src.onended = () => {
      if (this.activeVoice !== src) return;
      if (this.activeSpeakerRecord) this.activeSpeakerRecord.setTalkJaw(0);
      this.activeVoice = null;
      this.activeSpeakerRecord = null;
      this._duckMusic(false);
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
    this._duckMusic(false);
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
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1.0, now, 0.04);
    }
    if (this.muted) {
      this._stopMusicLoop();
      this.stopVoice();
    } else if (!this.isHidden) {
      this.unlock();
      this._startMusicLoop();
    }
    return this.muted;
  }
}
