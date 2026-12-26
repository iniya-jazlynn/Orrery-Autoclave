import { Game } from './core/Game.js';

/**
 * Entry point for G0645: Orrery Autoclave.
 */
function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const overlayRoot = document.getElementById('ui-overlay');
  if (!canvas || !overlayRoot) {
    throw new Error('Required DOM containers (#game-canvas, #ui-overlay) are missing.');
  }

  const game = new Game(canvas, overlayRoot);
  game.start();
}

window.addEventListener('DOMContentLoaded', bootstrap);
