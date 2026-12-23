// The shoals of Bellwake and the cliff-lined mill races of the Glass Weir share the collision shorelines.
import { ctx as g, cam, W, H, stillCanvas, onSurface, inView } from './canvas.js';
import { state } from '../core/state.js';
import { bridgeOpen } from '../world/disputes.js';
import { at, art, box, bronze, circle, dusk, fade, line, lords, pearl, seal, shine, still, tau, trace } from './battlePaint.js';
import { seeded } from '../core/math.js';

const { sin, cos } = Math;
const span = 3980,
  resolution = 0.495,
  half = span / 2;
let plate = null;
function shoreShape(field) {
  const land = new Path2D();
  for (const bank of field.banks) {
    land.moveTo(bank[0][0] - field.x, bank[0][1] - field.y);
    for (const [x, y] of bank) land.lineTo(x - field.x, y - field.y);
    land.closePath();
  }
  return land;
}
function bankArt(field, path, rand, isle) {
  g.save();
  g.lineJoin = 'round';
  for (const [width, c] of isle
    ? [
        [368, '#2185a143'],
        [240, '#258eaa5c'],
        [143, '#37cba777'],
        [91, '#82e6c277'],
        [47, '#ecffdfad'],
        [26, '#c2d696'],
        [13, '#fae9ba'],
      ]
    : [
        [236, '#218a9c41'],
        [126, '#3bf6e54e'],
        [77, '#57c2b291'],
        [42, '#ccffde'],
        [21, '#276579'],
      ]) {
    g.save();
    if (!isle) g.translate(0, 119);
    trace(path, null, c, width);
    g.restore();
  }
  if (!isle) {
    for (const delta of [126, 98, 59, 26, 10]) {
      g.save();
      g.translate(0, delta);
      trace(
        path,
        delta === 126 ? '#102c42' : delta === 98 ? '#203850' : delta === 59 ? '#324664' : delta === 26 ? '#545573' : '#504a55',
        delta === 126 ? '#90ebb6' : '#20314c',
        4,
      );
      g.restore();
    }
  }
  for (const bank of field.banks) {
    for (let i = 0; i < bank.length; i++) {
      const [a, b] = bank[i],
        [c, d] = bank[(i + 1) % bank.length],
        dx = c - a,
        dy = d - b,
        len = Math.hypot(dx, dy);
      const count = Math.ceil(len / (isle ? 15 : 26));
      for (let j = 0; j < count; j++) {
        const x = a - field.x + (dx * j) / count,
          y = b - field.y + (dy * j) / count;
        if (!isle) {
          if (dx < 0) {
            g.save();
            g.translate(x, y);
            const w = dx / count,
              h = dy / count;
            const p = new Path2D();
            p.moveTo(0, 0);
            p.lineTo(w, h);
            p.lineTo(w - 6, h + 45);
            p.lineTo(w + 6, h + 118);
            p.lineTo(6, 120);
            p.lineTo(-4, 68);
            p.closePath();
            trace(p, fade(0, 0, 0, 120, '#675f73', rand() > 0.5 ? '#2d4056' : '#353e54', '#142334'), '#1f3144', 2);
            line('#89758d77', 4, 0, 0, -3, 68, 4, 109);
            if (rand() > 0.76) {
              const sw = 3 + rand() * 22;
              box(0, 0, sw, 121, fade(0, 0, 0, 116, '#e3fff19f', '#53d9d58b', '#dcffe9ba'));
              shine(sw / 2, 123, sw * 1.6, '#d8fff392', 0.45);
            }
            g.restore();
          }
          circle(x, y, 18 + 8 * rand(), 8 + 8 * rand(), '#667369', Math.atan2(dy, dx), '#20334b', 3);
        } else {
          const z = 18 + rand() * 17;
          const t = Math.atan2(dy, dx);
          circle(x + (dy / len) * z, y - (dx / len) * z, 18 + rand() * 35, 3 + 3 * rand(), '#e0fff197', t);
          const surf = z * 2.86 + rand() * 25;
          circle(x + (dy / len) * surf, y - (dx / len) * surf, 19 + rand() * 21, 2 + rand() * 7, '#9af6e062', t);
          const blue = surf * 1.9;
          shine(x + (dy / len) * blue, y - (dx / len) * blue, rand() * 43 + 52, '#1947614a', 0.76);
          if (rand() > 0.71) {
            const q = 9 + rand() * 18;
            const xx = x + (dy / len) * q,
              yy = y - (dx / len) * q;
            circle(xx, yy + 6, q, 0.59 * q, '#36404990');
            circle(xx, yy, q, 0.6 * q, rand() > 0.5 ? '#797669' : '#655958', rand() - 0.5);
            circle(xx - 3, yy - 4, 0.78 * q, 0.36 * q, '#c2ae8b', rand() - 0.5);
          }
        }
      }
    }
  }
  trace(path, isle ? '#c3a068' : '#7b7667', isle ? '#feecb8' : '#a59d7e', 5);
  g.restore();
}
// Seamless fine-scale pigment is applied to the whole ground, roads included, to
// keep tracks, scrub and scree embedded in the same rocky soil. One tile per visit.
function pigment(isle) {
  const n = 512,
    tile = stillCanvas(n, n),
    c = tile.getContext('2d'),
    rgba = c.createImageData(n, n);
  const rand = seeded(16735),
    samples = rgba.data,
    cell = new Float32Array(n * n);
  for (let i = 0; i < cell.length; i++) cell[i] = rand() - 0.5;
  const dark = isle ? [56, 36, 39] : [29, 29, 48];
  const light = isle ? [250, 235, 176] : [231, 237, 210];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let v = cell[y * n + x] * 36;
      for (let k = 1; k <= 6; k++) {
        const step = 1 << k,
          r = (n >> k) - 1,
          X = x >> k,
          Y = y >> k,
          xx = (X + 1) & r,
          yy = (Y + 1) & r;
        const u = (x & (step - 1)) / step,
          h = (y & (step - 1)) / step;
        const a = cell[Y * n + X] * (1 - u) + cell[Y * n + xx] * u;
        const b = cell[yy * n + X] * (1 - u) + cell[yy * n + xx] * u;
        v += ((1 - h) * a + h * b) * (23 + k * 6);
      }
      const color = v < 0 ? dark : light,
        index = (y * n + x) * 4;
      samples[index] = color[0];
      samples[index + 1] = color[1];
      samples[index + 2] = color[2];
      samples[index + 3] = Math.abs(v);
    }
  }
  c.putImageData(rgba, 0, 0);
  onSurface(c, () => {
    for (let i = 0; i < 420; i++) {
      const x = rand() * n,
        y = rand() * n,
        w = rand() * 3;
      circle(x, y, w + 1, 0.36 * w + 0.63, '#422b3168');
      circle(x, y - 1, w, 0.36 * w, '#ffecbb85');
    }
  });
  g.save();
  g.scale(1.92, 1.92);
  box(-1220, -1220, 2440, 2440, g.createPattern(tile, 'repeat'));
  g.restore();
}

