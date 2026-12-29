// The Skyreach: floating islands above the clouds, wind rings between them, who lives there. Above the ground map (+SKY).
import { OVERWORLD_WIDTH, SKY, SOUTHLANDS, far, world } from '../core/constants.js';
import { uplink } from './helix.js';
import { clamp } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { rimWall, depth } from './umbrage.js';
import { chests } from './chests.js';
import { enemies, mobAt } from './map.js';
import { waypoints } from './waypoints.js';

export const SANCTUM = { x: far(10550), y: far(4550) + SKY, r: 400 };
export const islands = []; // { x, y, r, seed, kind: sanctum | meadow | ruin | crystal | storm }
export const sailCourse = [];
export const launchPad = { x: SANCTUM.x + 208, y: SANCTUM.y };
export const raceSeconds = 30;
export const windRings = []; // { id, x, y, angle }: three in a row between two islands
export const aeris = { x: SANCTUM.x, y: SANCTUM.y - 120, name: 'AERIS · KEEPER OF WINDS', color: '#4f8fd0' };

// Distance from the middle to the edge in a direction: islands are not round.
export const islandEdge = (o, a) =>
  o.r * (0.86 + 0.08 * Math.sin(a * 3 + o.seed) + 0.06 * Math.sin(a * 5 + o.seed * 2.3) + 0.04 * Math.sin(a * 9 + o.seed * 4));
export function islandAt(x, y, r = 0) {
  if (Math.hypot(x - uplink.x, y - uplink.y) < uplink.r - r) return uplink;
  for (const o of islands) {
    const dx = x - o.x,
      dy = y - o.y,
      most = o.r * 1.05;
    if (dx * dx + dy * dy >= most * most) continue; // nearly all of them: this runs for every step taken in the sky
    if (Math.hypot(dx, dy) < islandEdge(o, Math.atan2(dy, dx)) - r * 0.6) return o;
  }
  return null;
}
export const guardMob = (kind, x, y, hp, extra) =>
  mobAt(
    kind,
    x,
    y,
    hp,
    { speed: 105, respawnDelay: 120, ...extra },
    { aggroRadius: 360, leashDistance: 560, returnSpeed: 1.5 },
  );

