import { CONFIG } from '../config.js';

/**
 * Single-instance requestAnimationFrame loop with clamped delta-time updates.
 */
export class GameLoop {
  constructor(updateFn, renderFn) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.running = false;
    this.rafId = null;
    this.lastTimestamp = 0;

    this._tick = this._tick.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
  }

  start() {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestamp = performance.now();
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) {
      return;
    }
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }

  _onVisibilityChange() {
    if (!document.hidden) {
      // Reset timestamp on return to prevent a large delta jump
      this.lastTimestamp = performance.now();
    }
  }

  _tick(timestamp) {
    if (!this.running) {
      return;
    }

    const rawDelta = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDelta, 0), CONFIG.MAX_DELTA_SECONDS);

    this.updateFn(dt);
    this.renderFn();

    this.rafId = requestAnimationFrame(this._tick);
  }
}
