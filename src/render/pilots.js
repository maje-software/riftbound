// The five works along the line. Their machinery changes as individual members put it back in service.
import { ctx as g, cam, W, H } from './canvas.js';
import { state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { terrainZ } from '../world/elevation.js';
import { actions, lineHouse, lifts, patrols, stations } from '../world/pilots.js';
import { hash2 as rand } from '../core/math.js';
import { still } from './battlePaint.js';
import { piece, ink, ivory, gold } from './foeRig.js';
import { oval as o, shape as p, line as l } from './horses.js';
import { glow, plaque } from './landscape.js';
import { questById, stepOf } from '../quests/journey.js';
import { prettyKey } from '../ui/bindings.js';
// Where the kites and the shutters stand, as seen from the middle of their station: exactly where one presses E.
const [kites, shutters] = [1, 3].map((i) => actions[i].points.map((p) => [p.x - stations[i].x, p.y - stations[i].y]));
const wood = '#894432',
  copper = '#cd7039',
  brass = '#f5b857',
  slate = '#3b4159',
  silver = '#a9cdd2',
  pool = '#55f1d3',
  pink = '#fc8370';
function disk(x, y, r, face, rim = ink) {
  o(x, y, r + 2, r + 2, rim);
  o(x, y, r, r, face);
  o(x - r * 0.1, y - r * 0.28, r * 0.71, r * 0.39, '#ffffdc46');
}
function at(x, y, angle, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  fn();
  g.restore();
}
function stone(x, y, rx, ry, c) {
  o(x, y + 3, rx + 2, ry + 2, ink);
  o(x, y + 1, rx, ry, c);
  o(x, y - 2, rx, ry, '#ffdbac2e');
}
function beam(a, b, w, shade = wood, light = copper) {
  l(ink, w + 4, a, b);
  l(shade, w, a, b);
  l(light, Math.max(1.5, w * 0.21), [a[0] - w * 0.2, a[1] - w * 0.21], [b[0] - w * 0.2, b[1] - w * 0.21]);
}
function cog(x, y, r, a, h) {
  at(x, y, a, () => {
    for (let j = 0; j < 8; j++)
      at(0, 0, (j * Math.PI) / 4, () => {
        p(ink, [-r * 0.21, 0], [-r * 0.21, -r * 1.18], [r * 0.21, -r * 1.18], [r * 0.21, 0]);
        p(copper, [-r * 0.13, 0], [-r * 0.13, -r * 1.1], [r * 0.13, -r * 1.1], [r * 0.13, 0]);
      });
    disk(0, 0, r, h);
    disk(0, 0, r * 0.72, wood);
    for (let j = 0; j < 4; j++) at(0, 0, (j * Math.PI) / 4, () => l(h, r * 0.11, [0, -r * 0.71], [0, r * 0.71]));
    disk(0, 0, r * 0.22, ink, h);
  });
}
function hoist(x, y, q, s) {
  const t = state.time;
  stone(x, y, 35, 11, slate);
  at(x, y, 0, () => {
    beam([-18, 0], [-18, -73], 8);
    beam([18, 1], [18, -36], 9);
    beam([-22, -29], [22, -29], 9);
    const c = q ? '#48e0ff' : '#499adb',
      h = Math.sin(t * 3 + s) * 3;
    p(ink, [-21, -73], [20, -75 + h], [11, -64], [18, -52 + h], [-21, -50]);
    p(c, [-17, -70], [15, -72 + h], [7, -63], [14, -55 + h], [-17, -53]);
    l(ivory, 2, [-10, -63], [-4, -58], [3, -65]);
    disk(-18, -75, 4, gold);
    cog(1, -22, 16, q ? t * 0.7 : 0.4, brass);
    if (q) {
      glow(1, -22, 42, pool, 0.49 + 0.07 * Math.sin(t * 3));
      disk(1, -22, 4, pool);
    }
  });
}
function sight(h, range = 445) {
  return Math.abs(h.x - cam.x - W / 2) < W / 2 + range && Math.abs(h.y - cam.y - H / 2) < H / 2 + range;
}
export function drawLineHouse() {
  if (!sight(lineHouse, 230)) return;
  hoist(
    lineHouse.x,
    lineHouse.y - terrainZ(lineHouse.x, lineHouse.y),
    actions.some((s) => progress().bosses.includes(s.id)),
    3,
  );
}
// The trodden ground under a work and everything on it that never moves, painted once for each (j). top: how high that reaches.
function site([x, y, w, h, c, j], top, paint) {
  const rx = w * 1.36 + 4,
    ry = h * 1.36 + 4,
    foot = Math.max(ry - y, top);
  still('works ' + j, rx * 2, foot + y + ry, foot, () => {
    ground(x, y, w, h, c, j);
    paint();
  });
}
function ground(x, y, w, h, c, j) {
  const angles = Array.from({ length: 42 }, (_, i) => (i * 6.283) / 42);
  const contour = (r) =>
    angles.map((a, i) => {
      const u = r * (0.81 + 0.32 * rand(i, j));
      return [x + w * Math.cos(a) * u, y + h * Math.sin(a) * u];
    });
  p(c + '38', ...contour(1.2));
  p(c + '72', ...contour(1.08));
  p(c + '9e', ...contour(0.91));
  if (j === 5) p('#136376ac', ...contour(0.78));
  for (const [i, q] of contour(1.12).entries()) {
    const [u, v] = q;
    if (i % 5 === 3 || i % 5 === 0) continue;
    const r = 5 + rand(i, j) * 8;
    o(u + 2, v + 3, r * 1.22, r * 0.43, '#120e2454');
    p('#342334a5', [u - r, v], [u - r * 0.6, v - r * 0.7], [u + r * 0.4, v - r], [u + r, v], [u, v + r * 0.2]);
    p(i % 2 ? '#fce3a48c' : '#a6c0bc92', [u - r, v], [u - r * 0.6, v - r * 0.7], [u + r * 0.4, v - r], [u, v - r * 0.26]);
  }
  for (let i = 0; i < 50; i++) {
    const a = 6.283 * rand(i, j + 32),
      r = Math.sqrt(rand(i, 77));
    o(x + Math.cos(a) * w * r, y + Math.sin(a) * h * r, rand(i, 33) * 5 + 1, 1.6, i % 4 ? '#19122835' : '#ffefd14c');
  }
}
function sack(x, y, tone) {
  at(x, y, 0, () => {
    piece('M-13 -2 Q-20 -21 -5 -31 L-9 -39 L7 -40 L4 -32 Q20 -14 13 -1 Q0 4 -13 -2Z', tone, 2.3);
    piece('M0 -29 Q9 -10 1 0 L13 -3 Q16 -18 0 -29Z', '#88323480', 0);
    l(ink, 3, [-6, -30], [6, -32]);
    l(wood, 2, [-9, -9], [0, -6], [11, -10]);
  });
}
const hives = [-1, 1].flatMap((a) => [0, 1, 2].map((j) => [a * (157 + 37 * (j % 2)), j * 54 - 92, j]));
function mill() {
  for (const [x, y] of hives)
    at(x, y, 0, () => {
      stone(0, 0, 32, 8, wood);
      for (let i = 0; i < 5; i++) stone(0, -9 - i * 10, 26 - i * 2, 11, i % 2 ? brass : '#bf7026');
      o(1, -15, 7, 7, ink);
      disk(0, -60, 4, ivory);
    });
  for (const d of [-1, 1]) {
    beam([105 * d, 0], [90 * d, -182], 16);
    beam([102 * d, -95], [40 * d, -175], 11);
    beam([105 * d, -80], [67 * d, -14], 10);
  }
  beam([-124, -163], [126, -163], 16);
  beam([-144, -184], [142, -184], 11);
  for (let j = -3; j <= 3; j++) {
    const x = j * 35;
    p(ink, [x - 17, -180], [x + 17, -180], [x, -144]);
    p(j % 2 ? '#dc5235' : gold, [x - 13, -179], [x + 13, -179], [x, -150]);
  }
  l(ink, 3, [-132, -187], [6, -244], [132, -187]);
  for (let i = 0; i < 3; i++) sack(-98 + i * 29, 74 - i * 5, ivory);
}
function exchange(t, on) {
  site([0, -29, 250, 144, '#996038', 16], 250, mill);
  for (const [hx, hy, j] of hives)
    for (let i = 0; i < 4; i++) {
      const u = t * 3 + j + i * 1.53,
        x = hx + Math.cos(u) * 39,
        y = hy + Math.sin(u * 2) * 15 - 42;
      o(x, y, 4, 2, ink);
      o(x, y, 1.4, 2, brass);
      o(x + 1, y - 4, 2, 3, '#fff8d6dc', 0.6);
    }
  for (const d of [-1, 1]) cog(94 * d, -124, 21, t * d * 0.28, brass);
  for (let i = 0; i < 4; i++)
    at(0, -186, (i * Math.PI) / 2 + t * 0.37, () => {
      beam([1, 0], [1, -80], 5);
      piece('M0 -78 L22 -72 L15 -20 L1 -24Z', '#f8deb3', 2);
      l(wood, 2, [3, -46], [17, -44]);
    });
  disk(0, -186, 13, brass);
  const y = on ? -83 : -12 + Math.sin(t * 2) * 2;
  for (let d of [-1, 1]) l(ink, 3, [d * 58, -165], [d * 58, y]);
  beam([-63, y], [63, y], 13);
  if (!on) for (let j = -1; j <= 1; j++) sack(j * 33, y - 4, j === 0 ? '#f5cd7a' : '#dca864');
  cog(-84, -28, 24, on ? t * 0.6 : 0.15, brass);
}
function compass() {
  for (let j = 0; j < 2; j++) {
    const r = 146 - j * 24;
    g.lineWidth = j ? 3 : 8;
    g.strokeStyle = j ? ivory : ink;
    g.beginPath();
    g.ellipse(0, -33, r, r * 0.62, 0, 0, 6.283);
    g.stroke();
  }
  for (let d = 0; d < 12; d++) {
    const u = (d * Math.PI) / 6;
    const dir = (r) => [r * Math.cos(u), -33 + r * 0.62 * Math.sin(u)];
    p(ink, dir(0), dir(d % 3 ? 61 : 120), [21 * Math.cos(u + 1), -33 + 16 * Math.sin(u + 1)]);
    p(d % 3 ? silver : brass, dir(0), dir(d % 3 ? 61 : 120), [21 * Math.cos(u - 1), -33 + 16 * Math.sin(u - 1)]);
  }
  disk(0, -33, 11, copper);
  for (const [x, h] of kites) beam([x, h], [x, h - 43], 7, slate, silver);
}
function headland(t, on, a) {
  site([0, -47, 221, 148, '#506271', 47], 200, compass);
  for (const [i, [x, h]] of kites.entries()) {
    const v = t * 1.8 + i * 1.5,
      alt = on || a > i ? 201 : 103;
    const dx = x + Math.sin(v) * 18 + 20,
      dy = h - alt + Math.sin(v * 1.7) * 10;
    cog(x, h - 14, 12, t * 0.35, brass);
    g.beginPath();
    g.moveTo(x, h - 30);
    g.quadraticCurveTo(x + 47, h - 40, dx, dy);
    g.strokeStyle = ivory;
    g.lineWidth = 1.5;
    g.stroke();
    at(dx, dy, 0.25 + 0.29 * Math.sin(v), () => {
      const col = [pink, gold, pool][i];
      for (let s of [-1, 1])
        for (let j = 1; j < 9; j++) {
          const f = (n) => [s * (7 + n * 1.45) + Math.sin(v * 2 + n * 0.71) * 10, 16 + n * 7];
          l(j % 2 ? col : ivory, 4, f(j - 1), f(j));
        }
      piece('M0 -31 L27 -8 L0 33 L-27 -8Z', col, 2.7);
      piece('M0 -31 L19 -7 L0 -7ZM0 -7 L0 30 L-17 -7Z', ivory, 1);
      disk(0, -6, 5, ink);
    });
  }
}
function slip() {
  for (let i = 0; i < 7; i++) {
    const y = i * 29 - 113;
    beam([-198, y], [-92, y + 4], 23);
    beam([110, y + 10], [221, y], 22);
    l('#fabf6777', 2, [111, y + 12], [215, y + 7]);
  }
  beam([-129, -45], [-97, -195], 16);
  beam([118, -40], [105, -191], 15);
  beam([-132, -184], [143, -192], 17);
  beam([-140, -204], [127, -213], 11);
}
function divingBell(on) {
  for (let i = 0; i < 4; i++) disk(0, -116 - i * 11, 5, iron);
  piece('M-46 -8 L-36 -71 Q-34 -109 0 -110 Q37 -109 37 -64 L48 -8 Z', wood, 3);
  piece('M-40 -8 L-32 -68 Q-27 -104 0 -105 L13 -102 L14 -7Z', '#c48335', 1.5);
  for (const u of [-84, -21, -9]) beam([u === -84 ? -33 : -48, u], [u === -84 ? 34 : 47, u], 7, bronze, brass);
  disk(0, -52, 25, brass);
  disk(0, -52, 19, ink);
  disk(0, -52, 14, on ? ivory : pool);
  for (let k = -1; k <= 1; k++) l(brass, 2, [k * 8, -66], [k * 8, -39]);
}
function ropewalk(t, on, a) {
  site([0, -35, 222, 148, '#2a6567', 5], 225, slip);
  for (let i = 0; i < 7; i++) {
    const y = i * 29 - 113;
    l('#a4edf2a0', 2, [-70 + Math.sin(t + i) * 11, y], [18, y + 6], [72, y + 2]);
  }
  l(ink, 4, [118, -12], [107, -194], [-3, -188], [0, -54]);
  cog(108, -192, 23, t * (on ? 0.14 : 0.4), brass);
  cog(-121, -71, 32, a || on ? t * 0.9 : 0, brass);
  const y = on ? -54 : 32 + 3 * Math.sin(t * 2);
  at(0, y, 0, () => {
    still('diving bell ' + on, 116, 172, 160, () => divingBell(on));
    for (let i = 0; i < 8; i++) {
      const u = (t * 0.7 + i * 0.139) % 1;
      o(39 + i * 2 + Math.sin(t * 3 + i) * 10, -95 * u + 7, 4 - 2 * u, 4 - 2 * u, '#c2ffffa5');
    }
  });
  if (!on) o(0, 32, 59, 9, '#589895c4');
}
const bronze = '#a74e36',
  iron = '#7a97b0';
const stacks = [0, 1, 2].map((i) => [-95 + i * 86, -109 - (i % 2) * 76]);
const panes = ['#62cafa', '#ffdc3f', '#ff5244'];
function furnace() {
  for (const [x, y] of stacks) {
    beam([x, -55], [x, y - 46], 35, slate, '#765b68');
    for (let j = 0; j < 3; j++) beam([x - 23, y - 42 + j * 19], [x + 23, y - 42 + j * 19], 8, wood, copper);
    o(x, y - 47, 23, 7, ink);
    o(x, y - 47, 18, 5, '#f88133');
  }
  stone(0, -10, 103, 67, ink);
  for (const [i, [x, y]] of shutters.entries()) {
    stone(x, y, 33, 14, slate);
    at(x, y, 0, () => {
      piece('M-24 -5 L-23 -42 L0 -75 L22 -42 L24 -5Z', slate, 3);
      p(panes[i], [0, -66], [16, -39], [11, -14], [-11, -14], [-16, -39]);
      p('#fffce7a3', [0, -66], [0, -19], [-11, -14], [-16, -39]);
    });
  }
}
function lens(on) {
  disk(0, 0, 43, copper);
  disk(0, 0, 34, '#254463');
  for (let i = 0; i < 8; i++)
    at(0, 0, i * 0.785, () => p(on ? (i % 2 ? pool : ivory) : i % 2 ? '#ea6b47' : '#f8ab50', [0, 0], [-12, -29], [11, -29]));
  disk(0, 0, 10, ivory);
}
function glassworks(t, on, a) {
  site([0, -32, 236, 159, '#703641', 33], 245, furnace);
  for (const [i, [x, y]] of stacks.entries())
    for (let k = 0; k < 8; k++) {
      const u = (t * 0.34 + k * 0.12 + i * 0.1) % 1;
      o(
        x + u * u * 51 + 7 * Math.sin(u * 10),
        y - 48 - u * 99,
        10 + u * 24,
        17 + u * 10,
        'rgba(45,28,53,' + 0.45 * (1 - u) + ')',
      );
    }
  for (let k = 0; k < 14; k++) {
    const u = k * 0.449 + t * 0.14;
    const x = 82 * Math.cos(u),
      y = -16 + Math.sin(u) * 47;
    o(x, y, 13, 9, k % 2 ? '#fc7425' : '#c84226');
    o(x, y, 8, 6, '#ffe378');
  }
  at(0, -29, Math.sin(t) * 0.09, () => {
    still('glass lens ' + on, 96, 96, 48, () => lens(on));
    glow(0, 0, 43, on ? pool : gold, 0.5);
  });
  for (const [i, [x, y]] of shutters.entries()) {
    const done = on || [1, 2, 0].indexOf(i) < a;
    if (done) glow(x, y - 37, 54, panes[i], 0.76);
    else {
      beam([x - 17, y - 22], [x + 16, y - 38], 7);
      beam([x - 16, y - 36], [x + 15, y - 22], 7);
    }
  }
}
function berth() {
  for (let j = 0; j < 10; j++) {
    const x = -176 + j * 40;
    beam([x, -64], [x, 63], 33, slate, '#716072');
    l(iron, 2, [x - 8, -43], [x - 10, 47]);
    disk(x, -53, 3, iron);
  }
  for (const d of [-1, 1])
    at(d * 155, 61, 0, () => {
      g.scale(d, 1);
      for (let i = 4; i >= 0; i--)
        at(0, -35 * i, i * 0.09 - 0.2, () => {
          piece('M-17 -20 Q45 -82 -35 -134 Q48 -110 17 -6Z', i % 2 ? '#c2948b' : '#edd5b2', 2);
          piece('M-8 -14 Q36 -82 -28 -125 Q35 -103 9 -11Z', '#977780', 0);
          o(6, -11, 21, 12, ink);
          o(6, -14, 18, 9, silver);
        });
    });
  for (const x of [-95, 95]) beam([x, -83], [x, 86], 8, bronze, brass);
}
function lifeboat() {
  beam([0, -10], [0, -193], 7);
  piece('M7 -176 Q68 -141 82 -44 L12 -65Z', ivory, 2.4);
  piece('M6 -169 Q56 -134 78 -47 L46 -57Z', '#dc5653', 1);
  piece('M-5 -157 L-78 -52 L-6 -69Z', '#efbd74', 2);
  piece('M-102 -45 L-75 10 L45 18 L99 -17 L109 -47 L63 -32 L-61 -31Z', wood, 3);
  piece('M-99 -41 L-87 -22 L61 -15 L98 -29 L108 -45 L61 -30 L-58 -29Z', brass, 1.4);
  for (let i = -2; i <= 2; i++) disk(i * 28, -9, 5, copper);
}
function greyhook(t, on) {
  site([0, -34, 246, 140, '#473857', 80], 235, berth);
  if (!on) at(-16, -23 + Math.sin(t * 1.9) * 2, 0.03 * Math.cos(t), () => still('lifeboat', 226, 226, 202, lifeboat));
  else {
    l(gold, 3, [-81, 5], [-47, 39], [38, 39], [87, 4]);
    glow(0, -35, 57, pool, 0.37);
    for (let j = -2; j <= 2; j++) o(21 * j, -10 + Math.sin(t * 3 + j) * 6, 4, 6, ivory);
  }
}
const places = [exchange, headland, ropewalk, glassworks, greyhook];
export function drawPilots() {
  const t = state.time;
  for (const h of patrols) if (sight(h, 216)) drawCamp(h, t);
  for (const [i, h] of stations.entries()) {
    if (!sight(h, 526)) continue;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    const s = actions[i],
      hero = progress(),
      done = hero.bosses.includes(s.id),
      a = hero.story?.on?.[s.quest]?.pulled || 0,
      due = !done && stepOf(questById(s.quest))?.boss === s.id;
    const y = h.y - terrainZ(h.x, h.y);
    at(h.x, y, 0, () => places[i](t, done, a));
    plaque(h.name.toUpperCase(), h.x, y + [119, 115, 121, 137, 119][i], done ? pool : ivory);
    for (const [j, q] of due ? s.points.entries() : []) {
      const z = q.y - terrainZ(q.x, q.y),
        lit = s.order[a] === j;
      o(q.x, z, 21, 10, ink);
      o(q.x, z, 18, 7, lit ? gold : slate);
      if (lit) {
        glow(q.x, z, 36, gold, 0.51);
        plaque(prettyKey('e'), q.x, z - 8 + Math.sin(t * 4) * 4);
      }
    }
    const v = lifts[i];
    hoist(v.x, v.y - terrainZ(v.x, v.y), done, i);
    g.restore();
  }
}

function drawCamp(h, t) {
  const claimed = progress().bosses.includes('pennant' + h.id);
  at(h.x, h.y - terrainZ(h.x, h.y), 0, () => {
    g.lineCap = g.lineJoin = 'round';
    o(0, 0, 106, 35, '#190e2329');
    const frame = (x, k) => {
      beam([x, 4], [x, -k], 8, slate, silver);
      disk(x, -k, 6, brass);
    };
    switch (h.id) {
      case 0:
        beam([-79, -42], [5, -36], 39);
        beam([-91, -24], [32, -18], 6);
        cog(-61, -13, 19, 0.7, copper);
        cog(-7, -12, 14, 0, copper);
        sack(-62, -50, ivory);
        sack(-34, -52, brass);
        sack(-10, -54, gold);
        break;
      case 1:
        frame(-55, 112);
        frame(12, 112);
        beam([-67, -101], [22, -101], 8);
        at(-23, -104, 0.15 * Math.sin(t * 3), () => {
          piece('M-4 6 L-13 16 L-15 45 L-26 56 L24 56 L15 45 L12 18 L5 6Z', bronze, 2.6);
          beam([-23, 54], [23, 54], 6, bronze, brass);
          disk(0, 64, 7, brass);
          l(brass, 4, [-8, 21], [-12, 42]);
        });
        break;
      case 2:
        for (let i = 0; i < 2; i++) {
          beam([-86, -i * 49 - 3], [-81, -73 - 43 * i], 6);
          beam([16, -i * 43], [21, -64 - 42 * i], 7);
          l(ink, 3, [-82, -67 - 42 * i], [18, -64 - 43 * i]);
          for (let n = 0; n < 4; n++)
            at(-68 + 22 * n, -64 - i * 43, Math.sin(t * 2 + n) * 0.14, () => {
              piece('M0 0 Q-15 18 -1 26 L-7 33 L6 34 L2 26 Q14 14 0 0Z', n % 2 ? silver : pool, 1.5);
              disk(0, 7, 1, ink);
            });
        }
        break;
      case 3:
        for (let j = 0; j < 5; j++) beam([-80, -40 + j * 14], [28, -54 + j * 14], 11);
        beam([-55, -58], [-51, 22], 6);
        beam([8, -64], [11, 6], 5);
        beam([-22, -18], [-22, -117], 6);
        piece('M-17 -112 L34 -55 L-16 -47Z', silver, 2);
        l(wood, 4, [-3, -90], [-4, -56]);
        break;
      case 4:
        at(-47, -13, -0.34, () => {
          piece('M-42 4 L-34 -37 L33 -37 L40 4Z', wood, 3);
          beam([-40, -32], [36, -32], 6);
          beam([-40, 4], [36, 4], 6);
        });
        for (let n = 0; n < 17; n++) {
          const x = -41 + 73 * rand(1, n),
            y = 24 * rand(7, n);
          p(ink, [x - 9, y], [x - 5, y - 14], [x + 5, y - 19], [x + 8, y]);
          p(pink, [x - 7, y - 2], [x - 3, y - 13], [x + 2, y - 15]);
        }
        break;
      case 5:
        stone(-28, 0, 49, 18, slate);
        frame(-27, 94);
        beam([-26, -71], [12, -65], 16, bronze, brass);
        beam([12, -62], [12, -43], 13, bronze, brass);
        cog(-31, -48, 29, 0.62 * t, brass);
        for (let j = 0; j < 6; j++) o(12 + Math.sin(j) * 3, -44 + ((j * 7 + t * 28) % 40), 3, 4, pool);
        break;
      case 6:
        for (let j = 0; j < 2; j++)
          at(-82 + j * 81, 7 * j, 0, () => {
            for (let i = 0; i < (j ? 3 : 6); i++) beam([-9, -18 * i], [12, -18 * i], 14, slate, iron);
            if (!j) piece('M-24 -85 L-27 -116 L12 -155 L63 -140 L46 -118 L16 -107 L11 -88Z', slate, 3);
            for (let i = 0; i < 5; i++) l(pool, 1.2, [i * 3, -20], [i * 3 + 2, -16]);
          });
        break;
      case 7:
        for (let i = 0; i < 4; i++) stone(-31, -i * 11, 55 - i * 4, 17 - i, slate);
        o(-31, -35, 40, 14, ink);
        for (let i = 0; i < 17; i++) {
          const u = (t * 0.34 + i * 0.215) % 1;
          o(-32 + 26 * Math.sin(t + i), -39 - 86 * u, 2, 3, ivory);
        }
        glow(-31, -47, 44, pool, 0.53);
    }
    const x = 47;
    beam([x, 0], [x, -118], 5);
    disk(x, -119, 5, gold);
    stone(x, 0, 13, 5, slate);
    if (claimed) return;
    const c = [gold, pink, silver, pool, '#ff5448', '#ffb04a', '#dfbaff', '#729bff'][h.id];
    const w = 7 * Math.sin(t * 3 + h.id);
    p(ink, [x, -114], [x + 51, -112 + w], [x + 37, -89 + w], [x + 49, -75 + w], [x, -78]);
    p(c, [x + 2, -112], [x + 46, -110 + w], [x + 34, -89 + w], [x + 43, -79 + w], [x + 2, -80]);
    l(ink, 3, [x + 7, -95], [x + 16, -105], [x + 25, -95], [x + 16, -85], [x + 7, -95]);
    o(x + 16, -95, 4, 4, ivory);
    glow(x + 16, -95, 19, gold, 0.53);
  });
}
