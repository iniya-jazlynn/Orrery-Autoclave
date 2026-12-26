import { CONFIG } from '../config.js';
import { COLORS, withAlpha } from '../utils/colors.js';
import { drawRoundedRect, formatAngle, formatTime } from '../utils/helpers.js';
import { PRESSURE_ZONES } from '../systems/PressureSystem.js';
import { ORBIT_PHASES } from '../systems/RetrogradeSystem.js';
import { SENTRY_STATES } from '../entities/Sentry.js';
import { AUTOCLAVE_STATES } from '../entities/Autoclave.js';

/**
 * Renders the top telemetry HUD, bottom interactive mechanical control deck,
 * and floating status notifications, while outputting clickable hit zones.
 */
export class HUDRenderer {
  buildZones(model, callbacks) {
    const zones = [];

    // Top-right HUD utility buttons
    zones.push(
      {
        id: 'hud-mute',
        x: 1030,
        y: 17,
        width: 72,
        height: 38,
        label: model.muted ? 'MUTE' : 'SFX',
        sub: '[M]',
        onClick: callbacks.onToggleMute,
      },
      {
        id: 'hud-pause',
        x: 1110,
        y: 17,
        width: 76,
        height: 38,
        label: 'PAUSE',
        sub: '[P]',
        onClick: callbacks.onPause,
      },
      {
        id: 'hud-restart',
        x: 1194,
        y: 17,
        width: 72,
        height: 38,
        label: 'RESET',
        sub: '[R]',
        onClick: callbacks.onRestart,
      }
    );

    // Bottom Control Deck interactive buttons
    const deckY = CONFIG.DECK_TOP + 18;

    // Switch lane button (only active when 2+ lanes)
    zones.push({
      id: 'deck-switch',
      x: 24,
      y: deckY + 34,
      width: 190,
      height: 38,
      label: model.totalTargets > 1 ? 'SWITCH LANE [TAB]' : 'SINGLE LANE ACTIVE',
      disabled: model.totalTargets <= 1,
      onClick: callbacks.onSwitchLane,
    });

    // Epicycle arm CCW / CW hold buttons
    zones.push(
      {
        id: 'deck-arm-ccw',
        x: 248,
        y: deckY + 28,
        width: 72,
        height: 44,
        label: '◀ A',
        holdAction: 'arm_ccw',
      },
      {
        id: 'deck-arm-cw',
        x: 422,
        y: deckY + 28,
        width: 72,
        height: 44,
        label: 'D ▶',
        holdAction: 'arm_cw',
      }
    );

    // Pressure Vent / Pump hold buttons
    zones.push(
      {
        id: 'deck-press-down',
        x: 526,
        y: deckY + 28,
        width: 70,
        height: 44,
        label: '▼ S',
        holdAction: 'pressure_down',
      },
      {
        id: 'deck-press-up',
        x: 846,
        y: deckY + 28,
        width: 70,
        height: 44,
        label: 'W ▲',
        holdAction: 'pressure_up',
      }
    );

    // Autoclave engage button
    zones.push({
      id: 'deck-engage',
      x: 948,
      y: deckY + 14,
      width: 306,
      height: 58,
      label: 'ENGAGE',
      onClick: callbacks.onToggleSterilize,
    });

    return zones;
  }

  render(ctx, model, zones, pointer) {
    this._renderTopBar(ctx, model, zones, pointer);
    this._renderBottomDeck(ctx, model, zones, pointer);
    this._renderNotification(ctx, model.notification);
  }

