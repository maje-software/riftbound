// A bounded host-only search for the buoy line after a detour. Nav points are never trusted from guests.
import { wet, range } from './soundings.js';

const plans = new WeakMap();
export function clearPilot(v) {
  plans.delete(v);
  v.buoy = null;
}
function clear(a, b) {
  const n = Math.ceil(range(a, b) / 54);
  for (let i = 1; i <= n; i++) if (!wet(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, true)) return false;
  return true;
}
// Search a little per tick, then trim bends that can be sailed directly.
function* search(p, goal) {
  const start = { ...p, cost: 0, score: 0 },
    queue = [start],
    seen = new Set();
  for (let count = 0; queue.length && count < 6200; count++) {
    let j = 0;
    for (let k = 1; k < queue.length; k++) if (queue[k].score < queue[j].score) j = k;
    const a = queue[j],
      last = queue.pop();
    if (j < queue.length) queue[j] = last;
    if ((count % 42 === 0 && clear(a, goal)) || (range(a, goal) < 500 && clear(a, goal))) {
      const route = [goal];
      for (let q = a; q.prev; q = q.prev) if (!clear(q.prev, route.at(-1))) route.push(q);
      return route;
    }
    for (let i = 0; i < 8; i++) {
      const x = a.x + Math.round(Math.cos((i * Math.PI) / 4)) * 310,
        y = a.y + Math.round(Math.sin((i * Math.PI) / 4)) * 310;
      const id = x.toFixed() + ',' + y.toFixed();
      if (seen.has(id)) continue;
      const b = { x, y };
      if (!clear(a, b)) continue;
      seen.add(id);
      b.cost = a.cost + range(a, b);
      b.score = b.cost + range(b, goal) * 1.45;
      b.prev = a;
      queue.push(b);
    }
    if (count % 64 === 63) yield null;
  }
  return false;
}
export function guide(v, p, buoy) {
  let plan = plans.get(v);
  if (!plan) {
    plan = { task: search(p, buoy) };
    plans.set(v, plan);
  }
  if (!plan.route) {
    const result = plan.task.next();
    if (!result.done) return null;
    if (!result.value) return false;
    plan.route = result.value;
  }
  const route = plan.route;
  while (route.length > 1 && range(p, route.at(-1)) < 112) route.pop();
  const target = route.at(-1);
  if (route.length === 1 && range(p, target) < 115) {
    clearPilot(v);
    return buoy;
  }
  v.buoy = { x: target.x, y: target.y, name: target.name || 'Fairway' };
  return v.buoy;
}
