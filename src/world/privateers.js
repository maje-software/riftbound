// Shared patrols, volleys and boarding parties. The host alone advances these chart positions and ship encounters.
import { wet, sounding, inReef, range, chartPoint } from './soundings.js';
import { clamp } from '../core/math.js';
import { clearPilot } from './pilot.js';

export const fleet = { ships: [] };
export const upgrades = [
  { name: 'Ironclad hull', bonus: '+40 hull', cost: 180 },
  { name: 'Long guns', bonus: '+12 damage', cost: 240 },
  { name: 'Storm canvas', bonus: '+8% speed', cost: 150 },
];
export const rank = (p, i) => ([1, 2, 3].includes(p?.shipRanks?.[i]) ? p.shipRanks[i] : 0);
export const price = (p, i) => upgrades[i].cost * (rank(p, i) + 1);
export function fitShip(v, p) {
  const cap = 120 + rank(p, 0) * 40;
  v.hull = Math.min(cap, (v.hull ?? 120) + cap - (v.capacity ?? 120));
  v.capacity = cap;
  v.guns = rank(p, 1);
  v.canvas = rank(p, 2);
}
export const prize = { x: 262, y: 0 };
export const ready = (b) => b.guards.every((o) => o.hp <= 0);
export const lootable = (b) => ready(b) && range(b, prize) < 86;
export function boardable(a, occupied = false) {
  const q = chartPoint(a);
  return fleet.ships.find((e) => e.hp === 0 && !!e.owner === occupied && !e.sunk && range(e, q) < 360 && clearShot(e, q));
}
export function board(a, id, e, t) {
  const v = a.voyage;
  e.owner = id;
  v.volley = null;
  clearPilot(v);
  v.helm = false;
  v.vx = v.vy = v.boost = v.cool = 0;
  v.board = {
    id: e.id,
    name: e.name,
    x: -250,
    y: 0,
    guard: 100,
    face: 0,
    guards: [-1, 1, 0].map((k, i) => ({ x: k ? 25 : 191, y: k * 78, hp: k ? 2 : 4, cap: !k, next: t + 1 + i * 0.53 })),
  };
}
export function leave(v) {
  const e = fleet.ships.find((o) => o.id === v.board?.id);
  if (e) e.owner = null;
  v.board = null;
}
export function useBoard(v, id, t, reward) {
  const e = fleet.ships.find((o) => o.id === v.board.id && o.owner === id && !o.sunk);
  if (!e) return leave(v);
  if (!lootable(v.board)) return;
  e.sunk = v.plundered = t;
  leave(v);
  reward(e);
}
const patrols = [
  [-3030, 10300, 'Black Pennant'],
  [-9640, 10500, 'Gallows Wind'],
  [-13300, 8770, 'Salt Reaver'],
  [-19200, 10380, 'Widow’s Due'],
  [-25200, 10275, 'Bone Corsair'],
  [-29410, 15100, 'Dusk Marauder'],
  [-8700, 16300, 'Red Typhoon'],
  [-5100, 5900, 'Gallows Wind'],
  [-14400, 29500, 'Widow’s Due'],
];
let serial = 0;
function spawn(x, y, name, index, t) {
  const max = 132 + (index % 3) * 28;
  fleet.ships.push({
    x,
    y,
    home: { x, y },
    id: ++serial,
    index,
    name,
    hp: max,
    max,
    heading: Math.PI,
    fireAt: t + 1.8,
    crew: [],
  });
}
export function clearFleet() {
  fleet.ships = [];
  serial = 0;
}
const closest = (list, p) => list.reduce((best, d) => (!best || range(d.p, p) < range(best.p, p) ? d : best), null);
const safe = (p) => wet(p.x, p.y, true) && sounding(p.x, p.y) > 34 && inReef(p.x, p.y) > 1.15;
function patrolsNear(sailors, t) {
  for (const d of sailors) {
    const p = d.p;
    for (const [i, [x, y, name]] of patrols.entries()) {
      if (Math.hypot(x - p.x, y - p.y) < 2850 && !fleet.ships.some((e) => e.index === i) && safe({ x, y }))
        spawn(x, y, name, i, t);
    }
    // Encounters beyond the trade route. Put them ahead of the bow, outside the immediate view.
    if (p.x > -30000 && p.x < 2400 && Math.abs(p.y - 10304) < 1700) continue;
    if (!safe(p) || d.v.scoutAt > t || fleet.ships.some((e) => range(e, p) < 2500 || range(e.home, p) < 2500)) continue;
    d.v.scoutAt = t + 6;
    for (const off of [0, 1, -1, Math.PI]) {
      const a = d.v.heading + off,
        q = { x: p.x + Math.cos(a) * 1470, y: p.y + Math.sin(a) * 1470 };
      if (!safe(q) || patrols.some(([x, y]) => Math.hypot(q.x - x, q.y - y) < 2100)) continue;
      spawn(q.x, q.y, patrols[serial % patrols.length][2], patrols.length + serial, t);
      break;
    }
  }
}
function skirmish(d, t, dt) {
  const { v, keys, fire, fx } = d,
    b = v.board;
  const dx = Number(!!(keys & 2)) - Number(!!(keys & 1)),
    dy = Number(!!(keys & 8)) - Number(!!(keys & 4));
  const speed = ((b.dodge > t ? 573 : 243) * dt) / (Math.hypot(dx, dy) || 1);
  b.x = clamp(b.x + dx * speed, -313, 313);
  b.y = clamp(b.y + dy * speed, -130, 130);
  b.walk = !!(dx || dy);
  if (b.walk) b.face = Math.atan2(dy, dx);
  const alive = b.guards.filter((o) => o.hp > 0);
  if (fire && !(b.next > t)) {
    b.next = t + 0.38;
    b.swing = t;
    const target = alive.sort((a, c) => range(a, b) - range(c, b))[0];
    if (target) b.face = Math.atan2(target.y - b.y, target.x - b.x);
    if (target && range(target, b) < 126) {
      target.hp--;
      target.hit = t;
      fx('sea-steel');
    } else fx('sea-stroke');
  }
  for (const o of alive) {
    if (!o.hp) continue;
    const r = range(o, b);
    if (o.cut) {
      if (t < o.cut.at) continue;
      if (t < o.cut.at + 0.24) {
        if (!o.cut.done && range(b, o.cut) < o.cut.r && !(b.dodge > t) && !(b.inv > t)) {
          b.guard -= o.cap ? 29 : 18;
          b.inv = t + 0.55;
          fx('sea-hit');
        }
        o.cut.done = true;
        continue;
      }
      o.cut = null;
    }
    if (r > 65) {
      const k = Math.min(1, ((o.cap ? 98 : 126) * dt) / r);
      o.x += (b.x - o.x) * k;
      o.y += (b.y - o.y) * k;
    }
    if (t >= o.next && r < 110) {
      o.cut = { x: b.x, y: b.y, r: o.cap ? 104 : 77, at: t + 0.79 };
      o.next = t + 2.25;
    }
  }
  if (b.guard <= 0) {
    leave(v);
    fx('sea-keel', 'REPELLED · REGROUP AND BOARD AGAIN');
  }
}
function clearShot(a, b) {
  const n = Math.ceil(range(a, b) / 64);
  for (let i = 1; i < n; i++) if (!wet(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
}
function volley(a, b, t, delay) {
  return { x: a.x, y: a.y, ex: b.x, ey: b.y, start: t, at: t + delay };
}
function playerGuns(d, t) {
  const { v, p, fx } = d;
  if (v.volley && t >= v.volley.at) {
    const e = fleet.ships.find((o) => o.id === v.volley.target && o.hp);
    if (e && range(e, { x: v.volley.ex, y: v.volley.ey }) < 202) {
      e.hp = Math.max(0, e.hp - v.volley.power);
      e.hit = t;
      if (!e.crew.includes(d.id)) e.crew.push(d.id);
      if (!e.hp) {
        e.disabled = t;
        e.volley = null;
        fx('sea-break', 'MAST DOWN · CLOSE TO BOARD WITH E');
      } else fx('sea-keel');
    }
    v.volley = null;
  }
  if (!d.fire || v.reloadGun > t) return;
  const e = fleet.ships
    .filter((o) => o.hp > 0 && range(o, p) < 1180 && clearShot(o, p))
    .sort((a, b) => range(a, p) - range(b, p))[0];
  if (!e) return;
  v.volley = { ...volley(p, e, t, 0.19 + range(e, p) * 0.00024), power: 34 + 12 * v.guns, target: e.id };
  v.reloadGun = t + 0.93;
  fx('sea-cannon');
}
function pirateShip(e, sailors, t, dt) {
  if (!e.hp) return;
  const d = closest(sailors, e);
  if (!d) return;
  const r = range(d.p, e),
    aggro = r < 1270 && safe(d.p) && clearShot(e, d.p);
  const target = aggro ? d.p : { x: e.home.x + Math.sin(t * 0.172 + e.id) * 655, y: e.home.y + Math.sin(t * 0.31 + e.id) * 260 };
  const angle = Math.atan2(target.y - e.y, target.x - e.x) + (aggro ? clamp((590 - r) / 233 + 1.58, 0, Math.PI) : 0);
  e.heading += Math.atan2(Math.sin(angle - e.heading), Math.cos(angle - e.heading)) * Math.min(1, dt * 3);
  const step = (aggro ? 212 : 129) * dt,
    q = { x: e.x + Math.cos(e.heading) * step, y: e.y + Math.sin(e.heading) * step };
  if (safe(q)) Object.assign(e, q);
  else e.heading += Math.PI;
  if (e.volley) {
    const shot = e.volley;
    if (t >= shot.at && !shot.done) {
      shot.done = true;
      for (const u of sailors)
        if (!u.v.swim && range(u.p, { x: shot.ex, y: shot.ey }) < 166) {
          u.v.hull = Math.max(0, u.v.hull - 26);
          u.v.damaged = t;
          u.fx('sea-break');
          if (!u.v.hull) u.sink();
        }
    }
    if (t > shot.at + 0.44) e.volley = null;
  } else if (aggro && r < 1000 && t >= e.fireAt) {
    e.volley = volley(e, { x: d.p.x + d.v.vx * 0.35, y: d.p.y + d.v.vy * 0.35 }, t, 1.34);
    e.fireAt = t + 3.18;
    d.fx('sea-cannon');
  }
}
export function runFleet(party, t, dt) {
  const sailors = party.filter((d) => !d.v.board);
  for (const e of fleet.ships) {
    if (e.owner && !party.some((d) => d.id === e.owner && d.v.board?.id === e.id)) e.owner = null;
  }
  fleet.ships = fleet.ships.filter((e) => {
    if (e.owner) return true;
    if (e.sunk) return t - e.sunk < 65;
    if (!e.hp) return t - e.disabled < 100;
    return sailors.some((d) => range(d.p, e) < 3700);
  });
  patrolsNear(sailors, t);
  for (const d of party) {
    if (d.v.board) skirmish(d, t, dt);
    else {
      playerGuns(d, t);
      if (d.v.hull < d.v.capacity && !(d.v.damaged + 8 > t)) d.v.hull = Math.min(d.v.capacity, d.v.hull + dt * 5);
    }
  }
  for (const e of fleet.ships) pirateShip(e, sailors, t, dt);
}
