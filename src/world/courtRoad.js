// Follow the armies' actual march between the palace steps, city gates, river and contested banners.
import { frontRoad } from './city.js';
import { BANNERS } from './front.js';
import { strongholdOf } from './strongholds.js';
import { palaceDoor } from './states.js';

const squared = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
function courtSteps(side) {
  const hold = strongholdOf(side);
  return [palaceDoor(side), hold.at(0, -204), hold.at(0, -92)];
}
let road;
function survey() {
  const path = [...courtSteps('sun'), ...frontRoad.points, ...courtSteps('moon').reverse()];
  // Sample the road first, then check the bend on either side of the closest sample.
  function nearest(p) {
    let best = 0,
      d = Infinity;
    const examine = (i) => {
      const gap = squared(path[i], p);
      if (gap < d) {
        d = gap;
        best = i;
      }
    };
    for (let i = 0; i < path.length; i += 10) examine(i);
    const end = Math.min(path.length, best + 11);
    for (let i = Math.max(0, best - 10); i < end; i++) examine(i);
    return best;
  }
  const flags = [strongholdOf('sun').gates[0], ...BANNERS, strongholdOf('moon').gates[1]].map((mark) => ({
    mark,
    index: nearest(mark),
  }));
  // Compass and minimap share the clipped polyline until the tracked unit moves to another road sample.
  let end, points;
  function chart(last, step) {
    const key = (last + 1) * step;
    if (end !== key) {
      end = key;
      points = step > 0 ? path.slice(0, last) : path.slice(last + 1).reverse();
    }
    return points;
  }
  return { path, nearest, flags, chart };
}

export const courtClues = {
  crownGate: 'Leave Highcrown by the east gate. Cross the river with the army.',
  tideGate: 'Leave Lumenfall by the south gate. Follow the army to Pale Crossing.',
  fightMoon: 'Follow the banners. Look for the turquoise coats of Caelune.',
  fightSun: 'Follow the banners. Look for the gold of Valedorn.',
  report: 'Follow the banner road home or use your capital waystone on the atlas.',
  audience: 'Return through the gate and take the central avenue north to the palace.',
};

export function courtDirection(from, goal) {
  if (goal?.task !== 'dawn1' && goal?.task !== 'veil1') return;
  if (squared(from, goal) < 260 ** 2) return;
  const { path, nearest, flags, chart } = (road ??= survey());
  const start = nearest(from);
  if (squared(from, path[start]) > 840 ** 2) return;
  const last = nearest(goal),
    step = Math.sign(last - start);
  if (!step || squared(goal, path[last]) > 860 ** 2) return;
  let i = start;
  while (i !== last && squared(path[i], from) < 102 ** 2) i += step;
  if (i === last) return;
  const sun = goal.task === 'dawn1';
  const home = palaceDoor(sun ? 'sun' : 'moon');
  const returning = squared(goal, home) < 2;
  let leg = returning ? 'report' : sun ? 'fightMoon' : 'fightSun';
  let mark = goal,
    name = returning ? home.name : 'Front road';
  for (let j = step > 0 ? 0 : flags.length - 1; flags[j]; j += step) {
    const f = flags[j];
    if ((f.index - i) * step < 0 || (last - f.index) * step < 0) continue;
    mark = f.mark;
    if (j === 0 || j === flags.length - 1) {
      name = j === 0 ? 'Highcrown · East Gate' : 'Lumenfall · South Gate';
      if (!returning) leg = j === 0 ? 'crownGate' : 'tideGate';
    } else name = mark.name;
    break;
  }
  if (returning && mark === goal) leg = 'audience';
  return {
    aim: path[i],
    name,
    leg,
    metres: Math.round(Math.sqrt(squared(from, mark)) / 10),
    points: chart(last, step),
    start: step > 0 ? i : path.length - 1 - i,
    stride: 4,
  };
}
