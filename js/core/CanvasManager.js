import { CONFIG } from '../config.js';

/**
 * Manages responsive canvas sizing, device pixel ratio scaling,
 * and screen-to-logical coordinate translation.
 */
export class CanvasManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to obtain Canvas 2D context.');
    }

    this.logicalWidth = CONFIG.LOGICAL_WIDTH;
    this.logicalHeight = CONFIG.LOGICAL_HEIGHT;
    this.dpr = 1;
    this.scaleX = 1;
    this.scaleY = 1;

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, rect.width || this.logicalWidth);
    const cssHeight = Math.max(180, rect.height || this.logicalHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const backingWidth = Math.round(this.logicalWidth * this.dpr);
    const backingHeight = Math.round(this.logicalHeight * this.dpr);

    if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }

    this.scaleX = this.logicalWidth / cssWidth;
    this.scaleY = this.logicalHeight / cssHeight;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Prepare the rendering transform before each frame.
   */
  beginFrame() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Convert pointer client coordinates to logical (1280 x 720) canvas coordinates.
   */
  toLogicalPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const safeWidth = rect.width || this.logicalWidth;
    const safeHeight = rect.height || this.logicalHeight;
    return {
      x: ((clientX - rect.left) / safeWidth) * this.logicalWidth,
      y: ((clientY - rect.top) / safeHeight) * this.logicalHeight,
    };
  }

  setCursor(cursorStyle) {
    if (this.canvas.style.cursor !== cursorStyle) {
      this.canvas.style.cursor = cursorStyle;
    }
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }
}
