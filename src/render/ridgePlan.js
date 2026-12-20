// Group adjacent solid feet into painted ridges. No camera state or game RNG enters the plan.
import { hash2 } from '../core/math.js';
import { regionAt } from '../world/regions.js';

const geology = {
  plains: 'pine',
  glade: 'pine',
  forest: 'pine',
  isle: 'pine',
  abyss: 'rime',
  pale: 'ice',
  shadow: 'basalt',
  march: 'basalt',
  cinder: 'fire',
  ashfall: 'fire',
  spore: 'moss',
  glass: 'mesa',
  claw: 'mesa',
};
// Mix narrow spurs and broad shoulders. An entire
// north/south wall can be visible at once from the sky.
const compact = {
  basalt: ['spire', 'notch', 'columns', 'notch', 'spire', 'columns'],
  alpine: ['slate', 'notch', 'columns', 'slate', 'spire', 'notch'],
  fire: ['cone', 'fire', 'butte', 'cone'],
  mesa: ['butte', 'mesa', 'butte', 'cone'],
  ice: ['horn', 'cirque', 'ice', 'cirque'],
  rime: ['frost', 'tarn', 'rime', 'tarn'],
  pine: ['bluff', 'pine', 'karst', 'bluff'],
  moss: ['karst', 'moss', 'bluff', 'karst'],
};
function rock(p) {
  if (p.inner !== undefined) return p.inner || p.y >= 22200 ? 'basalt' : 'alpine';
  return geology[regionAt(p.x, p.y).id] || 'alpine';
}

// Long vistas on the west lip and above the southern glacier keep their main
// crest together. A break in a seeded range still always takes precedence.
function vista(p) {
  if (p.inner && p.x >= 26100 && p.x <= 27500 && p.y < 23900) return 'west';
  if (p.x > 38850 && p.x < 40700 && p.y > 25100 && p.y < 25800) return 'falls';
}

function bounds(feet) {
  let l = Infinity,
    r = -Infinity,
    back = Infinity,
    front = -Infinity;
  for (const p of feet) {
    l = Math.min(l, p.x - p.r);
    r = Math.max(r, p.x + p.r);
    back = Math.min(back, p.y);
    front = Math.max(front, p.y);
  }
  return { l, r, back, front };
}

// Follow a gentle bend with a sheared base. Split at switchbacks so the
// resulting face cannot span the inside of a bend or screen a path.
function incline(feet) {
  const first = feet[0],
    last = feet.at(-1);
  const dx = last.x - first.x;
  if (Math.abs(dx) < 180) return 0;
  return Math.max(-0.43, Math.min(0.43, (last.y - first.y) / dx));
}
function fits(feet) {
  const { l, r, front, back } = bounds(feet);
  if (front - back < 220) return true;
  if (front - back > 630 || r - l < 560) return false;
  const slope = incline(feet);
  const base = feet.map((p) => p.y - slope * (p.x - l));
  return Math.max(...base) - Math.min(...base) < 203;
}

function shape(feet, key, index) {
  const first = feet[0],
    last = feet.at(-1);
  const stone = rock(first),
    { l, r, front, back } = bounds(feet);
  const seed = hash2(first.x, last.y),
    roll = hash2(last.x, first.y);
  const tall = r - l < 550;
  const faces = compact[stone];
  const face = tall ? faces[index % faces.length] : stone;
  const slope = tall ? 0 : incline(feet),
    x = (l + r) * 0.5;
  const radius = feet.reduce((sum, p) => sum + p.r, 0) / feet.length;
  // Place the visible toe on the near side of the collision band. Descending
  // diagonals are sorted by their local centre, just like a tree or gate.
  const y = Math.max(...feet.map((p) => p.y - (p.x - x) * slope)) - (tall ? 0 : Math.min(54, (front - back) * 0.16));
  const toe = radius * (tall ? 0.99 : 0.91);
  const w = (r - l) * (tall ? 1.16 : 1.073);
  const h = tall
    ? Math.min(535, Math.max(w * (face === stone ? 0.65 : 0.77 + seed * 0.29), front - back + radius * 1.57))
    : Math.min(610, Math.max(310, w * (0.28 + seed * 0.12), radius * (2.29 + roll * 0.72)));
  const ridge = { feet, x, y, w, h, toe, slope, stone, face, flip: (index + Math.floor(index / 5)) % 2 === 1 };
  if (key === 'west' && w > 1260) Object.assign(ridge, { h: 548, slope: -0.095, flip: false });
  if (key === 'falls' && w > 1630) Object.assign(ridge, { h: 542, slope: 0.059, flip: false });
  return ridge;
}

export function planRanges(runs) {
  const groups = [];
  for (const run of runs) {
    if (!run.length) continue;
    let i = 0,
      variant = Math.floor(hash2(run[0].y, run[0].x) * 24);
    while (i < run.length) {
      const start = run[i],
        key = vista(start),
        stone = rock(start);
      const limit = key ? 16 : 7 + Math.floor(hash2(start.x, start.y) * 5);
      const feet = [run[i++]];
      while (i < run.length && feet.length < limit) {
        const p = run[i];
        if (rock(p) !== stone || vista(p) !== key || !fits([...feet, p])) break;
        feet.push(p);
        i++;
      }
      groups.push(shape(feet, key, variant++));
    }
  }
  return groups.sort((a, b) => a.y - b.y);
}
