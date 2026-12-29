// The failed seals split the land and pull fragments of it skywards. Decorative only, before combat art.
import { OVERWORLD_WIDTH, SOUTHLANDS } from '../core/constants.js';
import { seeded, terrainHash } from '../core/math.js';
import { terrainSeed } from '../core/seed.js';
import { player, state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { isBreached } from '../world/breach.js';
import { landClear, inCity, onRoad } from '../world/city.js';
import { wildGround } from '../world/map.js';
import { regionAt } from '../world/regions.js';
import { atSea, onPeak } from '../world/relief.js';
import { strongholdAt } from '../world/strongholds.js';
import { vortex } from '../world/vortex.js';
import { W, H, cam, ctx, stillCanvas, zoom } from './canvas.js';
import { liftOf } from './depth.js';
import { glow, shade } from './landscape.js';
import { light } from './gradients.js';
import { shelf } from './pictures.js';
import { brush, scars } from './riftGrafts.js';

const { cos, sin, PI } = Math,
  ink = '#0d0b1c';
const pictures = shelf();
const habits = {
  plains: 'slab slab slab ribs ribs crown',
  forest: 'maw maw tuft tuft crown ribs',
  pale: 'ribs crown crown slab tuft ribs',
  shadow: 'crown maw ribs ribs maw slab',
  march: 'crown ribs slab ribs ribs tuft',
  abyss: 'ribs ribs maw crown crown slab',
  cinder: 'crown slab slab crown ribs crown',
  glass: 'slab crown crown slab crown slab',
  spore: 'maw tuft tuft maw tuft crown',
};

// Small chips of the rising land. The chipped lip casts a short shadow on the side face.
function splitRock(g, c, x, y, s, tilt) {
  const { path } = brush(g);
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(s, s);
  path('M-12 -6L-3 -11L10 -7L13 -2L6 7L-1 11L-9 5Z', c[1], ink, 1.9);
  path('M-12 -6L-3 -10L10 -7L4 -2L-4 0Z', c[3]);
  path('M-10 -5L-4 0L-3 6L-8 3Z', c[2]);
  path('M6 -2L11 -6L11 -3L6 4L2 6Z', c[2]);
  path('M-12 -6L-3 -11L5 -9L-4 -9Z', c[5]);
  g.restore();
}
// Long hairline branches split away from a jagged central fault. Sloped lips are darker on the south face.
function rupture(g, c, r, branch) {
  const { poly, oval } = brush(g);
  const steps = branch ? 6 : 13,
    len = branch ? 80 : 181;
  const lateral = branch ? 13 : 25;
  let lastX = 0,
    lastY = 0,
    lastW = 0;
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const x = len * (t - (branch ? 0 : 0.5)) * 2;
    const width = branch ? 3 * (1 - t) : (9 + 14 * r()) * Math.sin(PI * t);
    const y = (r() - 0.5) * lateral + sin(t * 11) * lateral * 0.68;
    if (j) {
      const ax = lastX,
        ay = lastY,
        aw = lastW,
        bx = x,
        by = y,
        bw = width;
      const strip = (f, h, fill) => poly(fill, ax, ay + aw * f, bx, by + bw * f, bx, by + bw * h, ax, ay + aw * h);
      strip(-1.58, 1.38, ink + 'a5');
      strip(-1.02, 0.92, ink);
      strip(-1.13, -0.43, c[2]);
      strip(-0.98, -0.55, c[1]);
      strip(-0.42, 0.38, c[4] + 'd6');
      strip(-0.12, 0.16, c[5]);
      strip(-0.06, 0.06, c[6]);
      if (!branch) {
        poly(c[3], ax, ay - aw * 0.95, bx, by - bw, bx - 8, by - bw * 0.6);
        poly(c[3], ax, ay + aw * 0.75, bx, by + bw * 0.81, bx - 11, by + bw * 1.42, ax + 3, ay + aw * 1.05);
        poly(c[4], ax, ay + aw * 0.75, bx, by + bw * 0.78, bx - 7, by + bw * 0.96);
        poly(ink + 'da', ax + 4, ay - aw, bx - 9, by - bw, ax + aw * 0.42, ay - aw * 0.21);
        oval(ax, ay, Math.max(1, aw * 0.18), Math.max(0.5, aw * 0.053), c[6]);
        if (j % 3 === 2) {
          g.save();
          g.translate(ax, ay);
          g.rotate((j % 2 ? 1 : -1) * (0.59 + r() * 0.88));
          rupture(g, c, r, true);
          g.restore();
        }
      }
    }
    lastX = x;
    lastY = y;
    lastW = width;
  }
}
function fault(kind, v) {
  const key = 'fault' + kind + v;
  return pictures.keep(key, () => {
    const sheet = stillCanvas(536, 412),
      g = sheet.getContext('2d'),
      r = seeded(8137 + v * 53489),
      c = scars[kind];
    g.translate(268, 206);
    const { oval, poly } = brush(g);
    light(g, 0, 0, 255, c[1] + 'f9', 0.58, 0.26);
    for (let j = 0; j < 82; j++) {
      const f = r() * 6.283,
        d = 0.24 + r() * 0.66,
        x = 191 * cos(f) * d,
        y = 119 * sin(f) * d;
      oval(x, y, 16 + 49 * r(), 7 + 25 * r(), c[1] + '42', r() * 0.45 - 0.22);
      if (j % 3 === 0) poly(c[2] + '67', x - 20, y, x + 15, y - 15, x + 40, y - 8, x + 35, y, x + 4, y + 7);
    }
    for (let j = 0; j < 95; j++) {
      const x = (r() - 0.5) * 352,
        y = (r() - 0.5) * 136,
        w = 1 + r() * 16;
      poly(c[j % 3 === 0 ? 3 : 1] + '81', x - w, y, x + 1, y - w * 0.39, x + w, y + 1, x, y + w * 0.28);
    }
    for (let j = 0; j < 21; j++) {
      const x = (r() - 0.5) * 337,
        y = (20 + r() * 63) * (r() < 0.5 ? 1 : -1);
      splitRock(g, c, x, y, 0.14 + r() * 0.69, x * 1.68);
    }
    light(g, 0, 0, 176, c[4] + '96', 0.47);
    rupture(g, c, r, false);
    for (let j = 0; j < 56; j++) {
      const x = (r() - 0.5) * 322,
        y = (22 + r() * 88) * (r() < 0.5 ? 1 : -1);
      const l = (r() + 0.4) * 10;
      for (let i = -1; i < 2; i++) {
        const h = l * (r() + 0.39);
        poly(c[j % 4 ? 2 : 4], x - 1.8, y, x + i * h * 0.65, y - h, x + 2, y);
        poly(c[j % 11 ? 3 : 5], x - 1, y - 1, x + i * h * 0.65, y - h, x - 2, y - 1);
      }
    }
    return sheet;
  });
}
// A wash of old ash, sampled at the same coordinates as the cracks. Keep the original tufts of grass readable.
function soil(kind) {
  return pictures.keep('soil' + kind, () => {
    const sheet = stillCanvas(382, 308),
      g = sheet.getContext('2d'),
      c = scars[kind],
      r = seeded(592);
    g.translate(191, 154);
    light(g, 0, 0, 190, c[0] + 'dd', 0.8, 0.23);
    for (let j = 0; j < 24; j++) {
      const x = (r() - 0.5) * 237,
        y = (r() - 0.5) * 158;
      light(g, x, y, 26 + r() * 44, c[j % 4 === 0 ? 3 : 1] + '77', 0.72);
    }
    return sheet;
  });
}
// A floating chip exposes the underside of the meadow. Tufts of grass still cling to its upper face.
function platform(g, c, r) {
  const { path, oval, poly } = brush(g);
  for (let i = 0; i < 6; i++) {
    const x = (r() - 0.5) * 77,
      y = 29 + r() * 49;
    path('M' + x + ' 0 q-15 35 -2 ' + y, null, c[2], 2);
    oval(x - 2, y, 1.2, 3, c[5]);
  }
  path('M-65 -8L-53 11L-42 15L-29 37L-21 30L-6 61L2 40L15 52L32 23L47 26L60 -9L26 -21L-30 -22Z', c[1], ink, 3);
  path('M-62 -8L-51 10L-39 14L-28 34L-24 17L-38 -2ZM-20 11L-7 54L-1 31L0 10L-8 4ZM8 24L15 48L26 11Z', c[2]);
  path('M-35 6L-29 20L-31 7ZM-14 19L-7 41L-8 12ZM30 2L25 30L38 12Z', c[3]);
  path('M-65 -9L-36 -27L22 -26L60 -9L52 1L10 12L4 8L-11 11L-43 6Z', c[2], ink, 2.8);
  path('M-64 -10L-36 -27L12 -24L36 -17L5 -19L-13 -7L-40 2ZM-27 2L20 -5L42 -10L46 -6L2 6Z', c[3]);
  path('M-57 -7L-43 3L-15 9L-39 7ZM3 6L58 -8L48 1L12 12Z', c[4]);
  path('M-61 -11L-36 -26L-7 -24L-36 -22L-56 -11Z M-19 6L-8 8L0 5L-7 10L-5 30L-11 10Z', c[5]);
  for (let i = 0; i < 49; i++) {
    const x = (r() - 0.5) * 86,
      y = r() * 15 - 18,
      h = r() * 14;
    poly(c[i % 4 ? 1 : 4], x - 3, y, x + 4, y - h, x + 1, y);
    if (i % 3 === 0) poly(c[5], x - 2, y - 1, x + 4, y - h, x, y - 1);
  }
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(sign, 1);
    g.translate(17, -14);
    g.rotate(0.3 + r() * 0.35);
    path('M-10 0L-8 -25L-1 -51L6 -40L9 -8L6 2Z', c[2], ink, 2);
    path('M-8 -24L-1 -49L2 -33L0 -11Z', c[5]);
    path('M0 -11L2 -33L5 -17Z', c[4]);
    path('M-5 -32L-1 -48L-1 -40Z', c[6]);
    g.restore();
  }
}
function teeth(g, c, r, form) {
  const { path, oval, poly } = brush(g);
  const crown = form === 'crown',
    maw = form === 'maw',
    tuft = form === 'tuft';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      g.save();
      g.scale(side, 1);
      g.translate(8 + i * 17, (3 - i) * 3);
      g.scale(0.9, (0.7 + r() * 0.47) * (tuft ? 0.67 : 1));
      g.rotate(tuft ? 0.28 * i - 0.1 : maw ? -0.18 + i * 0.21 : crown ? 0.1 * i - 0.05 : -0.12);
      const l = maw ? 0.7 + i * 0.19 : crown ? 1.47 - i * 0.29 : 1.23 - i * 0.2;
      g.scale(l, l);
      if (crown || tuft) {
        path('M-8 -3L-11 -31L0 -78L9 -60L11 -20L7 -4Z', c[2], ink, 2);
        path('M-10 -31L0 -76L2 -50L-5 -11Z', c[4]);
        path('M-8 -39L0 -76L-4 -30Z', c[5]);
        path('M3 -51L8 -58L9 -19L3 -13Z', c[3]);
        path('M-6 -49L-1 -69L-3 -48Z', c[6]);
      } else {
        path('M-7 -1Q1 -51 -26 -81Q23 -59 10 -4L-2 1Z', c[2], ink, 2.8);
        path('M-7 -1Q1 -51 -26 -81Q6 -59 3 -29Z', c[3]);
        path('M-23 -77Q2 -53 0 -38Q-4 -61 -23 -77Z', c[5]);
        path('M6 -49L12 -29L9 -8L2 -4Z', c[1]);
        if (maw) {
          path('M-5 -33L-17 -47L0 -42ZM0 -55L-14 -66L-1 -62Z', c[4], ink, 1.5);
          oval(1, -28, 2, 3.5, c[5]);
        }
      }
      g.restore();
    }
  }
  for (let j = 0; j < 18; j++) {
    const x = (r() - 0.5) * 131,
      y = r() * 8 + 12;
    splitRock(g, c, x, y, 0.16 + 0.35 * r(), j * 2.26);
    if (j % 3 === 0) poly(c[5], x - 2, y, x - 1, y - r() * 16, x + 1, y);
  }
}
function raised(kind, form) {
  return pictures.keep(kind + form, () => {
    const sheet = stillCanvas(340, 410),
      g = sheet.getContext('2d'),
      c = scars[kind],
      r = seeded(71464);
    g.translate(170, 273);
    g.scale(1.5, 1.5);
    if (form === 'slab') platform(g, c, r);
    else teeth(g, c, r, form);
    return sheet;
  });
}
const span = 358,
  stride = 282;
