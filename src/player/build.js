// A construction order describes a target, never a reward. Preview and host both resolve the current world before work.
import { nearKestrel } from '../world/kestrel.js';
import { DEEP, OVERWORLD_WIDTH, pocketAt } from '../core/constants.js';
import { player, slots, curSlot, state } from '../core/state.js';
import { NET } from '../core/session.js';
import { burst, emit, toast, gameSfx } from '../core/events.js';
import { engaged, inFight } from '../encounters/rules.js';
import { around, chop, scenery, salvageOf, shelterGrovePlots } from '../world/breakables.js';
import { collides, rockNear } from '../world/collision.js';
import { inCave, mouths, veins } from '../world/caves.js';
import { inBasin } from '../world/citadel.js';
import { inChasm, cavePitAt } from '../world/chasms.js';
import { wet } from '../world/soundings.js';
import { vortexSite } from '../world/vortex.js';
import { onBridge } from '../world/rivers.js';
import { isTrial, ledgeAt, syncSupport } from '../world/elevation.js';
import { spanAt } from '../world/spans.js';
import { isleProps, ferries } from '../world/homelands.js';
import { wards } from '../world/dawnGate.js';
import { layerOf } from '../world/layers.js';
import { enemies, traders, obstacles } from '../world/map.js';
import { waypoints, campAt, homePoint } from '../world/waypoints.js';
import { progress } from '../core/record.js';
import { worldSeed } from '../core/seed.js';
import { chests } from '../world/chests.js';
import { people } from '../quests/people.js';
import { chestAt } from '../world/coffers.js';
import { houseAt, nextTrade, residents, trades } from '../world/towns.js';
import { nearbyResident, openStation } from './settle.js';
import { price, plans, kit, reach, pace, listSupplies, yieldAt, seam, blueprints } from '../world/plans.js';
import {
  TILE,
  ROW,
  BELOW,
  midX,
  midY,
  tile,
  sides,
  keyAt,
  stamp,
  change,
  stores,
  deposit,
  payMaterials,
  shortfall,
  quarry,
  taken,
  raisedWall,
  nearPiece,
  validKey,
  MAT,
} from '../world/earthworks.js';
import { mayCast } from './ready.js';
import { cutKindling } from '../quests/journey.js';
import { practise, tradeSkill, yieldBonus } from './gathering.js';
import { teleportTo } from './teleport.js';

const times = new WeakMap();
const isleId = 100000;
const inRange = (x, y, r = reach) => Math.hypot(player.x - x, player.y - y) <= r;
export const canWork = () =>
  mayCast() &&
  player.originLocked &&
  !player.jumpT &&
  !player.alt &&
  !player.flying &&
  !player.dive &&
  !player.rising &&
  !player.shaftUntil &&
  !player.caged &&
  !player.dash &&
  !inFight();
