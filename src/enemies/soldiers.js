// Soldiers of the two factions: marching along the front road, finding somebody to fight, fighting, escorting a player.
import { sees, spaceDistance } from '../combat/altitude.js';
import { enemyShot } from '../combat/hazards.js';
import { burst } from '../core/events.js';
import { clamp } from '../core/math.js';
import { alivePlayers, levelNear } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, enemyShots, localSlot, player, slotById, state } from '../core/state.js';
import { fightOf } from '../encounters/fights.js';
import { orderFor, soldierFell, soldiers } from '../encounters/war.js';
import { setSupport } from '../world/elevation.js';
import { approach, steerMob } from './mobs.js';
import { awake, outOfSight, trackOpponent } from './rest.js';
import { defeatEnemy } from '../player/combat.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { frontRoad, inCity } from '../world/city.js';
import { onGround } from '../world/layers.js';
import { wayTo } from '../world/rivers.js';

export const ROLES = {
  knight: { hp: 260, damage: 16, reach: 30, every: 1, speed: 118, r: 17 },
  archer: { hp: 170, damage: 13, reach: 250, every: 1.7, speed: 112, r: 15 },
  captain: { hp: 1900, damage: 34, reach: 42, every: 1.3, speed: 104, r: 26 },
};
const SEES = 300, // how far a soldier looks for enemies
  STRAYS = 420, // how far from the road it follows one
  AMONG_THEMSELVES = 2, // soldiers hurt each other this much more than they hurt players
  UNSEEN = 0.1; // seconds between two steps of a soldier whom nobody can see
export const SWING = 0.28; // seconds of a swing or a drawn bow, for the towns' guards too (and for the pictures of both)

// What a soldier is thinking is never sent to guests: entity -> { target, slot, think, at, still, owed }.
const minds = new WeakMap();
const mindOf = (e) => {
  let m = minds.get(e);
  if (!m) {
    // owed: time that has not been played yet. Not the same for everybody, or all of them would step in one tick.
    m = { target: null, slot: null, think: simRng() * 0.4, at: nearestStep(e), still: 0, owed: ((e.n + e.squad * 4) % 6) / 60 };
    minds.set(e, m);
  }
  return m;
};
export const road = frontRoad.points;
export function nearestStep(o) {
  let best = 0,
    d = Infinity;
  for (let i = 0; i < road.length; i++) {
    const q = Math.hypot(road[i].x - o.x, road[i].y - o.y);
    if (q < d) {
      d = q;
      best = i;
    }
  }
  return best;
}
export function makeSoldier(side, role, squad, n, x, y) {
  const { hp, damage, speed, r } = ROLES[role];
  return {
    ...{ kind: 'soldier', side, role, squad, n, x, y, homeX: x, homeY: y },
    ...{ hp, max: hp, damage, speed, r, hit: 0, slow: 0, cool: 0, swing: 0, face: 0, friend: true },
    ai: { state: 'idle' },
  };
}

// A blow or an arrow at a player: soldiers, companies and the towns' guards. shot: { speed, life, glow }; without one it is a blow.
export function strikePlayer(e, slot, shot, { stagger = 0.65, push = 5, name = e.name } = {}) {
  const foe = slot.avatar;
  if (!shot) {
    asPlayer(slot, () => {
      if (player.inv <= 0) hurtPlayer(e.damage, stagger, push, name, false);
    });
    return;
  }
  const { speed, ...rest } = shot,
    d = Math.hypot(foe.x - e.x, foe.y - e.y) || 1;
  enemyShots.push(
    enemyShot(
      { x: e.x, y: e.y, vx: ((foe.x - e.x) / d) * speed, vy: ((foe.y - e.y) / d) * speed, r: 6, damage: e.damage, ...rest },
      e,
      foe,
    ),
  );
}

