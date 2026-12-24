// On the ground map: cave mouths and the high ledges.
import { hash2 } from '../core/math.js';
import { state, player } from '../core/state.js';
import { ctx, stillCanvas, inView } from './canvas.js';
import { drawMushroom } from './caves.js';
import { fade, poly, still, tau } from './battlePaint.js';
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
// Raw turf broken over a hollow. Keep the walkable lip tight to the contact ellipse.
export function paintThroat(m) {
  const { rx, ry } = THROAT;
  const [grass, moss, tip, deep, rock, stone] = crownTones[regionAt(m.x, m.y).id] || crownTones.plains;
  const rand = (i) => hash2(i, m.x + m.y);
  const n = 32;
  const point = (i, extra = 0) => {
    const a = (i * tau) / n;
    return [Math.cos(a) * (rx + extra), Math.sin(a) * (ry + extra * 0.72)];
  };
  const edge = Array.from({ length: n }, (_, i) => point(i, 5 + 13 * rand(i)));
  const lip = edge.map((_, i) => point(i, rand(i + 40) * 6 - 3));
  poly(edge, deep + '80');
  poly(lip, fade(0, -ry, 0, ry, '#302b45', '#09091e', '#050611'), '#121020', 3);
  ctx.save();
  ctx.clip();
  // Deep facets behind a few roots and cool seams of light.
  for (let i = n / 2; i < n; i++) {
    const a = lip[i],
      b = lip[(i + 1) % n],
      c = [a[0] * 0.8, 28 + 15 * rand(i + 60)];
    poly([a, b, [b[0] * 0.81, 39], c], i % 3 ? '#302841' : '#201e34');
    poly([a, b, c], i % 2 ? '#48405b' : '#3a354d');
    poly([a, b, [a[0] * 0.96, a[1] + 8]], stone);
    if (i % 4 === 0) poly([a, [a[0] + 3, a[1] + 4], [a[0] * 0.94, a[1] + 22]], '#79edce');
  }
  ctx.fillStyle = fade(0, -ry, 0, 22, '#08051a00', '#070c2490', '#050617');
  ctx.fillRect(-rx - 4, -ry - 4, rx * 2 + 8, ry * 2 + 8);
  for (const i of [18, 21, 22, 27, 30]) {
    const [x, y] = lip[i];
    const d = 9 + rand(i + 80) * 16;
    poly(
      [
        [x - 3, y],
        [x + 4, y],
        [x + 1, y + d * 0.48],
        [x + 3, y + d],
        [x - 2, y + d * 0.6],
      ],
      moss,
      '#181727',
      1,
    );
    poly(
      [
        [x - 2, y + d * 0.5],
        [x - 6, y + d * 0.37],
        [x - 1, y + d * 0.31],
      ],
      tip,
    );
  }
  ctx.restore();
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      a = lip[i],
      b = lip[j],
      c = edge[j],
      d = edge[i];
    const u = point(i + 0.45, 5);
    poly([a, b, c, d], i % 5 === 0 ? rock : moss);
    poly([a, b, u], i < n / 2 ? stone : deep);
    if (rand(90 + i) > 0.33) {
      const [x, y] = d,
        h = 4 + rand(i + 75) * 9;
      poly([[x - 6, y + 2], [x - 8, y - h], [x - 2, y - 3], [x + 4, y - h * 0.8], [x + 3, y + 3], u], grass);
      poly(
        [
          [x - 6, y + 2],
          [x - 8, y - h],
          [x - 3, y],
        ],
        tip,
      );
    }
    if (i % 5 === 1) {
      const [x, y] = u;
      poly(
        [
          [x - 7, y + 3],
          [x - 3, y - 6],
          [x + 5, y - 7],
          [x + 9, y + 1],
          [x + 1, y + 5],
        ],
        rock,
        deep,
        1,
      );
      poly(
        [
          [x - 7, y + 3],
          [x - 3, y - 6],
          [x + 5, y - 7],
          [x + 1, y - 1],
        ],
        stone,
      );
    }
  }
}
export function drawCaveMouths() {
  for (const m of mouths) {
    if (!inView(m.x, m.y, 190)) continue;
    if (m.tint) continue;
    ctx.save();
    const y = m.y;
    ctx.translate(m.x, y);
    still('sinkhole ' + m.name, 184, 144, 78, () => paintThroat(m));
    light(ctx, 0, 22, 65 + 4 * Math.sin(state.time * 2), '#42e3ef88', 0.4);
    for (let i = 0; i < 11; i++) {
      const k = (state.time * 0.48 + hash2(i, 8)) % 1;
      ctx.globalAlpha = Math.sin(Math.PI * k);
      oval((hash2(i, 2) - 0.5) * 84 + Math.sin(5 * k + i) * 5, 19 - k * 51, 1.2, 1.9, '#acfffc');
    }
    ctx.restore();
    drawMushroom(m.x - 62, y + 19, 0.83, 170, 1);
    drawMushroom(m.x - 73, y + 12, 0.54, 158, 3);
    drawMushroom(m.x + 60, y - 7, 0.76, 274, 2);
  }
}
// Keep the entrance name clear of the nearby plants and out of the fading surface.
export function drawMouthNames() {
  for (const m of mouths) {
    if (m.tint || !inView(m.x, m.y, 190) || player.dive?.name === m.name) continue;
    const y = m.y - terrainZ(m.x, m.y);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Georgia';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0b0a12bb';
    ctx.fillStyle = '#eadcc2';
    ctx.strokeText(m.name.toUpperCase(), m.x, y - 65);
    ctx.fillText(m.name.toUpperCase(), m.x, y - 65);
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
