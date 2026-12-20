// Fortified curtain walls follow the actual navigation segments. Do not bridge a traversable gate with opaque masonry.
import { materials, wash, line, shape, box, gem, light, ledge, facade, pennon, roof, dome, oval, sign } from './masonry.js';
import { seal } from './heraldry.js';
import { WALL_UP } from '../world/strongholds.js';

export function paintWall(g, s, p) {
  const m = materials[s.side];
  const left = p.x < p.x2 || (p.x === p.x2 && p.y < p.y2),
    a = left ? p.x : p.x2,
    b = left ? p.y : p.y2,
    dx = (left ? p.x2 : p.x) - a,
    dy = (left ? p.y2 : p.y) - b,
    len = Math.hypot(dx, dy),
    c = dx / len,
    d = dy / len,
    h = WALL_UP,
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
    for (let i = 0; i < 7; i++) {
      const y = -h + 1 + i * 10;
      box(g, 0, y, len, 1, m.joint + '88');
      for (let j = 0; j < count; j++) {
        const x = (j + (i % 2) * 0.5) * step;
        box(g, x, y, 1, 10, m.joint + '99');
        if ((j * 7) % 3 === i % 5 && j < count - 1) box(g, x, y + 1, step, 8, m.white + '22');
      }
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
      } else {
        box(g, x - 3, -h + 30, 6, 19, m.ink);
        box(g, x - 2, -h + 31, 1, 15, m.metal);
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
  return gate ? (side === 'sun' ? 151 : 149) : side === 'sun' ? 124 : 137;
}
export function paintWallTower(g, s, t) {
  const m = materials[s.side],
    gate = t.gate,
    w = gate ? 78 : 62,
    h = gate ? 102 : 85,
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
  if (gate) {
    pennon(g, m, 0, -h + 18, 36, 71);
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
    flanks = s.towers.filter((o) => o.gate && Math.hypot(o.x - t.x, o.y - t.y) < 168).sort((a, b) => a.x - b.x);
  g.save();
  g.translate(x, y);
  // The path crosses a mosaic, with the city's seal facing the traveller.
  g.save();
  g.rotate(t.a);
  box(g, -112, -56, 194, 112, m.shade, m.joint);
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 8; i++) box(g, -111 + 24 * i, -54 + 18 * j, 23, 17, (i + j) % 2 ? m.stone : m.light + '6d');
  for (const q of [-1, 1]) {
    line(g, m.ink, 13, -112, q * 56, 82, q * 56);
    line(g, m.metal, 6, -112, q * 56, 82, q * 56);
    line(g, m.light, 2, -112, q * 48, 82, q * 48);
    for (let k = -3; k < 3; k++) gem(g, k * 31, q * 56, 5, m.deep, m.white);
  }
  g.restore();
  oval(g, 0, 0, 49, 41, m.joint, m.ink);
  oval(g, 0, 0, 45, 37, m.deep, m.metal);
  seal(g, s.side, 0, 0, 63);
  if (flanks.length === 2 && Math.abs(flanks[1].x - flanks[0].x) > 230) {
    const [a, b] = flanks;
    const lx = a.x - t.x,
      ly = a.y - t.y - 96,
      rx = b.x - t.x,
      ry = b.y - t.y - 96;
    // Suspended ceremonial bridge for south and diagonal gates only.
    g.beginPath();
    g.moveTo(lx, ly);
    g.quadraticCurveTo(0, -226, rx, ry);
    g.lineTo(rx, ry + 28);
    g.quadraticCurveTo(0, -196, lx, ly + 26);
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
      g.quadraticCurveTo(0, -226 + offset, rx, ry + offset);
      g.strokeStyle = c;
      g.lineWidth = n;
      g.stroke();
    }
    for (const f of [0.19, 0.26, 0.74, 0.81]) {
      const v = 1 - f,
        x = v * v * lx + f * f * rx,
        y = v * v * ly - 452 * v * f + f * f * ry;
      if (m.sun) pennon(g, m, x, y + 10, 16, 35);
      else {
        line(g, m.ink, 3, x, y + 6, x, y + 36);
        gem(g, x, y + 35, 6, m.glass, m.ink);
        gem(g, x, y + 34, 3, m.white);
      }
    }
    const cy = (ly + ry - 452) / 4;
    sign(g, m, 0, cy + 10, s.name, true);
  } else {
    for (const q of [-1, 1]) {
      const x = q * 41;
      box(g, x - 3, -81, 6, 22, m.joint, m.ink);
      gem(g, x, -84, 5, m.white, m.ink);
    }
    sign(g, m, 0, -69, s.name, true);
  }
  g.restore();
}
