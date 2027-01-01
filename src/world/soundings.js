// One ocean in atlas coordinates. The outer shelf has its own address range beyond the dungeon columns.
import { deckAt } from './earthworks.js';
import { OVERWORLD_WIDTH, FAR_ROOMS, world, pocketAt, OPEN_SEA } from '../core/constants.js';
import { clamp, terrainSmooth as smooth } from '../core/math.js';
import { atSea } from './relief.js';
import { regionAt } from './regions.js';
import { shoal } from './continent.js';
import { inWater, onBridge } from './rivers.js';
import { coast, land, inlandDistance, shift, north, cayDistance, wreckAt, port, dock } from './tide.js';
import { harbourPier } from './harbours.js';

export const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const chartPoint = (p) =>
  pocketAt(p.x, p.y) === 'tide' ? { x: p.x - (p.x >= OPEN_SEA ? OPEN_SEA + 33000 : shift), y: p.y + north } : { x: p.x, y: p.y };
export const address = (p) =>
  p.x >= 0 ? p : { x: p.x + (p.x + shift <= FAR_ROOMS + 60 || p.y >= north + 19900 ? OPEN_SEA + 33000 : shift), y: p.y - north };
export const lagoon = { x: -15700, y: 10650, rx: 1850, ry: 1320, name: 'Glasswater Lagoon' };
export const inReef = (x, y) => Math.hypot((x - lagoon.x) / lagoon.rx, (y - lagoon.y) / lagoon.ry);
export const trench = { x: -22100, y: 10500, name: 'The Starless Trench' };
export const hulk = { x: -6700, y: 10600, name: 'Wreck of the Aurelia' };
export const seaLimit = -32900;

// Use the same land and river masks as walking. Piers extend across otherwise dry harbour tiles.
export function wet(x, y, boat = false) {
  if (x < seaLimit || x > OVERWORLD_WIDTH - 42 || y < 45 || y > world.h - 45) return false;
  if (x < 0) {
    const u = x + shift,
      w = y - north;
    if (cayDistance(u, w) < (boat ? 65 : 3) || wreckAt(u, w)) return false;
    if (Math.abs(u - dock.x) < 500 && Math.abs(w - dock.y) < 350 && harbourPier(u, w)) return false;
    return !coast(u, w, boat ? -34 : -2);
  }
  if (x < port.x + 80 && Math.abs(y - port.y + 96) < 130 && x > port.x - 720) return !harbourPier(x, y);
  if ((!boat && deckAt(x, y)) || onBridge(x, y)) return false;
  if (atSea(x, y, boat ? -32 : -2)) return true;
  if (!inWater(x, y, boat ? -36 : -2)) return false;
  const region = regionAt(x, y).id;
  return region !== 'cinder' && region !== 'ashfall';
}

export function sounding(x, y) {
  const reef = inReef(x, y);
  if (reef < 1) return 26;
  const rift = Math.hypot(x - trench.x, y - trench.y);
  if (rift < 1100) return 232;
  let offshore;
  if (x < 0) {
    const u = x + shift,
      w = y - north;
    offshore = Math.min(cayDistance(u, w), ...land.map((h) => -inlandDistance(h, u, w)), Math.hypot(x - port.x, y - port.y));
  } else {
    if (inWater(x, y) && !atSea(x, y)) return 12;
    offshore = Math.min(-shoal(x, y), Math.hypot(x - port.x, y - port.y));
  }
  const shelf = 16 + smooth(0, 2200, offshore) * (103 + 26 * Math.cos(x * 0.0017 + y * 0.0011) + 15 * Math.sin(y * 0.004));
  const seabed = shelf + (232 - shelf) * (1 - smooth(1100, 3350, rift));
  const wreck = 1 - smooth(440, 1100, Math.hypot(x - hulk.x, y - hulk.y));
  return 26 + (seabed + (65 - seabed) * wreck - 26) * smooth(1, 1.65, reef);
}
export function waterName(p, m) {
  if (range(p, trench) < 1600) return trench.name;
  if (range(p, hulk) < 800) return hulk.name;
  if (inReef(p.x, p.y) < 1) return m > 12 ? 'Nacre · The Sunken City' : lagoon.name;
  if (m > 100) return 'The Midnight Shelf';
  if (m > 45) return 'The Twilight Reach';
  if (p.x > 0 && inWater(p.x, p.y)) return 'River shallows';
  return p.x < 0 && p.y > 12500 ? 'Vesperran Sea' : p.x > 2200 ? 'The Outer Sea' : 'Saltwind Passage';
}
// Find a nearby point by expanding out from the bank. Aim towards the player's facing first.
export function acrossBank(a, landing, boat = false) {
  const p = chartPoint(a);
  if (!landing) {
    if (
      (a.x > OVERWORLD_WIDTH && pocketAt(a.x, a.y) !== 'tide') ||
      wreckAt(a.x, a.y) ||
      a.voyage ||
      a.alt ||
      a.jumpT ||
      a.fallT ||
      a.shaftUntil ||
      a.dive ||
      a.rising ||
      a.y > world.h ||
      a.y < 0
    )
      return;
    if (p.x >= 0) {
      if (!atSea(p.x, p.y, 64) && !inWater(p.x, p.y, 64)) return;
      // The shore search reaches past both rails of a narrow bridge. Check the actual footing before entering water.
      if (onBridge(p.x, p.y)) return;
    }
    if (p.x < 0 && coast(a.x, a.y, 72)) return;
  }
  if (boat && p.x < -300) {
    const u = p.x + shift,
      w = p.y - north;
    if (
      cayDistance(u, w) > 300 &&
      land.every((h) => Math.abs(u - h.x) > h.rx * 1.08 + 180 || Math.abs(w - h.y) > h.ry * 1.08 + 180)
    )
      return;
  }
  for (const r of boat ? [42, 66, 88, 115, 145, 175] : [26, 40, 56, 72])
    for (let i = 0; i < 16; i++) {
      const t = (a.face || 0) + (Math.PI / 8) * (i % 2 ? -(i + 1) / 2 : i / 2);
      const x = p.x + Math.cos(t) * r,
        y = p.y + Math.sin(t) * r;
      if (wet(x, y) === !!landing) continue;
      if (landing && (x < seaLimit || x > OVERWORLD_WIDTH - 42 || y < 45 || y > world.h - 45)) continue;
      const q = address({ x, y });
      if (boat && (wreckAt(q.x, q.y) || onBridge(q.x, q.y))) continue;
      if (!landing || landing(q)) return q;
    }
}
export function swimDepth(v, x, y, keys, dt) {
  const floor = sounding(x, y);
  v.floor = floor;
  const hand = Number(!!(keys & 16)) - Number(!!(keys & 32));
  if (hand) v.auto = 0;
  const direction = hand || v.auto;
  const speed = direction * (hand ? 27 : 36) * (v.boost ? 1.8 : 1);
  v.vz += (speed - v.vz) * (1 - Math.exp(-dt * 9));
  v.metres = clamp(v.metres + v.vz * dt, 0, floor);
  if (v.metres === 0 || v.metres === floor) {
    v.vz = 0;
    if (v.metres === 0) v.auto = 0;
  }
  v.deep = !!(direction > 0 || (!direction && v.metres > 0.3));
  // Reef material blend. Interactions and combat use actual metres.
  v.depth = clamp(v.metres / 26, 0, 1);
}
