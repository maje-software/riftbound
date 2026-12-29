// Mount Crucible's switchback grades, layered city below the parapet and geared retaining cliffs.
import { ctx as g, W, H } from './canvas.js';
import { hash2 as n } from '../core/math.js';
import { still } from './battlePaint.js';
import { box, plane, stroke } from './travertine.js';
import { light, linear } from './gradients.js';
import { ink, metal, edge, white, gold, ice, fire, at, pair, p, fill, line, ray, diamond, joint, dial } from './helixForge.js';

const { sin, cos } = Math;
const frost = '#a6ccdf',
  stone = '#485575',
  ash = '#272942',
  dark = '#151732';
function cityStrip(id) {
  for (let i = 0; i < 10; i++) {
    const x = i * 36 - 164,
      h = 71 + n(id, i) * 220;
    const lit = i % 3 ? '#77cce8' : '#ffaf68';
    const tone = ['#20213c', '#29355c', '#242c55'][i % 3];
    const w = 12 + 10 * n(i, id);
    const y = -h;
    plane(g, tone, x - w, y, x, y + 9, x + w, y, x + w, -10, x, 0, x - w, -10);
    plane(g, '#16203c', x, y + 9, x + w, y, x + w, -10, x, 0);
    diamond(x, y, w, 9, '#5f7bab');
    for (let j = 13; j < h - 28; j += 10) {
      if (n(x, j) > 0.32) ray(x - w + 5, y + j, x - 4, y + j + 4, lit, 2);
      if (n(j, x) > 0.47) box(g, x + 5, y + j, 3, 5, lit);
    }
    if (i % 2) {
      ray(x, y - 34, x, y - 2, ink, 2);
      diamond(x, y - 35, 2, 4, lit);
      light(g, x, y - 35, 18, lit + '70');
    } else {
      box(g, x - 5, y - 11, 11, 13, ash);
      diamond(x, y - 11, 6, 3, lit);
    }
  }
  g.globalCompositeOperation = 'destination-in';
  box(g, -210, -405, 420, 420, linear(0, -410, 0, 0, '#ffffff', '#ffffff', '#ffffff', '#ffffff00'));
}
function cityNeedle() {
  p('#243156', 'M-35 0L-29 -192 -15 -306 0 -366 17 -303 29 -192 41 0Z', dark, 3);
  fill('#465b8b', 'M-27 -191L-13 -304 0 -365 3 -220 2 -44Z');
  line('#91bdcc', 3, 'M-26 -199L-13 -305 0 -353 -1 -225');
  for (let y = -212; y < 0; y += 18) stroke(g, 3, y % 3 ? '#fbb87e' : '#679ecc', -15, y, 0, y + 8, 17, y);
  for (const y of [-231, -153]) {
    diamond(0, y + 13, 44, 19, dark);
    diamond(0, y, 43, 19, stone);
    diamond(0, y - 3, 31, 12, '#1e294c');
    diamond(0, y - 3, 19, 6, '#6db5e4');
    light(g, 0, y - 5, 64, '#6ddafa66', 0.62);
  }
  ray(0, -391, 0, -337, ink, 4);
  diamond(0, -393, 5, 8, white);
  light(g, 0, -392, 42, '#ff8d56cb');
}
function pinnacle() {
  pair(() => {
    p('#303a57', 'M0 0V-292L21 -247 45 -88 63 -37 86 -31 99 0Z', ink, 4);
    fill('#7d9abc', 'M0 -283L18 -243 26 -161 13 -179Z');
    fill('#c7e9fc', 'M2 -281L20 -248 24 -218Z');
    line(ash, 7, 'M14 -112L13 -152M27 -118L39 -69');
    p(ash, 'M14 -1L25 -78 46 -113 62 -119 70 -37 92 -31 111 0Z');
    fill(stone, 'M31 -71L55 -109 67 -38 54 -68Z');
  });
  diamond(0, -88, 11, 28, ice, ink);
  diamond(0, -88, 5, 13, white);
}
export function undercity(u, v, show) {
  const cx = u + W / 2,
    cy = v + H / 2;
  if (u > -2340 && u + W < 2340 && v > -2060 && v + H < 2060) return;
  // The transparent sides of the city strips reveal the deeper, slower layer.
  g.save();
  g.beginPath();
  g.rect(-2750, -2800, 6210, 5760);
  g.rect(-2750, -143, 410, 315); // Keep the access bridge and its landing visible.
  g.rect(-2340, -2060, 4680, 4120);
  g.clip('evenodd');
  box(g, -3460, -2800, 6920, 5760, linear(0, -2800, 0, 2960, '#314e74', '#1f3150', '#13132d'));
  for (let layer = 0; layer < 2; layer++) {
    const size = layer ? 0.94 : 0.57,
      dx = 352 * size,
      dy = 199 * size;
    const x0 = cx * (layer ? 0.23 : 0.52),
      y0 = cy * (layer ? 0.31 : 0.64);
    g.globalAlpha = layer ? 0.69 : 0.39;
    for (let j = Math.floor((v - y0) / dy); j < (v + H - y0) / dy + 3; j++)
      for (let i = Math.floor((u - x0) / dx) - 1; i <= (u + W - x0) / dx + 1; i++) {
        const x = x0 + i * dx + n(j, 8) * dx,
          y = y0 + j * dy + n(i, j) * 64;
        if (Math.abs(x) < 2070 && Math.abs(y) < 1680) continue;
        const id = Math.floor(n(i, j) * 6);
        at(x, y, 0, size, size, () => still('helix skyline' + id, 396, 372, 357, () => cityStrip(id)));
        if (layer && id === 2) at(x + 15, y - 48, 0, size, size, () => still('spire', 130, 438, 420, cityNeedle));
      }
  }
  g.restore();
  for (let x = -2270; x <= 2340; x += 157) {
    if (show(x, -2170, 280, 360)) {
      const s = 0.67 + n(x, 9) * 0.86;
      at(x, -2046, 0, s, s, () => still('summit needle', 240, 311, 300, pinnacle));
    }
    if (show(x, 2220, 190, 270)) {
      const s = 1 + n(x, 2) * 0.44;
      at(x, 2055, Math.PI, s, s, () => still('summit needle', 240, 311, 300, pinnacle));
    }
  }
}
// A weak bend in every stratum catches reflected skylight at a different angle.
function crag(seed) {
  box(g, -192, 0, 384, 330, '#1d1d34');
  for (let i = 0; i < 8; i++) {
    const x = i * 48 - 192,
      h = n(seed, i) * 57,
      v = 100 + 113 * n(i + 2, seed);
    const u = 18 + 18 * n(seed, i + 3);
    plane(g, ['#31344e', '#313b5c', '#4c5272'][i % 3], x, 0, x + 49, 0, x + 49, 304, x + 13, 324, x, 236);
    plane(g, i % 2 ? '#596684' : '#697b95', x, 0, x + 49, 0, x + u, v * 0.69, x + 4, v);
    plane(g, '#394567', x + 4, v, x + u, v * 0.69, x + 45, v, x + 11, 294);
    plane(g, '#222642', x + u, v * 0.69, x + 48, 39 + h, x + 48, 219, x + 31, 177);
    plane(g, '#101433', x + 8, 315, x + 32, 185, x + 31, 245, x + 50, 206, x + 48, 315);
    plane(g, i % 2 ? frost : '#91adc2', x, 24, x + 49, 24, x + u, 53 + h, x + 12, 37 + h, x + 5, 63 + h);
    stroke(g, 2, '#c8def3', x + 7, 78 + h, x + u, v * 0.78, x + 4, v);
    ray(x + 2, 119, x + 4, 247, '#19192a85', 2);
    for (let j = 0; j < 4; j++) {
      const a = x + n(i + 2, j) * 44;
      const y = 251 + n(j, i) * 73;
      plane(g, '#191d39', a - 11, y, a - 3, y - 15, a + 10, y - 7, a + 14, y + 4);
      plane(g, stone, a - 10, y - 1, a - 3, y - 16, a + 9, y - 7);
    }
  }
  box(g, -192, 212, 384, 118, linear(0, 200, 0, 330, '#1b1e3900', '#0c0f2599'));
  box(g, -192, 0, 384, 25, metal);
  box(g, -192, 1, 384, 5, '#a6b8d8');
  box(g, -192, 9, 384, 5, '#3e4f69');
  for (let x = -183; x < 192; x += 48) diamond(x, 12, 4, 7, '#a4afca', ink);
}
function bastion() {
  p(ash, 'M-70 9L-52 -92V-244L-31 -279 0 -302 35 -279 54 -244V-91L74 9Z', ink, 4);
  pair(() => {
    p(stone, 'M35 -249L58 -277 68 -234 48 -187 47 -68 66 -13 45 -5 30 -74Z', ink, 2);
    fill(edge, 'M39 -233L57 -272 64 -234 47 -203Z');
    line(frost, 3, 'M45 -183L45 -101M58 -23L47 -51');
    line(ink, 4, 'M36 -81L52 -67M39 -58L56 -43');
  });
  p(metal, 'M-45 -247L0 -284 45 -247 34 -213 -34 -213Z', ink, 3);
  fill('#849bb6', 'M-40 -247L0 -280 36 -249 1 -264Z');
  p(dark, 'M-30 -44V-171L0 -205 30 -171V-44Z', ink, 3);
  for (let i = -1; i <= 1; i++) {
    const x = i * 15;
    ray(x, -148, x, -56, stone, 10);
    ray(x, -142, x, -59, '#ff9e53', 5);
  }
  diamond(0, -246, 13, 20, ice, ink, 3);
  diamond(0, -246, 5, 11, white);
  p('#576781', 'M-42 -56H42L55 -18 33 -7H-33L-54 -18Z', ink, 3);
  line(frost, 3, 'M-44 -20L-37 -49H38');
  line(ink, 4, 'M-21 -16L-16 -41M0 -17V-40M21 -16L16 -41');
}
function monument() {
  p(ash, 'M-140 79L-85 16 -93 -22 -76 -97 0 -142 81 -99 93 -22 89 12 146 74 156 119 -155 119Z', ink, 5);
  pair(() => {
    p(stone, 'M10 119L52 29 86 12 149 74 159 118Z', ink, 4);
    fill(edge, 'M50 57L89 23 138 68 95 54Z');
    line(frost, 5, 'M109 50L143 80 151 109');
    line(ink, 5, 'M31 105L87 59 130 99M53 106L88 75 113 99');
    p('#617390', 'M0 -121L63 -99 78 -30 55 52 0 94Z', ink, 4);
    fill(stone, 'M8 -35L61 -91 76 -29 53 48 9 81Z');
    p(edge, 'M0 -128L88 -78 104 -92 95 -44 0 4Z', ink, 4);
    fill('#c7daea', 'M3 -122L91 -71 72 -69 5 -103Z');
    fill('#343d58', 'M10 -46L83 -57 7 -13Z');
    p(ink, 'M8 -4L70 -27 39 12 11 18Z', dark);
    line(ice, 4, 'M19 1L52 -13');
    line(frost, 3, 'M22 62L43 46 58 4');
    p('#293654', 'M0 29L39 20 28 57 0 85Z');
    line(edge, 3, 'M11 38L26 32 19 54');
  });
  diamond(0, -69, 24, 58, metal, ink, 4);
  diamond(0, -69, 17, 43, gold, ink);
  diamond(0, -69, 10, 29, white);
  diamond(0, 1, 16, 49, edge, ink, 3);
  fill('#cfdbea', 'M0 -42L-10 1 0 44Z');
}
function pennant(x, y, t, b) {
  at(x, y, 0, 1, 1, () => {
    ray(-43, 0, 43, 0, ink, 9);
    ray(-43, 0, 43, 0, gold, 4);
    for (let j = 0; j < 9; j++) {
      const wave = (i) => sin(t * 2.2 + b + i * 0.66) * i * 0.91;
      const a = wave(j),
        v = wave(j + 1),
        h = j * 18;
      plane(g, j % 2 ? '#91334e' : '#83344e', a - 31, h + 2, a + 31, h + 2, v + 31, h + 20, v - 31, h + 20);
      for (const s of [-26, 26]) ray(a + s, h + 3, v + s, h + 18, gold, 1.4);
      if (j === 8) plane(g, '#91334e', v - 31, h + 18, v + 31, h + 18, v, h + 48);
    }
    diamond(1, 81, 17, 43, gold, ink, 1.5);
    diamond(1, 81, 11, 31, ash);
    diamond(1, 81, 5, 19, white);
  });
}
function cliff(x, y, w, h, t, show, index) {
  box(g, x - 8, y, w + 16, h + 24, '#11102280');
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const count = Math.ceil(w / 380),
    dx = w / count;
  for (let i = 0; i < count; i++) {
    const a = x + (i + 0.5) * dx;
    if (!show(a, y + 165, 255, 225)) continue;
    const key = (i + index) % 4;
    at(a, y, 0, (dx + 1) / 384, h / 330, () => still('helix crag' + key, 384, 330, 0, () => crag(key)));
  }
  const ledge = y + h - 42;
  for (const b of [y + 88, ledge]) {
    ray(x, b, x + w, b, ink, 24);
    ray(x, b, x + w, b, stone, 17);
    ray(x, b - 5, x + w, b - 5, edge, 4);
    ray(x, b + 3, x + w, b + 3, ash, 5);
  }
  for (let i = 0; i < count; i++) {
    const a = x + (i + 0.5) * dx;
    if (!show(a, y + 162, 260, 255)) continue;
    if (i === ((index + 1) * 3) % count) {
      at(a, y + 165, 0, 1, 1, () => still('crucible ancestor', 332, 300, 156, monument));
      light(g, a, y + 162, 119, '#5ae6fe6d', 0.34);
    } else if (i % 3 === 1) {
      at(a, y + 178, 0, 1, 1, () => {
        light(g, 0, 18, 133, fire + '5b');
        dial(93, t * 0.27, gold, 'gear');
        dial(64, -t * 0.36, ice);
        joint(0, 0, 36, fire);
        for (const s of [-1, 1])
          at(s * 137, 19, 0, 1, 1, () => {
            dial(47, -t * 0.54, fire, 'gear');
            joint(0, 0, 19, gold);
          });
      });
    } else {
      at(a, y + h - 15, 0, 1, h / 330, () => still('helix bastion', 158, 316, 304, bastion));
      light(g, a, y + h - 258, 43, ice + '88');
      light(g, a, y + h - 112, 76 + 7 * sin(t * 3 + i), '#fc8e5868', 1.2);
      if (i % 2 === 0) pennant(a - 115, y + 20, t, i);
      if (i % 2 === 1) pennant(a + 114, y + 20, t, i);
    }
  }
  g.restore();
  for (const a of [x + 16, x + w - 16]) {
    box(g, a - 17, y, 34, h, ink);
    box(g, a - 11, y, 22, h, metal);
    for (let j = 0; j < 7; j++) {
      const b = y + 16 + (j * h) / 7;
      ray(a, b, a, b + 17, j % 2 ? edge : frost, 7);
    }
  }
}
// Rows shrink toward the top. Their outer rails follow the same perspective as the landing.
function incline(center, y, width, height, t, show) {
  const length = height + 250,
    rise = y - 125;
  if (!show(center, y + height / 2, width * 0.6, length * 0.6)) return;
  const radius = width * 0.45,
    top = radius * 0.71;
  plane(
    g,
    '#0e162a88',
    center - radius - 19,
    rise + length + 14,
    center - top - 19,
    rise - 9,
    center + top + 19,
    rise - 9,
    center + radius + 19,
    rise + length + 14,
  );
  const rows = 19;
  for (let i = 0; i < rows; i++) {
    const f = i / rows;
    const v = rise + length * (0.58 * f + 0.42 * f * f);
    const step = ((0.58 + 0.84 * f) * length) / rows;
    const a = radius * (0.71 + 0.29 * f);
    const w = center - a,
      b = center + a;
    box(g, w, v, a * 2, step + 2, i % 2 ? '#465577' : '#455273');
    ray(w, v, b, v, '#8298b3', 2.4);
    ray(w, v + step - 3, b, v + step - 3, '#222744', 4 + 4 * f);
    for (const s of [-1, 1]) {
      const x = center + s * a * 0.74;
      ray(x, v, x + s * 5, v + step, '#314065', 16);
      ray(x, v, x + s * 5, v + step, '#647ca5', 6);
    }
  }
  for (const s of [-1, 1]) {
    const a = center + s * top,
      b = center + s * radius;
    for (const [w, c] of [
      [27, ink],
      [20, edge],
      [13, metal],
      [5, ice],
    ])
      ray(a, rise, b, rise + length, c, w);
    for (let j = 0; j < 8; j++) {
      const f = j / 7;
      const x = a + (b - a) * f,
        v = rise + length * f;
      joint(x, v, 11, gold);
      light(g, x, v, 29, ice + '76');
    }
  }
  for (let i = 0; i < 3; i++) {
    const y0 = rise + length * (0.23 + 0.25 * i);
    const s = 0.86 + i * 0.13;
    at(center, y0, 0, s, s, () => {
      g.globalAlpha *= 0.26 + 0.17 * sin(t * 3 + i * 1.4);
      line('#b4f5ff', 12, 'M-70 31L0 -12 70 31M-70 6L0 -37 70 6');
    });
  }
}

