import { COLORS, withAlpha } from '../utils/colors.js';
import { degToRad, polarToCartesian } from '../utils/math.js';

/**
 * Renders brass celestial orrery housings, engraved rings, planetary arms, and standby bays.
 */
export class OrreryRenderer {
  constructor() {
    // Precompute 24 graduation tick unit vectors to avoid trig calls per frame per lane
    this.tickVectors = [];
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = degToRad(deg - 90);
      this.tickVectors.push({
        cos: Math.cos(rad),
        sin: Math.sin(rad),
        major: deg % 45 === 0,
      });
    }
  }

  render(ctx, orreries, selectedLaneId, elapsedTime, retrogradeState = null) {
    for (const orrery of orreries) {
      if (!orrery.active) {
        this._renderStandbyBay(ctx, orrery);
        continue;
      }
      const isSelected = orrery.id === selectedLaneId;
      this._renderActiveOrrery(ctx, orrery, isSelected, elapsedTime, retrogradeState);
    }
  }

  _renderStandbyBay(ctx, orrery) {
    const { cx, cy, outerRadius } = orrery;
    ctx.save();

    // Recessed dormant brass housing
    ctx.fillStyle = withAlpha(COLORS.bgCharcoal, 0.55);
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = withAlpha(COLORS.brassDark, 0.45);
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius - 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = withAlpha(COLORS.brassDark, 0.3);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = withAlpha(COLORS.brassMid, 0.72);
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EAST WING RESERVE BAY', cx, cy - 14);

    ctx.fillStyle = withAlpha(COLORS.ivoryMuted, 0.55);
    ctx.font = '12px Consolas, monospace';
    ctx.fillText('OFFLINE DURING CALIBRATION', cx, cy + 10);
    ctx.fillText('UNLOCKS IN LEVEL 2', cx, cy + 28);

    ctx.restore();
  }

  _renderActiveOrrery(ctx, orrery, isSelected, elapsedTime, retrogradeState) {
    const { cx, cy, outerRadius, midRadius, innerRadius } = orrery;
    const isRetrograde = retrogradeState?.phase === 'RETROGRADE';
    const isWarning = retrogradeState?.phase === 'WARNING';

    ctx.save();

    // Selection halo around active lane
    if (isSelected) {
      const pulse = 0.22 + 0.08 * Math.sin(elapsedTime * 4);
      const haloGrad = ctx.createRadialGradient(cx, cy, outerRadius - 12, cx, cy, outerRadius + 24);
      haloGrad.addColorStop(0, withAlpha(COLORS.brassBright, pulse));
      haloGrad.addColorStop(1, withAlpha(COLORS.brassBright, 0));
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius + 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Recessed obsidian dial plate
    const plateGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, outerRadius);
    plateGrad.addColorStop(0, '#1a2740');
    plateGrad.addColorStop(0.7, '#111a2b');
    plateGrad.addColorStop(1, '#0b101c');
    ctx.fillStyle = plateGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fill();

    // Outer burnished brass bezel
    const bezelGrad = ctx.createLinearGradient(cx - outerRadius, cy - outerRadius, cx + outerRadius, cy + outerRadius);
    bezelGrad.addColorStop(0, isSelected ? COLORS.brassBright : COLORS.brassMid);
    bezelGrad.addColorStop(0.5, COLORS.brassDark);
    bezelGrad.addColorStop(1, isSelected ? COLORS.brassBright : COLORS.brassMid);
    ctx.strokeStyle = bezelGrad;
    ctx.lineWidth = isSelected ? 7 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick graduations (precomputed unit vectors)
    ctx.save();
    ctx.translate(cx, cy);
    for (const tick of this.tickVectors) {
      const r0 = outerRadius - (tick.major ? 14 : 9);
      const r1 = outerRadius - 3;
      ctx.strokeStyle = tick.major
        ? withAlpha(COLORS.brassBright, 0.7)
        : withAlpha(COLORS.brassMid, 0.35);
      ctx.lineWidth = tick.major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(tick.cos * r0, tick.sin * r0);
      ctx.lineTo(tick.cos * r1, tick.sin * r1);
      ctx.stroke();
    }
    ctx.restore();

    // Middle planetary orbital track
    ctx.strokeStyle = isRetrograde
      ? withAlpha(COLORS.warn, 0.72)
      : isWarning
        ? withAlpha(COLORS.amberWarn || COLORS.warn, 0.55)
        : withAlpha(COLORS.celestial, 0.42);
    ctx.lineWidth = 2.4;
    ctx.setLineDash(isRetrograde ? [10, 6] : []);
    ctx.beginPath();
    ctx.arc(cx, cy, midRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Inner copper ring
    ctx.strokeStyle = withAlpha(COLORS.copper, 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary decorative inner moonlet
    const moonPos = polarToCartesian(cx, cy, innerRadius, orrery.secondaryAngle);
    ctx.fillStyle = COLORS.copperBright;
    ctx.beginPath();
    ctx.arc(moonPos.x, moonPos.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Retrograde planetary arm and brass planetary sphere
    const planetPos = polarToCartesian(cx, cy, midRadius, orrery.planetAngle);

    // Direction arc tail behind planet
    const tailDir = orrery.direction >= 0 ? -1 : 1;
    const startRad = degToRad(orrery.planetAngle - 90);
    const endRad = degToRad(orrery.planetAngle + tailDir * 32 - 90);
    ctx.strokeStyle = isRetrograde ? COLORS.warn : COLORS.celestial;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, midRadius, startRad, endRad, tailDir < 0);
    ctx.stroke();

    // Mechanical spoke from hub to planetary body
    ctx.strokeStyle = isRetrograde
      ? withAlpha(COLORS.warn, 0.8)
      : withAlpha(COLORS.brassMid, 0.75);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(planetPos.x, planetPos.y);
    ctx.stroke();

    // Planetary body (brass + celestial core)
    const isTransitBlocked = Boolean(retrogradeState?.blockedByLane?.get(orrery.id));
    if (isRetrograde || isWarning) {
      const auraRadius = isTransitBlocked ? 28 : 21;
      const auraAlpha = isTransitBlocked
        ? 0.42 + 0.18 * Math.sin(elapsedTime * 10)
        : 0.24 + 0.1 * Math.sin(elapsedTime * 6);
      ctx.fillStyle = withAlpha(isTransitBlocked ? COLORS.danger : COLORS.warn, auraAlpha);
      ctx.beginPath();
      ctx.arc(planetPos.x, planetPos.y, auraRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    const pGrad = ctx.createRadialGradient(
      planetPos.x - 3,
      planetPos.y - 3,
      2,
      planetPos.x,
      planetPos.y,
      14
    );
    pGrad.addColorStop(0, isRetrograde ? '#ffd796' : '#c7f1ff');
    pGrad.addColorStop(0.55, isRetrograde ? COLORS.warn : COLORS.celestial);
    pGrad.addColorStop(1, COLORS.bronzeDeep);
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(planetPos.x, planetPos.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isTransitBlocked ? COLORS.danger : COLORS.brassBright;
    ctx.lineWidth = isTransitBlocked ? 2.5 : 2;
    ctx.stroke();

    // Direction indicator glyph near planet
    ctx.fillStyle = isRetrograde ? COLORS.warn : COLORS.celestial;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(isRetrograde ? '↺' : '↻', planetPos.x, planetPos.y + 4);

    // Central brass hub spindle
    const hubGrad = ctx.createRadialGradient(cx - 5, cy - 5, 3, cx, cy, 24);
    hubGrad.addColorStop(0, COLORS.brassBright);
    hubGrad.addColorStop(0.6, COLORS.brassMid);
    hubGrad.addColorStop(1, COLORS.bronzeDeep);
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.ivory;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Lane nameplate below the ring
    ctx.fillStyle = isSelected ? COLORS.brassBright : COLORS.ivoryMuted;
    ctx.font = 'bold 13px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      isSelected ? `▶ ${orrery.label} (ACTIVE)` : orrery.label,
      cx,
      cy + outerRadius + 24
    );

    ctx.restore();
  }
}
