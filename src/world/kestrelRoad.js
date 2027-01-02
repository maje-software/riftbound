// Waypoints for the Kestrel Bell. The road out of town and the bridge work in either direction.
import { gates, fountain } from './city.js';
import { chasms } from './chasms.js';
import { DEEP } from '../core/constants.js';
import { tower, landing, forge, kestrel, resonators } from './kestrel.js';
import { deckAt } from './earthworks.js';

const { launch, bridge } = chasms.find((c) => c.x === 5920 && c.y === 15650);
const east = gates[0];
const lane = [
  [-53, 385],
  [-32, 184],
  [20, 87],
  [86, 39],
  [245, 0],
].map(([x, y]) => ({ x: x + fountain.x, y: y + fountain.y }));
const road = [...lane, east, { x: east.x + 190, y: east.y }, { x: 5250, y: 16710 }, { x: 5370, y: 16410 }, landing];
const ridge = [
  landing,
  { x: 5505, y: 16093 },
  { x: bridge.x, y: bridge.bottom + 84 },
  { x: bridge.x, y: bridge.top - 111 },
  { x: 5610, y: 15261 },
  tower,
];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (t) => Math.max(0, Math.min(1, t));

// Project onto the nearest segment, then aim a short way ahead. No special movement or forced following.
function trail(from, line, name, leg) {
  let skip = 0,
    best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i],
      b = line[i + 1],
      dx = b.x - a.x,
      dy = b.y - a.y;
    const t = clamp(((from.x - a.x) * dx + (from.y - a.y) * dy) / (dx * dx + dy * dy));
    const d = Math.hypot(a.x + t * dx - from.x, a.y + t * dy - from.y);
    if (d < best) {
      best = d;
      skip = i + 1;
    }
  }
  if (best > 750) return;
  while (skip < line.length - 1 && dist(from, line[skip]) < 55) skip++;
  const goal = line.at(-1);
  return {
    aim: line[skip],
    points: line.slice(0, -1),
    start: skip,
    stride: 1,
    name,
    leg,
    metres: Math.round(dist(from, goal) / 10),
  };
}
function boarded(x) {
  for (let y = 15810; y >= 15450; y -= 60) if (!deckAt(x, y)) return false;
  return true;
}

function station(from, aim, name, leg) {
  return { aim, points: [], start: 0, stride: 1, name, leg, metres: Math.round(dist(from, aim) / 10) };
}

export function bellDestination(from, r, returning, dunstan) {
  if (from.y >= DEEP) return forge;
  if (returning && from.y > landing.y - 10 && (from.x < 5620 || from.y > 16160)) return dunstan;
  if (kestrel.lift) {
    if (returning && from.y < tower.y + 80) return tower;
    if (!returning && from.y >= landing.y - 20) return landing;
  }
  if (!returning && from.y >= landing.y - 20 && !r?.landing && (from.x < 5700 || from.y > 16100)) return landing;
  if (returning) return landing;
  if (from.y > tower.y + 80 && r?.route === 'rope' && !kestrel.lift) return launch;
  return tower;
}
export function bellDirection(from, goal, returning, r, rock) {
  if (Math.abs(from.x - landing.x) > 2700 || from.y < 14530 || from.y > 18450) return;
  if (from.cable) return station(from, kestrel.south ? landing : tower, 'Kestrel lift', 'ride');
  if (returning && r?.wins && resonators(r) && dist(from, tower) < 120)
    return station(from, tower, 'Kestrel Bell', r.weapon ? 'hoist' : 'resonator');
  if (kestrel.lift && (returning ? from.y < tower.y + 80 : dist(from, landing) < 150))
    return station(from, returning ? tower : landing, 'Kestrel lift', 'cable');
  const onRoad = returning ? goal.y > landing.y : goal.y === landing.y;
  if (onRoad || (!returning && from.y > 16220 && from.x < 5510)) {
    if (!returning && !r?.landing && rock && from.x > east.x + 105 && from.y < 16970 && from.y > 16100) {
      return {
        aim: rock,
        points: [rock],
        start: 0,
        stride: 1,
        name: 'Boulder',
        leg: 'quarry',
        metres: Math.round(dist(from, rock) / 10),
      };
    }
    const path = returning ? [...road].reverse().concat(goal) : road;
    const gate = returning ? from.x > east.x : from.x < east.x;
    const turn = trail(
      from,
      path,
      gate ? 'East Gate' : returning ? 'Farrier Dunstan' : 'South winch',
      gate ? 'eastGate' : returning ? 'home' : 'winch',
    );
    if (turn && gate) turn.metres = Math.round(dist(from, east) / 10);
    return turn;
  }

  if (!returning && from.y < tower.y + 60 && from.x < 5740)
    return station(from, tower, 'Kestrel Bell', !kestrel.bell ? 'brace' : !kestrel.forge ? 'ladder' : 'call');
  if (!returning && goal.x === launch.x && goal.y === launch.y)
    return trail(from, [landing, { x: 5520, y: 16010 }, launch], 'Blue rope', 'rope');
  if (from.x < 5670) {
    const built = boarded(landing.x) ? landing.x : landing.x !== 5370 && boarded(5370) ? 5370 : 0;
    if (built || r?.route === 'deck') {
      const x = built || landing.x;
      const path = [landing, { x, y: landing.y - 8 }, { x, y: tower.y + 8 }, tower];
      const route = trail(from, returning ? path.reverse() : path, 'Timber crossing', built ? 'deck' : 'planks');
      if (route && from.y >= tower.y + 42 && from.y <= landing.y - 12) route.aim = { x, y: from.y + (returning ? 60 : -60) };
      return route;
    }
  }
  const line = returning ? [...ridge].reverse() : ridge;
  const path = trail(from, line, 'Long bridge', 'ridge');
  if (path && Math.abs(from.x - bridge.x) < 92 && from.y > bridge.top - 68 && from.y < bridge.bottom + 54) {
    path.aim = { x: bridge.x, y: from.y + (returning ? 72 : -72) };
  }
  return path;
}

export const bellClues = {
  brace: 'Brace the bell with 3 timber. The ladder leads to the forge below.',
  ladder: 'Take the ladder down to the forge with 4 stone and 1 iron.',
  call: 'Ring the bell to summon the Hollow Chime. Lure its echo back to the bird.',
  resonator: 'Spend a resonator at the forge below or restore the lift. Ring again for another.',
  hoist: 'Spend your resonator on the lift at the tower, or return to Dunstan.',
  quarry: 'Use Build → Gather on the boulder for stone and iron. Or head north to the winch.',
  eastGate: 'Follow the market road through the east gate.',
  winch: 'Follow the broken cable north. Read the sign at the south winch.',
  cable: 'Use the Kestrel lift to cross the chasm.',
  ride: 'The cage is moving. Step off when it stops.',
  rope: 'Jump from the blue rope marker. Head northwest below ground to the forge.',
  deck: 'Follow the planks across the chasm.',
  planks: 'Choose Build → Planks. Lay seven north from the bank. Save 3 timber for the bell.',
  ridge: 'Cross the long wooden bridge east of the tower.',
  home: 'Pass the fountain and turn south to Dunstan’s stables.',
};
