// Join neighbouring slopes and fade the parts that would cover a player or enemy.
import { heightOf } from '../combat/altitude.js';
import { hash2 } from '../core/math.js';
import { slots } from '../core/state.js';
import { H, W, cam, liveCanvas, stillCanvas } from './canvas.js';
import { liftOf } from './depth.js';
import { frameEnemies } from './frameEnemies.js';
import { orb } from './gradients.js';
import { paintFace, scree, stoneOf } from './ridgeArt.js';
import { terrainZ } from '../world/elevation.js';
import { columnAt, jointBetween, joined } from '../world/ridgePlan.js';
import { FACE_ROCK } from '../world/ridgeProfiles.js';
import { shelf } from './pictures.js';

const slopeY = (site, x) => site.y + site.slope * (x - site.x);
const unit = (v) => Math.max(0, Math.min(1, v));
// Everybody near the view whom rock may hide. ground: how far down the screen their body stands, radius: of their window.
export function cutaways() {
  const list = [];
  const see = (a, radius) => {
    if (a.x < cam.x - 120 || a.x > cam.x + W + 120 || a.y < cam.y - 145 || a.y > cam.y + H + 460) return;
    list.push({ x: a.x, y: a.y, ground: a.y - heightOf(a), radius });
  };
  for (const s of slots) see(s.avatar, 204);
  for (const e of frameEnemies()) if (e.hp > 0) see(e, Math.min(144, 97 + (e.r || 18) * 1.2));
  return list;
}
// The soft round windows in a face through which those behind it are seen; undefined if there are none.
export function windowsIn(site, actors) {
  let list;
  for (const a of actors) {
    if (Math.abs(a.x - site.x) > site.w * 0.5 + a.radius || a.y > slopeY(site, a.x) + 160) continue;
    let behind = 0;
    for (const p of site.ledges) behind = Math.max(behind, Math.min(p.r + 104 - Math.abs(a.x - p.x), p.y - a.y));
    if (behind <= 0) continue;
    // The face is drawn as much higher as the ground under it: the point of it that ends up behind the body.
    const y = a.ground + terrainZ(site.x, site.y),
      up = slopeY(site, a.x) + site.toe - y;
    if (up < -90 || up > site.h + a.radius) continue;
    const strength = unit(behind / 65) * unit((up + 90) / 80) * unit((site.h + a.radius - up) / a.radius);
    (list ??= []).push({ x: a.x, y: y - 14, r: a.radius, strength, ground: a.y, floor: a.ground });
  }
  return list;
}

// ---- A tall picture with windows in it, { x, y, r, strength } in the world: a range, or Mount Hoarfrost (mountain.js).
const HOLE = [
  [0, '#000'],
  [0.36, '#000'],
  [0.64, '#000b'],
  [1, '#0000'],
];
let buffer = null;
// The squares around the windows, joined where they overlap: each is painted from a small buffer with its holes, and the
// rest of the picture straight from its plate as always (a buffer for all of Mount Hoarfrost would be four million pixels).
// Their edges lie on whole pixels of the canvas, so the cut in the picture and the patch in it meet without a seam (two
// soft edges side by side showed as a line, and a patch laid over the edge darkened the mountain's soft shadow).
function patches(g, windows) {
  const m = g.getTransform(),
    px = (v, grow) => (Math[grow > 0 ? 'ceil' : 'floor'](v * m.a + m.e) - m.e) / m.a,
    py = (v, grow) => (Math[grow > 0 ? 'ceil' : 'floor'](v * m.d + m.f) - m.f) / m.d;
  const rects = windows.map((q) => ({ x: px(q.x - q.r, -1), y: py(q.y - q.r, -1), x2: px(q.x + q.r, 1), y2: py(q.y + q.r, 1) }));
  for (let merged = true; merged;) {
    merged = false;
    for (let i = 0; i < rects.length && !merged; i++)
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i],
          b = rects[j];
        if (a.x >= b.x2 || b.x >= a.x2 || a.y >= b.y2 || b.y >= a.y2) continue;
        Object.assign(a, { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) });
        rects.splice(j, 1);
        merged = true;
        break;
      }
  }
  return rects;
}
// paint(g) draws the whole picture at its place in the world, and may leave the transform of g changed.
export function paintOpened(g, windows, paint) {
  const rects = patches(g, windows);
  g.save();
  g.beginPath();
  g.rect(cam.x - 2000, cam.y - 2000, W + 4000, H + 4000);
  for (const r of rects) g.rect(r.x, r.y, r.x2 - r.x, r.y2 - r.y);
  g.clip('evenodd');
  paint(g);
  g.restore();
  for (const r of rects) {
    const w = r.x2 - r.x,
      h = r.y2 - r.y,
      wide = Math.ceil(w) + 1,
      high = Math.ceil(h) + 1;
    if (!buffer || buffer.width < wide || buffer.height < high)
      buffer = liveCanvas(Math.max(wide, buffer?.width || 0), Math.max(high, buffer?.height || 0));
    const b = buffer.getContext('2d');
    b.clearRect(0, 0, wide, high);
    b.save();
    b.translate(-r.x, -r.y);
    b.save();
    paint(b);
    b.restore();
    b.globalCompositeOperation = 'destination-out';
    for (const q of windows) {
      if (q.x + q.r < r.x || q.x - q.r > r.x2 || q.y + q.r < r.y || q.y - q.r > r.y2) continue;
      b.globalAlpha = q.strength;
      orb(b, q.x, q.y, q.r, HOLE);
    }
    b.restore();
    g.drawImage(buffer, 0, 0, w, h, r.x, r.y, w, h);
  }
}

