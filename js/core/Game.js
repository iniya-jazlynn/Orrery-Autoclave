import { CanvasManager } from './CanvasManager.js';
import { GameLoop } from './GameLoop.js';
import { GameStateManager, STATES } from './GameState.js';
import { InputManager } from '../systems/InputManager.js';
import { OrrerySystem } from '../systems/OrrerySystem.js';
import { ArmSystem } from '../systems/ArmSystem.js';
import { AutoclaveSystem } from '../systems/AutoclaveSystem.js';
import { PressureSystem } from '../systems/PressureSystem.js';
import { SterilizationSystem } from '../systems/SterilizationSystem.js';
import { RetrogradeSystem, ORBIT_PHASES } from '../systems/RetrogradeSystem.js';
import { SentrySystem } from '../systems/SentrySystem.js';
import { NoiseSystem } from '../systems/NoiseSystem.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { LevelManager } from '../levels/LevelManager.js';
import { BackgroundRenderer } from '../rendering/BackgroundRenderer.js';
import { MenuRenderer } from '../rendering/MenuRenderer.js';
import { OrreryRenderer } from '../rendering/OrreryRenderer.js';
import { SpriteRenderer } from '../rendering/SpriteRenderer.js';
import { HUDRenderer } from '../rendering/HUDRenderer.js';
import { EffectsRenderer } from '../rendering/EffectsRenderer.js';
import { MenuUI } from '../ui/Menu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { TutorialGuide } from '../ui/Tutorial.js';
import { NotificationManager } from '../ui/Notifications.js';

/**
 * Root game coordinator managing canvas, loop, state, levels, systems, and rendering.
 */
