import { Sentry, SENTRY_STATES } from '../entities/Sentry.js';
import { clamp, distanceSquared } from '../utils/math.js';

/**
 * Coordinates patrolling clockwork sentries along the central walkway
 * and computes acoustic awareness states.
 */
export class SentrySystem {
  constructor() {
    this.sentries = [];
    this.thresholds = {
      suspicious: 30,
      alert: 65,
      triggered: 100,
    };
  }

  configure(sentryConfigs = [], thresholds = {}) {
    this.sentries = sentryConfigs.map((cfg) => new Sentry(cfg));
    this.thresholds = {
      suspicious: thresholds.suspicious ?? 30,
      alert: thresholds.alert ?? 65,
      triggered: thresholds.triggered ?? 100,
    };
  }

  getAll() {
    return this.sentries;
  }

  getMaxAwareness() {
    let highest = 0;
    for (const sentry of this.sentries) {
      if (sentry.awareness > highest) {
        highest = sentry.awareness;
      }
    }
    return highest;
  }

  getHighestState() {
    let highest = SENTRY_STATES.PATROLLING;
    const rank = {
      [SENTRY_STATES.PATROLLING]: 0,
      [SENTRY_STATES.SUSPICIOUS]: 1,
      [SENTRY_STATES.ALERT]: 2,
      [SENTRY_STATES.TRIGGERED]: 3,
    };
    for (const sentry of this.sentries) {
      if (rank[sentry.state] > rank[highest]) {
        highest = sentry.state;
      }
    }
    return highest;
  }

  /**
   * Update sentry patrols and acoustic detection based on active noise and sound emitter point.
   */
  update(dt, noiseLevel = 0, soundOrigin = null) {
    let triggeredSentry = null;

    for (const sentry of this.sentries) {
      sentry.updatePatrol(dt);

      let proximityFactor = 0.65;
      if (soundOrigin) {
        const distSq = distanceSquared(sentry.x, sentry.y, soundOrigin.x, soundOrigin.y);
        const hearSq = sentry.hearingRadius * sentry.hearingRadius;
        if (distSq <= hearSq) {
          const ratio = Math.sqrt(distSq) / sentry.hearingRadius;
          proximityFactor = 1.35 - ratio * 0.6;
        } else {
          proximityFactor = 0.35;
        }
      }

      const audibleThreshold = 34;
      if (noiseLevel > audibleThreshold) {
        const excess = (noiseLevel - audibleThreshold) / (100 - audibleThreshold);
        const gain = (14 + excess * 42) * sentry.sensitivity * proximityFactor * dt;
        sentry.awareness = clamp(sentry.awareness + gain, 0, 100);

        if (soundOrigin && sentry.awareness >= this.thresholds.suspicious) {
          sentry.lookAngle = Math.atan2(soundOrigin.y - sentry.y, soundOrigin.x - sentry.x);
        }
      } else {
        // Recover awareness smoothly when operator pauses noisy adjustments
        const decay = (noiseLevel < 16 ? 16 : 11) * dt;
        sentry.awareness = clamp(sentry.awareness - decay, 0, 100);
      }

      if (sentry.awareness >= this.thresholds.triggered) {
        sentry.state = SENTRY_STATES.TRIGGERED;
        triggeredSentry = sentry;
      } else if (sentry.awareness >= this.thresholds.alert) {
        sentry.state = SENTRY_STATES.ALERT;
      } else if (sentry.awareness >= this.thresholds.suspicious) {
        sentry.state = SENTRY_STATES.SUSPICIOUS;
      } else {
        sentry.state = SENTRY_STATES.PATROLLING;
      }
    }

    return {
      triggeredSentry,
      highestState: this.getHighestState(),
      maxAwareness: this.getMaxAwareness(),
    };
  }
}
