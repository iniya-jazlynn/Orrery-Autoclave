import { CONFIG } from '../config.js';
import { COLORS, withAlpha } from '../utils/colors.js';

/**
 * Renders the layered brass celestial chamber environment.
 * Caches static starfield and celestial engraving layers on an offscreen canvas.
 */
export class BackgroundRenderer {
  constructor() {
    this.staticLayer = document.createElement('canvas');
    this.staticLayer.width = CONFIG.LOGICAL_WIDTH;
    this.staticLayer.height = CONFIG.LOGICAL_HEIGHT;
    this.gears = [
      { x: 112, y: 158, r: 78, teeth: 18, speed: 0.14, dir: 1, alpha: 0.14 },
      { x: 1168, y: 162, r: 84, teeth: 20, speed: 0.12, dir: -1, alpha: 0.14 },
      { x: 96, y: 542, r: 62, teeth: 14, speed: 0.19, dir: -1, alpha: 0.13 },
      { x: 1184, y: 536, r: 66, teeth: 16, speed: 0.17, dir: 1, alpha: 0.13 },
      { x: 640, y: 345, r: 220, teeth: 42, speed: 0.04, dir: 1, alpha: 0.06 },
    ];
    this._buildStaticLayer();
  }

  _buildStaticLayer() {
    const ctx = this.staticLayer.getContext('2d');
    const w = CONFIG.LOGICAL_WIDTH;
    const h = CONFIG.LOGICAL_HEIGHT;

    // Deep midnight celestial gradient
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 60, w * 0.5, h * 0.5, 820);
    bgGrad.addColorStop(0, '#192640');
    bgGrad.addColorStop(0.52, '#101829');
    bgGrad.addColorStop(1, '#070b13');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle engraved celestial meridian lines
    ctx.save();
    ctx.strokeStyle = withAlpha(COLORS.brassMid, 0.08);
    ctx.lineWidth = 1;
    for (let x = 80; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 74; y < h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Large astrolabe arcs engraved in chamber floor
    ctx.strokeStyle = withAlpha(COLORS.brassBright, 0.08);
    ctx.lineWidth = 1.25;
    for (const r of [260, 380, 520]) {
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.48, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Deterministic celestial starfield flecks
    ctx.save();
    for (let i = 0; i < 95; i += 1) {
      const seed = (i * 9301 + 49297) % 233280;
      const sx = ((seed * 17) % (w - 40)) + 20;
      const sy = ((seed * 31) % (h - 40)) + 20;
      const sr = (i % 5 === 0) ? 1.6 : 0.9;
      const alpha = 0.15 + ((i * 13) % 35) / 100;
      ctx.fillStyle = i % 7 === 0
        ? withAlpha(COLORS.celestial, alpha)
        : withAlpha(COLORS.ivory, alpha);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Brass chamber corner brackets and riveted frame
    ctx.save();
    ctx.strokeStyle = withAlpha(COLORS.brassMid, 0.3);
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    const rivets = [
      [22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22],
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = COLORS.brassMid;
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.bronzeDeep;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawGear(ctx, x, y, radius, teeth, angle, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = withAlpha(COLORS.brassMid, alpha);
    ctx.fillStyle = withAlpha(COLORS.bronzeDeep, alpha * 0.65);
    ctx.lineWidth = 1.6;

    const innerR = radius * 0.84;
    const outerR = radius;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.55;
      const a3 = a0 + step * 0.8;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      } else {
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub & spokes
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.stroke();

    for (let s = 0; s < 4; s += 1) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * radius * 0.2, Math.sin(sa) * radius * 0.2);
      ctx.lineTo(Math.cos(sa) * radius * 0.52, Math.sin(sa) * radius * 0.52);
      ctx.stroke();
    }
    ctx.restore();
  }

  render(ctx, elapsedTime) {
    ctx.drawImage(this.staticLayer, 0, 0);

    for (const g of this.gears) {
      this.drawGear(ctx, g.x, g.y, g.r, g.teeth, elapsedTime * g.speed * g.dir, g.alpha);
    }
  }
}