export function crucible(blocks, show, t, u, v) {
  box(g, -2340, -2060, 4680, 4120, linear(0, -2060, 0, 2060, '#bad8f12f', '#54619411', '#16142734'));
  blocks.forEach(([x, y, w, h], i) => {
    const right = x < -2000,
      width = 4680 - w;
    incline((2340 - width / 2) * (right ? 1 : -1), y, width, h, t, show);
    if (show(x + w / 2, y + h / 2, w / 2 + 100, h / 2 + 228)) {
      box(g, x, y - 145, w, 149, linear(0, y - 145, 0, y, '#dbeaff00', '#cdefff21'));
      box(g, x, y + h - 3, w, 217, linear(0, y + h, 0, y + h + 216, '#0e102a81', '#070e1f00'));
      cliff(x, y, w, h, t, show, i);
    }
  });
  // Silver dust hangs at three depths over the slope. Screen-sized culling keeps the field sparse.
  for (let i = 0; i < 114; i++) {
    const d = 0.24 + 0.72 * n(i, 76);
    const x = u - 12 + ((((n(i, 8) * W + cos(t * d + i) * 61 - u * d) % (W + 24)) + (W + 24)) % (W + 24));
    const y = v - 12 + ((((n(i, 4) * H + 79 * t * d - v * d) % (H + 24)) + (H + 24)) % (H + 24));
    ray(x, y, x + 3 * d, y + 5 * d, '#daf6ff73', 3 * d);
  }
}
