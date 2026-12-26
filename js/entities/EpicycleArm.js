import { angularDistance, normalizeDegrees, polarToCartesian, shortestAngleDelta } from '../utils/math.js';

/**
 * Epicycle arm entity mounted on an orrery hub that aligns with an autoclave port.
 */
export class EpicycleArm {
  constructor(config) {
    this.laneId = config.id;
    this.cx = config.cx;
    this.cy = config.cy;
    this.armLength = config.armLength ?? 154;
    this.angle = normalizeDegrees(config.initialArmAngle ?? 135);
    this.targetAngle = normalizeDegrees(config.targetAngle ?? 315);
    this.alignmentTolerance = config.alignmentTolerance ?? 14;
    this.controlSpeed = config.armControlSpeed ?? 78; // deg/sec
    this.driftSpeed = config.armDriftSpeed ?? 3.5; // deg/sec orbital pull
    this.epicycleSpin = 0;

    this.isAdjusting = false;
    this.adjustDirection = 0;
    this.angularError = angularDistance(this.angle, this.targetAngle);
    this.signedDelta = shortestAngleDelta(this.angle, this.targetAngle);
    this.isAligned = this.angularError <= this.alignmentTolerance;
    this.locked = false;
  }

  applyRotation(deltaDegrees) {
    this.angle = normalizeDegrees(this.angle + deltaDegrees);
    this.epicycleSpin = normalizeDegrees(this.epicycleSpin + deltaDegrees * 2.4);
    this.recalculateAlignment();
  }

  recalculateAlignment() {
    this.signedDelta = shortestAngleDelta(this.angle, this.targetAngle);
    this.angularError = Math.abs(this.signedDelta);
    this.isAligned = this.angularError <= this.alignmentTolerance;
  }

  getTipPosition() {
    return polarToCartesian(this.cx, this.cy, this.armLength, this.angle);
  }

  getElbowPosition() {
    return polarToCartesian(this.cx, this.cy, this.armLength * 0.56, this.angle);
  }

  getTargetPosition() {
    return polarToCartesian(this.cx, this.cy, this.armLength + 16, this.targetAngle);
  }
}