function groundDetail(isle, rand) {
  const green = isle ? '#405b31' : '#154848';
  for (let i = 0; i < 140; i++) {
    const x = rand() * 3440 - 1720,
      y = rand() * 3440 - 1720;
    shine(x, y, 95 + rand() * 310, i % 3 ? green + 'ba' : isle ? '#80432c94' : '#533554ad', 0.78);
  }
  for (let k = 0; k < 93; k++) {
    const x = rand() * 3410 - 1705,
      y = rand() * 3270 - 1635;
    at(x, y, 0.7 + rand() * 0.87, (rand() - 0.5) * 1.5, () =>
      still('moss' + isle + (k % 5), 280, 210, 105, () => {
        const rand = seeded(194 + (k % 5));
        shine(0, 0, 129, green + 'c0', 0.77);
        for (let j = 0; j < 60; j++) {
          const t = j * 5.56,
            d = 104 * rand(),
            u = cos(t) * d,
            v = sin(t) * d * 0.74;
          const q = 7 + rand() * 21;
          circle(u, v, q, q * 0.67, j % 3 ? green + '60' : isle ? '#85853b9e' : '#5a74538f', rand() - 0.5);
          circle(u - 2, v - 5, q * 0.84, q * 0.31, '#d6d85337', -0.21);
          if (j % 4 === 0) {
            line('#39422a', 2.3, u - 6, v - 3, u, v + 2, u + 10, v - 7);
            line(isle ? '#d6c653' : '#92ba8a', 1.8, u - 5, v - 4, u, v, u + 7, v - 6);
          }
        }
      }),
    );
  }
}
function roads(rand, isle) {
  const trail = [];
  function way(d, scale = 1, mirror = true) {
    const p = new Path2D(d);
    if (mirror) p.addPath(new Path2D(d), { a: -1, d: 1 });
    trail.push({ p, scale });
  }
  if (isle)
    way(
      'M-1460 0C-1260 -51 -1126 125 -800 51S-438 -54 -223 -13Q40 42 222 -14C661 -155 693 53 955 25S1187 -36 1441 0',
      1.06,
      false,
    );
  else {
    way('M1455 0Q1200 -14 950 0T316 0');
    way('M1040 -284Q891 -445 694 -725Q624 -823 320 -820', 0.8);
    way('M796 680Q796 820 430 820L317 820', 0.75);
  }
  way('M1080 0Q1112 -186 982 -280', 0.65);
  way('M976 -269Q810 -125 676 0', 0.53);
  way('M785 4C600 243 850 368 777 622Q717 828 708 844', 0.68);
  if (isle) way('M704 841Q369 811 229 635T165 0', 0.57);
  for (const [w, c] of [
    [180, '#39273116'],
    [141, '#48323636'],
    [118, '#71473543'],
    [111, isle ? '#ac714ac4' : '#826050ac'],
    [98, isle ? '#d29661' : '#917059'],
    [86, isle ? '#d89c67' : '#977258'],
    [77, isle ? '#dda76e' : '#af8d6e'],
    [61, '#edbc7e32'],
    [58, '#652d221f'],
    [45, isle ? '#dfac71' : '#ae8968'],
    [30, '#be805924'],
  ]) {
    for (const { p, scale } of trail) trace(p, null, c, w * scale);
  }
  for (let i = 0; i < 190; i++) {
    const x = rand() * 2940 - 1470,
      y = (rand() - 0.5) * 93 + (isle ? -52 * sin(x / 202) : 0);
    circle(x, y, 2 + rand() * 6, 1 + rand() * 3, rand() > 0.5 ? '#573e413d' : '#ffdf999c');
  }
}
function scatteredStones(i) {
  still('rubble' + (i % 7), 104, 100, 54, () => {
    const rand = seeded(961 + (i % 7));
    for (let j = 0; j < 10; j++) {
      const r = rand() * 5 + 1,
        xx = (rand() - 0.5) * 65,
        yy = (rand() - 0.5) * 54;
      circle(xx, yy + 1, r * 1.3, r * 0.86, '#21193554');
      circle(xx, yy - 2, r * 1.1, r * 0.7, '#8d7a65');
      circle(xx, yy - 4, r * 0.9, r * 0.34, '#dac496');
    }
  });
}
// Half-buried shields and broken bolts mark earlier volleys in the crater field.
function wreckage(rand, isle) {
  for (let j = 0; j < 28; j++) {
    const s = j % 2 ? 1 : -1,
      x = s * (isle ? rand() * 1220 : 490 + rand() * 845),
      y = (rand() - 0.5) * 1164;
    if (Math.abs(y) < 134) continue;
    at(x, y, 0.65 + rand() * 0.36, (rand() - 0.5) * 1.38, () => {
      for (let i = 0; i < 5; i++) {
        const v = rand() * 78 - 39,
          w = rand() * 62 - 31;
        line('#140f2e4a', 3, v, w, v - 18, w + 10);
        line('#573235', 2, v, w, v - 13, w - 17);
        line('#ad9777', 3, v - 10, w - 12, v - 16, w - 16);
      }
      if (j % 3) {
        const side = rand() < 0.5 ? 'sun' : 'moon',
          f = lords[side];
        circle(0, 8, 28, 11, '#241c3150');
        art('M-16 -9L0 -16L18 -8L10 9L-6 12L-19 3Z', f.shade, dusk, 2);
        art('M-14 -8L1 -14L16 -7L10 5L-6 8L-17 1Z', f.cloth, f.light, 1.4);
        seal(side, 0, -3, 0.67, f.light);
        line(dusk, 2, -9, -10, -6, -3, -10, 4);
      }
    });
  }
}

