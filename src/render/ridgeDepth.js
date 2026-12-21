// Join neighbouring slopes and fade the parts that would cover a player or enemy.
import { heightOf } from '../combat/altitude.js';
import { hash2 } from '../core/math.js';
import { slots } from '../core/state.js';
import { H, W, cam, liveCanvas, stillCanvas } from './canvas.js';
import { paintFace } from './ridgeArt.js';
import { terrainZ } from '../world/elevation.js';
import { landZ } from '../world/landforms.js';
import { enemies } from '../world/map.js';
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
    i = r.getContext(`2d`),
    a = face.charCodeAt(0) + face.length * 15 + variation;
  i.translate(resolution, resolution);
  let o = i.createRadialGradient(0, 6, 72, 0, 6, 154);
  o.addColorStop(0, `#110e22ac`);
  o.addColorStop(0.6, `#100b2080`);
  o.addColorStop(1, `#120c1c00`);
  i.fillStyle = o;
  i.fillRect(-160, -160, 320, 320);
  i.beginPath();
  for (let e = 0; e < 100; e++) {
    let t = (2 * Math.PI * e) / 100,
      n = 116 + 6 * Math.sin(5 * t + a) + 5 * Math.sin(9 * t) + 13 * hash2(e, a);
    i.lineTo(n * Math.cos(t), n * Math.sin(t));
  }
  i.closePath();
  i.clip();
  i.fillStyle = `#282436`;
  i.fillRect(-160, -160, 320, 320);
  i.save();
  paintFace(i, face, variation ? 59 : -43, 172, 750, 480, !!variation, variation ? -0.12 : 0.14, false);
  i.restore();
  let s = i.createRadialGradient(-22, -8, 28, 0, 0, 142);
  s.addColorStop(0, `#120f2432`);
  s.addColorStop(0.67, `#100d2140`);
  s.addColorStop(1, `#09071c95`);
  i.fillStyle = s;
  i.fillRect(-160, -160, 320, 320);
  i.globalCompositeOperation = `destination-in`;
  let c = i.createRadialGradient(0, 0, 96, 0, 0, 142);
  return (
    c.addColorStop(0, `#000`),
    c.addColorStop(1, `#0000`),
    (i.fillStyle = c),
    i.fillRect(-160, -160, 320, 320),
    blends.set(n, r),
    r
  );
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
      t.ledges.push({ x: r.x, y: r.y, r: r.r, side: i });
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
export function drawLedges(g, site, offset, windows) {
  for (let i of site.ledges) {
    let a = i.x,
      o = i.y,
      s = offset ? 0 : shelfZ(a, o, landZ(a, o)),
      c = i.r * 1.23,
      l = i.r * 1.2,
      u = blendMask(site.face, i.side),
      d = a - c,
      f = o + offset - s - l,
      p = i.r * 1.98;
    g.drawImage(windows ? findJoint(u, i, d, f, c * 2, p, windows) : u, d, f, c * 2, p);
    if (i.joint && site.face !== `fire` && site.stone !== `fen`) {
      if ((g.save(), windows))
        for (let t of windows)
          t.ground < o &&
            (g.globalAlpha *= 1 - t.strength * Math.max(0, Math.min(1, (i.r * 2.1 - Math.hypot(t.x - a, t.ground - o)) / i.r)));
      (paintFace(g, site.face, a, o + offset - s + i.r * 0.85, i.r * 3.6, i.r * 2.22, !site.flip, site.slope * 0.6, false),
        g.restore());
    }
  }
}
