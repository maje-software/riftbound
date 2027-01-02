// The stables, the stag and the observatory. Pin the hunt itself, but steer via bridges and mountain passes.
import { fountain, gates } from './city.js';
import { passes } from './gloam.js';
import { bridges, bridgeEnds } from './rivers.js';

const northGate = gates[3];
export const marketRoad = [
  ...[
    [-42, 268],
    [-66, 98],
    [-92, 35],
    [-92, -35],
    [-70, -98],
    [0, -240],
  ].map(([x, y]) => ({ x: fountain.x + x, y: fountain.y + y })),
  northGate,
  { x: northGate.x, y: northGate.y - 178 },
];

const hearthwater = bridges[5],
  south = bridges[2],
  rookfall = passes[0];
const [northBank, southBank] = bridgeEnds(hearthwater, 120);
const [eastBank, westBank] = bridgeEnds(south, 96);
const plains = [...marketRoad, southBank, hearthwater, northBank, { x: 2450, y: 12340 }];
const mountain = [westBank, south, eastBank, { x: 22850, y: 16183 }, rookfall, { x: 23734, y: 15835 }];
const stables = [...plains].reverse(),
  caravan = [...mountain].reverse();
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const huntClues = {
  caravan: 'Follow the northern edge of the grove, then turn southeast toward Tavi.',
  stagGate: 'Leave Hearthmere through the north gate.',
  stagBridge: 'Cross Hearthwater Bridge to the north. Follow the plains northwest.',
  stagTrail: 'Look for the white-eyed stag on the western plains.',
  stagHome: 'Take Hearthwater Bridge south and return to Dunstan through the north gate.',
  huntStables: 'Follow the market road south to Dunstan at the stables.',
  lensBridge: 'Cross the river on the southern bridge. Follow the road to Rookfall Pass.',
  lensPass: 'Take Rookfall Pass, then turn north on the eastern side of the ridge.',
  lensHome: 'Return through Rookfall Pass and take the southern bridge west to Tavi.',
};

function guide(from, points, start, mark, name, leg, aim = points[start]) {
  return { aim, points, start, stride: 1, name, leg, metres: Math.round(distance(from, mark) / 10) };
}

function stagRoad(from, goal) {
  if (from.x < 750 || from.x > 4640 || from.y > 18200 || from.y < 11300) return;
  const home = goal.y >= northGate.y;
  const line = home ? stables : plains;
  const start = line.findIndex((p) => (home ? p.y - from.y : from.y - p.y) > 20);
  if (start < 0) return;
  // A long mounted stride can undershoot the western edge of the fountain by a few units.
  if (Math.abs(from.y - fountain.y) < 95 && Math.abs(from.x - fountain.x) < fountain.r + 22)
    return guide(
      from,
      line,
      start,
      home ? goal : northGate,
      home ? 'Farrier Dunstan' : 'North Gate',
      home ? 'huntStables' : 'stagGate',
      { x: fountain.x - 92, y: from.y + (home ? 20 : -20) },
    );
  if ((home && from.y < northBank.y) || (!home && from.y > southBank.y && from.y <= northGate.y))
    return guide(from, line, start, hearthwater, 'Hearthwater Bridge', home ? 'stagHome' : 'stagBridge');
  if (from.y >= northBank.y && from.y <= southBank.y) {
    const y = from.y + (home ? 64 : -64);
    const x = hearthwater.x + ((y - hearthwater.y) * hearthwater.ax) / hearthwater.ay;
    return guide(from, line, start, home ? southBank : northBank, 'Hearthwater Bridge', home ? 'stagHome' : 'stagBridge', {
      x,
      y,
    });
  }
  if (home) return guide(from, line, start, goal, 'Farrier Dunstan', 'huntStables');
  if (from.y > northGate.y) return guide(from, line, start, northGate, 'North Gate', 'stagGate');
  return guide(from, line, start, goal, 'The Untamed', 'stagTrail');
}

function lensRoad(from, goal) {
  if (from.x < 17400 || from.x > 24600 || from.y < 13250 || from.y > 17100) return;
  const home = goal.x < westBank.x;
  const line = home ? caravan : mountain;
  // The road doubles back north after crossing the ridge. Follow the bend before turning west on the return trip.
  const east = from.x >= rookfall.x - Math.max(-1480, from.y - rookfall.y) * Math.tan(rookfall.a);
  if (east && from.y < (home ? rookfall.y - 43 : 15860)) {
    if (!home) return;
    return guide(from, line, from.y < 15805 ? 0 : 1, rookfall, rookfall.name, 'lensHome');
  }
  const start = line.findIndex((p) => (home ? from.x - p.x : p.x - from.x) > 26);
  if (start < 0) return;
  if (from.x >= westBank.x && from.x <= eastBank.x) {
    const x = from.x + (home ? -58 : 58);
    const y = south.y + ((x - south.x) * south.ay) / south.ax;
    return guide(from, line, start, home ? westBank : eastBank, 'South Bridge', home ? 'lensHome' : 'lensBridge', { x, y });
  }
  if (from.x < westBank.x) return guide(from, line, start, westBank, 'South Bridge', 'lensBridge');
  return guide(from, line, start, rookfall, rookfall.name, home ? 'lensHome' : 'lensPass');
}

// The direct bearing from the Briarfall stone runs into the western face of the ridge.
const grove = [
  { x: 14830, y: 12700 },
  { x: 15670, y: 12970 },
];
export function caravanDirection(from, goal) {
  if (from.x < 11900 || from.x > 15650 || from.y < 11300 || from.y > 13650) return;
  const start = from.x < grove[0].x - 40 || (from.x < 15000 && from.y > grove[0].y + 150) ? 0 : 1;
  return guide(from, grove, start, goal, 'Tavi Reed', 'caravan');
}

export function huntDirection(from, goal) {
  if (!goal || distance(from, goal) < 260) return;
  if (goal.task === 'horse2') return stagRoad(from, goal);
  if (goal.task === 'secondmoon') return lensRoad(from, goal);
}