const occupied = (x, y) => {
  const inside = (o) => o.hp > 0 && Math.abs(o.x - x) < TILE / 2 + (o.r || 14) && Math.abs(o.y - y) < TILE / 2 + (o.r || 14);
  return slots.some((s) => inside(s.avatar)) || enemies.some(inside);
};
function protectedSite(x, y) {
  if (nearKestrel(x, y)) return true;
  const near = (o, r) => Math.abs(o.x - x) < r && Math.abs(o.y - y) < r;
  if (wards.some((w) => near(w.gate, 130)) || waypoints.some((w) => near(w, 105))) return true;
  return (
    people.some((o) => near(o, 65)) ||
    traders.some((o) => near(o, 65)) ||
    chests.some((o) => near(o, 52)) ||
    ferries.some((o) => near(o, 76)) ||
    veins.some((o) => near(o, 48)) ||
    mouths.some((o) => near(o, 70)) ||
    isTrial(x, y, 38) ||
    ledgeAt(x, y) ||
    spanAt(x, y, 38) ||
    onBridge(x, y, 24) ||
    vortexSite(x, y)
  );
}
function onIsle(x, y, axe) {
  let best = null,
    distance = 60;
  for (const o of isleProps) {
    if (Math.abs(o.x - x) > 50 || Math.abs(o.y - y) > 120 || o.hidden) continue;
    const timber = o.kind === 'tree' || o.kind === 'palm' || o.kind === 'driftwood';
    if (axe ? !timber : o.kind !== 'rock') continue;
    const d = Math.hypot(o.x - x, o.y - y - (timber && o.kind !== 'driftwood' ? 36 : 0));
    if (d < distance && !taken(isleId + isleProps.indexOf(o))) {
      distance = d;
      best = o;
    }
  }
  return best;
}
function siteAt(x, y) {
  let site,
    best = 1;
  around(x, y, 195, (o) => {
    if (!o.hp || o.retired || o.powder) return;
    const h = o.tree ? 94 * o.tree.scale : 20;
    const score = Math.hypot((x - o.x) / (o.r + (o.tree ? 27 : 14)), (y - o.y + h * 0.6) / (h + 8));
    if (score < best) {
      site = o;
      best = score;
    }
  });
  return site;
}
export function orderAt(op, x, y) {
  if (op === 'axe') {
    const site = siteAt(x, y);
    if (site) return { op, site: site.id };
  }
  if (op === 'pick' || op === 'axe') {
    const k = keyAt(x, y);
    const rock = rockNear(x, y, 24) || rockNear(x, y + 26, 25) || (op === 'pick' && rockNear(midX(k), midY(k), 24));
    if (rock) return { op: 'pick', rock: rock.rockId };
  }
  if ((op === 'pick' || op === 'axe') && y > 32000 && y < 52000) {
    const o = onIsle(x, y, op === 'axe');
    if (o) return { op, rock: isleId + isleProps.indexOf(o) };
    const boulder = op === 'axe' && onIsle(x, y, false);
    if (boulder) return { op: 'pick', rock: isleId + isleProps.indexOf(boulder) };
  }
  const k = keyAt(x, y);
  return { op, k, was: stamp(k), rank: stores.rank };
}
const bad = (error) => ({ error });
const limits = (x, y) => !inRange(x, y) || pocketAt(x, y) !== pocketAt(player.x, player.y);
function cuts() {
  return 2 + stores.rank + (tradeSkill('axe').rank >= 2 ? 1 : 0);
}
function supplies(op, gain) {
  const total = { ...gain };
  for (const [key, n] of Object.entries(yieldBonus(op, gain))) total[key] += n;
  return listSupplies(total);
}
function harvest(a) {
  const { op, site, rock } = a;
  if (Number.isInteger(site) && op === 'axe') {
    const o = scenery[site];
    if (!o?.hp || o.retired || o.powder || o.burn) return bad('Find fresh timber or a crate');
    if (limits(o.x, o.y)) return bad('Move closer');
    const hits = Math.ceil(o.hp / cuts());
    const gain = salvageOf(o);
    const yieldText = o.tree ? supplies(op, gain) : listSupplies(gain);
    return { at: o, site: o, label: yieldText + ' · ' + hits + (hits === 1 ? ' swing' : ' swings') };
  }
  if (!Number.isInteger(rock) || rock < 0 || taken(rock)) return bad('Aim at a tree, rock, crate or urn');
  const island = rock >= isleId,
    o = island ? isleProps[rock - isleId] : obstacles[rock];
  if (!o || o.hidden || limits(o.x, o.y)) return bad('Move closer');
  const wood = island && ['tree', 'palm', 'driftwood'].includes(o.kind);
  if (op !== (wood ? 'axe' : 'pick') || (island && !wood && o.kind !== 'rock')) return bad('Choose a matching tool');
  const gain = wood ? { wood: 6 } : { stone: 4, iron: stores.rank === 2 ? 2 : 1 };
  return { at: o, gain, rock, label: supplies(op, gain) };
}
function canCarve(x, y) {
  // A sliver of natural floor may fit the cursor but not a walking hero. Cut through that lip too.
  if (inBasin(x, y, 65) || cavePitAt(x, y, 38) || inCave(x, y, 15, true)) return false;
  return !inCave(x, y, 0, true) || inCave(x, y);
}
function shaftSite(k) {
  const x = midX(k),
    y = midY(k);
  if (y >= DEEP || x >= OVERWORLD_WIDTH || layerOf(y) !== 'ground') return 'Start the shaft on the surface';
  if (tile(k)?.level !== -4) return 'Mine down four layers first';
  const bottom = tile(k + BELOW);
  if (
    bottom?.prop ||
    bottom?.base ||
    bottom?.roof ||
    protectedSite(x, y + DEEP) ||
    inBasin(x, y + DEEP, 65) ||
    (collides(x, y + DEEP, 18) && !canCarve(x, y + DEEP))
  )
    return 'Unsafe landing below';
  return '';
}
function dismantle(c) {
  if (!c) return bad('Point at a structure');
  const slot = c.roof ? 'roof' : c.prop ? 'prop' : 'base';
  const part = c[slot] === 'open' ? 'gate' : c[slot];
  if (!part) return bad('Point at a structure');
  if (part === 'coffer' && chestAt(c.k)?.items.length) return bad('Empty the chest before salvaging');
  if (part === 'ladder') {
    if (c.y >= DEEP) return bad('Recover the ladder from above');
    if (slots.some((s) => s.avatar.y >= DEEP)) return bad('Bring everyone back to the surface first');
  }
  if (part === 'deck' && occupied(c.x, c.y)) return bad('Clear the deck before lifting it');
  return {
    delta: { [slot]: '' },
    gain: price(part),
    pair: part === 'ladder' ? { prop: '' } : null,
    label: 'Recover ' + plans[part][0],
  };
}
const soil = { soil: 1 };
function oreYield(op, gain) {
  return op === 'pick' && (gain.iron || gain.crystal) ? supplies(op, gain) : listSupplies(gain);
}
// Survey only unworked seams in a legal dig. Replacing dirt does not regenerate deposits.
export function prospect(k) {
  const depth = tile(k)?.depth || 0;
  for (let n = Math.max(3, depth + 1); n <= 4; n++) {
    const type = seam(k, n);
    if (type !== 'stone') return { type, depth: n };
  }
}
function earth(op, c, k, x, y, solid) {
  const level = c?.level || 0,
    depth = c?.depth || 0;
  if (c?.prop || c?.base || c?.roof) return bad('Salvage the structure first');
  if (solid) {
    if (op !== 'pick' || y < DEEP || !canCarve(x, y)) return bad('Solid landmark or water');
    if (!sides.some((d) => inCave(midX(k + d), midY(k + d), 4))) return bad('Start at an open tunnel face');
    const gain = yieldAt(k, 5);
    return { delta: { tunnel: true }, gain, label: 'Tunnel · ' + oreYield(op, gain) };
  }
  if (op === 'rake' && !level) return bad('Already at the original grade');
  if (op === 'fill' || (op === 'rake' && level < 0)) {
    if (level === 4) return bad('Highest layer');
    return { delta: { level: level + 1 }, label: 'Raise to ' + (level + 1) };
  }
  if (level === -4) return bad(y < DEEP ? 'Bedrock · fit a shaft here' : 'Bedrock · tunnel sideways');
  const next = level - 1;
  const gain = next < -depth ? yieldAt(k, -next) : soil;
  const vein = op === 'pick' && prospect(k);
  const survey = vein && vein.depth > -next ? ' · ' + vein.type + ' at ' + vein.depth : '';
  return {
    delta: { level: next, depth: Math.max(depth, -next) },
    gain,
    label: (next < 0 ? 'Layer ' + -next + '/4' : 'Lower to ' + next) + ' · ' + oreYield(op, gain) + survey,
  };
}
function planCottage(k, plots) {
  for (const { offset, parts } of plots) {
    const key = k + offset,
      x = midX(key),
      y = midY(key),
      c = tile(key);
    if (!validKey(key) || limits(x, y)) return bad('Move closer to the entire plot');
    if (c?.base || c?.prop || c?.roof || c?.level) return bad('Find a clear, level 4 × 4 site');
    const test = propose(parts.prop || 'deck', key, c, x, y);
    if (test.error) return test;
    if (collides(x, y, 15)) return bad('Clear the cottage site first');
  }
  if (collides(midX(k), midY(k + 2 * ROW), 15)) return bad('Keep the doorstep clear');
  return { plots, label: 'Build a furnished home' };
}
function propose(op, k, c, x, y) {
  if (op === 'remove') return dismantle(c);
  if (plans[op][3] === 'kit') return planCottage(k, blueprints[op]);
  if (op === 'upgrade') {
    if (stores.rank >= 2) return bad('Tools fully upgraded');
    if (!nearPiece(player, 'bench', 145)) return bad('Stand near a workbench');
    return { upgrade: true, label: 'Craft ' + kit[stores.rank + 1] + ' tools' };
  }
  if (protectedSite(x, y)) return bad('Keep this landmark clear');
  if (!c?.base && !c?.prop && rockNear(x, y, 24)) return bad('Mine the boulder first');
  const solid = collides(x, y, 15);
  if (op === 'pick' || op === 'rake' || op === 'fill') return earth(op, c, k, x, y, solid);
  const slot = plans[op][3];
  if (!slot) return bad('Aim at a tree, crate or urn');
  if (c?.[slot]) return bad('Already occupied');
  if (slot === 'base' && c?.prop === 'ladder') return bad('Keep the shaft open');
  if (slot === 'roof' && !c?.prop && !c?.base) return bad('Build a floor or a wall below');
  if (slot !== 'roof' && solid) {
    const span =
      op === 'deck' &&
      (inChasm(x, y, 18) ||
        (x < OVERWORLD_WIDTH && wet(x, y)) ||
        (y < DEEP && sides.some((s) => wet(midX(k + s), midY(k + s))) && !collides(x, y, 0)));
    if (!span) return bad('Clear the site or build on open ground');
    if (!sides.some((d) => tile(k + d)?.base === 'deck' || !collides(midX(k + d), midY(k + d), 12)))
      return bad('Extend planks from the bank');
  }
  if (op === 'ladder') {
    const problem = shaftSite(k);
    if (problem) return bad(problem);
    if (c.base) return bad('Remove the floor first');
    return { delta: { prop: op }, pair: { prop: op, tunnel: true }, label: 'Open shaft' };
  }
  if (op === 'anvil' && pocketAt(x, y)) return bad('Build the forge in the open world');
  if (raisedWall(op) && occupied(x, y)) return bad('Someone is standing here');
  return { delta: { [slot]: op }, label: plans[op][0] };
}
export function preview(a) {
  const { k, op } = a;
  if (typeof op !== 'string' || !Object.hasOwn(plans, op)) return bad('Unknown plan');
  if (!canWork()) return bad('Stand on the ground outside a boss fight');
  const room = pocketAt(player.x, player.y);
  if (room && room !== 'tide') return bad('Leave this encounter to build');
  if (a.site != null || a.rock != null || op === 'axe') return harvest(a);
  if (!validKey(k) || limits(midX(k), midY(k))) return bad('Move closer');
  if (a.was !== stamp(k) || (op === 'upgrade' && a.rank !== stores.rank)) return bad('The site changed');
  const c = tile(k),
    draft = propose(op, k, c, midX(k), midY(k));
  if (draft.error) return draft;
  if (op === 'bed' || draft.plots) {
    const cell = draft.plots ? k + 1 - ROW : k;
    const trade = a.trade ?? nextTrade({ x: midX(cell), y: midY(cell) });
    if (!Number.isInteger(trade) || !trades[trade]) return bad('Choose a valid trade');
    if (draft.plots) draft.trade = trade;
    else draft.delta.trade = trade;
    draft.label = plans[op][0] + ' · ' + trades[trade].job;
  }
  draft.cost = price(op, c);
  const miss = shortfall(draft.cost);
  if (miss) return bad('Need ' + (draft.cost[miss] - stores[miss]) + ' more ' + MAT[miss]);
  return draft;
}
function realign(k) {
  for (const { avatar } of slots) if (keyAt(avatar.x, avatar.y) === k) syncSupport(avatar);
}
export function build(a) {
  if (NET.role === 'guest' || (times.get(curSlot) || 0) > state.time) return;
  const work = preview(a);
  if (work.error) return toast(work.error);
  const { k, op } = a,
    x = work.at?.x ?? midX(k),
    y = work.at?.y ?? midY(k);
  times.set(curSlot, state.time + pace(op));
  player.face = Math.atan2(y - player.y, x - player.x);
  player.swordSwing = 0.24;
  if (work.site) {
    const o = work.site;
    chop(o, cuts());
    if (!o.hp) {
      work.gain = salvageOf(o);
      if (o.tree) cutKindling();
    }
  } else {
    if (work.cost) payMaterials(work.cost);
    if (work.gain) deposit(work.gain);
    if (work.upgrade) {
      stores.rank++;
      toast(kit[stores.rank].toUpperCase() + ' TOOLS · SHARED BY THE PARTY');
    } else if (work.rock != null) quarry(work.rock);
    else {
      const previous = new Set();
      for (const h of residents()) if (!h.problem) previous.add(h.bed.k);
      if (work.plots) {
        for (const { offset, parts } of work.plots) {
          const cell = k + offset;
          const trade = parts.prop === 'bed' ? work.trade : 0;
          change(cell, { ...parts, trade });
          realign(cell);
        }
      } else {
        change(k, work.delta);
        if (work.pair) change(k + BELOW, work.pair);
        realign(k);
      }
      // A trunk on a plot edge can miss every tile-centre collision check.
      // Give a finished building the same clearance as it gets on campaign restore.
      if (work.plots || work.delta?.prop || work.delta?.base) shelterGrovePlots();
      for (const h of residents())
        if (!h.problem && !previous.has(h.bed.k)) {
          const { x, y } = h.route[0];
          burst(x, y - 18, h.trade.color, 34);
          emit({ type: 'sfx', name: 'spiritRise', x, y });
          emit({ type: 'toast', near: true, text: h.name + ' the ' + h.trade.job + ' moved in!' });
        }
    }
    let name = 'hew';
    if (op === 'remove') name = 'shatter';
    else if (op === 'upgrade' || op === 'anvil') name = 'rivet';
    else if (op === 'fill' || op === 'rake' || (op === 'pick' && work.delta?.level >= -1)) name = 'shovel';
    else if (op === 'pick' || op === 'stonewall' || op === 'pave') name = 'quarry';
    emit({ type: 'sfx', name, kind: 'crate', x, y });
  }
  const gain = work.gain;
  let label = gain ? '+' + listSupplies(gain) : '';
  if (gain && (work.site?.tree || work.rock != null || (op === 'pick' && (gain.iron || gain.crystal)))) {
    deposit(yieldBonus(op, gain));
    label = '+' + supplies(op, gain) + practise(op);
  }
  emit({ type: 'craft', x, y, op, label });
  burst(x, y - 5, op === 'pick' ? '#aed7e5' : '#ffcd80', 7);
}
export function fitting() {
  if (!state.started || player.voyage || player.dive || player.rising || player.jumpT || player.alt) return;
  let best,
    range = 86;
  const k = keyAt(player.x, player.y);
  for (const dy of [-ROW, 0, ROW])
    for (const dx of [-1, 0, 1]) {
      const c = tile(k + dx + dy);
      if (c?.prop === 'flag') {
        if (!campAt(c.k) || homePoint()?.k === c.k) continue;
      } else if (!['gate', 'open', 'ladder', 'coffer', 'bed', 'bell'].includes(c?.prop)) continue;
      const d = Math.hypot(c.x - player.x, c.y - player.y);
      if (d < range) {
        range = d;
        best = c;
      }
    }
  // At the threshold E still operates the door, even with the resident on the doorstep.
  if (!best || (range > 54 && (best.prop === 'gate' || best.prop === 'open'))) return nearbyResident(range) || best;
  return best;
}
function bedHint(c) {
  const h = houseAt(c.k);
  return !h || h.problem ? 'E · CHECK THE ROOM' : 'E · ' + h.name + ' · ' + h.trade.job;
}
export const fittingHint = (c) =>
  c.prop === 'coffer'
    ? 'E · OPEN SHARED CHEST'
    : c.prop === 'bell'
      ? 'E · RING THE TOWN BELL'
      : c.prop === 'bed'
        ? bedHint(c)
        : c.prop === 'flag'
          ? engaged()
            ? 'LEAVE COMBAT TO MAKE CAMP'
            : 'E · MAKE THIS YOUR HOME CAMP'
          : c.prop === 'ladder'
            ? c.y >= DEEP
              ? 'E · CLIMB TO SURFACE'
              : 'E · DESCEND MINE SHAFT'
            : c.prop === 'open'
              ? 'E · CLOSE DOOR'
              : 'E · OPEN DOOR';
