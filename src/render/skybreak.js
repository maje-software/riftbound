// Skybreak Isle. Paint the low road first, then queue elevated shelves and the stone span beside the actors they can hide.
import { project } from '../core/projection.js';
import { hash2 as n } from '../core/math.js';
import { localSlot, state } from '../core/state.js';
import { shore, causeway, surfaces, walls, isDeck } from '../world/elevation.js';
import { cam, W, H, ctx, stillCanvas } from './canvas.js';
import { curve, dashes } from './dashes.js';
import { linear, orb } from './gradients.js';
import { viewCache } from './viewCache.js';
import { tint, plane, stroke, box, spot, pebble, grass, gem, heather, pave, star, chevron, bluff } from './travertine.js';

const { PI, sin, cos } = Math;
const seen = (x, y, w, h, pad = 160) => x + w + pad > cam.x && y + h + pad > cam.y && x - pad < cam.x + W && y - pad < cam.y + H;
const visible = () => seen(causeway.x, 38400, 3700, 3160, 300);
const sheets = new Map();
const solids = [...surfaces, ...walls],
  deck = surfaces.find((s) => isDeck(s.id)),
  beach = [...shore, shore[0]];
// The low road: the way down from the causeway, and its branch to the east.
const ROAD = [
  [
    [68060, 38710],
    [68000, 38950],
    [68060, 39050],
    [68060, 39360],
    [68060, 39770],
    [68110, 40220],
    [68060, 40550],
    [68025, 40800],
    [67640, 40815],
    [67570, 40560],
  ],
  [
    [68080, 40130],
    [68240, 40130],
    [68460, 40225],
    [68545, 40030],
  ],
];
function bake(key, w, h, painter, pad = 0) {
  let canvas = sheets.get(key);
  if (!canvas) {
    canvas = stillCanvas(Math.ceil(w + pad * 2), Math.ceil(h + pad * 2));
    const g = canvas.getContext('2d');
    g.translate(pad, pad);
    g.lineJoin = g.lineCap = 'round';
    painter(g);
    if (key.id || key === 'rail') canvas.dataset.relief = key.id || key;
    sheets.set(key, canvas);
  }
  return canvas;
}
function surf(g, path, size, color) {
  g.strokeStyle = color;
  g.lineWidth = size;
  g.stroke(path);
}
let lines; // the shore, the low road and its broken centre line
function outline() {
  const rim = new Path2D(),
    road = new Path2D(),
    marks = new Path2D();
  for (const [x, y] of shore) rim.lineTo(x, y);
  rim.closePath();
  for (const way of ROAD) {
    const points = [way[0]];
    road.moveTo(...way[0]);
    for (let i = 1; i < way.length; i += 3) {
      road.bezierCurveTo(...way[i], ...way[i + 1], ...way[i + 2]);
      points.push(...curve(way[i - 1], way[i], way[i + 1], way[i + 2], 32).slice(1));
    }
    dashes(points, [19, 14, 10, 18], 0, marks); // no setLineDash: see render/dashes.js
  }
  return { rim, road, marks };
}
// Large soft patches of sunlight, shallow water and shade.
const PATCHES = ['#ffe57150', '#63afbc4e', '#1428418a'].map((colour) => [
  [0, colour],
  [1, '#2c395300'],
]);
const standing = viewCache(); // the land, for as long as the camera rests
function island(g) {
  const { rim } = (lines ??= outline());
  g.save();
  g.lineJoin = 'round';
  surf(g, rim, 400, '#1b4f676e');
  surf(g, rim, 268, '#196477');
  surf(g, rim, 184, '#1e8590');
  surf(g, rim, 124, '#51b2ae');
  g.save();
  g.globalAlpha = 0.7 + 0.22 * sin(state.time * 1.48);
  surf(g, dashes(beach, [24, 7, 3, 10], -state.time * 13), 93 + 12 * sin(state.time * 1.5), '#eaffde');
  g.restore();
  g.restore();
  standing(g, 'land', land);
}
// Everything above the surf stands still.
function land(g) {
  const { rim, road, marks } = lines;
  g.save();
  g.lineJoin = 'round';
  surf(g, rim, 68, '#b8eac3');
  surf(g, rim, 34, '#92735a');
  surf(g, rim, 24, '#f9df98');
  g.fillStyle = linear(66770, 38710, 68000, 41550, '#427964', '#648857', '#487761', '#39705f', '#4f8c76');
  g.fill(rim);
  g.clip(rim);
  surf(g, rim, 95, '#c69660');
  surf(g, rim, 66, '#e5c082');
  surf(g, rim, 23, '#fbe5a4');
  for (let i = 0; i < 160; i++) {
    const x = 66700 + n(i, 444) * 2750,
      y = 38400 + n(i, 94) * 3230,
      r = n(i, 321) * 205 + 60;
    if (!seen(x, y, 0, 0, r)) continue;
    orb(g, x, y, r, PATCHES[i % 3]);
  }
  g.fillStyle = heather(g);
  g.fill(rim);
  // Weathered compass paving in the low cloister.
  if (seen(68290, 40635, 320, 250)) {
    g.save();
    g.translate(68450, 40760);
    g.scale(1, 0.78);
    g.globalAlpha *= 0.53;
    for (const [r, c] of [
      [141, '#233641'],
      [137, '#f0ba72'],
      [134, '#817158'],
      [114, '#2f3941'],
      [108, '#dfb16e'],
    ])
      spot(g, 0, 0, r, r, c);
    for (let i = 0; i < 24; i++) {
      g.rotate(PI / 12);
      gem(g, 0, -124, i % 3 ? 5 : 10, i % 3 ? 5 : 9, '#174a52');
    }
    star(g, 0, 0, 105);
    box(g, -145, -144, 290, 288, heather(g));
    g.restore();
  }
  surf(g, road, 114, '#27373d33');
  surf(g, road, 101, '#508d79');
  surf(g, road, 85, '#8bab80');
  g.lineCap = 'round';
  surf(g, marks, 39, '#efeaca3b');
  // The intermittent turquoise paving identifies the low route from a distance.
  for (let j = 0; j < 40; j++) {
    const y = 38730 + j * 46,
      q = y < 39360 ? (y - 38710) / 650 : (y - 39360) / 1190;
    const x = 68060 + (y < 39360 ? -180 * (1 - q) : 150 * q) * q * (1 - q);
    if (!seen(x, y, 0, 0)) continue;
    gem(g, x, y, 17, 10, '#376c67');
    gem(g, x, y - 2, 15, 8, '#c9dbab');
    gem(g, x, y - 2, 8, 5, '#2b7d7b');
  }
  for (const s of solids) {
    if (!seen(s.x, s.y, s.w, s.h)) continue;
    const a = s.x,
      b = s.y + s.h,
      d = s.height ?? s.z;
    if (s === deck) {
      box(g, a, s.y - 28, s.w, s.h + 54, linear(0, s.y - 28, 0, b + 26, '#15132800', '#1116269f', '#0d1829b9', '#16203400'));
    } else {
      const r = Math.min(46, d * 0.51);
      plane(
        g,
        '#1a253b45',
        a,
        s.y,
        a + s.w,
        s.y,
        a + s.w + r,
        s.y + r * 0.52,
        a + s.w + r,
        b + r * 0.65,
        a + r,
        b + r * 0.65,
        a,
        b,
      );
      box(g, a, b - 2, s.w, r * 0.59, linear(0, b, 0, b + r * 0.59, '#22203473', '#16192d00'));
    }
  }
  g.restore();
}

