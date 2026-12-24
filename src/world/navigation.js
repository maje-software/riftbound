// Saltwind Passage on the joined atlas. Boat and swimming motion are integrated on the host.
import { clamp } from '../core/math.js';
import { pocketAt } from '../core/constants.js';
import { port, dock, cay, shift, north, cayDistance, coast } from './tide.js';

export const chartPoint = (p) => (pocketAt(p.x, p.y) === 'tide' ? { x: p.x - shift, y: p.y + north } : { x: p.x, y: p.y });
export const address = (p) => (p.x < 0 ? { x: p.x + shift, y: p.y - north } : p);
export const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lagoon = { x: -15700, y: 10650, rx: 1850, ry: 1320, name: 'Glasswater Lagoon' };
export const inReef = (x, y) => Math.hypot((x - lagoon.x) / lagoon.rx, (y - lagoon.y) / lagoon.ry);
export const shrine = { x: lagoon.x, y: lagoon.y, name: 'The Sunken City of Nacre' };
export const altars = [
  [-610, -290],
  [20, 530],
  [650, -290],
].map(([x, y], i) => ({ x: shrine.x + x, y: shrine.y + y, id: 1 << i }));
const berth = (o, name) => ({ x: o.x - (o === dock ? 365 : 260), y: o.y - 96, name, land: o });
export const home = berth(port, 'Saltwind'),
  haven = berth(dock, 'Bellhaven');
export const pirate = { x: cay.x, y: cay.y + 580, name: cay.name, land: { x: cay.x, y: cay.y + 342 } };
export const logbook = { x: cay.x - 145, y: cay.y + 84 },
  booty = { x: cay.x + 408, y: cay.y - 92 };
export const moorings = [home, haven, pirate];
const endWest = chartPoint(haven);
export const channel = [
  chartPoint(home),
  { x: 0, y: 10304 },
  { x: -4000, y: 10304 },
  { x: -28840, y: 10304, name: 'North Cape' },
  { x: -28840, y: endWest.y, name: 'Harbour mouth' },
  endWest,
];
export const mooring = (a) => moorings.find((m) => range(a, m) < (m === pirate ? 360 : 253));
export const pilotKeys = (k) =>
  (k.a || k.arrowleft ? 1 : 0) | (k.d || k.arrowright ? 2 : 0) | (k.w || k.arrowup ? 4 : 0) | (k.s || k.arrowdown ? 8 : 0);
