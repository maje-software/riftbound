// Vesperra chart and terrain share this coastline.
import { terrainSmooth as smooth } from '../core/math.js';
import { stations, townPaths } from './pilots.js';
import { scarps } from './scarps.js';
import { land, shore, dock, gate, anchorage, inlandDistance } from './tide.js';
export function outline(g, h) {
  g.beginPath?.();
  for (let j = 0; j < 288; j++) {
    const a = (j * Math.PI) / 144,
      dx = Math.cos(a) * h.rx,
      dy = Math.sin(a) * h.ry;
    let r = shore(a);
    if (h === land[0] && dx < 0 && Math.abs(dy) < 1400) {
      // Trace the inlet from the same signed distance that excludes land and paints the beach.
      let lo = 0,
        hi = r;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        if (inlandDistance(h, h.x + mid * dx, h.y + mid * dy) > 0) lo = mid;
        else hi = mid;
      }
      r = lo;
    }
    g.lineTo(h.x + dx * r, h.y + dy * r);
  }
  g.closePath();
}
const [a, b, c, d, e] = land;
const gull = scarps.find((s) => s.name === 'Gullspire Bluffs');
const glass = scarps.find((s) => s.name === 'Redglass Shelf');
export const roads = [
  [dock, a],
  [a, b],
  [b, gull],
  [gull, d],
  [b, c],
  [c, glass],
  [glass, e],
  [e, gate],
];

// The settlements stand just outside the beacons' guard patrols.
const site = (i, dx, dy, name) => ({ x: land[i].x + dx * (i ? 2 : 1), y: land[i].y + dy * (i ? 2 : 1), name });
// grade: how high their streets lie (world/landforms.js levels the ground there).
export const villages = [
  { ...site(0, -70, -40, 'Bellhaven Quay'), grade: 17 },
  { ...site(1, -730, -280, 'Honeywell Mill'), grade: 26 },
  { ...site(2, -530, 550, 'The Tar Kiln'), grade: 19 },
  { ...site(3, 600, -130, 'The Gull Tower'), grade: 55 },
  { ...site(4, 455, 670, 'Glassblower’s Row'), grade: 35 },
  { ...site(5, -350, -440, 'Widows’ Watch'), grade: 57 },
];
// The house and the work yard of each village but Bellhaven: where they stand, from the middle of the square, and the ground they
// cover as seen from the front, so that nobody walks over a roof: [left, top, right, bottom] around their foot. No trail leads
// through them. render/vesperra.js paints them.
const TOWER = [-100, -235, 100, 6];
const built = [
  null,
  { house: [-142, -90, TOWER], yard: [248, -86, [-112, -150, 112, 6], [-170, -38, -102, 22], [102, -38, 170, 22]] },
  { house: [-274, -6, [-120, -195, 120, 7]], yard: [284, 30, [-130, -60, 134, 18], [-78, -195, 110, -60]] },
  { house: [-76, -210, TOWER], yard: [152, -84, [-125, -170, 125, 82]] },
  { house: [-262, -30, [-100, -162, 100, 6]], yard: [152, -84, [-150, -140, -15, 16], [-15, -80, 145, 16]] },
  { house: [-142, -90, TOWER], yard: [152, -84, [-165, -75, 165, 18], [-95, -206, 95, -75]] },
];
const walls = [];
for (const [i, v] of villages.entries())
  for (const part in built[i]) {
    const [dx, dy, ...covers] = built[i][part],
      foot = (v[part] = { x: v.x + dx, y: v.y + dy });
    for (const [l, t, r, b] of covers) walls.push([foot.x + l, foot.y + t, foot.x + r, foot.y + b]);
  }
export const villageWall = (x, y, r = 0) =>
  walls.some(([left, top, right, bottom]) => x + r > left && x - r < right && y + r > top && y - r < bottom);
export const bells = [site(0, 330, 533, 'Wave'), site(0, -60, 690, 'Keel'), site(0, 440, 190, 'Gull')];
export const harbourTune = [2, 0, 1]; // the order in which they are rung: "A gull rides a wave under the keel"
// The love letters. next: what the one found here says about another.
export const secrets = [
  { ...site(1, -350, -930, 'Reed boat'), next: 'LOOK BELOW SALTPINE' },
  { ...site(2, 280, 1020, 'Tar barrel'), next: 'LOOK WEST OF GULLSPIRE' },
  { ...site(3, -570, -385, 'Kite spool'), next: 'LOOK EAST OF REDGLASS' },
  { ...site(4, 1030, -130, 'Wine bottle'), next: 'LOOK ABOVE HONEYWELL' },
];
const marks = [...bells, ...secrets];
export const townGround = (x, y) =>
  villages.some((h, i) => Math.abs(h.x - x) < (i === 0 ? 510 : 421) && Math.abs(h.y - y) < 286) ||
  marks.some((h) => Math.hypot(x - h.x, y - h.y) < 104) ||
  Math.hypot(x - dock.x, y - dock.y) < 180 ||
  Math.hypot(x - anchorage.x, y - anchorage.y) < 160;

// One path for the painter and for contact sounds, before projecting each point onto the slopes: the roads, then a path from each
// village to the road past its land's middle, then those to the stations. A path that meets a road ends on it, wherever it winds.
let paths;
export function coastTrails() {
  if (paths) return paths;
  paths = roads.map(trail);
  const onRoad = paths.flat(),
    away = (p, h) => Math.hypot(p.x - h.x, p.y - h.y),
    exits = land.map((h) => onRoad.reduce((a, b) => (away(b, h) < away(a, h) ? b : a)));
  for (const [i, v] of villages.entries()) paths.push(trail([v, exits[i]], paths.length));
  for (const [i, k, across] of townPaths) paths.push(trail([across ? exits[k] : villages[k], stations[i]], paths.length));
  return paths;
}
// n: the number of the trail, which sets how it winds.
function trail([a, b], n) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy),
    steps = Math.ceil(len / 24);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const wiggle = Math.sin(Math.PI * t) * Math.sin(6 * t + n) * Math.min(52, len * 0.075);
    let x = a.x + dx * t - (dy / len) * wiggle,
      y = a.y + dy * t + (dx / len) * wiggle;
    // Turn into each cut before climbing. The stone treads on both approaches follow this centreline.
    const pass = a.pass ? a : b.pass ? b : null;
    if (pass) {
      const u = a.pass ? t : 1 - t,
        slope = Math.sign((a.pass ? b : a).y - pass.y);
      const bend = smooth(0, 0.58, u),
        run = len * 0.73 * u;
      x += (pass.x + Math.sin((slope * run) / 80 + pass.seed) * 12 - x) * (1 - bend);
      y += (pass.y + slope * run - y) * (1 - bend);
    }
    return { x, y };
  });
}
