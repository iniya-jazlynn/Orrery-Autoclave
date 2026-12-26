import { CONFIG } from '../config.js';
import { createElement, formatTime } from '../utils/helpers.js';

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

  renderLevelComplete({ levelNumber, levelTitle, levelTime, completedTargets, totalTargets, hasNextLevel, sentryState }) {
    this.clear();

    const backdrop = createElement('div', 'overlay-backdrop');
    const card = createElement('section', 'overlay-card');
    card.setAttribute('aria-label', 'Level Complete');

    const badge = createElement(
      'div',
      'menu-badge',
      `LEVEL ${levelNumber} COMPLETE • ${levelTitle.toUpperCase()}`
    );
    const title = createElement(
      'h2',
      'menu-title',
      hasNextLevel ? 'Calibration Verified' : 'Split-Lane Network Sterilized'
    );
    title.style.fontSize = '2.0rem';

    const subtitle = createElement(
      'p',
      'menu-subtitle',
      hasNextLevel
        ? 'Sealed Tray A-01 was sterilized safely without waking the central walkway sentry. You are ready for the divided dual-lane orrery network.'
        : 'Both Sealed Trays A-01 and B-02 were sterilized across split lanes under retrograde pressure without alerting the sentries.'
    );

    const grid = createElement('div', 'overlay-grid');
    const stat1 = createElement('div', 'overlay-panel');
    stat1.append(
      createElement('h3', '', 'Objective Status'),
      createElement('p', '', `Sealed Trays Sterilized: ${completedTargets} / ${totalTargets}`),
      createElement('p', '', `Chamber Time: ${formatTime(levelTime)}`)
    );

    const stat2 = createElement('div', 'overlay-panel');
    stat2.append(
      createElement('h3', '', 'Security Telemetry'),
      createElement('p', '', `Final Sentry State: ${sentryState}`),
      createElement('p', '', 'Autoclave Seals: Intact & Verified')
    );
    grid.append(stat1, stat2);

    const actions = createElement('div', 'menu-actions');
    const nextBtn = createElement(
      'button',
      'brass-btn brass-btn--primary',
      hasNextLevel ? 'Continue to Level 2' : 'Proceed to Final Victory'
    );
    nextBtn.type = 'button';
    nextBtn.dataset.action = 'continue-next';
    nextBtn.addEventListener('click', () => this.handlers.onContinueAfterLevel());

    const replayBtn = createElement('button', 'brass-btn', 'Replay Level [R]');
    replayBtn.type = 'button';
    replayBtn.addEventListener('click', () => this.handlers.onRestartLevel());

    const menuBtn = createElement('button', 'brass-btn', 'Main Menu');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => this.handlers.onReturnToMenu());

    actions.append(nextBtn, replayBtn, menuBtn);

    const hint = createElement('p', 'menu-hint', 'Press ENTER to continue or R to replay this level.');
    card.append(badge, title, subtitle, grid, actions, hint);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
    nextBtn.focus();
  }

  renderGameOver({ reason, tip, levelNumber, levelTitle }) {
    this.clear();

    const backdrop = createElement('div', 'overlay-backdrop');
    const card = createElement('section', 'overlay-card');
    card.style.borderColor = 'rgba(224, 80, 80, 0.72)';
    card.setAttribute('aria-label', 'Game Over');

    const badge = createElement(
      'div',
      'menu-badge',
      `CHAMBER LOCKDOWN • LEVEL ${levelNumber}: ${levelTitle.toUpperCase()}`
    );
    badge.style.color = '#f08a8a';
    badge.style.borderColor = 'rgba(224, 80, 80, 0.55)';
    badge.style.background = 'rgba(224, 80, 80, 0.14)';

    const title = createElement('h2', 'menu-title', 'Game Over');
    title.style.color = '#f28b8b';
    title.style.fontSize = '2.1rem';

    const reasonPanel = createElement('div', 'overlay-panel');
    reasonPanel.style.textAlign = 'left';
    reasonPanel.style.margin = '14px 0 20px';
    reasonPanel.style.borderColor = 'rgba(224, 80, 80, 0.45)';
    reasonPanel.append(
      createElement('h3', '', `Failure Cause: ${reason}`),
      createElement('p', '', tip)
    );

    const actions = createElement('div', 'menu-actions');
    const retryBtn = createElement('button', 'brass-btn brass-btn--primary', 'Instant Restart [R]');
    retryBtn.type = 'button';
    retryBtn.dataset.action = 'retry-level';
    retryBtn.addEventListener('click', () => this.handlers.onRestartLevel());

    const menuBtn = createElement('button', 'brass-btn', 'Return to Main Menu');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => this.handlers.onReturnToMenu());

    actions.append(retryBtn, menuBtn);

    const hint = createElement('p', 'menu-hint', 'Press R or ENTER to restart the level immediately.');
    card.append(badge, title, reasonPanel, actions, hint);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
    retryBtn.focus();
  }

  renderVictory({ totalTime, totalSterilized, finalSentryState }) {
    this.clear();

    const backdrop = createElement('div', 'overlay-backdrop');
    const card = createElement('section', 'overlay-card');
    card.style.borderColor = 'rgba(70, 196, 158, 0.72)';
    card.setAttribute('aria-label', 'Mission Victory');

    const badge = createElement('div', 'menu-badge', `${CONFIG.GAME_ID} • MISSION ACCOMPLISHED`);
    badge.style.color = '#74e3bf';
    badge.style.borderColor = 'rgba(70, 196, 158, 0.55)';
    badge.style.background = 'rgba(70, 196, 158, 0.14)';

    const title = createElement('h2', 'menu-title', 'Orrery Network Sterilized');
    title.style.fontSize = '2.15rem';

    const subtitle = createElement(
      'p',
      'menu-subtitle',
      'Both brass celestial autoclave chambers are complete. Every sealed specimen tray was sterilized within safe pressure bands while keeping the patrolling sentries undisturbed.'
    );

    const grid = createElement('div', 'overlay-grid');
    const p1 = createElement('div', 'overlay-panel');
    p1.append(
      createElement('h3', '', 'Expedition Summary'),
      createElement('p', '', 'Levels Completed: 2 / 2'),
      createElement('p', '', `Sealed Trays Sterilized: ${totalSterilized}`)
    );

    const p2 = createElement('div', 'overlay-panel');
    p2.append(
      createElement('h3', '', 'Final Readings'),
      createElement('p', '', `Total Expedition Time: ${formatTime(totalTime)}`),
      createElement('p', '', `Final Sentry Alert State: ${finalSentryState}`)
    );
    grid.append(p1, p2);

    const actions = createElement('div', 'menu-actions');
    const playAgainBtn = createElement('button', 'brass-btn brass-btn--primary', 'Play Again');
    playAgainBtn.type = 'button';
    playAgainBtn.dataset.action = 'play-again';
    playAgainBtn.addEventListener('click', () => this.handlers.onStartGame());

    const menuBtn = createElement('button', 'brass-btn', 'Return to Main Menu');
    menuBtn.type = 'button';
    menuBtn.addEventListener('click', () => this.handlers.onReturnToMenu());

    actions.append(playAgainBtn, menuBtn);

    card.append(badge, title, subtitle, grid, actions);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
    playAgainBtn.focus();
  }
}
