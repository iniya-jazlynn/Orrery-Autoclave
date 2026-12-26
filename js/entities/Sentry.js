import { CONFIG } from '../config.js';
import { clamp } from '../utils/math.js';

export const SENTRY_STATES = Object.freeze({
  PATROLLING: 'PATROLLING',
  SUSPICIOUS: 'SUSPICIOUS',
  ALERT: 'ALERT',
  TRIGGERED: 'TRIGGERED',
});

/**
 * Sound-sensitive brass clockwork sentry patrolling the central walkway.
 */
export class Sentry {
  constructor(config) {
    this.id = config.id || 'sentry-1';
    this.x = config.x ?? CONFIG.WALKWAY.CENTER_X;
    this.minY = config.minY ?? CONFIG.WALKWAY.Y + 42;
    this.maxY = config.maxY ?? CONFIG.WALKWAY.Y + CONFIG.WALKWAY.HEIGHT - 42;
    this.y = clamp(config.startY ?? (this.minY + this.maxY) * 0.5, this.minY, this.maxY);

    this.radius = 20;
    this.patrolSpeed = config.patrolSpeed ?? 56;
    this.direction = config.initialDirection ?? 1; // +1 down, -1 up
    this.hearingRadius = config.hearingRadius ?? 320;
    this.sensitivity = config.sensitivity ?? 1.0;

    this.state = SENTRY_STATES.PATROLLING;
    this.awareness = 0; // 0..100
    this.stridePhase = 0;
    this.lookAngle = this.direction > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.pauseTimer = 0;
  }

  updatePatrol(dt) {
    if (this.state === SENTRY_STATES.TRIGGERED) {
      return;
    }

    if (this.pauseTimer > 0) {
      this.pauseTimer = Math.max(0, this.pauseTimer - dt);
      return;
    }

    // Slow down while suspicious, halt while alert to pinpoint sound
    const speedFactor =
      this.state === SENTRY_STATES.ALERT
        ? 0.2
        : this.state === SENTRY_STATES.SUSPICIOUS
          ? 0.55
          : 1.0;

    const deltaY = this.direction * this.patrolSpeed * speedFactor * dt;
    this.y += deltaY;
    this.stridePhase += Math.abs(deltaY) * 0.14;

    if (this.y <= this.minY) {
      this.y = this.minY;
      this.direction = 1;
      this.pauseTimer = 0.45;
    } else if (this.y >= this.maxY) {
      this.y = this.maxY;
      this.direction = -1;
      this.pauseTimer = 0.45;
    }

    if (this.state === SENTRY_STATES.PATROLLING) {
      this.lookAngle = this.direction > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
}
