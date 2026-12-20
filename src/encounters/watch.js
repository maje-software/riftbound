// Watchmen defend a road, not the entire zone. Only the host applies damage. Short-lived volleys are replicated.
import { state, slots } from '../core/state.js';
import { burst } from '../core/events.js';
import { grantCurrency } from '../items/loot.js';
import { steerMob } from '../enemies/mobs.js';
import { collides } from '../world/collision.js';
import { setSupport } from '../world/elevation.js';
import { provinces } from '../world/provinces.js';
import { enemies } from '../world/map.js';

export const watch = { volleys: [] };
const clocks = new Map(),
  target = new WeakMap();
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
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
  e.slow = Math.max(0, e.slow - dt);
  e.hit = Math.max(0, e.hit - dt);
  e.face = Math.atan2(g.y - e.y, g.x - e.x);
  if (distance(g, e) > 48) {
    const step = (e.slow ? 39 : e.speed) * dt;
    steerMob(e, step * Math.cos(e.face), step * Math.sin(e.face));
  } else if (state.time >= a.next) {
    a.next = state.time + 1.45;
    watch.volleys.push({ guard: g.id, post: g.provinceId, x: e.x, y: e.y, hit: true, at: state.time });
    burst(g.x, g.y - 13, '#ff9f66', 4);
    // Getting hit interrupts a shot. The other sentry keeps covering the road.
    const c = clocks.get(g.id);
    if (c) c.next = Math.max(c.next, state.time + 0.54);
  }
}
function defend(p, g) {
  let c = clocks.get(g.id);
  if (!c) {
    c = { next: 0 };
    clocks.set(g.id, c);
  }
  if (state.time < c.next) return;
  let enemy,
    reach = 340;
  for (const e of enemies) {
    if (
      Math.abs(e.x - g.x) > reach ||
      Math.abs(e.y - g.y) > reach ||
      e.hp <= 0 ||
      e.side ||
      e.boss ||
      e.practice ||
      e.quest ||
      e.friend ||
      e.kind === 'elite' ||
      e.kind === 'company' ||
      e.kind === 'soldier' ||
      e.guardId ||
      e.cacheGuard ||
      e.outpost ||
      !e.ai
    )
      continue;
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
  // Watch kills grant neither quest credit nor loot. Leave bosses, escorted chests and scripted enemies alone.
  enemy.hit = 0.17;
  enemy.hp = Math.max(0, enemy.hp - Math.max(8, Math.ceil(enemy.max * 0.24)));
  if (!enemy.hp) {
    enemy.rewarded = true;
    enemy.respawn = enemy.respawnDelay || 12;
    burst(enemy.x, enemy.y, '#efa85a', 6);
  }
}
function update() {
  while (watch.volleys.length && state.time - watch.volleys[0].at > 1.65) watch.volleys.shift();
  for (const p of provinces) {
    if (!slots.some((s) => Math.abs(s.avatar.x - p.x) < 1300 && Math.abs(s.avatar.y - p.y) < 1300)) continue;
    if (p.kind === 'outpost') {
      const next = clocks.get(p.id);
      if (next === undefined) clocks.set(p.id, state.time + 3);
      else if (state.time >= next) {
        clocks.set(p.id, state.time + 68);
        raid(p);
      }
    }
    for (const g of p.guards) defend(p, g);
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
    clocks.clear();
    watch.volleys.length = 0;
  },
};
