import { EpicycleArm } from '../entities/EpicycleArm.js';

/**
 * Coordinates epicycle arm movement, orbital drift, and alignment checks across lanes.
 */
export class ArmSystem {
  constructor() {
    this.arms = new Map();
  }

  configure(laneConfigs) {
    this.arms.clear();
    for (const lane of laneConfigs) {
      if (lane.active === false) {
        continue;
      }
      this.arms.set(lane.id, new EpicycleArm(lane));
    }
  }

  getArm(laneId) {
    return this.arms.get(laneId) || null;
  }

  getAllArms() {
    return Array.from(this.arms.values());
  }

  /**
   * Update all arms. Returns adjustment telemetry for noise/audio systems.
   */
  update(dt, selectedLaneId, armInputDir, orbitalDriftDirection = 1, driftMultiplier = 1) {
    let anyAdjusting = false;
    let adjustingLaneId = null;

    for (const arm of this.arms.values()) {
      if (arm.locked) {
        arm.isAdjusting = false;
        arm.adjustDirection = 0;
        arm.recalculateAlignment();
        continue;
      }

      const isSelected = arm.laneId === selectedLaneId;
      const playerDir = isSelected ? armInputDir : 0;

      arm.isAdjusting = playerDir !== 0;
      arm.adjustDirection = playerDir;

      if (playerDir !== 0) {
        anyAdjusting = true;
        adjustingLaneId = arm.laneId;
        arm.applyRotation(playerDir * arm.controlSpeed * dt);
      } else if (arm.driftSpeed > 0 && driftMultiplier !== 0) {
        arm.applyRotation(orbitalDriftDirection * arm.driftSpeed * driftMultiplier * dt);
      } else {
        arm.recalculateAlignment();
      }
    }

    return { anyAdjusting, adjustingLaneId };
  }
}