function terrain(field, isle) {
  const side = Math.ceil(span * resolution);
  const canvas = stillCanvas(side, side);
  onSurface(canvas.getContext('2d'), () => {
    const rand = seeded(isle ? 441 : 1209);
    g.scale(resolution, resolution);
    g.translate(half, half);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const path = shoreShape(field);
    bankArt(field, path, rand, isle);
    g.save();
    g.clip(path);
    groundDetail(isle, rand);
    for (const [w, c] of isle
      ? [
          [115, '#d9bc73b7'],
          [70, '#dfbe87d9'],
          [32, '#efd296'],
        ]
      : [
          [92, '#42535a96'],
          [44, '#545d69'],
          [29, '#957f6a'],
          [6, '#baac9b'],
        ]) {
      trace(path, null, c, w);
    }
    roads(rand, isle);
    for (const { x, y, r } of field.obstacles) shine(x - field.x, y - field.y, r * 2.3, '#241525cc', 0.7);
    for (const { x, y } of field.sites.slice(1)) shine(x - field.x, y - field.y, 100, '#ffd0899e', 0.66);
    const dark = isle ? '#4c3033dc' : '#352d36ab';
    for (let i = 0; i < 33; i++) {
      const x = (rand() - 0.5) * 1970,
        y = (rand() - 0.5) * 940;
      const d = 21 + rand() * 47;
      if (Math.abs(x) < 410 && !isle) continue;
      shine(x, y, d * 1.8, dark, 0.66);
      for (let j = 0; j < 10; j++) {
        const phi = tau * rand();
        const radius = d * (0.5 + rand());
        line(
          '#39212e65',
          2,
          x + cos(phi) * radius,
          y + sin(phi) * radius * 0.67,
          x + cos(phi) * radius * 0.44 + 4,
          y + sin(phi) * radius * 0.32,
        );
      }
      circle(x, y, d * 0.73, d * 0.46, '#38242b59');
    }
    pigment(isle);
    wreckage(rand, isle);
    const randomSand = seeded(isle ? 323 : 987);
    for (let i = 0; i < 255; i++) {
      const x = randomSand() * 3450 - 1725,
        y = randomSand() * 3260 - 1630;
      if (Math.abs(y) < 100) continue;
      if (i % 3 === 0) {
        g.save();
        g.translate(x, y);
        g.rotate(randomSand() - 0.5);
        circle(0, 1, 16, 4.5, '#26172245');
        art('M-9 2L-16 -11L-5 -5L-3 -15L2 -4L16 -10L7 2Z', isle ? '#5c6e3c' : '#295349');
        line('#bac462', 1.5, -8, 0, -15, -10, -7, -5, 0, 1, -3, -14);
        g.restore();
      } else {
        at(x, y, 0.64 + randomSand() * 0.74, randomSand() - 0.5, () => scatteredStones(i));
      }
    }
    g.restore();
  });
  return { canvas, id: field.id, land: landMask(canvas) };
}
// Where the plate is solid, in squares of 40 units: no wave is drawn under it.
const SQUARE = 40,
  squares = Math.ceil(span / SQUARE);
