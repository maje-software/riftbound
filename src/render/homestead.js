// Cut banks, walkable surfaces and modular buildings. The palette uses the same artwork as the world.
import { ctx as g, cam, W, H, onSurface, stillCanvas } from './canvas.js';
import { player, state, slotById } from '../core/state.js';
import { homePoint } from '../world/waypoints.js';
import { DEEP } from '../core/constants.js';
import { naturalZ, terrainZ } from '../world/elevation.js';
import { drawResident } from './townsfolk.js';
import { houseAt, townAt, residentPose } from '../world/towns.js';
import { collides } from '../world/collision.js';
import { ROW, RISE, TILE, keyAt, eachTile, tile, midX, midY, raisedWall } from '../world/earthworks.js';
import { inWater } from '../world/rivers.js';
import { atSea } from '../world/relief.js';
import { nearChasm } from '../world/chasms.js';
import { seam } from '../world/plans.js';
import { addLamp } from './sunlight.js';

const ink = '#201929',
  gold = '#f2b65c',
  shine = '#ffea9d',
  wood = '#84452f';
const sand = '#d99050',
  brass = '#b66933',
  iron = '#53667c',
  silver = '#c1d4d4';
const slope = (points, fill, line = ink, size = 2) => {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (size) {
    g.lineWidth = size;
    g.strokeStyle = line;
    g.stroke();
  }
};
function rect(x, y, w, h, fill, border = 0) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  if (border) {
    g.strokeStyle = ink;
    g.lineWidth = border;
    g.strokeRect(x, y, w, h);
  }
}
function oval(x, y, w, h, fill) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function ray(x, y, u, v, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function light(x, y, radius, tint = '#ff9c36') {
  const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, tint + '82');
  gradient.addColorStop(0.48, tint + '27');
  gradient.addColorStop(1, tint + '00');
  oval(x, y, radius, radius, gradient);
}
function beam(x, y, w, h, color = wood, edge = sand) {
  rect(x, y, w, h, color, 1.5);
  rect(x + 1, y + 1, w - 2, 1.6, edge);
  rect(x + 1, y + h - 3, w - 2, 2, '#27162577');
}
function gem(x, y, r, color, glint = shine) {
  slope([x - r, y, x, y - r * 1.52, x + r, y, x, y + r * 1.5], color, ink, 1.3);
  slope([x - r + 1, y, x, y - r * 1.35, x, y + 1], glint, ink, 0);
}
function fire(x, y, size) {
  g.save();
  g.translate(x, y);
  const t = state.time * 7 + x;
  g.scale(size, size * (0.96 + 0.08 * Math.sin(t)));
  light(0, -12, 73);
  for (const s of [-1, 1, 0]) {
    const p = 5 * s,
      h = 22 + 6 * Math.sin(t + s) + (s ? 0 : 10);
    slope([p - 6, 0, p - 8, -8, p + s * 3, -h, p + 6, -10, p + 5, 0], s ? '#f25929' : '#ff9b27', ink, 0);
  }
  slope([-6, 0, 1, -18, 5, 0], '#fff89c', ink, 0);
  for (let i = 0; i < 5; i++) {
    const a = (state.time * 0.74 + i * 0.21) % 1;
    oval(Math.sin(5 * a + i * 7) * 9, -23 - a * 38, 1 - a, 2 - a, shine);
  }
  g.restore();
}
function column(x, y, height) {
  beam(x - 5, y - height, 10, height);
  rect(x - 3, y - height + 1, 2, height - 2, '#dc9852');
  for (const py of [y - height + 4, y - 10]) {
    beam(x - 7, py, 14, 7, iron, silver);
    oval(x, py + 3.5, 1.6, 1.6, gold);
  }
  slope([x - 7, y - height + 4, x, y - height - 4, x + 7, y - height + 4], gold);
}
// The artwork depends only on material and adjacent edges. Store each combination once at
// the highest display density. Draw fading pieces directly: opacity applies per stroke there.
// Lamps, banners, smoke, door trim, occupants, depth and light sources still run every frame.
const patterns = new Map();
function pattern(kind, edges, draw, x, y, w, h) {
  if (g.globalAlpha !== 1) return draw(kind, ...edges);
  let mask = 0;
  for (const edge of edges) mask = mask * 2 + (edge ? 1 : 0);
  const key = kind + mask;
  let image = patterns.get(key);
  if (!image) {
    image = stillCanvas(w * 2, h * 2);
    onSurface(image.getContext('2d'), () => {
      g.scale(2, 2);
      g.translate(-x, -y);
      g.lineJoin = g.lineCap = 'round';
      draw(kind, ...edges);
    });
    patterns.set(key, image);
  }
  g.drawImage(image, x, y, w, h);
}
function wall(kind, vertical, left, right) {
  if (vertical) {
    const stone = kind === 'stonewall';
    // Top-down end grain. The long axis recedes away from us and joins the crosswall at each end.
    rect(-14, -72, 28, 101, '#1d142188');
    beam(-10, -75, 20, 99, stone ? '#4b5067' : '#53282d', stone ? silver : sand);
    for (let j = 0; j < 3; j++) {
      beam(-12, -76 + j * 20, 24, 20, stone ? '#8290a1' : '#ad6340', stone ? silver : sand);
      rect(-9, -73 + j * 20, 2, 15, stone ? '#c2c0bb' : '#d19056');
      if (!stone) oval(6, -68 + j * 20, 1.6, 1.6, ink);
    }
    if (!right) {
      for (let j = 0; j < 4; j++) beam(-10, -15 + j * 10, 20, 10, stone ? '#5c6881' : wood, stone ? '#9cabb8' : sand);
    }
    if (kind === 'window') {
      rect(-7, -66, 14, 36, '#492228', 2);
      for (const y of [-64, -47]) rect(-5, y, 10, 14, shine);
      light(0, -46, 38);
    }
    return;
  }
  rect(-30, -46, 60, 46, '#34202c');
  if (kind === 'stonewall') {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 2 + (j % 2); i++) {
        const x = i * 30 - (j % 2) * 15,
          w = Math.min(60, x + 30) - Math.max(0, x);
        beam(Math.max(0, x) - 30, -44 + j * 11, w, 11, (j + i) % 2 ? '#6b7089' : '#555e77', '#a5a7b6');
      }
    }
    beam(-31, -50, 62, 9, '#76859a', '#d2c5ae');
  } else {
    for (let i = 0; i < 6; i++) {
      beam(-30 + i * 10, -45, 10, 44, i % 2 ? '#80412e' : '#a95837');
      rect(-29 + i * 10, -42, 1, 37, sand);
    }
    beam(-31, -50, 62, 9);
    beam(-30, -8, 60, 7);
    if (kind === 'wall') {
      ray(-23, -11, 23, -39, ink, 8);
      ray(-23, -11, 23, -39, '#b16a3b', 5);
    }
    if (kind === 'window') {
      rect(-16, -39, 32, 27, ink, 2);
      for (const x of [-13, 1]) for (const y of [-37, -25]) rect(x, y, 12, 10, y < -25 ? '#ffbd51' : '#fff29a');
      beam(-20, -14, 40, 5);
      light(0, -26, 45);
    }
    if (kind === 'gate') {
      for (const x of [-15, 15]) for (const y of [-34, -15]) beam(x - 10, y, 20, 5, iron, silver);
      gem(0, -22, 6, gold);
    }
  }
  if (!left) column(-26, 2, 56);
  if (!right) column(26, 2, 56);
}
function roof(kind, left, right, south, north) {
  const slate = kind === 'slate';
  const palette = slate ? ['#415478', '#506690', '#6380a3', '#97b9d5'] : ['#852b35', '#a53939', '#bf4c39', '#ff9060'];
  if (!south) rect(-30, -21, 60, 14, '#180d1e80');
  if (!north) {
    slope([-30, -89, -30, -98, 0, -107, 30, -98, 30, -89], palette[0]);
    beam(-31, -98, 62, 8, slate ? iron : '#75312f', slate ? silver : '#e99160');
  }
  for (let j = 0; j < 5; j++) {
    const y = -93 + j * 13;
    for (let i = 0; i < 3 + (j % 2); i++) {
      const x = Math.max(-30, i * 20 - 30 - (j % 2) * 10);
      const u = Math.min(30, (i + 1) * 20 - 30 - (j % 2) * 10);
      slope([x, y, u, y, u, y + 11, (x + u) / 2, y + 16, x, y + 11], palette[(i + j * 2) % 3], '#381e34', 1.6);
      ray(x + 2, y + 10, (x + u) / 2, y + 13, palette[3], 1.5);
      ray(x + 2, y + 4, u - 1, y + 4, '#28102740', 2);
    }
  }
  if (!south) {
    beam(-31, -25, 62, 8, '#663324', gold);
    beam(-31, -20, 62, 5, '#4d2330', '#a86840');
  }
  for (const side of [-1, 1])
    if (side < 0 ? !left : !right) {
      const x = side * 30;
      beam(x - 4, -99, 8, 81, slate ? iron : '#7b342c', gold);
      ray(x - 2, -93, x - 2, -23, slate ? silver : sand, 1.7);
      if (!north) gem(x, -95, 6, gold);
      if (!south) gem(x, -19, 5, gold);
    }
}
function dormer(slate) {
  slope([-40, -19, -33, -39, 0, -77, 33, -39, 40, -19], '#2b1c2b94', ink, 0);
  slope([-31, -17, -31, -46, 0, -76, 31, -46, 31, -17], '#654033', ink, 3);
  for (let j = 0; j < 6; j++) beam(-27 + j * 9, -43, 9, 24, j % 2 ? wood : '#a75e32');
  slope([-28, -45, 0, -74, 28, -45], wood);
  slope([-16, -19, -16, -44, 0, -59, 16, -44, 16, -19], ink);
  for (const x of [-12, 2]) for (const y of [-43, -31]) rect(x, y, 10, 9, y === -43 ? gold : shine);
  gem(0, -49, 5, gold);
  light(0, -32, 51);
  for (const s of [-1, 1]) {
    ray(0, -79, s * 40, -36, ink, 12);
    ray(0, -79, s * 40, -36, slate ? '#556587' : '#9e3231', 8);
    ray(0, -83, s * 40, -40, slate ? silver : '#ffb15f', 2.5);
  }
  beam(-34, -20, 68, 5, wood, sand);
  gem(0, -79, 6, gold);
}
function bed() {
  beam(-21, -35, 42, 37, wood, sand);
  beam(-22, -39, 44, 7);
  for (const x of [-20, 20]) {
    column(x, -23, 21);
    gem(x, -47, 4, gold);
  }
  slope([-17, -31, 17, -31, 21, 5, -21, 5], '#efe1c2');
  slope([-14, -29, -8, -32, 11, -31, 15, -26, 11, -21, -12, -21], '#ffefcc', '#a57358', 1.4);
  slope([-18, -20, 18, -20, 21, 5, -21, 5], '#943343');
  for (const x of [-13, 0, 13]) {
    ray(x, -18, x * 1.12, 3, '#c95b5c', 2);
    gem(x, -10, 4, '#ce8052', shine);
  }
  ray(-17, -18, 17, -18, shine, 3);
  beam(-23, -1, 46, 9);
  for (const x of [-20, 20]) gem(x, 3, 3, gold);
}
function coffer() {
  beam(-25, -22, 50, 25, '#743a29', sand);
  beam(-24, -11, 48, 10, '#9d5533', sand);
  slope([-26, -17, -26, -27, -21, -33, 20, -33, 26, -27, 26, -17], '#a95632');
  slope([-24, -26, -19, -31, 19, -31, 24, -26], '#e6974d', ink, 1);
  for (const x of [-22, 14]) {
    beam(x, -32, 8, 34, brass, shine);
    for (const y of [-25, -5]) oval(x + 4, y, 1.6, 1.6, shine);
  }
  beam(-26, -19, 52, 6, brass, shine);
  ray(-23, -14, 23, -14, '#ffe180', 1.6);
  gem(0, -15, 11, iron, gold);
  light(0, -15, 15, '#6bffdf');
  gem(0, -15, 6, '#2b998b', '#a3fff3');
}
function townBell(c) {
  const town = c && townAt(c.k),
    t = state.time;
  const active = !c || town?.rank;
  beam(-31, -9, 62, 15, iron, silver);
  for (const x of [-24, 24]) {
    column(x, -5, 78);
    for (const y of [-24, -63]) beam(x - 6, y, 12, 6, brass, shine);
    slope([x - 6, -56, x + 6, -56, x + 6, -30, x, -21, x - 6, -30], town?.rank === 4 ? '#af476a' : '#24696e');
    gem(x, -42, 4, gold);
  }
  g.save();
  g.translate(0, -67);
  g.rotate(0.09 * Math.sin(t * 1.9));
  ray(0, 0, 0, 44, ink, 4);
  oval(0, 43, 5, 6, gold);
  slope([-17, 36, -12, 29, -10, 12, -6, 7, 6, 7, 10, 12, 12, 29, 17, 36], brass);
  slope([-11, 29, -8, 12, -5, 9, 1, 9, -2, 29], gold, ink, 0);
  ray(-8, 20, 8, 20, shine, 2);
  beam(-18, 32, 36, 6, gold, shine);
  gem(0, 20, 6, '#26627c', active ? '#a2ffef' : silver);
  g.restore();
  beam(-31, -72, 62, 8);
  slope([-37, -67, -27, -78, 0, -97, 27, -78, 37, -67, 0, -76], '#29656e');
  for (const s of [-1, 1]) ray(0, -96, 35 * s, -68, gold, 3);
  if (active) {
    light(0, -84, 33, '#78ffeb');
    for (let j = 0; j < 5; j++) {
      const f = (t * 0.35 + j * 0.2) % 1;
      oval(Math.sin(j * 13 + f * 4) * 19, -76 - 35 * f, 1.5, 2, '#b1ffeb');
    }
  }
  gem(0, -85, 9, gold, shine);
  gem(0, -85, 5, '#237488', active ? '#b4fffd' : silver);
}
function cottageIcon(stone) {
  beam(-26, -30, 52, 36, stone ? iron : wood, stone ? silver : sand);
  beam(-7, -18, 14, 24, '#3d2631', sand);
  for (const x of [-18, 11]) beam(x, -23, 8, 12, gold, shine);
  beam(12, -49, 10, 29, iron, silver);
  slope([-35, -27, -23, -47, 0, -57, 23, -47, 35, -27], stone ? '#5376ae' : '#b6424b');
  ray(-32, -28, 32, -28, sand, 3);
  gem(0, -34, 7, gold);
}
function prop(kind, c) {
  const k = c?.k;
  if (kind !== 'ladder') {
    oval(3, 1, 25, 8, '#19101c75');
    oval(5, 3, 24, 5, '#10091b67');
  }
  if (kind === 'bed') return bed();
  if (kind === 'coffer') return coffer();
  if (kind === 'bell') return townBell(c);
  const joins = (d) => raisedWall(tile(k + d)?.prop) || tile(k + d)?.prop === 'open';
  if (raisedWall(kind)) {
    const vertical = k && !joins(-1) && !joins(1) && (joins(-ROW) || joins(ROW));
    const edges = [vertical, joins(vertical ? -ROW : -1), joins(vertical ? ROW : 1)];
    if (c) pattern(kind, edges, wall, -48, -88, 96, 120);
    else wall(kind, ...edges);
  } else if (kind === 'open') {
    column(-26, 1, 55);
    column(26, 1, 55);
    beam(-30, -52, 60, 8);
    beam(-25, -44, 8, 43);
  } else if (kind === 'post') column(0, 0, 54);
  else if (kind === 'flag') {
    const home = c && homePoint()?.k === c.k;
    if (home) {
      light(0, -27, 59, '#3ee9bf');
      for (let j = 0; j < 5; j++) {
        const age = (state.time * 0.4 + j / 5) % 1;
        oval(-4 + Math.cos(j * 13 + age * 4) * 22, -age * 91, 1.6, 2.4, '#afffe8');
      }
    }
    column(-9, 0, 78);
    const d = Math.sin(state.time * 3) * 4;
    slope([-7, -71, 22, -69 + d, 32, -59 + d, 22, -52 + d, 24, -32 + d, 8, -41, -7, -39], home ? '#13665f' : '#932338', ink, 2.7);
    ray(-5, -68, 21, -66 + d, gold, 2);
    gem(9, -54 + d / 2, 8, '#f4ad44');
    gem(9, -54 + d / 2, 4, home ? '#9fffee' : '#9d2c43');
    if (home) {
      light(-9, -85, 29, '#6ffff1');
      gem(-9, -86 + 2 * Math.sin(state.time * 2.5), 5, '#8fffd7', '#fff5c2');
    }
  } else if (kind === 'torch') {
    column(-4, -1, 56);
    beam(-10, -56, 29, 6);
    ray(13, -51, 13, -44, ink, 3);
    slope([4, -38, 13, -46, 22, -38, 20, -23, 13, -19, 6, -23], iron);
    rect(7, -37, 12, 12, shine);
    light(13, -31, 90 + 5 * Math.cos(state.time * 3));
    gem(13, -31, 4, gold);
  } else if (kind === 'fire') {
    oval(0, -5, 26, 15, ink);
    for (let i = 0; i < 10; i++) beam(Math.cos(i * 0.628) * 22 - 6, Math.sin(i * 0.628) * 11 - 11, 12, 9, iron, silver);
    for (const d of [-1, 1]) ray(-14, d * 6 - 6, 14, -d * 6 - 6, brass, 5);
    fire(0, -8, 1.16);
  } else if (kind === 'bench' || kind === 'anvil') {
    for (const x of [-20, 12]) beam(x, -23, 9, 24);
    beam(-24, -20, 48, 14);
    beam(-29, -26, 58, 9, '#ba6841', '#ffd788');
    if (kind === 'bench') {
      beam(-20, -47, 40, 21);
      for (const x of [-14, -6, 12]) {
        ray(x, -32, x + 1, -44, gold, 3);
        beam(x - 3, -46, 8, 6, iron, silver);
      }
      rect(0, -30, 18, 10, '#9ddae5', 1);
      ray(4, -28, 13, -24, iron, 1);
    } else {
      slope([-27, -45, 10, -45, 21, -39, 9, -36, 4, -31, 10, -26, -18, -26, -13, -34, -23, -36], iron);
      ray(-26, -44, 10, -44, silver, 3);
      gem(-6, -38, 4, gold);
      fire(17, -27, 0.57);
    }
  } else if (kind === 'ladder') {
    if (!c || c.y < DEEP) {
      oval(0, 0, 28, 22, '#0e1221');
      for (const y of [-23, 17]) beam(-29, y, 58, 7);
      for (const x of [-29, 21]) beam(x, -23, 8, 44);
    }
    const bottom = c?.y >= DEEP;
    const y = bottom ? -86 : -32;
    for (const x of [-14, 10]) beam(x, y, 5, 16 - y, brass, gold);
    for (let j = y + 4; j < 16; j += 10) beam(-12, j, 25, 5, '#edb46b', shine);
    light(0, y, 45, '#6ee5ef');
    gem(0, y - 2, 6, '#35bfd6');
  }
}
function floor(kind) {
  if (kind === 'deck') {
    for (let j = 0; j < 6; j++) {
      const y = j * 10 - 30;
      beam(-30, y, 60, 10, ['#955337', '#9e5d3c', '#ad7044'][j % 3], '#ebb278');
      for (const x of [-25, 25]) oval(x, y + 5, 1.45, 1.45, '#36293a');
      ray(-12 + j * 3, y + 6, 7 + j * 3, y + 6, '#67342177', 1.2);
    }
  } else if (kind === 'pave') {
    for (let i = 0; i < 9; i++)
      beam((i % 3) * 20 - 30, Math.floor(i / 3) * 20 - 30, 20, 20, i % 2 ? '#747381' : '#727889', '#bdb3ae');
    gem(0, 0, 6, '#566579', gold);
  } else if (kind === 'stair') {
    for (let j = 0; j < 6; j++) beam(-30, j * 10 - 30, 60, 10, '#75402d', '#ffc273');
    for (const x of [-29, 24]) beam(x, -30, 6, 60, '#c38046', shine);
  }
}
// Conform the four corners to the unmodified hillside. A height change creates a visible cut at its edge.
export function surfacePath(x, y, depth = 0, inset = 0) {
  const h = TILE / 2 - inset;
  g.beginPath();
  for (const [dx, dy] of [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ])
    g.lineTo(x + dx, y + dy - naturalZ(x + dx, y + dy) - depth);
  g.closePath();
}
function bridgeTrim(c) {
  const k = c.k;
  if (c.level || !(inWater(c.x, c.y, 56) || nearChasm(c.x, c.y, 54) || (c.y < DEEP && atSea(c.x, c.y, 60)))) return;
  const plank = (d) => tile(k + d)?.base === 'deck';
  const eastWest = (plank(-1) || plank(1)) && !plank(-ROW) && !plank(ROW);
  const northSouth = (plank(-ROW) || plank(ROW)) && !plank(-1) && !plank(1);
  if (!eastWest && !northSouth) return;
  for (const d of [-1, 1]) {
    const off = d * 27;
    if (eastWest) {
      beam(-30, off - 2, 60, 5, '#673d31', '#e5ad60');
      if (d > 0) rect(-30, off + 4, 60, 6, '#1a1520b0');
      if (!plank(-1)) column(-27, off, 22);
      column(27, off, 22);
    } else {
      beam(off - 2, -30, 5, 60, '#673d31', '#e5ad60');
      if (!plank(-ROW)) column(off, -27, 22);
      column(off, 27, 22);
    }
    for (const [offset, color, width] of [
      [0, ink, 4],
      [-1, gold, 1.6],
    ]) {
      g.beginPath();
      if (eastWest) {
        g.moveTo(-30, off - 16 + offset);
        g.quadraticCurveTo(0, off - 5 + offset, 30, off - 16 + offset);
      } else {
        g.moveTo(off, -46 + offset);
        g.quadraticCurveTo(off + 4 * d, -16, off, 14 + offset);
      }
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
  }
}
function geology(c) {
  const { x, y, k, level } = c,
    height = level * RISE;
  const z = naturalZ(x, y),
    north = (tile(k - ROW)?.level || 0) * RISE;
  const south = (tile(k + ROW)?.level || 0) * RISE;
  const cut = (dy, h, d) => {
    if (d < 1) return;
    const a = dy - naturalZ(x - 30, dy) - h,
      b = dy - naturalZ(x + 30, dy) - h;
    for (let i = 0; i < d; i += RISE) {
      const l = a + i,
        r = b + i;
      slope(
        [x - 30, l, x + 30, r, x + 30, r + RISE, x - 30, l + RISE],
        ['#6c4235', '#59362d', '#442f35', '#383043'][(i / RISE) % 4],
        '#2a2028',
        1,
      );
      for (let j = 0; j < 4; j++) {
        const u = (k + j * 17 + i * 21) % 56;
        oval(x - 28 + u, l + (r - l) * (u / 56) + 5, 2.6, 1.3, i ? '#211728a8' : '#e7a16e76');
      }
    }
  };
  cut(y - 30, north, north - height);
  cut(y + 30, height, height - south);
  if (level || c.tunnel) {
    surfacePath(x, y, height);
    g.fillStyle = level > 0 ? '#a1653e' : c.tunnel ? '#514661' : ['#926045', '#69453c', '#50404b', '#393344'][-level - 1];
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 28; i++) {
      const u = (k * 3 + i * i * 13) % 57,
        v = (k + i * 41) % 59;
      oval(x - 29 + u, y - z - height - 29 + v, 1 + (i % 4), 1 + (i % 2), i % 2 ? '#22182458' : '#edbe9342');
    }
    if (c.tunnel) {
      for (const side of [-1, 1])
        if (!tile(k + side)?.tunnel) {
          const u = x + side * 30,
            v = y - z - height;
          rect(side < 0 ? u : u - 6, v - 35, 6, 76, '#2218317d');
          for (let j = 0; j < 5; j++) {
            const py = v - 31 + j * 13;
            slope([u, py, u - side * (3 + ((k + j) % 6)), py + 5, u, py + 15], j % 2 ? '#383153' : '#493759', '#252236', 1);
          }
        }
    }
    if (c.tunnel && !tile(k - ROW)?.tunnel) {
      rect(x - 30, y - z - height - 35, 60, 13, '#251e36ad');
      for (let j = 0; j < 6; j++) {
        const u = x - 30 + j * 10,
          v = y - z - height - 26;
        slope([u, v - 7, u + 11, v - 7, u + 5, v + ((k + j) % 11)], '#352f46', '#221831', 1);
      }
    }
    g.restore();
    if (level <= -2 && level > -4 && c.depth === -level && !c.base) {
      const ore = seam(k, 1 - level);
      if (ore !== 'stone')
        for (const d of [-1, 0, 1])
          gem(x + d * 6, y - z - height - 6 + Math.sin(d * 5) * 5, d ? 3 : 5, ore === 'iron' ? '#db8555' : '#63e4ef');
    }
  }
  if (c.base) {
    g.save();
    const a = naturalZ(x - 30, y - 30),
      b = naturalZ(x + 30, y - 30),
      d = naturalZ(x - 30, y + 30);
    g.transform(1, (a - b) / 60, 0, 1 + (a - d) / 60, x, y - z - height);
    pattern(c.base, [], floor, -32, -32, 64, 64);
    if (c.base === 'deck') bridgeTrim(c);
    g.restore();
  }
}
function upright(c, kind = c.prop) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.translate(c.x, c.y - terrainZ(c.x, c.y));
  if (kind === 'roof' || kind === 'slate') {
    const range = Math.hypot(player.x - c.x, player.y - c.y);
    if (range < 139) g.globalAlpha *= Math.max(0.09, (range - 67) / 72);
    const south = tile(c.k + ROW);
    const edges = [tile(c.k - 1)?.roof, tile(c.k + 1)?.roof, south?.roof, tile(c.k - ROW)?.roof];
    pattern(kind, edges, roof, -40, -112, 80, 112);
    if (!south?.roof && [c.prop, south?.prop].some((p) => p === 'open' || p === 'gate')) dormer(kind === 'slate');
  } else prop(kind, c);
  g.restore();
}
// A working chimney, coloured valance and matching pennant make occupied homes legible at a glance.
function chimney(c, trade) {
  const fade = Math.min(1, Math.max(0, (Math.hypot(c.x - player.x, c.y - player.y) - 86) / 64));
  if (!fade) return;
  g.save();
  g.globalAlpha *= fade;
  g.translate(c.x + 4, c.y - terrainZ(c.x, c.y) - 48);
  slope([-22, 5, 13, 5, 40, 22, -4, 19], '#23162f66', ink, 0);
  beam(-20, -6, 40, 12, iron, silver);
  for (let j = 0; j < 4; j++) {
    const y = -17 - j * 12;
    beam(-15, y, 30, 13, j % 2 ? '#745061' : '#844e52', '#dfa482');
    ray(j % 2 ? -5 : 5, y + 1, j % 2 ? -5 : 5, y + 11, ink, 1.8);
    rect(-12, y + 4, 4, 4, '#c98166');
  }
  beam(-19, -62, 38, 11, iron, silver);
  slope([-18, -62, -13, -69, 14, -69, 19, -62], silver);
  rect(-11, -67, 22, 5, ink);
  gem(0, -27, 9, trade.coat, gold);
  gem(0, -27, 4, trade.color);
  const opacity = g.globalAlpha;
  for (let i = 0; i < 8; i++) {
    const f = (state.time * 0.28 + i / 8 + c.k * 0.014) % 1;
    const x = f * f * 36 + 5 * Math.sin(f * 9 + state.time * 0.8);
    g.globalAlpha = opacity * 0.32 * (1 - f);
    oval(x, -68 - f * 85, 6 + 13 * f, 9 + 10 * f, '#ecdcce');
  }
  g.restore();
}
function canopy(trade) {
  g.save();
  g.translate(23, 20);
  beam(-35, -73, 70, 9, wood, gold);
  for (let i = 0; i < 7; i++) {
    const x = i * 10 - 35;
    const color = i % 2 ? '#f4dbab' : trade.coat;
    slope([x * 0.9, -70, (x + 10) * 0.9, -70, x + 10, -54, x + 10, -49, x + 5, -46, x, -49, x, -54], color, ink, 1.5);
    ray(x + 1, -54, x + 9, -54, i % 2 ? gold : trade.color, 2);
  }
  for (const s of [-33, 33]) gem(s, -70, 5, gold, shine);
  g.restore();
}
// Residents and their door pennants identify occupied houses without drawing through the roof.
function villager(c) {
  const h = houseAt(c.k);
  if (!h || h.problem) return;
  const pose = residentPose(h, state.time, collides);
  const dy = terrainZ(pose.x, pose.y);
  const at = tile(h.door);
  const d = Math.hypot(pose.x - player.x, pose.y - player.y);
  g.save();
  g.translate(at.x - 23, at.y - terrainZ(at.x, at.y) - 20);
  const color = h.trade.color;
  if (!at.roof && tile(at.k - ROW)?.roof && !tile(at.k + ROW)?.roof) canopy(h.trade);
  const wave = Math.sin(state.time * 2.7 + c.x) * 2;
  slope([-7, -20, 7, -20, 7, 4 + wave, 0, 11 + wave, -7, 4 + wave], h.trade.coat);
  ray(-8, -20, 8, -20, gold, 3);
  gem(0, -7, 4, color, shine);
  g.restore();
  // The house is opaque from a distance. The existing roof cutaway reveals the person inside.
  if (d > 134 && tile(keyAt(pose.x, pose.y))?.roof) return;
  g.save();
  g.translate(0, -dy);
  drawResident(pose);
  if (d < 235) {
    g.font = 'bold 13px sans-serif';
    g.textAlign = 'center';
    const caption = h.name + ' · ' + h.trade.job;
    const width = g.measureText(caption).width + 16;
    const top = pose.y - 80;
    rect(pose.x - width / 2, top, width, 21, '#101325eb', 1);
    ray(pose.x - width / 2 + 1, top, pose.x + width / 2 - 1, top, color, 1.7);
    g.fillStyle = color;
    g.fillText(caption, pose.x, top + 15);
  }
  g.restore();
}
const visible = [];
function roofPiece(c) {
  upright(c, c.roof);
  if (c.prop === 'bed') {
    const h = houseAt(c.k);
    if (h && !h.problem) chimney(c, h.trade);
  }
}
// On the mainland, sort fixtures among the surrounding trees and buildings. Other layers have their own passes.
export function drawWorks(lights, lamps = true, add) {
  visible.length = 0;
  eachTile(cam.x - 80, cam.y - 110, W + 160, H + 520, (c) => visible.push(c));
  if (!visible.length) return;
  visible.sort((a, b) => a.k - b.k);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  for (const c of visible) geology(c);
  for (const c of visible) {
    if (!c.prop) continue;
    if (add) add(c.y, upright, c);
    else upright(c);
    if (['torch', 'fire', 'anvil', 'ladder', 'window', 'bell'].includes(c.prop)) {
      if (lights) lights.push([c.x, c.y - terrainZ(c.x, c.y) - 24, c.prop === 'torch' ? 236 : 172]);
      else if (lamps) addLamp(c.x, c.y - terrainZ(c.x, c.y) - 20);
    }
  }
  for (const c of visible)
    if (c.roof) {
      if (add) add(c.y + 1, roofPiece, c);
      else roofPiece(c);
    }
  for (const c of visible)
    if (c.prop === 'bed') {
      const h = houseAt(c.k);
      if (!h || h.problem) continue;
      if (add) add(Math.max(c.y, midY(h.door)) + 2, villager, c);
      else villager(c);
    }
  g.restore();
}
// Tool silhouettes double as the animated strike seen by nearby party members.
function tool(op) {
  ray(-14, 16, 8, -12, ink, 7);
  ray(-14, 16, 8, -12, '#e9a158', 4);
  if (op === 'axe') {
    slope([-8, -20, 13, -11, 19, 1, 10, 8, 2, -3, -12, -7], iron);
    slope([-8, -20, -12, -7, -19, -6, -15, -22], silver, ink, 1.4);
  } else if (op === 'pick') {
    slope([-17, -20, 0, -19, 16, -7, 21, 12, 8, -3, -3, -13], silver);
    ray(-5, -16, 12, -5, iron, 2);
  } else if (op === 'rake') {
    for (let i = 0; i < 4; i++) ray(-8 + 6 * i, -12 + 4 * i, -14 + 6 * i, -4 + 4 * i, silver, 3);
    ray(-10, -14, 13, 1, gold, 5);
  } else if (op === 'fill') {
    slope([-4, -16, 10, -23, 21, -23, 19, -7, 11, 0], silver);
    ray(2, -10, 14, -18, iron, 2);
  } else {
    g.save();
    g.rotate(0.65);
    beam(-13, -18, 26, 14, op === 'upgrade' ? '#3dbfc9' : iron, silver);
    gem(0, -11, 4, gold);
    g.restore();
  }
  gem(6, -10, 3, gold);
}
export function planIcon(canvas, op, slot) {
  const context = canvas.getContext('2d');
  onSurface(context, () => {
    g.save();
    g.scale(2, 2);
    g.lineJoin = g.lineCap = 'round';
    g.translate(24, 24);
    const s = slot ? 0.59 : 0.95;
    g.scale(s, s);
    if (slot === 'kit') {
      g.translate(0, 22);
      cottageIcon(op === 'lodge');
    } else if (slot === 'base') floor(op);
    else if (slot === 'prop') {
      if (op === 'bell') g.scale(0.76, 0.76);
      g.translate(0, op === 'ladder' ? 3 : op === 'bell' ? 44 : op === 'coffer' ? 16 : 22);
      prop(op);
    } else if (slot === 'roof') {
      g.translate(0, 55);
      roof(op);
    } else tool(op);
    g.restore();
  });
}
export function ghost(k, op, slot) {
  g.save();
  g.globalAlpha *= 0.66;
  const x = midX(k),
    y = midY(k);
  if (slot === 'base') {
    g.translate(x, y - terrainZ(x, y));
    floor(op);
  } else if (slot) upright({ x, y, k }, op);
  g.restore();
}
const strikes = [];
export function workImpact(e) {
  strikes.push({ ...e, start: state.time });
}
export function showWork() {
  for (let i = strikes.length - 1; i >= 0; i--) {
    const s = strikes[i],
      t = (state.time - s.start) / 0.72;
    if (t > 1 || t < 0) {
      strikes.splice(i, 1);
      continue;
    }
    const { x, y } = s,
      py = y - terrainZ(x, y);
    if (x < cam.x - 350 || x > cam.x + W + 350 || py < cam.y - 350 || py > cam.y + H + 350) continue;
    g.save();
    g.translate(x, py);
    const a = slotById(s.pid)?.avatar;
    if (t < 0.37 && a) {
      const side = x < a.x ? -1 : 1;
      g.save();
      if (s.op === 'axe' || s.op === 'pick') {
        const dy = a.y - terrainZ(a.x, a.y) - py - 30;
        const swing = Math.min(1, t / 0.25);
        g.translate((a.x - x + side * 24) * (1 - swing) - side * 10, dy * (1 - swing));
        g.scale(side, 1);
        g.strokeStyle = s.op === 'pick' ? '#96eaffaa' : '#ffe5a8aa';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 29, -2.2, -2.2 + swing * 2.3);
        g.stroke();
      } else g.scale(side, 1);
      g.translate(-14, -16 - Math.cos(t * 2.7 * Math.PI) * 8);
      g.rotate(-1 + 2.1 * Math.sin(t * 9));
      tool(s.op);
      g.restore();
    }
    if (s.label) {
      g.globalAlpha *= Math.min(1, (1 - t) * 3);
      g.font = 'bold 14px Georgia';
      g.textAlign = 'center';
      g.lineWidth = 3;
      g.strokeStyle = ink;
      g.fillStyle = shine;
      // Keep an edge-of-screen harvest readable without pulling distant work into view.
      const limit = W - 16;
      const half = Math.min(limit, g.measureText(s.label).width) / 2;
      const dx = Math.max(cam.x + 8 + half, Math.min(x, cam.x + W - 8 - half)) - x;
      const dy = Math.max(cam.y + 18 - py, -49 - t * 49);
      if (x >= cam.x && x <= cam.x + W && py >= cam.y && py <= cam.y + H + 90) {
        g.strokeText(s.label, dx, dy, limit);
        g.fillText(s.label, dx, dy, limit);
      }
    }
    g.restore();
  }
}
