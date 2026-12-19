// The western ferry is the only entrance. Coasts are sampled identically by the atlas, renderer and movement.
import { OVERWORLD_WIDTH as W } from '../core/constants.js';
export const port = { x: 850, y: 5200 };
export const west = W + 5600;
export const land = [
  ['Bellhaven', 1380, 3490, 1220, 1150, '#55816b'],
  ['Amber Downs', 3150, 2900, 1580, 1420, '#b38148'],
  ['Saltpine Vale', 4560, 4270, 1630, 1650, '#38716a'],
  ['Gullspire', 4300, 1640, 950, 1050, '#596879'],
  ['Redglass Reach', 6370, 3150, 1500, 1380, '#914e52'],
  ['The Last Harbour', 7880, 2260, 1260, 1190, '#514263'],
].map(([name, x, y, rx, ry, color]) => ({ name, x: x + west, y: y + 3000, rx, ry, color }));
export const dock = { x: west + 510, y: 6550 },
  gate = { x: west + 8090, y: 5160 };
export const sea = { deck: 0, crossing: 'idle', unsealed: false, mode: 'idle', stage: 0, breakTime: 0, text: '', level: 1 };
export const arena = { x: west + 4300, y: 12000, r: 650 };
export const rooms = [0, 1, 2].map((i) => ({ ...arena, x: arena.x + 1850 * (i - 1) }));
export const stairs = { x: rooms[0].x - 460, y: arena.y };
export const shrines = [land[1], land[3], land[2]];
export const shore = (a) => 0.96 + 0.045 * Math.sin(5 * a) + 0.04 * Math.sin(9 * a) + 0.028 * Math.cos(13 * a);
export function coast(x, y, r = 0) {
  return land.find((h) => {
    const u = (x - h.x) / h.rx,
      v = (y - h.y) / h.ry;
    return Math.hypot(u, v) + r / Math.min(h.rx, h.ry) < shore(Math.atan2(v, u));
  });
}
export function tideWall(x, y, r) {
  if (wreck({ x, y })) return !atDeck(x, y, r);
  if (y < 10000) return !coast(x, y, r);
  return !rooms.some(
    (h, i) =>
      i <= sea.stage &&
      (Math.hypot(x - h.x, y - h.y) < h.r - r || (i > 0 && x > rooms[i - 1].x && x < h.x && Math.abs(y - h.y) < 116 - r)),
  );
}

// The Mercy broke on a reef south of Redglass. Decks, the skiff and
// causeways use the same measurements on the atlas and in the simulation.
export const anchorage = { x: west + 1070, y: 6920, name: 'Bellhaven skiff' };
export const decks = ['Cargo hold', 'The flooded chapel', 'The quarterdeck'].map((name, i) => ({
  x: west + 6720 + i * 982,
  y: 8650,
  rx: 432,
  ry: 334,
  name,
}));
export const landing = { x: decks[0].x - 330, y: decks[0].y, name: 'Skiff to Bellhaven' };
export const wreck = (p) => p.x > west + 6200 && p.x < west + 9230 && p.y > 8190 && p.y < 9200;
export const atDeck = (x, y, r = 0) =>
  decks.some(
    (h, i) =>
      Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry) < 1 - r / h.ry ||
      (i && sea.deck >= i && x > decks[i - 1].x && x < h.x && Math.abs(y - h.y) < 76 - r),
  );