const fields = new Map();
let fieldSeed;
function formation(i, j) {
  if (fieldSeed !== terrainSeed) {
    fieldSeed = terrainSeed;
    fields.clear();
  }
  const key = i + 1024 * j;
  if (fields.has(key)) return fields.get(key);
  if (fields.size > 840) fields.clear();
  const rnd = seeded(terrainHash(i, j, terrainSeed + 3384) * 2147483647);
  const x = (i + 0.13 + rnd() * 0.74) * span,
    y = (j + 0.14 + rnd() * 0.72) * stride;
  const kind = regionAt(x, y).id;
  let spot = null;
  if (scars[kind] && !atSea(x, y) && !strongholdAt(x, y) && !inCity(x, y)) {
    const early = kind === 'plains' || kind === 'forest';
    const tilt = (rnd() - 0.5) * 1.31,
      scale = 0.62 + 0.54 * rnd(),
      salt = rnd(),
      phase = rnd() * 18;
    const open = landClear(x, y, 52) && wildGround(x, y, 44) && !onPeak(x, y, 39);
    const scar = open && salt < (early ? 0.72 : 0.57);
    const form = scar && rnd() < 0.63 && landClear(x, y, 93, true) ? habits[kind].split(' ')[Math.floor(6 * rnd())] : null;
    spot = { x, y, kind, tilt, scale, phase, scar, salt, trail: onRoad(x, y, 130), v: Math.floor(rnd() * 5), form };
  }
  fields.set(key, spot);
  return spot;
}
// Baked below the original blades of grass and carried with the same scroll cache.
export function brokenSoil(g, x, y, w, h) {
  if (y > SOUTHLANDS + 1340) return;
  const left = Math.max(0, Math.floor((x - 445) / span)),
    right = Math.min(Math.floor(OVERWORLD_WIDTH / span), Math.floor((x + w + 445) / span));
  const top = Math.max(0, Math.floor((y - 342) / stride)),
    bottom = Math.min(Math.floor((SOUTHLANDS + 910) / stride), Math.floor((y + h + 342) / stride));
  g.save();
  for (let j = top; j <= bottom; j++)
    for (let i = left; i <= right; i++) {
      const o = formation(i, j);
      if (!o) continue;
      g.globalAlpha = o.trail ? 0.263 : 0.49;
      g.drawImage(soil(o.kind), o.x - 445, o.y - 342, 890, 684);
    }
  g.restore();
}
const here = [];
function cracked(o) {
  const { kind, x, y, form, scale, tilt, salt, phase, v } = o;
  const c = scars[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (salt > 0.34 ? -1 : 1), scale);
  ctx.rotate(tilt);
  ctx.drawImage(fault(kind, v), -268, -206);
  ctx.restore();
  const t = state.time;
  glow(x, y, 71 * scale, c[5], 0.14 + 0.08 * sin(t * 1.81 + phase));
  if (!form) return;
  shade(x, y, 60 * scale, 16 * scale);
}
export function breachedEarth() {
  here.length = 0;
  if (!isBreached() || cam.y > SOUTHLANDS + 1100) return;
  const red = worldBloodAmount();
  if (red >= 1) return;
  const l = Math.max(0, Math.floor((cam.x - 505) / span)),
    r = Math.min(Math.floor(OVERWORLD_WIDTH / span), Math.floor((cam.x + W + 505) / span)),
    top = Math.max(0, Math.floor((cam.y - 420) / stride)),
    bottom = Math.min(Math.floor((SOUTHLANDS + 910) / stride), Math.floor((cam.y + H + 455) / stride));
  ctx.save();
  ctx.globalAlpha *= 1 - red;
  for (let j = top; j <= bottom; j++)
    for (let i = l; i <= r; i++) {
      const o = formation(i, j);
      if (!o?.scar) continue;
      const { x, y } = o;
      if (x < cam.x - 314 || x > cam.x + W + 314 || y < cam.y - 285 || y > cam.y + H + 319) continue;
      if (!vortex.ready || Math.hypot(x - vortex.x, y - vortex.y) > 798) here.push(o);
    }
  for (const o of here) cracked(o);
  ctx.restore();
}
// Fragments of the nine retaining seals are still turning above the lifted meadows.
function splinter(kind, c) {
  return pictures.keep('piece' + kind, () => {
    const piece = stillCanvas(56, 56);
    splitRock(piece.getContext('2d'), c, 28, 28, 2, 0);
    return piece;
  });
}
function halo(kind, c) {
  return pictures.keep('ring' + kind, () => {
    const pic = stillCanvas(224, 224),
      g = pic.getContext('2d');
    g.translate(112, 112);
    g.scale(2, 2);
    const { path, poly } = brush(g);
    for (let i = 0; i < 9; i++) {
      g.rotate((PI * 2) / 9);
      if (i === 2 || i === 5) continue;
      path('M-11 -39Q0 -42 11 -39L8 -30L-8 -30Z', c[2], ink, 2.2);
      path('M-11 -39Q0 -42 11 -39L10 -37Q0 -39 -11 -37Z', c[4]);
      path('M-8 -30L-9 -34L8 -34L8 -30Z', c[1]);
      path('M0 -45L6 -35L0 -26L-6 -35Z', c[3], ink, 1.2);
      poly(c[5], 0, -41, 3, -35, 0, -30, -3, -35);
      poly(c[6], 0, -39, 0, -32, -2, -35);
    }
    return pic;
  });
}
function looseStone(kind, c, t, j, px, py, size) {
  const a = t * 0.76 + j * 13.88;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(sin(a) * 0.71);
  ctx.drawImage(splinter(kind, c), -size, -size, size * 2, size * 2);
  ctx.restore();
}
function drift(o, c, t, bob) {
  const { kind, v } = o;
  if (v % 2 === 0) {
    ctx.save();
    ctx.translate(0, bob - 74 + sin(1.6 * t) * 6);
    glow(0, 0, 75, c[4], 0.28);
    ctx.rotate(0.21 * t);
    ctx.drawImage(halo(kind, c), -56, -56, 112, 112);
    ctx.rotate(-0.75 * t);
    ctx.scale(0.47, 0.47);
    glow(0, 0, 33, c[5], 0.76);
    ctx.drawImage(halo(kind, c), -56, -56, 112, 112);
    ctx.restore();
  }
  for (let j = 0; j < 4; j++) {
    const a = sin(t * 0.81 + j * 39),
      b = cos(t * 0.91 + j * 21);
    looseStone(kind, c, t, j, (j % 2 ? 1 : -1) * (65 + 9 * a), bob + 16 * j + 12 * b, 4 + j * 1.9);
  }
}
// A blade of flexible chitin. Only the joints move, not the attached jaw.
function feeler(kind, c, t) {
  const picture = pictures.keep('tendril' + kind, () => {
    const img = stillCanvas(124, 128),
      g = img.getContext('2d');
    g.translate(62, 118);
    g.scale(2, 2);
    const { path, oval } = brush(g);
    path('M-7 2C-5 -16 -31 -39 -5 -54Q-11 -44 8 -45Q-20 -36 6 -27L2 -26L6 -2Z', c[2], ink, 1.8);
    path('M-5 -52Q-21 -44 -10 -11Q-27 -42 -5 -52', c[5]);
    path('M-4 -7L-8 -22L1 -11L1 2Z', c[4]);
    for (let i = 0; i < 4; i++) oval(-1 - i * 2, -3 - i * 6, 1.4, 2.2, c[5]);
    return img;
  });
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.translate(9, -22);
    ctx.rotate(sin(t * 1.7 + dir) * 0.28);
    ctx.drawImage(picture, -31, -59, 62, 64);
    ctx.restore();
  }
}

