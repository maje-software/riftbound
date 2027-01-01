// Watchmen defend a road, not the entire zone. Only the host applies damage. Short-lived volleys are replicated.
import { presentGuard } from './muster.js';
import { state, slots } from '../core/state.js';
import { ordinary } from '../enemies/kinds.js';
import { awake } from '../enemies/rest.js';
import { burst } from '../core/events.js';
import { grantCurrency } from '../items/loot.js';
import { respawnOf, steerMob } from '../enemies/mobs.js';
import { collides } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { provinces } from '../world/provinces.js';
import { beyondCamp, inStartingZone } from '../world/dawnGate.js';
import { prosperityLevel } from '../world/prosperity.js';
import { enemies } from '../world/map.js';

export const watch = { volleys: [] };
const shots = new Map(), // guard -> { next }: when it may shoot again
  raids = new Map(), // outpost -> when the next raiders come. A wipe does not bring them sooner: the last ones may still be there.
  target = new WeakMap(),
  walkers = new Map(); // province -> its patrol. The same objects every time: asked for on every tick and every frame.
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// The two relief archers walk opposite sides of the open lane from the gate to the highway.
// Both machines know the clock and the route count. Only the host calls defend() on their behalf.
export function roadPatrol(p) {
  const level = prosperityLevel(p.side);
  let patrol = walkers.get(p.id);
  if (!patrol) walkers.set(p.id, (patrol = []));
  patrol.length = Math.min(patrol.length, level);
  if (!level) return patrol;
  const dx = Math.sign(p.spur.x - p.x),
    dy = Math.sign(p.spur.y - p.y),
    length = distance(p, p.spur),
    outer = length - 14,
    inner = p.r - 55,
    phase = state.time * 0.58 + p.x * 0.12;
  for (let i = 0; i < level; i++) {
    const sign = i ? 1 : -1,
      along = inner + (outer - inner) * (0.5 + sign * Math.sin(phase) * 0.5),
      cross = 17 * sign,
      outward = sign * Math.cos(phase) > 0 ? 1 : -1;
    const n = (patrol[i] ??= { id: p.id + '-patrol-' + i, side: p.side, patrol: true });
    n.x = p.x + dx * along - dy * cross;
    n.y = p.y + dy * along + dx * cross;
    n.face = Math.atan2(outward * dy, outward * dx);
  }
  return patrol;
}

function raid(p) {
  const g = p.guards[0],
    dx = Math.sign(p.spur.x - p.x),
    dy = Math.sign(p.spur.y - p.y);
  for (let i = 0; i < 2; i++) {
    const d = p.r + 101 + 60 * i,
      x = p.x + dx * d - dy * (i ? 25 : -25),
      y = p.y + dy * d + dx * (i ? 25 : -25);
    if (collides(x, y, 17)) continue;
    const hp = (i ? 96 : 72) * (p.side === 'sun' ? 1 : 3);
    const e = {
      raidPost: p.id,
      kind: p.side === 'sun' ? (i ? 'brute' : 'stalker') : i ? 'boneguard' : 'demon',
      x,
      y,
      homeX: x,
      homeY: y,
      hp,
      max: hp,
      r: 16,
      speed: 86,
      hit: 0,
      slow: 0,
      face: Math.atan2(g.y - y, g.x - x),
      ai: { state: 'combat', aggroRadius: 180, leashDistance: 540 },
    };
    setSupport(e);
    target.set(e, { g, expires: state.time + 28, next: 0 });
    enemies.push(e);
  }
}
function raidMob(e, dt) {
  const a = target.get(e);
  if (!a || state.time > a.expires) {
    e.hp = 0;
    return;
  }
  const g = a.g;
  e.face = Math.atan2(g.y - e.y, g.x - e.x);
  if (distance(g, e) > 48) {
    const step = (e.slow ? 39 : e.speed) * dt;
    steerMob(e, step * Math.cos(e.face), step * Math.sin(e.face));
  } else if (state.time >= a.next) {
    a.next = state.time + 1.45;
    watch.volleys.push({ guard: g.id, post: g.provinceId, x: e.x, y: e.y, hit: true, at: state.time });
    burst(g.x, g.y - 13, '#ff9f66', 4);
    // Getting hit interrupts a shot. The other sentry keeps covering the road.
    const c = shots.get(g.id);
    if (c) c.next = Math.max(c.next, state.time + 0.54);
  }
}
function defend(p, g) {
  if (!presentGuard(g.id)) return;
  let c = shots.get(g.id);
  if (!c) shots.set(g.id, (c = { next: 0 }));
  if (state.time < c.next) return;
  let enemy,
    reach = 340;
  for (const e of awake()) {
    // The snare counts every defeat. Guard kills bypass encounter credit.
    if (e.postHunter) continue;
    if (Math.abs(e.x - g.x) > reach || Math.abs(e.y - g.y) > reach || !(e.raidPost ? e.hp > 0 : ordinary(e))) continue;
    const d = distance(g, e);
    if (d < reach && distance(e, p) < p.r + 185) {
      enemy = e;
      reach = d;
    }
  }
  if (!enemy) {
    c.next = state.time + 0.21;
    return;
  }
  c.next = state.time + 1.16;
  watch.volleys.push({ guard: g.id, post: p.id, x: enemy.x, y: enemy.y, at: state.time });
  // Watch kills grant neither quest credit nor loot.
  enemy.hit = 0.17;
  enemy.hp = Math.max(0, enemy.hp - Math.max(8, Math.ceil(enemy.max * 0.24)));
  if (!enemy.hp) {
    enemy.rewarded = true;
    enemy.respawn = respawnOf(enemy);
    burst(enemy.x, enemy.y, '#efa85a', 6);
  }
}
function update() {
  while (watch.volleys.length && state.time - watch.volleys[0].at > 1.65) watch.volleys.shift();
  for (const p of provinces) {
    if (!slots.some((s) => Math.abs(s.avatar.x - p.x) < 1300 && Math.abs(s.avatar.y - p.y) < 1300)) continue;
    if (
      p.kind === 'outpost' &&
      !inStartingZone(p.x, p.y) &&
      slots.some((s) => Math.abs(s.avatar.x - p.x) < 1300 && Math.abs(s.avatar.y - p.y) < 1300 && beyondCamp(s))
    ) {
      const next = raids.get(p.id);
      if (next === undefined) raids.set(p.id, state.time + 3);
      else if (state.time >= next) {
        raids.set(p.id, state.time + 68);
        if (presentGuard(p.guards[0].id)) raid(p); // nobody storms an empty post
      }
    }
    for (const g of p.guards) defend(p, g);
    for (const g of roadPatrol(p)) defend(p, g);
  }
}
export const watchFight = {
  id: 'watch',
  busy: () => false,
  state: watch,
  update,
  owns: (e) => !!e.raidPost,
  updateMob: raidMob,
  kill(e) {
    grantCurrency('coin', 2);
    burst(e.x, e.y, '#ffb857', 8);
  },
  reset() {
    shots.clear();
    watch.volleys.length = 0;
  },
};