// Runs once at startup, called by main.js.
export function setupSky() {
  // This course clears the Lumenfall peaks in all world seeds.
  const offsets = [
    [780, 0],
    [1500, -720],
    [850, -1380],
    [-460, -1380],
    [-1200, -600],
    [-650, 220],
    [-80, 815],
    [0, 0],
  ];
  for (const [dx, dy] of offsets) {
    const prev = sailCourse.at(-1) || launchPad;
    const x = SANCTUM.x + dx,
      y = SANCTUM.y + dy;
    sailCourse.push({ x, y, angle: Math.atan2(y - prev.y, x - prev.x) });
  }
  const rng = createRng(deriveSeed(worldSeed, 'sky'));
  islands.push({ ...SANCTUM, seed: 1.7, kind: 'sanctum' });
  // One island somewhere in each field of a grid 14 fields wide (8 rows over the old continent, more over the Southern
  // Reaches), unless it would touch another.
  const row = SOUTHLANDS / 8;
  for (let i = 0; i < 14 * Math.ceil(world.h / row); i++) {
    const r = 165 + rng() * 150,
      x = ((i % 14) + 0.15 + rng() * 0.7) * (OVERWORLD_WIDTH / 14),
      y = (Math.floor(i / 14) + 0.2 + rng() * 0.6) * row,
      o = { x: clamp(x, 420, OVERWORLD_WIDTH - 420), y: SKY + clamp(y, 420, world.h - 420), r, seed: rng() * 99 };
    o.kind = ['meadow', 'ruin', 'crystal', 'storm'][Math.floor(rng() * 4)];
    if (rng() < 0.12 || islands.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < q.r + r + 190)) continue;
    islands.push(o);
  }
  // Relocate, never delete, islands above a summit or the sealed basin. Stable indices keep chest IDs intact.
  const clear = (x, y, r) => !rimWall(x, y - SKY, r, true) && depth(x, y - SKY) > 1.2;
  for (const o of islands) {
    if (clear(o.x, o.y, o.r + 60)) continue;
    for (let j = 1; j < 220; j++) {
      const x = o.x + Math.cos(j * 2.4) * (340 + 22 * j),
        y = o.y + Math.sin(j * 2.4) * (340 + 22 * j);
      if (
        y < SKY + 420 ||
        !clear(x, y, o.r + 60) ||
        islands.some((q) => q !== o && Math.hypot(q.x - x, q.y - y) < q.r + o.r + 190)
      )
        continue;
      Object.assign(o, { x, y });
      break;
    }
  }
  // Break up the new long crossings with sheltered landing islands. Append them last
  // so adding wind rests cannot renumber treasure on the original sky route.
  const breeze = createRng(deriveSeed(worldSeed, 'wind rests'));
  for (let j = 0; j < 22; j++)
    for (let i = 0; i < 27; i++) {
      const x = (i + 0.24 + breeze() * 0.52) * (OVERWORLD_WIDTH / 27);
      const y = SKY + (j + 0.24 + breeze() * 0.52) * (world.h / 22);
      const r = 135 + 95 * breeze();
      if (breeze() < 0.22 || !clear(x, y, r + 64)) continue;
      if (islands.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < (o.r + r + 980) ** 2)) continue;
      islands.push({ x, y, r, seed: breeze() * 99, kind: 'meadow' });
    }
  // From each island to its nearest neighbour: three rings of wind.
  const pairs = new Set();
  islands.forEach((a, i) => {
    const near = islands.map((b, j) => [Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r, j]).filter(([, j]) => j !== i);
    let first, second;
    for (const candidate of near) {
      if (!first || candidate[0] < first[0]) {
        second = first;
        first = candidate;
      } else if (!second || candidate[0] < second[0]) second = candidate;
    }
    for (const [, j] of [first, second]) {
      const b = islands[j],
        key = Math.min(i, j) + '-' + Math.max(i, j);
      if (pairs.has(key)) continue;
      pairs.add(key);
      const angle = Math.atan2(b.y - a.y, b.x - a.x),
        d = Math.hypot(b.x - a.x, b.y - a.y),
        from = a.r + 70,
        span = d - a.r - b.r - 140;
      if (span < 60) continue;
      let crosses = false;
      for (let s = 0; s < d; s += 96)
        if (!clear(a.x + Math.cos(angle) * s, a.y + Math.sin(angle) * s, 60)) {
          crosses = true;
          break;
        }
      if (crosses) continue;
      for (let k = 0; k < 3; k++) {
        const at = from + (span * k) / 2;
        windRings.push({ id: key + '-' + k, x: a.x + Math.cos(angle) * at, y: a.y + Math.sin(angle) * at, angle });
      }
    }
  });
  waypoints.push({ id: 'sky', name: 'The Skyreach Sanctum', x: SANCTUM.x, y: SANCTUM.y + 130 });
  // Every island but the meadows hides a chest, guarded by what the wind brought.
  const kinds = {
    ruin: ['galeWraith', 'ramSentinel'],
    crystal: ['galeWraith', 'galeWraith'],
    storm: ['ramSentinel', 'galeWraith'],
  };
  islands.forEach((o, i) => {
    if (!kinds[o.kind]) return;
    const legacyId = 1000 + i;
    chests.push({ x: o.x, y: o.y - 20, rarity: o.kind === 'storm' ? 'Rare' : 'Common', opened: false, legacyId });
    const n = o.kind === 'storm' ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const kind = kinds[o.kind][k % 2],
        a = (k * 6.283) / n + 0.5,
        ranged = kind === 'galeWraith',
        hp = (ranged ? 330 : 520) * (o.kind === 'storm' ? 1.4 : 1);
      enemies.push(
        guardMob(kind, o.x + Math.cos(a) * o.r * 0.5, o.y + Math.sin(a) * o.r * 0.5, Math.round(hp), {
          guardId: legacyId,
          damage: ranged ? 20 : 28,
          ...(ranged ? { range: 270, shotCd: 1 } : { r: 22 }),
        }),
      );
    }
  });
}