export class Game {
  constructor(canvas, overlayRoot) {
    this.canvasManager = new CanvasManager(canvas);
    this.ctx = this.canvasManager.ctx;
    this.overlayRoot = overlayRoot;
    this.state = new GameStateManager(STATES.MENU);
    this.elapsedTime = 0;
    this.levelElapsedTime = 0;
    this.totalRunTime = 0;
    this.totalTraysSterilized = 0;
    this.audio = new AudioSystem();
    this.muted = this.audio.muted;
    this.levelOutcomeHandled = false;
    this.prevAlignedByLane = new Map();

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
    this.collisionSystem = new CollisionSystem();
    this.levelManager = new LevelManager();

    this.interactiveZones = [];
    this.lastRetrogradeSnapshot = this.retrogradeSystem.getSnapshot();

    this.backgroundRenderer = new BackgroundRenderer();
    this.menuRenderer = new MenuRenderer();
    this.orreryRenderer = new OrreryRenderer();
    this.spriteRenderer = new SpriteRenderer();
    this.hudRenderer = new HUDRenderer();
    this.effectsRenderer = new EffectsRenderer();
    this.tutorialGuide = new TutorialGuide();
    this.notifications = new NotificationManager();
    this.howToPlayReturnState = STATES.MENU;

    this.menuUI = new MenuUI(overlayRoot, {
      onStartGame: () => this.startNewGame(),
      onHowToPlay: () => this.openHowToPlay(),
      onCloseHowToPlay: () => this.state.transition(this.howToPlayReturnState),
      onBeginLevel: () => this.state.transition(STATES.PLAYING),
      onContinueAfterLevel: () => this.advanceAfterLevelComplete(),
      onRestartLevel: () => this.restartCurrentLevel(),
      onReturnToMenu: () => this.state.transition(STATES.MENU),
      onToggleMute: () => this.toggleMute(),
    });

    this.pauseMenu = new PauseMenu(overlayRoot, {
      onResume: () => this.state.transition(STATES.PLAYING),
      onRestart: () => this.restartCurrentLevel(),
      onHowToPlay: () => this.openHowToPlay(),
      onToggleMute: () => this.toggleMute(),
      onMainMenu: () => this.state.transition(STATES.MENU),
    });

    this.loadLevel(0);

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

  loadLevel(index) {
    this.levelManager.setLevelIndex(index);
    const level = this.levelManager.applyCurrentLevel({
      orrerySystem: this.orrerySystem,
      armSystem: this.armSystem,
      autoclaveSystem: this.autoclaveSystem,
      pressureSystem: this.pressureSystem,
      sterilizationSystem: this.sterilizationSystem,
      retrogradeSystem: this.retrogradeSystem,
      sentrySystem: this.sentrySystem,
      noiseSystem: this.noiseSystem,
    });
    this.levelElapsedTime = 0;
    this.levelOutcomeHandled = false;
    this.prevAlignedByLane.clear();
    this.input.resetTransient();
    this.notifications.reset();
    this.effectsRenderer.reset();
    this.tutorialGuide.configure(Boolean(level.enableTutorial));
    this.lastRetrogradeSnapshot = this.retrogradeSystem.getSnapshot();
    this.refreshInteractiveZones();
    return level;
  }

  refreshInteractiveZones() {
    this.interactiveZones = this.hudRenderer.buildZones(
      {
        muted: this.muted,
        totalTargets: this.autoclaveSystem.getTotalCount(),
      },
      {
        onToggleMute: () => this.toggleMute(),
        onPause: () => this.handleInputAction('pause'),
        onRestart: () => this.handleInputAction('restart'),
        onSwitchLane: () => this.handleInputAction('switch_target'),
        onToggleSterilize: () => this.toggleSelectedAutoclave(),
      }
    );
  }

  startNewGame() {
    this.audio.unlock();
    this.audio.playClick();
    this.totalRunTime = 0;
    this.totalTraysSterilized = 0;
    this.loadLevel(0);
    this.state.transition(STATES.LEVEL_INTRO);
  }

  advanceAfterLevelComplete() {
    this.audio.playClick();
    if (this.levelManager.hasNextLevel()) {
      this.levelManager.advanceLevel();
      this.loadLevel(this.levelManager.currentIndex);
      this.state.transition(STATES.LEVEL_INTRO);
    } else {
      this.audio.playVictory();
      this.state.transition(STATES.VICTORY, {
        totalTime: this.totalRunTime,
        totalSterilized: this.totalTraysSterilized,
        finalSentryState: this.sentrySystem.getHighestState(),
      });
    }
  }

  openHowToPlay() {
    this.audio.playClick();
    if (this.state.current !== STATES.HOW_TO_PLAY) {
      this.howToPlayReturnState = this.state.current;
    }
    this.state.transition(STATES.HOW_TO_PLAY);
  }

  restartCurrentLevel() {
    this.audio.playClick();
    this.loadLevel(this.levelManager.currentIndex);
    this.state.transition(STATES.PLAYING);
    this.notifications.push('Chamber reset — ready for operation.', 'info', 2.0);
  }

  toggleMute() {
    this.muted = this.audio.toggleMute();
    this.refreshInteractiveZones();
    return this.muted;
  }

  toggleSelectedAutoclave(targetChamber = null) {
    const chamber = targetChamber || this.autoclaveSystem.getSelected();
    if (!chamber) {
      return;
    }
    const arm = this.armSystem.getArm(chamber.laneId);
    const isSafe = this.pressureSystem.isSafe(chamber.laneId);
    const isBlocked = Boolean(this.lastRetrogradeSnapshot?.blockedByLane?.get(chamber.laneId));
    const canEngage = Boolean(arm && arm.isAligned && isSafe && !isBlocked);
    const res = chamber.toggleEngage(canEngage);
    if (res.changed) {
      this.audio.playEngage(res.engaged);
      this.noiseSystem.addSpike(this.noiseSystem.config.engageSpike, {
        x: chamber.x,
        y: chamber.y,
      });
      this.effectsRenderer.spawnSteamBurst(chamber.x, chamber.y, 7);
      this.notifications.push(res.reason, res.engaged ? 'safe' : 'info', 2.2);
    } else if (res.reason) {
      this.audio.playWarn();
      this.notifications.push(res.reason, 'warn', 2.2);
    }
  }

  buildHUDModel() {
    const level = this.levelManager.getCurrentLevel();
    const selectedChamber = this.autoclaveSystem.getSelected();
    const selectedLaneId = selectedChamber ? selectedChamber.laneId : null;
    const timeRemaining =
      typeof level.timeLimitSeconds === 'number'
        ? Math.max(0, level.timeLimitSeconds - this.levelElapsedTime)
        : null;
    return {
      levelNumber: level.number,
      levelTitle: level.title,
      objectiveShort: level.objectiveShort,
      completedTargets: this.autoclaveSystem.getCompletedCount(),
      totalTargets: this.autoclaveSystem.getTotalCount(),
      levelTime: this.levelElapsedTime,
      timeRemaining,
      retrograde: this.lastRetrogradeSnapshot,
      noiseLevel: this.noiseSystem.level,
      noiseBand: this.noiseSystem.getBand(),
      sentryState: this.sentrySystem.getHighestState(),
      sentryAwareness: this.sentrySystem.getMaxAwareness(),
      selectedChamber,
      selectedArm: selectedLaneId ? this.armSystem.getArm(selectedLaneId) : null,
      selectedPressure: selectedLaneId ? this.pressureSystem.getLane(selectedLaneId) : null,
      muted: this.muted,
      notification: this.notifications.getActive(),
    };
  }

  handleInputAction(action) {
    if (action === 'toggle_mute') {
      this.toggleMute();
      if (this.state.is(STATES.MENU)) {
        this.menuUI.renderMainMenu({ muted: this.muted });
      } else if (this.state.is(STATES.PAUSED)) {
        this._renderPauseOverlay();
      }
      return;
    }

    if (action === 'escape') {
      if (this.state.is(STATES.HOW_TO_PLAY)) {
        this.audio.playClick();
        this.state.transition(this.howToPlayReturnState);
        return;
      }
      if (this.state.canPause()) {
        const next = this.state.is(STATES.PLAYING) ? STATES.PAUSED : STATES.PLAYING;
        this.state.transition(next);
      }
      return;
    }

    if (action === 'pause' && this.state.canPause()) {
      const next = this.state.is(STATES.PLAYING) ? STATES.PAUSED : STATES.PLAYING;
      this.state.transition(next);
      return;
    }

    if (action === 'restart' && this.state.canRestart()) {
      this.restartCurrentLevel();
      return;
    }

    if (action === 'confirm') {
      if (this.state.is(STATES.LEVEL_INTRO)) {
        this.state.transition(STATES.PLAYING);
      } else if (this.state.is(STATES.LEVEL_COMPLETE)) {
        this.advanceAfterLevelComplete();
      } else if (this.state.is(STATES.GAME_OVER)) {
        this.restartCurrentLevel();
      }
      return;
    }

    if (!this.state.isGameplayActive()) {
      return;
    }

    if (action === 'switch_target') {
      if (this.autoclaveSystem.cycleSelection()) {
        const sel = this.autoclaveSystem.getSelected();
        if (sel) {
          this.notifications.push(`Selected ${sel.label} (${sel.tray.id})`, 'info', 1.8);
        }
      }
    } else if (action === 'activate') {
      this.toggleSelectedAutoclave();
    }
  }

  processCanvasPointer() {
    const ptr = this.input.pointer;
    const hoveredZone = this.collisionSystem.hitTestZones(ptr.x, ptr.y, this.interactiveZones);
    const hoveredChamber = this.collisionSystem.hitTestAutoclaves(
      ptr.x,
      ptr.y,
      this.autoclaveSystem.getAll()
    );
    const hoveredOrrery = this.collisionSystem.hitTestOrreries(
      ptr.x,
      ptr.y,
      this.orrerySystem.orreries
    );

    const isInteractive = Boolean(hoveredZone || hoveredChamber || hoveredOrrery);
    this.canvasManager.setCursor(isInteractive ? 'pointer' : 'default');

    if (ptr.isDown && hoveredZone && hoveredZone.holdAction) {
      this.input.setHeldControlAction(hoveredZone.holdAction);
    } else if (ptr.isDown && !hoveredZone) {
      this.input.setHeldControlAction(null);
    }

    const clicks = this.input.consumeClicks();
    for (const click of clicks) {
      const zone = this.collisionSystem.hitTestZones(click.x, click.y, this.interactiveZones);
      if (zone) {
        if (zone.onClick) {
          zone.onClick();
        }
        if (zone.holdAction) {
          this.input.setHeldControlAction(zone.holdAction);
        }
        continue;
      }

      const chamber = this.collisionSystem.hitTestAutoclaves(
        click.x,
        click.y,
        this.autoclaveSystem.getAll()
      );
      if (chamber) {
        this.autoclaveSystem.selectLane(chamber.laneId);
        this.toggleSelectedAutoclave(chamber);
        continue;
      }

      const orrery = this.collisionSystem.hitTestOrreries(
        click.x,
        click.y,
        this.orrerySystem.orreries
      );
      if (orrery) {
        this.autoclaveSystem.selectLane(orrery.id);
      }
    }
  }

  _renderPauseOverlay() {
    const level = this.levelManager.getCurrentLevel();
    this.pauseMenu.render({
      levelNumber: level.number,
      levelTitle: level.title,
      completedTargets: this.autoclaveSystem.getCompletedCount(),
      totalTargets: this.autoclaveSystem.getTotalCount(),
      muted: this.muted,
    });
  }

  handleStateChange(nextState, _prevState, payload) {
    if (nextState === STATES.MENU) {
      this.input.resetTransient();
      this.menuUI.renderMainMenu({ muted: this.muted });
    } else if (nextState === STATES.HOW_TO_PLAY) {
      const backLabel =
        this.howToPlayReturnState === STATES.PAUSED
          ? 'Return to Pause Menu'
          : this.howToPlayReturnState === STATES.LEVEL_INTRO
            ? 'Back to Level Briefing'
            : 'Return to Main Menu';
      this.menuUI.renderHowToPlay({ backLabel });
    } else if (nextState === STATES.LEVEL_INTRO) {
      this.input.resetTransient();
      this.menuUI.renderLevelIntro(this.levelManager.getCurrentLevel());
    } else if (nextState === STATES.PAUSED) {
      this.input.resetTransient();
      this._renderPauseOverlay();
    } else if (nextState === STATES.LEVEL_COMPLETE) {
      this.input.resetTransient();
      this.menuUI.renderLevelComplete(payload);
    } else if (nextState === STATES.GAME_OVER) {
      this.input.resetTransient();
      this.menuUI.renderGameOver(payload);
    } else if (nextState === STATES.VICTORY) {
      this.input.resetTransient();
      this.menuUI.renderVictory(payload);
    } else if (nextState === STATES.PLAYING) {
      this.menuUI.clear();
    }
  }

  triggerGameOver(reason, tip) {
    if (this.levelOutcomeHandled || !this.state.isGameplayActive()) {
      return;
    }
    this.levelOutcomeHandled = true;
    this.audio.playGameOver();
    const level = this.levelManager.getCurrentLevel();
    this.state.transition(STATES.GAME_OVER, {
      reason,
      tip,
      levelNumber: level.number,
      levelTitle: level.title,
    });
  }

  triggerLevelComplete() {
    if (this.levelOutcomeHandled || !this.state.isGameplayActive()) {
      return;
    }
    this.levelOutcomeHandled = true;
    this.audio.playTrayComplete();
    this.totalRunTime += this.levelElapsedTime;
    this.totalTraysSterilized += this.autoclaveSystem.getCompletedCount();
    const level = this.levelManager.getCurrentLevel();
    this.state.transition(STATES.LEVEL_COMPLETE, {
      levelNumber: level.number,
      levelTitle: level.title,
      levelTime: this.levelElapsedTime,
      completedTargets: this.autoclaveSystem.getCompletedCount(),
      totalTargets: this.autoclaveSystem.getTotalCount(),
      hasNextLevel: this.levelManager.hasNextLevel(),
      sentryState: this.sentrySystem.getHighestState(),
    });
  }

  update(dt) {
    this.audio.update(dt);
    if (!this.state.is(STATES.PAUSED)) {
      this.elapsedTime += dt;
    }

    if (this.state.isGameplayActive()) {
      this.levelElapsedTime += dt;
      const currentLevel = this.levelManager.getCurrentLevel();
      if (
        typeof currentLevel.timeLimitSeconds === 'number' &&
        this.levelElapsedTime >= currentLevel.timeLimitSeconds
      ) {
        this.triggerGameOver(
          'Orbital Sterilization Window Expired',
          'Engage Lane A first and let it sterilize while you switch (TAB/Q or click) to align and pressurize Lane B.'
        );
        this.input.endFrame();
        return;
      }

      this.notifications.update(dt);
      this.processCanvasPointer();

      const selectedLaneId = this.autoclaveSystem.getSelectedLaneId();
      const retro = this.retrogradeSystem.update(dt, this.orrerySystem, this.armSystem);
      this.lastRetrogradeSnapshot = retro;

      if (retro.phaseChanged) {
        if (retro.phase === ORBIT_PHASES.WARNING) {
          this.audio.playRetrogradeWarning();
          this.notifications.push('Retrograde planetary reversal imminent!', 'warn', 3.0);
        } else if (retro.phase === ORBIT_PHASES.RETROGRADE) {
          this.audio.playWarn();
          this.notifications.push(
            'RETROGRADE ACTIVE — Arms reverse drift & amplify mechanical noise!',
            'warn',
            3.2
          );
        } else if (retro.phase === ORBIT_PHASES.PROGRADE) {
          this.audio.playClick();
          this.notifications.push('Prograde orbit restored — stable window open.', 'safe', 2.4);
        }
      }

      this.orrerySystem.update(dt, retro.orbitalDirection, retro.speedMultiplier);

      const armDir = this.input.getArmDirection();
      const armResult = this.armSystem.update(
        dt,
        selectedLaneId,
        armDir,
        retro.orbitalDirection,
        retro.driftMultiplier
      );

      // Visual & audio chime when an arm newly locks into alignment
      for (const arm of this.armSystem.getAllArms()) {
        const wasAligned = Boolean(this.prevAlignedByLane.get(arm.laneId));
        if (arm.isAligned && !wasAligned) {
          this.audio.playAlignLock();
          const tip = arm.getTipPosition();
          this.effectsRenderer.spawnAlignmentPulse(tip.x, tip.y);
        }
        this.prevAlignedByLane.set(arm.laneId, arm.isAligned);
      }

      if (armResult.anyAdjusting) {
        this.audio.playGearTick(retro.phase === ORBIT_PHASES.RETROGRADE);
      }

      const planetCollisions = this.collisionSystem.detectPlanetaryArmCollisions(
        this.orrerySystem,
        this.armSystem
      );
      if (retro.phase === ORBIT_PHASES.RETROGRADE && planetCollisions.size > 0) {
        for (const laneId of planetCollisions) {
          retro.blockedByLane.set(laneId, true);
        }
      }

      const pressureDir = this.input.getPressureDirection();
      const pressureResult = this.pressureSystem.update(
        dt,
        selectedLaneId,
        pressureDir,
        this.autoclaveSystem
      );

      if (pressureResult.breachedLaneId) {
        this.triggerGameOver(
          'Autoclave Overpressure Rupture',
          'Vent excess pressure (S / Down Arrow) whenever the gauge rises past the SAFE band into HIGH or CRITICAL.'
        );
        this.input.endFrame();
        return;
      }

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

      for (const completed of sterilizeResult.completedNow) {
        this.audio.playTrayComplete();
        this.effectsRenderer.spawnSteamBurst(completed.x, completed.y, 16, '#46c49e');
        this.effectsRenderer.spawnAlignmentPulse(completed.x, completed.y);
        this.notifications.push(`${completed.tray.id} STERILIZED AND SEALED!`, 'safe', 3.0);
      }

      for (const interrupted of sterilizeResult.interruptedNow) {
        this.audio.playWarn();
        this.noiseSystem.addSpike(this.noiseSystem.config.interruptSpike, {
          x: interrupted.x,
          y: interrupted.y,
        });
        this.effectsRenderer.spawnSteamBurst(interrupted.x, interrupted.y, 8, '#e9a23b');
        this.notifications.push(
          `${interrupted.label} interrupted: ${interrupted.statusReason}`,
          'warn',
          2.6
        );
      }

      if (this.autoclaveSystem.areAllCompleted()) {
        this.triggerLevelComplete();
        this.input.endFrame();
        return;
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

      for (const wave of this.noiseSystem.consumeWaves()) {
        this.effectsRenderer.spawnSoundWave(wave.x, wave.y, wave.strength);
      }

      const sterilizingChambers = this.autoclaveSystem
        .getAll()
        .filter((c) => c.state === 'STERILIZING');
      this.effectsRenderer.update(dt, sterilizingChambers);

      this.collisionSystem.evaluateSentryProximity(
        this.sentrySystem.getAll(),
        noiseState.origin,
        noiseState.level
      );
      const sentryResult = this.sentrySystem.update(dt, noiseState.level, noiseState.origin);
      if (sentryResult.triggeredSentry) {
        this.triggerGameOver(
          'Sound-Sensitive Sentry Awakened',
          'Pause adjustments briefly to let mechanical noise decay, especially during Retrograde cycles or when a sentry passes nearby.'
        );
      }
    } else {
      this.canvasManager.setCursor('default');
      this.input.consumeClicks();
    }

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
      this.effectsRenderer.render(ctx);

      const hudModel = this.buildHUDModel();
      this.hudRenderer.render(ctx, hudModel, this.interactiveZones, this.input.pointer);
      this.tutorialGuide.render(ctx, hudModel);
    }
  }
}
