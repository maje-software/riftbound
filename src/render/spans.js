// Profiled masonry, stepped approaches and pierced natural arches. Both road levels use the simulation's support heights.
import { spans, riseAt } from '../world/spans.js';
import { terrainZ } from '../world/elevation.js';
import { state, player } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { ctx as g, W, H, cam } from './canvas.js';

const materials = {
  abbey: ['#282137', '#564355', '#907167', '#c3a580', '#ebcf97', '#ffb638'],
  citadel: ['#1c1b35', '#373451', '#5d6584', '#9097ab', '#d0ccd4', '#66dcff'],
  ruin: ['#1f1a35', '#413354', '#64527c', '#9383a7', '#c3b2c7', '#c576fc'],
  basalt: ['#231925', '#412a37', '#805054', '#ae7664', '#d09569', '#ff5e1b'],
  root: ['#162733', '#25393c', '#515b43', '#839458', '#b7be75', '#b3ef6a'],
  ice: ['#192840', '#324c72', '#6482a5', '#8fc4d3', '#d2edfa', '#98ecff'],
};
function poly(c, ...pts) {
  g.fillStyle = c;
  g.beginPath();
  for (const p of pts) g.lineTo(...p);
  g.closePath();
  g.fill();
}
function line(c, w, ...pts) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  for (const p of pts) g.lineTo(...p);
  g.stroke();
}
function stone(x, y, r, c, w) {
  const d = hash2(x, y);
  poly(
    c,
    [x - r, y + 7],
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r, y - 3],
    [x + r * 0.38, y + r * 0.22],
  );
  poly(
    w,
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r * 0.22, y - r * d * 0.59],
    [x - r * 0.33, y - r * 0.43],
  );
}
function lamp(x, y, c, seed) {
  const t = state.time,
    h = 7 * Math.sin(t * 4 + seed);
  poly(c[0], [x - 12, y + 1], [x - 4, y - 25], [x + 5, y - 25], [x + 11, y + 1]);
  g.fillStyle = c[4];
  g.fillRect(x - 11, y - 21, 22, 6);
  g.fillStyle = c[1];
  g.fillRect(x - 8, y - 33, 16, 12);
  poly(c[0], [x - 12, y - 33], [x, y - 51], [x + 12, y - 33]);
  g.fillStyle = c[5];
  g.fillRect(x - 5, y - 33, 10, 10);
  const blur = g.createRadialGradient(x, y - 29, 2, x, y - 29, 52 + h);
  blur.addColorStop(0, '#fffcdcdd');
  blur.addColorStop(0.27, c[5] + '9c');
  blur.addColorStop(1, c[5] + '00');
  g.fillStyle = blur;
  g.fillRect(x - 60, y - 89, 120, 120);
}
function flag(x, y, c, seed) {
  line(c[0], 6, [x, y], [x, y - 97]);
  line(c[4], 2, [x - 1, y], [x - 1, y - 96]);
  for (let i = 0; i < 9; i++) {
    const uv = (j, k) => [x + j * 7, y - 91 + Math.sin(j * 0.6 - state.time * 3 + seed) * j * 0.76 + k];
    poly(
      i === 1 || i === 6 ? c[4] : i % 6 < 3 ? '#a62d42' : '#841f34',
      uv(i, 0),
      uv(i + 1, 0),
      uv(i + 1, i === 8 ? 10 : 24),
      uv(i, 24),
    );
  }
  stone(x, y - 98, 6, c[5], c[4]);
}
function gemRune(x, y, c) {
  poly('#28162e', [x - 14, y], [x, y - 23], [x + 14, y], [x, y + 23]);
  poly(c, [x - 8, y], [x, y - 17], [x + 8, y], [x, y + 17]);
  line('#ffffff', 2, [x - 7, y], [x, y - 15], [x + 6, y]);
}
function vault(s) {
  const c = materials[s.style],
    natural = ['root', 'ice', 'basalt'].includes(s.style),
    h = s.h / 2;
  const z = (u, d) => terrainZ(s.cx + u, s.cy + d);
  const pt = (u, d, dy = 0) => [u, d - z(u, d) - riseAt(s, s.cx + u) + dy];
  const ground = (u, d) => [u, d - z(u, d)];
  const n = 2 * Math.ceil(s.len / 28),
    w = (2 * s.len) / n;
  g.save();
  g.lineJoin = 'round';
  g.translate(s.cx, s.cy);
  for (let j = 0; j < n; j++) {
    const a = -s.len + j * w,
      b = a + w;
    poly('#10132958', ground(a, -h), ground(b, -h), ground(b, h + 19), ground(a, h + 19));
  }
  // Back and front voussoirs. A deep opening with the live road and cave entrance visible in the middle.
  const gap = 125;
  for (const d of [-h + 8, h]) {
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 13; j++) {
        const a = (gap + 26 + (j * (s.len - gap - 26)) / 13) * sign,
          b = (gap + 26 + ((j + 1) * (s.len - gap - 26)) / 13) * sign;
        poly(d < h ? c[0] : c[1], pt(a, d), pt(b, d), ground(b, d), ground(a, d));
        if (d < h) continue;
        const rows = Math.ceil((ground(a, d)[1] - pt(a, d)[1]) / 18);
        for (let i = 0; i < rows; i++) {
          const x = a + sign * w * 0.39;
          const [u, y] = ground(x, d);
          if (natural) stone(u + sign * 3, y - 19 * i, 18 + hash2(i, j) * 9, i % 3 === 0 ? c[1] : c[2], c[3]);
          else {
            const v = Math.min(a, b);
            g.fillStyle = c[(i + j) % 3 === 2 ? 1 : 2];
            g.fillRect(v, y - 18 * i - 17, Math.abs(a - b) - 1, 16);
            g.fillStyle = c[0] + '93';
            g.fillRect(v, y - 18 * i - 3, Math.abs(a - b), 3);
          }
        }
      }
    }
    const arch = (i, r) => {
      const a = (Math.PI * i) / 22,
        x = Math.cos(a) * (gap + r);
      return [x, d - z(x, d) - Math.sin(a) * (s.rise - 38 + r)];
    };
    for (let i = 0; i < 22; i++) {
      poly(c[0], arch(i, 0), arch(i + 1, 0), pt(arch(i + 1, 0)[0], d), pt(arch(i, 0)[0], d));
      poly(c[1], arch(i, 20), arch(i + 1, 20), pt(arch(i + 1, 20)[0], d), pt(arch(i, 20)[0], d));
    }
    for (let i = 0; i < 22; i++) {
      const p = [arch(i, 0), arch(i, 27), arch(i + 1, 27), arch(i + 1, 0)];
      poly(c[i === 10 || i === 11 ? 4 : 2 + (i % 2)], ...p);
      line(c[0], 1.8, p[0], p[1], p[2]);
      line(c[4], 2, p[1], p[2]);
    }
  }
  // Follow the terrain at every tread, including the underside shadow and back parapet.
  for (let j = 0; j < n; j++) {
    const a = -s.len + j * w,
      b = a + w;
    poly(c[0], pt(a, -h, -5), pt(b, -h, -5), pt(b, h, 15), pt(a, h, 15));
    for (let i = 0; i < 5; i++) {
      const d = -h + (i * 2 * h) / 5,
        e = d + (2 * h) / 5;
      const col = hash2(i, j);
      poly(c[col < 0.24 ? 2 : 3], pt(a, d + 1), pt(b - 0.8, d + 1), pt(b - 0.8, e), pt(a, e));
      line(c[4] + '89', 2, pt(a, d + 1), pt(a, e));
      if (!natural && (i === 0 || i === 4)) {
        const t = i === 0 ? e - 6 : d + 5;
        line(c[4] + 'c9', 3, pt(a, t), pt(b, t));
      }
      if (natural && col < 0.4) line(c[1], 2, pt(a, d + 4), pt(a + 17, e - 8), pt(a + 13, e));
    }
    for (const d of [-h, h]) {
      poly(c[2], pt(a, d, -7), pt(b - 1, d, -7), pt(b - 1, d, 9), pt(a, d, 9));
      line(c[4], 4, pt(a, d, -7), pt(b, d, -7));
      if (natural && hash2(j, d) > 0.45) stone(...pt(a, d), 8 + hash2(d, j) * 14, c[2], c[4]);
    }
  }
  if (natural) {
    // Irregular rock caps ride on either side of a narrow footpath, leaving the tunnel clear.
    for (const d of [-h, h])
      for (let j = 0; j < n; j++) {
        const u = -s.len + j * w;
        const [x, y] = pt(u, d);
        const r = (14 + hash2(j, 77) * 29) * (1 - Math.pow(Math.abs(u) / s.len, 3));
        if (s.style === 'root') {
          for (let k = 0; k < 3; k++) {
            const v = r * (1 - k * 0.23);
            g.beginPath();
            g.fillStyle = ['#152c2d', '#416442', '#7b9842'][k];
            g.ellipse(x, y - k * 5, v * 1.23, v * 0.57, 0, 0, Math.PI * 2);
            g.fill();
          }
          if (j % 3 === 0) stone(x, y - 23, 7, '#ffb143', '#ffde68');
        } else {
          stone(x, y + r * 0.11, r, c[1], c[3]);
          stone(x + r * 0.4, y + 6, r * 0.78, c[2], c[4]);
        }
      }
  }
  for (const sign of [-1, 1]) {
    if (s.style === 'abbey' || s.style === 'ruin') {
      const [x, y] = pt(sign * (s.style === 'abbey' ? 255 : 160), -h);
      const high = s.style === 'abbey' ? 112 : sign > 0 ? 104 : 59;
      g.fillStyle = c[0];
      g.fillRect(x - 28, y - high, 56, high);
      for (let i = 0; i < high - 10; i += 15) {
        g.fillStyle = i % 2 ? c[2] : c[3];
        g.fillRect(x - 21, y - i - 13, 42, 13);
      }
      g.fillStyle = c[4];
      g.fillRect(x - 32, y - high - 6, 64, 11);
      if (s.style === 'abbey') {
        poly('#26244c', [x - 38, y - high - 4], [x, y - high - 74], [x + 38, y - high - 4]);
        poly('#39728e', [x - 34, y - high - 8], [x, y - high - 74], [x + 5, y - high - 8]);
        stone(x, y - high - 72, 8, '#d18e3b', '#ffdc82');
        g.fillStyle = '#39212d';
        g.fillRect(x - 8, y - high + 22, 16, 38);
        g.fillStyle = '#ffcd6b';
        g.fillRect(x - 4, y - high + 26, 8, 29);
      } else {
        gemRune(x, y - high - 34 + 4 * Math.sin(state.time), c[5]);
      }
    }
    for (const d of [-h, h]) {
      for (const x of [sign * s.half, sign * (s.len - 38)]) lamp(...pt(x, d), c, x);
    }
    if (s.style === 'citadel') flag(...pt(sign * 200, -h), c, sign);
    if (natural || s.style === 'ruin') {
      for (let i = 0; i < 15; i++) {
        const [x, y] = pt(sign * (125 + i * 14), h);
        const len = (0.25 + hash2(i, s.cx) * 0.75) * 61;
        if (s.style === 'ice') poly('#b7edffe6', [x - 6, y], [x + 6, y], [x - 2, y + len]);
        else if (s.style === 'basalt') {
          line('#fb6129', 3, [x, y + 9], [x + 3, y + len * 0.35], [x, y + len * 0.7]);
        } else {
          const dx = 3 * Math.sin(state.time * 1.4 + i);
          line('#304530', 3, [x, y], [x + dx, y + len]);
          for (let j = 0; j < 4; j++) stone(x + dx * (0.26 * j), y + j * 0.25 * len, 5, '#47713c', '#90a34a');
        }
      }
    }
    if (s.style === 'citadel' && s.rise > 100) {
      const [x, y] = pt(213 * sign, h),
        bottom = ground(x, h)[1];
      const a = g.createLinearGradient(x, y, x, bottom);
      a.addColorStop(0, '#79d5ef');
      a.addColorStop(1, '#b4fffca1');
      poly(a, [x - 18, y], [x + 18, y], [x + 24, bottom], [x - 21, bottom]);
      for (let i = 0; i < 15; i++) {
        const u = (state.time * 1.1 + hash2(i, 1)) % 1,
          v = x + Math.sin(i * 2.3) * 16;
        line('#eeffffa6', 1.6, [v, y + u * u * 85], [v, bottom - 84 + u * u * 84]);
        g.fillStyle = '#deffff7c';
        g.beginPath();
        g.ellipse(v + Math.sin(i) * 11, bottom, 10, 4 + u * 6, 0, 0, 6.29);
        g.fill();
      }
    }
  }
  const [x, y] = pt(0, h, 18);
  poly(c[0], [x - 14, y - 13], [x + 14, y - 13], [x + 11, y + 9], [x, y + 20], [x - 12, y + 9]);
  poly(c[5], [x, y - 9], [x + 6, y], [x, y + 13], [x - 6, y]);
  g.restore();
}
export function drawSpans() {
  for (const s of spans)
    if (s.cx + s.len > cam.x - 180 && s.cx - s.len < cam.x + W + 180 && s.cy > cam.y - 120 && s.cy < cam.y + H + 530) {
      g.save();
      // Cutaway only as the hero passes underneath. Preserve the silhouette and combat warnings.
      if (!player.alt && player.surfaceId !== s.id && Math.abs(player.x - s.cx) < s.len) {
        const y = player.y - s.cy;
        g.globalAlpha = 1 - 0.58 * Math.max(0, Math.min(1, (y + 245) / 85, (110 - y) / 64));
      }
      vault(s);
      g.restore();
    }
}
