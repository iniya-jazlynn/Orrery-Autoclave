import { AUTOCLAVE_STATES } from '../entities/Autoclave.js';

/**
 * Advances sealed-tray sterilization strictly while alignment, safe pressure,
 * and retrograde clearance conditions hold simultaneously.
 */
export class SterilizationSystem {
  constructor() {
    this.ratesByLane = new Map();
    this.prevStates = new Map();
  }

  configure(laneConfigs) {
    this.ratesByLane.clear();
    this.prevStates.clear();
    for (const lane of laneConfigs) {
      if (lane.active === false) {
        continue;
      }
      const duration = Math.max(2, lane.sterilizationDuration ?? 10);
      this.ratesByLane.set(lane.id, 100 / duration);
      this.prevStates.set(lane.id, AUTOCLAVE_STATES.IDLE);
    }
  }

  update(dt, autoclaveSystem, armSystem, pressureSystem, retrogradeBlockedMap = null) {
    const completedNow = [];
    const interruptedNow = [];
    let activeCount = 0;

    for (const chamber of autoclaveSystem.getAll()) {
      const prevState = this.prevStates.get(chamber.laneId);
      const arm = armSystem.getArm(chamber.laneId);
      const isAligned = Boolean(arm && arm.isAligned);
      const isSafePressure = pressureSystem.isSafe(chamber.laneId);
      const isRetroBlocked = retrogradeBlockedMap
        ? Boolean(retrogradeBlockedMap.get(chamber.laneId))
        : false;

      if (
        chamber.engaged &&
        !chamber.tray.sterilized &&
        chamber.state === AUTOCLAVE_STATES.STERILIZING &&
        isAligned &&
        isSafePressure &&
        !isRetroBlocked
      ) {
        activeCount += 1;
        const rate = this.ratesByLane.get(chamber.laneId) ?? 10;
        const justFinished = chamber.tray.addProgress(rate * dt);
        if (justFinished) {
          chamber.state = AUTOCLAVE_STATES.COMPLETED;
          chamber.engaged = false;
          if (arm) {
            arm.locked = true;
          }
          completedNow.push(chamber);
        }
      } else if (
        chamber.state === AUTOCLAVE_STATES.INTERRUPTED &&
        prevState !== AUTOCLAVE_STATES.INTERRUPTED
      ) {
        interruptedNow.push(chamber);
      }

      this.prevStates.set(chamber.laneId, chamber.state);
    }

    return {
      completedNow,
      interruptedNow,
      activeCount,
    };
  }
}
