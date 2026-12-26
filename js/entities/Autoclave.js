import { polarToCartesian } from '../utils/math.js';
import { SealedTray } from './SealedTray.js';

export const AUTOCLAVE_STATES = Object.freeze({
  IDLE: 'IDLE',
  ALIGNING: 'ALIGNING',
  READY: 'READY',
  PRESSURIZING: 'PRESSURIZING',
  STERILIZING: 'STERILIZING',
  INTERRUPTED: 'INTERRUPTED',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
});

/**
 * Interactive brass autoclave chamber mounted on an orrery coupling port.
 */
export class Autoclave {
  constructor(config) {
    this.laneId = config.id;
    this.label = config.chamberLabel || 'CHAMBER A';
    this.cx = config.cx;
    this.cy = config.cy;
    this.portRadius = (config.outerRadius ?? 172) + 8;
    this.targetAngle = config.targetAngle ?? 315;
    this.hitRadius = 34;

    const pos = polarToCartesian(this.cx, this.cy, this.portRadius, this.targetAngle);
    this.x = pos.x;
    this.y = pos.y;

    this.tray = new SealedTray(config);
    this.state = AUTOCLAVE_STATES.IDLE;
    this.engaged = false;
    this.statusReason = 'Align arm to port';
    this.interruptedTimer = 0;
  }

  toggleEngage(canEngage) {
    if (this.tray.sterilized || this.state === AUTOCLAVE_STATES.FAILED) {
      return { changed: false, engaged: this.engaged, reason: 'Chamber sealed' };
    }
    if (this.engaged) {
      this.engaged = false;
      this.state = AUTOCLAVE_STATES.IDLE;
      return { changed: true, engaged: false, reason: 'Sterilization disengaged' };
    }
    if (!canEngage) {
      return { changed: false, engaged: false, reason: this.statusReason };
    }
    this.engaged = true;
    this.state = AUTOCLAVE_STATES.STERILIZING;
    return { changed: true, engaged: true, reason: 'Sterilization engaged' };
  }
}
