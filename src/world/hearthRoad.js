// Follow the existing Emberwatch highway to the fountain, without moving the quest pin off Sorrel.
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

export function roadAdvice(route, from) {
  if (!route) return;
  switch (route.leg) {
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
    case 'envoy':
      return 'Find Envoy Sorrel west of the fountain.';
  }
}
