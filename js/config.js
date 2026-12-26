/**
 * G0645: Orrery Autoclave — Global Configuration
 * Centralized logical dimensions, palette constants, and gameplay defaults.
 */
export const CONFIG = {
  GAME_ID: 'G0645',
  GAME_TITLE: 'ORRERY AUTOCLAVE',
  SUBTITLE: 'Brass Celestial Sterilization Network',
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,
  MAX_DELTA_SECONDS: 0.05,
  HUD_HEIGHT: 74,
  DECK_TOP: 608,
  PLAYFIELD: {
    TOP: 74,
    BOTTOM: 608,
    LEFT: 0,
    RIGHT: 1280,
  },
  WALKWAY: {
    X: 590,
    Y: 86,
    WIDTH: 100,
    HEIGHT: 510,
    CENTER_X: 640,
  },
};
