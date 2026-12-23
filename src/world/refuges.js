// Town centres and homelands are refuges. The military forts still admit attackers on their approach roads.
import { camps } from './homelands.js';
import { villages } from './coast.js';
import { provinces } from './provinces.js';
import { campfire } from './emberwatch.js';
import { inCity, CITY } from './city.js';
import { harbourGround } from './harbours.js';
import { strongholds, strongholdAt } from './strongholds.js';
import { outlines } from './wards.js';
import { port, dock } from './tide.js';
import { serves } from '../enemies/kinds.js';
import { enemies } from './map.js';
import { collides } from './collision.js';
import { setSupport } from './elevation.js';

const grid = new Map(),
  key = (x, y) => (x >> 10) * 2048 + (y >> 10);
// Who may stay inside: whoever serves somebody, and a boss that has followed a player in.
const allowed = (e) => serves(e) || e.boss || e.dungeonBoss;
function radius(a, r) {
  return { x: a.x, y: a.y, r };
}
// How far a city's walls reach from its plaza. Lumenfall runs 3,075 east: with a fixed 2,450 its eastern end was no
// refuge, and night hunters appeared inside the walls there.
const wallReach = (side) => Math.ceil(Math.max(...outlines[side].map(([x, y]) => Math.hypot(x, y))));
export function refugeAt(x, y, pad = 0) {
  const local = grid.get(key(x, y));
  if (local)
    for (const a of local) if ((x - a.x) ** 2 + (y - a.y) ** 2 < (a.r + pad) ** 2 && (!a.inside || a.inside(x, y, pad))) return a;
}
function relocate(e, centre) {
  const a = Math.atan2(e.y - centre.y, e.x - centre.x);
  for (let extra = 86; extra < 1100; extra += 90)
    for (let i = 0; i < 32; i++) {
      const angle = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.19;
      const x = Math.round(centre.x + (centre.r + extra) * Math.cos(angle)),
        y = Math.round(centre.y + (centre.r + extra) * Math.sin(angle));
      if (refugeAt(x, y, 80) || collides(x, y, (e.r || 18) + 8)) continue;
      e.x = e.homeX = x;
      e.y = e.homeY = y;
      if (e.ai) Object.assign(e.ai, { state: 'idle', returnX: null, returnY: null });
      if (e.patrol?.some((p) => refugeAt(p.x ?? p[0], p.y ?? p[1], 20))) e.patrol = null;
      setSupport(e);
      return;
    }
}
export function setupRefuges() {
  grid.clear();
  const hubs = [
    { ...radius(CITY, 2450), inside: inCity },
    ...strongholds.map((p) => ({ ...radius(p, Math.max(2450, wallReach(p.side))), inside: strongholdAt })),
    ...[dock, port].map((p) => ({ ...radius(p, 1900), inside: harbourGround })),
    radius(campfire, 340),
    ...camps.map((c) => radius(c.fire, 330)),
    ...villages.map((v) => ({
      ...radius(v, 422),
      inside: (x, y, pad) => ((x - v.x) / (408 + pad)) ** 2 + ((y - v.y) / (216 + pad)) ** 2 < 1,
    })),
    ...provinces.map((p) => radius(p, p.kind === 'outpost' ? 180 : p.r - 54)),
  ];
  for (const a of hubs) {
    const r = a.r + 340; // The Shattering reserves a full clearing outside the refuge.
    for (let i = (a.x - r) >> 10; i <= (a.x + r) >> 10; i++)
      for (let j = (a.y - r) >> 10; j <= (a.y + r) >> 10; j++) {
        const k = i * 2048 + j;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(a);
      }
  }
  for (const e of enemies)
    if (!allowed(e)) {
      const hub = refugeAt(e.x, e.y, 28);
      if (hub) relocate(e, hub);
    }
}
// Intercept a charge or a patrol that crosses an inhabited boundary. Pull back to the last free footing.
export function keepPeace(e, x, y, intercept) {
  if (e.hp <= 0 || allowed(e) || !e.ai) return;
  const a = refugeAt(e.x, e.y, e.r || 12);
  if (!a) return;
  intercept?.(e);
  if (e.hp <= 0) return;
  if (!refugeAt(x, y, e.r || 12)) {
    e.x = x;
    e.y = y;
  } else if (Number.isFinite(e.homeX) && !refugeAt(e.homeX, e.homeY, e.r || 12)) {
    e.x = e.homeX;
    e.y = e.homeY;
  } else relocate(e, a);
  if (e.ai.state !== 'return') Object.assign(e.ai, { state: 'return', returnX: e.homeX, returnY: e.homeY });
  if (e.patrol) e.patrolIndex = e.homePatrolIndex || 0;
  setSupport(e);
}
