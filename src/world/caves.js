// The Underroads: cave mouths, halls, tunnels, chasms, crystal veins and what lives down there. Under the ground map (+DEEP).
import { deckAt, tileAt } from './earthworks.js';
import { skylights } from './crossings.js';
import { carveUnderlands, localRock, wildFloor, insidePass, inPool, ropes, roofs } from './underlands.js';
import { inBasin, keepWall, blackwakeAt, sideDoors } from './citadel.js';
import { chasms as fractures, cavePits as chasms, cavePitAt, openCut, overChasm } from './chasms.js';
import { harbourGround } from './harbours.js';
import { DEEP, OVERWORLD_WIDTH, far, world } from '../core/constants.js';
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
// A cave mouth uses its painted ellipse. The whole cut behind a lift platform connects to the hall.
export const THROAT = { rx: 56, ry: 35 };
export const nearHole = (a) => mouths.find((m) => !m.tint && Math.hypot(a.x - m.x, a.y - m.y) < 85);
const liftCuts = new Map();
export function openingAt(x, y) {
  if (y < 0 || y > world.h || deckAt(x, y)) return;
  for (const m of mouths) {
    if (m.tint) {
      if (overChasm(liftCuts.get(m), x, y)) return m;
    } else if (Math.abs(x - m.x) < THROAT.rx && ((x - m.x) / THROAT.rx) ** 2 + ((y - m.y) / THROAT.ry) ** 2 < 1) return m;
  }
  return openCut(x, y);
}
// A jump can clear the opening. Guests wait for the same contact their host checks.
export const shaftAtFeet = (a) => !a.alt && !a.jumpT && !a.surfaceId && !a.caged && openingAt(a.x, a.y);
// Keep the same footprint below the rim. A haul shaft has a second, bottomless pit
// through its floor. Where necessary slide toward the rope until both feet clear it.
export function belowMouth(m, a) {
  const dx = a.x - m.x,
    dy = a.y - m.y;
  const n = Math.ceil(Math.hypot(dx, dy) / 8);
  for (let i = n; i > 0; i--) {
    const x = m.x + (dx * i) / n,
      y = m.y + DEEP + (dy * i) / n;
    if (!collides(x, y, a.r + 8)) return { x, y };
  }
  return { x: m.x, y: m.y + DEEP };
}
export const halls = []; // { x, y, r, seed, kind: entrance | grotto | lake | vault, name }
export const tunnels = []; // { line: [[x, y]...], half, box }
export { chasms };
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
// The last two say what stands in it (render/bellworks.js) and what a sign there reads.
const HALLS = [
  ['grotto', 'The Copper Steps', 4800, 4200, 445, 'cogs'],
  ['lake', 'Inkheart Reservoir', 6500, 3750, 530, 'eye'],
  ['grotto', 'The Lantern Exchange', 7900, 3200, 400, 'cogs'],
  ['grotto', 'Salt Cathedral', 9250, 4050, 470, 'organ'],
  ['grotto', 'Gallery of Teeth', 3400, 5000, 300, 'jaw'],
  ['lake', 'The Sunless Lake', 6300, 6100, 430],
  ['grotto', 'The Bone Market', 9300, 7100, 320, 'market', '↓  BELLFOUNDRY  ·  SOUTH TUNNEL'],
  ['lake', 'Mirror of the Deep', 12300, 7300, 400, 'eye', '↓  PEARL OSSUARY  ·  SOUTH TUNNEL'],
  ['grotto', 'Choir of Crystals', 15500, 6000, 330, 'organ'],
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
export function inCave(x, y, r = 0, flying = false, jumping = false) {
  if (x < r || x > OVERWORLD_WIDTH - r || y < DEEP + r || y > DEEP + world.h - r) return false;
  if (inBasin(x, y, r)) return !keepWall(x, y, r, flying);
  // Allow a boot to cross the join between a mined square and the irregular edge of a hall.
  if (tileAt(x, y)?.tunnel || deckAt(x, y)) return true;
  if (r > 0 && (tileAt(x - r, y)?.tunnel || tileAt(x + r, y)?.tunnel ||
    tileAt(x, y - r)?.tunnel || tileAt(x, y + r)?.tunnel)) return true;
  const cell = localRock(x, y);
  if (!cell && roofs.length) return false;
  if (!flying) {
    if (!jumping && cavePitAt(x, y, r * 0.5)) return false;
    if (cell && inPool(cell, x, y, r * 0.5)) return false;
    for (const h of cell ? cell.old : halls)
      if (h.kind === 'lake' && Math.hypot(x - h.x, (y - h.y) * 1.25) < h.r * LAKE + r * 0.5) return false;
  }
  if (cell && wildFloor(cell, x, y, r)) return true;
  for (const h of cell ? cell.old : halls) {
    if (h.line) {
      if (insidePass(h, x, y, r)) return true;
    } else {
      const d = Math.hypot(x - h.x, y - h.y);
      if (d < h.r && d < hallEdge(h, Math.atan2(y - h.y, x - h.x)) - r) return true;
    }
  }
  if (!cell) for (const t of tunnels) if (insidePass(t, x, y, r)) return true;
  return false;
}
export const hallAt = (x, y) =>
  blackwakeAt(x, y) ||
  halls.find((h) => Math.hypot(x - h.x, y - h.y) < h.r) ||
  ropes.find((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < 260 ** 2) ||
  localRock(x, y)?.rooms.find((o) => o.name && (x - o.x) ** 2 + (y - o.y) ** 2 < 566 ** 2);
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
    const spot = clearSpot(far(x), far(y), 80, (u, v, r) => !harbourGround(u, v, r));
    mouths.push({ name, ...spot });
    halls.push({ x: spot.x, y: spot.y + DEEP, r: 230, seed: rng() * 99, kind: 'entrance', name });
  }
  for (const [kind, name, x, y, r, decor, sign] of HALLS)
    halls.push({ x: far(x), y: far(y) + DEEP, r: Math.round(r * 1.3), seed: rng() * 99, kind, name, decor, sign });
  const named = (name) => halls.find((h) => h.name === name);
  for (const [a, b] of JOINS) dig(named(a), named(b), 88, rng, 330);
  for (const [name, from, angle] of VAULTS) {
    const a = named(from),
      reach = a.r + 620,
      h = { x: a.x + Math.cos(angle) * reach, y: a.y + Math.sin(angle) * reach, r: 210, seed: rng() * 99, kind: 'vault', name };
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
      const hard = 1 + h.x / 48000;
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
          guardMob('caveCrawler', x + side * 34, y + side * 12, Math.round(230 * (1 + x / 48000)), {
            damage: 19,
            respawnDelay: 70,
          }),
        );
    }
  });
  digBellRoad();
  digShafts();
  for (const m of mouths) {
    const c = liftCuts.get(m);
    skylights.push(c ? { x: c.x, y: c.y, rx: c.rx, ry: c.ry, cut: c, m } : { ...THROAT, x: m.x, y: m.y, m });
  }
  for (const c of fractures) if (c.launch) skylights.push({ x: c.x, y: c.y, rx: c.rx, ry: c.ry, cut: c, m: c.launch });
  const routes = createRng(deriveSeed(worldSeed, 'blackwake'));
  for (const door of sideDoors) dig(named(door.name), door, 149, routes, 227);
}
// Spatial buckets only for scenery that is stationary during the placement pass.
// Never scan the entire new forest for each candidate outside a cave.
const placement = new WeakMap();
function occupied(list, x, y, radius) {
  let grid = placement.get(list);
  if (!grid || grid.sizeAtBuild !== list.length) {
    grid = new Map();
    for (const a of list) {
      const k = (a.x >> 9) + (a.y >> 9) * 512;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(a);
    }
    grid.sizeAtBuild = list.length;
    placement.set(list, grid);
  }
  for (let row = (y - radius) >> 9; row <= (y + radius) >> 9; row++)
    for (let col = (x - radius) >> 9; col <= (x + radius) >> 9; col++) {
      const bucket = grid.get(col + row * 512);
      if (bucket?.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < radius * radius)) return true;
    }
  return false;
}
// The nearest place to (x, y) with nothing within `pad`: no tree, water, road, landmark or enemy camp.
export function clearSpot(x, y, pad, allowed = null) {
  for (let i = 0; i < 2500; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(i) * 34,
      q = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
    if (
      q.y > 300 &&
      q.y < world.h - 300 &&
      (!allowed || allowed(q.x, q.y, pad)) &&
      worldClear(q.x, q.y, 260) &&
      landClear(q.x, q.y, pad + 30) &&
      [0, 1, 2, 3, 4, 5, 6, 7].every((k) => !collides(q.x + Math.cos(k * 0.785) * pad, q.y + Math.sin(k * 0.785) * pad, 30)) &&
      // Also no tree just south of it, whose crown would hide it.
      !occupied(trees, q.x, q.y + 70, pad + 120) &&
      !occupied(wildDecor, q.x, q.y, pad + 50) &&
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
const lowerNames = ['Bellfoundry', 'The Ember Loom', 'Pearl Ossuary', 'Silkmoth Hollow', 'Sunken Choir'];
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
  ].map(([x, y, r, style], i) => ({
    x: 2 * x,
    y: 2 * y + DEEP,
    r,
    style,
    name: lowerNames[i],
    seed: 16 * i + 18,
    kind: 'grotto',
  }));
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

// The lift opens into a shelf at the bottom of the cut. Walk around the dark
// centre to mine the crystal seam or follow the old haul road to a known hall.
function digShafts() {
  const rng = createRng(deriveSeed(worldSeed, 'haul roads'));
  for (const [i, [name, x, y, destination, tint]] of [
    ['The Rootwell', 17500, 12440, 'The Copper Steps', '#9dffca'],
    ['The Rime Cage', 35260, 29630, 'The Ember Loom', '#96ecff'],
    ['The Glowspindle', 54230, 18150, 'Choir of Crystals', '#f9aaff'],
  ].entries()) {
    const cut = fractures.find((c) => c.x === x && c.y === y);
    const anchor = cut.south[cut.n / 2][1];
    const m = { x, y: Math.ceil(anchor) + 65, name, tint, destination };
    liftCuts.set(m, cut);
    mouths.push(m);
    const h = { x, y: m.y + DEEP, r: 470, kind: 'entrance', name, seed: 7 + i * 5 };
    halls.push(h);
    const link = halls.find((a) => a.name === destination);
    dig(h, link, 105, rng, 230);
    chasms.push({ x, y: h.y - 185, r: 114, shaft: true });
    for (const side of [-1, 1]) {
      veins.push({ x: x + side * 213, y: h.y - 155, id: 'abyss-' + i + '-' + side });
      enemies.push(
        guardMob(side < 0 ? 'gloomSeer' : 'caveCrawler', x + side * 265, h.y + 88, 380 + 115 * i, {
          damage: 16 + 3 * i,
          respawnDelay: 90,
          ...(side < 0 ? { range: 210, shotCd: 1.5 } : {}),
        }),
      );
    }
    chests.push({ x, y: h.y + 246, rarity: 'Common', opened: false, legacyId: 4200 + i });
  }
}

// Append new finds after the historic placement streams. IDs are per rock cell,
// so a missing site never renumbers its neighbours or moves an old chest claim.
export function setupUnderlands() {
  const nodes = carveUnderlands(halls, tunnels, mouths);
  const rng = createRng(deriveSeed(worldSeed, 'underroads:denizens'));
  const safe = (x, y, r) =>
    inCave(x, y, r) &&
    !inBasin(x, y) &&
    !halls.some((h) => Math.hypot(h.x - x, h.y - y) < h.r + 320) &&
    !ropes.some((m) => Math.hypot(m.x - x, m.y - y) < 440);
  for (const h of nodes) {
    const { x, y, id } = h;
    const kind = rng(),
      ore = rng(),
      cache = rng(),
      offset = (rng() - 0.5) * 317;
    if (h.name || !safe(x, y, 136) || !safe(x - 70, y - 38, 38) || !safe(x + 57, y + 52, 24)) continue;
    if (ore < 0.7 && safe(x + 235, y + offset, 62)) veins.push({ x: x + 235, y: y + offset, id: 'lode-' + id });
    const hasChest = cache < 0.16;
    const legacyId = 12000 + id;
    if (hasChest) chests.push({ x, y, rarity: kind < 0.2 ? 'Rare' : 'Common', opened: false, legacyId });
    if (!hasChest && kind > 0.53) continue;
    const mob = hasChest && kind < 0.2 ? 'crystalGolem' : kind < 0.31 ? 'caveCrawler' : 'gloomSeer';
    const hp = mob === 'crystalGolem' ? 1300 : mob === 'caveCrawler' ? 200 : 174;
    const power = 1 + x / 65000;
    enemies.push(
      guardMob(mob, x - 70, y - 38, Math.round(hp * power), {
        damage: Math.round((mob === 'crystalGolem' ? 30 : 15) * power),
        respawnDelay: 92,
        ...(hasChest ? { guardId: legacyId } : {}),
        ...(mob === 'gloomSeer' ? { range: 235, shotCd: 1.2 } : {}),
        ...(mob === 'crystalGolem' ? { r: 34, speed: 78, rare: true } : {}),
      }),
    );
    if (mob === 'caveCrawler')
      enemies.push(guardMob(mob, x + 57, y + 52, Math.round(hp * power), { damage: 17, respawnDelay: 90 }));
  }
}
