import { COLORS, withAlpha } from '../utils/colors.js';
import { drawRoundedRect } from '../utils/helpers.js';
import { AUTOCLAVE_STATES } from '../entities/Autoclave.js';
import { ORBIT_PHASES } from '../systems/RetrogradeSystem.js';

/**
 * Contextual tutorial system for Level 1.
 * Dynamically highlights the next step in the East Wing schematic panel
 * without blocking the active West Wing orrery or central walkway.
 */
export class TutorialGuide {
  constructor() {
    this.enabled = false;
    this.stepIndex = 0;
  }

  configure(enabled) {
    this.enabled = Boolean(enabled);
    this.stepIndex = 0;
  }

  getActivePrompt(model) {
    if (!this.enabled || !model.selectedChamber || !model.selectedArm || !model.selectedPressure) {
      return null;
    }

    const arm = model.selectedArm;
    const pressure = model.selectedPressure;
    const chamber = model.selectedChamber;
    const retroPhase = model.retrograde?.phase;

    if (chamber.tray.sterilized) {
      this.stepIndex = 5;
      return {
        step: 'COMPLETE',
        title: 'Calibration Successful',
        body: 'Sealed Tray A-01 is fully sterilized.',
        tip: 'Preparing Level 2 split-lane network.',
        accent: COLORS.safe,
      };
    }

    if (retroPhase === ORBIT_PHASES.WARNING || retroPhase === ORBIT_PHASES.RETROGRADE) {
      this.stepIndex = 4;
      return {
        step: 'STEP 5 / 5',
        title: 'Retrograde Planetary Cycle',
        body: 'The orbital arm is reversing! Arm drift reverses and adjustments generate extra noise.',
        tip: 'Make brief counter-trims and avoid adjustments while the planet sweeps the port.',
        accent: COLORS.warn,
      };
    }

    if (!arm.isAligned) {
      this.stepIndex = 0;
      return {
        step: 'STEP 1 / 5',
        title: 'Align Epicycle Arm',
        body: 'Hold A / D (or Left / Right Arrows) to rotate the brass arm into the target arc at TRAY A-01.',
        tip: 'You can also press and hold the ◀ A / D ▶ buttons on the bottom deck.',
        accent: COLORS.brassBright,
      };
    }

    if (pressure.zone !== 'SAFE') {
      this.stepIndex = 1;
      return {
        step: 'STEP 2 / 5',
        title: 'Enter Safe Pressure Band',
        body: `Pressure is ${pressure.zone}. Hold W / S (Up / Down) to place the needle inside SAFE (${pressure.safeMin}–${pressure.safeMax} kPa).`,
        tip: 'Never hold pressure in CRITICAL or the chamber will rupture.',
        accent: COLORS.warn,
      };
    }

    if (!chamber.engaged) {
      this.stepIndex = 2;
      return {
        step: 'STEP 3 / 5',
        title: 'Engage Sterilization',
        body: 'Alignment and pressure are green! Press SPACE / E or click TRAY A-01 to start sterilizing.',
        tip: 'Sterilization only progresses while aligned and inside the SAFE band.',
        accent: COLORS.safe,
      };
    }

    if (chamber.state === AUTOCLAVE_STATES.STERILIZING) {
      this.stepIndex = 3;
      return {
        step: 'STEP 4 / 5',
        title: 'Mind Pressure & Sentries',
        body: 'Sterilizing warms the chamber, raising pressure slowly. Tap S gently to stay SAFE.',
        tip: 'Watch the Noise meter — pause inputs briefly if the walkway sentry turns suspicious (?).',
        accent: COLORS.celestial,
      };
    }

    return {
      step: 'RECOVERY',
      title: 'Restore Safe Conditions',
      body: chamber.statusReason,
      tip: 'Re-align the arm and keep pressure inside the teal SAFE band.',
      accent: COLORS.warn,
    };
  }

  render(ctx, model) {
    const prompt = this.getActivePrompt(model);
    if (!prompt) {
      return;
    }

    // Compact contextual card positioned neatly below the East Wing Reserve Bay title
    const x = 758;
    const y = 418;
    const w = 414;
    const h = 158;

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = 'rgba(12, 18, 31, 0.94)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(prompt.accent, 0.85);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Header strip
    ctx.fillStyle = withAlpha(prompt.accent, 0.16);
    drawRoundedRect(ctx, x + 1, y + 1, w - 2, 32, 7);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = prompt.accent;
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.fillText(`CALIBRATION GUIDE • ${prompt.step}`, x + 14, y + 21);

    ctx.fillStyle = COLORS.ivory;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(prompt.title, x + 14, y + 54);

    // Wrapped body lines
    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = '12.5px "Segoe UI", sans-serif';
    this._drawWrappedText(ctx, prompt.body, x + 14, y + 76, w - 28, 17);

    // Bottom tip pill
    ctx.fillStyle = withAlpha(COLORS.brassBright, 0.9);
    ctx.font = '11.5px "Segoe UI", sans-serif';
    this._drawWrappedText(ctx, `Tip: ${prompt.tip}`, x + 14, y + 124, w - 28, 15);

    ctx.restore();
  }

  _drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = word;
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
    }
  }
}
