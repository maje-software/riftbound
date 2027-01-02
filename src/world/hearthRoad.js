// Follow the existing Emberwatch highway to the fountain, without moving the quest pin off Sorrel.
import { huntClues, marketRoad } from './huntingRoad.js';
import { courtClues } from './courtRoad.js';
import { bellClues } from './kestrelRoad.js';
import { roads, fountain, gates } from './city.js';
import { bridges } from './rivers.js';
import { provinces } from './provinces.js';

let road;
// One point every 30 world units. Keep the real bend and both banks instead of drawing a chord across the river.
function survey() {
  const line = roads[0].points;
  const end = line.findIndex((p) => p.y > fountain.y - 75);
  const points = line.slice(0, end);
  const index = (y) => points.findIndex((p) => p.y >= y);
  const fork = index(provinces.find((p) => p.id === 'barley').spur.y);
  const bridge = bridges[5];
  const crossing = index(bridge.y - bridge.long - 40);
  const north = index(gates[3].y);
  const farBank = index(bridge.y + bridge.long);
  return { points, fork, crossing, north, bridge, farBank };
}
export function hearthHighway() {
  return (road ??= survey());
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(points, from) {
  // The approach runs strictly south. Start with the same latitude and search only while a closer point is possible.
  let lo = 0,
    hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].y < from.y) lo = mid + 1;
    else hi = mid;
  }
  let best = lo,
    length = dist(points[lo], from);
  for (const step of [-1, 1]) {
    for (let i = lo + step; points[i] && Math.abs(points[i].y - from.y) < length; i += step) {
      const d = dist(points[i], from);
      if (d < length) {
        best = i;
        length = d;
      }
    }
  }
  return best;
}
export function hearthDirection(from, goal, gate) {
  if (
    !gate ||
    !goal ||
    goal.task !== 'ember3' ||
    dist(goal, fountain) > 340 ||
    from.y > fountain.y + 70 ||
    from.y < gate.y - 3250 ||
    Math.abs(from.x - gate.x) > 3500
  )
    return;
  const { points, fork, crossing, north, bridge, farBank } = hearthHighway();
  const approaching = from.y < gate.y - 30;
  let i = nearest(points, from);
  if (!approaching && dist(points[i], from) > 820) return;
  if (approaching && Math.abs(from.x - gate.x) > 1700) return;
  const bank = bridge.y - bridge.long;
  const onApproach = from.y > bank - 295 && from.y < bridge.y + bridge.long;
  const cross = Math.abs((from.y - bridge.y) * bridge.ax - (from.x - bridge.x) * bridge.ay);
  // Rejoin the dry approach if coming back from the riverbank or the sides of a gate.
  if (approaching) {
    const entry = points.findIndex((p) => p.y >= gate.y);
    i = Math.max(0, entry - 4);
  } else if (onApproach && from.y < bridge.y && cross > bridge.wide + 25) {
    i = crossing - 5;
  } else if (from.y < gates[3].y && from.y > gates[3].y - 215 && Math.abs(from.x - gates[3].x) > 65) {
    i = north - 5;
  }
  // Near the narrow bridge, aim close enough to correct a lateral drift with eight-way controls.
  const lead = onApproach ? 58 : 130;
  while (i < points.length && dist(points[i], from) < lead) i++;
  const aim = points[i] || goal;
  const next = (leg, mark) => ({ aim, leg, name: landmarks[leg], metres: Math.round(dist(mark, from) / 10), start: i, points });
  if (approaching) return next('gate', gate);
  if (from.y < points[fork].y - 90) return next('fork', points[fork]);
  if (from.y < points[farBank].y) return next('bridge', points[farBank]);
  if (from.y < gates[3].y) return next('town', gates[3]);
  return next('envoy', goal);
}
const landmarks = {
  gate: 'Dawn Gate',
  fork: 'Barleycross fork',
  bridge: 'Hearthwater Bridge',
  town: 'North Gate',
  envoy: 'Envoy Sorrel',
};

// The market road fits between the fountain and the houses. Visit the same stops in reverse on the way back.
const northGate = gates[3];
const stableRoad = [...marketRoad].reverse();
function marketDirection(from, goal, outbound) {
  const road = outbound ? marketRoad : stableRoad;
  const start = road.findIndex((p) => (outbound ? from.y - p.y : p.y - from.y) > 20);
  if (start < 0 || from.y < northGate.y - 1950 || from.y > fountain.y + 535) return;
  if (Math.abs(from.x - fountain.x) > (from.y < northGate.y - 120 ? 1800 : 240)) return;
  const through = outbound ? from.y > northGate.y : from.y < northGate.y;
  const name = through ? 'North Gate' : outbound ? 'Bitter apples' : 'Farrier Dunstan';
  return {
    aim: road[start],
    points: road,
    start,
    stride: 1,
    name,
    metres: Math.round(dist(from, through ? northGate : goal) / 10),
    leg: through ? (outbound ? 'orchard' : 'stables') : null,
  };
}
// From the square, skirt the fountain before turning south between the houses.
export function stableDirection(from, goal) {
  const dx = from.x - fountain.x,
    dy = from.y - fountain.y;
  if (goal?.task === 'horse1' && goal.y < northGate.y) return marketDirection(from, goal, true);
  if (goal?.giver !== 'dunstan' && goal?.task !== 'horse1') return;
  if (dy < -112) return marketDirection(from, goal, false);
  if (Math.abs(dx) > 475 || dy > 360) return;
  const side = dx > 0 ? 1 : -1;
  const points = [];
  const add = (x, y) => points.push({ x: fountain.x + x, y: fountain.y + y });
  if (dy < -36 && Math.abs(dx) < 70) add(side * 93, -80);
  if (dy < 38 && Math.abs(dx) > 112) add(side * 84, 8);
  if (dy < 46) add(side * 82, 95);
  if (dy < 160) add(-22, 209);
  add(-53, 384);
  return { aim: points[0], points, start: 0, stride: 1, name: goal.name, metres: Math.round(dist(from, goal) / 10) };
}

export function roadAdvice(route, from) {
  if (!route) return;
  if (huntClues[route.leg]) return huntClues[route.leg];
  if (courtClues[route.leg]) return courtClues[route.leg];
  if (bellClues[route.leg]) return bellClues[route.leg];
  switch (route.leg) {
    case 'ferryGate':
      return 'Take the Dawn Gate through Emberwatch’s south wall.';
    case 'gate':
      return 'Leave through the golden wings of the Dawn Gate to the south.';
    case 'fork':
      return 'Follow the brass swallows south to Barleycross.';
    case 'bridge':
      return Math.abs(from.y - route.points[hearthHighway().fork].y) < 360
        ? 'South to Hearthmere. The inn at Barleycross is east.'
        : 'Stay on the road and cross Hearthwater Bridge.';
    case 'town':
      return 'Enter Hearthmere through the North Gate.';
    case 'orchard':
      return 'Leave through the north gate. Look for bitter apples to the west, before the river.';
    case 'stables':
      return 'Take the north gate into town. Dunstan is south of the fountain.';
    case 'envoy':
      return 'Find Envoy Sorrel west of the fountain.';
  }
}
