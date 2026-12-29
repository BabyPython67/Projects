// Echte-Aufnahmen-Klangmodul für TAUPUNKT (keine synthetischen / errechneten Töne!)
import { STORAGE_KEYS } from './version.js';

export const AUDIO_SLOTS = [
  'ambience',
  'footstep',
  'wood_hatch',
  'oak_door',
  'water_sluice',
  'ice_crunch',
  'barrel_tap',
  'glass_reward',
  'phase_chime',
  'dew_warning',
];

export class CellarAudio {
  constructor() {
    this.ctx = null;
    this.buffers = new Map(); // key "slot:variant" -> AudioBuffer
    this.choices = this.loadChoices();
    this.muted = false;
    this.unlocked = false;
    this.ambienceSource = null;
    this.ambienceGain = null;
    this.manifest = null;
    this.playLog = [];
    if (typeof window !== 'undefined') {
      window.__TAUPUNKT_AUDIO_LOG__ = this.playLog;
      window.addEventListener('storage', (ev) => {
        if (ev.key === STORAGE_KEYS.audioChoices) {
          this.choices = this.loadChoices();
          if (this.unlocked && !this.muted) {
            this.restartAmbience();
          }
        }
      });
    }
  }

  loadChoices() {
    const defaults = {};
    for (const slot of AUDIO_SLOTS) defaults[slot] = 'a';
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.audioChoices);
      if (raw) return { ...defaults, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return defaults;
  }

  saveChoices() {
    try {
      localStorage.setItem(STORAGE_KEYS.audioChoices, JSON.stringify(this.choices));
    } catch {
      // ignore
    }
  }

  setVariant(slot, variant) {
    if (!AUDIO_SLOTS.includes(slot)) return;
    this.choices[slot] = variant === 'b' ? 'b' : 'a';
    this.saveChoices();
    if (slot === 'ambience' && this.unlocked && !this.muted) {
      this.restartAmbience();
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.muted ? 0 : 0.16, this.ctx.currentTime, 0.12);
    }
  }

  async unlock() {
    if (this.unlocked && this.ctx && this.ctx.state === 'running') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // iOS may require another gesture
      }
    }
    this.unlocked = true;
    this.startAmbience();
  }

  async loadBuffer(slot, variant = null) {
    const v = variant || this.choices[slot] || 'a';
    const key = `${slot}:${v}`;
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (!this.ctx) return null;

    const url = `./assets/audio/${slot}_${v}.mp3`;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arr);
      this.buffers.set(key, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  async startAmbience() {
    if (!this.ctx || this.ambienceSource) return;
    const buf = await this.loadBuffer('ambience');
    if (!buf || !this.ctx || this.ambienceSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.16;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
    this.ambienceSource = src;
    this.ambienceGain = gain;
    this.playLog.push({ slot: 'ambience', variant: this.choices.ambience || 'a', ts: Date.now() });
  }

  async restartAmbience() {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {
        // ignore
      }
      this.ambienceSource = null;
    }
    await this.startAmbience();
  }

  async play(slot, { volume = 0.65, rateJitter = 0.0 } = {}) {
    const variant = this.choices[slot] || 'a';
    this.playLog.push({ slot, variant, muted: this.muted, ts: Date.now() });
    if (this.playLog.length > 120) this.playLog.shift();
    if (this.muted) return;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return;
      }
    }
    const buf = await this.loadBuffer(slot, variant);
    if (!buf || !this.ctx) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (rateJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;
    }
    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0.02, Math.min(1.0, volume));
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
  }
}
