/**
 * Explicit high-level game states and validated state transitions.
 */
export const STATES = Object.freeze({
  MENU: 'MENU',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  LEVEL_INTRO: 'LEVEL_INTRO',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

const ALLOWED_TRANSITIONS = Object.freeze({
  [STATES.MENU]: [STATES.HOW_TO_PLAY, STATES.LEVEL_INTRO, STATES.PLAYING],
  [STATES.HOW_TO_PLAY]: [STATES.MENU, STATES.PAUSED, STATES.LEVEL_INTRO],
  [STATES.LEVEL_INTRO]: [STATES.PLAYING, STATES.MENU, STATES.HOW_TO_PLAY],
  [STATES.PLAYING]: [
    STATES.PAUSED,
    STATES.LEVEL_COMPLETE,
    STATES.GAME_OVER,
    STATES.VICTORY,
    STATES.LEVEL_INTRO,
    STATES.MENU,
  ],
  [STATES.PAUSED]: [STATES.PLAYING, STATES.HOW_TO_PLAY, STATES.MENU, STATES.LEVEL_INTRO],
  [STATES.LEVEL_COMPLETE]: [STATES.LEVEL_INTRO, STATES.PLAYING, STATES.VICTORY, STATES.MENU],
  [STATES.GAME_OVER]: [STATES.PLAYING, STATES.LEVEL_INTRO, STATES.MENU],
  [STATES.VICTORY]: [STATES.LEVEL_INTRO, STATES.PLAYING, STATES.MENU],
});

export class GameStateManager {
  constructor(initialState = STATES.MENU) {
    this.current = initialState;
    this.previous = null;
    this.payload = null;
    this.listeners = new Set();
  }

  transition(nextState, payload = null) {
    if (!Object.values(STATES).includes(nextState)) {
      throw new Error(`Invalid game state: ${String(nextState)}`);
    }

    if (nextState === this.current && payload === null) {
      return false;
    }

    const allowed = ALLOWED_TRANSITIONS[this.current] || [];
    if (nextState !== this.current && !allowed.includes(nextState)) {
      throw new Error(`Disallowed state transition: ${this.current} -> ${nextState}`);
    }

    const prev = this.current;
    this.previous = prev;
    this.current = nextState;
    this.payload = payload;

    for (const listener of this.listeners) {
      listener(nextState, prev, payload);
    }
    return true;
  }

  onChange(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  is(state) {
    return this.current === state;
  }

  isGameplayActive() {
    return this.current === STATES.PLAYING;
  }

  canPause() {
    return this.current === STATES.PLAYING || this.current === STATES.PAUSED;
  }

  canRestart() {
    return (
      this.current === STATES.PLAYING ||
      this.current === STATES.PAUSED ||
      this.current === STATES.GAME_OVER ||
      this.current === STATES.LEVEL_COMPLETE
    );
  }
}
