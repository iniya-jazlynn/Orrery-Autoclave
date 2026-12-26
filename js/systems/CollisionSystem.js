import { distanceSquared } from '../utils/math.js';
import { CONFIG } from '../config.js';

/**
 * Geometric collision detection, proximity checks, and clickable interaction zones.
 */
export class CollisionSystem {
  pointInCircle(px, py, cx, cy, radius) {
    return distanceSquared(px, py, cx, cy) <= radius * radius;
  }

  pointInRect(px, py, rect) {
    return (
      px >= rect.x &&
      px <= rect.x + rect.width &&
      py >= rect.y &&
      py <= rect.y + rect.height
    );
  }

  circlesIntersect(ax, ay, ar, bx, by, br) {
    const sumR = ar + br;
    return distanceSquared(ax, ay, bx, by) <= sumR * sumR;
  }

  aabbIntersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  /**
   * Check whether a pointer click hits a registered UI control zone.
   */
  hitTestZones(px, py, zones) {
    for (let i = zones.length - 1; i >= 0; i -= 1) {
      const zone = zones[i];
      if (!zone.disabled && this.pointInRect(px, py, zone)) {
        return zone;
      }
    }
    return null;
  }

  /**
   * Check whether a pointer hits an autoclave chamber sprite directly.
   */
  hitTestAutoclaves(px, py, autoclaves) {
    for (const chamber of autoclaves) {
      if (this.pointInCircle(px, py, chamber.x, chamber.y, chamber.hitRadius)) {
        return chamber;
      }
    }
    return null;
  }

  /**
   * Check whether a pointer hits an active orrery assembly.
   */
  hitTestOrreries(px, py, orreries) {
    for (const orrery of orreries) {
      if (!orrery.active) {
        continue;
      }
      if (this.pointInCircle(px, py, orrery.cx, orrery.cy, orrery.outerRadius + 10)) {
        return orrery;
      }
    }
    return null;
  }

  /**
   * Detect sprite-level circle collision between each lane's planetary sphere
   * and its epicycle arm coupling tip or autoclave port.
   */
  detectPlanetaryArmCollisions(orrerySystem, armSystem) {
    const collidingLaneIds = new Set();

    for (const orrery of orrerySystem.orreries) {
      if (!orrery.active) {
        continue;
      }
      const arm = armSystem.getArm(orrery.id);
      if (!arm) {
        continue;
      }

      const planetPos = orrerySystem.getPlanetPosition(orrery);
      const armTip = arm.getTipPosition();
      const armElbow = arm.getElbowPosition();

      const hitTip = this.circlesIntersect(planetPos.x, planetPos.y, 15, armTip.x, armTip.y, 14);
      const hitElbow = this.circlesIntersect(
        planetPos.x,
        planetPos.y,
        14,
        armElbow.x,
        armElbow.y,
        15
      );

      if (hitTip || hitElbow) {
        collidingLaneIds.add(orrery.id);
      }
    }

    return collidingLaneIds;
  }

  /**
   * Enforce central walkway containment and evaluate acoustic proximity overlaps.
   */
  evaluateSentryProximity(sentries, soundOrigin, noiseLevel) {
    const walkway = CONFIG.WALKWAY;
    const withinHearing = [];

    for (const sentry of sentries) {
      // Keep sentry sprite strictly within walkway horizontal bounds
      sentry.x = Math.max(
        walkway.X + sentry.radius + 6,
        Math.min(walkway.X + walkway.WIDTH - sentry.radius - 6, sentry.x)
      );

      if (soundOrigin && noiseLevel > 15) {
        const effectiveRadius = sentry.hearingRadius * (0.65 + (noiseLevel / 100) * 0.55);
        if (this.pointInCircle(soundOrigin.x, soundOrigin.y, sentry.x, sentry.y, effectiveRadius)) {
          withinHearing.push(sentry.id);
        }
      }
    }

    return withinHearing;
  }
}
