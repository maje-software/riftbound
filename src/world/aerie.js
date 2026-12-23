// Three volcanic tubes below the Clockwork, each with a circular floor and a southern escape stair.
import { OVERWORLD_WIDTH as W, far } from '../core/constants.js';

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
export const denAt = (x, y) =>
  x > W + 410 && x < W + 4260 && y > 17200 && y < 24000 ? dens[Math.round((y - 18400) / 2200)] : undefined;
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
export const SEAL_FALL = 2.65; // seconds between the breaking of the Kiln's floor and the landing below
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
