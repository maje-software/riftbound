// Host-only fort tactics. Orders carry a visible destination, never an entity reference, across the network.
import { enemyShots, player, state } from '../core/state.js';
import { burst, emit } from '../core/events.js';
import { canReach, heightOf, sees, spaceDistance } from '../combat/altitude.js';
import { enemyShot } from '../combat/hazards.js';

const squadOf = new WeakMap();
const casting = new Set();
const times = { guard: 2.8, mender: 1.45, flank: 0.61 },
  reach = { guard: 108, mender: 246 }; // how far a shield and a heal go: to choose somebody, to hold it and to take the blow
export function postSquad(team, fort) {
  if (fort) {
    team[0].duty = 'guard';
    team[2].duty = 'mender';
    team[2].kind = 'fieldMender';
    for (const e of team) squadOf.set(e, team);
  }
  if (team[1]?.range) team[1].duty = 'flank';
  return team;
}
function track(order, t) {
  order.x = t.x;
  order.y = t.y;
  order.z = heightOf(t);
}
function start(e, t) {
  const o = { start: state.time, until: state.time + times[e.duty] };
  track(o, t);
  e.order = o;
  if (e.duty !== 'flank') e.ai.partner = squadOf.get(e).indexOf(t);
  casting.add(e);
  return o;
}
function finish(e, delay) {
  e.ai.readyAt = state.time + delay;
  if (e.duty === 'flank') e.shotCd = delay;
  e.order = null;
  casting.delete(e);
}
function interrupt(e) {
  finish(e, e.duty === 'flank' ? 1.2 : 4);
  e.cutUntil = state.time + 0.86;
  burst(e.x, e.y - 10, e.duty === 'guard' ? '#90dcff' : '#ffc387', 6);
}
export function resetDuty(e) {
  if (!e.duty) return;
  finish(e, e.duty === 'flank' ? 1.65 : 0);
  e.cutUntil = 0;
}
// Stunned mobs skip their normal AI tick. Cancel wind-ups even when the stun ends before the cast would.
export function checkOrders() {
  for (const e of casting) {
    if (e.hp <= 0 || e.ai.state !== 'combat') resetDuty(e);
    else if (e.stun > 0) interrupt(e);
  }
}
function partner(e) {
  const t = squadOf.get(e)?.[e.ai.partner];
  return t?.hp > 0 && t.ai.state === 'combat' ? t : null;
}
// A guard's shield stops what comes from its front: up to where the cosine of the angle falls below this. Drawn as wide as it
// covers (render/tactics.js).
export const GUARD_COVER = 0.45;
export function defendSquad(t, amount, source) {
  if (t.hp <= 0 || amount <= 0 || source === 'dot') return amount;
  if (t.duty === 'mender' && t.order) interrupt(t);
  const g = squadOf.get(t)?.[0],
    o = g?.order;
  if (!o || g.stun > 0 || g.hp <= 0 || o.until <= state.time || partner(g) !== t || spaceDistance(g, t) > reach.guard)
    return amount;
  // The bearing locks on raise. A second attacker can circle behind, and the guard never protects himself.
  const dx = player.x - t.x,
    dy = player.y - t.y;
  if (dx * Math.cos(o.face) + dy * Math.sin(o.face) < GUARD_COVER * Math.hypot(dx, dy) || !canReach(g, t)) return amount;
  const saved = Math.min(o.left, amount * 0.55);
  o.left -= saved;
  o.hit = state.time;
  burst(t.x, t.y - 9, '#84e5ff', 4);
  if (o.left <= 0) interrupt(g);
  return amount - saved;
}
// Choose once per cast, within this group only. No chaining between neighbouring garrisons.
function choose(e, guard) {
  let best = null,
    score = Infinity;
  for (const t of squadOf.get(e)) {
    if (t === e || t.hp <= 0 || t.ai.state !== 'combat' || (!guard && t.hp > 0.78 * t.max)) continue;
    const ratio = t.hp / t.max - (guard && t.duty === 'mender' ? 0.25 : 0);
    if (ratio >= score || spaceDistance(e, t) > reach[e.duty] || !canReach(e, t)) continue;
    best = t;
    score = ratio;
  }
  return best;
}
function support(e, step, steer) {
  const guard = e.duty === 'guard';
  if (!e.order) {
    if (e.ai.readyAt > state.time) return false;
    const t = choose(e, guard);
    if (!t) {
      e.ai.readyAt = state.time + 0.25;
      return false;
    }
    const o = start(e, t);
    if (guard) {
      o.face = Math.atan2(player.y - t.y, player.x - t.x);
      o.left = o.max = Math.round(e.max * 0.22);
    }
  }
  const t = partner(e),
    o = e.order;
  if (!t || spaceDistance(e, t) > reach[e.duty] || !sees(e, t)) {
    finish(e, 1);
    return false;
  }
  track(o, t);
  if (o.until <= state.time) {
    if (!guard) {
      t.hp = Math.min(t.max, t.hp + Math.ceil(t.max * 0.27));
      burst(t.x, t.y, '#6ff8b2', 12);
      emit({ type: 'sfx', name: 'heal', x: t.x, y: t.y });
    }
    finish(e, guard ? 3.4 : 5);
    return false;
  }
  if (guard) {
    const dx = t.x + Math.cos(o.face) * 42 - e.x,
      dy = t.y + Math.sin(o.face) * 42 - e.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 4) steer(e, (dx / distance) * step * 1.35, (dy / distance) * step * 1.35);
  }
  return true;
}
function flank(e, d, dt, step, steer, chase) {
  if (e.order) {
    const o = e.order;
    if (o.until > state.time) return;
    const a = Math.atan2(o.y - e.y, o.x - e.x),
      v = e.kind === 'skeletonArcher' ? 295 : 265;
    emit({ type: 'sfx', name: 'enemyAttack', x: e.x, y: e.y, kind: e.kind });
    enemyShots.push(
      enemyShot({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2.25, r: 6, damage: e.damage }, e, o),
    );
    e.ai.side = -e.ai.side;
    e.shotAt = state.time; // for its drawing
    finish(e, e.kind === 'skeletonArcher' ? 1.54 : 1.14);
    return;
  }
  e.shotCd = Math.max(0, e.shotCd - dt);
  if (d > e.range + 55 || !sees(e, player, 'shot')) return chase(e, player, step);
  e.ai.side ??= e.outpost % 2 ? 1 : -1;
  if (e.shotCd <= 0) {
    start(e, player);
    return;
  }
  // Close from the wing, retreat diagonally in melee, alternate shoulders between volleys.
  const a = Math.atan2(player.y - e.y, player.x - e.x);
  const radial = Math.max(-1, Math.min(1, (d - 190) / 63));
  const side = e.ai.side * 0.78,
    len = Math.hypot(radial, side);
  steer(
    e,
    ((Math.cos(a) * radial - Math.sin(a) * side) * step) / len,
    ((Math.sin(a) * radial + Math.cos(a) * side) * step) / len,
  );
}
// A guard can still hit a player at arm's length. Menders lay down their weapons while channelling.
export function updateDuty(e, d, dt, step, steer, chase) {
  if (e.duty === 'flank') {
    flank(e, d, dt, step, steer, chase);
    return;
  }
  if (support(e, step, steer)) return;
  // A mender works behind its front line. Cut it off from the pack and it has to fight.
  if (
    e.duty === 'mender' &&
    d < 153 &&
    squadOf.get(e).some((t) => t !== e && t.hp > 0 && t.ai.state === 'combat' && spaceDistance(e, t) < 199)
  ) {
    if (d < 118) {
      const a = Math.atan2(e.y - player.y, e.x - player.x);
      steer(e, Math.cos(a) * step, Math.sin(a) * step);
    }
    return;
  }
  chase(e, player, step);
}
