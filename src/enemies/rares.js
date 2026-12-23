// Where the elites of the world stand: ten rare beasts that come back after a while, the guards of the two cities, and the
// ranks of the Deathless March. How they fight: enemies/elites.js.
import { freeSpot } from '../quests/journey.js';
import { districtAt, reach } from '../world/relief.js';
import { MATRIARCH_DEN, far } from '../core/constants.js';
import { gameSfx, toast } from '../core/events.js';
import { simRng, worldSeed } from '../core/seed.js';
import { asPlayer, player, slots, state } from '../core/state.js';
import { war } from '../encounters/war.js';
import { makeElite } from './elites.js';
import { ROSTER } from './roster.js';
import { pay } from '../items/loot.js';
import { progress } from '../player/progress.js';
import { createRng, deriveSeed } from '../rng.js';
import { nearChasm } from '../world/chasms.js';
import { landClear } from '../world/city.js';
import { collides } from '../world/collision.js';
import { otherSide } from '../world/front.js';
import { onGround } from '../world/layers.js';
import { enemies } from '../world/map.js';
import { strongholds } from '../world/strongholds.js';

// ---- Rare beasts ---------------------------------------------------------------------------------------------------------
// Each has two or three haunts; nobody knows which one it will choose next.
const HAUNTS = {
  goldhorn: [
    [far(700), far(3300)],
    [far(900), far(5900)],
    [far(450), far(1900)],
  ],
  bogmother: [
    [far(2500), far(5800)],
    [far(3300), far(5300)],
    [far(2950), far(3300)],
  ],
  twinflame: [
    [far(2600), far(800)],
    [18800, 3600],
  ],
  lanternjaw: [
    [far(8300), far(4700)],
    [far(9200), far(1500)],
    [far(7700), far(5200)],
  ],
  snowblind: [
    [far(11100), far(5600)],
    [MATRIARCH_DEN.x - 1500, MATRIARCH_DEN.y + 1300],
  ],
  oldspore: [
    [far(14000), far(5500)],
    [45300, 5800],
  ],
  prismatica: [
    [far(16400), far(5300)],
    [far(17200), far(3000)],
  ],
  cinderking: [
    [far(6300), far(8600)],
    [far(2900), far(8500)],
  ],
  palecollector: [
    [66400, 5200],
    [71800, 12800],
  ],
  bonewyrm: [
    [65200, 26400],
    [71500, 30250],
  ],
};
const FIRST = 40,
  BACK = [260, 420]; // seconds
export const rares = {}; // type -> { left, x, y } (left: seconds until it comes back, 0 while it is here)
let rng;
export const rareTypes = Object.keys(HAUNTS);
function clearSpot(x, y, r) {
  for (let k = 0; k < 300; k++) {
    const a = k * 2.4,
      d = 22 * Math.sqrt(k),
      px = x + Math.cos(a) * d,
      py = y + Math.sin(a) * d;
    if (!nearChasm(px, py, 65) && !collides(px, py, r) && landClear(px, py, 30)) return { x: px, y: py };
  }
  return { x, y };
}
function updateRares(dt) {
  for (const type of rareTypes) {
    const q = (rares[type] ??= { left: FIRST + rareTypes.indexOf(type) * 12, x: 0, y: 0 });
    if (q.left <= 0) continue;
    q.left -= dt;
    if (q.left > 0) continue;
    q.left = 0;
    // A seeded grove can occupy the whole first haunt. A rumour must always point to dry land.
    const haunts = HAUNTS[type],
      start = Math.floor(simRng() * haunts.length),
      r = ROSTER[type].r + 6;
    let at;
    for (let i = 0; i < haunts.length; i++) {
      const [hx, hy] = haunts[(start + i) % haunts.length],
        point = clearSpot(hx, hy, r);
      if (!collides(point.x, point.y, r) && !nearChasm(point.x, point.y, 65)) {
        at = point;
        break;
      }
    }
    if (!at) {
      q.left = 30;
      continue;
    }
    Object.assign(q, at);
    enemies.push(
      makeElite(type, at.x, at.y, {
        rare: true,
        onDeath() {
          q.left = BACK[0] + simRng() * (BACK[1] - BACK[0]);
        },
      }),
    );
    for (const s of slots)
      if (onGround(s.avatar) && Math.hypot(s.avatar.x - at.x, s.avatar.y - at.y) < 3200)
        asPlayer(s, () => {
          toast(`THE GROUND TREMBLES · ${ROSTER[type].name.toUpperCase()} IS NEAR`);
          gameSfx('horn');
        });
  }
}
// What a tavern knows: marks one living rare on the map for a while.
export function rareNews() {
  if (!pay({ coin: 3 })) return ['It’s three coins, and you haven’t got them.'];
  const here = rareTypes.filter((t) => rares[t] && !rares[t].left),
    told = (progress().rumours ??= {}),
    next = here.find((t) => !(told[t] > state.time)) || here[0];
  if (!next) return ['I haven’t heard a thing today, sorry. Have a drink for your money.'];
  told[next] = state.time + 900;
  return [
    `A trader came in this morning, white as a sheet, and swore they’d seen ${ROSTER[next].name}.`,
    'I’ve marked the place on your map. Be careful, that one’s dangerous.',
  ];
}

