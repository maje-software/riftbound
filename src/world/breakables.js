// Seeded breakable scenery. Only the host advances burns, removes collision and decides when a site may regrow.
import { blockAt, deposit, worked } from './earthworks.js';
import { NET } from '../core/session.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { pocketAt } from '../core/constants.js';
import { foesNear, isHeavy, strike, stun } from '../player/strike.js';
import { serves } from '../enemies/kinds.js';
import { onGround } from './layers.js';
import { refugeAt } from './refuges.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { emit, toast } from '../core/events.js';
import { state, player, slots, minions, mouseWorld, curSlot, slotById, asPlayer } from '../core/state.js';
import { canReach, heightOf, spaceDistance } from '../combat/altitude.js';
import { trees, treeScale, enemies, wildGround, respawnPoint } from './map.js';
import { nearChasm } from './chasms.js';
import { landClear } from './city.js';
import { onPeak, atSea } from './relief.js';
import { onSpine } from './gloam.js';
import { inTrialBounds } from './elevation.js';
import { surveyCampsites, campsites } from './copses.js';
import { people } from '../quests/people.js';
import { discoveries, wildDecor } from './discoveries.js';
import { waypoints } from './waypoints.js';
import { collides, felled, indexTree } from './collision.js';
import { halls } from './caves.js';
import { islands } from './sky.js';
import { chests } from './chests.js';
import { camps, isleProps } from './homelands.js';
import { cottages, EMBERWATCH } from './emberwatch.js';
import { isLedgeChest } from './ledges.js';
import { halls as burrows } from './warren.js';
import { floors } from './works.js';
import { bells } from './belfry.js';
import { dock, rooms } from './tide.js';
import { present } from '../player/ready.js';

export const scenery = [],
  supplies = [],
  treeSites = new WeakMap();
const cells = new Map(),
  active = new Set(),
  torches = new WeakMap();