function causewayStone(g) {
  const { w, h } = causeway;
  box(g, 0, -5, w, h + 20, '#1b2236');
  box(g, 0, h, w, 12, '#654556');
  for (let i = 0; i < w; i += 42) box(g, i, h, 36, 9, '#915f56');
  pave(g, w, h, 112, 'warm');
  for (const y of [0, h - 17]) {
    box(g, 0, y, w, 17, '#33283b');
    for (let i = 0; i < w; i += 52) {
      box(g, i + 1, y + 1, 49, 12, '#755868');
      box(g, i + 1, y + 1, 49, 8, '#c99b6a');
      box(g, i + 1, y + 1, 49, 2, '#ffe196');
    }
    box(g, 0, y ? y - 6 : y + 18, w, 5, '#183d49');
    for (let i = 43; i < w; i += 80) gem(g, i, y ? y - 4 : y + 20, 10, 6, '#ffc568');
  }
  for (let i = 110; i < w - 40; i += 320) {
    box(g, i - 8, 26, 16, h - 52, '#624652');
    box(g, i - 6, 26, 12, h - 52, '#173748');
    star(g, i, h / 2, 37);
    for (let d = 51; d <= 69; d += 18) chevron(g, i + d, h / 2, -PI / 2, '#ffdf84');
  }
}