// ---- The guards of Highcrown and Lumenfall -----------------------------------------------------------------------------------
const GUARD_BACK = 90;
const missing = []; // { left, make }
function setupGuards() {
  for (const s of strongholds) {
    const kind = s.side === 'sun' ? 'sunguard' : 'moonguard',
      post = (type, x, y, extra) => {
        const make = () =>
          makeElite(type, x, y, {
            side: s.side,
            friend: war.pledge !== otherSide(s.side), // changes with the pledge: updateWar() in encounters/war.js
            home: s.side,
            ...extra,
            onDeath: () => missing.push({ left: GUARD_BACK, side: s.side, make }),
          });
        enemies.push(make());
      };
    // Set the two gate guards back from the towers, including the angled western approach to Lumenfall.
    s.gates.forEach((g, i) => {
      for (const q of [-1, 1]) {
        const nx = Math.cos(g.a),
          ny = Math.sin(g.a);
        post(kind, g.x - nx * 120 - ny * 110 * q, g.y - ny * 120 + nx * 110 * q + (Math.abs(ny) > 0.9 ? 0 : 20), {
          pack: s.side + 'gate' + i,
        });
      }
    });
    // The marshal and their guard flank the palace and temple approaches.
    const keep = s.at(0, 0);
    post(s.side === 'sun' ? 'sunmarshal' : 'moonmarshal', keep.x + 162 * s.m, keep.y - 305, { pack: s.side + 'keep' });
    for (const [x, y] of [
      [-200, -300],
      [60, -300],
      [-697, -274],
    ]) {
      const at = s.at(x, y);
      post(kind, at.x, at.y, { pack: s.side + 'keep' });
    }
    // Patrols along the streets.
    const around = (...points) => points.map(([x, y]) => [s.at(x, y).x, s.at(x, y).y]);
    const routes = [
      around([152, 40], [880, 40], [880, 60], [152, 60]),
      around([-152, 60], [-880, 20], [-880, 40], [-152, 80]),
      around([30, 100], [30, 900], [0, 900], [0, 100]),
    ];
    for (const route of routes)
      for (const q of [0, 1])
        post(kind, route[q * 2][0], route[q * 2][1], { route, step: q * 2 + 1, pack: s.side + 'patrol' + route[1][1] });
  }
}
function updateGuards(dt) {
  for (let i = missing.length - 1; i >= 0; i--) {
    const m = missing[i];
    // Nobody takes a city guard's place while their city is under siege. (The March and the Reach belong to no side.)
    if (m.side && war.siege && war.siege.by !== m.side) continue;
    if ((m.left -= dt) > 0) continue;
    missing.splice(i, 1);
    enemies.push(m.make());
  }
}

// ---- The Deathless March ------------------------------------------------------------------------------------------------------
const MARCH_BACK = 75,
  RANKS = [
    ['deadknight', 'deadknight', 'bonechanter'],
    ['deadlancer', 'deadlancer'],
    ['gravehound', 'gravehound', 'gravehound', 'bonechanter'],
    ['deadknight', 'deadlancer', 'deadknight', 'bonechanter'],
  ];
function setupMarch() {
  let n = 0;
  for (let y = 3000; y < 32000; y += 1530)
    for (let x = 64400; x < 73200; x += 1510) {
      const cx = x + rng() * 500,
        cy = y + rng() * 560;
      // Around the gate there is peace.
      if (nearChasm(cx, cy, 210) || Math.hypot(cx - far(18900), cy - far(4350)) < 900) continue;
      const pack = 'march' + n;
      RANKS[n++ % RANKS.length].forEach((type, i) => {
        const at = clearSpot(cx + (i - 1) * 78, cy + (i % 2) * 70, 26),
          make = () =>
            makeElite(type, at.x, at.y, { pack, march: true, onDeath: () => missing.push({ left: MARCH_BACK, make }) });
        enemies.push(make());
      });
    }
}
export function setupReach() {
  const sites = [
    // Outer glades and both approaches to the old lantern road.
    [-3060, -930],
    [-2780, 1065],
    [-1970, 625],
    [-1800, -780],
    [-1470, 310],
    [-1360, 1720],
    [-1170, -1540],
    [-780, 1290],
    [-260, 1800],
    [-370, -1244],
    [246, -1850],
    [390, 926],
    [810, -1092],
    [1120, 1710],
    [1600, -1690],
    [1612, -480],
    [2260, 1254],
    [2520, -950],
    [3110, 440],
    [3220, -260],
    [-900, -390],
    [-735, 320],
    [-506, 647],
    [-185, -622],
    [195, 463],
    [405, -546],
    [618, 351],
    [806, -240],
    [1130, 627],
    [1260, -475],
    [-407, -307],
    [1555, 220],
  ];
  for (const [i, [dx, dy]] of sites.entries()) {
    const at = freeSpot(reach.x + dx, reach.y + dy, 38);
    if (nearChasm(at.x, at.y, 70) || collides(at.x, at.y, 25) || districtAt(at.x, at.y)?.id !== 'reach') continue;
    const make = () =>
      makeElite(i % 2 ? 'glassmoth' : 'shardling', at.x, at.y, { onDeath: () => missing.push({ left: 68, make }) });
    enemies.push(make());
  }
}
export function setupElites() {
  rng = createRng(deriveSeed(worldSeed, 'elites'));
  setupGuards();
  setupMarch();
}
export const rareFight = {
  id: 'rares',
  busy: () => false,
  reset() {},
  update(dt) {
    updateRares(dt);
    updateGuards(dt);
  },
  state: rares,
  marks() {
    if (!onGround(player)) return [];
    const told = progress().rumours || {};
    return rareTypes
      .filter(
        (t) =>
          rares[t] && !rares[t].left && (told[t] > state.time || Math.hypot(rares[t].x - player.x, rares[t].y - player.y) < 2600),
      )
      .map((t) => [rares[t].x, rares[t].y, '#ff9a3c', 4]);
  },
};
