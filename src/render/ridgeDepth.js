// Join neighbouring slopes and fade the parts that would cover a player or enemy.
import { heightOf } from '../combat/altitude.js';
import { hash2 } from '../core/math.js';
import { slots } from '../core/state.js';
import { H, W, cam, liveCanvas, stillCanvas } from './canvas.js';
import { paintFace, scree, stoneTones } from './ridgeArt.js';
import { terrainZ } from '../world/elevation.js';
import { landZ } from '../world/landforms.js';
import { enemies } from '../world/map.js';
import { FACE_ROCK } from '../world/ridgeProfiles.js';
import { shelfZ } from '../world/scarps.js';

let buffer;
const slopeY = (e, t) => e.y + e.slope * (t - e.x);
const unit = (e) => Math.max(0, Math.min(1, e));
export function cutaways() {
  let e = [];
  function t(t, n) {
    t.x < cam.x - 120 ||
      t.x > cam.x + W + 120 ||
      t.y < cam.y - 145 ||
      t.y > cam.y + H + 460 ||
      e.push({ x: t.x, y: t.y, ground: t.y - heightOf(t), radius: n ? 204 : Math.min(144, 97 + (t.r || 18) * 1.2) });
  }
  for (let e of slots) t(e.avatar, true);
  for (let e of enemies) e.hp > 0 && t(e, false);
  return e;
}
export function windowAt(face, actors) {
  let n;
  for (let r of actors) {
    if (Math.abs(r.x - face.x) > face.w * 0.5 + r.radius || r.y > slopeY(face, r.x) + 160) continue;
    let t = 0;
    for (let n of face.ledges) {
      let e = n.r + 104 - Math.abs(r.x - n.x);
      t = Math.max(t, Math.min(e, n.y - r.y));
    }
    if (t <= 0) continue;
    let i = r.ground + terrainZ(face.x, face.y),
      a = slopeY(face, r.x) + face.toe - i;
    if (a < -90 || a > face.h + r.radius) continue;
    let o = unit(t / 65) * unit((a + 90) / 80) * unit((face.h + r.radius - a) / r.radius);
    (n ??= []).push({ x: r.x, y: i - 14, r: r.radius, strength: o, ground: r.y, floor: r.ground });
  }
  return n;
}
export function maskedFace(g, site) {
  let n = Math.ceil(site.w * 1.22),
    r = Math.ceil(site.h * 1.22);
  (!buffer || buffer.width < n || buffer.height < r) &&
    (buffer = liveCanvas(Math.max(n, buffer?.width || 0), Math.max(r, buffer?.height || 0)));
  let i = buffer.getContext(`2d`);
  i.clearRect(0, 0, n, r);
  i.save();
  i.translate(n / 2, r * 0.91);
  i.save();
  i.translate(-site.x, -site.y - site.toe);
  paintFace(i, site.face, site.x, site.y + site.toe, site.w, site.h, site.flip);
  i.restore();
  i.globalCompositeOperation = `destination-out`;
  i.transform(1, -site.slope, 0, 1, 0, 0);
  for (let e of site.windows) {
    let n = e.x - site.x,
      r = e.y - site.y - site.toe,
      a = e.r;
    i.globalAlpha = e.strength;
    let o = i.createRadialGradient(n, r, a * 0.36, n, r, a);
    o.addColorStop(0, `#000`);
    o.addColorStop(0.44, `#000b`);
    o.addColorStop(1, `#0000`);
    i.fillStyle = o;
    i.fillRect(n - a, r - a, a * 2, a * 2);
  }
  i.restore();
  g.transform(1, site.slope, 0, 1, site.x, site.y + site.toe);
  g.drawImage(buffer, 0, 0, n, r, -n / 2, -r * 0.91, n, r);
}
const blends = new Map();
const resolution = 160;
function blendMask(face, variation) {
  let n = face + variation;
  if (blends.has(n)) return blends.get(n);
  let r = stillCanvas(320, 320),
    i = r.getContext(`2d`);
  i.translate(resolution, resolution);
  // The previous joint baked an opaque navy disc beneath every foot.
  // Sample only rock pixels and feather out to genuine transparency.
  i.save();
  paintFace(i, face, variation ? 59 : -43, 172, 750, 480, !!variation, variation ? -0.12 : 0.14, false);
  i.restore();
  i.globalCompositeOperation = 'destination-in';
  let c = i.createRadialGradient(0, 0, 38, 0, 0, 147);
  return (
    c.addColorStop(0, `#000`),
    c.addColorStop(1, `#0000`),
    (i.fillStyle = c),
    i.fillRect(-160, -160, 320, 320),
    blends.set(n, r),
    r
  );
}
// Every foot of a range lies on loose stones of its face's colour, as large as its circle: scree around the rock. They
// block nobody. What blocks is the rock of the pictures (footBlocks() in world/relief.js): when the whole circles
// blocked, the stones between two faces of a run that goes north were a wall, and looked like the way through they now are.
const SLAB = 116; // the circle's radius in the slab's picture, which is 320 across
function footSlab(face, variation) {
  let key = face + variation + 'slab';
  if (blends.has(key)) return blends.get(key);
  let canvas = stillCanvas(320, 320),
    g = canvas.getContext(`2d`),
    // The grey-green rock of the Drowned Hollow has no stones of its own colour in the faces' palette.
    [light, shade] = [`fen`, `tor`, `needle`].includes(face) ? [`#8fa39c`, `#2b3a3c`] : stoneTones(face),
    seed = face.length * 7 + face.charCodeAt(0) + variation * 31,
    turn = hash2(seed, 3) * 6.283;
  const edge = (a) => SLAB * (1.05 + 0.05 * Math.sin(3 * a + turn) + 0.035 * Math.sin(7 * a + turn * 2.3));
  g.translate(resolution, resolution);
  const bed = (grow, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    for (let k = 0; k < 48; k++) {
      let a = (k / 48) * 6.283,
        q = edge(a) * (grow + 0.035 * (hash2(k, seed) - 0.5));
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
    g.fill();
  };
  // The bed under the stones: their shaded colour, a little lighter (snow lies between the stones of the cold faces).
  const tint = (k) => Math.round(parseInt(shade.slice(k, k + 2), 16) * 0.74 + parseInt(light.slice(k, k + 2), 16) * 0.26);
  bed(1.05, `#0f0a1c30`); // its shade on the ground around it
  bed(1, `rgb(${tint(1)},${tint(3)},${tint(5)})`);
  // A field of boulders on it, the far ones first: the same stones that lie along the foot of every face.
  const stones = [];
  for (let row = 0, v = -152; v <= 152; v += 13, row++)
    for (let u = -152 + (row % 2) * 9; u <= 152; u += 18) {
      let x = u + (hash2(u + seed, v) - 0.5) * 17,
        y = v + (hash2(u, v + seed) - 0.5) * 12,
        d = Math.hypot(x, y),
        limit = edge(Math.atan2(y, x)),
        size = 5 + 15 * hash2(u + 5, v + seed) ** 2.4;
      if (d > limit + 9 - size * 0.5 || d + size > 157) continue;
      stones.push([x, y, size, hash2(u + seed, v + 9)]);
    }
  stones.sort((a, b) => a[1] - b[1]);
  for (let [x, y, size, tilt] of stones) scree(g, x, y + size * 0.4, size, light, shade, tilt);
  blends.set(key, canvas);
  return canvas;
}
export function groupJoints(runs, faces) {
  let n = new Map();
  for (let e of faces) {
    e.ledges = [];
    for (let t of e.feet) n.set(t, e);
  }
  for (let t of runs) {
    let e;
    for (let r of t) {
      let t = n.get(r),
        i = r.seed < 0.5 ? 0 : 1;
      t.ledges.push({ x: r.x, y: r.y, r: r.r, side: i, foot: true });
      if (e) {
        let a = r.x - e.x,
          o = r.y - e.y,
          s = Math.min(r.r, e.r),
          c = n.get(e),
          l = t !== c && t.w > 550 && c.w > 550;
        if (l || Math.hypot(a, o) > 1.25 * s) {
          let n = e.r / (e.r + r.r) - (0.1 * o) / Math.max(Math.hypot(a, o), 1);
          t.ledges.push({ x: e.x + a * n, y: e.y + o * n, r: s, side: 1 - i, joint: l });
        }
      }
      e = r;
    }
  }
  return faces;
}
let cache;
function findJoint(g, site, x, y, width, height, windows) {
  let s;
  for (let c of windows) {
    if (
      c.ground >= site.y ||
      Math.abs(x + width * 0.5 - c.x) > width * 0.5 + 100 ||
      Math.abs(y + height * 0.5 - c.floor) > height * 0.5 + 100
    )
      continue;
    s ||
      ((s = cache ??= liveCanvas(320, 320).getContext(`2d`)).save(),
      s.clearRect(0, 0, 320, 320),
      s.drawImage(g, 0, 0),
      (s.globalCompositeOperation = `destination-out`),
      s.scale(320 / width, 320 / height));
    let o = c.x - x,
      l = c.floor - y - 12;
    s.globalAlpha = c.strength;
    let u = s.createRadialGradient(o, l, 29, o, l, 85);
    u.addColorStop(0, `#000`);
    u.addColorStop(1, `#0000`);
    s.fillStyle = u;
    s.fillRect(o - 86, l - 86, 172, 172);
  }
  return s ? (s.restore(), s.canvas) : g;
}
// How far up the screen the rock of a face's picture reaches at x, a little lowered so that what ends there is tucked
// behind the rock; `none` where no picture stands (beside the face, or between two of its spires).
function crest(site, x, none) {
  const rock = FACE_ROCK[site.face];
  if (!rock) return none;
  const n = rock[0].length,
    i = Math.floor((((x - site.x) / site.w) * (site.flip ? -1 : 1) + 0.5) * n);
  if (i < 0 || i >= n || rock[0][i] >= rock[1][i]) return none;
  // The lowest of three neighbouring columns: the outline is coarse, and no stone may show over the rock.
  const top = Math.max(rock[0][i], rock[0][Math.max(0, i - 1)], rock[0][Math.min(n - 1, i + 1)]);
  site.lift ??= shelfZ(site.x, site.y, landZ(site.x, site.y));
  return site.y + site.toe + site.slope * (x - site.x) + ((Math.min(top + 6, 96) - 100) / 100) * site.h - site.lift;
}
export function drawLedges(g, site, offset, windows) {
  for (let i of site.ledges) {
    let a = i.x,
      o = i.y;
    // Only what is on the screen: a face is drawn from far outside it (its shadow, its height), its feet need not be.
    if (a + 250 < cam.x || a - 250 > cam.x + W || o + offset + 250 < cam.y || o + offset - 600 > cam.y + H) continue;
    let s = offset ? 0 : (i.lift ??= shelfZ(a, o, landZ(a, o))),
      c = i.r * 1.23;
    // On the ground a foot lies on its slab (above the clouds only the soft transition is drawn).
    if (i.foot && !offset) {
      let slab = footSlab(site.face, i.side),
        half = (i.r * resolution) / SLAB,
        d = a - half,
        f = o - s - half;
      // Only in front of the picture's crest: behind a low or slanting face the stones lay in plain sight on the
      // ground beyond it, and the mountain looked as if it had slid off its bed.
      if (!i.front) {
        i.front = new Path2D();
        i.front.moveTo(d, f + half * 2);
        i.front.lineTo(d + half * 2, f + half * 2);
        for (let x = d + half * 2; x >= d - 15; x -= 16) i.front.lineTo(x, crest(site, x, f));
      }
      g.save();
      g.clip(i.front);
      g.drawImage(slab, d, f, half * 2, half * 2); // nobody stands on it, so it needs no window
      g.restore();
      continue;
    }
    let l = i.r * 1.2,
      u = blendMask(site.face, i.side),
      d = a - c,
      f = o + offset - s - l,
      p = i.r * 1.98;
    g.drawImage(windows ? findJoint(u, i, d, f, c * 2, p, windows) : u, d, f, c * 2, p);
    // A single textured transition is enough. A second complete peak here
    // used to stick out underneath the foot of the range.
  }
}
