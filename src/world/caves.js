// The Underroads: cave mouths, halls, tunnels, chasms, crystal veins and what lives down there. Under the ground map (+DEEP).
import { DEEP, far, world } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { chests } from './chests.js';
import { landClear } from './city.js';
import { collides } from './collision.js';
import { wildDecor, worldClear } from './discoveries.js';
import { ledges } from './ledges.js';
import { enemies, trees } from './map.js';
import { smoothLine } from './rivers.js';
import { guardMob } from './sky.js';

export const mouths = []; // { x, y, name } on the ground; the hall below has the same x and y (+DEEP)
export const halls = []; // { x, y, r, seed, kind: entrance | grotto | lake | vault, name }
export const tunnels = []; // { line: [[x, y]...], half, box }
export const chasms = []; // { x, y, r }: too wide to walk over
export const veins = []; // { x, y, id }: crystal to mine
const MOUTHS = [
  ['Hollowroot Descent', 3050, 3350],
  ['Millstone Cellar', 2350, 5750],
  ['The Smoking Throat', 4300, 7600],
  ['Widow’s Well', 8300, 5200],
  ['The Blue Crevasse', 10500, 6300],
  ['Sporefall', 14100, 6600],
  ['The Singing Crack', 16700, 4700],
];
const HALLS = [
  ['grotto', 'The Copper Steps', 4800, 4200, 445],
  ['lake', 'Inkheart Reservoir', 6500, 3750, 530],
  ['grotto', 'The Lantern Exchange', 7900, 3200, 400],
  ['grotto', 'Salt Cathedral', 9250, 4050, 470],
  ['grotto', 'Gallery of Teeth', 3400, 5000, 300],
  ['lake', 'The Sunless Lake', 6300, 6100, 430],
  ['grotto', 'The Bone Market', 9300, 7100, 320],
  ['lake', 'Mirror of the Deep', 12300, 7300, 400],
  ['grotto', 'Choir of Crystals', 15500, 6000, 330],
];
// Which halls a tunnel joins, by name.
const JOINS = [
  ['Hollowroot Descent', 'The Copper Steps'],
  ['The Copper Steps', 'Inkheart Reservoir'],
  ['Inkheart Reservoir', 'The Lantern Exchange'],
  ['The Lantern Exchange', 'Salt Cathedral'],
  ['Salt Cathedral', 'Widow’s Well'],
  ['Salt Cathedral', 'The Blue Crevasse'],
  ['Hollowroot Descent', 'Gallery of Teeth'],
  ['Millstone Cellar', 'Gallery of Teeth'],
  ['Gallery of Teeth', 'The Smoking Throat'],
  ['Gallery of Teeth', 'The Sunless Lake'],
  ['The Smoking Throat', 'The Sunless Lake'],
  ['The Sunless Lake', 'Widow’s Well'],
  ['Widow’s Well', 'The Bone Market'],
  ['The Sunless Lake', 'The Bone Market'],
  ['Widow’s Well', 'The Blue Crevasse'],
  ['The Bone Market', 'Mirror of the Deep'],
  ['The Blue Crevasse', 'Mirror of the Deep'],
  ['Mirror of the Deep', 'Sporefall'],
  ['Sporefall', 'Choir of Crystals'],
  ['Choir of Crystals', 'The Singing Crack'],
];
// Treasure rooms: behind a chasm, so only for those who can fly. [name, from which hall, direction]
const VAULTS = [
  ['The Coffers of Low Tide', 'Salt Cathedral', -1.3],
  ['The Wax Archive', 'The Copper Steps', -1.55],
  ['Vault of the First King', 'Gallery of Teeth', 3.0],
  ['Vault of Drowned Bells', 'The Sunless Lake', 1.5],
  ['Vault of Frost', 'The Blue Crevasse', -1.2],
  ['Vault of Echoes', 'Choir of Crystals', 1.3],
];
export const LAKE = 0.55; // share of a lake hall's radius that is water