export function drawSkybreak() {
  if (!visible()) return;
  if (seen(66800, 38500, 2450, 3000, 220)) island(ctx);
  const { x, y, w, h } = causeway;
  if (seen(x, y, w, h)) ctx.drawImage(bake(causeway, w, h, causewayStone, 16), x - 16, y - 16);
}
export function skybreakObjects(add) {
  if (!visible()) return;
  for (const s of solids) {
    if (!seen(s.x, s.y, s.w, s.h, 230)) continue;
    if (isDeck(s.id)) {
      add(s.y + s.h, paint, s);
      add(s.y + s.h + 1, paintRail, s);
    } else if (s.height) add(s.y + s.h, paint, s);
    else add(s.y - 0.5, paint, s);
  }
  const c = causeway;
  for (let x = c.x + 16; x < c.x + c.w - 54; x += 161) {
    for (const y of [c.y + 5, c.y + c.h - 5])
      if (seen(x, y, 0, 0, 115)) add(y, beacon, { x, y, tall: (x - c.x - 16) % 483 === 0 });
  }
}
// An oval of translucent stone follows a player passing behind a northern edge or underneath the span.
// The visible portion above the player is still occluding scenery; the opposite deck stays fully opaque.
function place(bitmap, s, front) {
  const a = localSlot?.avatar,
    z = s.z + (s.height || 0),
    p = project(s.x, s.y, z);
  const x = p.x - 12,
    y = p.y - 12;
  const foot = a ? project(a.x, a.y, a.z) : null;
  if (
    !foot ||
    a.y >= front ||
    foot.x < x - 40 ||
    foot.x > x + bitmap.width + 40 ||
    foot.y < y - 12 ||
    foot.y > y + bitmap.height + 65 ||
    (isDeck(s.id) && a.z > 0)
  ) {
    ctx.drawImage(bitmap, x, y);
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 4, y - 4, bitmap.width + 8, bitmap.height + 8);
  ctx.ellipse(foot.x, foot.y - 12, 53, 53, 0, 0, 2 * PI);
  ctx.clip('evenodd');
  ctx.drawImage(bitmap, x, y);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(foot.x, foot.y - 12, 53, 53, 0, 0, 2 * PI);
  ctx.clip();
  ctx.globalAlpha *= isDeck(s.id) ? 0.12 : 0.19;
  ctx.drawImage(bitmap, x, y);
  ctx.restore();
}
function paintRail(s) {
  const a = bake('rail', s.w, s.h + s.z, (g) => parapet(g, s.w, s.h), 12);
  const player = localSlot?.avatar;
  ctx.save();
  if (player && isDeck(player.surfaceId)) ctx.globalAlpha *= 1 - Math.min(0.6, Math.max(0, (player.y - s.y - s.h + 64) / 65));
  place(a, s, s.y + s.h);
  ctx.restore();
}
function paint(s) {
  const a = bake(
    s,
    s.w,
    s.h + (s.height || s.z),
    (g) => {
      if (s.height) rampart(g, s);
      else if (s.kind === 'plateau') terrace(g, s);
      else if (s.kind === 'hill') slope(g, s);
      else if (s.kind === 'stairs') steps(g, s);
      else if (isDeck(s.id)) span(g, s);
      else slant(g, s);
    },
    12,
  );
  place(a, s, s.height || isDeck(s.id) ? s.y + s.h : s.y);
}
const BEACON = [
  [0, '#ffcd47bc'],
  [1, '#e3681500'],
];
function beacon({ x, y, tall }) {
  const g = ctx,
    t = state.time,
    u = y - (tall ? 40 : 21);
  spot(g, x + 4, y, 17, 5, '#13233188');
  box(g, x - 10, u, 20, y - u, '#322839');
  box(g, x - 8, u, 8, y - u - 2, '#754d41');
  box(g, x - 10, u + 4, 20, 3, '#bc8959');
  box(g, x - 11, u - 5, 22, 9, '#493d49');
  box(g, x - 10, u - 4, 20, 4, '#ffc779');
  if (!tall) return;
  orb(g, x, u - 14, 40, BEACON);
  box(g, x - 8, u - 26, 16, 22, '#321f34');
  box(g, x - 5, u - 24, 10, 17, '#ffce67');
  box(g, x - 4, u - 21 + sin(t * 6 + x), 5, 12, '#fff6b7');
  plane(g, '#20172d', x - 13, u - 24, x, u - 38, x + 13, u - 24);
  plane(g, '#489899', x - 11, u - 25, x, u - 36, x + 2, u - 25);
  gem(g, x, u - 38, 3, 5, '#ffca69');
}
function rampart(g, s) {
  const { w, h, height } = s,
    y = h + height;
  box(g, 0, h, w, height, tint(g, 0, h, 0, y, '#573743', '#372b39', '#181728'));
  const nx = Math.max(1, Math.round(w / 51)),
    ny = Math.max(2, Math.round(height / 19));
  const dy = height / ny,
    dx = w / nx;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx + (j % 2); i++) {
      const a = Math.max(0, dx * (i - (j % 2) * 0.5)),
        b = Math.min(w, dx * (i + 1 - (j % 2) * 0.5)),
        v = h + j * dy;
      box(g, a + 1, v, b - a - 2, dy - 1, ['#85575a', '#7e545c', '#694752', '#926054'][(i + 2 * j) % 4]);
      box(g, a + 2, v, b - a - 4, 3, '#ffc28056');
    }
  }
  box(g, 0, y - 11, w, 11, '#3c3143');
  box(g, 0, y - 11, w, 3, '#b8815d');
  box(g, 0, h, w, 4, '#674449');
  for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * dx;
    if ((i + nx) % 3 === 0 || nx === 1) {
      box(g, x - 11, h, 22, height - 12, '#402f3d');
      box(g, x - 8, h, 16, height - 12, '#26656a');
      gem(g, x, h + height * 0.34, 7, 13, '#ffc06f');
      gem(g, x, h + height * 0.34, 3, 7, '#17424e');
    } else {
      box(g, x - 3, h + height * 0.23, 7, height * 0.38, '#342032');
      box(g, x - 1, h + height * 0.58, 5, 2, '#dda475');
    }
  }
  box(g, 0, 0, w, h, '#2c2537');
  g.save();
  g.translate(3, 3);
  pave(g, w - 6, h - 6, s.x);
  g.restore();
  for (const x of [0, w - 4]) box(g, x, 0, 4, h, '#dfaa67');
  for (const v of [1, h - 4]) box(g, 1, v, w - 2, 3, '#ffcf86');
  if (h > 100) for (let v = 50; v < h - 30; v += 58) gem(g, w * 0.5, v, 9, 14, '#2a6462');
}

