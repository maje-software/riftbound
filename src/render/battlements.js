// Fortified curtain walls follow the actual navigation segments. Do not bridge a traversable gate with opaque masonry.
import { materials, wash, line, shape, box, gem, light, ledge, facade, pennon, roof, dome, oval, sign } from './masonry.js';
import { seal } from './heraldry.js';
import { stillCanvas, liveCanvas, ctx, cam, W, H } from './canvas.js';
import { slots } from '../core/state.js';
import { enemies } from '../world/map.js';
import { WALL_UP } from '../world/strongholds.js';

export function paintWall(g, s, p, m = materials[s.side]) {
  const left = p.x < p.x2 || (p.x === p.x2 && p.y < p.y2),
    a = left ? p.x : p.x2,
    b = left ? p.y : p.y2,
    dx = (left ? p.x2 : p.x) - a,
    dy = (left ? p.y2 : p.y) - b,
    len = Math.hypot(dx, dy),
    c = dx / len,
    d = dy / len,
    h = s.side ? WALL_UP : 74,
    count = Math.max(1, Math.round(len / 25)),
    step = len / count,
    depth = p.r;
  g.save();
  g.translate(a - s.x, b - s.y);
  // Vertical faces are sheared along the wall, never stretched up a near-vertical segment.
  line(g, '#120c203e', 47, 4, 5, dx + 4, dy + 5);
  if (c > 0.06) {
    g.save();
    g.transform(c, d, 0, 1, -d * depth, c * depth);
    const fill = wash(g, 0, -h, 0, 0, m.joint, m.stone, m.shade, m.joint);
    box(g, -2, -h, len + 4, h, fill);
    for (let i = 0; i < Math.floor(h / 10); i++) {
      const y = -h + 1 + i * 10;
      box(g, 0, y, len, 1, m.joint + '88');
      for (let j = 0; j < count; j++) {
        const x = (j + (i % 2) * 0.5) * step;
        box(g, x, y, 1, 10, m.joint + '99');
        if ((j * 7) % 3 === i % 5 && j < count - 1) box(g, x, y + 1, step, 8, m.white + '22');
      }
    }
    if (s.side)
      for (const y of [-154, -78]) {
        box(g, -2, y, len + 4, 8, m.ink + 'b6');
        box(g, -2, y, len + 4, 3, m.light);
        box(g, -2, y + 3, len + 4, 1, m.metal);
      }
    box(g, -2, -12, len + 4, 12, m.ink + '55');
    box(g, 0, -14, len, 2, m.light);
    box(g, 0, -h + 8, len, 14, '#150f2448');
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step;
      if (i % 3 === 1) {
        box(g, x - 8, -h, 16, h, m.shade, m.joint);
        box(g, x - 6, -h, 6, h, m.light + '8f');
        box(g, x - 10, -18, 20, 18, m.joint);
        box(g, x - 10, -18, 20, 3, m.metal);
        gem(g, x, -38, 6, m.deep, m.metal);
        if (s.side) {
          gem(g, x, -116, 8, m.metal, m.ink);
          gem(g, x, -116, 4, m.deep);
        }
      } else {
        box(g, x - 3, -h + 30, 6, 19, m.ink);
        box(g, x - 2, -h + 31, 1, 15, m.metal);
        if (s.side) light(g, m, x, -92, 5, 24, i % 7 === 0);
      }
    }
    g.restore();
  }
  // Paving and the two raised rails. The crenels remain upright, even around the hairpin turns.
  g.save();
  g.translate(0, -h);
  g.rotate(Math.atan2(dy, dx));
  box(g, -1, -depth, len + 2, depth * 2, m.joint, m.ink);
  for (let i = 0; i < count; i++) {
    box(g, i * step + 1, -depth + 1, step - 2, depth * 2 - 2, i % 2 ? m.shade : m.stone);
    box(g, i * step + 1, -depth + 1, step - 2, depth - 2, '#1d1a2944');
  }
  g.restore();
  for (const q of [-1, 1]) {
    const x = -q * depth * d,
      y = q * depth * c - h;
    line(g, m.ink, 9, x, y, x + dx, y + dy);
    line(g, m.light, 5, x, y - 3, x + dx, y + dy - 3);
    for (let i = 0; i < count; i++) {
      const xx = x + (i + 0.5) * step * c,
        yy = y + (i + 0.5) * step * d;
      if (m.sun) {
        box(g, xx - 7, yy - 14, 14, 15, m.stone, m.joint);
        box(g, xx - 7, yy - 15, 14, 4, m.white);
        box(g, xx + 4, yy - 11, 3, 11, m.shade);
      } else {
        shape(g, m.light, m.joint, xx - 7, yy, xx - 6, yy - 7, xx, yy - 19, xx + 6, yy - 7, xx + 7, yy);
        shape(g, m.cloth, null, xx, yy - 16, xx + 5, yy - 6, xx + 6, yy - 1, xx, yy - 1);
      }
    }
  }
  g.restore();
}

