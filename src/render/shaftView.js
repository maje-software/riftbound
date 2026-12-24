// A side view through the rock. Shelf positions are the same numbers used by landing and takeoff.
import { hash2 as rand, terrainSmooth as smooth } from '../core/math.js';
import { player, state, slots, localSlot } from '../core/state.js';
import { liftOf } from '../world/air.js';
import { shelves, PIT_DEPTH, shaftRoof as roof, lowerReveal as lower, solidSection } from '../world/shafts.js';
import { ctx, cam, canvas, liveCanvas, W, H, onSurface } from './canvas.js';
import { encounterArt } from './encounterArt.js';
import { drawMember } from './actors.js';
import { still } from './battlePaint.js';
import { light } from './gradients.js';
import { plane, spot, stroke, gem, tint } from './travertine.js';

const ink = '#0a0b20',
  gold = '#ffcf77',
  white = '#fff2bf';
const { sin, cos } = Math;
const palettes = [
  ['#73ffe0', '#249795', '#184a56', '#689576', '#c9db7b', '#366052'],
  ['#ff9569', '#db6446', '#633046', '#b56d63', '#ffce75', '#6a3344'],
  ['#9eddff', '#657de8', '#333769', '#7598b6', '#cffaff', '#354568'],
  ['#f4a2ff', '#a663d9', '#46265d', '#9764a3', '#ffbcac', '#592e62'],
];
function colours(name) {
  if (/Millstone|Lantern Rest|Hollowroot/.test(name)) return palettes[0];
  if (/Smoking|Coalsong/.test(name)) return palettes[1];
  if (/Blue|Winter|Singing/.test(name)) return palettes[2];
  return palettes[3];
}
function crystal(g, x, y, h, slant, p) {
  const [lit, body, shade] = p,
    w = h * 0.23;
  g.save();
  g.translate(x, y);
  g.rotate(slant);
  plane(g, ink, -w - 2, 0, -w, -h * 0.64, 0, -h - 3, w + 1, -h * 0.69, w + 2, 0);
  plane(g, body, -w, 0, -w * 0.8, -h * 0.61, 0, -h, w * 0.88, -h * 0.64, w, 0);
  plane(g, lit, -w * 0.8, -h * 0.61, 0, -h, w * 0.88, -h * 0.64, 0, -h * 0.56);
  plane(g, shade, 0, -h * 0.56, w * 0.88, -h * 0.64, w, 0, -w * 0.4, 0);
  stroke(g, 1.4, '#edffff', -w * 0.84, -h * 0.2, -w * 0.75, -h * 0.6, 0, -h + 0.5);
  gem(g, 0, -h * 0.48, h * 0.047, h * 0.14, lit);
  g.restore();
}
function mushroom(g, x, y, r, p) {
  stroke(g, 4, ink, x, y, x + 2, y - r);
  stroke(g, 2.2, p[0], x, y, x + 2, y - r);
  spot(g, x + 2, y - r, r * 0.85, r * 0.27, p[0]);
  plane(g, p[1], x - r * 0.85 + 2, y - r, x - r * 0.32 + 2, y - r * 1.45, x + r * 0.19 + 2, y - r * 1.6, x + r * 0.85 + 2, y - r);
  spot(g, x, y - r * 1.31, r * 0.12, r * 0.08, white);
}
// Overlapping wedges make the fractured underside. The light strip is the contact surface.
function ledge(p, id) {
  const g = ctx;
  const [, mid, shade, turf, tip, moss] = p;
  const n = 22,
    r = (i) => rand(i, 113 * id);
  for (let i = 0; i < n; i++) {
    const x = i * 27,
      y = 16 + 5 * r(i),
      a = x + 14 + r(i + 74) * 17,
      b = 45 + 68 * r(i + 42) + (i === 0 ? -17 : 0);
    plane(g, ink, x - 6, 0, x + 35, 0, x + 27, 45, a, b, x, 39);
    plane(g, i % 2 ? '#38314c' : '#343551', x - 4, 0, x + 33, 0, x + 25, 40, a, b - 6, x + 2, 34);
    plane(g, '#514761', x + 1, y, x + 22, y + 1, x + 7, 32, a, b - 7);
    plane(g, '#1d1c39', x + 7, 32, x + 25, 40, a, b - 6);
    plane(g, '#807289', x - 2, 8, x + 24, 9, x + 3, 21);
    if (r(i + 30) > 0.6) {
      const len = 22 + 87 * r(i + 14);
      stroke(g, 2.7, ink, x + 5, 12, x + 2, 31, x + 7, 54, x + 6, 32 + len);
      for (let j = 0; j < 6; j++) {
        const v = 33 + j * len * 0.16;
        plane(g, j % 2 ? mid : moss, x + 6, v, x - 1, v + 2, x + 2, v + 12);
      }
      gem(g, x + 6, 33 + len, 2.4, 6, p[0]);
    }
    if (i > 0 && r(100 + i) > 0.62) {
      plane(g, shade, x - 4, -8, x - 9, -18, x + 7, -33, x + 25, -32, x + 38, -11);
      plane(g, '#726078', x - 7, -18, x + 7, -33, x + 24, -32, x + 13, -24);
    }
  }
  plane(g, ink, -3, 3, 6, -16, 600, -16, 600, 16, 12, 20);
  plane(g, moss, -1, 2, 6, -15, 598, -15, 598, 11, 11, 17);
  plane(g, turf, 1, 1, 9, -13, 597, -13, 598, 4, 8, 8);
  for (let i = 0; i < 99; i++) {
    const x = 5 + i * 6;
    const w = 5 + r(i + 167) * 18,
      h = 6 + r(i + 300) * 14;
    plane(g, i % 2 ? moss : turf, x, 4, x + w, 4, x + 4, h);
    plane(g, i % 3 ? moss : tip, x, -11, x - 4, -8 - h * 0.7, x + 4, -14, x + 7, -14 - h * 0.48, x + 8, -10);
    if (i % 3 === 1) spot(g, x, -r(i + 92) * 8, 2, 0.8, tip);
  }
  stroke(g, 3, ink, 0, 2, 8, 5, 593, 5);
  stroke(g, 2, gold, 1, 1, 10, 3, 593, 3);
  stroke(g, 2, white, 1, 1, 9, -11, 39, -11);
  for (const x of [32, 110, 175, 253, 340]) {
    const v = r(257 + x);
    if (v < 0.4) {
      mushroom(g, x, -9, 14, p);
      mushroom(g, x + 13, -8, 8, p);
    } else {
      const size = 26 + v * 25;
      crystal(g, x, -9, size, -0.16, p);
      crystal(g, x + 9, -8, size * 0.65, 0.45, p);
      crystal(g, x - 14, -9, size * 0.47, -0.5, p);
    }
  }
  // Small gold markers on every lip distinguish a landing from distant silhouettes.
  gem(g, 15, 13, 10, 13, ink);
  gem(g, 15, 13, 7, 10, gold);
  gem(g, 15, 13, 4, 6, shade);
  gem(g, 15, 12, 2, 3, white);
}
function shelf(g, d, p, theme, time) {
  const x = p.side * p.edge,
    y = p.z;
  g.save();
  g.translate(x, y);
  g.scale(p.side, 1);
  still('lip ' + p.id + ' ' + theme[0], 1250, 315, 88, () => ledge(theme, p.id));
  light(g, 32, -29, 72, theme[0] + '62');
  light(g, 15, 12, 40, '#ffc85260');
  for (let i = 0; i < 8; i++) {
    const f = (i * 0.351 + time * 0.48) % 1;
    spot(g, 8 + rand(i, p.id) * 165 + cos(f * 6 + i) * 11, -10 - f * 62, 1.4, 1.7, i % 2 ? white : theme[0]);
  }
  if (d.sealed && p.id === 1) {
    const u = p.x * p.side - p.edge + 66;
    const claimed = localSlot.progress.highCaches?.includes(d.name);
    if (!claimed) light(g, u, -20, 84, '#ffba6fa8');
    plane(g, ink, u - 20, 0, u - 22, -24, u - 14, -33, u + 14, -33, u + 22, -24, u + 20, 0);
    plane(g, '#9c4e39', u - 17, -3, u - 19, -21, u - 12, -30, u + 12, -30, u + 19, -21, u + 17, -3);
    for (const k of [-11, 11]) stroke(g, 3, gold, u + k, -30, u + k, -3);
    stroke(g, 3, gold, u - 20, -18, u + 20, -18);
    if (claimed) {
      plane(g, ink, u - 20, -18, u - 25, -40, u + 19, -40, u + 20, -18);
      stroke(g, 3, gold, u - 21, -19, u - 25, -40, u + 19, -40, u + 20, -19);
      stroke(g, 2, '#ac6451', u - 22, -36, u + 16, -36);
      const opened = d.stand === 1 ? Math.max(0, d.wait) * 7 : 0;
      if (opened) light(g, u, -20, opened * 153, '#fffaccdf');
    } else {
      gem(g, u, -17, 6, 9, gold);
      gem(g, u, -17, 3, 5, ink);
    }
  }
  g.restore();
}
function towers(g, p, shift, t) {
  // A drowned city in the distance. The spires and windows drift more slowly than the near wall.
  for (let i = -8; i <= 8; i++) {
    const x = i * 106 + rand(i, 13) * 60,
      y = 260 + rand(i, 42) * 480 - shift;
    const w = 19 + rand(i, 38) * 31;
    plane(g, '#101e34', x - w, 1900, x - w, y + 8, x - 9, y - 23, x, y - 82, x + 9, y - 23, x + w, y + 8, x + w, 1900);
    plane(g, '#162c42', x - w, y + 8, x - 9, y - 23, x, y - 82, x - 4, y - 4, x - w, 1900);
    stroke(g, 3, '#19374a', x - w - 6, y + 9, x + w + 6, y + 9);
    for (let j = 0; j < 5; j++)
      for (const side of [-1, 1]) {
        const u = x + side * w * 0.42,
          v = y + 24 + j * 36;
        const on = rand(i * 13 + side, j + 31) > 0.58;
        plane(g, on ? '#f2ac71' : '#0a152c', u - 3, v + 12, u - 3, v, u, v - 6, u + 3, v, u + 3, v + 12);
        if (on) light(g, u, v + 3, 12 + 2 * sin(t + j), '#ffb84f60');
      }
  }
}
function depths(g, d, p, t, w, h, cx, cy) {
  g.save();
  g.translate(-cx * 0.24, -cy * 0.19);
  const space = tint(g, 0, -h, 0, h + 400, '#071222', '#0e3149', p[2], '#10162c');
  g.fillStyle = space;
  g.fillRect(-w - 600, -h - 400, 2 * w + 1200, 2 * h + 1500);
  light(g, 0, 112, 535, p[1] + '76', 1.84);
  for (let j = -18; j <= 18; j++) {
    const x = j * 62 + rand(j, 10) * 72,
      y = -118 + rand(j, 21) * 350;
    const w = 15 + rand(j, 52) * 118;
    plane(g, '#070e23a0', x - w, -h, x + w, -h, x + w * 0.44, y - 63, x, y, x - w * 0.64, y - 38);
    const z = 225 + rand(j, 35) * 669 - cy * 0.46;
    plane(g, '#142237ae', x - w, 1900, x - w * 0.79, z + 91, x - 13, z + 2, x + 4, z, x + w, z + 215, x + w, 1900);
  }
  for (let i = -7; i < 8; i++) {
    const x = i * 118 + rand(i, 37) * 59;
    const w = 14 + rand(i, 4) * 56;
    plane(g, '#b8fff90b', x, -h, x + w, -h, x - 146, 2000, x - w * 3, 2000);
  }
  light(g, 0, 436, 640, p[1] + '65', 0.63);
  towers(g, p, cy * 0.1, t);
  g.restore();
}
function cliff(g, side, x, y, t, p) {
  g.save();
  g.translate(x, y);
  g.scale(side, 1);
  for (let i = 0; i < 17; i++) {
    const v = -675 + 165 * i;
    const u = rand(i, 3 + side) * 95;
    plane(g, '#090e21', u, v, 2600, v - 110, 2600, v + 270, u + 42, v + 220, u - 28, v + 118);
    plane(g, '#181d36', u, v, u + 144, v - 43, u + 119, v + 119, u - 27, v + 118);
    plane(g, '#282743', u - 24, v + 118, u + 58, v + 52, u + 49, v + 206);
    plane(g, '#32314e', u, v, u + 44, v - 13, u + 2, v + 95);
    plane(g, '#111427', u + 44, v + 95, u + 97, v + 16, u + 104, v + 193);
    if (i % 3 === 0) {
      const f = 1 - smooth(0, 0.14, Math.abs(sin(t * 0.77 + i * 5 + side)));
      spot(g, u + 76, v + 54, 60, 41, '#070b20');
      for (const k of [-1, 1]) {
        const xx = u + 76 + k * 14;
        light(g, xx, v + 56, 36, p[1] + '88');
        spot(g, xx, v + 55, 6, Math.max(0.1, (1 - f) * 3.8), p[0]);
        spot(g, xx, v + 55, 1.7, (1 - f) * 4.1, ink);
      }
    }
  }
  g.restore();
}
function falls(g, x, base, t, p) {
  const by = base - 810;
  for (let i = 0; i < 9; i++) {
    const u = x + i * 5;
    stroke(g, 6, i % 3 ? p[1] + '27' : p[0] + '1c', u, by, u, by + 2200);
    for (let j = 0; j < 5; j++) {
      const v = by + ((t * (190 + i * 12) + rand(j + 28, i) * 1950) % 1950);
      stroke(g, 1.3, p[0] + '65', u, v, u, v + 36 + rand(i, j) * 130);
    }
  }
}
function paint(g, d, cx, cy) {
  const p = colours(d.name),
    t = state.time,
    path = shelves(d);
  g.save();
  g.translate(W / 2, H / 2);
  depths(g, d, p, t, W, H, cx, cy);
  for (const k of [-1, 1]) {
    cliff(g, k, k * 366 - cx * 0.7, -cy * 0.76, t, p);
    falls(g, k * (k === 1 ? 270 : 352) - cx * 0.7, -cy * 0.83, t, p);
  }
  g.translate(-cx, -cy);
  encounterArt().gravemaw.section(g, d, cy, t);
  for (let i = 1; i < path.length; i++) {
    const s = path[i];
    if (Math.abs(cy - s.z) < H / 2 + 230) shelf(g, d, s, p, t);
  }
  encounterArt().gravemaw.ledges(g, d, cy, t);
  for (let i = 0; i < 102; i++) {
    const x = rand(i, 387) * 1230 - 615,
      y = ((((rand(i, 288) * 2250 - t * (12 + rand(43, i) * 23)) % 2250) + 2250) % 2250) - 385;
    if (Math.abs(x - cx) > W / 2 + 20 || Math.abs(y - cy) > H / 2 + 20) continue;
    const u = x + cos(t + i) * 13;
    const colour = i % 3 ? p[0] : white;
    light(g, u, y, 14, colour + '50');
    spot(g, u, y, 1.8, 2.2, colour);
    if (i % 4 === 2) for (const side of [-1, 1]) spot(g, u + 3 * side, y - 1, 1.6 + sin(i + t * 12), 2.7, colour);
  }
  // Heavy stalactites close to the lens frame the route.
  for (const side of [-1, 1]) {
    const x = cx + side * Math.max(442, W * 0.423);
    for (let i = 0; i < 12; i++) {
      const y = i * 180 - 360 - cy * 0.24,
        r = rand(i, side) * 130;
      plane(
        g,
        '#090b1aee',
        x + side * 57,
        y,
        x + side * (34 + r),
        y - 119,
        x + side * 2000,
        y,
        x + side * 2000,
        y + 300,
        x,
        y + 180,
      );
      plane(g, '#11142a', x + side * 57, y, x + side * (34 + r), y - 119, x + side * 89, y + 114);
    }
  }
  g.restore();
}
const top = (a) => a.y - a.z - liftOf(a) - a.dive.depth + 17;
let transition;
export function paintSection() {
  const d = player.dive,
    cy = cam.y + H / 2 - top(player),
    cx = cam.x + W / 2 - d.x;
  if (solidSection(d)) {
    ctx.save();
    ctx.translate(cam.x, cam.y);
    paint(ctx, d, cx, cy);
    ctx.restore();
  } else if (d.depth > 0) {
    const w = canvas.width,
      h = canvas.height;
    transition ??= liveCanvas(w, h);
    if (transition.width !== w) transition.width = w;
    if (transition.height !== h) transition.height = h;
    const g = transition.getContext('2d');
    g.setTransform(w / W, 0, 0, w / W, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.lineJoin = g.lineCap = 'round';
    onSurface(g, () => paint(g, d, cx, cy));
    const f = d.depth < roof ? smooth(6, roof, d.depth) : smooth(PIT_DEPTH, lower, d.depth);
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = tint(
      g,
      0,
      0,
      0,
      H,
      'rgba(0,0,0,' + Math.pow(f, d.depth < roof ? 2 : 0.58) + ')',
      'rgba(0,0,0,' + Math.pow(f, d.depth < roof ? 0.57 : 2) + ')',
    );
    g.fillRect(0, 0, W, H + 1);
    ctx.drawImage(transition, cam.x, cam.y, W, H);
  }
  for (const s of slots)
    if (s !== localSlot && s.avatar.dive?.name === d.name) {
      ctx.save();
      ctx.translate(0, top(player) - top(s.avatar));
      drawMember(s);
      ctx.restore();
    }
  drawMember(localSlot);
}
