import { LEVEL_1 } from './level1.js';
import { LEVEL_2 } from './level2.js';

/**
 * Manages level definitions, active level progression, and clean system resets.
 */
export class LevelManager {
  constructor(levels = [LEVEL_1, LEVEL_2]) {
    this.levels = levels;
    this.currentIndex = 0;
  }

  getCurrentLevel() {
    return this.levels[this.currentIndex] || this.levels[0];
  }

  getLevelCount() {
    return this.levels.length;
  }

  hasNextLevel() {
    return this.currentIndex + 1 < this.levels.length;
  }

  setLevelIndex(index) {
    if (index < 0 || index >= this.levels.length) {
      throw new Error(`Invalid level index: ${index}`);
    }
    this.currentIndex = index;
    return this.getCurrentLevel();
  }

  advanceLevel() {
    if (!this.hasNextLevel()) {
      return null;
    }
    this.currentIndex += 1;
    return this.getCurrentLevel();
  }

  applyCurrentLevel(systems) {
    const level = this.getCurrentLevel();
    systems.orrerySystem.configure(level.lanes);
    systems.armSystem.configure(level.lanes);
    systems.autoclaveSystem.configure(level.lanes);
    systems.pressureSystem.configure(level.lanes);
    systems.sterilizationSystem.configure(level.lanes);
    systems.retrogradeSystem.configure(level.retrograde);
    systems.sentrySystem.configure(level.sentries, level.sentryThresholds);
    systems.noiseSystem.configure(level.noise);
    return level;
  }
}
