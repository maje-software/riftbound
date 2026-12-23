// Crossing catalogue and spatial lookup. The lower path is terrain, the upper one is a continuous ramp, span, ramp.
import { smoothLine } from './rivers.js';
import { provinces } from './provinces.js';
import { onRoad } from './city.js';
const crossings = [
  [`orchard`, `Sunbell Arcade`, `abbey`, 328, 99],
  [`ash`, `Ashguard Causeway`, `basalt`, 266, 91],
  [`rime`, `Rimeglass Crossing`, `ice`, 302, 94],
  [`moss`, `Mosslight Bough`, `root`, 270, 90],
].map(([district, name, style, len, rise]) => {
  const town = provinces.find((p) => p.id === district),
    { x: cx, y: cy } = town.spur,
    side = Math.sign(town.y - cy); // 1: the town lies south of the crossing
  return {
    name,
    district,
    style,
    rise,
    lane: smoothLine([
      [-len - 112, side > 0 ? -58 : 26],
      [-len - 66, -side * 82],
      [-len + 10, -side * 137],
      [-145, -side * 174],
      [-40, -side * 167],
      [0, -side * 105],
      [0, 0],
      [0, side * 154],
    ]),
    town: side,
    id: `arch-` + district,
    kind: `viaduct`,
    cx,
    cy,
    len,
    half: 102,
    x: cx - len,
    y: cy - 68,
    w: len * 2,
    h: 136,
  };
});
export function reservedCrossing(x, y, pad = 0) {
  return crossings.some((r) => Math.abs(x - r.cx) < r.len + 125 + pad && Math.abs(y - r.cy) < 200 + pad);
}
// Whether roads meet both ends and the town's side, and the ground is clear under the deck, across it and along the lane.
function surveyed(site, clear) {
  const { cx, cy, len } = site;
  if (!onRoad(cx - len, cy, 16) || !onRoad(cx + len, cy, 16) || !onRoad(cx, cy + site.town * 154)) return false;
  for (let x = cx - len - 96; x <= cx + len + 96; x += 24)
    for (const dy of [-46, 0, 46]) if (!clear(x, cy + dy, 29)) return false;
  for (let y = cy - 168; y <= cy + 168; y += 24) for (const dx of [-28, 0, 28]) if (!clear(cx + dx, y, 24)) return false;
  return site.lane.every((p) => clear(cx + p.x, cy + p.y, 32));
}
export const spans = [];
const grid = new Map();
const index = (x, y) => (x >> 10) + (y >> 10) * 256;
export function setupSpans(clear) {
  spans.length = 0;
  grid.clear();
  for (const site of crossings) {
    if (!surveyed(site, clear)) continue;
    spans.push(site);
    for (let i = (site.x - 320) >> 10; i <= (site.x + site.w + 320) >> 10; i++)
      for (let j = (site.y - 320) >> 10; j <= (site.y + site.h + 320) >> 10; j++) {
        const cell = i + j * 256;
        if (!grid.has(cell)) grid.set(cell, []);
        grid.get(cell).push(site);
      }
  }
}
export function spanAt(x, y, pad = 0) {
  const near = grid.get(index(x, y));
  if (near) for (const s of near) if (Math.abs(x - s.cx) <= s.len + pad && Math.abs(y - s.cy) <= s.h * 0.5 + pad) return s;
}
// The span that somebody with this heading walks along, or nothing for the road that passes underneath.
export const spanAlong = (x, y, heading, pad = 0) => (Math.abs(heading) > 0.85 ? spanAt(x, y, pad) : undefined);
export const upper = (id) => typeof id === 'string' && id.startsWith('arch');
export function riseAt(s, x) {
  const f = Math.min(1, Math.max(0, (s.len - Math.abs(x - s.cx)) / (s.len - s.half)));
  return s.rise * f;
}
// Crossing the short end on foot commits to the ramp. Crossing a long edge stays below. Rails block lateral exit.
export function crossStep(s, id, px, x, y, r) {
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
