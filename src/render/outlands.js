// On the ground map: cave mouths and the high ledges.
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { ctx, stillCanvas, inView } from './canvas.js';
import { drawMushroom } from './caves.js';
import { circle, fade, poly, still, tau } from './battlePaint.js';
import { light } from './gradients.js';
import { mouths, THROAT } from '../world/caves.js';
import { terrainZ } from '../world/elevation.js';
import { ledges } from '../world/ledges.js';
import { regionAt } from '../world/regions.js';
import { shelf } from './pictures.js';

const oval = (x, y, rx, ry, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.283);
  ctx.fill();
};
// Cut stone gives way to a dark vertical wall. The ellipse inside the rim is also the foot test.
export function paintThroat() {
  const { rx, ry } = THROAT;
  oval(0, 9, rx + 31, ry + 18, '#12152688');
  const point = (i, pad) => {
    const a = (i * tau) / 22;
    return [Math.cos(a) * (rx + pad), Math.sin(a) * (ry + pad * 0.66)];
  };
  for (let i = 0; i < 22; i++) {
    const rand = hash2(i, 51),
      width = 16 + 10 * rand;
    const a = point(i, 0),
      b = point(i + 1, 0),
      c = point(i + 1, width),
      d = point(i, width);
    const face = [a, b, c, point(i + 0.5, width + 4), d];
    poly(
      face.map(([x, y]) => [x, y + 6]),
      '#2d2537',
      '#201926',
      2,
    );
    poly(face, rand < 0.33 ? '#655973' : rand < 0.66 ? '#837284' : '#73697a', '#292136', 1.6);
    poly([d, c, point(i + 0.6, width - 6)], rand > 0.62 ? '#91a879' : '#c2a798');
    poly([a, b, point(i + 0.8, 5)], '#494059');
  }
  circle(0, 0, rx, ry, fade(0, -ry, 0, ry, '#47344b', '#111327', '#050714'), 0, '#151020', 2);
  ctx.save();
  ctx.clip();
  for (let i = 11; i < 22; i++) {
    const a = point(i, 0),
      b = point(i + 1, 0);
    poly([a, b, [b[0] * 0.72, 28], [a[0] * 0.72, 28]], i % 2 ? '#241c32' : '#17172a', '#121023', 1.4);
    poly([a, b, [a[0] * 0.92, a[1] + 9]], '#544363');
  }
  oval(0, 23, 56, 26, '#090e1e');
  // Rope ladder fastened to the far lip.
  for (const x of [-42, -23]) beam(x, -36, x + 6, 30, 2, '#ba8754');
  for (let i = 0; i < 7; i++) beam(-43 + i, -29 + i * 9, -22 + i, -30 + i * 9, 3, '#c38b55');
  ctx.fillStyle = fade(0, -21, 0, 30, '#05071400', '#070d20e6');
  ctx.fillRect(-rx, -21, rx * 2, 56);
  ctx.restore();
  for (const x of [-42, -23]) {
    beam(x, -43, x, -28, 5, '#99633e');
    oval(x, -42, 3.6, 2.3, '#f7d597');
  }
}
export function drawCaveMouths() {
  for (const m of mouths) {
    if (!inView(m.x, m.y, 190)) continue;
    if (m.tint) continue;
    ctx.save();
    ctx.translate(m.x, m.y);
    still('Underroads open shaft', 224, 152, 73, paintThroat);
    light(ctx, 0, 22, 65 + 4 * Math.sin(state.time * 2), '#42e3ef88', 0.4);
    for (let i = 0; i < 11; i++) {
      const k = (state.time * 0.48 + hash2(i, 8)) % 1;
      ctx.globalAlpha = Math.sin(Math.PI * k);
      oval((hash2(i, 2) - 0.5) * 84 + Math.sin(5 * k + i) * 5, 19 - k * 51, 1.2, 1.9, '#acfffc');
    }
    ctx.restore();
    drawMushroom(m.x - 92, m.y + 30, 1.4, 170, 1);
    drawMushroom(m.x + 94, m.y + 26, 1.2, 280, 2);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0a12bb';
    ctx.fillStyle = '#eadcc2';
    ctx.strokeText(m.name.toUpperCase(), m.x, m.y - 77);
    ctx.fillText(m.name.toUpperCase(), m.x, m.y - 77);
    ctx.restore();
  }
}
// Summit, scrub, sunlit grass, shadow stone, stone, exposed face, fresh fracture and flowers.
const crownTones = {
  plains: ['#7f9a4d', '#526f3c', '#c6cb69', '#393337', '#64504a', '#957761', '#d9ba86', '#ffe5a2'],
  forest: ['#597650', '#3b5446', '#92b45e', '#282633', '#534856', '#806c68', '#c7aa8d', '#fff1ce'],
  abyss: ['#77648c', '#493b61', '#b189ab', '#292036', '#57405a', '#925b70', '#dca391', '#ff7949'],
  shadow: ['#53456e', '#342c50', '#9070ad', '#1c1a32', '#403553', '#706389', '#ad94b9', '#9ae1ff'],
  pale: ['#c8e2e8', '#80a7bc', '#f9ffff', '#29354a', '#495973', '#7f95ac', '#bccad4', '#72ddff'],
  spore: ['#407c73', '#2d515a', '#78c794', '#201e35', '#514260', '#796680', '#ada0a8', '#56ffe1'],
  glass: ['#b58a52', '#856347', '#ecd77d', '#45313e', '#725150', '#a67b5c', '#e9bd7e', '#ffe49d'],
  cinder: ['#885038', '#593139', '#ce8050', '#241d2a', '#463140', '#75504a', '#b08169', '#ffb134'],
};
const crowns = shelf();
function paintCrown(o) {
  const canvas = stillCanvas(500, 540);
  const g = canvas.getContext('2d');
  g.translate(225, 205);
  g.lineJoin = 'round';
  const [grass, moss, straw, deep, rock, light, chip, petal] = crownTones[regionAt(o.x, o.y).id] || crownTones.plains;
  const rand = (i, s) => hash2(i + 23, o.seed + s);
  const poly = (color, points, line, w = 1.5) => {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    if (line) {
      g.lineWidth = w;
      g.strokeStyle = line;
      g.stroke();
    }
  };
  const patch = (x, y, r, h, c) => {
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  };
  const chunk = (x, y, s) => {
    patch(x + s * 0.15, y + s * 0.17, s * 1.2, s * 0.4, '#18101c65');
    poly(
      rock,
      [
        [x - s, y],
        [x - 0.6 * s, y - 0.72 * s],
        [x + 0.26 * s, y - s],
        [x + s, y - 0.18 * s],
        [x + 0.59 * s, y + 0.24 * s],
        [x - 0.4 * s, y + 0.27 * s],
      ],
      deep,
      s * 0.085,
    );
    poly(light, [
      [x - s, y],
      [x - 0.6 * s, y - 0.72 * s],
      [x + 0.26 * s, y - s],
      [x + 0.45 * s, y - 0.44 * s],
      [x - 0.4 * s, y + 0.24 * s],
    ]);
    poly(chip, [
      [x - 0.65 * s, y - 0.64 * s],
      [x + 0.26 * s, y - s],
      [x - 0.04 * s, y - 0.57 * s],
      [x - 0.54 * s, y - 0.43 * s],
    ]);
  };
  const n = 11 + Math.floor(rand(0, 1) * 5),
    rim = [],
    foot = [],
    cap = [];
  for (let i = 0; i < 2 * n; i++) {
    const a = (Math.PI / n) * (i + (i % n ? (rand(i, 0) - 0.5) * 0.56 : 0));
    const r = o.r + 11 + 7 * Math.cos(a * 4 + o.seed) + 5 * Math.cos(7 * a - o.seed) + 11 * (rand(i, 3) - 0.5);
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    rim.push([x, y]);
    foot.push([x * (1.07 + 0.23 * rand(i, 4)) + 10 * rand(i, 5) - 5, y * (1 + 0.15 * rand(i, 6)) + 91 + rand(i, 7) * 15]);
    const k = 0.82 + 0.16 * rand(i, 8);
    cap.push([k * x, k * y]);
  }
  poly(
    '#15121b3d',
    foot.map(([x, y]) => [x + 35, y + 26]),
  );
  poly('#17141acf', foot);
  // Split each buttress into light and shadow planes. The cracks follow the stone down to the talus.
  for (let i = 0; i < n; i++) {
    const a = rim[i],
      b = rim[i + 1],
      c = foot[i + 1],
      d = foot[i];
    const t = 0.18 + 0.68 * rand(i, 10);
    const q = [(a[0] + b[0]) * 0.48 + rand(i, 11) * 22 - 11, a[1] + t * (d[1] - a[1])];
    poly(i % 3 === 0 ? deep : rock, [a, b, c, d], deep, 4);
    poly(rand(i, 12) > 0.3 ? light : rock, [b, c, q, a]);
    poly('#17162544', [a, d, c, q]);
    poly('#170f1b7a', [a, [a[0] * 0.8 + b[0] * 0.2, a[1] + 21], q, d]);
    poly(chip, [a, b, [b[0], b[1] + 6 + rand(i, 14) * 10], [q[0], a[1] + 9]]);
    if (rand(i, 13) > 0.35) chunk(d[0], d[1], 10 + rand(i, 15) * 17);
    chunk(c[0] + rand(i, 16) * 25 - 12, c[1] + 8, 3 + rand(i, 17) * 8);
  }
  poly(rock, rim, deep, 4);
  poly(
    light,
    rim.map(([x, y]) => [x, y - 5]),
  );
  poly(
    chip,
    rim.map(([x, y]) => [x * 0.96, y * 0.96 - 6]),
  );
  poly(moss, cap, moss, 4);
  const top = g.createLinearGradient(-100, -135, 88, 144);
  top.addColorStop(0, straw);
  top.addColorStop(0.34, grass);
  top.addColorStop(1, moss);
  poly(
    top,
    cap.map(([x, y]) => [x, y - 5]),
  );
  g.clip();
  for (let i = 0; i < 130; i++) {
    const a = rand(i, 21) * 6.283,
      r = Math.sqrt(rand(i, 22)) * o.r;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r;
    if (i < 54) patch(x, y, 5 + rand(i, 23) * 26, 2 + rand(i, 24) * 9, i % 3 ? moss + '42' : straw + '36');
    const h = 2 + rand(i, 25) * 7;
    poly(moss + '98', [
      [x - h, y - h],
      [x, y - 2],
      [x + h, y - h * 0.8],
      [x + 2, y + 1],
      [x - 2, y],
    ]);
    poly(straw + 'aa', [
      [x - 2, y],
      [x - 3, y - h],
      [x + 1, y],
    ]);
    if (r > 94 && rand(i, 26) > 0.73) chunk(x, y, 3 + rand(i, 27) * 9);
    else if (r > 60 && rand(i, 28) > 0.8) patch(x - 2, y - h, 2.2, 1.8, petal);
  }
  return canvas;
}
export function drawLedges() {
  for (const o of ledges) {
    const top = o.y - terrainZ(o.x, o.y);
    if (!inView(o.x, top + 60, 300)) continue;
    ctx.drawImage(
      crowns.keep(o, () => paintCrown(o)),
      o.x - 225,
      top - 205,
    );
  }
}