function terrace(g, s) {
  const { w, h, z } = s,
    east = s.id === 'east';
  bluff(g, 0, h, w, z, s.x);
  box(g, 0, 0, w, h, tint(g, 0, 0, w, h, east ? '#a0985b' : '#ad9954', '#b9b462', '#7c904e', '#92744a'));
  box(g, 0, 0, w, h, heather(g));
  // A line of gilded coping at impassable edges. Recess the keystones where a ramp meets this terrace.
  for (const v of [0, h]) {
    g.save();
    g.translate(0, v);
    if (!v) g.scale(1, -1);
    box(g, 0, -16, w, 19, '#513549');
    for (let i = 0; i < w; i += 30) {
      box(g, i + 1, -15, 28, 14, '#b87549');
      box(g, i + 1, -15, 28, 9, '#d6ac63');
      box(g, i + 1, -15, 28, 2, '#ffe6a4');
      if (!v && i % 90 === 0) grass(g, i + 12, -8, 13, i);
      if (v && i % 60 === 0) gem(g, i + 16, -6, 7, 6, '#693543');
    }
    g.restore();
  }
  for (const x of [0, w - 14]) {
    for (const [v, len] of [
      [0, 164],
      [327, h - 327],
    ]) {
      box(g, x, v, 14, len, '#68404a');
      for (let j = 0; j < len - 1; j += 32) {
        box(g, x + 2, v + j, 10, Math.min(len - j - 1, 30), '#e0a464');
        box(g, x + 2, v + j, 2, Math.min(len - j - 1, 30), '#ffed9a');
      }
    }
  }
  const gate = surfaces.find((o) => o.id === (east ? 'stairs' : 'hill'));
  const start = gate.x - s.x,
    mid = start + gate.w * 0.5;
  if (!east) {
    box(g, start, h - 25, gate.w, 30, tint(g, 0, h - 25, 0, h, '#939c4700', '#9baf5f', '#96b66b'));
    box(g, start, h - 7, gate.w, 8, '#96b66b');
  }
  const y = causeway.y + causeway.h * 0.5 - s.y;
  g.save();
  g.translate(mid - 59, y);
  pave(g, 118, h - y, s.x, 'warm');
  g.restore();
  g.save();
  g.translate(0, y - 67);
  pave(g, w, 134, s.y);
  g.restore();
  for (const v of [y - 68, y + 62]) {
    for (const [a, b] of [
      [0, mid - 60],
      [mid + 60, w],
    ]) {
      box(g, a, v, b - a, 7, '#3e4b49');
      box(g, a, v + 1, b - a, 2, '#ffda7a');
    }
  }
  for (const x of [mid - 62, mid + 56]) {
    box(g, x, y + 62, 7, h - y - 62, '#3e4b49');
    box(g, x + 1, y + 62, 2, h - y - 62, '#ffda7a');
  }
  star(g, mid, y, 64);
  for (let i = 0; i < 3; i++) chevron(g, mid, y + 110 + i * 32, 0, '#ffdb7e');
  for (let i = 0; i < 12; i++) {
    const x = 23 + n(s.x, i) * 24 + (i % 2) * (w - 70),
      v = h - 210 + n(s.y, i) * 182;
    pebble(g, x, v, 9 + n(i, 3) * 9, i);
    grass(g, x - 5, v + 3, 9, i);
  }
  for (const x of [27, w - 27]) for (const v of [31, h - 31]) star(g, x, v, 19);
}
function slope(g, s) {
  const { w, h, z } = s,
    d = h + z;
  box(g, 0, 0, w, d, tint(g, 0, 0, 0, d, '#96b66b', '#90aa5a', '#5e8b53', '#547943', '#618259'));
  for (let i = 0; i < 24; i++) {
    const v = (i * d) / 24,
      a = 14 * sin(i * 0.6);
    plane(g, '#d6ed6e20', 0, v, w * 0.35, v - 20, w - 1, v + a, w - 1, v + 10, w * 0.35, v - 6, 0, v + 24);
  }
  box(g, 0, 0, w, d, heather(g));
  for (const x of [0, w - 21]) {
    box(g, x, 0, 21, d, tint(g, 0, 0, 0, d, '#3b333e', '#432c3566'));
    for (let i = 0; i < 57; i++) {
      const v = ((i + n(i, x) * 0.8) * d) / 57;
      pebble(g, x + 4 + n(i, 8) * 12, v + 8, 7 + n(x, i) * 12, i);
      grass(g, x + 13, v, n(i, 5) * 10 + 5, i);
    }
  }
  const path = new Path2D();
  path.moveTo(w * 0.5, 0);
  path.bezierCurveTo(w * 0.65, d * 0.27, w * 0.27, d * 0.52, w * 0.5, d);
  surf(g, path, 112, '#f1c85d36');
  surf(g, path, 90, '#d9c8696c');
  for (let i = 0; i < 46; i++) {
    const t = i / 46,
      v = t * d + 14,
      a = w * (0.5 + t * (1 - t) * (0.45 - 1.14 * t));
    const x = a + 12 * n(i, 4) - 6,
      b = n(i, 63) * 10;
    plane(g, '#82705070', x - 22, v, x - 24 - b, v + 7, x + 21, v + 10, x + 24 + b, v);
    stroke(g, 2, '#ffe699ab', x - 22, v, x + 24 + b, v);
    if (i % 9 === 0) chevron(g, x, v + 6, PI, '#f4d075');
  }
}
function steps(g, s) {
  const { w, h, z } = s,
    rise = z / s.steps,
    tread = h / s.steps;
  const edge = 16;
  for (let k = 0; k <= s.steps; k++) {
    const top = Math.max(0, k - 0.5) * tread + k * rise;
    const len = k === s.steps || !k ? tread * 0.5 : tread;
    if (k) {
      box(g, 0, top - rise, w, rise + 1, tint(g, 0, top - rise, 0, top, '#752f35', '#332436'));
      for (const x of [18, w * 0.5 - 4, w - 26]) box(g, x, top - rise, 8, rise, '#d8974e');
    }
    g.save();
    g.translate(0, top);
    pave(g, w, len + 1, k + 271);
    g.restore();
    box(g, 0, top + len - 3, w, 3, '#ffdb8e');
    for (const x of [0, w - edge]) {
      box(g, x, top, edge, len, '#2a535b');
      box(g, x + 2, top, 2, len, '#f5b95e');
    }
    if (k % 3 === 1) chevron(g, w * 0.5, top + 10, PI, '#9bf0e2');
  }
}
function slant(g, s) {
  const { w, h, z } = s,
    east = s.axis === 'E',
    no = s.kind === 'scree';
  g.save();
  g.beginPath();
  g.moveTo(0, h + (east ? z : 0));
  g.lineTo(w, h + (east ? 0 : z));
  g.lineTo(w, h + z);
  g.lineTo(0, h + z);
  g.clip();
  bluff(g, 0, h, w, z, s.x);
  g.restore();
  g.save();
  g.transform(1, ((east ? -1 : 1) * z) / w, 0, 1, 0, east ? z : 0);
  g.beginPath();
  g.rect(0, 0, w, h);
  g.clip();
  if (east) {
    pave(g, w, h, 667);
    for (const v of [7, h - 24]) {
      box(g, 0, v, w, 18, '#4d3845');
      box(g, 0, v + 2, w, 11, '#205c60');
      for (let i = 18; i < w; i += 37) gem(g, i, v + 8, 10, 5, '#ffcd78');
    }
    for (let i = 39; i < w; i += 95) {
      gem(g, i, h * 0.5, 39, 47, '#f8cc7e');
      gem(g, i, h * 0.5, 37, 44, '#7b544b');
      gem(g, i, h * 0.5, 31, 37, '#274a52');
      for (const d of [-8, 9]) chevron(g, i + d, h * 0.5, -PI * 0.5);
    }
  } else {
    box(g, 0, 0, w, h, tint(g, 0, 0, w, 0, ...(no ? ['#783044', '#a2423e', '#4a3035'] : ['#b69049', '#bf7e44', '#79703c'])));
    for (let i = 0; i < (no ? 90 : 150); i++) {
      const x = 8 + n(i, 8) * (w - 16),
        y = 6 + n(i, 3) * (h - 12);
      pebble(g, x, y, (no ? 5 : 1) + n(i, 7) * (no ? 13 : 6), i);
    }
    if (no) {
      for (let i = 0; i < w - 13; i += 17) {
        const y = 65 + n(i, 27) * 63;
        plane(g, '#331d30', i, y, i + 11, y - 53, i + 24, y);
        plane(g, '#ff774d', i + 3, y - 8, i + 11, y - 48, i + 13, y - 22);
      }
      gem(g, w * 0.5, h * 0.5, 35, 44, '#fee3ad');
      gem(g, w * 0.5, h * 0.5, 31, 39, '#943734');
      for (const d of [-1, 1]) stroke(g, 6, '#ffdc91', w * 0.5 - 12, h * 0.5 - 13 * d, w * 0.5 + 12, h * 0.5 + 13 * d);
    } else {
      for (let i = 0; i < w; i += 24) {
        for (const v of [9, h - 10]) grass(g, i, v, 10, i);
        if (i % 48 === 0) chevron(g, i + 13, h * 0.5, PI * 0.5, '#ffe491');
      }
    }
  }
  g.restore();
}

