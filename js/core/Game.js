import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';
import { GameStateManager, STATES } from './GameState.js';
import { InputManager } from '../systems/InputManager.js';
import { OrrerySystem } from '../systems/OrrerySystem.js';
import { ArmSystem } from '../systems/ArmSystem.js';
import { AutoclaveSystem } from '../systems/AutoclaveSystem.js';
import { PressureSystem } from '../systems/PressureSystem.js';
import { SterilizationSystem } from '../systems/SterilizationSystem.js';
import { RetrogradeSystem } from '../systems/RetrogradeSystem.js';
import { SentrySystem } from '../systems/SentrySystem.js';
import { NoiseSystem } from '../systems/NoiseSystem.js';
import { BackgroundRenderer } from '../rendering/BackgroundRenderer.js';
import { MenuRenderer } from '../rendering/MenuRenderer.js';
import { OrreryRenderer } from '../rendering/OrreryRenderer.js';
import { SpriteRenderer } from '../rendering/SpriteRenderer.js';
import { MenuUI } from '../ui/Menu.js';

const DEFAULT_LANES = [
  {
    id: 'lane-a',
    label: 'LANE A — WEST ORRERY',
    chamberLabel: 'CHAMBER A',
    trayId: 'TRAY A-01',
    trayName: 'Primary Specimen Tray',
    cx: 315,
    cy: 342,
    outerRadius: 172,
    midRadius: 132,
    innerRadius: 82,
    armLength: 154,
    initialPlanetAngle: 200,
    planetSpeed: 18,
    initialArmAngle: 120,
    targetAngle: 315,
    alignmentTolerance: 16,
    armControlSpeed: 84,
    armDriftSpeed: 2.5,
    initialPressure: 22,
    safePressureMin: 36,
    safePressureMax: 68,
    criticalPressureMin: 86,
    active: true,
  },
  {
    id: 'lane-b',
    label: 'LANE B — EAST ORRERY',
    chamberLabel: 'CHAMBER B',
    trayId: 'TRAY B-02',
    trayName: 'Auxiliary Specimen Tray',
    cx: 965,
    cy: 342,
    outerRadius: 172,
    midRadius: 132,
    innerRadius: 82,
    armLength: 154,
    initialPlanetAngle: 40,
    planetSpeed: 22,
    initialArmAngle: 230,
    targetAngle: 45,
    alignmentTolerance: 12,
    armControlSpeed: 84,
    armDriftSpeed: 4,
    initialPressure: 22,
    safePressureMin: 40,
    safePressureMax: 65,
    criticalPressureMin: 84,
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

    this.input = new InputManager(this.canvasManager, () => this.state.isGameplayActive());
    this.input.onAction((action) => this.handleInputAction(action));

    this.orrerySystem = new OrrerySystem();
    this.armSystem = new ArmSystem();
    this.autoclaveSystem = new AutoclaveSystem();
    this.pressureSystem = new PressureSystem();
    this.sterilizationSystem = new SterilizationSystem();
    this.retrogradeSystem = new RetrogradeSystem();
    this.sentrySystem = new SentrySystem();
    this.noiseSystem = new NoiseSystem();
    this.lastRetrogradeSnapshot = this.retrogradeSystem.getSnapshot();

    this.orrerySystem.configure(DEFAULT_LANES);
    this.armSystem.configure(DEFAULT_LANES);
    this.autoclaveSystem.configure(DEFAULT_LANES);
    this.pressureSystem.configure(DEFAULT_LANES);
    this.sterilizationSystem.configure(DEFAULT_LANES);
    this.retrogradeSystem.configure({ calibrationDelay: 12 });
    this.sentrySystem.configure([{ id: 'sentry-1', startY: 220, patrolSpeed: 48, sensitivity: 0.85 }]);
    this.noiseSystem.configure();

    this.backgroundRenderer = new BackgroundRenderer();
    this.menuRenderer = new MenuRenderer();
    this.orreryRenderer = new OrreryRenderer();
    this.spriteRenderer = new SpriteRenderer();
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
      return;
    }

    if (!this.state.isGameplayActive()) {
      return;
    }

    if (action === 'switch_target') {
      this.autoclaveSystem.cycleSelection();
    } else if (action === 'activate') {
      const chamber = this.autoclaveSystem.getSelected();
      if (chamber) {
        const arm = this.armSystem.getArm(chamber.laneId);
        const isSafe = this.pressureSystem.isSafe(chamber.laneId);
        const canEngage = Boolean(arm && arm.isAligned && isSafe);
        chamber.toggleEngage(canEngage);
      }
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
      const selectedLaneId = this.autoclaveSystem.getSelectedLaneId();
      const retro = this.retrogradeSystem.update(dt, this.orrerySystem, this.armSystem);
      this.lastRetrogradeSnapshot = retro;

      this.orrerySystem.update(dt, retro.orbitalDirection, retro.speedMultiplier);

      const armDir = this.input.getArmDirection();
      const armResult = this.armSystem.update(
        dt,
        selectedLaneId,
        armDir,
        retro.orbitalDirection,
        retro.driftMultiplier
      );

      const pressureDir = this.input.getPressureDirection();
      const pressureResult = this.pressureSystem.update(
        dt,
        selectedLaneId,
        pressureDir,
        this.autoclaveSystem
      );

      this.autoclaveSystem.syncStates(
        dt,
        this.armSystem,
        this.pressureSystem,
        retro.blockedByLane
      );
      const sterilizeResult = this.sterilizationSystem.update(
        dt,
        this.autoclaveSystem,
        this.armSystem,
        this.pressureSystem,
        retro.blockedByLane
      );

      for (const interrupted of sterilizeResult.interruptedNow) {
        this.noiseSystem.addSpike(this.noiseSystem.config.interruptSpike, {
          x: interrupted.x,
          y: interrupted.y,
        });
      }

      const activeOrrery = this.orrerySystem.getById(selectedLaneId);
      const soundOrigin = activeOrrery ? { x: activeOrrery.cx, y: activeOrrery.cy } : null;
      const noiseState = this.noiseSystem.update(dt, {
        isAdjustingArm: armResult.anyAdjusting,
        isAdjustingPressure: pressureResult.anyAdjusting,
        activeSterilizingCount: sterilizeResult.activeCount,
        retrogradeNoiseMultiplier: retro.noiseMultiplier,
        origin: soundOrigin,
      });

      this.sentrySystem.update(dt, noiseState.level, noiseState.origin);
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
      const selectedLaneId = this.autoclaveSystem.getSelectedLaneId();
      this.spriteRenderer.renderCentralWalkway(ctx, this.elapsedTime);
      this.orreryRenderer.render(
        ctx,
        this.orrerySystem.orreries,
        selectedLaneId,
        this.elapsedTime,
        this.lastRetrogradeSnapshot
      );
      for (const orrery of this.orrerySystem.orreries) {
        this.spriteRenderer.renderLanePressureColumn(
          ctx,
          orrery,
          this.pressureSystem.getLane(orrery.id),
          orrery.id === selectedLaneId
        );
      }
      for (const arm of this.armSystem.getAllArms()) {
        this.spriteRenderer.renderEpicycleArm(
          ctx,
          arm,
          arm.laneId === selectedLaneId,
          this.elapsedTime
        );
      }
      for (const chamber of this.autoclaveSystem.getAll()) {
        this.spriteRenderer.renderAutoclave(
          ctx,
          chamber,
          chamber.laneId === selectedLaneId,
          this.elapsedTime
        );
      }
      for (const sentry of this.sentrySystem.getAll()) {
        this.spriteRenderer.renderSentry(ctx, sentry, this.noiseSystem.level, this.elapsedTime);
      }
    }
  }
}
