// March the combined land height so neighbouring slopes share continuous contours.
import { OVERWORLD_WIDTH } from '../core/constants.js';
import { terrainNoise, terrainSmooth } from '../core/math.js';
import { landZ } from '../world/landforms.js';
import { lip, nearbyRims } from '../world/scarps.js';
import { terraceWeight, terraces } from '../world/terraces.js';

const step = 24;
const extra = 32;
function sample(benches, x, y) {
  let r = 0;
  for (let i of benches) {
    let e = terraceWeight(i, x, y);
    if (e <= 0 || e >= 1) continue;
    let a = Math.atan2(y - i.y, x - i.x) - i.angle,
      o = 1 - terrainSmooth(0.76, 0.965, Math.cos(a - i.ramp));
    r = Math.max(r, terrainSmooth(0, 0.15, Math.min(e, 1 - e)) * o);
  }
  if (!r) return 0;
  for (let e of nearbyRims(x, y) || []) if (Math.abs(e.x - x) < e.span + 65 && Math.abs(y - lip(e, x)) < 155) return 0;
  let i = 0.7 * terrainNoise(x, y, 145, 74) + 0.3 * terrainNoise(x, y, 57, 19);
  return r * terrainSmooth(0.29, 0.68, i);
}
function gradient(benches, x, y, height, allow) {
  let a = (landZ(x - step, y) - landZ(x + step, y)) / 48,
    o = (landZ(x, y - step) - landZ(x, y + step)) / 48,
    s = Math.hypot(a, o),
    c = terrainSmooth(0.094, 0.226, s) * sample(benches, x, y);
  return c < 0.015 || !allow(x, y) ? null : { x: x, y: y, z: height, nx: a / s, ny: o / s, strength: c };
}
function crosses(from, to, level) {
  return Math.min(from, to) < level && Math.max(from, to) >= level;
}
export function isolines(column, row, layer, coast, allow = () => true) {
  let a = column * 768 - step,
    o = row * 768 - step,
    s = terraces.filter(
      (e) =>
        e.layer === layer &&
        (coast ? e.x > OVERWORLD_WIDTH : e.x <= OVERWORLD_WIDTH) &&
        e.x + e.radius >= a &&
        e.x - e.radius <= a + 768 + 48 &&
        e.y + e.radius >= o &&
        e.y - e.radius <= o + 768 + 48,
    );
  if (!s.length) return [];
  let c = new Float64Array(1225);
  for (let e = 0; e < 35; e++) for (let t = 0; t < 35; t++) c[e * 35 + t] = landZ(a + t * step, o + e * step);
  let l = new Map(),
    u = new Map();
  function d(e, t, n) {
    let r = e * 2 + +(t === 35);
    if (!l.has(r)) {
      let u = (n - c[e]) / (c[e + t] - c[e]),
        d = a + ((e % 35) + (t === 1 ? u : 0)) * step,
        f = o + (Math.floor(e / 35) + (t === 35 ? u : 0)) * step;
      l.set(r, gradient(s, d, f, n, allow));
    }
    return l.get(r);
  }
  function f(e, t) {
    u.has(e) || u.set(e, []);
    u.get(e).push(t);
  }
  for (let e = 0; e < 34; e++)
    for (let t = 0; t < 34; t++) {
      let n = e * 35 + t,
        r = c[n],
        i = c[n + 1],
        a = c[n + 35],
        o = c[n + 35 + 1],
        s = Math.min(r, i, a, o);
      if (s >= 124) continue;
      let l = s < 44 ? 44 : s < 84 ? 84 : 124;
      if (l > Math.max(r, i, a, o)) continue;
      let u = [];
      crosses(r, i, l) && u.push(d(n, 1, l));
      crosses(a, o, l) && u.push(d(n + 35, 1, l));
      crosses(r, a, l) && u.push(d(n, 35, l));
      crosses(i, o, l) && u.push(d(n + 1, 35, l));
      if (u.length === 2 && u[0] && u[1]) {
        if (t === 0 || e === 0 || t > extra || e > extra) for (let e of u) e.continues = true;
        else (f(u[0], u[1]), f(u[1], u[0]));
      }
    }
  let p = [];
  function m(e) {
    let t,
      n = e,
      r = [];
    for (; u.has(n);) {
      r.push(n);
      let [e, i] = u.get(n);
      u.delete(n);
      let a = e === t ? i : e;
      t = n;
      n = a;
    }
    n === e && r.push(e);
    p.push(r);
  }
  for (let [e, t] of u) t.length === 1 && m(e);
  for (let e of u.keys()) m(e);
  return p;
}
