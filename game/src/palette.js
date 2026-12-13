// One palette for the whole game: dusk-violet shrine board, warm gold/teal
// lantern wardens against magenta ash wraiths. Temperature + value separate
// the two sides even in grayscale; every draw call reads colors from here.
export const PAL = {
  ink: '#171126',
  panel: '#221839',
  panelEdge: '#4a3870',
  paper: '#f7ecd2',
  muted: '#b9a8d9',
  gold: '#ffb454',
  goldLit: '#ffe9b0',
  teal: '#2fd4b6',
  tealDark: '#127a68',
  warden: '#ffd166',
  wardenDark: '#b96a1b',
  wraith: '#e5488d',
  wraithDark: '#7c1d4e',
  wraithLit: '#ff9ec4',
  moveFill: 'rgba(64, 156, 255, 0.55)',
  moveEdge: '#7cc0ff',
  rangeFill: 'rgba(255, 64, 64, 0.16)',
  rangeEdge: '#ff5a5a',
  healFill: 'rgba(64, 255, 170, 0.35)',
  tileA: '#3d2f5c',
  tileB: '#352a50',
  forest: '#1f6b4a',
  forestLit: '#37a06b',
  water: '#1d4e7a',
  waterLit: '#3f8fc4',
  rock: '#5a5470',
  rockLit: '#8b84a8',
  shrine: '#8a6a2f',
  shrineLit: '#ffcf6e',
  hpGood: '#51e07a',
  hpBad: '#ff5a5a',
  hpTrack: '#241a3d',
};

export function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
}

export const FONT = {
  hero: '800 44px system-ui, sans-serif',
  title: '800 30px system-ui, sans-serif',
  big: '800 28px system-ui, sans-serif',
  label: '700 20px system-ui, sans-serif',
  small: '600 16px system-ui, sans-serif',
  tiny: '600 13px system-ui, sans-serif',
};