function landMask(plate) {
  const small = stillCanvas(squares, squares),
    c = small.getContext('2d');
  c.drawImage(plate, 0, 0, squares, squares);
  const { data } = c.getImageData(0, 0, squares, squares);
  return Uint8Array.from({ length: squares * squares }, (_, i) => (data[i * 4 + 3] > 250 ? 1 : 0));
}
// A wave reaches some 45 units around (x, y).
function covered(land, x, y) {
  for (let v = -60; v <= 60; v += 40)
    for (let u = -60; u <= 60; u += 40) {
      const i = Math.floor((x + u + half) / SQUARE),
        j = Math.floor((y + v + half) / SQUARE);
      if (i < 0 || j < 0 || i >= squares || j >= squares || !land[j * squares + i]) return false;
    }
  return true;
}
function seaTexture(field, isle, t) {
  const x = cam.x - field.x,
    y = cam.y - field.y;
  box(
    x - 50,
    y - 50,
    W + 100,
    H + 100,
    isle ? fade(0, -1930, 0, 1900, '#103550', '#126483', '#0e455f') : fade(0, -1990, 0, 1910, '#143048', '#1b6371', '#0f2842'),
  );
  const drift = isle ? 0 : t * 132,
    start = Math.floor((y - drift) / 76) - 2,
    [broad, crest, shade, foam] = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  for (let j = start; j * 76 + drift < y + H + 104; j++) {
    for (let i = Math.floor(x / 108) - 1; i * 108 < x + W + 64; i++) {
      const r = (Math.imul(i, 2377) ^ Math.imul(j, 1771)) % 113,
        xx = i * 108 + r * 0.71,
        yy = j * 76 + r * 0.4 + drift;
      if (covered(plate.land, xx, yy)) continue;
      if (isle) {
        const w = 26 + sin(r + t) * 17;
        const lift = sin(t * 1.6 + r) * 4;
        run(broad, xx - w, yy + lift, xx, yy + lift - 4, xx + w, yy + lift + 2);
        run(crest, xx - w * 0.64, yy + lift + 2, xx, yy + lift - 1);
        blot(shade, xx + 5, yy + 10, w * 0.43, 1.4);
      } else {
        const px = xx + sin(j + t) * 6;
        const len = 15 + Math.abs(r) * 0.34;
        blot(shade, px + 12, yy, 15, len + 15, 0.09);
        run(broad, px, yy - len, px + 4, yy, px - 3, yy + len);
        run(crest, px - 5, yy - len, px + 1, yy);
        blot(foam, px, yy, 2, 4);
      }
    }
  }
  // One path per colour: there are up to five hundred waves in view.
  trace(shade, isle ? '#072b485e' : '#09364b2d');
  trace(broad, null, isle ? '#99ffe539' : '#a6fff532', isle ? 2 : 3);
  trace(crest, null, isle ? '#cffbff69' : '#e4f5ff60', isle ? 1.8 : 1.5);
  if (!isle) trace(foam, '#9dfad8a9');
}
function run(path, x, y, ...on) {
  path.moveTo(x, y);
  for (let i = 0; i < on.length; i += 2) path.lineTo(on[i], on[i + 1]);
}
function blot(path, x, y, w, h, turn = 0) {
  path.moveTo(x + w * cos(turn), y + w * sin(turn));
  path.ellipse(x, y, w, h, turn, 0, tau);
}
function spanDeck() {
  box(-460, -125, 920, 250, fade(0, -125, 0, 125, '#674955', '#a78d73', '#a69874', '#8e7656', '#60516a'));
  // Staggered stone joints converge on the sluice's blue lamellae.
  const rand = seeded(711);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 16; i++) {
      const x = -460 + i * 63 + (j % 2 ? 0 : -31.5),
        y = -124 + j * 31;
      const l = Math.max(x, -460),
        r = Math.min(x + 61, 460);
      if (l >= r) continue;
      box(l, y, r - l, 29, ['#7e7372', '#85857a', '#8f8074', '#967e74'][Math.floor(rand() * 4)]);
      box(l, y, r - l, 2, '#ebe5b776');
      box(l, y + 27, r - l, 2, '#4a354254');
      if (rand() > 0.45) box(l + 6, y + 7, Math.max(0, r - l - 12), 1, '#f0cf8e53');
    }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, s);
    box(-460, -125, 920, 22, '#433343');
    box(-460, -122, 920, 7, bronze);
    box(-460, -114, 920, 6, '#3e6470');
    for (let i = 0; i < 18; i++) {
      const x = i * 52 - 449;
      box(x, -126, 30, 19, '#332a38');
      box(x + 3, -123, 25, 13, '#e3ad5b');
      box(x + 4, -123, 21, 6, pearl);
    }
    line('#f7d07e99', 3, -455, -91, 454, -91);
    for (let j = 0; j < 4; j++)
      at(100 * j + 98, 0, 1, 0, () => {
        art('M-16 -103H16L11 103H-11Z', '#364052', dusk, 2);
        art('M-7 -101H7V102H-7Z', '#297480');
        line('#97eac5', 2, -4, -92, -4, 91);
        for (let k = -2; k <= 2; k++) circle(0, k * 40, 4, 4, '#c59e60', 0, dusk);
      });
    g.restore();
  }
}
function cables(field) {
  // The four counterweights brace only the central lock. Its two outriggers flood in turn.
  for (const { x, y } of field.obstacles.slice(4)) {
    if (!inView(x, y, 320)) continue;
    const far = y < field.y;
    const east = x > field.x;
    at(x, y, 1, 0, () => {
      if (east) g.scale(-1, 1);
      still('cables' + far, 548, 425, 200, () => {
        const h = far ? 165 : -161,
          reach = 168;
        for (const offset of [-15, 12]) {
          const chain = new Path2D();
          chain.moveTo(0, -64 + offset);
          chain.quadraticCurveTo(82, 65 + h * 0.5 + offset, reach, h);
          trace(chain, null, dusk, 7);
          trace(chain, null, '#a77f58', 4);
          trace(chain, null, '#ffcc7966', 2);
          for (let i = 1; i < 11; i++) {
            const u = i / 11,
              z = 1 - u;
            circle(
              2 * z * u * 82 + reach * u * u,
              z * z * (-64 + offset) + 2 * z * u * (65 + h * 0.5 + offset) + h * u * u,
              4,
              4,
              '#9d875d',
              0,
              dusk,
              1.5,
            );
          }
        }
        box(reach - 10, h - 11, 20, 18, dusk);
        circle(reach, h - 3, 7, 8, bronze);
      });
    });
  }
}
function crossing(b, t) {
  const open = bridgeOpen(b.index);
  g.save();
  g.translate(b.x, b.y);
  if (open) {
    box(-353, 125, 706, 56, fade(0, 125, 0, 180, '#122b3b', '#223044', '#101b29'));
    for (let i = -3; i <= 3; i++) {
      at(i * 91, 125, 1, 0, () => {
        art('M-43 5H43V54H34Q0 -11 -34 54H-43Z', '#615a69', dusk, 2);
        art('M-46 4H46V16H-46Z', bronze, dusk, 2);
        line(pearl, 2, -42, 5, 42, 5);
      });
    }
    still('span', 930, 270, 135, spanDeck);
    for (let k = -3; k <= 3; k++) {
      const x = k * 91;
      shine(x, 185, 45, '#062c41bc', 0.47);
      const bob = sin(k + t * 2.8);
      circle(x, 191 + bob * 4, 26 + bob * 7, 3, '#73ccc178');
      line('#b3f5eee0', 1.7, x - 18, 192 + bob * 4, x - 8, 190 + bob * 4, x + 12, 192 + bob * 4);
    }
  } else {
    box(-336, -125, 672, 250, '#061c3aa8');
    const water = fade(0, -117, 0, 122, '#bbfff5be', '#35728c84', '#7bdee2a2');
    for (let i = 0; i < 34; i++) {
      const u = (t * 1.9 + i * 0.46) % 1,
        x = -268 + i * 16;
      const y = 100 * u + sin(t * 2 + i) * 7;
      box(x, -119, 16.6, 220, water);
      line('#bcf8ffc2', 3, x, -119 + y, x - 3, -88 + y, x + 1, -45 + y);
      circle(x, 100 + sin(4 * i + t) * 11, 27, 13 + 9 * sin(i + t), '#85e0d6a8');
      circle(x, 100 + sin(7 * i + t) * 12, 15, 3, '#c0fffaa0');
    }
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art('M292 -121H346V120H292Z', '#543e48', dusk, 4);
      for (let j = 0; j < 6; j++) {
        box(284, j * 40 - 119, 35, 37, '#95604d');
        box(292, j * 40 - 119, 13, 37, j % 2 ? '#e4ac4b' : '#5f2b31');
        circle(328, j * 40 - 101, 5, 5, bronze, 0, dusk, 2);
      }
      line('#e8be78', 3, 277, -115, 277, 120);
      g.restore();
    }
  }
  g.restore();
}
export function battleLand(field) {
  const isle = field.id === 'isle',
    t = state.time;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.translate(field.x, field.y);
  if (plate?.id !== field.id) plate = terrain(field, isle);
  seaTexture(field, isle, t);
  g.drawImage(plate.canvas, -half, -half, span, span);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    if (isle) {
      for (const [x, y] of [
        [590, 550],
        [820, -544],
        [1060, 300],
        [400, -715],
        [600, 1010],
        [315, -948],
        [1310, -502],
      ]) {
        if (!inView(field.x + side * x, field.y + y, 92)) continue;
        at(x, y, 0.84, sin(x + y), () => {
          circle(0, 1, 43, 15, '#261e2f55');
          art('M-27 -5L-41 -30L-18 -23L-21 -38L-2 -31L17 -40L24 -23L45 -19L26 -4Z', '#2b4a36', dusk, 3);
          art('M-23 -11L-35 -26L-13 -20L-17 -32L-1 -19L17 -35L15 -14L35 -18L23 -6Z', '#69903f');
          art('M-32 -22L-11 -20L-21 -17ZM3 -22L16 -33L9 -18Z', '#e2ce5c');
        });
      }
    }
    g.restore();
  }
  g.restore();
  for (const b of field.bridges) if (inView(b.x, b.y, 480)) crossing(b, t);
  if (!isle) cables(field);
}
