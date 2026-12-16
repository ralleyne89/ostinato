import satie from '../tune.json';
export const STEPS = 48, TEETH = satie.teeth;
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const FREQ = TEETH.map(n => { const m = n.match(/([A-G])(#?)(\d)/); return 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12); });
export const SATIE = satie.pins;
export const tune = { pins: [], bySteps: [], own: false };
export function setPins(pins, own = false) {
  tune.pins = pins; tune.own = own;
  tune.bySteps = Array.from({ length: STEPS }, () => []);
  pins.forEach(([s, t], i) => tune.bySteps[s].push({ t, i }));
}
setPins(SATIE);
/* composer: 12 beats by 12 teeth, all in D major pentatonic plus F#, so nothing clashes */
export const ROWS = ['F#6', 'D6', 'B5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'F#4', 'E4', 'D4'].map(n => TEETH.indexOf(n));
export const COLS = 12;
