// Group adjacent collision footprints into continuous, sloping rock faces.
import { hash2 } from '../core/math.js';
import { regionAt } from './regions.js';
import { FACE_ROCK } from './ridgeProfiles.js';

const geology = {
  plains: `pine`,
  glade: `pine`,
  forest: `fen`,
  isle: `pine`,
  abyss: `rime`,
  pale: `ice`,
  shadow: `basalt`,
  march: `basalt`,
  cinder: `fire`,
  ashfall: `fire`,
  spore: `moss`,
  glass: `mesa`,
  claw: `mesa`,
};
const compact = {
  basalt: [`spire`, `notch`, `columns`, `notch`, `spire`, `columns`],
  alpine: [`slate`, `notch`, `columns`, `slate`, `spire`, `notch`],
  fire: [`cone`, `fire`, `cone`],
  mesa: [`butte`, `mesa`, `butte`],
  ice: [`horn`, `cirque`, `ice`, `cirque`],
  rime: [`frost`, `tarn`, `rime`, `tarn`],
  pine: [`bluff`, `pine`, `karst`, `bluff`],
  fen: [`tor`, `fen`, `needle`, `tor`],
  moss: [`karst`, `moss`, `bluff`, `karst`],
};
function rock(point) {
  return point.inner === undefined
    ? geology[regionAt(point.x, point.y).id] || `alpine`
    : point.inner || point.y >= 22200
      ? `basalt`
      : `alpine`;
}
function vista(point) {
  if (point.inner && point.x >= 26100 && point.x <= 27500 && point.y < 23900) return `west`;
  if (point.x > 38850 && point.x < 40700 && point.y > 25100 && point.y < 25800) return `falls`;
}
function bounds(feet) {
  let left = Infinity,
    right = -Infinity,
    back = Infinity,
    front = -Infinity;
  for (const p of feet) {
    left = Math.min(left, p.x - p.r);
    right = Math.max(right, p.x + p.r);
    back = Math.min(back, p.y);
    front = Math.max(front, p.y);
  }
  return { left, right, back, front };
}
// How much a row falls or rises along its length, within what its stone allows.
function incline(feet) {
  const first = feet[0],
    last = feet.at(-1),
    run = last.x - first.x;
  if (Math.abs(run) < 180) return 0;
  const most = rock(first) === 'fen' ? 0.49 : 0.34;
  return Math.max(-most, Math.min(most, (last.y - first.y) / run));
}
// Whether the feet can share one picture: not too deep, and in a line once the slope is taken out.
function fits(feet) {
  const { left, right, back, front } = bounds(feet),
    depth = front - back;
  if (depth < 220) return true;
  const fen = rock(feet[0]) === 'fen';
  if (depth > (fen ? 1130 : 630) || right - left < (fen ? 410 : 560)) return false;
  const slope = incline(feet),
    level = feet.map((p) => p.y - slope * (p.x - left));
  return Math.max(...level) - Math.min(...level) < 203;
}
function shape(feet, view, index) {
  const first = feet[0],
    last = feet.at(-1),
    stone = rock(first),
    { left, right, back, front } = bounds(feet),
    u = hash2(first.x, last.y),
    v = hash2(last.x, first.y),
    narrow = right - left < 550,
    faces = compact[stone],
    face = narrow ? faces[index % faces.length] : stone,
    slope = narrow ? 0 : incline(feet),
    middle = (left + right) * 0.5,
    radius = feet.reduce((sum, p) => sum + p.r, 0) / feet.length,
    base = Math.max(...feet.map((p) => p.y - (p.x - middle) * slope)) - (narrow ? 0 : Math.min(54, (front - back) * 0.16)),
    width = (right - left) * (narrow ? 1.16 : 1.073);
  const site = {
    feet,
    x: middle,
    y: base,
    w: width,
    h: narrow
      ? Math.min(535, Math.max(width * (face === stone ? 0.65 : 0.77 + u * 0.29), front - back + radius * 1.57))
      : Math.min(610, Math.max(310, width * (0.28 + u * 0.12), radius * (2.29 + v * 0.72))),
    toe: radius * (narrow ? 0.99 : 0.91),
    slope,
    stone,
    face,
    flip: (index + Math.floor(index / 5)) % 2 === 1,
  };
  if (view === `west` && width > 1260) Object.assign(site, { h: 548, slope: -0.095, flip: false });
  if (view === `falls` && width > 1630) Object.assign(site, { h: 542, slope: 0.059, flip: false });
  const grow = Math.min(1, Math.max(0, (site.w - 270) / 645));
  const tall = stone === 'mesa' || stone === 'alpine' || stone === 'basalt';
  site.h *= 1.13 + grow * (0.16 + 0.1 * v) + (tall ? 0.26 + 0.18 * u : 0.06 * u);
  if (tall && narrow) {
    site.w *= 1.09;
    site.h = Math.max(site.h, site.w * 0.88);
  }
  return site;
}
// Neighbours must not look alike: each site takes the face that was last used farthest away, turned the other way.
const FAR = 720000; // squared: no other site with that face is near
function place(sites) {
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i];
    if (site.face === site.stone && site.w > 850) continue;
    const faces = compact[site.stone];
    let best = -1;
    for (let k = -1; k < faces.length; k++) {
      const face = k < 0 ? site.face : faces[k];
      if (face === site.stone && site.w < 380) continue;
      let nearest = FAR,
        flip = site.flip;
      for (let j = i - 1; j >= 0; j--) {
        const other = sites[j],
          dy = site.y - other.y;
        if (dy > 850) break;
        if (other.face !== face) continue;
        const d = (site.x - other.x) ** 2 + dy * dy;
        if (d < nearest) {
          nearest = d;
          flip = !other.flip;
        }
      }
      if (nearest > best) {
        site.face = face;
        site.flip = flip;
        best = nearest;
      }
      if (nearest === FAR) break;
    }
  }
}
// Two rules that the painted range (render/ridgeDepth.js) and what blocks under it (footBlocks() and planFaces() in relief.js)
// share: one sees a way through exactly where there is one.
// Which column of its picture's outline stands at x, or -1 beside the picture.
export function columnAt(site, x) {
  const n = FACE_ROCK[site.face][0].length,
    i = Math.floor((((x - site.x) / site.w) * (site.flip ? -1 : 1) + 0.5) * n);
  return i >= 0 && i < n ? i : -1;
}
// The rock between two neighbouring feet of a run: nearer to the smaller one, r as large as that. Where two wide faces meet
// (joined) it closes the range; a narrow face stands free.
export const joined = (one, other) => one !== other && one.w > 550 && other.w > 550;
export function jointBetween(a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    k = a.r / (a.r + b.r) - (0.1 * dy) / Math.max(Math.hypot(dx, dy), 1);
  return { x: a.x + dx * k, y: a.y + dy * k, r: Math.min(a.r, b.r) };
}
export function planRanges(runs) {
  const sites = [];
  for (const run of runs) {
    if (!run.length) continue;
    let at = 0,
      index = Math.floor(hash2(run[0].y, run[0].x) * 24);
    while (at < run.length) {
      const first = run[at++],
        view = vista(first),
        stone = rock(first),
        most = view ? 16 : stone === `fen` ? 11 : 7 + Math.floor(hash2(first.x, first.y) * 5),
        feet = [first];
      while (at < run.length && feet.length < most) {
        const next = run[at];
        if (rock(next) !== stone || vista(next) !== view || !fits([...feet, next])) break;
        feet.push(next);
        at++;
      }
      sites.push(shape(feet, view, index++));
    }
  }
  sites.sort((a, b) => a.y - b.y);
  place(sites);
  return sites;
}
