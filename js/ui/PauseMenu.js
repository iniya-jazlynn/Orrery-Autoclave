import { createElement } from '../utils/helpers.js';

/**
 * Pause screen overlay with Resume, Instant Restart, Controls, Audio Toggle, and Main Menu.
 */
export class PauseMenu {
  constructor(overlayRoot, handlers) {
    this.root = overlayRoot;
    this.handlers = handlers;
  }

  render({ levelNumber, levelTitle, completedTargets, totalTargets, muted }) {
    this.root.innerHTML = '';

    const backdrop = createElement('div', 'overlay-backdrop');
    const card = createElement('section', 'overlay-card');
    card.style.width = 'min(86%, 480px)';
    card.setAttribute('aria-label', 'Game Paused');

    const badge = createElement(
      'div',
      'menu-badge',
      `PAUSED • LEVEL ${levelNumber}: ${levelTitle.toUpperCase()}`
    );
    const title = createElement('h2', 'menu-title', 'Machinery Halted');
    title.style.fontSize = '1.9rem';

    const status = createElement(
      'p',
      'menu-subtitle',
      `Sealed trays completed: ${completedTargets} / ${totalTargets}. All orbital gears, valves, and sentries are suspended.`
    );

    const actions = createElement('div', 'menu-actions');
    actions.style.flexDirection = 'column';
    actions.style.maxWidth = '290px';
    actions.style.margin = '0 auto 14px';

    const resumeBtn = createElement('button', 'brass-btn brass-btn--primary', 'Resume Chamber [P]');
    resumeBtn.type = 'button';
    resumeBtn.addEventListener('click', () => this.handlers.onResume());

    const restartBtn = createElement('button', 'brass-btn', 'Instant Restart Level [R]');
    restartBtn.type = 'button';
    restartBtn.addEventListener('click', () => this.handlers.onRestart());

    const howBtn = createElement('button', 'brass-btn', 'How to Play & Controls');
    howBtn.type = 'button';
    howBtn.addEventListener('click', () => this.handlers.onHowToPlay());

    const muteBtn = createElement('button', 'brass-btn', muted ? 'Audio: Muted [M]' : 'Audio: On [M]');
    muteBtn.type = 'button';
    muteBtn.addEventListener('click', () => {
      const nextMuted = this.handlers.onToggleMute();
      muteBtn.textContent = nextMuted ? 'Audio: Muted [M]' : 'Audio: On [M]';
    });

    const menuBtn = createElement('button', 'brass-btn brass-btn--danger', 'Return to Main Menu');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => this.handlers.onMainMenu());

    actions.append(resumeBtn, restartBtn, howBtn, muteBtn, menuBtn);

    const hint = createElement('p', 'menu-hint', 'Press P or ESC to resume immediately.');
    card.append(badge, title, status, actions, hint);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);

    resumeBtn.focus();
  }
}
