import { CONFIG } from '../config.js';
import { COLORS, withAlpha } from '../utils/colors.js';
import { AUTOCLAVE_STATES } from '../entities/Autoclave.js';
import { PRESSURE_ZONES } from '../systems/PressureSystem.js';
import { SENTRY_STATES } from '../entities/Sentry.js';
import { degToRad } from '../utils/math.js';
import { drawRoundedRect } from '../utils/helpers.js';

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
    drawRoundedRect(ctx, -8, -6, armLength + 8, 16, 6);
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
    const pulse = isAligned ? 0.85 + 0.15 * Math.sin(elapsedTime * 7) : 1;
    ctx.fillStyle = isAligned ? COLORS.safe : COLORS.warn;
    ctx.beginPath();
    ctx.arc(armLength - 2, 0, 7 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.ivory;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }

  renderAutoclave(ctx, autoclave, isSelected, elapsedTime) {
    const { x, y, state, tray } = autoclave;
    const progressRatio = tray.progress / 100;

    let accent = COLORS.brassMid;
    if (state === AUTOCLAVE_STATES.READY) accent = COLORS.safe;
    else if (state === AUTOCLAVE_STATES.STERILIZING) accent = COLORS.celestial;
    else if (state === AUTOCLAVE_STATES.COMPLETED) accent = COLORS.safe;
    else if (state === AUTOCLAVE_STATES.INTERRUPTED) accent = COLORS.warn;
    else if (state === AUTOCLAVE_STATES.FAILED) accent = COLORS.danger;
    else if (state === AUTOCLAVE_STATES.PRESSURIZING) accent = COLORS.warn;

    ctx.save();
    ctx.translate(x, y);

    // Outer glow when ready, sterilizing, or completed
    if (
      state === AUTOCLAVE_STATES.READY ||
      state === AUTOCLAVE_STATES.STERILIZING ||
      state === AUTOCLAVE_STATES.COMPLETED
    ) {
      const pulse = 0.25 + 0.12 * Math.sin(elapsedTime * 5);
      const glow = ctx.createRadialGradient(0, 0, 16, 0, 0, 44);
      glow.addColorStop(0, withAlpha(accent, pulse));
      glow.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass autoclave casing
    const casingGrad = ctx.createLinearGradient(-26, -26, 26, 26);
    casingGrad.addColorStop(0, isSelected ? COLORS.brassBright : COLORS.brassMid);
    casingGrad.addColorStop(0.55, COLORS.bronzeDeep);
    casingGrad.addColorStop(1, COLORS.brassDark);
    ctx.fillStyle = casingGrad;
    ctx.strokeStyle = accent;
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner recessed autoclave viewport
    ctx.fillStyle = '#0d1524';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Sealed tray graphic inside viewport
    ctx.save();
    drawRoundedRect(ctx, -12, -8, 24, 16, 3);
    ctx.fillStyle = tray.sterilized
      ? withAlpha(COLORS.safe, 0.35)
      : state === AUTOCLAVE_STATES.STERILIZING
        ? withAlpha(COLORS.celestial, 0.3)
        : withAlpha(COLORS.ivoryMuted, 0.18);
    ctx.fill();
    ctx.strokeStyle = tray.sterilized ? COLORS.safe : COLORS.brassBright;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Sealed specimen canisters inside tray
    for (const ox of [-6, 0, 6]) {
      ctx.fillStyle = tray.sterilized ? COLORS.safe : COLORS.ivory;
      ctx.fillRect(ox - 1.5, -4, 3, 8);
    }
    ctx.restore();

    // Radial sterilization progress arc around viewport
    if (progressRatio > 0) {
      ctx.strokeStyle = tray.sterilized ? COLORS.safe : COLORS.celestial;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progressRatio);
      ctx.stroke();
    }

    // Status pill badge above chamber
    const badgeText = tray.sterilized
      ? `${tray.id} ✓`
      : `${tray.id} ${Math.round(tray.progress)}%`;
    ctx.font = 'bold 11px Consolas, monospace';
    const textW = ctx.measureText(badgeText).width + 14;
    drawRoundedRect(ctx, -textW / 2, -52, textW, 18, 4);
    ctx.fillStyle = 'rgba(10, 15, 25, 0.9)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = tray.sterilized ? COLORS.safe : COLORS.ivory;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 0, -43);

    // State tag below chamber
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillStyle = accent;
    ctx.fillText(state, 0, 40);

    ctx.restore();
  }

  renderLanePressureColumn(ctx, orrery, pressureLane, isSelected) {
    if (!orrery.active || !pressureLane) {
      return;
    }

    const isLeftLane = orrery.cx < 640;
    const gx = isLeftLane ? orrery.cx - orrery.outerRadius - 72 : orrery.cx + orrery.outerRadius + 24;
    const gy = orrery.cy - 108;
    const gw = 46;
    const gh = 216;

    ctx.save();

    // Brass manifold housing
    drawRoundedRect(ctx, gx, gy, gw, gh, 8);
    ctx.fillStyle = 'rgba(13, 20, 34, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isSelected ? COLORS.brassBright : COLORS.brassDark;
    ctx.lineWidth = isSelected ? 2 : 1.4;
    ctx.stroke();

    const barX = gx + 12;
    const barY = gy + 24;
    const barW = 22;
    const barH = gh - 62;

    // Draw banded regions (bottom = 0, top = 100)
    const yFromVal = (val) => barY + barH * (1 - val / 100);

    // LOW band
    ctx.fillStyle = withAlpha(COLORS.low, 0.25);
    ctx.fillRect(barX, yFromVal(pressureLane.safeMin), barW, yFromVal(0) - yFromVal(pressureLane.safeMin));

    // SAFE band
    ctx.fillStyle = withAlpha(COLORS.safe, 0.32);
    ctx.fillRect(
      barX,
      yFromVal(pressureLane.safeMax),
      barW,
      yFromVal(pressureLane.safeMin) - yFromVal(pressureLane.safeMax)
    );

    // HIGH band
    ctx.fillStyle = withAlpha(COLORS.warn, 0.28);
    ctx.fillRect(
      barX,
      yFromVal(pressureLane.criticalMin),
      barW,
      yFromVal(pressureLane.safeMax) - yFromVal(pressureLane.criticalMin)
    );

    // CRITICAL band
    ctx.fillStyle = withAlpha(COLORS.danger, 0.36);
    ctx.fillRect(barX, yFromVal(100), barW, yFromVal(pressureLane.criticalMin) - yFromVal(100));

    // Current mercury/steam column
    const fillColor =
      pressureLane.zone === PRESSURE_ZONES.SAFE
        ? COLORS.safe
        : pressureLane.zone === PRESSURE_ZONES.HIGH
          ? COLORS.warn
          : pressureLane.zone === PRESSURE_ZONES.CRITICAL
            ? COLORS.danger
            : COLORS.low;

    const topY = yFromVal(pressureLane.value);
    ctx.fillStyle = fillColor;
    ctx.fillRect(barX + 4, topY, barW - 8, yFromVal(0) - topY);

    // Safe band bracket lines
    ctx.strokeStyle = COLORS.safe;
    ctx.lineWidth = 1.6;
    for (const bound of [pressureLane.safeMin, pressureLane.safeMax]) {
      const by = yFromVal(bound);
      ctx.beginPath();
      ctx.moveTo(barX - 3, by);
      ctx.lineTo(barX + barW + 3, by);
      ctx.stroke();
    }

    // Needle pointer
    ctx.fillStyle = COLORS.ivory;
    ctx.beginPath();
    ctx.moveTo(barX - 5, topY);
    ctx.lineTo(barX + 1, topY - 4);
    ctx.lineTo(barX + 1, topY + 4);
    ctx.closePath();
    ctx.fill();

    // Header label
    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 9px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('kPa', gx + gw / 2, gy + 15);

    // Numeric & zone footer
    ctx.fillStyle = COLORS.ivory;
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText(`${Math.round(pressureLane.value)}`, gx + gw / 2, gy + gh - 22);

    ctx.fillStyle = fillColor;
    ctx.font = 'bold 9px Consolas, monospace';
    const shortZone = pressureLane.zone === PRESSURE_ZONES.CRITICAL ? 'CRIT!' : pressureLane.zone;
    ctx.fillText(shortZone, gx + gw / 2, gy + gh - 8);

    // Overpressure breach warning bar if critical
    if (pressureLane.breachProgress > 1) {
      ctx.fillStyle = COLORS.danger;
      ctx.fillRect(gx + 4, gy - 8, (gw - 8) * (pressureLane.breachProgress / 100), 5);
    }

    ctx.restore();
  }

  renderCentralWalkway(ctx, elapsedTime) {
    const { X, Y, WIDTH, HEIGHT, CENTER_X } = CONFIG.WALKWAY;

    ctx.save();

    // Recessed slate bridge floor
    const floorGrad = ctx.createLinearGradient(X, Y, X + WIDTH, Y);
    floorGrad.addColorStop(0, '#1a2232');
    floorGrad.addColorStop(0.5, '#252f42');
    floorGrad.addColorStop(1, '#1a2232');
    drawRoundedRect(ctx, X, Y, WIDTH, HEIGHT, 8);
    ctx.fillStyle = floorGrad;
    ctx.fill();

    // Brass guardrails on left and right edges
    ctx.strokeStyle = COLORS.brassMid;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Grated metallic walkway cross-slats
    ctx.strokeStyle = withAlpha(COLORS.ivoryMuted, 0.14);
    ctx.lineWidth = 1.2;
    for (let py = Y + 22; py < Y + HEIGHT - 12; py += 20) {
      ctx.beginPath();
      ctx.moveTo(X + 10, py);
      ctx.lineTo(X + WIDTH - 10, py);
      ctx.stroke();
    }

    // Center acoustic strip with subtle amber guide rivets
    ctx.strokeStyle = withAlpha(COLORS.brassBright, 0.25);
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(CENTER_X, Y + 18);
    ctx.lineTo(CENTER_X, Y + HEIGHT - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top & bottom walkway cap plates
    for (const capY of [Y + 6, Y + HEIGHT - 20]) {
      ctx.fillStyle = COLORS.bronzeDeep;
      ctx.fillRect(X + 8, capY, WIDTH - 16, 14);
      ctx.strokeStyle = COLORS.brassDark;
      ctx.lineWidth = 1;
      ctx.strokeRect(X + 8, capY, WIDTH - 16, 14);
    }

    // Subtle walkway title plaque
    const glow = 0.55 + 0.15 * Math.sin(elapsedTime * 2);
    ctx.fillStyle = withAlpha(COLORS.brassBright, glow);
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CENTRAL', CENTER_X, Y + 16);
    ctx.fillText('WALKWAY', CENTER_X, Y + HEIGHT - 10);

    ctx.restore();
  }

  renderSentry(ctx, sentry, noiseLevel, elapsedTime) {
    const { x, y, state, awareness, lookAngle, stridePhase } = sentry;

    let stateColor = COLORS.brassBright;
    if (state === SENTRY_STATES.SUSPICIOUS) stateColor = COLORS.warn;
    else if (state === SENTRY_STATES.ALERT || state === SENTRY_STATES.TRIGGERED) {
      stateColor = COLORS.danger;
    }

    ctx.save();
    ctx.translate(x, y);

    // Acoustic listening aura ring (expands with noise and awareness)
    const sensorRadius = 46 + (noiseLevel * 0.85) + (awareness * 0.4);
    const ringAlpha = state === SENTRY_STATES.PATROLLING
      ? 0.1 + (noiseLevel / 100) * 0.16
      : 0.22 + 0.12 * Math.sin(elapsedTime * 8);
    ctx.strokeStyle = withAlpha(stateColor, ringAlpha + 0.12);
    ctx.fillStyle = withAlpha(stateColor, ringAlpha * 0.45);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, sensorRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional acoustic cone
    ctx.save();
    ctx.rotate(lookAngle);
    const coneLen = state === SENTRY_STATES.PATROLLING ? 52 : 76;
    const coneGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, coneLen);
    coneGrad.addColorStop(0, withAlpha(stateColor, 0.34));
    coneGrad.addColorStop(1, withAlpha(stateColor, 0));
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneLen, -0.42, 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Articulated clockwork feet oscillation
    const footOffset = Math.sin(stridePhase) * 4;
    ctx.fillStyle = COLORS.bronzeDeep;
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-10, footOffset, 5, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -footOffset, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Automaton brass carapace body
    const bodyGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 19);
    bodyGrad.addColorStop(0, COLORS.brassBright);
    bodyGrad.addColorStop(0.55, COLORS.copper);
    bodyGrad.addColorStop(1, COLORS.bronzeDeep);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stateColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Acoustic brass ear-horns on sides
    ctx.save();
    ctx.rotate(lookAngle);
    ctx.fillStyle = COLORS.brassBright;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(19, -15);
    ctx.lineTo(19, -6);
    ctx.closePath();
    ctx.moveTo(10, 10);
    ctx.lineTo(19, 15);
    ctx.lineTo(19, 6);
    ctx.closePath();
    ctx.fill();

    // Glowing ocular visor lens
    ctx.fillStyle = state === SENTRY_STATES.PATROLLING ? COLORS.celestial : stateColor;
    ctx.beginPath();
    ctx.arc(8, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Awareness progress arc around chassis
    if (awareness > 2) {
      ctx.strokeStyle = stateColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * awareness) / 100);
      ctx.stroke();
    }

    // Status symbol above sentry
    if (state !== SENTRY_STATES.PATROLLING) {
      const symbol = state === SENTRY_STATES.SUSPICIOUS ? '?' : '!';
      ctx.fillStyle = stateColor;
      ctx.font = 'bold 16px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(symbol, 0, -28);
    }

    ctx.restore();
  }
}