export let sceneryRevision = 0;
const cell = (x, y) => Math.floor(x / 400) * 1024 + Math.floor(y / 400);
const regrow = (o) => (o.tree ? 210 : 95);
export const BLAST_RADIUS = 185;
export const TORCH_REACH = 185; // how near something must be to be set alight
export const fuse = (o) => (o.tree ? 3.2 : o.powder ? 1.25 : 1.6);
function add(kind, x, y, r, tree = null) {
  const max = tree ? (tree.scale > 1.22 ? 5 : 4) : kind === 'crate' ? 2 : 1;
  const o = { id: scenery.length, kind, x, y, r, tree, max, hp: max, hit: 0, burn: 0, down: 0, until: 0, side: 1 };
  if (tree) treeSites.set(tree, o);
  else supplies.push(o);
  scenery.push(o);
  const k = cell(x, y);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(o);
  return o;
}
// Add only after the entire outpost pass, so old save IDs, loot and placement RNG remain stable.
// The front corners leave the central chest, gate and patrol lane clear.
export function setupPowderStores(posts) {
  for (const post of posts) {
    if (!post.fort && post.id % 3 !== 0) continue;
    const side = post.id % 2 ? 1 : -1;
    for (const direction of post.fort ? [-1, 1] : [side]) {
      const x = post.x + direction * 84,
        y = post.y + direction * side * 6 + 82;
      if (collides(x, y, 22) || nearChasm(x, y, 28)) continue;
      add('cask', x, y, 22).powder = true;
    }
  }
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
  for (const p of chests) if (roll() < 0.61 && !isLedgeChest(p)) cache(p, 112, roll() > 0.6 ? 2 : 1);
  // Most wilderness supplies cluster beside expedition gear.
  placeCampsites();
  for (const p of campsites)
    if (p.kind !== 'bones' && roll() < 0.69) {
      cache(p, 116, p.kind === 'bivouac' ? 3 : 1, p.flip < 0 ? 2.86 : 0.28);
    }
  for (let i = 5; i < trees.length; i += 47) cache(trees[i], 125, 1);
}
// Append after the original scenery IDs and masonry pass. Leave a clear line from the
// waystone to the fire and keep the two wolf runs open on either side of the clearing.
const watchGrove = [];
export function setupWatchGrove() {
  const { x: cx, y: cy } = respawnPoint;
  const plots = [
    // Northern shade behind the training yard, with a break for the trail.
    [-523, -246, 20],
    [-405, -399, 24],
    [-274, -490, 14],
    [-131, -354, 18],
    [-27, -299, 28],
    [74, -405, 18],
    [162, -262, 16],
    [307, -455, 24],
    [367, -306, 19],
    [485, -325, 25],
    [530, -173, 17],
    // Woodland fingers beside the storehouses, well back from the first lesson.
    [-784, -67, 26],
    [-682, -189, 21],
    [-667, 9, 16],
    [-560, -74, 20],
    [-335, -62, 16],
    [316, -122, 21],
    [582, -87, 20],
    [744, -133, 26],
    // Two small copses frame the way south. Players can harvest every trunk.
    [-753, 320, 17],
    [-402, 285, 14],
    [-282, 372, 21],
    [-178, 294, 23],
    [-153, 437, 17],
    [-40, 518, 20],
    [142, 351, 19],
    [251, 311, 22],
    [371, 354, 15],
    [465, 496, 22],
    [557, 330, 20],
    [765, 270, 20],
  ];
  for (const [dx, dy, r] of plots) {
    const x = cx + dx,
      y = cy + dy;
    if (collides(x, y, 57) || !landClear(x, y, 34, true) || nearChasm(x, y, 140)) continue;
    if (cottages.some((c) => Math.abs(c.x - x) < c.w / 2 + 49 && y > c.y - c.h - 25 && y < c.y + 102)) continue;
    const overlaps = (o) => Math.abs(x - o.x) < 78 && Math.abs(y - o.y) < 92;
    if (enemies.some(overlaps) || people.some(overlaps) || chests.some(overlaps) || supplies.some(overlaps)) continue;
    if (watchGrove.some((o) => Math.hypot(x - o.x, y - o.y) < 100)) continue;
    const tree = { x, y, r, scale: treeScale({ r }) };
    trees.push(tree);
    indexTree(tree);
    const site = add('tree', x, y, Math.max(19, r * 0.55), tree);
    site.grove = true;
    watchGrove.push(site);
  }
}
// Guiding a hero to a living tree uses the same sites as Gather. Prefer the yard
// but keep a route available when the party has already cleared the entire grove.
export function watchTimber() {
  const logs = [];
  const eligible = (o) => o.tree && o.hp > 0 && !o.burn && !o.retired;
  for (const o of watchGrove) if (eligible(o)) logs.push(o);
  if (!logs.length) around(respawnPoint.x, respawnPoint.y, 1450, (o) => {
    if (eligible(o)) logs.push(o);
  });
  return logs;
}
// A single destination keeps the quest marker, Lark and the atlas on the same trunk.
export function watchTree() {
  let tree, best = Infinity;
  for (const o of watchTimber()) {
    const d = (o.x - player.x) ** 2 + (o.y - player.y) ** 2;
    if (d < best) {
      best = d;
      tree = o;
    }
  }
  return tree;
}
const onPlot = (o) => worked(o.x, o.y) || (o.grove && blockAt(o.x, o.y, o.r));
// Buildings and restored mines take priority over grove trees. Use normal regrowth
// and replication without a felling sound, materials or credit.
export function shelterGrovePlots() {
  for (const o of watchGrove) {
    if (o.down || !onPlot(o)) continue;
    o.hp = o.burn = 0;
    o.down = state.time - 5 || -0.001;
    o.until = state.time + 90;
    felled.add(o.tree);
    dirty(o);
  }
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
  Object.assign(o, { hp: o.max, hit: 0, down: 0, burn: 0, until: 0, side: 1, litBy: 0, hops: 0, wet: 0, sprouts: false });
  active.delete(o);
}
function collapse(o) {
  o.hp = 0;
  o.down = state.time || 0.0001;
  o.until = o.down + regrow(o);
  if (o.tree) felled.add(o.tree);
  dirty(o);
  audible(o, o.tree ? 'fell' : o.powder && o.burn ? 'meteor' : 'shatter');
  if (o.burn && (o.powder || o.hops)) discharge(o);
}
export const salvageOf = (o) => o.tree ? { wood: o.max + 3 } : o.kind === 'urn' ? { stone: 1 } : { wood: 2 };
export function chop(o, damage = 1, source = player) {
  if (!o?.hp || o.retired || NET.role === 'guest') return;
  // A hit primes a powder charge. Extra hits cannot skip the fuse and steal its credit.
  if (o.powder && !damp(o)) {
    burn(o, source);
    return;
  }
  o.side = o.x >= source.x ? 1 : -1;
  o.hit = state.time || 0.0001;
  o.hp = Math.max(0, o.hp - damage);
  if (!o.hp) {
    if (!o.burn && !o.powder) deposit(salvageOf(o));
    collapse(o);
  } else {
    dirty(o);
    audible(o, 'chop');
  }
}
export const damp = (o) => o.wet && state.time - o.wet < 3;
const exposed = (o) => onGround(o) && !pocketAt(o.x, o.y) && !refugeAt(o.x, o.y, 40);
const fuel = (o) => o.hp > 0 && !o.retired && !o.burn && o.kind !== 'urn' && !damp(o);
function burn(o, source, owner = curSlot.id, hops = o.powder ? 2 : 0) {
  if (NET.role === 'guest' || !fuel(o)) return false;
  o.litBy = owner;
  o.hops = hops;
  o.wet = 0;
  o.burn = o.hit = state.time || 0.0001;
  o.side = o.x >= source.x ? 1 : -1;
  dirty(o);
  audible(o, 'ignite');
  return true;
}
// Only ordinary field arrows collide with wooden cover. Test the whole step
// and its flight height so missiles can pass over a crate from a bridge.
// The guest retires its visual projectile, while chop only runs on the host.
export function interceptArrow(p, ox, oy, oz) {
  const dx = p.x - ox,
    dy = p.y - oy;
  const span = Math.max(Math.abs(dx), Math.abs(dy));
  if (!Number.isFinite(span) || span > 2048 || !onGround(p)) return false;
  let cover,
    near = Infinity;
  around(ox + dx / 2, oy + dy / 2, span / 2 + 48, (o) => {
    if (!o.hp || (!o.tree && o.kind !== 'crate')) return;
    const r = Math.min(28, o.r * (o.tree ? 0.71 : 0.89)) + (p.r || 0) * 0.5;
    if (!segmentHitsCircle(ox, oy, p.x, p.y, o.x, o.y, r) || !exposed(o)) return;
    const t = clamp(((o.x - ox) * dx + (o.y - oy) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const z = oz + (p.z - oz) * t - heightOf(o);
    if (t < near && z > -25 && z < (o.tree ? 50 : 14)) {
      cover = o;
      near = t;
    }
  });
  if (!cover) return false;
  chop(cover, 1, { x: ox });
  return true;
}
// Natural fire only jumps to one neighbour at a time. A powder blast can throw two
// sparks, favouring another keg. Each relay consumes one hop, even between barrels.
function discharge(o) {
  if (!exposed(o)) return;
  const owner = o.litBy && slotById(o.litBy);
  if (o.powder && owner?.avatar.hp > 0 && spaceDistance(owner.avatar, o) < 900) {
    asPlayer(owner, () => {
      for (const e of foesNear(o.x, o.y, BLAST_RADIUS, false, o)) {
        if (isHeavy(e) || serves(e) || !exposed(e)) continue;
        // Ordinary damage rules award aggro, kills and XP to whoever first lit the chain.
        strike(e, Math.max(1, (e.max || e.hp) * 0.32), 0, 'Powder keg');
        if (e.hp > 0) stun(e, 1.15);
      }
    });
  }
  if (!o.hops) return;
  const radius = o.powder ? BLAST_RADIUS : 117;
  const next = [];
  around(o.x, o.y, radius, (p) => {
    if (!fuel(p) || !exposed(p)) return;
    const d = spaceDistance(p, o);
    if (d <= radius && canReach(o, p, 'area')) next.push({ p, cost: d - (p.powder ? radius : 0) });
  });
  next.sort((a, b) => a.cost - b.cost || a.p.id - b.p.id);
  for (const { p } of next.slice(0, o.powder ? 2 : 1)) {
    burn(p, o, o.litBy, o.hops - 1);
    emit({ type: 'tinder', x: o.x, y: o.y, z: heightOf(o), tx: p.x, ty: p.y, tz: heightOf(p) });
  }
}
// World events and titan impacts have no player owner. They never splash damage to
// bystanders, award loot remotely or touch refuge, quest and instance props.
export function igniteGround(x, y, r) {
  const origin = { x, y };
  if (NET.role === 'guest' || !Number.isFinite(x + y + r) || !exposed(origin)) return false;
  let target,
    range = r;
  around(x, y, r, (o) => {
    if (!fuel(o) || !exposed(o)) return;
    const d = spaceDistance(origin, o);
    if (d <= range && canReach(origin, o, 'area')) {
      target = o;
      range = d;
    }
  });
  return !!target && burn(target, origin, 0, 2);
}
export function smashGround(x, y, r) {
  const origin = { x, y };
  if (NET.role === 'guest' || !Number.isFinite(x + y + r) || !exposed(origin)) return 0;
  let count = 0;
  around(x, y, r + 65, (o) => {
    if (!o.hp || !exposed(o) || spaceDistance(origin, o) > r + o.r * 0.6 || !canReach(origin, o, 'area')) return;
    o.side = o.x >= x ? 1 : -1;
    o.hit = state.time || 0.0001;
    if (o.powder && !o.burn && !damp(o)) burn(o, origin, 0);
    else collapse(o);
    count++;
  });
  return count;
}
export function quenchArea(from, r) {
  if (NET.role === 'guest') return 0;
  let count = 0;
  around(from.x, from.y, r + 65, (o) => {
    if (!o.hp || !o.burn || spaceDistance(o, from) > r + o.r * 0.6 || !canReach(from, o, 'area')) return;
    o.hit = o.wet = state.time || 0.0001;
    o.burn = o.hops = o.litBy = 0;
    dirty(o);
    if (!count) audible(o, 'frost');
    count++;
  });
  return count;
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
  if (!present() || player.alt > 0) return;
  let site = pickedSite();
  if (!site) {
    let d = TORCH_REACH;
    around(player.x, player.y, TORCH_REACH, (o) => {
      if (!fuel(o)) return;
      const next = spaceDistance(player, o);
      if (next < d && canReach(player, o)) {
        site = o;
        d = next;
      }
    });
  }
  if (!site || spaceDistance(player, site) > TORCH_REACH) return toast('TORCH · APPROACH A TREE, CRATE OR CASK');
  if (site.kind === 'urn') return toast('CLAY DOES NOT BURN · STRIKE IT');
  if (site.burn || NET.role === 'guest') return;
  if (damp(site)) return toast('DAMP · FLAME CANNOT CATCH');
  if (!canReach(player, site)) return toast('TORCH · TERRAIN BLOCKS THE FLAME');
  if ((torches.get(curSlot) || 0) > state.time) return;
  torches.set(curSlot, state.time + 0.65);
  player.face = Math.atan2(site.y - player.y, site.x - player.x);
  burn(site, player);
  emit({ type: 'tinder', x: player.x, y: player.y, z: heightOf(player), tx: site.x, ty: site.y, tz: heightOf(site) });
}
export const SPROUT = 2.7; // seconds the crown of a felled tree needs to grow back
const standsAt = (a, o) => {
  const gap = (a.r || 15) + o.r + 32;
  return (a.hp > 0 || a.life > 0) && Math.abs(a.x - o.x) < gap && Math.hypot(a.x - o.x, a.y - o.y) < gap;
};
const beset = (o) =>
  slots.some((s) => standsAt(s.avatar, o)) || enemies.some((e) => standsAt(e, o)) || minions.some((m) => standsAt(m, o));
export function tickScenery() {
  if (NET.role === 'guest') return;
  const t = state.time;
  for (const o of active) {
    if (o.down) {
      if (t >= o.until - SPROUT && onPlot(o)) {
        o.until = t + 90;
        o.sprouts = false;
        sceneryRevision++;
        continue;
      }
      if (o.tree) {
        // Its crown grows back during the last seconds, and only where nobody stands when that begins.
        if (!o.sprouts && t >= o.until - SPROUT) {
          if (beset(o)) {
            o.until = t + SPROUT + 5;
            sceneryRevision++;
            continue;
          }
          o.sprouts = true;
        }
        // Whoever came since then is not walled in: it stays full-grown, but passable, until they have left.
        if (t >= o.until && beset(o)) continue;
      }
      if (t < o.until) continue;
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
  return Array.from(active, (o) => {
    const row = [o.id, o.hp, stamp(o.hit), stamp(o.burn), stamp(o.down), stamp(o.until), o.side];
    if (o.wet || (o.burn && !o.down && (o.powder || o.hops))) row.push(o.litBy || 0, o.hops || 0, stamp(o.wet));
    return row;
  });
}
export function restoreScenery(rows, base = 0) {
  if (!Array.isArray(rows)) return;
  const stamp = (v) => (Number.isFinite(v) ? base + v / 1000 || 0.0001 : 0);
  for (const o of active) clear(o);
  for (const row of rows) {
    if (!Array.isArray(row) || (row.length !== 7 && row.length !== 10)) continue;
    const [id, hp, hit, burn, down, until, side, litBy, hops, wet] = row;
    const o = scenery[id];
    if (!Number.isInteger(id) || !o || o.retired || !Number.isFinite(hp) || hp < 0 || hp > o.max) continue;
    Object.assign(o, {
      hp,
      hit: stamp(hit),
      burn: stamp(burn),
      down: stamp(down),
      until: stamp(until),
      side: side === -1 ? -1 : 1,
      litBy: Number.isInteger(litBy) ? litBy : 0,
      hops: hops === 2 || hops === 1 ? hops : 0,
      wet: stamp(wet),
    });
    if (o.down && o.tree) felled.add(o.tree);
    active.add(o);
  }
  sceneryRevision++;
}