export function useFitting(c) {
  if (NET.role === 'guest' || !mayCast()) return;
  if (['bed', 'bell', 'coffer'].includes(c.prop)) return openStation(c);
  if (c.prop === 'flag') {
    if (!canWork() || engaged()) return toast('Leave combat and land before making camp');
    if (!inRange(c.x, c.y, 86) || !campAt(c.k)) return toast('Keep a hearth and workbench within three squares');
    progress().hearth = { seed: worldSeed, k: c.k };
    burst(c.x, c.y - 52, '#7ef4e5', 32);
    gameSfx('spiritRise');
    toast('HOME CAMP · RETURN FROM THE ATLAS');
    return;
  }
  if (c.prop === 'ladder') {
    if (engaged()) return toast('Leave combat to use the shaft');
    const end = tile(c.k + (c.y >= DEEP ? -BELOW : BELOW));
    if (end?.prop !== 'ladder' || collides(end.x, end.y, player.r)) return toast('The other end is blocked');
    teleportTo(end.x, end.y);
    burst(end.x, end.y, '#ffc576', 16);
  } else {
    if (c.prop === 'open' && occupied(c.x, c.y)) return toast('Doorway occupied');
    change(c.k, { prop: c.prop === 'open' ? 'gate' : 'open' });
  }
  emit({ type: 'sfx', name: 'latch', x: player.x, y: player.y });
}