// The depth pass places the floating shards in front of the terrain, behind characters and warnings.
function surface(o) {
  const { kind, x, y, scale, phase, form } = o;
  const c = scars[kind],
    t = state.time + phase;
  ctx.translate(x, y);
  ctx.scale(scale * (o.salt < 0.37 ? -1 : 1), scale);
  ctx.globalAlpha *= 1 - worldBloodAmount();
  if (form) {
    if (Math.abs(x - player.x) < 82 * scale && y > player.y && y - player.y < 164 * scale) ctx.globalAlpha *= 0.43;
    const bob = form === 'slab' ? -95 + sin(t * 1.17) * 9 : 0;
    if (form === 'slab') drift(o, c, t, bob);
    if (form === 'maw') feeler(kind, c, t);
    glow(0, bob - 40, 100, c[5], 0.28);
    ctx.drawImage(raised(kind, form), -170 / 1.5, bob - 273 / 1.5, 340 / 1.5, 410 / 1.5);
  }
  if (zoom < 0.52) return;
  for (let j = 0; j < 6; j++) {
    const f = (100 + t * (0.19 + j * 0.014) + j * 0.36) % 1;
    const u = sin(f * PI);
    const px = cos(phase + j * 31) * 122 + sin(t * 1.72 + j) * 17;
    const py = px * o.tilt - 120 * f;
    glow(px, py, 8 * u, c[5], 0.54 * u);
    ctx.fillStyle = c[6];
    ctx.fillRect(px, py, 2.6 * u, 3.5 * u);
  }
}
export function breachScenery(add) {
  if (!isBreached()) return;
  for (const o of here) add(o.y, surface, o, liftOf(o));
}
