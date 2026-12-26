import { CONFIG } from './config.js';

/**
 * Entry point for G0645: Orrery Autoclave.
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Required canvas element #game-canvas was not found.');
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D rendering context.');
  }

  ctx.fillStyle = '#121a2c';
  ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
  ctx.fillStyle = '#e3c173';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(CONFIG.GAME_TITLE, CONFIG.LOGICAL_WIDTH / 2, CONFIG.LOGICAL_HEIGHT / 2 - 10);
  ctx.fillStyle = '#c7bda6';
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText(CONFIG.SUBTITLE, CONFIG.LOGICAL_WIDTH / 2, CONFIG.LOGICAL_HEIGHT / 2 + 24);
}

window.addEventListener('DOMContentLoaded', bootstrap);
