// Crossing catalogue and spatial lookup. The lower path is terrain, the upper one is a continuous ramp, span, ramp.
import { smoothLine } from './rivers.js';
import { provinces } from './provinces.js';
import { onRoad } from './city.js';
const crossings = [
  [`orchard`, `Sunbell Arcade`, `abbey`, 328, 99],
  [`ash`, `Ashguard Causeway`, `basalt`, 266, 91],
  [`rime`, `Rimeglass Crossing`, `ice`, 302, 94],
  [`moss`, `Mosslight Bough`, `root`, 270, 90],
].map(([e, t, n, r, i]) => {
  let a = provinces.find((t) => t.id === e),
    { x: o, y: s } = a.spur,
    c = Math.sign(a.y - s);
  return {
    name: t,
    district: e,
    style: n,
    rise: i,
    lane: smoothLine([
      [-r - 112, c > 0 ? -58 : 26],
      [-r - 66, -c * 82],
      [-r + 10, -c * 137],
      [-145, -c * 174],
      [-40, -c * 167],
      [0, -c * 105],
      [0, 0],
      [0, c * 154],
    ]),
    town: c,
    id: `arch-` + e,
    kind: `viaduct`,
    cx: o,
    cy: s,
    len: r,
    half: 102,
    x: o - r,
    y: s - 68,
    w: r * 2,
    h: 136,
  };
});
export function reservedCrossing(x, y, pad = 0) {
  return crossings.some((r) => Math.abs(x - r.cx) < r.len + 125 + pad && Math.abs(y - r.cy) < 200 + pad);
}
function surveyed(site, clear) {
  let { cx: n, cy: r, len: i } = site;
  if (!onRoad(n - i, r, 16) || !onRoad(n + i, r, 16) || !onRoad(n, r + site.town * 154)) return false;
  for (let e = n - i - 96; e <= n + i + 96; e += 24) for (let n of [-46, 0, 46]) if (!clear(e, r + n, 29)) return false;
  for (let e = r - 168; e <= r + 168; e += 24) for (let r of [-28, 0, 28]) if (!clear(n + r, e, 24)) return false;
  return site.lane.every((e) => clear(n + e.x, r + e.y, 32));
}
export const spans = [];
const grid = new Map();
const index = (x, y) => (x >> 10) + (y >> 10) * 256;
export function setupSpans(clear) {
  spans.length = 0;
  grid.clear();
  for (let t of crossings)
    if (surveyed(t, clear)) {
      spans.push(t);
      for (let e = (t.x - 320) >> 10; e <= (t.x + t.w + 320) >> 10; e++)
        for (let n = (t.y - 320) >> 10; n <= (t.y + t.h + 320) >> 10; n++) {
          let r = e + n * 256;
          grid.has(r) || grid.set(r, []);
          grid.get(r).push(t);
        }
    }
}
export function spanAt(x, y, pad = 0) {
  const near = grid.get(index(x, y));
  if (near) for (const s of near) if (Math.abs(x - s.cx) <= s.len + pad && Math.abs(y - s.cy) <= s.h * 0.5 + pad) return s;
}
export const upper = (id) => typeof id === 'string' && id.startsWith('arch');
export function riseAt(s, x) {
  const f = Math.min(1, Math.max(0, (s.len - Math.abs(x - s.cx)) / (s.len - s.half)));
  return s.rise * f;
}
// Crossing the short end on foot commits to the ramp. Crossing a long edge stays below. Rails block lateral exit.
export function crossStep(s, id, px, py, x, y, r) {
  if (!s) return '';
  const side = Math.abs(y - s.cy),
    along = Math.abs(x - s.cx);
  const active = id === s.id;
  if (active && side > s.h / 2 - r && along < s.len - 44) return null;
  if (along > s.len || side > s.h / 2) return '';
  if (active) return id;
  if (along >= s.len - 14 && Math.abs(px - s.cx) > s.len && side <= s.h / 2 - r) return s.id;
  return '';
}
