// The three bell caves below the Clockwork: a circular floor and a southern stair each. The last one is the dragon's Kiln, with
// the state and the times of its fight.
import { OVERWORLD_WIDTH as W, far, pocketAt } from '../core/constants.js';

const levels = [
  ['Gloamglass Hollow', '#6efebf', far(5400), far(3900)],
  ['Mirrorfrost Vault', '#92dcff', far(11400) - 500, far(3540)],
  ['Kiln of Kings', '#ff9861', far(3250), far(650)],
];
export const dens = levels.map(([name, colour, gx, gy], index) => {
  const x = W + 2300,
    y = 18400 + index * 2200,
    r = index === 2 ? 495 : 396;
  return { x, y, r, name, colour, index, gate: { x: gx + 426, y: gy - 309 }, start: { x, y: y + r + 120 } };
});
export const denAt = (x, y) => (pocketAt(x, y) === 'aerie' ? dens[Math.round((y - 18400) / 2200)] : undefined);
// The stair belongs to the room but remains outside combat until the whole footprint
// crosses the ring. Match guest position packets (tenths) on both peers. Rounding
// both axes can put a player clamped to the inside of the cage 0.071 units past it.
export function onBellFloor(d, avatar) {
  const dx = Math.round(avatar.x * 10) / 10 - d.x;
  const dy = Math.round(avatar.y * 10) / 10 - d.y;
  return Math.hypot(dx, dy) + avatar.r <= d.r + 0.071;
}
export function aerieWall(x, y, r) {
  const d = denAt(x, y);
  if (!d) return true;
  return (
    Math.hypot(x - d.x, y - d.y) > d.r - r &&
    Math.hypot(x - d.start.x, y - d.start.y) > 90 - r &&
    !(Math.abs(x - d.x) < 75 - r && y > d.y + d.r - 85 && y <= d.start.y)
  );
}
// The times of the great scenes in the Kiln, in seconds, for the fight, its pictures and the poses of the heroes.
export const COLLAPSE = 5.15; // Vaelrath falls, and lies there until the floor breaks
export const TOPPLE = 2.15; // his fall: the first part of it
export const CRACKS = 2.15; // the floor cracks: the last part of it
export const SEAL_FALL = 2.65; // between the breaking of the floor and the end of the scene below
export const LANDING = 0.47; // what is left of that when the feet touch the ground
export const HEART_EXPOSED = 0.93; // Vorrakai finishes rising and exposes the heart
export const QUENCH = 1.7; // the hydra sinks
// A tide of ash: how fast it runs, and half the width of its crest.
export const TIDE = { speed: 360, half: 23 };
export const warming = (e) => e.kind === 'hearthwyrm' && aerie.mode === 'hunt' && aerie.total < 3 - 1e-8;
export const aerie = {
  mode: 'idle',
  below: false,
  den: -1,
  phase: 0,
  clock: 0,
  total: 0,
  text: '',
  marks: [],
  count: 0,
  step: 0,
  deathX: 0,
  deathY: 0,
  deathFace: 0,
};
export function rune(d, index) {
  const a = (index * 2 * Math.PI) / 3 + Math.PI / 2;
  return { x: d.x + Math.cos(a) * 142, y: d.y + Math.sin(a) * 142 };
}
export function shelter(d, a, i) {
  return { x: d.x + Math.cos(a + (i * Math.PI * 2) / 3) * 201, y: d.y + Math.sin(a + (i * Math.PI * 2) / 3) * 201 };
}
export function gap(delta, half) {
  // Two escape notches, opposite one another.
  return Math.abs(Math.sin(delta)) < Math.sin(half);
}
