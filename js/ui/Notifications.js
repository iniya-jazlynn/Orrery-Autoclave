/**
 * Manages non-overlapping gameplay status notifications with severity styling.
 */
export class NotificationManager {
  constructor() {
    this.active = null;
    this.lastText = '';
    this.cooldown = 0;
  }

  reset() {
    this.active = null;
    this.lastText = '';
    this.cooldown = 0;
  }

  push(text, severity = 'info', duration = 2.8) {
    if (!text) {
      return;
    }
    if (text === this.lastText && this.cooldown > 0) {
      return;
    }
    this.active = {
      text,
      severity, // 'info' | 'safe' | 'warn' | 'danger'
      remaining: duration,
      duration,
    };
    this.lastText = text;
    this.cooldown = 1.4;
  }

  update(dt) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }
    if (this.active) {
      this.active.remaining -= dt;
      if (this.active.remaining <= 0) {
        this.active = null;
      }
    }
  }

  getActive() {
    return this.active;
  }
}
