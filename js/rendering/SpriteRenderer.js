import { COLORS, withAlpha } from '../utils/colors.js';
import { degToRad } from '../utils/math.js';

/**
 * Custom programmatic Canvas 2D sprite renderer for epicycle arms,
 * autoclave chambers, sealed trays, and clockwork sentries.
 */
export class SpriteRenderer {
  renderEpicycleArm(ctx, arm, isSelected, elapsedTime) {
    const { cx, cy, armLength, angle, targetAngle, alignmentTolerance, isAligned } = arm;

    ctx.save();

    // Target alignment tolerance arc on outer ring
    const startRad = degToRad(targetAngle - alignmentTolerance - 90);
    const endRad = degToRad(targetAngle + alignmentTolerance - 90);
    ctx.strokeStyle = isAligned
      ? COLORS.safe
      : isSelected
        ? withAlpha(COLORS.brassBright, 0.85)
        : withAlpha(COLORS.brassMid, 0.5);
    ctx.lineWidth = isAligned ? 8 : 6;
    ctx.beginPath();
    ctx.arc(cx, cy, armLength + 12, startRad, endRad);
    ctx.stroke();

    // Alignment guide line from center toward target
    const targetRad = degToRad(targetAngle - 90);
    ctx.strokeStyle = isAligned
      ? withAlpha(COLORS.safe, 0.45)
      : withAlpha(COLORS.brassBright, 0.2);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(targetRad) * (armLength + 12),
      cy + Math.sin(targetRad) * (armLength + 12)
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Articulated brass epicycle arm body
    const armRad = degToRad(angle - 90);
    ctx.translate(cx, cy);
    ctx.rotate(armRad);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.roundRect(-8, -6, armLength + 8, 16, 6);
    ctx.fill();

    // Main brass strut
    const strutGrad = ctx.createLinearGradient(0, -8, 0, 8);
    strutGrad.addColorStop(0, isSelected ? COLORS.brassBright : COLORS.brassMid);
    strutGrad.addColorStop(0.5, COLORS.brassMid);
    strutGrad.addColorStop(1, COLORS.bronzeDeep);
    ctx.fillStyle = strutGrad;
    ctx.strokeStyle = isAligned ? COLORS.safe : COLORS.ivory;
    ctx.lineWidth = isAligned ? 2 : 1.1;

    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(armLength - 18, -5);
    ctx.lineTo(armLength, 0);
    ctx.lineTo(armLength - 18, 5);
    ctx.lineTo(-14, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Counterweight on opposite end
    ctx.fillStyle = COLORS.copper;
    ctx.beginPath();
    ctx.arc(-16, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.brassBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mid-arm epicycle planetary gear assembly
    const elbowX = armLength * 0.56;
    ctx.save();
    ctx.translate(elbowX, 0);
    ctx.rotate(degToRad(arm.epicycleSpin));
    ctx.fillStyle = COLORS.bgNavy;
    ctx.strokeStyle = isAligned ? COLORS.safe : COLORS.brassBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.restore();

    // Coupling nozzle at tip
    const pulse = isAligned ? 0.8 + 0.2 * Math.sin(elapsedTime * 7) : 1;
    ctx.fillStyle = isAligned ? COLORS.safe : COLORS.amberWarn || COLORS.warn;
    ctx.beginPath();
    ctx.arc(armLength - 2, 0, 7 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.ivory;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }
}