  _renderTopBar(ctx, model, zones, pointer) {
    const w = CONFIG.LOGICAL_WIDTH;
    const h = CONFIG.HUD_HEIGHT;

    ctx.save();

    // Brass-trimmed header panel
    const barGrad = ctx.createLinearGradient(0, 0, 0, h);
    barGrad.addColorStop(0, '#182236');
    barGrad.addColorStop(1, '#0e1524');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = withAlpha(COLORS.brassMid, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w, h);
    ctx.stroke();

    // 1. Level & Objective Block (left)
    drawRoundedRect(ctx, 16, 12, 344, 50, 6);
    ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(COLORS.brassMid, 0.45);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LVL ${model.levelNumber} • ${model.levelTitle}`, 28, 31);

    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(model.objectiveShort, 28, 50);

    // Tray counter & timer pill
    drawRoundedRect(ctx, 370, 12, 140, 50, 6);
    ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = model.completedTargets === model.totalTargets
      ? COLORS.safe
      : withAlpha(COLORS.brassMid, 0.45);
    ctx.stroke();

    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillText('SEALED TRAYS', 382, 29);

    ctx.fillStyle = model.completedTargets === model.totalTargets ? COLORS.safe : COLORS.brassBright;
    ctx.font = 'bold 17px Consolas, monospace';
    ctx.fillText(`${model.completedTargets}/${model.totalTargets}`, 382, 51);

    const hasLimit = typeof model.timeRemaining === 'number';
    const timeText = hasLimit ? formatTime(model.timeRemaining) : formatTime(model.levelTime);
    ctx.fillStyle = hasLimit && model.timeRemaining <= 25 ? COLORS.danger : COLORS.ivoryMuted;
    ctx.font = hasLimit ? 'bold 12px Consolas, monospace' : '12px Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(hasLimit ? `⏱ ${timeText}` : timeText, 500, 50);

    // 2. Orbital / Retrograde Phase Dial (center-left)
    const retro = model.retrograde;
    let phaseColor = COLORS.celestial;
    let phaseLabel = 'PROGRADE ↻';
    if (retro.phase === ORBIT_PHASES.CALIBRATION) {
      phaseColor = COLORS.safe;
      phaseLabel = 'CALIBRATION';
    } else if (retro.phase === ORBIT_PHASES.WARNING) {
      phaseColor = COLORS.warn;
      phaseLabel = 'RETRO SOON!';
    } else if (retro.phase === ORBIT_PHASES.RETROGRADE) {
      phaseColor = COLORS.warn;
      phaseLabel = 'RETROGRADE ↺';
    }

    drawRoundedRect(ctx, 520, 12, 214, 50, 6);
    ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(phaseColor, 0.65);
    ctx.stroke();

    // Mini circular countdown arc
    const dialX = 547;
    const dialY = 37;
    ctx.strokeStyle = withAlpha(COLORS.slate, 0.45);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dialX, dialY, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = phaseColor;
    ctx.beginPath();
    ctx.arc(
      dialX,
      dialY,
      15,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * (1 - retro.phaseProgress)
    );
    ctx.stroke();

    ctx.fillStyle = phaseColor;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(retro.timeRemaining)}s`, dialX, dialY + 4);

    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillText('ORBITAL CYCLE', 572, 29);

    ctx.fillStyle = phaseColor;
    ctx.font = 'bold 13px Consolas, monospace';
    ctx.fillText(phaseLabel, 572, 49);

    // 3. Acoustic Noise & Sentry Awareness Meter (center-right)
    const sentryColor =
      model.sentryState === SENTRY_STATES.ALERT || model.sentryState === SENTRY_STATES.TRIGGERED
        ? COLORS.danger
        : model.sentryState === SENTRY_STATES.SUSPICIOUS
          ? COLORS.warn
          : COLORS.safe;

