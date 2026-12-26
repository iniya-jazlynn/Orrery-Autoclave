import { Autoclave, AUTOCLAVE_STATES } from '../entities/Autoclave.js';

/**
 * Coordinates interactive autoclave chambers, target selection, and state classification.
 */
export class AutoclaveSystem {
  constructor() {
    this.autoclaves = [];
    this.selectedIndex = 0;
  }

  configure(laneConfigs) {
    this.autoclaves = laneConfigs
      .filter((lane) => lane.active !== false)
      .map((lane) => new Autoclave(lane));
    this.selectedIndex = 0;
  }

  getAll() {
    return this.autoclaves;
  }

  getByLaneId(laneId) {
    return this.autoclaves.find((a) => a.laneId === laneId) || null;
  }

  getSelected() {
    return this.autoclaves[this.selectedIndex] || null;
  }

  getSelectedLaneId() {
    const current = this.getSelected();
    return current ? current.laneId : null;
  }

  selectLane(laneId) {
    const idx = this.autoclaves.findIndex((a) => a.laneId === laneId);
    if (idx !== -1 && idx !== this.selectedIndex) {
      this.selectedIndex = idx;
      return true;
    }
    return false;
  }

  cycleSelection() {
    if (this.autoclaves.length <= 1) {
      return false;
    }
    this.selectedIndex = (this.selectedIndex + 1) % this.autoclaves.length;
    return true;
  }

  getCompletedCount() {
    let count = 0;
    for (const chamber of this.autoclaves) {
      if (chamber.tray.sterilized) {
        count += 1;
      }
    }
    return count;
  }

  getTotalCount() {
    return this.autoclaves.length;
  }

  areAllCompleted() {
    return this.autoclaves.length > 0 && this.getCompletedCount() === this.autoclaves.length;
  }

  /**
   * Synchronize each chamber's operating state against arm alignment, pressure safety,
   * and retrograde interlock conditions.
   */
  syncStates(dt, armSystem, pressureSystem = null, retrogradeBlockedMap = null) {
    for (const chamber of this.autoclaves) {
      chamber.tray.updateFlash(dt);
      if (chamber.interruptedTimer > 0) {
        chamber.interruptedTimer = Math.max(0, chamber.interruptedTimer - dt);
      }

      if (chamber.state === AUTOCLAVE_STATES.FAILED) {
        continue;
      }
      if (chamber.tray.sterilized) {
        chamber.state = AUTOCLAVE_STATES.COMPLETED;
        chamber.engaged = false;
        chamber.statusReason = 'Tray sterilized';
        continue;
      }

      const arm = armSystem.getArm(chamber.laneId);
      const isAligned = arm ? arm.isAligned : false;
      const isSafePressure = pressureSystem ? pressureSystem.isSafe(chamber.laneId) : true;
      const pressureZone = pressureSystem ? pressureSystem.getZone(chamber.laneId) : 'SAFE';
      const isRetroBlocked = retrogradeBlockedMap ? Boolean(retrogradeBlockedMap.get(chamber.laneId)) : false;

      if (chamber.engaged) {
        if (isAligned && isSafePressure && !isRetroBlocked) {
          chamber.state = AUTOCLAVE_STATES.STERILIZING;
          chamber.statusReason = 'Sterilizing sealed tray';
        } else {
          chamber.state = AUTOCLAVE_STATES.INTERRUPTED;
          chamber.interruptedTimer = 0.6;
          if (isRetroBlocked) {
            chamber.statusReason = 'Retrograde transit interference';
          } else if (!isAligned) {
            chamber.statusReason = 'Arm misaligned — realign';
          } else {
            chamber.statusReason = `Pressure ${pressureZone} — restore SAFE band`;
          }
        }
      } else if (isAligned && isSafePressure && !isRetroBlocked) {
        chamber.state = AUTOCLAVE_STATES.READY;
        chamber.statusReason = 'Ready — press SPACE or click to sterilize';
      } else if (isAligned && !isSafePressure) {
        chamber.state = AUTOCLAVE_STATES.PRESSURIZING;
        chamber.statusReason = `Adjust pressure to SAFE (${pressureZone})`;
      } else if (arm && arm.isAdjusting) {
        chamber.state = AUTOCLAVE_STATES.ALIGNING;
        chamber.statusReason = 'Aligning epicycle arm';
      } else {
        chamber.state = AUTOCLAVE_STATES.IDLE;
        chamber.statusReason = 'Align epicycle arm to port';
      }
    }
  }
}
