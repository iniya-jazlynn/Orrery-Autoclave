import { CONFIG } from '../config.js';
import { createElement } from '../utils/helpers.js';

/**
 * Manages the HTML overlay for Main Menu and interactive screen cards.
 */
export class MenuUI {
  constructor(overlayRoot, handlers) {
    this.root = overlayRoot;
    this.handlers = handlers;
  }

  clear() {
    this.root.innerHTML = '';
  }

  renderMainMenu({ muted = false } = {}) {
    this.clear();

    const card = createElement('section', 'overlay-card menu-card');
    card.setAttribute('aria-label', 'Main Menu');

    const badge = createElement('div', 'menu-badge', `${CONFIG.GAME_ID} • CELESTIAL MECHANICS ADVENTURE`);
    const title = createElement('h1', 'menu-title', CONFIG.GAME_TITLE);
    const subtitle = createElement(
      'p',
      'menu-subtitle',
      'Align epicycle autoclave arms within safe pressure bands to sterilize sealed trays without waking the patrolling sentries.'
    );

    const actions = createElement('div', 'menu-actions');

    const startBtn = createElement('button', 'brass-btn brass-btn--primary', 'Start Expedition');
    startBtn.type = 'button';
    startBtn.dataset.action = 'start';
    startBtn.addEventListener('click', () => this.handlers.onStartGame());

    const howBtn = createElement('button', 'brass-btn', 'How to Play');
    howBtn.type = 'button';
    howBtn.dataset.action = 'how-to-play';
    howBtn.addEventListener('click', () => this.handlers.onHowToPlay());

    const muteBtn = createElement('button', 'brass-btn', muted ? 'Audio: Muted' : 'Audio: On');
    muteBtn.type = 'button';
    muteBtn.dataset.action = 'toggle-mute';
    muteBtn.addEventListener('click', () => {
      const nextMuted = this.handlers.onToggleMute();
      muteBtn.textContent = nextMuted ? 'Audio: Muted' : 'Audio: On';
    });

    actions.append(startBtn, howBtn, muteBtn);

    const footer = createElement(
      'p',
      'menu-hint',
      'Keyboard: A/D Align • W/S Pressure • Space Sterilize • Tab Switch Lane • P Pause • R Restart'
    );

    card.append(badge, title, subtitle, actions, footer);
    this.root.appendChild(card);

    startBtn.focus();
  }
}