    drawRoundedRect(ctx, 744, 12, 274, 50, 6);
    ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(sentryColor, 0.55);
    ctx.stroke();

    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`NOISE: ${model.noiseBand}`, 756, 28);

    ctx.fillStyle = sentryColor;
    ctx.textAlign = 'right';
    ctx.fillText(`SENTRY: ${model.sentryState}`, 1006, 28);

    // Noise bar
    const barX = 756;
    const barY = 36;
    const barW = 250;
    const barH = 14;
    drawRoundedRect(ctx, barX, barY, barW, barH, 4);
    ctx.fillStyle = '#090e17';
    ctx.fill();

    const noiseColor =
      model.noiseLevel >= 75
        ? COLORS.danger
        : model.noiseLevel >= 48
          ? COLORS.warn
          : model.noiseLevel >= 24
            ? COLORS.brassBright
            : COLORS.safe;
    if (model.noiseLevel > 0.5) {
      drawRoundedRect(ctx, barX, barY, (barW * model.noiseLevel) / 100, barH, 4);
      ctx.fillStyle = noiseColor;
      ctx.fill();
    }

    // Sentry awareness marker tick on noise bar
    if (model.sentryAwareness > 1) {
      const markerX = barX + (barW * model.sentryAwareness) / 100;
      ctx.strokeStyle = COLORS.ivory;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(markerX, barY - 2);
      ctx.lineTo(markerX, barY + barH + 2);
      ctx.stroke();
    }

    // 4. Utility buttons (top-right)
    for (const zone of zones) {
      if (!zone.id.startsWith('hud-')) continue;
      this._renderButton(ctx, zone, pointer, false);
    }

    ctx.restore();
  }

  _renderBottomDeck(ctx, model, zones, pointer) {
    const w = CONFIG.LOGICAL_WIDTH;
    const top = CONFIG.DECK_TOP;
    const h = CONFIG.LOGICAL_HEIGHT - top;

    ctx.save();

    // Console deck background
    const deckGrad = ctx.createLinearGradient(0, top, 0, top + h);
    deckGrad.addColorStop(0, '#192131');
    deckGrad.addColorStop(1, '#0d121d');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, top, w, h);

    ctx.strokeStyle = withAlpha(COLORS.brassMid, 0.72);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(w, top);
    ctx.stroke();

    const chamber = model.selectedChamber;
    const arm = model.selectedArm;
    const pressure = model.selectedPressure;

    // Section 1: Target Selector
    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ACTIVE AUTOCLAVE LANE', 24, top + 24);
    ctx.fillStyle = COLORS.ivory;
    ctx.font = 'bold 14px "Segoe UI", sans-serif';
    ctx.fillText(chamber ? `${chamber.label} (${chamber.tray.id})` : 'NONE', 24, top + 43);

    // Section 2: Epicycle Arm Trim
    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.fillText('EPICYCLE ARM ALIGNMENT', 248, top + 24);

    if (arm) {
      const alignColor = arm.isAligned ? COLORS.safe : COLORS.warn;
      ctx.textAlign = 'center';
      ctx.fillStyle = alignColor;
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.fillText(arm.isAligned ? 'ALIGNED' : `OFF ${Math.round(arm.angularError)}°`, 371, top + 64);

      ctx.fillStyle = COLORS.ivoryMuted;
      ctx.font = '11px Consolas, monospace';
      ctx.fillText(`${formatAngle(arm.angle)} / ${formatAngle(arm.targetAngle)}`, 371, top + 82);
    }

    // Section 3: Safe-Band Pressure Manifold Gauge
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.fillText('PRESSURE MANIFOLD (SAFE BAND)', 526, top + 24);

    if (pressure) {
      const gx = 604;
      const gy = top + 48;
      const gw = 234;
      const gh = 26;

      // Segmented bar regions
      const xAt = (v) => gx + (gw * v) / 100;
      ctx.fillStyle = withAlpha(COLORS.low, 0.35);
      ctx.fillRect(xAt(0), gy, xAt(pressure.safeMin) - xAt(0), gh);

      ctx.fillStyle = withAlpha(COLORS.safe, 0.38);
      ctx.fillRect(xAt(pressure.safeMin), gy, xAt(pressure.safeMax) - xAt(pressure.safeMin), gh);

      ctx.fillStyle = withAlpha(COLORS.warn, 0.35);
      ctx.fillRect(xAt(pressure.safeMax), gy, xAt(pressure.criticalMin) - xAt(pressure.safeMax), gh);

      ctx.fillStyle = withAlpha(COLORS.danger, 0.45);
      ctx.fillRect(xAt(pressure.criticalMin), gy, xAt(100) - xAt(pressure.criticalMin), gh);

      ctx.strokeStyle = COLORS.brassMid;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(gx, gy, gw, gh);

      // Region text labels inside gauge
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.ivory;
      ctx.fillText('LOW', (xAt(0) + xAt(pressure.safeMin)) / 2, gy + 16);
      ctx.fillStyle = COLORS.safe;
      ctx.fillText('SAFE', (xAt(pressure.safeMin) + xAt(pressure.safeMax)) / 2, gy + 16);
      ctx.fillStyle = COLORS.warn;
      ctx.fillText('HIGH', (xAt(pressure.safeMax) + xAt(pressure.criticalMin)) / 2, gy + 16);
      ctx.fillStyle = COLORS.danger;
      ctx.fillText('CRIT', (xAt(pressure.criticalMin) + xAt(100)) / 2, gy + 16);

      // Live needle indicator
      const nx = xAt(pressure.value);
      ctx.strokeStyle = COLORS.ivory;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(nx, gy - 4);
      ctx.lineTo(nx, gy + gh + 4);
      ctx.stroke();

      // Numeric readout below gauge
      const zoneColor =
        pressure.zone === PRESSURE_ZONES.SAFE
          ? COLORS.safe
          : pressure.zone === PRESSURE_ZONES.HIGH
            ? COLORS.warn
            : pressure.zone === PRESSURE_ZONES.CRITICAL
              ? COLORS.danger
              : COLORS.low;
      ctx.fillStyle = zoneColor;
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillText(
        `${Math.round(pressure.value)} kPa • ${pressure.zone} (SAFE ${pressure.safeMin}-${pressure.safeMax})`,
        gx + gw / 2,
        gy + gh + 16
      );
    }

    // Render deck buttons
    for (const zone of zones) {
      if (!zone.id.startsWith('deck-')) continue;
      if (zone.id === 'deck-engage') {
        this._renderEngageButton(ctx, zone, chamber, pointer);
      } else {
        this._renderButton(ctx, zone, pointer, false);
      }
    }

    ctx.restore();
  }

  _renderEngageButton(ctx, zone, chamber, pointer) {
    const hovered =
      pointer.x >= zone.x &&
      pointer.x <= zone.x + zone.width &&
      pointer.y >= zone.y &&
      pointer.y <= zone.y + zone.height;

    const state = chamber ? chamber.state : AUTOCLAVE_STATES.IDLE;
    let fillA = '#2a2214';
    let fillB = '#18130b';
    let stroke = COLORS.brassDark;
    let title = 'AUTOCLAVE LOCKED';
    let sub = chamber ? chamber.statusReason : 'Select a chamber';

    if (state === AUTOCLAVE_STATES.READY) {
      fillA = hovered ? '#2c7e65' : '#21634f';
      fillB = '#133d30';
      stroke = COLORS.safe;
      title = '▶ ENGAGE STERILIZATION [SPACE]';
      sub = 'Aligned & Safe Pressure — Click or press SPACE';
    } else if (state === AUTOCLAVE_STATES.STERILIZING) {
      fillA = '#1c5368';
      fillB = '#103140';
      stroke = COLORS.celestial;
      title = `STERILIZING ${Math.round(chamber.tray.progress)}% — DISENGAGE [SPACE]`;
      sub = 'Maintain alignment and safe pressure';
    } else if (state === AUTOCLAVE_STATES.INTERRUPTED) {
      fillA = '#663c14';
      fillB = '#3b2109';
      stroke = COLORS.warn;
      title = 'INTERRUPTED — CHECK ALIGN / PRESSURE';
      sub = chamber.statusReason;
    } else if (state === AUTOCLAVE_STATES.COMPLETED) {
      fillA = '#1c4d3e';
      fillB = '#112e25';
      stroke = COLORS.safe;
      title = '✓ TRAY STERILIZED & SEALED';
      sub = 'Chamber safely locked';
    }

    ctx.save();
    drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 8);
    const grad = ctx.createLinearGradient(zone.x, zone.y, zone.x, zone.y + zone.height);
    grad.addColorStop(0, fillA);
    grad.addColorStop(1, fillB);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = hovered ? 2.6 : 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.ivory;
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.fillText(title, zone.x + zone.width / 2, zone.y + 24);

    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.fillText(sub, zone.x + zone.width / 2, zone.y + 44);
    ctx.restore();
  }

  _renderButton(ctx, zone, pointer) {
    const hovered =
      !zone.disabled &&
      pointer.x >= zone.x &&
      pointer.x <= zone.x + zone.width &&
      pointer.y >= zone.y &&
      pointer.y <= zone.y + zone.height;

    ctx.save();
    drawRoundedRect(ctx, zone.x, zone.y, zone.width, zone.height, 6);
    ctx.fillStyle = zone.disabled
      ? 'rgba(24, 30, 42, 0.55)'
      : hovered
        ? '#4c3a1d'
        : '#2a2113';
    ctx.fill();
    ctx.strokeStyle = zone.disabled
      ? withAlpha(COLORS.slate, 0.35)
      : hovered
        ? COLORS.brassBright
        : COLORS.brassMid;
    ctx.lineWidth = hovered ? 2 : 1.3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = zone.disabled ? COLORS.slate : COLORS.ivory;
    ctx.font = 'bold 12px Consolas, monospace';
    if (zone.sub) {
      ctx.fillText(zone.label, zone.x + zone.width / 2, zone.y + 17);
      ctx.fillStyle = COLORS.brassBright;
      ctx.font = '10px Consolas, monospace';
      ctx.fillText(zone.sub, zone.x + zone.width / 2, zone.y + 31);
    } else {
      ctx.fillText(zone.label, zone.x + zone.width / 2, zone.y + zone.height / 2 + 4);
    }
    ctx.restore();
  }

  _renderNotification(ctx, notification) {
    if (!notification) {
      return;
    }

    const alpha = Math.min(1, notification.remaining * 2.5);
    let accent = COLORS.celestial;
    if (notification.severity === 'safe') accent = COLORS.safe;
    else if (notification.severity === 'warn') accent = COLORS.warn;
    else if (notification.severity === 'danger') accent = COLORS.danger;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    const textW = Math.min(540, ctx.measureText(notification.text).width + 36);
    const x = (CONFIG.LOGICAL_WIDTH - textW) / 2;
    const y = CONFIG.HUD_HEIGHT + 12;

    drawRoundedRect(ctx, x, y, textW, 32, 6);
    ctx.fillStyle = 'rgba(11, 16, 27, 0.92)';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = COLORS.ivory;
    ctx.textAlign = 'center';
    ctx.fillText(notification.text, CONFIG.LOGICAL_WIDTH / 2, y + 20);
    ctx.restore();
  }
}