function beam(x, y, u, v, w, wood) {
  ctx.lineCap = 'round';
  for (const [d, c] of [
    [w + 4, '#1d1622'],
    [w, wood],
    [w * 0.22, '#fed996aa'],
  ]) {
    ctx.lineWidth = d;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
}
function headframe() {
  oval(0, 7, 85, 27, '#13101880');
  for (const s of [-1, 1]) {
    beam(s * 49, -116, s * 49, -280, 3, '#b89168');
    beam(s * 58, -126, s * 45, -12, 13, '#835137');
    beam(s * 72, 5, s * 50, -88, 11, '#a66c44');
  }
  for (let i = 0; i < 8; i++) beam(-48 - i, -80 + i * 12, 48 + i, -80 + i * 12, 10, i % 2 ? '#7a492e' : '#936044');
  beam(-73, -127, 73, -127, 14, '#a06c45');
  for (const s of [-1, 1]) {
    for (let y = -116; y < -19; y += 40) beam(52 * s - 6, y, 52 * s + 6, y, 7, '#59666d');
    oval(49 * s, -127, 13, 13, '#251b23');
    oval(49 * s, -127, 10, 10, '#b78b46');
    oval(49 * s, -127, 6, 6, '#493534');
  }
  for (let i = 0; i < 7; i++) beam(-24 + i * 8, -136, -24 + i * 8, -119, 6, '#a89168');
}
// A timber headframe hanging over the near rim. The cable, lamp and glimmer
// identify usable descents even at the widest camera setting.
export function drawLifts() {
  for (const m of mouths) {
    if (!m.tint || !inView(m.x, m.y, 320)) continue;
    const g = ctx,
      t = state.time;
    g.save();
    g.translate(m.x, m.y - terrainZ(m.x, m.y));
    still('headframe of a lift', 190, 324, 287, headframe);
    const x = 64 + Math.sin(t * 1.9) * 4;
    beam(65, -125, x, -90, 2, '#82705e');
    light(g, x, -86, 58 + 5 * Math.sin(t * 4), m.tint + 'cc');
    oval(x, -86, 9, 13, '#382933');
    oval(x, -86, 6, 9, m.tint);
    g.textAlign = 'center';
    g.font = 'bold 15px Georgia';
    g.lineWidth = 4;
    g.strokeStyle = '#130f20';
    g.fillStyle = '#ffe1a6';
    const label = m.name.toUpperCase() + '  ·  ↓ UNDERROADS';
    g.strokeText(label, 0, -158);
    g.fillText(label, 0, -158);
    g.restore();
  }
}
