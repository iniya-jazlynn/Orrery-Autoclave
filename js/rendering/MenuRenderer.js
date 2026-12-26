import { CONFIG } from '../config.js';
import { COLORS, withAlpha } from '../utils/colors.js';

/**
 * Renders animated celestial orrery artwork behind the main menu and info screens.
 */
export class MenuRenderer {
  render(ctx, elapsedTime) {
    const cx = CONFIG.LOGICAL_WIDTH * 0.5;
    const cy = CONFIG.LOGICAL_HEIGHT * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    const rings = [
      { r: 305, width: 2.5, speed: 0.08, dash: [14, 10], color: withAlpha(COLORS.brassMid, 0.32) },
      { r: 255, width: 4, speed: -0.13, dash: [], color: withAlpha(COLORS.brassBright, 0.24) },
      { r: 198, width: 2, speed: 0.21, dash: [6, 8], color: withAlpha(COLORS.celestial, 0.22) },
      { r: 142, width: 3, speed: -0.27, dash: [], color: withAlpha(COLORS.copper, 0.3) },
    ];

    for (const ring of rings) {
      ctx.save();
      ctx.rotate(elapsedTime * ring.speed);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      ctx.setLineDash(ring.dash);
      ctx.beginPath();
      ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting brass planetary node
      const px = ring.r;
      const py = 0;
      ctx.fillStyle = COLORS.brassBright;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.bronzeDeep;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Secondary epicycle sub-orbit on outer rings
      if (ring.r > 220) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(elapsedTime * -0.9);
        ctx.strokeStyle = withAlpha(COLORS.brassBright, 0.4);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = COLORS.celestial;
        ctx.beginPath();
        ctx.arc(22, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Soft glowing central brass sun emblem
    const sunGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 72);
    sunGrad.addColorStop(0, withAlpha(COLORS.brassBright, 0.35));
    sunGrad.addColorStop(1, withAlpha(COLORS.brassBright, 0));
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