const steering = (v, dx, dy, speed, tau, dt) => {
  const n = Math.hypot(dx, dy) || 1;
  const f = 1 - Math.exp(-dt / tau);
  v.vx += ((dx * speed) / n - v.vx) * f;
  v.vy += ((dy * speed) / n - v.vy) * f;
  if (dx || dy) {
    const diff = Math.atan2(dy, dx) - v.heading;
    v.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * f;
  }
};
export function depart(a, from, westbound) {
  a.voyage = {
    westbound,
    fromCay: from === pirate,
    helm: false,
    swim: false,
    deep: false,
    depth: 0,
    vx: 0,
    vy: 0,
    heading: westbound ? Math.PI : 0,
    boost: 0,
    cool: 0,
    stroke: 0,
  };
  a.x = from.x;
  a.y = from.y;
  a.tp = (a.tp || 0) + 1;
}
export function plunge(a) {
  const v = a.voyage;
  v.anchor = { ...chartPoint(a), heading: v.heading };
  v.swim = true;
  v.helm = false;
  v.vx = v.vy = v.cool = v.boost = 0;
}
export function reboard(a) {
  const v = a.voyage;
  const anchor = address(v.anchor);
  a.x = anchor.x;
  a.y = anchor.y;
  v.deep = v.swim = false;
  v.depth = v.vx = v.vy = v.cool = v.boost = 0;
  v.heading = v.anchor.heading;
  v.anchor = null;
}
export function helmAction(a, burst) {
  const v = a.voyage;
  if (!v) return;
  if (burst) {
    if (v.cool <= 0) {
      v.cool = v.swim ? 1.35 : 3.2;
      v.boost = v.swim ? 0.44 : 1.52;
    }
  } else if (v.swim) v.deep = !v.deep;
  else v.helm = !v.helm;
}
// Give both manual sailors and the pilot the same buoy line. Round Gullspire on the north,
// then run south outside Bellhaven's headland until the two lights of its inlet line up.
export function nextBuoy(p, westbound) {
  const [east, , , cape, turn, west] = channel;
  const island = chartPoint(cay);
  const dx = p.x - island.x;
  // Clear the beach before setting a long course, even after circling behind the island.
  if (p.y < 10180 && Math.abs(dx) < 960) {
    if (Math.abs(dx) > 530 && Math.abs(p.y - island.y) < 440)
      return { x: island.x + Math.sign(dx) * 1180, y: p.y, name: 'Outer buoy' };
    if (p.y >= island.y) return { x: p.x, y: home.y, name: 'Main channel' };
    if (p.y > island.y - 680) return { x: p.x, y: island.y - 850, name: 'Outer buoy' };
    return { x: island.x + (westbound ? -1140 : 1140), y: p.y, name: 'Outer buoy' };
  }
  if (p.y < 10180 && (westbound ? dx > 0 : dx < 0)) return { x: p.x, y: home.y, name: 'Main channel' };
  if (westbound) {
    if (p.y > 13200) return p.y < turn.y - 65 && p.x < -27800 ? turn : west;
    if (p.x > cape.x + 80) return cape;
    return turn;
  }
  if (p.y > 13200 && p.x > turn.x + 80) return turn;
  if (p.y > cape.y + 120 && p.x < -26600) return cape;
  return east;
}
export function bearing(a) {
  const v = a.voyage,
    p = chartPoint(a);
  if (v.swim) return v.anchor;
  return nextBuoy(p, v.westbound);
}
export function channelEdges(x) {
  const width = 105 + Math.max(0, -x) * 0.63;
  return [Math.max(8020, home.y - width), Math.min(x <= -27800 ? 20660 : 12850, home.y + width)];
}
function seaLane(x, y) {
  if (x < -29260 || x > home.x || y > 20660) return false;
  // Taper into the dredged channels. Do not sail through the mainland or through Vesperra.
  const [top, bottom] = channelEdges(x);
  if (y < top || (y > bottom && y < endWest.y - 150)) return false;
  if (y >= endWest.y - 150 && x > endWest.x) return false;
  if (x < -9000 && y > 12300 && coast(x + shift, y - north, -52)) return false;
  return cayDistance(x + shift, y - north) > 83;
}
const moveToward = (value, target, n) => value + clamp(target - value, -n, n);
export function steer(a, keys, dt) {
  const v = a.voyage,
    p = chartPoint(a);
  let x = p.x,
    y = p.y;
  let dx = Number(!!(keys & 2)) - Number(!!(keys & 1)),
    dy = Number(!!(keys & 8)) - Number(!!(keys & 4));
  if (dx || dy) v.helm = false;
  v.cool = Math.max(0, v.cool - dt);
  v.boost = Math.max(0, v.boost - dt);
  v.depth = moveToward(v.depth, v.deep ? 1 : 0, dt / 1.08);
  const dive = v.swim;
  const speed = dive ? (v.boost ? 726 : 315) : v.boost ? 1650 : 915;
  if (v.helm) {
    const goal = v.westbound ? endWest : home;
    const buoy = nextBuoy(p, v.westbound);
    dx = buoy.x - x;
    dy = buoy.y - y;
    if (range(p, goal) < 150) {
      v.helm = false;
      v.vx = v.vy = dx = dy = 0;
      return 'arrived';
    }
  }
  if (v.boost && !dx && !dy) {
    dx = Math.cos(v.heading);
    dy = Math.sin(v.heading);
  }
  steering(v, dx, dy, speed, dive ? 0.145 : 0.225, dt);
  if (dive) {
    x += v.vx * dt;
    y += v.vy * dt;
    const r = inReef(x, y);
    if (r > 1) {
      x = lagoon.x + (x - lagoon.x) / r;
      y = lagoon.y + (y - lagoon.y) / r;
    }
    v.stroke += dt * (3.2 + Math.hypot(v.vx, v.vy) * 0.015);
  } else {
    const limited = !seaLane(x + v.vx * dt, y);
    if (!limited) x += v.vx * dt;
    else v.vx = 0;
    const shallow = !seaLane(x, y + v.vy * dt);
    if (!shallow) y += v.vy * dt;
    else v.vy = 0;
    if ((limited || shallow) && !v.helm) v.runAground = 0.85;
    else if (v.runAground) v.runAground = Math.max(0, v.runAground - dt);
  }
  const q = address({ x, y });
  if (Math.abs(a.x - q.x) > 10000) a.tp = (a.tp || 0) + 1;
  a.x = q.x;
  a.y = q.y;
  a.face = v.heading;
}
export function oceanUse(a, p) {
  const v = a.voyage;
  if (!v) {
    if (range(a, home.land) < 119) return 'home';
    if (range(a, haven.land) < 120) return 'haven';
    if (range(a, pirate.land) < 122) return 'pirate';
    if (range(a, logbook) < 102) return 'log';
    if (range(a, booty) < 92 && p.corsairMap) return 'dig';
    return;
  }
  const q = chartPoint(a);
  if (!v.swim) {
    if (mooring(a)) return 'dock';
    if (inReef(q.x, q.y) <= 1) return 'swim';
    return 'pilot';
  }
  if (v.depth < 0.12 && range(q, v.anchor) < 182) return 'board';
  if (v.depth > 0.85) {
    if (range(q, shrine) < 136) return 'temple';
    const altar = altars.find((o) => range(q, o) < 106);
    if (altar) return altar.id;
  }
  return 'water';
}
export function oceanHint(a, p) {
  const action = oceanUse(a, p),
    v = a.voyage;
  switch (action) {
    case 'home':
    case 'haven':
    case 'pirate':
      return 'E · TAKE THE HELM OF THE SUNFIN';
    case 'log':
      return 'E · READ THE CORSAIR’S CHART';
    case 'dig':
      return p.corsairGold ? 'THE CACHE IS EMPTY' : 'E · DIG UNDER THE CROOKED PALM';
    case 'dock':
      return 'E · LAND AT ' + mooring(a).name.toUpperCase() + '   /   WASD · SAIL';
    case 'swim':
      return 'E · SWIM IN GLASSWATER   /   SHIFT · FULL SAIL';
    case 'pilot':
      return v.runAground
        ? 'REEF EDGE · TURN BACK OR PRESS SPACE TO FOLLOW BUOYS'
        : v.helm
          ? 'WASD · TAKE THE HELM   /   SHIFT · FULL SAIL'
          : 'WASD · STEER   /   SHIFT · FULL SAIL   /   SPACE · FOLLOW BUOYS';
    case 'board':
      return 'E · BOARD SUNFIN   /   SPACE · DIVE';
    case 'temple':
      return p.nacrePearl ? 'THE CITY SINGS AGAIN' : p.nacreLights === 7 ? 'E · CLAIM THE TIDE PEARL' : 'LIGHT ALL THREE CONCHES';
    case 'water':
      return v.deep ? 'SPACE · SURFACE   /   SHIFT · SURGE' : 'SPACE · DIVE   /   SHIFT · SURGE';
    default:
      return action ? (p.nacreLights & action ? 'CONCH LIT' : 'E · AWAKEN THE CONCH') : '';
  }
}
