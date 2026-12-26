/**
 * Procedural Web Audio API sound effects tailored for brass clockwork mechanics.
 * Lazily initializes AudioContext on first user gesture and respects mute preference.
 */
const STORAGE_KEY = 'orrery_autoclave_muted';

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuted();
    this.tickCooldown = 0;
  }

  _loadMuted() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  _saveMuted() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(this.muted));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  unlock() {
    if (this.muted) {
      return;
    }
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMuted();
    if (!this.muted) {
      this.unlock();
      this.playClick();
    }
    return this.muted;
  }

  update(dt) {
    if (this.tickCooldown > 0) {
      this.tickCooldown = Math.max(0, this.tickCooldown - dt);
    }
  }

  _tone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.08, delay = 0 }) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone({ freq: 520, endFreq: 340, duration: 0.05, type: 'triangle', gain: 0.06 });
  }

  playGearTick(isRetrograde = false) {
    if (this.tickCooldown > 0) return;
    this.tickCooldown = 0.12;
    this._tone({
      freq: isRetrograde ? 240 : 320,
      endFreq: isRetrograde ? 170 : 250,
      duration: 0.045,
      type: 'triangle',
      gain: 0.04,
    });
  }

  playAlignLock() {
    this._tone({ freq: 587, duration: 0.09, type: 'sine', gain: 0.07 });
    this._tone({ freq: 880, duration: 0.14, type: 'sine', gain: 0.06, delay: 0.06 });
  }

  playEngage(engaged) {
    if (engaged) {
      this._tone({ freq: 330, endFreq: 494, duration: 0.16, type: 'triangle', gain: 0.08 });
    } else {
      this._tone({ freq: 440, endFreq: 260, duration: 0.12, type: 'triangle', gain: 0.06 });
    }
  }

  playWarn() {
    this._tone({ freq: 380, endFreq: 310, duration: 0.14, type: 'sawtooth', gain: 0.05 });
  }

  playRetrogradeWarning() {
    this._tone({ freq: 440, duration: 0.12, type: 'triangle', gain: 0.07 });
    this._tone({ freq: 370, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0.14 });
  }

  playTrayComplete() {
    this._tone({ freq: 523.25, duration: 0.12, type: 'sine', gain: 0.08 });
    this._tone({ freq: 659.25, duration: 0.14, type: 'sine', gain: 0.08, delay: 0.1 });
    this._tone({ freq: 783.99, duration: 0.24, type: 'sine', gain: 0.09, delay: 0.2 });
  }

  playGameOver() {
    this._tone({ freq: 240, endFreq: 130, duration: 0.35, type: 'sawtooth', gain: 0.08 });
    this._tone({ freq: 180, endFreq: 95, duration: 0.42, type: 'sawtooth', gain: 0.07, delay: 0.2 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._tone({ freq, duration: 0.25, type: 'triangle', gain: 0.08, delay: idx * 0.11 });
    });
  }
}
