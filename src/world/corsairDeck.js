// The decks of captured pirate ships: one level hull for each ship that is being boarded, in a row under the raid halls.
import { OVERWORLD_WIDTH, POCKETS } from '../core/constants.js';

const STERN = -700,
  BEAM = 285;
// One berth for every member of the largest party.
export const berths = Array.from({ length: 4 }, (_, index) => ({
  index,
  x: OVERWORLD_WIDTH + 6600 + index * 4200,
  y: (POCKETS.corsair.top + POCKETS.corsair.bottom) / 2,
}));
export const berthAt = (p) => berths.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
// Half the width of the planks at this distance from amidships: bevelled at the stern, rounded towards the bow.
export function halfBeam(u) {
  if (u < -620) return BEAM - (-620 - u) * 1.1;
  return u > 300 ? BEAM * (1 - ((u - 300) / 480) ** 2) : BEAM;
}
// The rail as a list of [x, y] around amidships, `out` beyond the walkable planks. The walls and the picture share it.
export function railing(out = 0) {
  const side = [];
  for (let u = STERN; u < 780; u += 20) side.push([u, halfBeam(u) + out]);
  side[0][0] -= out;
  return [...side, [780 + out, 0], ...side.reverse().map(([x, y]) => [x, -y])];
}
export function deckWall(x, y, r) {
  const b = berthAt({ x, y }),
    u = x - b.x;
  return u - r < STERN || Math.abs(y - b.y) + r > halfBeam(u + Math.sign(u) * r);
}
// Places on a deck, around amidships.
export const CHEST = { x: 590, y: 0 },
  PLANK = { x: -655, y: 0 },
  LANDING = { x: -520, y: 0 };
export const STATIONS = {
  corsairCaptain: [[430, 0]],
  corsair: [
    [60, 0],
    [150, -165],
    [150, 165],
  ],
  corsairGunner: [
    [325, -165],
    [325, 165],
  ],
};
