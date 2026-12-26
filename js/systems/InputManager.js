/**
 * Unified keyboard and mouse input manager with edge-triggered actions,
 * continuous hold queries, focus-loss reset, and logical canvas hit coordinates.
 */
const PREVENT_SCROLL_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'Tab',
]);

export class InputManager {
  constructor(canvasManager, isGameplayActiveFn) {
    this.canvasManager = canvasManager;
    this.canvas = canvasManager.canvas;
    this.isGameplayActiveFn = isGameplayActiveFn;

    this.heldCodes = new Set();
    this.pressedQueue = new Set();
    this.actionListeners = new Set();

    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
      inside: false,
    };
    this.pendingClicks = [];
    this.heldControlAction = null;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onBlur);

    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  onAction(callback) {
    this.actionListeners.add(callback);
    return () => this.actionListeners.delete(callback);
  }

  _emitAction(action) {
    for (const cb of this.actionListeners) {
      cb(action);
    }
  }

  _onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const code = event.code;
    const isPlaying = this.isGameplayActiveFn();

    if (isPlaying && PREVENT_SCROLL_CODES.has(code)) {
      event.preventDefault();
    }

    if (!this.heldCodes.has(code)) {
      this.heldCodes.add(code);
      this.pressedQueue.add(code);

      if (code === 'KeyP' || code === 'Escape') {
        this._emitAction(code === 'Escape' ? 'escape' : 'pause');
      } else if (code === 'KeyR' && !event.repeat) {
        this._emitAction('restart');
      } else if ((code === 'Tab' || code === 'KeyQ') && isPlaying) {
        event.preventDefault();
        this._emitAction('switch_target');
      } else if ((code === 'Space' || code === 'KeyE') && isPlaying) {
        event.preventDefault();
        this._emitAction('activate');
      } else if (code === 'KeyM') {
        this._emitAction('toggle_mute');
      } else if (code === 'Enter') {
        // Avoid double-activating focused HTML overlay buttons when pressing Enter
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'BUTTON') {
          this._emitAction('confirm');
        }
      }
    }
  }

  _onKeyUp(event) {
    this.heldCodes.delete(event.code);
  }

  _onBlur() {
    this.heldCodes.clear();
    this.pressedQueue.clear();
    this.pointer.isDown = false;
    this.heldControlAction = null;
  }

  _onPointerMove(event) {
    const pt = this.canvasManager.toLogicalPoint(event.clientX, event.clientY);
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;
    this.pointer.inside = true;
  }

  _onPointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    const pt = this.canvasManager.toLogicalPoint(event.clientX, event.clientY);
    this.pointer.x = pt.x;
    this.pointer.y = pt.y;
    this.pointer.isDown = true;
    this.pointer.inside = true;
    this.pendingClicks.push({ x: pt.x, y: pt.y });
  }

  _onPointerUp() {
    this.pointer.isDown = false;
    this.heldControlAction = null;
  }

  _onPointerLeave() {
    this.pointer.inside = false;
  }

  isHeld(code) {
    return this.heldCodes.has(code);
  }

  getArmDirection() {
    let dir = 0;
    if (this.isHeld('ArrowLeft') || this.isHeld('KeyA') || this.heldControlAction === 'arm_ccw') {
      dir -= 1;
    }
    if (this.isHeld('ArrowRight') || this.isHeld('KeyD') || this.heldControlAction === 'arm_cw') {
      dir += 1;
    }
    return dir;
  }

  getPressureDirection() {
    let dir = 0;
    if (this.isHeld('ArrowUp') || this.isHeld('KeyW') || this.heldControlAction === 'pressure_up') {
      dir += 1;
    }
    if (this.isHeld('ArrowDown') || this.isHeld('KeyS') || this.heldControlAction === 'pressure_down') {
      dir -= 1;
    }
    return dir;
  }

  setHeldControlAction(action) {
    this.heldControlAction = action;
  }

  consumeClicks() {
    if (this.pendingClicks.length === 0) {
      return [];
    }
    const clicks = this.pendingClicks.slice();
    this.pendingClicks.length = 0;
    return clicks;
  }

  resetTransient() {
    this.heldCodes.clear();
    this.pressedQueue.clear();
    this.pendingClicks.length = 0;
    this.pointer.isDown = false;
    this.heldControlAction = null;
  }

  endFrame() {
    this.pressedQueue.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
  }
}
