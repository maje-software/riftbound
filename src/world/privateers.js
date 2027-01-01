// Shared patrols and broadsides. The host alone advances these chart positions. The fight on deck: encounters/boarding.js.
import { wet, sounding, inReef, range, chartPoint } from './soundings.js';
import { clamp } from '../core/math.js';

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
// A crippled ship within reach of the grapples. Allies can follow a party that is already on its deck.
export function boardable(a) {
  const q = chartPoint(a);
  return fleet.ships.find((e) => e.hp === 0 && !e.sunk && !e.looted && range(e, q) < 360 && clearShot(e, q));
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
const patrolReturns = new Map();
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
    crew: [], // the ids of the players who hit it
    hands: ['corsair', 'corsair', 'corsair', 'corsairGunner', 'corsairGunner', 'corsairCaptain'], // still standing on deck
    berth: null, // its deck while somebody is aboard (world/corsairDeck.js)
  });
}
export function clearFleet() {
  fleet.ships = [];
  patrolReturns.clear();
  serial = 0;
}
const closest = (list, p) => list.reduce((best, d) => (!best || range(d.p, p) < range(best.p, p) ? d : best), null);
const safe = (p) => wet(p.x, p.y, true) && sounding(p.x, p.y) > 34 && inReef(p.x, p.y) > 1.15;
function patrolsNear(sailors, t) {
  for (const d of sailors) {
    const p = d.p;
    d.v.scoutAt ??= t + 60;
    if (fleet.ships.some((e) => !e.sunk && range(e, p) < 2300)) continue;
    for (const [i, [x, y, name]] of patrols.entries()) {
      if (t < patrolReturns.get(i)) continue;
      if (Math.hypot(x - p.x, y - p.y) < 1900 && !fleet.ships.some((e) => e.index === i) && safe({ x, y }))
        spawn(x, y, name, i, t);
    }
    // Encounters beyond the trade route. Put them ahead of the bow, outside the immediate view.
    if (p.x > -30000 && p.x < 2400 && Math.abs(p.y - 10304) < 1700) continue;
    if (!safe(p) || d.v.scoutAt > t || fleet.ships.some((e) => range(e, p) < 2500 || range(e.home, p) < 2500)) continue;
    d.v.scoutAt = t + 100 + (serial % 5) * 10;
    for (const off of [0, 1, -1, Math.PI]) {
      const a = d.v.heading + off,
        q = { x: p.x + Math.cos(a) * 1470, y: p.y + Math.sin(a) * 1470 };
      if (!safe(q) || patrols.some(([x, y]) => Math.hypot(q.x - x, q.y - y) < 2100)) continue;
      spawn(q.x, q.y, patrols[serial % patrols.length][2], patrols.length + serial, t);
      break;
    }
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
    aggro = r < 995 && safe(d.p) && clearShot(e, d.p);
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
  fleet.ships = fleet.ships.filter((e) => {
    if (e.berth !== null) return true;
    const retain = e.sunk ? t - e.sunk < 65 : !e.hp ? t - e.disabled < 100 : party.some((d) => range(d.p, e) < 3700);
    if (!retain && e.index < patrols.length) patrolReturns.set(e.index, t + (e.hp ? 150 : 240));
    return retain;
  });
  patrolsNear(party, t);
  for (const d of party) {
    playerGuns(d, t);
    if (d.v.hull < d.v.capacity && !(d.v.damaged + 8 > t)) d.v.hull = Math.min(d.v.capacity, d.v.hull + dt * 5);
  }
  for (const e of fleet.ships) pirateShip(e, party, t, dt);
}