export function towerPeak(side, gate) {
  if (!side) return gate ? 151 : 124; // The smaller gatehouses on wilderness roads have their own cache bounds.
  return gate ? 326 : side === 'sun' ? 263 : 286;
}
export function paintWallTower(g, s, t, m = materials[s.side]) {
  const gate = t.gate,
    w = s.side ? (gate ? 101 : 81) : gate ? 78 : 62,
    h = s.side ? (gate ? 259 : 237) : gate ? 102 : 85,
    top = towerPeak(s.side, gate);
  g.save();
  g.translate(t.x - s.x, t.y - s.y);
  oval(g, 3, -2, w * 0.7, 18, '#130c245a');
  facade(g, m, 0, 0, w, h);
  for (const q of [-1, 1]) {
    light(g, m, w * q * 0.32, -25, 4, h * 0.34, false);
    box(g, q * w * 0.4 - 3, -h, 6, h - 7, m.ink + '65');
  }
  ledge(g, m, 0, -h + 17, w + 8, m.metal);
  if (s.side) for (const y of [-167, -70]) ledge(g, m, 0, y, w + 8, m.stone);
  if (s.side) for (const q of [-1, 1]) light(g, m, q * w * 0.27, -102, 7, 33, true);
  if (gate) {
    pennon(g, m, 0, -h + 18, s.side ? 43 : 36, s.side ? 139 : 71);
    if (s.side) seal(g, s.side, 0, -52, 27);
    for (const q of [-1, 1]) light(g, m, q * 26, -h + 11, 5, 24, true);
  } else light(g, m, 0, -30, 8, 33, true);
  if (m.sun) {
    for (let j = -2; j <= 2; j++) {
      const x = j * w * 0.2;
      box(g, x - 5, -h - 13, 10, 14, m.stone, m.ink);
      box(g, x - 5, -h - 13, 10, 4, m.white);
    }
    if (gate) roof(g, m, 0, -h - 6, w * 0.53, top - h - 6, 0.25);
    else {
      ledge(g, m, 0, -h, w + 12);
      for (const q of [-1, 1]) gem(g, q * w * 0.4, -h - 20, 5, m.metal, m.ink);
    }
  } else dome(g, m, 0, -h - 4, w * 0.57, top - h - 8, gate);
  g.restore();
}

export function paintGate(g, s, t) {
  const m = materials[s.side],
    x = t.x - s.x,
    y = t.y - s.y,
    flanks = s.towers.filter((o) => o.gate && Math.hypot(o.x - t.x, o.y - t.y) < 465).sort((a, b) => a.x - b.x);
  g.save();
  g.translate(x, y);
  // The graded approach already has perspective-correct cobbles in wardStreets.
  // Set the insignia in the gatehouse and keep the road clear.
  if (flanks.length === 2 && Math.abs(flanks[1].x - flanks[0].x) > 230 && Math.abs(flanks[1].y - flanks[0].y) < 260) {
    const [a, b] = flanks;
    const lx = a.x - t.x,
      ly = a.y - t.y - 228,
      rx = b.x - t.x,
      ry = b.y - t.y - 228;
    // Suspended ceremonial bridge for south and diagonal gates only.
    g.beginPath();
    g.moveTo(lx, ly);
    g.quadraticCurveTo(0, -371, rx, ry);
    g.lineTo(rx, ry + 28);
    g.quadraticCurveTo(0, -341, lx, ly + 26);
    g.closePath();
    g.fillStyle = m.joint;
    g.fill();
    g.strokeStyle = m.ink;
    g.lineWidth = 4;
    g.stroke();
    for (const [offset, c, n] of [
      [0, m.white, 4],
      [6, m.metal, 3],
      [21, m.metal, 3],
    ]) {
      g.beginPath();
      g.moveTo(lx, ly + offset);
      g.quadraticCurveTo(0, -371 + offset, rx, ry + offset);
      g.strokeStyle = c;
      g.lineWidth = n;
      g.stroke();
    }
    for (const f of [0.19, 0.26, 0.74, 0.81]) {
      const v = 1 - f,
        x = v * v * lx + f * f * rx,
        y = v * v * ly - 742 * v * f + f * f * ry;
      if (m.sun) pennon(g, m, x, y + 10, 16, 35);
      else {
        line(g, m.ink, 3, x, y + 6, x, y + 36);
        gem(g, x, y + 35, 6, m.glass, m.ink);
        gem(g, x, y + 34, 3, m.white);
      }
    }
    const cy = (ly + ry - 742) / 4;
    sign(g, m, 0, cy + 10, s.name, true);
  } else {
    // A side approach reads edge-on. Mount the plaque on the northern pier.
    const pier = flanks.sort((a, b) => a.y - b.y)[0];
    if (pier) sign(g, m, pier.x - t.x, pier.y - t.y - 66, s.name, true);
  }
  g.restore();
}
// Keep the outer defences separate from the streets. A local cutaway shows the
// street behind the parapet without moving the wall's footprint or blurring the gate.
const masonry = new Map(),
  cell = 512;
