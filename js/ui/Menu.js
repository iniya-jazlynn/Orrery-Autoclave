import { CONFIG } from '../config.js';
import { createElement } from '../utils/helpers.js';

/**
 * Manages HTML overlays for Main Menu, How to Play, Level Introductions,
 * and end-of-level/game state cards.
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
      'Control epicycle-arm autoclave networks within brass celestial orreries to sterilize sealed trays within safe pressure bands without waking sound-sensitive sentries.'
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
      'A/D Align • W/S Pressure • Space Sterilize • Tab Switch Lane • P Pause • R Restart'
    );

    card.append(badge, title, subtitle, actions, footer);
    this.root.appendChild(card);

    startBtn.focus();
  }

  renderHowToPlay({ backLabel = 'Return to Main Menu' } = {}) {
    this.clear();

    const card = createElement('section', 'overlay-card');
    card.style.width = 'min(92%, 780px)';
    card.setAttribute('aria-label', 'How to Play');

    const badge = createElement('div', 'menu-badge', 'OPERATOR MANUAL');
    const title = createElement('h2', 'menu-title', 'How to Operate the Orrery');
    title.style.fontSize = '1.85rem';

    const grid = createElement('div', 'overlay-grid');

    const panel1 = createElement('div', 'overlay-panel');
    panel1.append(
      createElement('h3', '', '1. Align & Pressurize'),
      createElement(
        'p',
        '',
        'Rotate the selected epicycle arm (A/D or Left/Right) into the target arc on the autoclave port. Adjust manifold pressure (W/S or Up/Down) into the teal SAFE band. Avoid CRITICAL overpressure.'
      )
    );

    const panel2 = createElement('div', 'overlay-panel');
    panel2.append(
      createElement('h3', '', '2. Sterilize Sealed Trays'),
      createElement(
        'p',
        '',
        'Press SPACE/E (or click the chamber / ENGAGE button) when aligned and SAFE. Sterilization progresses only while conditions stay safe. Active sterilization gently warms and raises chamber pressure.'
      )
    );

    const panel3 = createElement('div', 'overlay-panel');
    panel3.append(
      createElement('h3', '', '3. Retrograde & Sentries'),
      createElement(
        'p',
        '',
        'During RETROGRADE cycles, planetary arms reverse direction, increase drift, amplify mechanical noise, and block ports while transiting. Pause adjustments briefly so walkway sentries stay calm.'
      )
    );

    const panel4 = createElement('div', 'overlay-panel');
    panel4.append(createElement('h3', '', '4. Controls (Keyboard & Mouse)'));
    const list = createElement('ul');
    const items = [
      'A / D or ← / → : Rotate epicycle arm',
      'W / S or ↑ / ↓ : Increase / vent pressure',
      'SPACE / E or Click Chamber : Toggle sterilization',
      'TAB / Q or Click Orrery : Switch lane (Level 2)',
      'P / Esc : Pause   •   R : Instant Restart   •   M : Mute',
    ];
    for (const text of items) {
      list.appendChild(createElement('li', '', text));
    }
    panel4.appendChild(list);

    grid.append(panel1, panel2, panel3, panel4);

    const actions = createElement('div', 'menu-actions');
    const backBtn = createElement('button', 'brass-btn brass-btn--primary', backLabel);
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => this.handlers.onCloseHowToPlay());
    actions.appendChild(backBtn);

    card.append(badge, title, grid, actions);
    this.root.appendChild(card);
    backBtn.focus();
  }

  renderLevelIntro(level) {
    this.clear();

    const card = createElement('section', 'overlay-card');
    card.setAttribute('aria-label', `Level ${level.number} Introduction`);

    const badge = createElement('div', 'menu-badge', `LEVEL ${level.number} OF 2 • ${level.introSubtitle.toUpperCase()}`);
    const title = createElement('h2', 'menu-title', `Level ${level.number} — ${level.title}`);
    title.style.fontSize = '2.05rem';

    const grid = createElement('div', 'overlay-grid');

    const objPanel = createElement('div', 'overlay-panel');
    objPanel.append(
      createElement('h3', '', 'Primary Objective'),
      createElement('p', '', level.objectiveText)
    );

    const chalPanel = createElement('div', 'overlay-panel');
    chalPanel.append(
      createElement('h3', '', 'Chamber Conditions'),
      createElement('p', '', level.challengeText)
    );

    grid.append(objPanel, chalPanel);

    const actions = createElement('div', 'menu-actions');
    const startBtn = createElement('button', 'brass-btn brass-btn--primary', `Begin Level ${level.number}`);
    startBtn.type = 'button';
    startBtn.dataset.action = 'begin-level';
    startBtn.addEventListener('click', () => this.handlers.onBeginLevel());

    const howBtn = createElement('button', 'brass-btn', 'Controls & Guide');
    howBtn.type = 'button';
    howBtn.addEventListener('click', () => this.handlers.onHowToPlay());

    const menuBtn = createElement('button', 'brass-btn', 'Main Menu');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => this.handlers.onReturnToMenu());

    actions.append(startBtn, howBtn, menuBtn);

    const hint = createElement('p', 'menu-hint', 'Press ENTER or click Begin Level to enter the chamber.');
    card.append(badge, title, grid, actions, hint);
    this.root.appendChild(card);
    startBtn.focus();
  }
}
