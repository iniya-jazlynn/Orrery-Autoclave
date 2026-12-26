import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';
import { GameStateManager, STATES } from './GameState.js';
import { InputManager } from '../systems/InputManager.js';
import { OrrerySystem } from '../systems/OrrerySystem.js';
import { BackgroundRenderer } from '../rendering/BackgroundRenderer.js';
import { MenuRenderer } from '../rendering/MenuRenderer.js';
import { OrreryRenderer } from '../rendering/OrreryRenderer.js';
import { MenuUI } from '../ui/Menu.js';

const DEFAULT_LANES = [
  {
    id: 'lane-a',
    label: 'LANE A — WEST ORRERY',
    cx: 315,
    cy: 342,
    outerRadius: 172,
    midRadius: 132,
    innerRadius: 82,
    initialPlanetAngle: 200,
    planetSpeed: 18,
    active: true,
  },
  {
    id: 'lane-b',
    label: 'LANE B — EAST ORRERY',
    cx: 965,
    cy: 342,
    outerRadius: 172,
    midRadius: 132,
    innerRadius: 82,
    initialPlanetAngle: 40,
    planetSpeed: 22,
    active: false,
  },
];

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
    this.muted = false;
    this.selectedLaneId = 'lane-a';

    this.input = new InputManager(this.canvasManager, () => this.state.isGameplayActive());
    this.input.onAction((action) => this.handleInputAction(action));

    this.orrerySystem = new OrrerySystem();
    this.orrerySystem.configure(DEFAULT_LANES);

    this.backgroundRenderer = new BackgroundRenderer();
    this.menuRenderer = new MenuRenderer();
    this.orreryRenderer = new OrreryRenderer();
    this.menuUI = new MenuUI(overlayRoot, {
      onStartGame: () => this.startNewGame(),
      onHowToPlay: () => this.state.transition(STATES.HOW_TO_PLAY),
      onToggleMute: () => this.toggleMute(),
    });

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

  startNewGame() {
    this.state.transition(STATES.PLAYING);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  handleInputAction(action) {
    if (action === 'toggle_mute') {
      this.toggleMute();
      if (this.state.is(STATES.MENU)) {
        this.menuUI.renderMainMenu({ muted: this.muted });
      }
      return;
    }

    if (action === 'pause' && this.state.canPause()) {
      const next = this.state.is(STATES.PLAYING) ? STATES.PAUSED : STATES.PLAYING;
      this.state.transition(next);
    }
  }

  handleStateChange(nextState, _prevState, _payload) {
    if (nextState === STATES.MENU) {
      this.menuUI.renderMainMenu({ muted: this.muted });
    } else if (nextState === STATES.PLAYING) {
      this.menuUI.clear();
    }
  }

  update(dt) {
    if (!this.state.is(STATES.PAUSED)) {
      this.elapsedTime += dt;
    }

    if (this.state.isGameplayActive()) {
      this.orrerySystem.update(dt, 1, 1);
    }

    this.input.consumeClicks();
    this.input.endFrame();
  }

  render() {
    const ctx = this.ctx;
    this.canvasManager.beginFrame();

    this.backgroundRenderer.render(ctx, this.elapsedTime);

    if (this.state.is(STATES.MENU) || this.state.is(STATES.HOW_TO_PLAY)) {
      this.menuRenderer.render(ctx, this.elapsedTime);
    } else {
      this.orreryRenderer.render(
        ctx,
        this.orrerySystem.orreries,
        this.selectedLaneId,
        this.elapsedTime
      );
    }
  }
}