// Stone vaults spring from the same central pier that interrupts the lower road.
function vault(g, x, y, w, h) {
  const a = x + w * 0.5,
    r = w * 0.5;
  g.save();
  g.translate(a, y);
  g.beginPath();
  g.moveTo(-r, -2);
  g.lineTo(r, -2);
  g.lineTo(r, h);
  g.ellipse(0, h, r, h - 19, 0, 0, PI, true);
  g.closePath();
  g.fillStyle = tint(g, 0, 0, 0, h, '#332232', '#714753', '#432936');
  g.fill();
  for (let j = 0; j < 15; j++) {
    const theta = (PI * (j + 0.5)) / 15;
    const pt = (p, k) => [cos(p) * (r + k * 4), h - sin(p) * (h - 19 + k * 26)];
    const left = theta - 0.106,
      right = theta + 0.106;
    plane(g, '#261e31', ...pt(left, 0), ...pt(right, 0), ...pt(right, 1), ...pt(left, 1));
    plane(
      g,
      j === 7 ? '#67bbab' : j % 2 ? '#af6c56' : '#d09563',
      ...pt(left, 0.14),
      ...pt(right - 0.014, 0.14),
      ...pt(right - 0.014, 0.93),
      ...pt(left, 0.93),
    );
    stroke(g, 2, '#efbc79', ...pt(left, 0.19), ...pt(right - 0.022, 0.19));
  }
  g.restore();
}
function span(g, s) {
  const { w, h, z } = s,
    pier = walls.find((o) => o.id === 'pier');
  const c = pier.x - s.x;
  const foot = pier.y + pier.h - (s.y + s.h - z);
  for (const [left, width] of [
    [0, c],
    [c + pier.w, w - c - pier.w],
  ])
    vault(g, left, h + 14, width, foot - 21);
  for (const [x, width] of [
    [0, 15],
    [c - 6, pier.w + 12],
    [w - 15, 15],
  ]) {
    spot(g, x + width / 2, h + foot + 1, width * 0.69, 6, '#10112875');
    if (width === 15) {
      box(g, x + 1, h + 18, 12, foot - 22, '#392433');
      box(g, x + 2, h + 18, 8, foot - 22, '#885255');
      box(g, x + 2, h + 18, 2, foot - 22, '#cb8864');
    }
    for (const y of [h + 16, h + foot - 10]) {
      box(g, x, y, width, 11, '#332033');
      box(g, x + 1, y + 1, width - 2, 7, '#855356');
      box(g, x + 1, y + 1, width - 2, 3, '#ffbd73');
    }
  }
  box(g, 0, 0, w, h + 17, '#1b2131');
  box(g, 0, h, w, 12, '#754c4d');
  box(g, 0, h + 12, w, 2, '#f7bf70');
  pave(g, w, h, 313, 'warm');
  for (const v of [h - 33, 23]) {
    box(g, 0, v, w, 9, '#3f3945');
    box(g, 0, v + 2, w, 4, '#1c575e');
    for (let x = 0; x < w; x += 29) gem(g, x, v + 4, 7, 5, '#f8bd69');
  }
  const cy = h * 0.5;
  box(g, 0, cy - 14, w, 28, '#543740');
  box(g, 0, cy - 12, w, 24, '#20615f');
  box(g, 0, cy - 2, w, 4, '#3faca2');
  for (let i = -2; i <= 2; i++) {
    const x = w * 0.5 + (i * w) / 5;
    if (!i) star(g, x, cy, 49);
    else {
      gem(g, x, cy, 34, 24, '#493346');
      gem(g, x, cy, 30, 21, '#f2ad5b');
      gem(g, x, cy, 25, 18, '#1d5259');
      gem(g, x, cy, 19, 8, '#70edd8');
    }
  }
  g.save();
  g.translate(0, 20);
  g.scale(1, 0.48);
  parapet(g, w, 0);
  g.restore();
}
function parapet(g, w, y) {
  const d = w / 8;
  box(g, 0, y - 14, w, 15, '#2f2030');
  box(g, 0, y - 15, w, 8, '#c88753');
  box(g, 0, y - 15, w, 3, '#ffdb8d');
  for (let i = 0; i <= 8; i++) {
    const x = 13 + ((w - 26) * i) / 8;
    box(g, x - 11, y - 31, 22, 38, '#2a2539');
    box(g, x - 7, y - 26, 14, 30, '#895950');
    box(g, x - 7, y - 26, 5, 30, '#bf7b54');
    box(g, x - 13, y - 36, 26, 11, '#432f3e');
    box(g, x - 12, y - 35, 24, 5, '#f6b766');
    gem(g, x, y - 14, 7, 10, '#22364b');
    gem(g, x, y - 14, 5, 7, '#6fe5df');
    if (i % 2 === 0) {
      gem(g, x, y - 45, 10, 17, '#352636');
      gem(g, x, y - 45, 8, 14, '#27a2ba');
      plane(g, '#bcffff', x - 7, y - 46, x, y - 58, x + 2, y - 46, x - 2, y - 36);
    }
    if (i < 8) gem(g, x + d * 0.45, y - 10, 11, 6, '#6a383c');
  }
}