export const hallEdge = (h, a) => h.r * (0.9 + 0.06 * Math.sin(a * 4 + h.seed) + 0.05 * Math.sin(a * 7 + h.seed * 3));
// Is there room for a circle of radius r? Flying also crosses water and chasms.
export function inCave(x, y, r = 0, flying = false) {
  if (!flying) {
    for (const c of chasms) if (Math.hypot(x - c.x, y - c.y) < c.r + r * 0.5) return false;
    for (const h of halls) if (h.kind === 'lake' && Math.hypot(x - h.x, (y - h.y) * 1.25) < h.r * LAKE + r * 0.5) return false;
  }
  for (const h of halls) {
    const d = Math.hypot(x - h.x, y - h.y);
    if (d < h.r && d < hallEdge(h, Math.atan2(y - h.y, x - h.x)) - r) return true;
  }
  for (const t of tunnels) {
    if (x < t.box[0] || x > t.box[2] || y < t.box[1] || y > t.box[3]) continue;
    for (let i = 1; i < t.line.length; i++) {
      const [ax, ay] = t.line[i - 1],
        wx = t.line[i][0] - ax,
        wy = t.line[i][1] - ay,
        k = clamp(((x - ax) * wx + (y - ay) * wy) / (wx * wx + wy * wy), 0, 1);
      if (Math.hypot(x - ax - wx * k, y - ay - wy * k) < t.half - r) return true;
    }
  }
  return false;
}
export const hallAt = (x, y) => halls.find((h) => Math.hypot(x - h.x, y - h.y) < h.r);
function dig(a, b, half, rng, wild) {
  const through = [[a.x, a.y]],
    d = Math.hypot(b.x - a.x, b.y - a.y),
    n = Math.max(1, Math.round(d / 420)),
    nx = -(b.y - a.y) / d,
    ny = (b.x - a.x) / d;
  for (let i = 1; i < n; i++) {
    const off = (rng() - 0.5) * wild;
    through.push([a.x + ((b.x - a.x) * i) / n + nx * off, a.y + ((b.y - a.y) * i) / n + ny * off]);
  }
  through.push([b.x, b.y]);
  const line = smoothLine(through)
      .filter((p, i, all) => i % 3 === 0 || i === all.length - 1)
      .map((p) => [p.x, p.y]),
    xs = line.map((p) => p[0]),
    ys = line.map((p) => p[1]);
  tunnels.push({
    line,
    half,
    box: [Math.min(...xs) - half, Math.min(...ys) - half, Math.max(...xs) + half, Math.max(...ys) + half],
  });
}

// Runs once at startup, called by main.js. Needs the finished ground map: mouths look for a free place.
export function setupCaves() {
  const rng = createRng(deriveSeed(worldSeed, 'caves'));
  for (const [name, x, y] of MOUTHS) {
    const spot = freeSpot(far(x), far(y), 80);
    mouths.push({ name, ...spot });
    halls.push({ x: spot.x, y: spot.y + DEEP, r: 230, seed: rng() * 99, kind: 'entrance', name });
  }
  for (const [kind, name, x, y, r] of HALLS)
    halls.push({ x: far(x), y: far(y) + DEEP, r: Math.round(r * 1.3), seed: rng() * 99, kind, name });
  const named = (name) => halls.find((h) => h.name === name);
  for (const [a, b] of JOINS) dig(named(a), named(b), 88, rng, 330);
  for (const [name, from, angle] of VAULTS) {
    const a = named(from),
      far = a.r + 620,
      h = { x: a.x + Math.cos(angle) * far, y: a.y + Math.sin(angle) * far, r: 210, seed: rng() * 99, kind: 'vault', name };
    halls.push(h);
    dig(a, h, 80, rng, 0);
    chasms.push({ x: a.x + Math.cos(angle) * (a.r + 200), y: a.y + Math.sin(angle) * (a.r + 200), r: 150 });
  }
  // Keep the original 16 chest and vein IDs stable.
  const annex = [...HALLS.slice(0, 4).map((h) => h[1]), ...VAULTS.slice(0, 2).map((h) => h[0])];
  halls.sort((a, b) => Number(annex.includes(a.name)) - Number(annex.includes(b.name)));
  // Life, treasure and crystal.
  halls.forEach((h, i) => {
    const vault = h.kind === 'vault',
      legacyId = 2000 + i,
      onFoot = (tries = 40) => {
        for (let k = 0; k < tries; k++) {
          const a = rng() * 6.283,
            r = h.r * (0.35 + rng() * 0.5),
            x = h.x + Math.cos(a) * r,
            y = h.y + Math.sin(a) * r;
          if (inCave(x, y, 34)) return { x, y };
        }
        return { x: h.x + h.r * 0.7, y: h.y };
      };
    if (h.kind !== 'entrance') {
      const at = h.kind === 'lake' ? onFoot() : { x: h.x, y: h.y - 30 };
      chests.push({ ...at, rarity: vault ? 'Rare' : 'Common', opened: false, legacyId });
      const hard = 1 + h.x / 24000;
      for (let k = 0; k < (vault ? 1 : 4); k++) {
        const p = onFoot(),
          kind = vault ? 'crystalGolem' : k % 2 ? 'gloomSeer' : 'caveCrawler',
          hp = Math.round({ crystalGolem: 1500, gloomSeer: 210, caveCrawler: 260 }[kind] * hard);
        enemies.push(
          guardMob(kind, p.x, p.y, hp, {
            guardId: legacyId,
            damage: { crystalGolem: 40, gloomSeer: 16, caveCrawler: 20 }[kind],
            ...(kind === 'gloomSeer' ? { range: 240, shotCd: 1 } : {}),
            ...(kind === 'crystalGolem' ? { r: 34, speed: 78, rare: true } : {}),
          }),
        );
      }
    }
    for (let k = 0; k < (vault ? 4 : 2); k++) veins.push({ ...onFoot(), id: i + '-' + k });
  });
  // A few hunters in the tunnels.
  tunnels.forEach((t, i) => {
    if (i >= JOINS.length) return;
    for (const part of [0.3, 0.65]) {
      const at = Math.floor(t.line.length * (part + rng() * 0.12));
      // A shifted entrance can pull a tunnel through a lake. Keep both hunters together on the nearest dry segment.
      const dry = ([x, y]) => inCave(x - 34, y - 12, 20) && inCave(x + 34, y + 12, 20);
      let pair = t.line[at];
      for (let step = 1; !dry(pair) && step < t.line.length; step++) {
        const left = t.line[at - step],
          right = t.line[at + step];
        if (left && dry(left)) pair = left;
        else if (right && dry(right)) pair = right;
      }
      if (!dry(pair)) continue;
      const [x, y] = pair;
      for (const side of [-1, 1])
        enemies.push(
          guardMob('caveCrawler', x + side * 34, y + side * 12, Math.round(230 * (1 + x / 24000)), {
            damage: 19,
            respawnDelay: 70,
          }),
        );
    }
  });
  digBellRoad();
}
// The nearest place to (x, y) with nothing within `pad`: no tree, water, road, landmark or enemy camp.
export function freeSpot(x, y, pad) {
  for (let i = 0; i < 2500; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i) * 34,
      q = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
    if (
      q.y > 300 &&
      q.y < world.h - 300 &&
      worldClear(q.x, q.y, 260) &&
      landClear(q.x, q.y, pad + 30) &&
      [0, 1, 2, 3, 4, 5, 6, 7].every((k) => !collides(q.x + Math.cos(k * 0.785) * pad, q.y + Math.sin(k * 0.785) * pad, 30)) &&
      // Also no tree just south of it, whose crown would hide it.
      !trees.some((t) => Math.hypot(t.x - q.x, t.y - q.y - 70) < pad + 120) &&
      !wildDecor.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < pad + 50) &&
      !chests.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < pad + 150) &&
      !enemies.some((t) => Math.hypot(t.homeX - q.x, t.homeY - q.y) < pad + 10) &&
      !mouths.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < pad + 300) &&
      !ledges.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < pad + 320)
    )
      return { x: Math.round(q.x), y: Math.round(q.y) };
  }
  return { x, y };
}