// ---- What lies under the pictures: a bed of loose stones for every foot, and rock between two feet that are far apart.
const SIZE = 320, // the side of these pictures
  HALF = SIZE / 2;
// The rock between two feet, soft all round.
function paintBlend(face, side) {
  const canvas = stillCanvas(SIZE, SIZE),
    g = canvas.getContext('2d');
  g.translate(HALF, HALF);
  // The previous joint baked an opaque navy disc beneath every foot.
  // Sample only rock pixels and feather out to genuine transparency.
  g.save();
  paintFace(g, face, side ? 59 : -43, 172, 750, 480, !!side, side ? -0.12 : 0.14, false);
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  const soft = g.createRadialGradient(0, 0, 38, 0, 0, 147);
  soft.addColorStop(0, '#000');
  soft.addColorStop(1, '#0000');
  g.fillStyle = soft;
  g.fillRect(-HALF, -HALF, SIZE, SIZE);
  return canvas;
}
const blends = shelf();
const blendMask = (face, side) => blends.keep(face + side, () => paintBlend(face, side));
// Every foot of a range lies on loose stones of its face's colour, as large as its circle: scree around the rock. They
// block nobody. What blocks is the rock of the pictures (footBlocks() in world/relief.js): when the whole circles
// blocked, the stones between two faces of a run that goes north were a wall, and looked like the way through they now are.
const SLAB = 116; // the circle's radius in the slab's picture
function paintSlab(face, side) {
  const canvas = stillCanvas(SIZE, SIZE),
    g = canvas.getContext('2d'),
    stone = stoneOf(face),
    [light, shade] = stone.slab || [stone.light, stone.shade],
    seed = face.length * 7 + face.charCodeAt(0) + side * 31,
    turn = hash2(seed, 3) * 6.283;
  const edge = (a) => SLAB * (1.05 + 0.05 * Math.sin(3 * a + turn) + 0.035 * Math.sin(7 * a + turn * 2.3));
  g.translate(HALF, HALF);
  const bed = (grow, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * 6.283,
        q = edge(a) * (grow + 0.035 * (hash2(k, seed) - 0.5));
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
    g.fill();
  };
  // The bed under the stones: their shaded colour, a little lighter (snow lies between the stones of the cold faces).
  const tint = (k) => Math.round(parseInt(shade.slice(k, k + 2), 16) * 0.74 + parseInt(light.slice(k, k + 2), 16) * 0.26);
  bed(1.05, '#0f0a1c30'); // its shade on the ground around it
  bed(1, `rgb(${tint(1)},${tint(3)},${tint(5)})`);
  // A field of boulders on it, the far ones first: the same stones that lie along the foot of every face.
  const stones = [];
  for (let row = 0, v = -152; v <= 152; v += 13, row++)
    for (let u = -152 + (row % 2) * 9; u <= 152; u += 18) {
      const x = u + (hash2(u + seed, v) - 0.5) * 17,
        y = v + (hash2(u, v + seed) - 0.5) * 12,
        d = Math.hypot(x, y),
        limit = edge(Math.atan2(y, x)),
        size = 5 + 15 * hash2(u + 5, v + seed) ** 2.4;
      if (d > limit + 9 - size * 0.5 || d + size > 157) continue;
      stones.push([x, y, size, hash2(u + seed, v + 9)]);
    }
  stones.sort((a, b) => a[1] - b[1]);
  for (const [x, y, size, tilt] of stones) scree(g, x, y + size * 0.4, size, light, shade, tilt);
  return canvas;
}
const slabs = shelf();
const footSlab = (face, side) => slabs.keep(face + side, () => paintSlab(face, side));
// Gives every face its ledges: { x, y, r, side: which of two pictures, foot: one of its feet, and not the rock between two }.
export function groupJoints(runs, faces) {
  const faceOf = new Map();
  for (const site of faces) {
    site.ledges = [];
    for (const foot of site.feet) faceOf.set(foot, site);
  }
  for (const run of runs) {
    let last;
    for (const foot of run) {
      const site = faceOf.get(foot),
        side = foot.seed < 0.5 ? 0 : 1;
      site.ledges.push({ x: foot.x, y: foot.y, r: foot.r, side, foot: true });
      if (last) {
        const joint = jointBetween(last, foot),
          apart = Math.hypot(foot.x - last.x, foot.y - last.y) > 1.25 * joint.r;
        if (apart || joined(faceOf.get(last), site)) site.ledges.push({ ...joint, side: 1 - side });
      }
      last = foot;
    }
  }
  return faces;
}
const GAP = [
  [0, '#000'],
  [0.34, '#000'],
  [1, '#0000'],
];
let opened = null;
// The rock between two feet with the windows that reach into it, or its plain picture.
function openBlend(blend, site, left, top, w, h, windows) {
  let g = null;
  for (const q of windows) {
    if (q.ground >= site.y || Math.abs(left + w * 0.5 - q.x) > w * 0.5 + 100) continue;
    if (Math.abs(top + h * 0.5 - q.floor) > h * 0.5 + 100) continue;
    if (!g) {
      opened ??= liveCanvas(SIZE, SIZE);
      g = opened.getContext('2d');
      g.save();
      g.clearRect(0, 0, SIZE, SIZE);
      g.drawImage(blend, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      g.scale(SIZE / w, SIZE / h);
    }
    g.globalAlpha = q.strength;
    orb(g, q.x - left, q.floor - top - 12, 85, GAP);
  }
  if (!g) return blend;
  g.restore();
  return opened;
}
// How far up the screen the rock of a face's picture reaches at x, a little lowered so that what ends there is tucked
// behind the rock; `none` where no picture stands (beside the face, or between two of its spires).
function crest(site, x, none) {
  const [tops, bottoms] = FACE_ROCK[site.face],
    i = columnAt(site, x);
  if (i < 0 || tops[i] >= bottoms[i]) return none;
  // The lowest of three neighbouring columns: the outline is coarse, and no stone may show over the rock.
  const top = Math.max(tops[i], tops[Math.max(0, i - 1)], tops[Math.min(tops.length - 1, i + 1)]);
  return slopeY(site, x) + site.toe + ((Math.min(top + 6, 96) - 100) / 100) * site.h - liftOf(site);
}
// The stones of a foot lie only in front of its picture's crest: behind a low or slanting face they lay in plain sight on
// the ground beyond it, and the mountain looked as if it had slid off its bed. A slab that is cut is kept as a picture of
// its own: a clip along such an edge costs as much as many pictures, and there are up to thirty feet in view.
const MOST = 48;
const beds = new Map(); // foot -> { picture, from: rows missing above it, seen: when it was drawn }, the one drawn last stands last
function bedOf(site, foot, left, top, scale) {
  let bed = beds.get(foot);
  if (bed) beds.delete(foot);
  else {
    const slab = footSlab(site.face, foot.side),
      line = [];
    for (let x = SIZE; x >= -16; x -= 16 * scale) line.push([x, (crest(site, left + x / scale, top) - top) * scale]);
    const from = Math.max(0, Math.min(SIZE - 1, Math.floor(Math.min(...line.map((p) => p[1])))));
    let picture = slab;
    if (line.some((p) => p[1] > 0)) {
      picture = stillCanvas(SIZE, SIZE - from);
      const g = picture.getContext('2d');
      g.translate(0, -from);
      g.beginPath();
      g.moveTo(-16, SIZE);
      g.lineTo(SIZE, SIZE);
      for (const p of line) g.lineTo(...p);
      g.clip();
      g.drawImage(slab, 0, 0);
    }
    bed = { picture, from, seen: 0 };
  }
  bed.seen = performance.now();
  beds.set(foot, bed);
  for (const [other, { seen }] of beds) {
    if (beds.size <= MOST || bed.seen - seen < 2000) break;
    beds.delete(other);
  }
  return bed;
}
// offset: how much further down the sky's copy of the range lies. Above the clouds only the soft transitions are drawn.
export function drawLedges(g, site, offset, windows) {
  for (const p of site.ledges) {
    const { x, y, r } = p;
    // Only what is on the screen: a face is drawn from far outside it (its shadow, its height), its feet need not be.
    if (x + 250 < cam.x || x - 250 > cam.x + W || y + offset + 250 < cam.y || y + offset - 600 > cam.y + H) continue;
    const lift = offset ? 0 : liftOf(p);
    if (p.foot && !offset) {
      const scale = SLAB / r, // of its picture
        left = x - HALF / scale,
        top = y - lift - HALF / scale,
        { picture, from } = bedOf(site, p, left, top, scale);
      // Nobody stands on it, so it needs no window.
      g.drawImage(picture, left, top + from / scale, SIZE / scale, (SIZE - from) / scale);
      continue;
    }
    // A single textured transition is enough. A second complete peak here used to stick out underneath the foot of the range.
    const w = r * 2.46,
      h = r * 1.98,
      left = x - w / 2,
      top = y + offset - lift - r * 1.2,
      blend = blendMask(site.face, p.side);
    g.drawImage(windows ? openBlend(blend, site, left, top, w, h, windows) : blend, left, top, w, h);
  }
}
