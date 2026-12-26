import { normalizeDegrees, polarToCartesian } from '../utils/math.js';

/**
 * Manages the rotating brass celestial orrery rings and planetary bodies for each lane.
 */
export class OrrerySystem {
  constructor() {
    this.orreries = [];
  }

  configure(laneConfigs) {
    this.orreries = laneConfigs.map((lane) => ({
      id: lane.id,
      label: lane.label,
      cx: lane.cx,
      cy: lane.cy,
      outerRadius: lane.outerRadius ?? 172,
      midRadius: lane.midRadius ?? 132,
      innerRadius: lane.innerRadius ?? 82,
      planetAngle: normalizeDegrees(lane.initialPlanetAngle ?? 180),
      planetSpeed: lane.planetSpeed ?? 22,
      secondaryAngle: normalizeDegrees((lane.initialPlanetAngle ?? 180) + 140),
      secondarySpeed: lane.secondarySpeed ?? -14,
      direction: 1, // +1 prograde, -1 retrograde
      active: lane.active !== false,
    }));
  }

  update(dt, globalDirection = 1, speedMultiplier = 1) {
    for (const orrery of this.orreries) {
      if (!orrery.active) {
        continue;
      }
      orrery.direction = globalDirection;
      orrery.planetAngle = normalizeDegrees(
        orrery.planetAngle + orrery.planetSpeed * globalDirection * speedMultiplier * dt
      );
      orrery.secondaryAngle = normalizeDegrees(
        orrery.secondaryAngle + orrery.secondarySpeed * globalDirection * dt
      );
    }
  }

  getById(id) {
    return this.orreries.find((o) => o.id === id) || null;
  }

  getPlanetPosition(orrery) {
    return polarToCartesian(orrery.cx, orrery.cy, orrery.midRadius, orrery.planetAngle);
  }
}