let mask;
function tile(s, x, y) {
  const key = s.side + '-' + x + '-' + y;
  if (masonry.has(key)) return masonry.get(key);
  const near = (u, v, r) => u >= x - r && u <= x + cell + r && v >= y - 55 && v <= y + cell + 380;
  const walls = s.walls.filter(
      (w) => near((w.x + w.x2) / 2, (w.y + w.y2) / 2, 136) || near(w.x, w.y, 120) || near(w.x2, w.y2, 120),
    ),
    towers = s.towers.filter((o) => near(o.x, o.y, 95)),
    gates = s.gates.filter((o) => o.x >= x - 270 && o.x <= x + cell + 270 && o.y >= y - 265 && o.y <= y + cell + 508);
  let sheet = null;
  if (walls.length + towers.length + gates.length) {
    sheet = stillCanvas(cell, cell);
    const g = sheet.getContext('2d');
    g.translate(s.x - x, s.y - y);
    g.lineJoin = 'round';
    for (const w of walls) paintWall(g, s, w);
    for (const t of towers) paintWallTower(g, s, t);
    for (const gate of gates) paintGate(g, s, gate);
  }
  if (masonry.size >= 88) masonry.delete(masonry.keys().next().value);
  masonry.set(key, sheet);
  return sheet;
}
function obscured(s, a) {
  for (const t of s.towers) if (Math.abs(a.x - t.x) < 72 && a.y < t.y - 8 && a.y > t.y - 355) return true;
  for (const p of s.walls) {
    if (a.x < Math.min(p.x, p.x2) - 40 || a.x > Math.max(p.x, p.x2) + 40) continue;
    const dx = p.x2 - p.x,
      t = dx ? Math.max(0, Math.min(1, (a.x - p.x) / dx)) : 0;
    const dy = p.y + (p.y2 - p.y) * t - a.y;
    if (dy > 4 && dy < WALL_UP + 60) return true;
  }
  return false;
}
export function ramparts(s) {
  const cuts = [];
  for (const { avatar: a } of slots) if (obscured(s, a)) cuts.push([a.x, a.y - 18, 128]);
  for (const e of enemies)
    if (
      e.hp > 0 &&
      e.x >= cam.x - 75 &&
      e.x <= cam.x + W + 75 &&
      e.y >= cam.y - 80 &&
      e.y <= cam.y + H + 95 &&
      obscured(s, e)
    )
      cuts.push([e.x, e.y - 15, 79]);
  const left = Math.floor(cam.x / cell) * cell,
    top = Math.floor(cam.y / cell) * cell;
  for (let y = top; y < cam.y + H; y += cell)
    for (let x = left; x < cam.x + W; x += cell) {
      const sheet = tile(s, x, y);
      if (!sheet) continue;
      let g;
      for (const [u, v, r] of cuts) {
        const px = u - x,
          py = v - y;
        if (px < -r || px > cell + r || py < -r || py > cell + r) continue;
        if (!g) {
          mask ??= liveCanvas(cell, cell);
          g = mask.getContext('2d');
          g.globalCompositeOperation = 'copy';
          g.drawImage(sheet, 0, 0);
          g.globalCompositeOperation = 'destination-out';
        }
        const grad = g.createRadialGradient(px, py, r * 0.36, px, py, r);
        grad.addColorStop(0, '#000e');
        grad.addColorStop(1, '#0000');
        g.fillStyle = grad;
        g.fillRect(px - r, py - r, 2 * r, 2 * r);
      }
      ctx.drawImage(g ? mask : sheet, x, y);
    }
}
