// The water column. Chart X/Y place the wreck, reef and creatures. Each distant layer moves
// by a different fraction of the swimmer's displacement, including their vertical travel.
import { ctx as g, cam, W, H } from './canvas.js';
import { player, state, localSlot } from '../core/state.js';
import { hash2 as rand, terrainSmooth as smooth } from '../core/math.js';
import { chartPoint, hulk, inReef } from '../world/soundings.js';
import { rivers } from '../world/rivers.js';
import { light, linear } from './gradients.js';
import { openView } from './effects.js';
import { drawCrew } from './passage.js';
import { plane, stroke, gem, spot, box } from './travertine.js';
import { garden, caustics, city } from './nacre.js';
import { fish, shoal, leviathan, manta, jelly } from './seaLife.js';
import { still, art } from './battlePaint.js';
import { frontSettings } from '../save/settings.js';

const { cos, sin, floor } = Math,
  ice = '#bdfff5',
  gold = '#ffd581',
  abyss = '#050b22';
const bands = [
  [0, '#7affde', '#089ba8', '#096581'],
  [30, '#36ced9', '#08669e', '#063359'],
  [70, '#117bb6', '#0b3a79', '#0e1846'],
  [120, '#164081', '#141949', '#070a27'],
  [170, '#221c52', '#101036', '#08071e'],
  [232, '#0b2348', '#0b102a', '#180d2b'],
];
function colour(m, i) {
  const j = bands.findIndex((b, k) => k && m <= b[0]);
  if (j < 0) return bands.at(-1)[i];
  const a = bands[j - 1],
    b = bands[j],
    k = smooth(a[0], b[0], m);
  const mix = (c) => {
    const x = parseInt(a[i].slice(c, c + 2), 16);
    return Math.round(x + (parseInt(b[i].slice(c, c + 2), 16) - x) * k);
  };
  return 'rgb(' + [1, 3, 5].map(mix).join(',') + ')';
}
function canopy(t, m, left) {
  const f = 1 - smooth(18, 136, m);
  g.save();
  g.globalAlpha *= f;
  light(g, W * 0.52, -m * 1.2, W * 0.77, '#86ffff64', 0.74);
  g.restore();
  g.save();
  g.globalAlpha *= 0.25 + f * 0.75;
  const shine = linear(0, 0, 0, H, '#d6fffb32', '#97ffd70d', '#51ddef00');
  for (let i = -2; i <= W / 155 + 3; i++) {
    const x = i * 155 + 52 * sin(i * 53 + t * 0.33) - ((left * 0.024) % 155),
      a = (x - W * 0.58) * 0.65 - 120 + 60 * cos(t * 0.36 + i),
      w = 15 + 66 * rand(i, 34);
    plane(g, shine, x, -26, x + w, -26, x + a + w * 3, H, x + a, H);
    plane(g, shine, x - 19, -26, x - 14, -26, x + a - 37, H, x + a - 54, H);
  }
  g.restore();
  const level = H * 0.29 - m * 9;
  if (level < -60) return;
  g.save();
  g.globalAlpha *= 1 - smooth(7, 49, m);
  for (let i = 0; i < 160; i++) {
    const x = rand(i, 44) * W + 40 * sin(i + t * 0.34),
      k = rand(i, 33);
    const y = level - k * H * 0.3 + sin(t * 0.83 + i) * 6,
      w = 8 + rand(i, 83) * 74;
    plane(g, i % 3 ? '#a2fff752' : '#f0fffca3', x - w, y, x + 4, y - 3 - 5 * k, x + w, y - 3, x + 14, y + 2);
  }
  g.restore();
}
// Submerged basalt stacks recede into blue haze. A few are joined by eroded arches.
function stacks(left, top, m, t, k) {
  const pitch = k ? 470 : 310,
    x0 = left * (k ? 0.46 : 0.19),
    rise = top * (k ? 0.31 : 0.13) + m * (k ? 4 : 1.8);
  g.save();
  g.globalAlpha *= k ? 0.48 : 0.29;
  for (let i = floor(x0 / pitch) - 2; i <= (x0 + W) / pitch + 1; i++) {
    const seed = rand(i, 34 + k),
      x = i * pitch - x0;
    const h = H * (0.35 + 0.56 * seed) - sin(i * 51 + rise * 0.002) * 95 - (m - 60) * (k ? 1.14 : 0.55);
    g.save();
    g.translate(x, h);
    g.scale(0.67 + seed, 0.85 + seed);
    if (i % 4 === 1) {
      g.save();
      g.scale(pitch / (380 * (0.67 + seed)), 1);
      art(
        'M-34 150 L30 40 95 27 155 45 210 31 252 58 329 50 420 19 419 290 Q340 128 297 127 L273 193 267 120 Q118 73 62 206 L18 300Z',
        abyss,
      );
      g.restore();
    }
    plane(g, abyss, -203, H * 2, -131, 330, -87, 199, -68, 69, -55, 38, -50, 5, 22, -6, 66, 40, 88, 271, 128, 279, 211, H * 2);
    plane(g, '#19476c', -89, 191, -68, 69, -53, 39, -50, 5, 22, -6, -16, 48, -17, 168, -41, 109);
    for (let l = 0; l < 6; l++) {
      const b = rand(l, i),
        u = -51 + b * 76,
        y = -94 * rand(i, l) * b;
      plane(g, abyss, u - 4, 16, u + 8 * sin(t + l), y, u + 6, 15);
      if (k && b > 0.7) spot(g, u + 8 * sin(t + l), y, 2.5, 3, ice);
    }
    g.restore();
  }
  g.restore();
}
function vent(x, y, r, t) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  light(g, 0, -84, 174, '#f43da450');
  for (let i = -2; i < 3; i++) {
    const h = 50 + 46 * cos(i * 5),
      u = i * 18;
    plane(g, abyss, u - 24, 14, u - 11, -h, u + 9, -h, u + 28, 11);
    plane(g, '#553464', u - 11, -h, u - 4, -h, u - 12, 9, u - 19, 10);
    spot(g, u, -h, 11, 4, '#ff7274');
    spot(g, u, -h, 7, 2, gold);
    for (let j = 0; j < 5; j++) {
      const f = (t * 0.41 + j * 0.2 + rand(i, j)) % 1;
      gem(g, u + sin(6 * f + j) * f * 19, -h - f * 133, (1 - f) * 3, (1 - f) * 7, j % 2 ? '#fa4daf' : gold);
    }
  }
  g.restore();
}
function anemone(x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  light(g, 0, -36, 108, '#4c7aff70');
  for (let j = -7; j <= 7; j++) {
    const a = j * 3,
      k = j * 0.17 + 0.23 * sin(t * 1.42 + j * 0.45);
    const end = a + 50 * sin(k),
      h = -(38 + 28 * rand(j, 13)) * cos(k);
    g.beginPath();
    g.moveTo(a, 6);
    g.quadraticCurveTo(a + 13, h * 0.8, end, h);
    g.strokeStyle = j % 2 ? '#656be4' : '#956bcd';
    g.lineWidth = 4;
    g.stroke();
    spot(g, end, h, 3, 4, j % 3 ? '#5af8f0' : '#ffc39b');
  }
  g.restore();
}
// The submerged river bank follows the same bends and changing width as its surface.
function riverBed(left, top, t) {
  // The silt and sunbeams disappear under the bank. Keep schools in the channel, even on bends.
  box(g, left - 32, top - 96, W + 64, H + 160, '#041e30cc');
  g.beginPath();
  for (const { points } of rivers)
    for (let i = 0; i < points.length; i += 2) {
      const { x, y, w } = points[i];
      if (x < left - w || x > left + W + w || y < top - w - 80 || y > top + H + w) continue;
      g.moveTo(x + w + 11, y);
      g.arc(x, y, w + 11, 0, Math.PI * 2);
    }
  g.save();
  g.clip();
  box(g, left - 32, top - 96, W + 64, H + 160, '#1b9290');
  caustics(left, top - 80, W, H + 80, t, 0.98);
  g.restore();
  for (const { points } of rivers)
    for (let i = 0; i < points.length; i += 2) {
      const { x, y, w, dx, dy } = points[i];
      if (x < left - 420 || x > left + W + 420 || y < top - 420 || y > top + H + 420) continue;
      if (i % 10 === 0) {
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(dy, dx));
        for (let j = 0; j < 6; j++) {
          const angle = t * 0.42 + i * 1.48 + j * 0.28;
          fish(
            g,
            sin(angle) * 88 + rand(i, j) * 48,
            cos(angle * 2) * w * 0.28 + rand(j, i) * 35 - 17,
            0.57 + rand(i, j) * 0.43,
            Math.atan2(-sin(angle * 2) * 0.48, cos(angle)),
            t + j,
            j % 3,
          );
        }
        g.restore();
      }
      for (const k of [-1, 1]) {
        g.save();
        g.translate(x - dy * w * k, y + dx * w * k);
        g.rotate(Math.atan2(dy, dx));
        g.scale(k, k);
        const h = rand(i, k) * 50;
        plane(g, '#042135db', -56, h, 4, -4, 48, 11, 107, 253, -102, 264);
        plane(g, '#0e4957', -55, h, 4, -4, 44, 10, 21, 26, -27, h + 14);
        plane(g, '#408175', -31, 21, 0, 0, 21, 8, -6, 16);
        for (let n = 0; n < 4; n++) {
          const u = n * 12 - 23,
            b = rand(i, n) * 46 + 13,
            l = sin(t * 2 + i + n * 0.47) * 13;
          g.beginPath();
          g.moveTo(u - 5, h + 5);
          g.quadraticCurveTo(u - l, 0, u + 7 + l, -b);
          g.quadraticCurveTo(u - l + 14, 0, u + 7, h + 4);
          g.fillStyle = n % 2 ? '#368b70' : '#75be89';
          g.fill();
        }
        g.restore();
      }
    }
}
function floorArt(left, top, p, v, t) {
  const m = v.metres,
    dist = v.floor - m,
    amount = 1 - smooth(5, 68, dist);
  if (!amount) return;
  const reef = inReef(p.x, p.y);
  g.save();
  g.globalAlpha *= amount;
  g.translate(0, dist * 6);
  if (reef < 1.75) city(p, left, top, W, H, t, v.depth, localSlot.progress);
  if (v.floor === 12) {
    riverBed(left, top, t);
    g.restore();
    return;
  }
  const deep = v.floor > 85;
  for (let i = floor(left / 315) - 1; i < (left + W) / 315 + 1; i++)
    for (let j = floor((top - dist * 6) / 232) - 1; j < (top + H) / 232 + 1; j++) {
      const k = rand(i, j),
        x = (i + rand(j, i + 5)) * 315,
        y = (j + rand(i + 7, j)) * 232;
      if (inReef(x, y) < 1.05 || Math.hypot(x - hulk.x, y - hulk.y) < 290) continue;
      light(g, x, y, 275, deep ? '#1e2e696e' : '#51f7e94b', 0.7);
      spot(g, x, y, 104, 25, '#04142e62');
      for (let l = 0; l < 7; l++) {
        const u = x + rand(i, l) * 138 - 68,
          w = y + rand(l, j) * 37 - 16,
          s = 6 + rand(l, i) * 23;
        plane(
          g,
          deep ? '#111232' : '#0c3860',
          u - s,
          w,
          u - s * 0.56,
          w - s,
          u + s * 0.5,
          w - s * 0.9,
          u + s,
          w,
          u,
          w + s * 0.33,
        );
        plane(g, deep ? '#393656' : '#31849a', u - s, w, u - s * 0.56, w - s, u + s * 0.5, w - s * 0.9, u, w - s * 0.25);
      }
      if (k > 0.67) {
        if (!deep) garden(x, y, (i + j * 11) & 7, t, 0.65 + k * 0.57);
        else if (k > 0.935) vent(x, y, k * 1.5, t);
        else anemone(x, y, k * 1.3, t);
      } else if (k < 0.23) {
        for (let b = -2; b < 3; b++) {
          const u = x + b * 12,
            h = rand(i, b) * 104 + 28,
            a = 17 * sin(b * 0.4 + t * 0.96);
          g.beginPath();
          g.moveTo(u - 5, y);
          g.bezierCurveTo(u - 25, y - h * 0.25, u + a, y - h * 0.53, u + a * 2, y - h);
          g.bezierCurveTo(u + a + 16, y - h * 0.38, u - 10, y - h * 0.32, u + 8, y);
          g.fillStyle = deep ? '#39377b' : b % 2 ? '#0c907c' : '#40c48a';
          g.fill();
        }
      }
    }
  if (m < 60 && reef >= 1) caustics(left, top - dist * 6, W, H, t, 0.77 * (1 - smooth(17, 60, m)));
  if (Math.abs(p.x - hulk.x) < W / 2 + 500 && Math.abs(p.y - hulk.y) < H / 2 + 500) wreck(t, localSlot.progress.aurelia);
  g.restore();
}
function wreck(t, looted) {
  g.save();
  g.translate(hulk.x, hulk.y);
  g.save();
  g.translate(-62, -71);
  g.rotate(-0.21);
  still('Aurelia wreck', 780, 570, 415, () => {
    const wood = '#643f40',
      rim = '#b87b56';
    spot(g, 0, 42, 347, 81, '#07142784');
    for (const i of [-1, 1]) {
      g.save();
      g.translate(i * 156, 0);
      g.scale(i, 1);
      g.rotate(i * 0.13);
      stroke(g, 14, wood, -25, -22, -64, -325);
      stroke(g, 4, rim, -27, -26, -66, -322);
      stroke(g, 10, wood, -153, -243, 48, -275);
      art(
        'M-147 -238 L45 -271 Q87 -207 16 -102 L15 -167 -20 -82 -44 -144 -64 -100 -70 -135 -126 -108 Q-87 -172 -147 -238',
        '#5996a0',
        '#0b293a',
        4,
      );
      art('M-122 -229 L22 -249 Q45 -210 7 -152 L-7 -177 -46 -130 -41 -158 -92 -148 Q-70 -180 -122 -229', '#31748e');
      gem(g, -41, -206, 31, 39, '#c5b681');
      gem(g, -41, -206, 23, 31, '#286181');
      stroke(g, 3, '#091f34', -140, -52, -63, -310, 149, -93);
      for (let j = 0; j < 6; j++) stroke(g, 12, wood, -106 + j * 41, 14, -141 + j * 42, -122 - rand(j, i) * 30);
      art(
        'M-178 20 L-115 -8 -166 -19 -98 -46 -150 -70 Q-20 -54 164 -117 L191 -153 197 -111 86 37 -118 41Z',
        linear(0, -75, 0, 49, wood, '#12182d'),
        abyss,
        6,
      );
      for (let j = 0; j < 4; j++)
        stroke(g, 4, j === 0 ? rim : '#312839', -103, -56 + 20 * j, 50, -66 + 24 * j, 156 - j * 20, -104 + 28 * j);
      for (let j = 0; j < 5; j++) {
        spot(g, j * 38 - 73, -28 - j * 3, 12, 13, rim);
        spot(g, j * 38 - 73, -28 - j * 3, 9, 10, abyss);
      }
      g.restore();
    }
  });
  g.restore();
  garden(-227, 38, 2, t);
  garden(164, -41, 1, t, 0.92);
  if (!looted) {
    light(g, 0, -30, 170, '#ffdf6590');
    plane(g, linear(0, -176, 0, 0, '#ffda7100', '#ffda71ac'), -76, -212, 75, -212, 21, -8, -20, -8);
    for (let i = 0; i < 19; i++) {
      const f = (i / 19 + t * 0.33) % 1;
      gem(g, cos(i * 28 + f) * 51, -f * 196, 2, 5, gold);
    }
  }
  box(g, -36, -39, 72, 45, abyss);
  box(g, -32, -36, 64, 37, '#8c4233');
  for (const i of [-28, 22]) box(g, i, -38, 7, 43, gold);
  box(g, -34, -25, 68, 4, gold);
  gem(g, 0, -22, 7, 9, looted ? abyss : gold);
  if (looted) box(g, -31, -45, 62, 21, abyss);
  g.restore();
}
function drift(left, top, m, t, p, river) {
  const fine = frontSettings.quality !== 'low';
  const y0 = top * 0.72 + m * 7,
    x0 = left * 0.72;
  if (!river)
    for (let i = floor(x0 / 670) - 1; i < (x0 + W) / 670 + 1; i++)
      for (let j = floor(y0 / 375) - 1; j < (y0 + H) / 375 + 1; j++) {
        const seed = rand(i + 8, j),
          x = 670 * (i + seed) - x0 + sin(t * 0.26 + seed * 30) * 115,
          y = (j + rand(i, j + 4)) * 375 - y0 + 36 * cos(t * 0.46 + i);
        if (x < -350 || x > W + 350 || y < -220 || y > H + 210) continue;
        g.save();
        g.globalAlpha *= seed > 0.85 ? 0.38 : 0.86;
        if (seed > 0.89)
          leviathan(g, x, y, t + i, 1.12 + seed * 0.5, Math.atan2(-16 * sin(t * 0.46 + i), 30 * cos(t * 0.26 + seed * 30)));
        else if (seed > 0.74 && m < 86) manta(g, x, y, t, 1);
        else if (m > 74 || seed < 0.28) {
          const palette = seed < 0.29 ? ['#51edf768', '#a7fcfdc7', '#4cccfaa0', '#fffecf90'] : undefined;
          for (let k = 0; k < (fine ? 3 : 1); k++)
            jelly(g, x + k * 43, y + cos(i + k * 5) * 48, t, 0.4 + 0.5 * rand(i, k), i + 18 * j + k, palette);
        } else shoal(g, x, y, seed, t, fine ? 10 : 5, 0.78, { x: p.x - left, y: p.y - top });
        g.restore();
      }
  for (let i = 0; i < (fine ? 182 : 65); i++) {
    const k = rand(i, 241);
    const x = (rand(i, 46) * W - left * (0.16 + k * 0.74) + sin(t * 0.3 + i) * 18) % W,
      y = (rand(i, 184) * H - (top * 0.34 + m * 9) * (0.36 + k) - t * (6 + k * 11)) % H;
    gem(g, x < 0 ? x + W : x, y < 0 ? y + H : y, 0.5 + k * 1.2, 0.72 + k * 1.9, i % 3 ? '#b1fcff67' : '#a799ff9f');
  }
}
export function underwater(drawMember, combat) {
  const p = chartPoint(player),
    v = player.voyage,
    m = v.metres,
    t = state.time;
  const sx = player.x - p.x,
    sy = player.y - p.y,
    left = cam.x - sx,
    top = cam.y - sy;
  openView(g);
  g.translate(cam.x, cam.y);
  g.lineCap = g.lineJoin = 'round';
  g.globalAlpha *= smooth(0, 8, m);
  box(g, -36, -36, W + 72, H + 72, linear(0, 0, 0, H, colour(m, 1), colour(m, 2), colour(m, 3)));
  canopy(t, m, left);
  stacks(left, top, m, t, 0);
  stacks(left, top, m, t, 1);
  g.save();
  g.translate(-left, -top);
  floorArt(left, top, p, v, t);
  g.restore();
  drift(left, top, m, t, p, v.floor === 12);
  g.translate(-left, -top);
  light(g, p.x, p.y, 307, '#41e7ff34');
  combat(v, t, p);
  g.translate(-sx, -sy);
  drawCrew(drawMember, p, sx, sy, true);
  g.restore();
}
export function gauge(v) {
  const h = Math.min(H * 0.36, 330),
    u = h * (v.metres / (v.floor || 1));
  g.save();
  g.translate(W * 0.035, H * 0.49 - h / 2);
  g.font = 'bold 15px Georgia';
  g.textAlign = 'left';
  g.fillStyle = ice;
  g.fillText('0 m', -6, -13);
  g.fillText(Math.round(v.floor) + ' m', -6, h + 24);
  box(g, -4, -3, 9, h + 6, '#02132ca3');
  box(g, -2, 0, 4, h, linear(0, 0, 0, h, ice, '#4ab1ff', '#a06afe'));
  for (let i = 0; i <= 20; i++) stroke(g, 1.5, i % 5 ? '#c2eeff92' : ice, 6, (h * i) / 20, i % 5 ? 11 : 18, (h * i) / 20);
  g.translate(0, u);
  plane(g, '#041329ee', 6, 0, 24, -16, 87, -16, 93, 0, 87, 16, 24, 16);
  gem(g, 0, 0, 8, 10, gold);
  gem(g, 0, 0, 4, 6, abyss);
  g.fillStyle = gold;
  g.fillText(Math.round(v.metres) + ' m', 30, 5);
  g.restore();
}
