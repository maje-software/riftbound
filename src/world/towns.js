// A house is the enclosed space reachable from one bed. The same survey drives the host, map, villagers and building guide.
import { beds, bells, tile, layoutVersion, sides, TILE, midX, midY, workday, deposit, validKey } from './earthworks.js';
import { hour, SUNRISE, SUNSET } from './day.js';
import { pocketAt } from '../core/constants.js';

export const radius = 18 * TILE;
export const trades = [
  {
    job: 'Forester',
    role: 'wood',
    coat: '#519058',
    color: '#99deb4',
    names: ['Bram', 'Juniper', 'Moss', 'Heath', 'Rye'],
    line: 'I marked the old trees with gold thread. We’ll leave the young ones standing.',
    offer: 'Bundle of 12 timber',
    cost: 8,
    stock: { wood: 12 },
    yield: { wood: 5 },
  },
  {
    job: 'Prospector',
    role: 'porter',
    coat: '#c57b3c',
    color: '#ffc585',
    names: ['Pella', 'Cairn', 'Flint', 'Rue', 'Clay'],
    line: 'Feel the weight of this parcel. There’s an iron vein right under our feet.',
    offer: '6 stone and 2 iron',
    cost: 12,
    stock: { stone: 6, iron: 2 },
    yield: { stone: 3, iron: 1 },
  },
  {
    job: 'Lamplighter',
    role: 'guard',
    coat: '#38739a',
    color: '#8eccff',
    names: ['Idris', 'Lucan', 'Rook', 'Elva', 'Fen'],
    line: 'One lantern in each window. From the ridge, we look like a fallen constellation.',
    offer: 'Stoneskin tonic · +20 armour for 5 min',
    cost: 18,
    tonic: 'stone',
    yield: { iron: 2 },
  },
  {
    job: 'Minstrel',
    role: 'lute',
    coat: '#9b4b86',
    color: '#efadee',
    names: ['Vesper', 'Lio', 'Fable', 'Viola', 'Pip'],
    line: 'The bell gives me the first note. Listen, the crystals ring back in harmony.',
    offer: 'Quicksilver · +15 haste, +8% walking for 5 min',
    cost: 22,
    tonic: 'swift',
    yield: { crystal: 1 },
  },
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Every bed checks every bell on a layout change. Reject distant districts before measuring the circular boundary.
const near = (a, b) =>
  Math.abs(a.x - b.x) <= radius &&
  Math.abs(a.y - b.y) <= radius &&
  distance(a, b) <= radius &&
  pocketAt(a.x, a.y) === pocketAt(b.x, b.y);
const boundary = (c) => ['wall', 'stonewall', 'window', 'gate', 'open'].includes(c?.prop);
const point = (k) => ({ x: midX(k), y: midY(k) });
const placeNames = ['Oakfall', 'Sunstead', 'Bellwick', 'Rosemead', 'Stonecross', 'Foxmill', 'Hearthsong', 'Greenglass'];
export const ranks = ['Outpost', 'Hamlet', 'Village', 'Town', 'Freehold'];
export function nextTrade(site) {
  const counts = trades.map(() => 0);
  const district = nearbyTown(site);
  if (district) {
    for (const h of district.tenants) counts[h.bed.trade || 0]++;
  } else {
    for (const c of beds.values()) if (near(c, site)) counts[c.trade || 0]++;
  }
  return counts.indexOf(Math.min(...counts));
}
// Don't let an unfinished wall flood the entire world. Doors remain boundaries when a player opens them.
function inspect(bed) {
  const queue = [bed.k],
    previous = new Map([[bed.k, null]]),
    exits = [];
  let lamp = false,
    roof = true;
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i],
      c = tile(k);
    if (c.prop === 'bed' && k !== bed.k) return { problem: 'Give each bed its own enclosed room.' };
    if (!c.base) return { problem: 'Lay a floor under every indoor square, including the bed.' };
    if (!c.roof) roof = false;
    if (c.prop === 'torch' || c.prop === 'fire') lamp = true;
    for (const d of sides) {
      const n = k + d,
        cell = tile(n);
      if (previous.has(n)) continue;
      if (boundary(cell)) {
        if (cell.prop === 'gate' || cell.prop === 'open') exits.push({ door: n, from: k, out: n + d });
        continue;
      }
      if (!cell) return { problem: 'Close gaps in the walls and floor. Leave a door to the street.' };
      if (queue.length >= 64) return { problem: 'Divide the house into rooms of up to 64 floor squares.' };
      queue.push(n);
      previous.set(n, k);
    }
  }
  if (queue.length < 4) return { problem: 'Make space for at least four indoor floor squares.' };
  const exit = exits.find((e) => !previous.has(e.out) && validKey(e.out) && !boundary(tile(e.out)));
  if (!exit) return { problem: 'Build a door with a clear square outside.' };
  if (!roof) return { problem: 'Cover each indoor floor square with shingles or slate.' };
  if (!lamp) return { problem: 'Add a lantern or hearth inside the room.' };
  const route = [exit.out, exit.door];
  for (let k = exit.from; k !== null; k = previous.get(k)) route.push(k);
  return { interior: queue, door: exit.door, route: route.map(point) };
}
let cached = -1;
const houses = new Map(),
  districts = new Map();
