// Vesperra and the Saltwind Passage: its lands and coasts (one measure for the atlas, the renderer and movement), the
// Crown arena with its vaults and tidegates, and the wreck of the Mercy.
import { OVERWORLD_WIDTH as W } from '../core/constants.js';
export const port = { x: 1700, y: 10400 };
export const west = W + 5600;
// How much of the western sea can be looked at on the charts and travelled to.
// The atlas and sailing physics use one plane. Retain old addresses for quests and saved landmarks.
export const shift = west + 28600,
  north = 7500;
export const westChart = { left: west - 680, right: shift, top: 470, bottom: 19200 };
export const cay = { x: shift - 11800, y: 1990, rx: 710, ry: 459, name: 'Cutlass Cay' };
export function beach(a) {
  return 0.96 + 0.06 * Math.cos(3 * a) + 0.055 * Math.sin(6 * a) + 0.024 * Math.cos(13 * a);
}
export function cayDistance(x, y) {
  const u = (x - cay.x) / cay.rx,
    v = (y - cay.y) / cay.ry;
  return (Math.hypot(u, v) - beach(Math.atan2(v, u))) * cay.ry;
}
export const land = [
  ['Bellhaven', 1380, 3490, 1220, 1150, '#55816b'],
  ['Amber Downs', 3150, 2900, 1580, 1420, '#b38148'],
  ['Saltpine Vale', 4560, 4270, 1630, 1650, '#38716a'],
  ['Gullspire', 4300, 1640, 950, 1050, '#596879'],
  ['Redglass Reach', 6370, 3150, 1500, 1380, '#914e52'],
  ['The Last Harbour', 7880, 2260, 1260, 1190, '#514263'],
].map(([name, x, y, rx, ry, color]) => ({ name, x: west + 2 * x, y: 2 * (y + 3000), rx: 2 * rx, ry: 2 * ry, color }));
export const dock = { x: land[0].x - 870, y: land[0].y + 60 },
  gate = { x: west + 16180, y: 10320 };
// The Stranded Mercy: how many decks are open, and what happens there (idle, battle, cross, clear). See quests/shipwreck.js.
export const ship = { deck: 0, crossing: 'idle' };
export const sea = {
  unsealed: false,
  mode: 'idle',
  stage: 0,
  breakTime: 0,
  broken: false, // the last hall's floor has split
  text: '',
  crownWaveAt: null,
  gyreAt: 0,
  gyreWave: 0,
  gyreMask: 0,
};
const arena = { x: west + 9200, y: 24400, r: 1000 };
export const rooms = [960, 1000, 1080].map((r, i) => ({ ...arena, r, x: arena.x + 2920 * (i - 1) }));
export const vaults = ['The First Bell', 'The Counterweight', 'The Broken Oath'].map((name, i) => ({
  name,
  x: rooms[i].x,
  y: arena.y + (i === 1 ? 1 : -1) * (rooms[i].r + 370),
  r: 272,
  stage: i,
}));
export const crownBounds = (x, y) => Math.abs(x - arena.x) < 4750 && Math.abs(y - arena.y) < 2250;
export const crownSealed = () => sea.mode === 'battle' || sea.mode === 'break';
// The Gyre raises twelve tidegates. Pairs on opposite shores wake in an alternating spiral.
export const gyreGates = Array.from({ length: 12 }, (_, i) => {
  const a = ((i + 0.5) * Math.PI) / 6;
  return { x: arena.x + Math.cos(a) * 774, y: arena.y + Math.sin(a) * 774, a, i };
});
export const gyrePair = () => {
  const index = (sea.gyreWave * 5) % 6;
  return (1 << index) | (1 << (index + 6));
};
export const stairs = { x: rooms[0].x - 460, y: arena.y };
export const shrines = [land[1], land[3], land[2]];
export const shore = (a) => 0.96 + 0.045 * Math.sin(5 * a) + 0.04 * Math.sin(9 * a) + 0.028 * Math.cos(13 * a);
// On overlapping headlands use the deepest inland region, as in the beach painting.
export function inlandDistance(h, x, y) {
  const u = (x - h.x) / h.rx,
    v = (y - h.y) / h.ry;
  const edge = (shore(Math.atan2(v, u)) - Math.sqrt(u * u + v * v)) * Math.min(h.rx, h.ry);
  // Keep Bellhaven's old dry docks at the head of a newly drowned valley.
  // The last 100 units disappear beneath the painted quay and breakwater.
  if (h !== land[0] || x > dock.x + 100) return edge;
  const seaRun = Math.max(0, dock.x - 430 - x);
  const half = 237 + seaRun * (0.32 + 0.08 * Math.sin(seaRun / 112));
  const turn = 0.14 * seaRun * Math.cos(seaRun / 181);
  return Math.min(edge, Math.max(x - dock.x + 312, Math.abs(y - dock.y + 79 + turn) - half));
}
export function coast(x, y, r = 0) {
  let region;
  for (const h of land) {
    if (Math.abs(x - h.x) > 1.08 * h.rx || Math.abs(y - h.y) > 1.08 * h.ry) continue;
    const d = inlandDistance(h, x, y);
    if (d > r) {
      region = h;
      r = d;
    }
  }
  return region;
}
export function tideWall(x, y, r) {
  if (Math.abs(x - cay.x) < 850 && Math.abs(y - cay.y) < 600) return cayDistance(x, y) > -r;
  if (wreckAt(x, y)) return !atDeck(x, y, r);
  if (y < 20000) return !coast(x, y, r);
  if (
    vaults.some(
      (v) =>
        v.stage <= sea.stage &&
        (Math.hypot(x - v.x, y - v.y) < v.r - r || (Math.abs(x - v.x) < 95 - r && (y - v.y) * (y - arena.y) < 0)),
    )
  )
    return false;
  return !rooms.some(
    (h, i) =>
      i <= sea.stage &&
      (Math.hypot(x - h.x, y - h.y) < h.r - r || (i > 0 && x > rooms[i - 1].x && x < h.x && Math.abs(y - h.y) < 116 - r)),
  );
}

// The Mercy broke on a reef south of Redglass. Decks, the skiff and
// causeways use the same measurements on the atlas and in the simulation.
export const anchorage = { x: dock.x - 372, y: dock.y + 226, name: 'Bellhaven skiff' };
export const decks = ['Cargo hold', 'The flooded chapel', 'The quarterdeck'].map((name, i) => ({
  x: west + 10700 + i * 1660,
  y: 18620,
  rx: 704,
  ry: 548,
  name,
}));
export const landing = { x: decks[0].x - 558, y: decks[0].y, name: 'Skiff to Bellhaven' };
export const wreckAt = (x, y) =>
  x > decks[0].x - 750 && x < decks[2].x + 810 && y > decks[0].y - 560 && y < decks[0].y + 630 && !coast(x, y);
export const wreck = (p) => wreckAt(p.x, p.y);
// Only an unbroken deck or its connector supports a landing. Do not treat unrelated pockets as open water.
const atDeck = (x, y, r = 0) =>
  decks.some(
    (h, i) =>
      Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry) < 1 - r / h.ry ||
      (i && ship.deck >= i && x > decks[i - 1].x && x < h.x && Math.abs(y - h.y) < 76 - r),
  );

// The flooded chapel's twelve pools, relative to its deck centre.
export const chapelPools = Array.from({ length: 12 }, (_, i) => {
  const a = 2.4 * i;
  return { x: Math.sin(a) * 438, y: Math.cos(a) * 232 };
});