// Who to fight: the nearest enemy soldier or hostile player. An escort also takes on whatever is near its player, except the
// creatures of a boss or an event.
function findFoe(e, m) {
  let best = SEES;
  m.target = m.slot = null;
  const near = (o, bonus = 0) => {
    const d = spaceDistance(e, o) - bonus;
    if (d >= best || wayTo(e, o) !== o) return false; // not across a river
    best = d;
    return true;
  };
  for (const o of e.escort === undefined ? soldiers() : awake()) {
    if (o.hp <= 0 || o === e || Math.abs(o.x - e.x) > SEES || Math.abs(o.y - e.y) > SEES) continue;
    const foe =
      o.kind === 'soldier' ? o.side !== e.side : e.escort !== undefined && !o.friend && !o.practice && !fightOf(o) && onGround(o);
    if (foe && near(o)) m.target = o;
  }
  if (!e.friend)
    for (const s of alivePlayers()) {
      const p = s.avatar;
      if (!onGround(p) || p.stealthUntil > state.time || asPlayer(s, unreachable) || inCity(p.x, p.y)) continue;
      if (near(p, 40)) {
        m.target = null;
        m.slot = s;
      }
    }
}
function attack(e, m, foe) {
  const role = ROLES[e.role];
  e.cool = role.every;
  e.swing = SWING;
  e.tx = Math.round(foe.x);
  e.ty = Math.round(foe.y);
  if (m.slot)
    return strikePlayer(e, m.slot, e.role === 'archer' && { speed: 270, life: 1.6 }, { push: 6, name: e.name || 'Guard strike' });
  foe.hp -= e.damage * AMONG_THEMSELVES;
  foe.hit = 0.16;
  if (alivePlayers().some((s) => Math.hypot(s.avatar.x - foe.x, s.avatar.y - foe.y) < 700)) burst(foe.x, foe.y - 6, '#ffe3a8', 3);
  if (foe.hp > 0) return;
  foe.hp = 0;
  if (foe.kind === 'soldier') soldierFell(foe);
  else asPlayer(slotById(e.escort) || localSlot, () => defeatEnemy(foe, true));
}
// Moves e towards a point; returns how far away it is.
function walk(e, x, y, speed, dt) {
  const d = Math.hypot(x - e.x, y - e.y);
  if (d < 6) return d;
  const step = Math.min(d, speed * (e.slow > 0 ? 0.42 : 1) * dt);
  e.face = Math.atan2(y - e.y, x - e.x);
  steerMob(e, ((x - e.x) / d) * step, ((y - e.y) / d) * step);
  return d;
}
// goal: a step on the road to hold, with a place next to it.
function march(e, m, goal, dt) {
  const spread = e.n * 2.4,
    last = road[goal];
  if (Math.abs(m.at - goal) <= 2) {
    walk(e, last.x + Math.cos(spread) * (46 + e.n * 5), last.y + Math.sin(spread) * (40 + e.n * 4), e.speed * 0.7, dt);
    m.still = 0;
    return;
  }
  const p = road[m.at],
    lane = ((e.n % 4) - 1.5) * 20,
    from = { x: e.x, y: e.y };
  if (walk(e, p.x - p.dy * lane, p.y + p.dx * lane, e.speed * 0.9, dt) < 40) m.at += Math.sign(goal - m.at);
  // Stuck behind something: step back onto the road.
  m.still = Math.hypot(e.x - from.x, e.y - from.y) < e.speed * dt * 0.3 ? m.still + dt : 0;
  if (m.still > 2.5) {
    e.x = p.x;
    e.y = p.y;
    setSupport(e);
    m.still = 0;
  }
}
export function updateSoldier(e, dt) {
  const m = mindOf(e),
    role = ROLES[e.role];
  // The front is far away most of the time, and its battles go on: in fewer, longer steps.
  dt += m.owed;
  m.owed = 0;
  if (dt < UNSEEN && outOfSight(e)) {
    m.owed = dt;
    return;
  }
  e.cool = Math.max(0, e.cool - dt);
  e.swing = Math.max(0, e.swing - dt);
  if ((m.think -= dt) <= 0) {
    const levels = clamp(levelNear(e) - 10, 0, 50);
    const max = Math.round(role.hp * (1 + levels * 0.041));
    if (max !== e.max) {
      e.hp = (e.hp * max) / e.max;
      e.max = max;
      e.damage = Math.round(role.damage * (1 + levels * 0.023));
    }
    m.think = 0.35;
    const had = m.target || m.slot;
    findFoe(e, m);
    trackOpponent(e, m.slot);
    if (had && !m.target && !m.slot) m.at = nearestStep(e);
  }
  const leader = e.escort !== undefined && slotById(e.escort),
    foe = m.slot ? m.slot.avatar : m.target,
    gone = !foe || (m.slot ? m.slot.sim.dead || e.friend : foe.hp <= 0);
  e.ai.state = m.slot && !gone ? 'combat' : 'idle';
  if (!gone) {
    const d = spaceDistance(e, foe),
      anchor = leader ? leader.avatar : road[m.at];
    if (Math.hypot(anchor.x - e.x, anchor.y - e.y) < STRAYS) {
      const reach = role.reach + (e.role === 'archer' ? 0 : e.r + (foe.r || 17));
      const inReach = d <= reach && sees(e, foe, e.role === 'archer' ? 'shot' : 'melee');
      if (d > reach * 0.9 || !inReach) {
        const goal = approach(e, foe);
        walk(e, goal.x, goal.y, e.speed, dt);
      } else if (e.role === 'archer' && d < 110) walk(e, e.x * 2 - foe.x, e.y * 2 - foe.y, e.speed * 0.6, dt);
      e.face = Math.atan2(foe.y - e.y, foe.x - e.x);
      if (inReach && e.cool <= 0) attack(e, m, foe);
      return;
    }
    m.target = m.slot = null;
    m.at = nearestStep(e);
  }
  if (leader) {
    const a = e.n * 2.1 + 2,
      p = leader.avatar;
    walk(e, p.x + Math.cos(a) * 62, p.y + Math.sin(a) * 52, e.speed * 1.7, dt);
    m.at = nearestStep(e);
  } else march(e, m, orderFor(e), dt);
}
