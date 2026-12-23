// Hand built bell vaults. The active cave keeps one stonework plate; only heat, water, bells and combat move.
import { paintGate } from './doorways.js';
import { forgetKiln, kilnFloor } from './kiln.js';
import { ctx as g, W, H, cam, stillCanvas } from './canvas.js';
import { depthSource, liftOf } from './depth.js';
import { state, player } from '../core/state.js';
import { glow, shade, plaque } from './landscape.js';
import { dens } from '../world/bellCaves.js';
const { sin, cos, PI, min, abs, hypot } = Math;
const tau = PI * 2,
  pair = [-1, 1],
  ink = '#100c19',
  brass = '#ae7343',
  cream = '#ffe4a2';
const shades = [
  ['#071622', '#13313b', '#317879', '#96facb', '#446260', '#556968'],
  ['#100e24', '#1e2443', '#295c9b', '#afe8ff', '#394e72', '#536586'],
  ['#100b18', '#47152a', '#b63218', '#ffba51', '#4f3842', '#74504a'],
];
function path(g, fill, stroke, w, ...pts) {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.stroke();
  }
}
function oval(g, x, y, r, h, c, l, w = 1) {
  g.beginPath();
  g.ellipse(x, y, r, h, 0, 0, tau);
  if (c) {
    g.fillStyle = c;
    g.fill();
  }
  if (l) {
    g.strokeStyle = l;
    g.lineWidth = w;
    g.stroke();
  }
}
function gradient(grad, cols) {
  cols.forEach((c, i) => grad.addColorStop(i / (cols.length - 1), c));
  return grad;
}
function shard(g, x, y, r, h, c, d, lean) {
  g.save();
  g.translate(x, y);
  path(g, d, ink, 2, [-r, 0], [-r * 0.87, -h * 0.78], [lean, -h], [r * 0.89, -h * 0.84], [r, 0], [0, r * 0.39]);
  path(g, c, null, 0, [-r, 0], [-r * 0.87, -h * 0.78], [lean, -h], [lean * 0.46, -h * 0.75], [0, r * 0.39]);
  path(g, '#fff6c756', null, 0, [lean * 0.46, -h * 0.75], [lean, -h], [r * 0.89, -h * 0.84]);
  path(g, null, '#fffbe967', 1.3, [-r * 0.87, -h * 0.78], [lean * 0.46, -h * 0.75], [0, r * 0.39]);
  g.restore();
}
function tower(g, x, y, r, h, p, n) {
  const [shadow, deep, rock, fire] = p;
  g.save();
  g.translate(x, y);
  const colour = gradient(g.createLinearGradient(0, -h, 0, 0), [shadow, '#392436', deep]);
  for (let i = 0; i < 5; i++) {
    const s = (i - 2) * 0.44,
      ht = h * (0.57 + 0.33 * cos(i * 17 + n));
    shard(g, s * r, 0, r * 0.31, ht, colour, shadow, r * s * 0.38);
  }
  path(
    g,
    shadow,
    ink,
    2,
    [-r * 0.8, 0],
    [-r * 0.53, -h * 0.64],
    [-r * 0.25, -h * 0.69],
    [0, -h],
    [r * 0.16, -h * 0.67],
    [r * 0.4, -h * 0.6],
    [r * 0.74, 0],
  );
  for (const s of pair) {
    path(g, deep, null, 0, [s * r * 0.66, -4], [s * r * 0.45, -h * 0.59], [s * r * 0.19, -h * 0.41], [s * r * 0.24, 0]);
    path(g, rock, null, 0, [s * r * 0.39, -1], [s * r * 0.48, -h * 0.52], [s * r * 0.33, -h * 0.42]);
    path(g, null, fire + 'c3', 1.8, [s * r * 0.49, -h * 0.12], [s * r * 0.47, -h * 0.22], [s * r * 0.25, -h * 0.27]);
  }
  for (let j = 0; j < 3; j++) {
    const yy = -h * (0.22 + j * 0.14),
      rx = 0.13 * r;
    path(g, fire, null, 0, [-rx, yy], [0, yy - h * 0.1], [rx, yy], [0, yy + h * 0.04]);
  }
  g.restore();
}
// The bell chambers keep a common language of inlaid brass. The surrounding outcrops are local.
function outcrop(g, d, x, y, r, h, p, n) {
  if (d.index === 2) return tower(g, x, y, r, h, p, n);
  g.save();
  g.translate(x, y);
  if (d.index === 1) {
    // Frost columns split at the tips, reflecting the underside of the vault.
    g.rotate(0.22 * sin(n * 31));
    for (let j = -2; j <= 2; j++) {
      const reach = h * (1 - 0.21 * abs(j));
      shard(g, r * j * 0.25, 0, r * 0.34, reach, j === 0 ? '#74a7d5' : '#324d83', '#1d2a53', j * r * 0.64);
    }
    path(g, p[3] + '8f', null, 0, [-r * 0.24, -h * 0.68], [0, -h], [r * 0.2, -h * 0.81], [0, -h * 0.41]);
  } else {
    // Malachite shelves support little colonies of bioluminescent caps.
    const z = h * 0.46;
    path(g, p[0], ink, 2, [-r * 0.7, 0], [-r, -z], [r, -z], [r * 0.64, 0], [0, r * 0.9]);
    path(g, p[1], null, 0, [0, r * 0.9], [r, -z], [r * 0.76, -z * 0.32]);
    oval(g, 0, -z, r, r * 0.32, p[2], p[1], 3);
    for (let j = -1; j <= 1; j++) {
      let q = j * r * 0.47,
        a = r * (j ? 0.19 : 0.4),
        b = -z - a * (1.3 + 0.33 * cos(n + j));
      path(g, '#6ab8ad', p[1], 1.5, [q - a * 0.24, -z], [q - a * 0.12, b], [q + a * 0.15, b], [q + a * 0.31, -z]);
      oval(g, q, b, a, a * 0.48, p[1], ink);
      path(
        g,
        '#429a88',
        p[0],
        1,
        [q - a, b],
        [q - a * 0.54, b - a * 0.7],
        [q + a * 0.22, b - a * 0.87],
        [q + a, b],
        [q + a * 0.12, b + a * 0.15],
      );
      oval(g, q - a * 0.16, b - a * 0.46, a * 0.32, a * 0.17, p[3]);
    }
  }
  g.restore();
}
function crest(g, d, p) {
  if (d.index === 2) return;
  g.save();
  oval(g, 0, 0, 84, 84, p[1] + 'bb', brass, 2);
  oval(g, 0, 0, 78, 78, null, p[3] + '66', 1.5);
  for (let i = 0; i < 6; i++) {
    if (d.index === 1) {
      path(g, p[3] + '8a', ink, 1.5, [0, -70], [-6, -48], [-4, -7], [4, -7], [6, -48]);
      for (const s of pair) path(g, null, p[3] + '99', 4, [s * 16, -50], [0, -34], [s * 18, -34]);
    } else {
      path(g, p[2], p[3] + '81', 2, [0, -68], [-15, -42], [-13, -25], [0, -8], [15, -31], [13, -49]);
      path(g, null, brass, 3, [0, -53], [0, -12]);
    }
    g.rotate(PI / 3);
  }
  oval(g, 0, 0, 12, 12, p[2], brass, 2);
  g.restore();
}
function depth(g, d, p) {
  const r = d.r;
  const dark = gradient(g.createRadialGradient(0, 0, r - 14, 0, 0, 897), [p[1], p[2], p[1], p[0]]);
  g.fillStyle = dark;
  g.fillRect(-897, -897, 1794, 1960);
  // Sheets of falling magma, or hair-thin curtains of light in the two colder sisters.
  for (let j = 0; j < 30; j++) {
    const x = sin(j * 389) * 805,
      y = min(-153, -r + cos(j * 13) * 181),
      w = 13 + 29 * (1 + sin(j));
    const f = gradient(g.createLinearGradient(x, -800, x, y), [p[0], p[2] + '62', p[3] + '9e', p[2] + '36']);
    path(g, f, null, 0, [x - w, -815], [x + w, -815], [x + w * 0.83, y], [x - w * 1.6, y]);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = p[3] + '52';
      g.fillRect(x + sin(i * 14 + j) * w, -820, 1.8 + sin(i), 800 + y);
    }
  }
  for (let i = 0; i < 49; i++) {
    const x = -825 + i * 34,
      y = -r * 0.88 + sin(i * 21) * 113;
    outcrop(g, d, x, y, 23 + 18 * (1 + sin(i * 5)), 201 + 151 * sin(i * 0.51), p, i);
  }
  for (let i = 0; i < 94; i++) {
    const a = (tau * i) / 94;
    if (sin(a) > 0.82 || sin(a) < -0.85) continue;
    const k = r + 100 + 223 * (0.5 + 0.48 * sin(i * 773));
    outcrop(g, d, k * cos(a), k * sin(a), 27 + 32 * (1 + cos(i * 37)), 145 + 120 * sin(i * 185), p, i);
  }
}
function stone(g, d, p) {
  const r = d.r;
  // The near side of the basalt cut. Every facing is aligned with the ring above it.
  const cv = (a, f, z = 0) => [cos(a) * f, sin(a) * f + z];
  for (let i = 0; i < 55; i++) {
    const a = (PI * i) / 55,
      b = (PI * (i + 1)) / 55,
      h = 126 + 50 * sin(i * 32);
    path(
      g,
      gradient(g.createLinearGradient(0, r * 0.5, 0, r + h), [ink, i % 2 ? p[1] : p[0], p[2]]),
      ink,
      2,
      cv(a, r),
      cv(b, r),
      cv(b, r, h),
      cv(a, r, h),
    );
    path(g, null, p[3] + 'b1', 2, cv(a, r, h * 0.83), cv(a, r, h * 0.6), cv(a + 0.015, r, h * 0.38), cv(a + 0.015, r, 11));
  }
  g.save();
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.clip();
  const floor = gradient(g.createRadialGradient(0, 0, 10, 0, 0, r), [p[5], p[4], p[0]]);
  g.fillStyle = floor;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  const ring = (rad, l, w) => oval(g, 0, 0, rad, rad, null, l, w);
  // The three bell patterns have different rotational symmetry. Cell shading is deterministic.
  let last = 3;
  for (let row = 0; last < r; row++) {
    const end = last + 44,
      n = (row + 1) * (d.index === 0 ? 5 : d.index === 1 ? 7 : 6);
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + 0.48 * (row % 2))) / n,
        b = a + tau / n;
      g.beginPath();
      g.arc(0, 0, end, a, b);
      g.arc(0, 0, last, b, a, true);
      g.closePath();
      const rgb = sin(j * 49 + row * 115);
      g.fillStyle = rgb < 0 ? 'rgba(8,6,18,' + -rgb * 0.17 + ')' : 'rgba(237,221,234,' + rgb * 0.068 + ')';
      g.fill();
      g.strokeStyle = '#110e207d';
      g.lineWidth = 1.65;
      g.stroke();
      path(g, null, '#ffe1ac36', 1, cv(a + 0.008, last + 2), cv(a + 0.008, end - 1));
    }
    last = end;
  }
  const band = (r, w) => {
    ring(r, ink, w + 3.7);
    ring(r, brass, w);
    ring(r + 0.6, p[3], 1);
    ring(r - 2, '#502533', 1.7);
  };
  band(97, 4);
  band(222, 5);
  band(r - 45, 7);
  band(r - 10, 7);
  crest(g, d, p);
  const count = [9, 8, 12][d.index];
  for (let i = 0; i < count; i++) {
    const a = (i * tau) / count,
      k = PI / count;
    path(g, '#0f0d1a38', '#ca865297', 1.5, cv(a, 79), cv(a + k * 0.54, 146), cv(a, r - 75), cv(a - k * 0.54, 146));
    path(g, null, '#f9b66583', 2, cv(a - k * 0.66, r - 52), cv(a, 235), cv(a + k * 0.66, r - 52));
    path(g, '#211b27', brass, 2, cv(a, 171), cv(a + 0.067, 222), cv(a, 248), cv(a - 0.067, 222));
    path(g, p[3] + '9f', null, 0, cv(a, 195), cv(a + 0.029, 220), cv(a, 235), cv(a - 0.029, 220));
  }
  for (let i = 0; i < count * 5; i++) {
    const a = (tau * i) / (count * 5),
      t = sin(i * 29);
    g.save();
    g.translate(...cv(a, r - 28));
    g.rotate(a + PI / 2);
    path(g, null, i % 5 ? '#d8aa7688' : p[3], 2, [-6, -6], [0, 7], [6, -6]);
    path(g, null, brass, 1.4, [-6, 5], [7, t * 6]);
    g.restore();
  }
  for (let i = 0; i < 39; i++) {
    const a = (tau * i) / 39;
    let k = r,
      ang = a,
      last = cv(a, r);
    for (let j = 0; j < 5; j++) {
      k -= 15 + 9 * sin(i * 124 + j * 0.72);
      ang += 0.044 * cos(i * 174 + j * 4);
      const pt = cv(ang, k);
      path(g, null, ink, 5 - j * 0.8, last, pt);
      path(g, null, p[3] + 'c1', 2 - j * 0.43, last, pt);
      last = pt;
    }
  }
  for (let i = 0; i < 380; i++) {
    const a = i * 13.92,
      b = 1 + 1.4 * (1 + sin(i * 893)),
      l = (0.3 + sin(i * 94) * 0.69) * r;
    g.fillStyle = i % 3 ? '#1d14243d' : '#edd6a431';
    g.fillRect(cos(a) * l, sin(a) * l, b, b * 0.55);
  }
  g.restore();
  // Arch of fused stone at the far wall, with a suspended triangular jewel.
  for (const s of pair) {
    for (let i = 0; i < 12; i++) {
      const a = -0.16 - i * 0.106,
        f = r + 9 + 21 * (1 + sin(i * 51 + s));
      shard(g, s * cos(a) * f, sin(a) * f, 24 + 11 * sin(i * 34), 66 + 45 * sin(i * 3 + s), p[1], p[0], s * 21);
    }
    for (let j = 0; j < 3; j++) shard(g, s * (78 + 33 * j), -r + 30, 36 - j * 5, 201 - 39 * j, p[4], p[0], s * 26);
    path(g, null, brass, 4, [s * 96, -r - 137], [s * 41, -r - 89], [0, -r - 84]);
  }
  shard(g, 0, -r - 31, 31, 92, p[3], p[2], 0);
  g.save();
  g.translate(0, r + 120);
  oval(g, 0, 0, 95, 94, p[0], ink, 2);
  oval(g, 0, 0, 88, 87, p[4], brass, 3);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = gradient(g.createLinearGradient(-76, 0, 76, 0), [p[1], p[5], p[4], p[1]]);
    g.fillRect(-75, -172 + i * 18, 150, 18);
    path(g, null, ink, 1.6, [-76, -154 + i * 18], [76, -154 + i * 18]);
    path(g, null, brass, 2, [-64, -161 + i * 18], [64, -161 + i * 18]);
  }
  for (const s of pair) for (let k = 0; k < 3; k++) shard(g, s * 73, -138 + k * 55, 10, 21, p[3], p[2], s * 5);
  g.restore();
}
let plate, which;
export function cavePlate(d) {
  const p = shades[d.index],
    t = state.time;
  g.fillStyle = p[0];
  g.fillRect(cam.x, cam.y, W, H);
  if (d.index === 2) return kilnFloor(d, stone, p);
  if (which !== d) {
    const size = 1.26,
      c = stillCanvas(Math.ceil(1794 * size), Math.ceil(1960 * size));
    const q = c.getContext('2d');
    q.scale(size, size);
    q.translate(897, 897);
    depth(q, d, p);
    stone(q, d, p);
    plate = c;
    which = d;
  }
  g.drawImage(plate, d.x - 897, d.y - 897, 1794, 1960);
  g.save();
  g.translate(d.x, d.y);
  for (let i = 0; i < 93; i++) {
    const a = (tau * i) / 93;
    if (abs(a - PI / 2) < 0.17) continue;
    const c = (t * 0.32 + i * 37.149) % 1,
      x = cos(a) * (d.r + 63 + sin(i * 73) * 41),
      y = sin(a) * (d.r + 102) - 128 * c;
    if (i % 3 === 0) glow(x, y, 54 + sin(t * 3 + i) * 22, p[3], 0.25);
    g.globalAlpha = sin(c * PI);
    oval(g, x + 10 * sin(i + t * 4), y, 1.4, 3.6, p[3]);
  }
  g.restore();
}
export function bellGate(x, y, c, t) {
  shade(x, y + 6, 48, 22);
  g.save();
  g.translate(x, y);
  oval(g, 0, 1, 48, 19, ink, brass, 3);
  oval(g, 0, -3, 34, 14, '#211832', c, 2);
  for (let j = 0; j < 3; j++) {
    const f = (j / 3 + t * 0.43) % 1;
    g.globalAlpha = 1 - f;
    oval(g, 0, -7 - 42 * f, 24 + 19 * f, 11 + 6 * f, null, c, 2);
  }
  g.restore();
  glow(x, y - 7, 42, c, 0.47);
}
function mouth(d) {
  if (paintGate(['glass', 'mirror', 'kiln'][d.index], d.gate)) return;
  const { x, y } = d.gate,
    p = shades[d.index],
    big = d.index === 2;
  g.save();
  g.translate(x, y);
  const t = state.time;
  if (player.y < y && hypot(player.x - x, player.y - y) < 190) g.globalAlpha = 0.33;
  shade(0, 12, 124, 39);
  for (const s of pair) {
    for (let i = 0; i < 5; i++) {
      const h = (big ? 194 : 136) - i * 23 + 10 * sin(i * 72 + s);
      shard(g, s * (54 + i * 16), 15 - i * 3, 31, h, p[4], p[0], s * (5 + i * 8));
    }
    shard(g, s * 76, -8, 18, big ? 142 : 94, p[3], p[2], s * 29);
    shard(g, s * 90, 10, 12, 66, p[3], p[2], s * 28);
  }
  path(g, ink, '#21162b', 5, [-68, 1], [-58, -68], [0, -122], [58, -68], [68, 1]);
  for (let j = 0; j < 3; j++) {
    const k = 1 - j * 0.17;
    g.save();
    g.scale(k, k);
    path(g, null, j === 0 ? brass : p[4], 6, [-67, 4], [-54, -67], [0, -116], [54, -67], [67, 4]);
    g.restore();
  }
  for (const s of pair) {
    for (let j = 0; j < 4; j++) {
      const x = s * (9 + j * 12),
        y = -103 + j * 10;
      path(g, cream, ink, 1.6, [x - 6, y], [x + 7, y], [x + s * 5, y + 24 + 4 * sin(j)]);
    }
    if (big) {
      path(g, brass, ink, 3, [0, -119], [s * 48, -154], [s * 64, -211], [s * 69, -147], [s * 35, -108]);
      path(g, cream, null, 0, [s * 29, -138], [s * 48, -154], [s * 64, -211], [s * 58, -149]);
    }
    for (let j = 0; j < 3; j++) shard(g, s * (54 + j * 12), 17, 8, 24 + 13 * cos(j), cream, brass, 0);
  }
  for (let j = 0; j < 4; j++) {
    g.fillStyle = j % 2 ? p[4] : p[1];
    g.fillRect(-38 - j * 3, -17 + j * 8, 76 + j * 6, 8);
    g.fillStyle = brass;
    g.fillRect(-38 - j * 3, -16 + j * 8, 76 + j * 6, 1);
  }
  const eye = big ? -125 : -109;
  oval(g, 0, eye, 26, 19, ink, brass, 4);
  oval(g, 0, eye, 17, 8, p[3], p[2], 2);
  oval(g, 3 * cos(t * 1.22), eye, 4, 9, ink);
  const c = d.colour;
  glow(0, -42, 67, c, 0.27 + 0.09 * sin(t * 3));
  for (let j = 0; j < 24; j++) {
    const f = (t * 0.49 + j * 0.7146) % 1;
    g.save();
    g.globalAlpha *= sin(f * PI);
    oval(g, sin(j * 17 + t * 0.83) * 32 * (1 - f * 0.6), -16 - f * 63, 1.5, 2.18, c);
    g.restore();
  }
  plaque(d.name.toUpperCase(), 0, 36, '#ffe7b8');
  plaque(big ? 'MYTHIC DRAGON' : 'BELL TRIAL', 0, 54, c);
  g.restore();
}
let hooked = false;
export function drawDens() {
  if (plate) {
    plate.width = 0;
    plate = which = undefined;
    forgetKiln();
  }
  if (hooked) return;
  hooked = true;
  depthSource((add) => {
    for (const d of dens) {
      const { x, y } = d.gate;
      if (x > cam.x - 430 && x < cam.x + W + 430 && y > cam.y - 270 && y < cam.y + H + 620) add(y, mouth, d, liftOf(d.gate));
    }
  });
}
