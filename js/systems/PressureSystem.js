import { clamp } from '../utils/math.js';
import { AUTOCLAVE_STATES } from '../entities/Autoclave.js';

export const PRESSURE_ZONES = Object.freeze({
  LOW: 'LOW',
  SAFE: 'SAFE',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
});

/**
 * Manages per-lane autoclave pressure, safe bands, natural drift, and critical overpressure risk.
 */
export class PressureSystem {
  constructor() {
    this.lanes = new Map();
  }

  configure(laneConfigs) {
    this.lanes.clear();
    for (const lane of laneConfigs) {
      if (lane.active === false) {
        continue;
      }
      this.lanes.set(lane.id, {
        laneId: lane.id,
        value: lane.initialPressure ?? 24,
        min: 0,
        max: 100,
        safeMin: lane.safePressureMin ?? 36,
        safeMax: lane.safePressureMax ?? 68,
        criticalMin: lane.criticalPressureMin ?? 86,
        adjustRate: lane.pressureAdjustRate ?? 34,
        idleDecayRate: lane.pressureIdleDecay ?? 1.4,
        sterilizeRiseRate: lane.pressureSterilizeRise ?? 3.8,
        breachProgress: 0, // 0..100, triggers critical failure at 100
        breachFillRate: lane.breachFillRate ?? 28,
        breachDecayRate: lane.breachDecayRate ?? 22,
        isAdjusting: false,
        adjustDirection: 0,
        zone: PRESSURE_ZONES.LOW,
      });
    }

    for (const lane of this.lanes.values()) {
      lane.zone = this._classify(lane);
    }
  }

  getLane(laneId) {
    return this.lanes.get(laneId) || null;
  }

  getAll() {
    return Array.from(this.lanes.values());
  }

  getZone(laneId) {
    const lane = this.lanes.get(laneId);
    return lane ? lane.zone : PRESSURE_ZONES.LOW;
  }

  isSafe(laneId) {
    return this.getZone(laneId) === PRESSURE_ZONES.SAFE;
  }

  _classify(lane) {
    if (lane.value >= lane.criticalMin) {
      return PRESSURE_ZONES.CRITICAL;
    }
    if (lane.value > lane.safeMax) {
      return PRESSURE_ZONES.HIGH;
    }
    if (lane.value >= lane.safeMin) {
      return PRESSURE_ZONES.SAFE;
    }
    return PRESSURE_ZONES.LOW;
  }

  update(dt, selectedLaneId, pressureInputDir, autoclaveSystem) {
    let anyAdjusting = false;
    let adjustingLaneId = null;
    let breachedLaneId = null;

    for (const lane of this.lanes.values()) {
      const chamber = autoclaveSystem.getByLaneId(lane.laneId);
      const isCompleted = Boolean(chamber && chamber.tray.sterilized);
      const isSterilizing = Boolean(chamber && chamber.state === AUTOCLAVE_STATES.STERILIZING);

      if (isCompleted) {
        // Safely vent down toward nominal resting pressure once sterilized
        lane.isAdjusting = false;
        lane.adjustDirection = 0;
        const targetRest = (lane.safeMin + lane.safeMax) * 0.5;
        if (Math.abs(lane.value - targetRest) > 0.5) {
          lane.value += Math.sign(targetRest - lane.value) * 12 * dt;
        }
        lane.breachProgress = Math.max(0, lane.breachProgress - lane.breachDecayRate * dt);
        lane.zone = this._classify(lane);
        continue;
      }

      const isSelected = lane.laneId === selectedLaneId;
      const dir = isSelected ? pressureInputDir : 0;

      lane.isAdjusting = dir !== 0;
      lane.adjustDirection = dir;

      if (dir !== 0) {
        anyAdjusting = true;
        adjustingLaneId = lane.laneId;
        lane.value = clamp(lane.value + dir * lane.adjustRate * dt, lane.min, lane.max);
      } else if (isSterilizing) {
        // Active steam sterilization gently builds pressure inside the chamber
        lane.value = clamp(lane.value + lane.sterilizeRiseRate * dt, lane.min, lane.max);
      } else if (lane.value > 18) {
        lane.value = clamp(lane.value - lane.idleDecayRate * dt, lane.min, lane.max);
      }

      lane.zone = this._classify(lane);

      if (lane.zone === PRESSURE_ZONES.CRITICAL) {
        lane.breachProgress = clamp(lane.breachProgress + lane.breachFillRate * dt, 0, 100);
        if (lane.breachProgress >= 100) {
          breachedLaneId = lane.laneId;
          if (chamber) {
            chamber.state = AUTOCLAVE_STATES.FAILED;
            chamber.engaged = false;
          }
        }
      } else {
        lane.breachProgress = clamp(lane.breachProgress - lane.breachDecayRate * dt, 0, 100);
      }
    }

    return { anyAdjusting, adjustingLaneId, breachedLaneId };
  }
}
