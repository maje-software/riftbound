// Underground landmarks and the playable carillon. All motion is derived from game time.
import { structure } from './masonry.js';
import { plant as floraStamp } from './silva.js';
import { state, player } from '../core/state.js';
import { prettyKey } from '../ui/bindings.js';
import { progress } from '../player/progress.js';
import { hash2 } from '../core/math.js';
import { enemies } from '../world/map.js';
import { belfries, noteColors, pitches, tune, hallEdge, inCave } from '../world/caves.js';
import { ctx as g } from './canvas.js';
import { glow, plaque } from './landscape.js';
import { oval as o, shape as p, line as l } from './horses.js';
const ink = '#161125',
  brass = '#dd9352',
  ivory = '#ffe9ae',
  tau = Math.PI * 2;
const colors = { foundry: '#f6b364', forge: '#ff7640', pearl: '#6bffdc', silk: '#dd95ff', choir: '#8cafff' };
function ring(x, y, w, h, c, k = 2, a = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, a, 0, tau);
  g.strokeStyle = c;
  g.lineWidth = k;
  g.stroke();
}
function star(x, y, w, c) {
  p(
    c,
    [x, y - w],
    [x + w * 0.21, y - w * 0.22],
    [x + w * 0.76, y],
    [x + w * 0.21, y + w * 0.22],
    [x, y + w],
    [x - w * 0.21, y + w * 0.22],
    [x - w * 0.76, y],
    [x - w * 0.21, y - w * 0.22],
  );
}
function cog(x, y, r, speed) {
  g.save();
  g.translate(x, y);
  g.rotate(state.time * speed);
  ring(0, 0, r, r, ink, 16);
  ring(0, 0, r, r, brass, 9);
  ring(0, 0, r - 4, r - 4, '#77464e', 4);
  for (let i = 0; i < 18; i++) {
    g.rotate(tau / 18);
    if (i % 3 === 0) {
      l(ink, 14, [0, 0], [0, r - 1]);
      l('#c37d4b', 7, [0, 0], [0, r]);
      o(0, r, 4, 4, ivory);
    }
    p('#9a5351', [-8, r + 2], [-5, r + 17], [7, r + 17], [8, r + 2]);
    l(brass, 3, [-7, r + 5], [-5, r + 16], [7, r + 16]);
  }
  o(0, 0, 14, 14, ink);
  o(0, 0, 10, 10, brass);
  star(0, 0, 8, ivory);
  g.restore();
}
function chain(x, y, toX, toY, links) {
  const a = Math.atan2(toY - y, toX - x);
  for (let i = 0; i <= links; i++) {
    const k = i / links;
    ring(x + k * (toX - x), y + k * (toY - y), 8, i % 2 ? 3 : 6, i % 2 ? '#43324a' : '#b68464', 3, a);
  }
}
function pipes(x, y, scale, col) {
  const t = state.time;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  p(ink, [-138, 9], [-133, -44], [0, -197], [133, -44], [138, 9], [0, 32]);
  for (let i = -6; i <= 6; i++) {
    const dx = i * 19,
      h = 181 - Math.abs(i) * 15 + 10 * Math.sin(i * 1.2),
      dy = 12 - Math.abs(i) * 2;
    g.fillStyle = ink;
    g.fillRect(dx - 10, dy - h, 20, h + 10);
    g.fillStyle = '#944c47';
    g.fillRect(dx - 8, dy - h, 16, h + 6);
    g.fillStyle = '#ffc586';
    g.fillRect(dx - 6, dy - h, 4, h);
    o(dx, dy - h, 10, 5, brass);
    o(dx, dy - h - 1, 7, 3, ink);
    l(ivory, 3, [dx - 8, dy - h + 7], [dx + 8, dy - h + 7]);
    for (let j = 0; j < 2; j++) {
      const f = (t * 0.44 + j / 2 + i * 0.32 + 10) % 1;
      g.globalAlpha = 1 - f;
      star(dx + 7 * Math.sin(t + f * 5 + i), dy - h - 3 - f * 60, 5 + f * 3, col);
    }
    g.globalAlpha = 1;
  }
  l(brass, 9, [-132, -7], [0, 15], [132, -7]);
  l(ivory, 3, [-132, -10], [0, 12], [132, -10]);
  glow(0, -27, 84, col, 0.46);
  ring(0, -22, 33, 33, ink, 11);
  ring(0, -22, 33, 33, brass, 5);
  star(0, -22, 24, col);
  g.restore();
}
function moth(x, y, s, c, t) {
  g.save();
  g.translate(x, y);
  g.rotate(0.3 * Math.cos(t));
  g.scale(s, s);
  for (const dir of [-1, 1]) {
    g.save();
    g.scale(dir * (0.64 + 0.3 * Math.sin(t * 4)), 1);
    p(ink, [0, -6], [16, -22], [54, -35], [44, -7], [29, 7], [40, 26], [27, 43], [15, 27], [0, 11]);
    p('#733c8e', [1, -4], [14, -18], [49, -30], [40, -6], [22, 7], [36, 27], [27, 35], [0, 10]);
    p(c, [3, -5], [21, -18], [41, -25], [27, -5], [12, 1]);
    o(28, -12, 9, 8, ink);
    o(28, -12, 5, 5, '#95ffff');
    star(23, 18, 10, c);
    l(c, 2, [0, -11], [5, -19], [14, -25]);
    g.restore();
  }
  o(0, 1, 6, 18, ink);
  o(0, -8, 4, 6, ivory);
  g.restore();
}
function eye(x, y, s, c) {
  const t = state.time;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let i = 0; i < 16; i++) {
    g.save();
    g.rotate((i * tau) / 16);
    const a = 13 * Math.sin(t + i * 1.6);
    p('#152238', [55, -10], [104 + a, -26], [126 + a, 0], [103 + a, 23], [58, 10]);
    p('#315260', [65, -6], [113 + a, -19], [104 + a, 10], [62, 8]);
    star(97 + a, 0, 9, c);
    g.restore();
  }
  o(0, 0, 88, 88, ink);
  ring(0, 0, 85, 85, brass, 5);
  glow(0, 0, 115, c, 0.75);
  g.scale(1, Math.max(0.035, Math.min(1, 5 - 4.97 * Math.cos(t * 1.2))));
  o(0, 0, 78, 57, c);
  o(0, 0, 62, 55, '#287582');
  o(9 * Math.sin(t), 0, 27, 53, ink);
  o(-19, -25, 15, 9, '#fffcef', -0.5);
  o(-36, -13, 6, 5, '#cffffe');
  g.restore();
}
function silk(h, col) {
  const t = state.time;
  g.save();
  g.translate(0, -h.r * 0.43);
  g.scale(1, 0.79);
  for (let j = 0; j < 13; j++) {
    g.rotate(tau / 13);
    l('#efd7fe70', 2, [0, 0], [0, -231]);
    for (let k = 0; k < 6; k++) {
      const r = 52 + k * 32;
      g.beginPath();
      g.moveTo(0, -r);
      g.quadraticCurveTo(r * 0.21, -r * 0.84, Math.sin(tau / 13) * r, -Math.cos(tau / 13) * r);
      g.strokeStyle = '#deb6eb80';
      g.lineWidth = 1.6;
      g.stroke();
    }
  }
  glow(0, 0, 200, col, 0.5);
  moth(0, 0, 2.6, col, t);
  g.restore();
  for (let j = 0; j < 8; j++) {
    const a = t * (0.3 + j * 0.02) + j * 0.787;
    moth(Math.cos(a) * h.r * 0.61, Math.sin(a) * h.r * 0.53, 0.27 + 0.09 * (j % 3), j % 2 ? col : '#98ebff', t * 1.7 + j * 4);
  }
}
function altar(b) {
  const pgr = progress(),
    t = state.time,
    keys = pgr.resonators || [];
  const c = noteColors[b.note],
    lit = b.play ? pgr.choir || keys.length === 3 : keys.includes(b.note);
  const guarded = !b.play && enemies.some((e) => e.bellNote === b.note && e.hp > 0);
  g.save();
  g.translate(b.x, b.y);
  o(0, 9, 63, 23, '#130d23b0');
  ring(0, 0, 73, 42, c + '88', 2);
  for (const d of [-1, 1]) {
    l(ink, 16, [d * 49, 4], [d * 49, -108], [0, -132]);
    l(brass, 6, [d * 49, 4], [d * 49, -108], [0, -132]);
    star(d * 49, -108, 12, c);
  }
  const bob = Math.sin(t * 1.5 + b.note) * 0.05;
  g.save();
  g.translate(0, -118);
  g.rotate(bob);
  chain(0, 0, 0, 26, 3);
  o(0, 94, 8, 12, c);
  p(ink, [-42, 84], [-29, 59], [-19, 27], [0, 18], [19, 27], [29, 59], [42, 84], [0, 92]);
  p(lit ? brass : '#66517b', [-36, 81], [-24, 53], [-17, 31], [0, 24], [17, 31], [24, 53], [36, 81], [0, 87]);
  p(lit ? ivory : '#ac8ebe', [-25, 74], [-15, 36], [1, 26], [-9, 67]);
  l(c, 5, [-33, 75], [0, 79], [33, 75]);
  star(2, 55, 14, c);
  g.restore();
  glow(0, -62, lit ? 104 : 65, c, lit ? 0.63 : 0.37);
  plaque(guarded ? 'WARDED' : pitches[b.note].toUpperCase() + '  ·  ' + (lit && !b.play ? 'AWAKE' : prettyKey('e')), 0, 31, c);
  g.restore();
}
function score(h) {
  const pr = progress(),
    keys = pr.resonators || [],
    y = h.y + 192;
  g.save();
  g.translate(h.x, y);
  if (keys.length < 3) {
    const remain = belfries.filter((b) => !b.play && !keys.includes(b.note));
    plaque('WAKE  ·  ' + remain.map((q) => q.name.toUpperCase()).join('  ·  '), 0, 0);
  } else {
    plaque(pr.choir ? 'THE CHOIR SINGS AGAIN' : 'STRIKE THE BELLS IN ORDER', 0, -31);
    tune.forEach((n, i) => {
      const x = (i - 1.5) * 83;
      plaque(pitches[n].toUpperCase(), x, 0, noteColors[n]);
      if (pr.choir || pr.melody > i) star(x, 27, 10, noteColors[n]);
      else if ((pr.melody || 0) === i) l(ivory, 3, [x - 25, 15], [x + 25, 15]);
    });
  }
  g.restore();
}
export function bellHall(h, lights) {
  const t = state.time,
    c = colors[h.style] || (h.kind === 'vault' ? '#ffc661' : h.kind === 'lake' ? '#3ad9cb' : '#937af5');
  g.save();
  g.translate(h.x, h.y);
  glow(0, 0, h.r, c, 0.21);
  for (let i = 0; i < 34; i++) {
    const a = (tau * i) / 34,
      d = hallEdge(h, a) + 30,
      x = d * Math.cos(a),
      y = d * Math.sin(a),
      v = hash2(i, h.seed);
    // Leave tunnel mouths free of decorative spires.
    if (inCave(h.x + x, h.y + y, -18, true)) continue;
    if (i % 4 === 1) {
      const dy = (t * 0.16 + v) % 1;
      star(x * 0.93 + 18 * Math.sin(dy * 6), y * 0.93 - dy * 60, 3 + v * 6, c);
      continue;
    }
    if (v < 0.26 && floraStamp(g, h.kind === 'vault' ? 'gem5' : 'gem3', x, y, 54 + v * 151)) continue;
    if (structure(g, 'tooth', x, y, 36 + v * 50, 52 + v * 66, i % 2)) continue;
    p('#141327', [x - 28, y + 5], [x - 13, y - 16], [x + 6, y - 52 - v * 51], [x + 33, y + 4], [x + 6, y + 12]);
    p(c + '80', [x - 23, y], [x + 5, y - 47 - v * 47], [x + 1, y - 5], [x + 10, y + 6]);
    p('#352844', [x + 5, y - 43 - v * 47], [x + 27, y + 1], [x + 9, y + 6]);
  }
  if (h.style) {
    lights.push([h.x, h.y, h.r * 1.48]);
    lights.push([h.x, h.y - h.r * 0.51, 385]);
    ring(0, 0, h.r * 0.68, h.r * 0.68, c + '47', 4);
    ring(0, 0, h.r * 0.64, h.r * 0.64, c + '49', 2);
    for (let i = 0; i < 32; i++) {
      const u = (i * tau) / 32;
      star(Math.cos(u) * h.r * 0.66, Math.sin(u) * h.r * 0.66, i % 4 ? 4 : 13, c);
    }
  }
  if (h.style === 'foundry' || h.style === 'forge') {
    for (const d of [-1, 1]) {
      const x = d * 237;
      chain(d * 103, -h.r * 0.92, x, -143, 23);
      glow(x, -137, 145, c, 0.53);
      cog(x, -143, 77, 0.43 * d);
      cog(d * 119, -200, 42, -0.91 * d);
      for (let i = 0; i < 28; i++) {
        const f = (t * 0.7 + hash2(i, 56)) % 1;
        o(x + Math.sin(i * 45 + f) * 64, -72 - f * 192, 2.7 * (1 - f), 5 * (1 - f), i % 2 ? '#ffc350' : '#ff6230');
      }
    }
    pipes(0, -130, 0.81, c);
    if (h.style === 'foundry') {
      plaque('SILKMOTH HOLLOW  ↓    ·    EMBER LOOM  →', 0, 152);
      plaque('WAKE THREE BELLS  ·  PLAY THE SUNKEN CHOIR', 0, 180, '#b6f7f5');
    }
  } else if (h.style === 'pearl') {
    eye(0, -194, 1.2, c);
    for (let i = 0; i < 39; i++) {
      const a = i * 0.61 + t * 0.13;
      o(Math.cos(a) * 299, Math.sin(a) * 208, 3 + (i % 5), 3 + (i % 5), i % 2 ? ivory : '#44c3cd');
    }
  } else if (h.style === 'silk') silk(h, c);
  else if (h.style === 'choir') {
    pipes(0, -252, 1.21, c);
    for (const d of [-1, 1]) {
      pipes(d * 218, -205, 0.66, '#efc37d');
      o(315 * d, -210, 28, 13, ink);
      chain(d * 314, -400, d * 314, -220, 15);
      moth(d * 314, -195, 0.56, c, t + d);
    }
  } else if (h.kind === 'entrance') {
    for (const d of [-1, 1]) {
      const x = 118 * d;
      l(ink, 27, [x, 0], [x, -64], [d * 75, -114], [0, -135]);
      l('#765672', 16, [x, 0], [x, -64], [d * 75, -114], [0, -135]);
      l('#d0a878', 4, [x - 5, -8], [x - 5, -64], [d * 71, -107], [0, -129]);
      chain(d * 71, -108, d * 71, -50, 6);
      o(d * 71, -42, 8, 16, '#ffbf62');
      glow(d * 71, -42, 69, '#ff8b32', 0.81);
    }
    plaque('↑  RETURN TO THE SURFACE  ·  ' + prettyKey('e'), 0, -80);
  } else if (h.kind === 'vault') {
    for (let i = 0; i < 33; i++) o(Math.sin(i * 7) * 96, 15 + Math.cos(i * 4) * 36, 8, 4, i % 3 ? brass : ivory);
    eye(0, -106, 0.36, c);
  } else if (h.name === 'Gallery of Teeth') {
    // A giant fossil enclosing a bed of trembling glowworms.
    for (const d of [-1, 1]) {
      const jaw = [
        [-179 * d, 59],
        [-190 * d, -42],
        [-146 * d, -112],
        [-65 * d, -166],
        [0, -176],
      ];
      l(ink, 34, ...jaw);
      l('#9d7270', 25, ...jaw);
      l('#eec7a1', 11, ...jaw);
      for (let j = 0; j < 6; j++) {
        const a = j * 0.29,
          x = d * 179 * Math.cos(a),
          y = -150 * Math.sin(a),
          length = 36 + hash2(j, d) * 45;
        g.save();
        g.translate(x, y);
        g.rotate((Math.PI / 2) * d - a * d);
        p(ink, [-16, -11], [15, -10], [8, length * 0.65], [-9, length]);
        p('#ffdcaf', [-12, -9], [12, -8], [4, length * 0.61], [-7, length - 9]);
        p('#b58074', [1, -8], [11, -8], [4, length * 0.61], [-7, length - 9]);
        g.restore();
      }
    }
    for (let i = 0; i < 21; i++) {
      const x = 115 * Math.cos(t * 0.37 + i * 2.1),
        y = 70 * Math.sin(t * 0.71 + i * 4.34);
      glow(x, y, 17, '#e6e471', 0.48);
      o(x, y, 2, 3, '#fffeae');
    }
  } else if (h.name === 'The Bone Market') {
    pipes(0, -108, 0.64, c);
    plaque('↓  BELLFOUNDRY  ·  SOUTH TUNNEL', 0, 93);
  } else if (h.name === 'Salt Cathedral' || h.name === 'Choir of Crystals') pipes(0, -h.r * 0.46, 1, c);
  else if (h.name === 'The Copper Steps' || h.name === 'The Lantern Exchange') {
    for (const d of [-1, 1]) {
      cog(d * h.r * 0.41, -h.r * 0.41, 61, -d * 0.37);
      chain(d * h.r * 0.41, -h.r * 0.41, 0, -h.r * 0.68, 20);
    }
  } else if (h.kind === 'grotto')
    for (let i = 0; i < 7; i++) moth(Math.cos(t * 0.27 + i) * h.r * 0.58, Math.sin(t * 0.23 + i) * h.r * 0.4, 0.6, c, t + i);
  g.restore();
  if (h.style === 'choir') score(h);
  for (const b of belfries) if (b.name === h.name) altar(b);
}
export function deepLake(h) {
  const t = state.time;
  g.save();
  g.translate(h.x, h.y);
  if (h.name === 'Inkheart Reservoir' || h.name === 'Mirror of the Deep') {
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9 + t * 0.09;
      g.save();
      g.rotate(a);
      g.scale(0.71, 0.71);
      const bend = 28 * Math.sin(i + t);
      g.beginPath();
      g.moveTo(38, 0);
      g.bezierCurveTo(140, -54, 160, 88 + bend, 245 + bend, -21);
      g.lineWidth = 15;
      g.strokeStyle = '#0e2647';
      g.stroke();
      g.lineWidth = 3;
      g.strokeStyle = '#65cbda';
      g.stroke();
      g.restore();
    }
    eye(0, 0, 0.72, '#7ffaff');
    if (h.name === 'Mirror of the Deep') plaque('↓  PEARL OSSUARY  ·  SOUTH TUNNEL', 0, h.r * 0.68);
  } else {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.07 + t * 0.25;
      const x = Math.cos(a) * 115,
        y = Math.sin(a) * 88;
      glow(x, y, 62, '#3ffadf', 0.41);
      o(x, y, 11, 6, '#70f8ff');
      for (let j = -1; j <= 1; j++)
        l('#71d6e6', 2, [x + 6 * j, y], [x + 6 * j + 4 * Math.sin(i + t), y + 11], [x + 5 * j, y + 19]);
    }
  }
  g.restore();
}
