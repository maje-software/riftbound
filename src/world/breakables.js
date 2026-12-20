// Seeded breakable scenery. Only the host advances burns, removes collision and decides when a site may regrow.
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { emit, toast } from '../core/events.js';
import { state, player, slots, minions, mouseWorld, curSlot } from '../core/state.js';
import { canReach, heightOf, spaceDistance } from '../combat/altitude.js';
import { trees, enemies, wildGround, respawnPoint } from './map.js';
import { nearChasm } from './chasms.js';
import { landClear } from './city.js';
import { onPeak, atSea } from './relief.js';
import { onSpine } from './gloam.js';
import { inTrialBounds } from './elevation.js';
import { surveyCampsites, campsites } from './copses.js';
import { people } from '../quests/people.js';
import { discoveries, wildDecor } from './discoveries.js';
import { waypoints } from './waypoints.js';
import { collides, felled } from './collision.js';
import { halls } from './caves.js';
import { islands } from './sky.js';
import { chests } from './chests.js';
import { camps, isleProps } from './homelands.js';
import { EMBERWATCH } from './emberwatch.js';
import { halls as burrows } from './warren.js';
import { floors } from './works.js';
import { bells } from './belfry.js';
import { dock, rooms } from './tide.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';

export const scenery = [],
  supplies = [],
  treeSites = new WeakMap();
const cells = new Map(),
  active = new Set(),
  torches = new WeakMap();
