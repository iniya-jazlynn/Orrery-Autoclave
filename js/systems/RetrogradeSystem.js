import { angularDistance } from '../utils/math.js';

export const ORBIT_PHASES = Object.freeze({
  CALIBRATION: 'CALIBRATION',
  PROGRADE: 'PROGRADE',
  WARNING: 'WARNING',
  RETROGRADE: 'RETROGRADE',
});

/**
 * Controls predictable prograde/retrograde planetary orbital cycles,
 * arm drift reversals, and retrograde transit interference checks.
 */
export class RetrogradeSystem {
  constructor() {
    this.config = {
      calibrationDelay: 0,
      progradeDuration: 14,
      warningDuration: 3,
      retrogradeDuration: 7,
      retrogradeSpeedMultiplier: 1.45,
      retrogradeDriftMultiplier: 1.55,
      retrogradeNoiseMultiplier: 1.45,
      transitBlockDegrees: 22,
    };
    this.phase = ORBIT_PHASES.PROGRADE;
    this.phaseTimer = 0;
    this.cycleCount = 0;
    this.blockedByLane = new Map();
  }

  configure(retroConfig = {}) {
    this.config = {
      calibrationDelay: retroConfig.calibrationDelay ?? 0,
      progradeDuration: retroConfig.progradeDuration ?? 14,
      warningDuration: retroConfig.warningDuration ?? 3,
      retrogradeDuration: retroConfig.retrogradeDuration ?? 7,
      retrogradeSpeedMultiplier: retroConfig.retrogradeSpeedMultiplier ?? 1.45,
      retrogradeDriftMultiplier: retroConfig.retrogradeDriftMultiplier ?? 1.55,
      retrogradeNoiseMultiplier: retroConfig.retrogradeNoiseMultiplier ?? 1.45,
      transitBlockDegrees: retroConfig.transitBlockDegrees ?? 22,
    };
    this.cycleCount = 0;
    this.blockedByLane.clear();

    if (this.config.calibrationDelay > 0) {
      this.phase = ORBIT_PHASES.CALIBRATION;
      this.phaseTimer = this.config.calibrationDelay;
    } else {
      this.phase = ORBIT_PHASES.PROGRADE;
      this.phaseTimer = this.config.progradeDuration;
    }
  }

  getPhaseDuration(phase = this.phase) {
    switch (phase) {
      case ORBIT_PHASES.CALIBRATION:
        return Math.max(1, this.config.calibrationDelay);
      case ORBIT_PHASES.PROGRADE:
        return Math.max(1, this.config.progradeDuration);
      case ORBIT_PHASES.WARNING:
        return Math.max(1, this.config.warningDuration);
      case ORBIT_PHASES.RETROGRADE:
        return Math.max(1, this.config.retrogradeDuration);
      default:
        return 1;
    }
  }

  update(dt, orrerySystem, armSystem) {
    const prevPhase = this.phase;
    this.phaseTimer -= dt;

    if (this.phaseTimer <= 0) {
      if (this.phase === ORBIT_PHASES.CALIBRATION) {
        this.phase = ORBIT_PHASES.WARNING;
        this.phaseTimer = this.config.warningDuration;
      } else if (this.phase === ORBIT_PHASES.PROGRADE) {
        this.phase = ORBIT_PHASES.WARNING;
        this.phaseTimer = this.config.warningDuration;
      } else if (this.phase === ORBIT_PHASES.WARNING) {
        this.phase = ORBIT_PHASES.RETROGRADE;
        this.phaseTimer = this.config.retrogradeDuration;
        this.cycleCount += 1;
      } else {
        this.phase = ORBIT_PHASES.PROGRADE;
        this.phaseTimer = this.config.progradeDuration;
      }
    }

    const isRetrograde = this.phase === ORBIT_PHASES.RETROGRADE;
    const isCalibration = this.phase === ORBIT_PHASES.CALIBRATION;

    this.blockedByLane.clear();
    if (isRetrograde) {
      for (const orrery of orrerySystem.orreries) {
        if (!orrery.active) {
          continue;
        }
        const arm = armSystem.getArm(orrery.id);
        if (!arm) {
          continue;
        }
        const delta = angularDistance(orrery.planetAngle, arm.targetAngle);
        this.blockedByLane.set(orrery.id, delta <= this.config.transitBlockDegrees);
      }
    }

    const duration = this.getPhaseDuration(this.phase);
    return {
      phase: this.phase,
      phaseChanged: prevPhase !== this.phase,
      previousPhase: prevPhase,
      timeRemaining: Math.max(0, this.phaseTimer),
      phaseProgress: 1 - Math.max(0, this.phaseTimer) / duration,
      orbitalDirection: isRetrograde ? -1 : 1,
      speedMultiplier: isRetrograde
        ? this.config.retrogradeSpeedMultiplier
        : isCalibration
          ? 0.65
          : 1,
      driftMultiplier: isRetrograde
        ? this.config.retrogradeDriftMultiplier
        : isCalibration
          ? 0.4
          : 1,
      noiseMultiplier: isRetrograde ? this.config.retrogradeNoiseMultiplier : 1,
      blockedByLane: this.blockedByLane,
      cycleCount: this.cycleCount,
    };
  }

  getSnapshot() {
    const duration = this.getPhaseDuration(this.phase);
    const isRetrograde = this.phase === ORBIT_PHASES.RETROGRADE;
    return {
      phase: this.phase,
      timeRemaining: Math.max(0, this.phaseTimer),
      phaseProgress: 1 - Math.max(0, this.phaseTimer) / duration,
      orbitalDirection: isRetrograde ? -1 : 1,
      blockedByLane: this.blockedByLane,
      cycleCount: this.cycleCount,
    };
  }
}
