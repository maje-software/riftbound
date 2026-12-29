// Saltwind Passage on the joined atlas. Boat and swimming motion are integrated on the host.
import { port, dock, cay } from './tide.js';
import { address, chartPoint, range, lagoon, hulk, wet, swimDepth } from './soundings.js';
import { boardable, ready, lootable } from './privateers.js';
import { clearPilot, guide } from './pilot.js';
export { address, chartPoint, range, lagoon, inReef } from './soundings.js';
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
  (k.a || k.arrowleft ? 1 : 0) |
  (k.d || k.arrowright ? 2 : 0) |
  (k.w || k.arrowup ? 4 : 0) |
  (k.s || k.arrowdown ? 8 : 0) |
  (k.x ? 16 : 0) |
  (k.z ? 32 : 0) |
  (k.j ? 64 : 0);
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
export function depart(a, from, westbound, style = 0) {
  a.moored = null;
  a.voyage = {
    westbound,
    style: Number.isInteger(style) && style >= 0 && style < 4096 ? style : 0,
    metres: 0,
    floor: 0,
    vz: 0,
    auto: 0,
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
  v.volley = null;
  clearPilot(v);
  v.helm = false;
  v.vx = v.vy = v.cool = v.boost = 0;
}
export function reboard(a) {
  const v = a.voyage;
  const anchor = address(v.anchor);
  if (Math.abs(a.x - anchor.x) > 10000) a.tp = (a.tp || 0) + 1;
  a.x = anchor.x;
  a.y = anchor.y;
  v.deep = v.swim = false;
  v.auto = v.metres = v.vz = v.depth = v.vx = v.vy = v.cool = v.boost = 0;
  v.heading = v.anchor.heading;
  v.land = null;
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
  } else if (v.swim) {
    v.auto = v.auto > 0 || (!v.auto && v.metres > 0.5) ? -1 : 1;
  } else {
    clearPilot(v);
    v.helm = !v.helm;
  }
}
// Give both manual sailors and the pilot the same buoy line. Round Gullspire on the north,
// then run south outside Bellhaven's headland until the two lights of its inlet line up.
export function nextBuoy(p, westbound) {
  const [east, , , cape, turn, west] = channel;
  if (westbound) {
    if (p.y > 19650 && p.x < -26600) return west;
    if ((p.y > 11600 && p.x < -26200) || p.x < cape.x + 100) return turn;
    return cape;
  }
  if (p.y > 17000 && p.x < -26400 && p.x > turn.x + 100) return turn;
  if ((p.y > cape.y + 125 && p.y < 20000 && p.x < -26400) || (p.x <= turn.x + 100 && p.y > cape.y + 125)) return cape;
  return east;
}
export function bearing(a) {
  const v = a.voyage;
  if (v.swim) return v.anchor || chartPoint(v.shore || (v.westbound ? home : haven));
  return v.buoy || nextBuoy(chartPoint(a), v.westbound);
}
export function steer(a, keys, dt) {
  const v = a.voyage,
    p = chartPoint(a);
  let x = p.x,
    y = p.y;
  let dx = Number(!!(keys & 2)) - Number(!!(keys & 1)),
    dy = Number(!!(keys & 8)) - Number(!!(keys & 4));
  if ((dx || dy) && v.helm) {
    clearPilot(v);
    v.helm = false;
  }
  v.cool = Math.max(0, v.cool - dt);
  v.boost = Math.max(0, v.boost - dt);
  const dive = v.swim;
  let speed = dive ? (v.boost ? 726 : 315) : (v.boost ? 1650 : 915) * (1 + (v.canvas || 0) * 0.08);
  if (v.helm) {
    const goal = v.westbound ? endWest : home;
    const buoy = guide(v, p, nextBuoy(p, v.westbound));
    if (!buoy) {
      v.vx = v.vy = 0;
      if (buoy === false) {
        v.helm = false;
        clearPilot(v);
        return 'blocked';
      }
      return;
    }
    if (range(p, buoy) < 300) speed = Math.min(speed, Math.max(370, range(p, buoy) * 5));

    dx = buoy.x - x;
    dy = buoy.y - y;
    if (range(p, goal) < 150) {
      clearPilot(v);
      v.helm = false;
      v.vx = v.vy = dx = dy = 0;
      return 'arrived';
    }
  }
  if (v.boost && !dx && !dy) {
    dx = Math.cos(v.heading);
    dy = Math.sin(v.heading);
  }
  steering(v, dx, dy, speed, dive ? 0.145 : v.helm ? 0.1 : 0.225, dt);
  const steps = Math.max(1, Math.ceil((speed * dt) / 14));
  let edge = false;
  for (let i = 0; i < steps; i++) {
    const u = x + (v.vx * dt) / steps,
      w = y + (v.vy * dt) / steps;
    if (wet(u, y, !dive)) x = u;
    else if (v.vx) {
      v.vx = 0;
      edge = true;
    }
    if (wet(x, w, !dive)) y = w;
    else if (v.vy) {
      v.vy = 0;
      edge = true;
    }
  }
  if (edge && v.helm) {
    clearPilot(v);
    if ((v.replans = (v.replans || 0) + 1) > 12) {
      v.helm = false;
      v.replans = 0;
      return 'blocked';
    }
  } else if (!v.helm) v.replans = 0;
  v.runAground = edge ? 0.65 : Math.max(0, (v.runAground || 0) - dt);
  if (dive) {
    swimDepth(v, x, y, keys, dt);
    v.stroke += dt * (3.2 + Math.hypot(v.vx, v.vy, v.vz * 10) * 0.015);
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
    if (a.moored && range(a, a.moored) < 115) return 'returnShip';
    if (range(a, home.land) < 119) return 'home';
    if (range(a, haven.land) < 120) return 'haven';
    if (range(a, pirate.land) < 122) return 'pirate';
    if (range(a, logbook) < 102) return 'log';
    if (range(a, booty) < 92 && p.corsairMap) return 'dig';
    return;
  }
  const q = chartPoint(a);
  if (!v.swim) {
    if (v.board) return 'deck';
    if (boardable(a)) return 'grapple';
    if (boardable(a, true)) return 'occupied';
    if (mooring(a)) return 'dock';
    if (v.land) return 'ashore';
    return 'swim';
  }
  if (v.metres < 0.6) {
    if (v.land) return 'ashore';
    if (v.anchor && range(q, v.anchor) < 182) return 'board';
  }
  if (v.metres >= 60 && range(q, hulk) < 150 && !p.aurelia) return 'salvage';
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
    case 'deck':
      return lootable(v.board)
        ? 'E · PLUNDER THE STRONGBOX'
        : ready(v.board)
          ? 'REACH THE CHEST AT THE BOW'
          : 'WASD · MOVE    /    J · SLASH    /    SHIFT · DODGE';
    case 'occupied':
      return 'ALLY BOARDING    /    2 · SWIM';
    case 'grapple':
      return 'E · BOARD ' + boardable(a).name.toUpperCase();
    case 'returnShip':
      return 'E · RETURN TO THE SUNFIN';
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
    case 'ashore':
      return v.swim ? 'E · CLIMB ASHORE' : 'E · LAND HERE    /    2 · SWIM';
    case 'salvage':
      return 'E · RECOVER THE CAPTAIN’S STRONGBOX';
    case 'swim':
      if (v.runAground) return 'SHALLOWS · TURN OR PRESS E TO SWIM';
      return v.helm ? 'E · SWIM    /    WASD · TAKE THE HELM' : 'J · CANNONS    /    E · SWIM    /    3 · SHIPWRIGHT';
    case 'board':
      return 'E · BOARD SUNFIN   /   SPACE · DIVE';
    case 'temple':
      return p.nacrePearl ? 'THE CITY SINGS AGAIN' : p.nacreLights === 7 ? 'E · CLAIM THE TIDE PEARL' : 'LIGHT ALL THREE CONCHES';
    case 'water':
      return v.metres > 0.6
        ? 'X · DESCEND   /   Z · RISE   /   SPACE · ' + (v.auto < 0 ? 'DIVE' : 'SURFACE')
        : 'SPACE · DIVE   /   SHIFT · SURGE   /   2 · CALL SHIP';
    default:
      return action ? (p.nacreLights & action ? 'CONCH LIT' : 'E · AWAKEN THE CONCH') : '';
  }
}
