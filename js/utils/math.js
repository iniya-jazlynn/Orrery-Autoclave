/**
 * Mathematical utilities for orbital angles, interpolation, and geometry.
 */

export const TWO_PI = Math.PI * 2;
export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(start, end, t) {
  return start + (end - start) * clamp(t, 0, 1);
}

/**
 * Normalize an angle in degrees into [0, 360).
 */
export function normalizeDegrees(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Shortest signed angular difference from `fromDeg` to `toDeg` in (-180, 180].
 */
export function shortestAngleDelta(fromDeg, toDeg) {
  const diff = ((toDeg - fromDeg + 540) % 360) - 180;
  return diff;
}

/**
 * Absolute angular distance between two angles in degrees [0, 180].
 */
export function angularDistance(aDeg, bDeg) {
  return Math.abs(shortestAngleDelta(aDeg, bDeg));
}

export function degToRad(deg) {
  return deg * DEG_TO_RAD;
}

export function radToDeg(rad) {
  return rad * RAD_TO_DEG;
}

export function distanceSquared(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = degToRad(angleDeg - 90);
  return {
    x: cx + Math.cos(rad) * radius,
    y: cy + Math.sin(rad) * radius,
  };
}
