import { clamp } from '../utils/math.js';

/**
 * Sealed specimen tray housed inside an autoclave chamber.
 */
export class SealedTray {
  constructor(config) {
    this.id = config.trayId || `TRAY-${config.id.toUpperCase()}`;
    this.name = config.trayName || 'Sealed Tray';
    this.progress = 0; // 0 to 100
    this.sterilized = false;
    this.completionFlash = 0;
  }

  addProgress(amount) {
    if (this.sterilized) {
      return false;
    }
    this.progress = clamp(this.progress + amount, 0, 100);
    if (this.progress >= 100) {
      this.progress = 100;
      this.sterilized = true;
      this.completionFlash = 1.0;
      return true;
    }
    return false;
  }

  updateFlash(dt) {
    if (this.completionFlash > 0) {
      this.completionFlash = Math.max(0, this.completionFlash - dt * 1.4);
    }
  }
}
