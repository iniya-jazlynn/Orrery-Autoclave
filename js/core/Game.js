import { CONFIG } from '../config.js';
import { COLORS } from '../utils/colors.js';
import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';
import { GameStateManager, STATES } from './GameState.js';

/**
 * Root game coordinator managing canvas, loop, state, systems, and rendering.
 */
export class Game {
  constructor(canvas, overlayRoot) {
    this.canvasManager = new CanvasManager(canvas);
    this.ctx = this.canvasManager.ctx;
    this.overlayRoot = overlayRoot;
    this.state = new GameStateManager(STATES.MENU);
    this.elapsedTime = 0;

    this.state.onChange((nextState, prevState, payload) => {
      this.handleStateChange(nextState, prevState, payload);
    });

    this.loop = new GameLoop(
      (dt) => this.update(dt),
      () => this.render()
    );
  }

  start() {
    this.handleStateChange(this.state.current, null, null);
    this.loop.start();
  }

  handleStateChange(_nextState, _prevState, _payload) {
    // Subsystems and UI overlays hook into state transitions here.
  }

  update(dt) {
    if (!this.state.is(STATES.PAUSED)) {
      this.elapsedTime += dt;
    }
  }

  render() {
    const ctx = this.ctx;
    this.canvasManager.beginFrame();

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
    ctx.fillText(`${CONFIG.SUBTITLE} — [${this.state.current}]`, cx, cy + 26);
  }
}
