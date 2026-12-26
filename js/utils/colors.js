/**
 * Steampunk-celestial brass palette and semantic gameplay colors.
 */
export const COLORS = {
  bgVoid: '#090e18',
  bgNavy: '#111a2c',
  bgNavyLight: '#1a2742',
  bgPanel: '#162033',
  bgDeck: '#141923',
  bgCharcoal: '#1c212b',

  brassBright: '#ebca7a',
  brassMid: '#c69c48',
  brassDark: '#7c5c22',
  bronzeDeep: '#4a3615',
  copper: '#ba7041',
  copperBright: '#d98a57',

  ivory: '#f5edd9',
  ivoryMuted: '#bdb299',
  slate: '#5c6b82',
  slateDark: '#2c3547',

  safe: '#46c49e',
  safeDim: 'rgba(70, 196, 158, 0.22)',
  tealMuted: '#3b8c88',
  warn: '#e9a23b',
  warnDim: 'rgba(233, 162, 59, 0.24)',
  danger: '#e05050',
  dangerDim: 'rgba(224, 80, 80, 0.24)',
  celestial: '#6fd3e8',
  celestialDim: 'rgba(111, 211, 232, 0.2)',
  low: '#5b82b8',
};

export function withAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