// The bell road branches south from the two central halls. Added after seeded
// generation, so all old veins, chests and vault crossings stay put.
export const belfries = [];
export const lowerNames = ['Bellfoundry', 'The Ember Loom', 'Pearl Ossuary', 'Silkmoth Hollow', 'Sunken Choir'];
export const pitches = ['Dawn', 'Tide', 'Ash'];
export const noteColors = ['#ffd16d', '#55fdeb', '#ff886d'];
export const tune = [1, 2, 0, 1];
function digBellRoad() {
  const [market, mirror] = ['The Bone Market', 'Mirror of the Deep'].map((n) => halls.find((h) => h.name === n));
  const south = [
    [16220, 14660, 455, 'foundry'],
    [18450, 15160, 490, 'forge'],
    [20800, 15870, 525, 'pearl'],
    [16540, 17050, 510, 'silk'],
    [18800, 18000, 660, 'choir'],
  ].map(([x, y, r, style], i) => ({ x, y: y + DEEP, r, style, name: lowerNames[i], seed: 16 * i + 18, kind: 'grotto' }));
  halls.push(...south);
  const [hub, fire, shell, silk, organ] = south;
  const rng = createRng(deriveSeed(worldSeed, 'bell road'));
  for (const [from, to] of [
    [market, hub],
    [mirror, shell],
    [hub, fire],
    [fire, shell],
    [shell, organ],
    [organ, silk],
    [silk, hub],
    [fire, organ],
  ])
    dig(from, to, 108, rng, 260);
  for (const [i, h] of [silk, shell, fire].entries()) belfries.push({ x: h.x, y: h.y, note: i, name: h.name });
  for (let i = 0; i < 3; i++)
    belfries.push({ x: organ.x + (i - 1) * 226, y: organ.y + (i === 1 ? -90 : 55), note: i, play: true, name: organ.name });
  for (let i = 0; i < south.length; i++) {
    const h = south[i];
    for (let j = 0; j < 3; j++) {
      const a = 2.095 * j + 0.4 * i;
      veins.push({ id: 'forge-' + i + '-' + j, x: h.x + Math.cos(a) * h.r * 0.67, y: h.y + Math.sin(a) * h.r * 0.67 });
    }
  }
}