function survey() {
  if (cached === layoutVersion) return;
  cached = layoutVersion;
  houses.clear();
  districts.clear();
  for (const b of bells.values()) {
    const name = placeNames[(b.k * 7 + Math.floor(b.y / TILE)) % placeNames.length];
    districts.set(b.k, { ...b, name, tenants: [], jobs: new Set(), income: {} });
  }
  for (const bed of beds.values()) {
    const room = inspect(bed),
      trade = trades[bed.trade || 0];
    const name = trade.names[(bed.k + Math.floor(bed.y / TILE) * 2) % trade.names.length];
    const house = { ...room, bed, trade, name };
    houses.set(bed.k, house);
    if (room.problem) continue;
    // An extra bell cannot collect a second share from the same household.
    let chosen,
      best = Infinity;
    for (const b of districts.values()) {
      if (!near(bed, b)) continue;
      const d = distance(bed, b);
      if (d < best || (d === best && b.k < chosen.k)) {
        best = d;
        chosen = b;
      }
    }
    if (!chosen) continue;
    house.town = chosen;
    chosen.tenants.push(house);
    chosen.jobs.add(trade.job);
    for (const [material, n] of Object.entries(trade.yield)) chosen.income[material] = (chosen.income[material] || 0) + n;
  }
  for (const b of districts.values()) {
    b.tenants.sort((a, b) => a.bed.k - b.bed.k);
    b.rank = Math.min(3, b.tenants.length);
    if (b.jobs.size === trades.length) {
      b.rank = 4;
      for (const m in b.income) b.income[m] *= 2;
    }
  }
}
export function houseAt(k) {
  survey();
  return houses.get(k);
}
export function townAt(k) {
  survey();
  return districts.get(k);
}
export function towns() {
  survey();
  return districts.values();
}
export function residents() {
  survey();
  return houses.values();
}
export function nearbyTown(p, range = radius, rank = 0) {
  let best;
  for (const b of towns()) {
    const d = distance(p, b);
    if (b.rank >= rank && d <= range && near(p, b) && (d < range || !best || b.k < best.k)) {
      best = b;
      range = d;
    }
  }
  return best;
}
export function priceAt(h) {
  return h.town?.rank === 4 ? h.trade.cost / 2 : h.trade.cost;
}
// Each worker walks from a real door to the bed along the room's shortest path. Guests sample the host clock.
export function residentPose(h, time, blocked) {
  const route = h.route,
    n = route.length - 1;
  const now = hour();
  const sun = Math.min(1, Math.max(0, Math.min(now - SUNRISE, SUNSET - now) * 8));
  const far = blocked(route[0].x, route[0].y, 12) ? 2 : 0;
  const leg = Math.min(n - far, 10);
  const period = 17 + leg * 2;
  const t = (time + (h.bed.k % 41) * 1.35) % period;
  // Linger on the doorstep in daylight, then come indoors to rest.
  const d = Math.max(0, Math.min(leg, t - 8, period - t - 5));
  const pos = n - (n - far) * sun * (1 - d / Math.max(1, leg));
  const i = Math.min(n - 1, Math.floor(pos)),
    a = route[i],
    b = route[i + 1];
  const dx = b.x - a.x,
    dy = b.y - a.y;
  return {
    x: a.x + dx * (pos - i),
    y: a.y + dy * (pos - i),
    face: Math.atan2(dy, dx) + (t > period - leg - 5 ? Math.PI : 0),
    walkBlend: sun > 0 && d > 0 && d < leg ? 1 : 0,
    role: h.trade.role,
    coat: h.trade.coat,
  };
}
export function tickTowns(dt) {
  if (!bells.size || !beds.size) return;
  survey();
  let active = false;
  for (const b of districts.values())
    if (b.rank) {
      active = true;
      break;
    }
  if (!active) return;
  workday.elapsed += dt;
  if (workday.elapsed < 90) return;
  workday.elapsed -= 90;
  for (const b of districts.values()) if (b.rank) deposit(b.income);
}
