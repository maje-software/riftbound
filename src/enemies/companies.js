// The expeditionary companies fight each other on both fronts. Only the host keeps their orders and targets.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { enemyShot } from '../combat/hazards.js';
import { burst, emit } from '../core/events.js';
import { asPlayer, enemyShots, slots, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { disputeSolid, disputes } from '../world/disputes.js';
import { setSupport, syncSupport } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { makeSoldier, ROLES } from './soldiers.js';

const minds = new WeakMap();
export const fronts = {
  isle: { id: 'isle', troops: [], visitors: [], wave: 0, next: 0 },
  weir: { id: 'weir', troops: [], visitors: [], wave: 0, next: 0 },
};

const marchingNames = {
  isle: { knight: 'Marine', archer: 'Deck archer', captain: 'Commodore' },
  weir: { knight: 'Lock guard', archer: 'Sentry', captain: 'Seal keeper' },
};
export const sign = (side) => (side === 'sun' ? 1 : -1);
const friendly = (side) => !slots[0].progress.war?.side || slots[0].progress.war.side === side;

// Regulars enter at the side they hold. A seal squad flanks the regulator from the far bank.
function dispatch(front, side, role, n, offset, y, flank = false) {
  const { x: cx, y: cy } = disputes[front.id];
  const e = makeSoldier(side, role, 0, n, cx + offset, cy + y);
  const level = Math.min(65, Math.max(1, ...front.visitors.map((s) => s.avatar.level)));
  const max = Math.round((role === 'captain' ? 350 : e.max * 0.57) * (1 + level * 0.064));
  const damage = Math.round((role === 'captain' ? 15 : e.damage * 0.6) * (1 + level * 0.04));
  Object.assign(e, {
    kind: 'company',
    name: marchingNames[front.id][role],
    hp: max,
    max,
    damage,
    friend: friendly(side),
    face: side === 'sun' ? 0 : Math.PI,
    walkCycle: n * 1.6,
    walkBlend: 0,
  });
  setSupport(e);
  minds.set(e, { front, think: 0, flank });
  front.troops.push(e);
  enemies.push(e);
}

export function sealCompany(side, bridge) {
  for (let n = 0; n < 3; n++)
    dispatch(
      fronts.weir,
      side,
      n === 0 ? 'captain' : 'knight',
      n + 6,
      sign(side) * (160 - n * 53),
      bridge === 0 ? -820 : 820,
      true,
    );
}

// Keep the landing busy without filling an unvisited region with network entities.
// Swapping levels of detail never despawns anyone in a battle another party member is watching.
export function muster(front, visitors, advantage) {
  const initial = !front.visitors.length;
  front.visitors = visitors;
  if (!visitors.length) {
    for (const e of front.troops) e.hp = 0;
    front.troops.length = 0;
    return;
  }
  front.troops = front.troops.filter((e) => e.hp > 0);
  for (const e of front.troops) e.friend = friendly(e.side);
  if (!initial && front.next > state.time) return;
  front.next = state.time + (initial ? 3 : 6.8);
  front.wave++;
  for (const side of ['sun', 'moon']) {
    const n = front.troops.filter((e) => e.side === side).length;
    const push = side === advantage;
    if (initial) {
      for (let i = 0; i < 4; i++)
        dispatch(front, side, i === 3 ? 'archer' : 'knight', i, -sign(side) * (i === 3 ? 215 : 63 + i * 35), i * 48 - 74);
    }
    // A reserve column lands behind the fighting. The supply route favours one side until the tide or flow turns.
    const count = initial ? 2 : Math.min(7 - n, push ? 3 : 2);
    for (let i = 0; i < count; i++) {
      const role = !initial && i === 0 && front.wave % 4 === 0 && push ? 'captain' : i === 1 ? 'archer' : 'knight';
      dispatch(front, side, role, (front.wave * 3 + i) % 13, -sign(side) * (1090 + 40 * i), i * 64 - 60);
    }
  }
}

function target(e, m) {
  let best = 310;
  m.foe = null;
  m.slot = null;
  const consider = (o, s = null) => {
    const d = spaceDistance(e, o) - (s ? 24 : 0);
    if (d > best) return;
    best = d;
    m.foe = o;
    m.slot = s;
  };
  for (const o of m.front.troops) if (o.side !== e.side && o.hp > 0) consider(o);
  if (!e.friend)
    for (const s of m.front.visitors)
      if (!s.sim.dead && !(s.avatar.stealthUntil > state.time) && !asPlayer(s, unreachable)) consider(s.avatar, s);
}

// One spatial cue per clash, even when the entire rank attacks together. The existing
// foley mixer pans and attenuates by the source position for each listener.
export function battleCue(front, source, name) {
  const listener = front.visitors.find((s) => Math.hypot(source.x - s.avatar.x, source.y - s.avatar.y) < 680);
  if (listener) emit({ type: 'sfx', name, kind: 'soldier', pid: listener.id, x: source.x, y: source.y });
}
function attack(e, m) {
  const foe = m.foe;
  e.cool = ROLES[e.role].every;
  if (!(m.front.nextClash > state.time)) {
    const bow = e.role === 'archer';
    battleCue(m.front, bow ? e : foe, bow ? 'draw' : e.role === 'captain' ? 'hit' : 'enemyHit');
    m.front.nextClash = state.time + (bow ? 0.83 : 0.55);
  }
  e.swing = 0.34;
  e.shootingPlayer = !!m.slot;
  e.tx = Math.round(foe.x);
  e.ty = Math.round(foe.y);
  if (m.slot) {
    if (e.role === 'archer') {
      const d = Math.hypot(foe.x - e.x, foe.y - e.y) || 1;
      enemyShots.push(
        enemyShot(
          {
            x: e.x,
            y: e.y,
            vx: ((foe.x - e.x) * 290) / d,
            vy: ((foe.y - e.y) * 290) / d,
            life: 1.4,
            r: 6,
            damage: e.damage,
          },
          e,
          foe,
        ),
      );
    } else if (foe.inv <= 0) asPlayer(m.slot, () => hurtPlayer(e.damage, 0.65, 5, e.name, false));
    return;
  }
  foe.hit = 0.16;
  foe.hp = Math.max(0, foe.hp - e.damage * 2.2);
  burst(foe.x, foe.y - 6, '#ffe3a8', foe.hp ? 2 : 8);
}

// Everybody's place in their own line: shields first, then bows, so that the next one fills a fallen shield's place.
// Worked out once per tick, when the first of them asks.
function lineUp(front) {
  if (front.linedUp === state.time) return;
  front.linedUp = state.time;
  const next = { sun: 0, moon: 0 };
  for (const bows of [false, true])
    for (const o of front.troops) if (o.hp > 0 && (o.role === 'archer') === bows) minds.get(o).place = next[o.side]++;
}
function march(e, m) {
  const field = disputes[m.front.id];
  const dx = e.x - field.x,
    dy = e.y - field.y;
  if (m.flank) {
    const x = field.x + sign(e.side) * 468;
    if (sign(e.side) * dx < 457 && Math.abs(dy) > 690) return { x, y: e.y };
    if (Math.abs(dy) > 70) return { x, y: field.y };
    m.flank = false;
  }
  // Return to the main road after a chase, going round the island bastions.
  if (Math.abs(dy) > 130) {
    if (field.id === 'weir' && Math.abs(dx) < 448) return { x: field.x + Math.sign(dx || 1) * 466, y: e.y };
    if (field.id === 'isle' && Math.abs(dy) > 190 && Math.abs(Math.abs(dx) - 280) < 120)
      return { x: field.x + Math.sign(dx) * 420, y: e.y };
    return { x: e.x, y: field.y };
  }
  // File into ranks facing the enemy bank.
  lineUp(m.front);
  const slot = m.place ?? 0,
    row = Math.floor(slot / 3);
  return { x: field.x + sign(e.side) * (47 - row * 74), y: field.y + [0, -72, 72][slot % 3] };
}

function step(e, m, t, dt) {
  let dx = t.x - e.x,
    dy = t.y - e.y;
  const range = Math.max(12, Math.hypot(dx, dy));
  dx /= range;
  dy /= range;
  // The front ranks keep room for a hero even after closing to melee range.
  // Friendly troops give way first. The opposing line can still get within sword reach.
  function separate(o, span) {
    const u = e.x - o.x,
      v = e.y - o.y;
    if (u * u + v * v >= span * span) return;
    const d = Math.hypot(u, v);
    if (!d) {
      dx -= sign(e.side);
      return;
    }
    const push = Math.min(2, (span - d) * 0.062) / d;
    dx += u * push;
    dy += v * push;
  }
  for (const o of m.front.troops) if (o !== e && o.hp > 0) separate(o, e.r + o.r + (o.side === e.side ? 29 : 9));
  for (const s of m.front.visitors) separate(s.avatar, e.r + s.avatar.r + (e.friend ? 47 : 22));
  if (dx * dx + dy * dy < 0.0009) return;
  const speed = (e.speed * dt * (e.slow > 0 ? 0.42 : 1)) / Math.max(1, Math.hypot(dx, dy));
  const x = e.x + dx * speed,
    y = e.y + dy * speed;
  if (!disputeSolid(m.front.id, x, y, e.r)) {
    e.x = x;
    e.y = y;
  } else if (!disputeSolid(m.front.id, x, e.y, e.r)) e.x = x;
  else if (!disputeSolid(m.front.id, e.x, y, e.r)) e.y = y;
}

export function moveCompany(e, dt) {
  const m = minds.get(e);
  if (!m) return;
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.cool = Math.max(0, e.cool - dt);
  e.swing = Math.max(0, e.swing - dt);
  if ((m.think -= dt) <= 0) {
    target(e, m);
    m.think = 0.25;
  }
  const foe =
    m.foe?.hp > 0 && !(m.slot && (e.friend || m.slot.sim.dead || m.slot.avatar.stealthUntil > state.time)) ? m.foe : null;
  const x = e.x,
    y = e.y;
  const archer = e.role === 'archer';
  const inReach =
    foe &&
    spaceDistance(e, foe) <= ROLES[e.role].reach + (archer ? 0 : e.r + foe.r) &&
    canReach(e, foe, archer ? 'shot' : 'melee');
  e.ai.state = foe ? 'combat' : 'march';
  if (inReach && e.cool <= 0) attack(e, m);
  step(e, m, inReach ? e : foe || march(e, m), dt);
  const d = Math.hypot(e.x - x, e.y - y);
  if (d > 0) syncSupport(e);
  if (foe) e.face = Math.atan2(foe.y - e.y, foe.x - e.x);
  else if (d > dt * e.speed * 0.4) e.face = Math.atan2(e.y - y, e.x - x);
  if (!foe && d < 0.4) e.face = e.side === 'sun' ? 0 : Math.PI;
  e.walkBlend += (Math.min(1, d / Math.max(0.05, e.speed * dt)) - e.walkBlend) * Math.min(1, dt * 12);
  e.walkCycle += d * 0.115;
}
