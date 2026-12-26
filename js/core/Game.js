import { CONFIG } from '../config.js';
import { COLORS } from '../utils/colors.js';
import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';

/**
 * Root game coordinator managing canvas, loop, state, systems, and rendering.
 */
export class Game {
  constructor(canvas, overlayRoot) {
    this.canvasManager = new CanvasManager(canvas);
    this.ctx = this.canvasManager.ctx;
    this.overlayRoot = overlayRoot;
    this.elapsedTime = 0;

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );
  }

  start() {
    this.loop.start();
  }

  update(dt) {
    this.elapsedTime += dt;
  }

  render() {
    const ctx = this.ctx;
    this.canvasManager.beginFrame();

    // Base midnight celestial backdrop
    const grad = ctx.createRadialGradient(
      CONFIG.LOGICAL_WIDTH * 0.5,
      CONFIG.LOGICAL_HEIGHT * 0.45,
      40,
      CONFIG.LOGICAL_WIDTH * 0.5,
      CONFIG.LOGICAL_HEIGHT * 0.5,
      780
    );
    grad.addColorStop(0, COLORS.bgNavyLight);
    grad.addColorStop(0.6, COLORS.bgNavy);
    grad.addColorStop(1, COLORS.bgVoid);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);

    // Animated brass calibration reticle verifying loop smoothness
    const cx = CONFIG.LOGICAL_WIDTH / 2;
    const cy = CONFIG.LOGICAL_HEIGHT / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.elapsedTime * 0.22);
    ctx.strokeStyle = COLORS.brassDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = COLORS.brassMid;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 122, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = COLORS.brassBright;
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(CONFIG.GAME_TITLE, cx, cy - 8);
    ctx.fillStyle = COLORS.ivoryMuted;
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.fillText(CONFIG.SUBTITLE, cx, cy + 26);
  }
}