export let sceneryRevision = 0;
const cell = (x, y) => Math.floor(x / 400) * 1024 + Math.floor(y / 400);
const regrow = (o) => (o.tree ? 210 : 95);
const fuse = (o) => (o.tree ? 3.2 : 1.6);
function add(kind, x, y, r, tree = null) {
  const max = tree ? (tree.scale > 1.22 ? 5 : 4) : kind === 'crate' ? 2 : 1;
  const o = { id: scenery.length, kind, x, y, r, tree, max, hp: max, hit: 0, burn: 0, down: 0, until: 0, side: 1 };
  if (tree) treeSites.set(tree, o);
  else supplies.push(o);
  scenery.push(o);
  const k = cell(x, y);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(o);
}
export function around(x, y, r, visit) {
  for (let u = Math.floor((x - r) / 400); u <= Math.floor((x + r) / 400); u++)
    for (let v = Math.floor((y - r) / 400); v <= Math.floor((y + r) / 400); v++) {
      const b = cells.get(u * 1024 + v);
      if (b) for (const o of b) if (Math.abs(o.x - x) <= r && Math.abs(o.y - y) <= r) visit(o);
    }
}
// Choose an unused clearing near each expedition's surveyed position. Generated brush and
// island shrubs already exist here, so check only the neighbouring cells at each stop.
function placeCampsites() {
  const landmarks = [...people, ...discoveries, ...waypoints, ...chests];
  const brush = new Map();
  for (const group of [wildDecor, isleProps])
    for (const p of group) {
      if (p.hidden) continue;
      const k = cell(p.x, p.y);
      if (!brush.has(k)) brush.set(k, []);
      brush.get(k).push(p);
    }
  surveyCampsites((x, y) => {
    if (
      atSea(x, y, 150) ||
      inTrialBounds(x, y, 150) ||
      !wildGround(x, y, 160) ||
      onPeak(x, y, 120) ||
      onSpine(x, y, 180) ||
      collides(x, y, 134) ||
      !landClear(x, y, 120, true)
    )
      return false;
    if (
      Math.hypot(respawnPoint.x - x, respawnPoint.y - y) < 1550 ||
      camps.some((p) => Math.hypot(p.x - x, p.y - y) < 760) ||
      landmarks.some((p) => Math.abs(x - p.x) < 300 && Math.abs(y - p.y) < 300)
    )
      return false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const local = brush.get(cell(x + i * 400, y + j * 400));
        if (local?.some((p) => Math.abs(p.x - x) < 160 && Math.abs(p.y - y) < 135)) return false;
      }
    return true;
  });
}
export function setupBreakables() {
  // Build after all late world passes that clear trees. No existing RNG stream is advanced.
  for (const t of trees) add('tree', t.x, t.y, Math.max(19, t.r * 0.55), t);
  const roll = createRng(deriveSeed(worldSeed, 'breakables-v1'));
  function cache(p, offset, n, rotation = roll() * 6.283) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < 14; k++) {
        const a = rotation + k * 2.4,
          dx = offset + Math.floor(j / 2) * 58,
          dy = (j % 2) * 54;
        const x = Math.round(p.x + Math.cos(a) * dx - Math.sin(a) * dy),
          y = Math.round(p.y + Math.sin(a) * dx + Math.cos(a) * dy);
        if (!Number.isFinite(x + y) || collides(x, y, 32) || nearChasm(x, y, 50)) continue;
        let blocked = false;
        around(x, y, 64, (o) => {
          if (Math.hypot(o.x - x, o.y - y) < o.r + 29) blocked = true;
        });
        if (blocked) continue;
        const kind = ['crate', 'cask', 'urn'][(j + (n < 3 ? Math.floor(roll() * 3) : 0)) % 3];
        add(kind, x, y, kind === 'crate' ? 24 : 20);
        break;
      }
    }
  }
  cache(EMBERWATCH, 257, 3, 0.53);
  for (const p of camps) cache(p, 272, 3, 0.74);
  for (const p of [...burrows, ...bells, ...floors, ...rooms, ...islands, ...halls, dock]) cache(p, 205, 3);
  for (const p of chests) if (roll() < 0.61 && !(p.legacyId >= 3000 && p.legacyId < 3012)) cache(p, 112, roll() > 0.6 ? 2 : 1);
  // Most wilderness supplies cluster beside expedition gear.
  placeCampsites();
  for (const p of campsites)
    if (p.kind !== 'bones' && roll() < 0.69) {
      cache(p, 116, p.kind === 'bivouac' ? 3 : 1, p.flip < 0 ? 2.86 : 0.28);
    }
  for (let i = 5; i < trees.length; i += 47) cache(trees[i], 125, 1);
}
const audible = (o, name) => emit({ type: 'sfx', name, kind: o.kind, x: o.x, y: o.y, z: heightOf(o) });
// Keep stable IDs from existing saves even when a new pass removes a tree or prop.
export function clearSites(skip) {
  for (const o of scenery) if (skip(o)) o.retired = true;
  for (const [k, cell] of cells)
    if (cell.some((o) => o.retired))
      cells.set(
        k,
        cell.filter((o) => !o.retired),
      );
  for (let i = supplies.length - 1; i >= 0; i--) if (supplies[i].retired) supplies.splice(i, 1);
}
function dirty(o) {
  active.add(o);
  sceneryRevision++;
}
function clear(o) {
  if (o.tree) felled.delete(o.tree);
  Object.assign(o, { hp: o.max, hit: 0, down: 0, burn: 0, until: 0, side: 1 });
  active.delete(o);
}
function collapse(o) {
  o.hp = 0;
  o.down = state.time || 0.0001;
  o.until = o.down + regrow(o);
  if (o.tree) felled.add(o.tree);
  dirty(o);
  audible(o, o.tree ? 'fell' : 'shatter');
}
export function chop(o, damage = 1, source = player) {
  if (!o?.hp) return;
  o.side = o.x >= source.x ? 1 : -1;
  o.hit = state.time || 0.0001;
  o.hp = Math.max(0, o.hp - damage);
  if (!o.hp) collapse(o);
  else {
    dirty(o);
    audible(o, 'chop');
  }
}
function burn(o, source) {
  if (!o.hp || o.burn || o.kind === 'urn') return;
  o.burn = o.hit = state.time || 0.0001;
  o.side = o.x >= source.x ? 1 : -1;
  dirty(o);
  audible(o, 'ignite');
}
// Only explicit area attacks hit unintended scenery. Trees never absorb unrelated arrows during a fight.
export function smashArea(from, r, damage, fire = false, face = null) {
  around(from.x, from.y, r + 65, (o) => {
    if (!o.hp || spaceDistance(o, from) > r + o.r * 0.6) return;
    if (face !== null && Math.cos(Math.atan2(o.y - from.y, o.x - from.x) - face) < 0.14) return;
    if (!canReach(from, o, face === null ? 'area' : 'melee')) return;
    if (fire && o.kind !== 'urn') burn(o, from);
    else chop(o, damage, from);
  });
}
export function pickedSite(cursor = mouseWorld) {
  if (!cursor?.known) return;
  let best,
    score = Infinity;
  around(cursor.x, cursor.y, 250, (o) => {
    if (!o.hp) return;
    const h = o.tree ? Math.min(180, 104 * o.tree.scale) : 25;
    const dx = cursor.x - o.x,
      dy = cursor.y - o.y;
    const width = o.tree ? Math.max(o.r, 35 * o.tree.scale) : o.r + 6;
    const d = Math.hypot(dx / width, (dy + h * 0.43) / (h * 0.6 + 11));
    if (d < 1 && d < score) {
      score = d;
      best = o;
    }
  });
  return best;
}
export function torch() {
  if (
    !state.started ||
    state.dead ||
    state.shopOpen ||
    state.talentsPaused ||
    state.won ||
    player.alt > 0 ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  let site = pickedSite();
  if (!site) {
    let d = 185;
    around(player.x, player.y, 185, (o) => {
      if (!o.hp || o.burn || o.kind === 'urn') return;
      const next = spaceDistance(player, o);
      if (next < d && canReach(player, o)) {
        site = o;
        d = next;
      }
    });
  }
  if (!site || spaceDistance(player, site) > 185) return toast('TORCH · APPROACH A TREE, CRATE OR CASK');
  if (site.kind === 'urn') return toast('CLAY DOES NOT BURN · STRIKE IT');
  if (site.burn) return;
  if (!canReach(player, site)) return toast('TORCH · TERRAIN BLOCKS THE FLAME');
  if ((torches.get(curSlot) || 0) > state.time) return;
  torches.set(curSlot, state.time + 0.65);
  player.face = Math.atan2(site.y - player.y, site.x - player.x);
  burn(site, player);
  emit({ type: 'tinder', x: player.x, y: player.y, z: heightOf(player), tx: site.x, ty: site.y, tz: heightOf(site) });
}
export function tickScenery() {
  const t = state.time;
  for (const o of active) {
    if (o.down) {
      if (t < o.until) continue;
      // A tree cannot become solid around a player, pet or enemy.
      if (
        o.tree &&
        [...slots.map((s) => s.avatar), ...enemies, ...minions].some(
          (a) => (a.hp > 0 || a.life > 0) && Math.hypot(a.x - o.x, a.y - o.y) < (a.r || 15) + o.r + 32,
        )
      ) {
        o.until = t + 5;
        sceneryRevision++;
        continue;
      }
    } else if (o.burn) {
      if (t - o.burn >= fuse(o)) collapse(o);
      else if (Math.floor((t - o.burn) * 1.2) > Math.floor((t - o.burn - 1 / 60) * 1.2)) audible(o, 'crackle');
      continue;
    } else if (t - o.hit < 25) continue;
    clear(o);
    sceneryRevision++;
  }
}
// Compact authoritative state. Hosts send only after changes or on a full resync. Saves use relative times.
export function sceneryData(base = 0) {
  const stamp = (t) => (t ? Math.round((t - base) * 1000) : null);
  return Array.from(active, (o) => [o.id, o.hp, stamp(o.hit), stamp(o.burn), stamp(o.down), stamp(o.until), o.side]);
}
export function restoreScenery(rows, base = 0) {
  if (!Array.isArray(rows)) return;
  const stamp = (v) => (Number.isFinite(v) ? base + v / 1000 || 0.0001 : 0);
  for (const o of active) clear(o);
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 7) continue;
    const [id, hp, hit, burn, down, until, side] = row;
    const o = scenery[id];
    if (!Number.isInteger(id) || !o || o.retired || !Number.isFinite(hp) || hp < 0 || hp > o.max) continue;
    Object.assign(o, {
      hp,
      hit: stamp(hit),
      burn: stamp(burn),
      down: stamp(down),
      until: stamp(until),
      side: side === -1 ? -1 : 1,
    });
    if (o.down && o.tree) felled.add(o.tree);
    active.add(o);
  }
  sceneryRevision++;
}
