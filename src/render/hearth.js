// The firebird mosaics in the five starting camps. Gold inlay, local stone, wind-blown ribbons and glass votives.
import { hash2, seeded } from '../core/math.js';
import { player, state } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { wards } from '../world/dawnGate.js';
import { ctx as g, inView } from './canvas.js';
import { drawSprite, finishSprite, startSprite } from './sprites.js';
import { plane, spot, box, gem, stroke } from './travertine.js';
import { light } from './gradients.js';

const { PI, cos, sin } = Math;
const ink = '#23182b',
  gold = '#eeb353',
  sun = '#fff2bb';
const colors = {
  ember: ['#9c6642', '#69504b', '#b57642'],
  glade: ['#627256', '#375351', '#798960'],
  ashfall: ['#7a4547', '#513146', '#a05644'],
  cairn: ['#72899d', '#49547a', '#887f91'],
  isle: ['#b19c76', '#756c67', '#c8a970'],
};
// A narrow walk of salvaged flagstones leads from the meeting place to Hale.
// Everything here is baked with the hearth. No grass or path work in the frame loop.
function fireWalk(c) {
  const rand = seeded(711);
  const stones = [
    [244, 138],
    [227, 123],
    [214, 108],
    [193, 96],
    [174, 87],
    [151, 77],
    [131, 69],
    [110, 58],
    [91, 49],
  ];
  for (let i = 0; i < 80; i++) {
    const [x, y] = stones[Math.floor(rand() * stones.length)];
    spot(c, x + rand() * 60 - 30, y + rand() * 42 - 21, 11 + rand() * 15, 5 + rand() * 10, '#a2724540');
  }
  for (const [x, y] of stones) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.52 - rand() * 0.18);
    const h = 12 + rand() * 6;
    plane(c, '#412937ac', -h, -4, -h + 6, -10, h - 5, -8, h, 2, h - 4, 10, -h + 3, 8);
    plane(c, rand() < 0.5 ? '#aa8061' : '#997559', -h, -4, -h + 6, -9, h - 5, -8, h - 1, 0, h - 4, 6, -h + 3, 5);
    plane(c, '#e7be89b3', -h + 1, -4, -h + 6, -9, h - 7, -8, 1, -5, -h + 6, -6);
    plane(c, '#60554a9a', h - 5, 6, h - 9, 1, h - 9, 6);
    c.restore();
  }
  // The first few clumps grow at the fork. The rest trace the shaded back of the plaza.
  for (let i = 0; i < 44; i++) {
    const a = i * 0.173 + 1.35;
    const x = i < 11 ? 146 + rand() * 80 : (152 + rand() * 35) * cos(a);
    const y = i < 11 ? 21 + rand() * 34 : (96 + rand() * 25) * sin(a);
    if (y > 0 && x > 70 && i >= 11) continue;
    spot(c, x, y + 1, 12, 4, '#24312566');
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 6,
        v = y - 6 - rand() * 11;
      plane(c, '#244839', x - 3, y, u, v, x + 4, y + 2);
      plane(c, j % 2 ? '#7f9d44' : '#a8b84b', x, y, u, v, x + 3, y);
    }
    if (i % 3 === 0) continue;
    const u = x + rand() * 14 - 7,
      v = y - 7;
    for (let j = 0; j < 5; j++)
      spot(c, u + cos(j * 1.257) * 2.5, v + sin(j * 1.257) * 2.1, 2, 1.8, i % 2 ? '#ffd886' : '#ff9c50');
    spot(c, u, v, 1.6, 1.5, '#ad5126');
  }
}
function mosaic(w) {
  const c = startSprite(),
    stone = colors[w.home];
  c.translate(0, -134);
  if (w.home === 'ember') fireWalk(c);
  c.scale(1, 0.69);
  // A worn sun with four rows of chipped, individually laid stones.
  for (let i = 0; i < 100; i++) {
    const a = i * 2.4,
      r = 126 + hash2(i, 53) * 103;
    spot(c, r * cos(a), r * sin(a), 3 + hash2(i, 1) * 8, 2 + hash2(i, 4) * 5, stone[i % 3] + '95');
  }
  spot(c, 0, 0, 137, 137, '#140e2166');
  for (const [n, r, d] of [
    [24, 133, 23],
    [16, 106, 25],
    [12, 79, 24],
    [9, 53, 19],
  ]) {
    const a = PI / n;
    for (let j = 0; j < n; j++) {
      c.save();
      c.rotate(a * (j * 2 + n / 8));
      const h = r - (r > 120 ? hash2(n, j) * 8 : 0),
        u = h * sin(a) - 1,
        v = (r - d) * sin(a) - 1;
      plane(c, ink, -u - 1, -h - 1, u + 1, -h - 1, v + 1, d - r + 1, -v - 1, d - r + 1);
      plane(c, stone[Math.floor(hash2(j, n) * 3)], -u, -h, u, -h, v, d - r, -v, d - r);
      plane(c, '#fff3ce55', -u, -h, u, -h, u - 3, -h + 3, -u + 2, -h + 4);
      if (r === 133 && !(j % 2)) {
        gem(c, 0, 10 - h, 9, 8, ink);
        gem(c, 0, 10 - h, 6, 6, gold);
        gem(c, 0, 10 - h, 3, 3, w.banner);
      }
      c.restore();
    }
  }
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    for (let j = 0; j < 5; j++) {
      const y = j * 14 - 36,
        x = 104 - j * 9;
      plane(c, ink, 20, y * 0.77, x + 7, y - 29, x - 4, y - 7, 45, y + 13, 14, y * 0.77 + 4);
      plane(c, w.banner, 23, y * 0.77 + 1, x + 3, y - 25, x - 7, y - 9, 39, y + 8);
      stroke(c, 3, gold, 24, y * 0.77, x + 3, y - 25, x - 6, y - 9);
    }
    c.restore();
  }
  spot(c, 0, 0, 37, 37, ink);
  spot(c, 0, 0, 34, 34, '#8c4931');
  return finishSprite();
}
const plazas = new Map();
export function drawHearths() {
  for (const w of wards) {
    const { x, y } = w.fire;
    if (!inView(x, y, 560)) continue;
    if (!plazas.has(w.home)) plazas.set(w.home, mosaic(w));
    const floor = y - terrainZ(x, y);
    drawSprite(plazas.get(w.home), x, floor + 134);
    for (let i = 0; i < 32; i++) {
      const q = (i * 7.1 + state.time * ((i % 3) + 1) * 0.4) % (PI * 2);
      const u = x + cos(i * 5) * 380 + sin(q) * 21,
        v = floor + sin(i * 8) * 210 + cos(q) * 15;
      const k = (1 + cos(q * 2)) * 0.5;
      if (i % 3 === 0) light(g, u, v, 18, w.light + '55');
      gem(g, u, v, k * 2, k * 3, i % 4 ? w.light : sun);
    }
  }
}
function standard({ x, y, w, d }) {
  const t = state.time + d;
  g.translate(x, y);
  const dx = player.x - x,
    dy = y - player.y;
  if (Math.abs(dx) < 70 && dy > 0 && dy < 170) g.globalAlpha *= 0.32;
  g.scale(d, 1);
  spot(g, 0, 1, 28, 9, '#24163380');
  for (let i = 0; i < 3; i++) {
    const h = i * 8,
      l = 21 - i * 4;
    box(g, -l, -7 - h, l * 2, 10, ink);
    box(g, -l + 2, -6 - h, l * 2 - 4, 6, '#7f5143');
    box(g, -l + 1, -6 - h, l * 2 - 2, 2, gold);
  }
  box(g, -6, -141, 12, 119, ink);
  box(g, -3, -139, 6, 117, '#8b4c31');
  box(g, -1, -140, 2, 117, gold);
  gem(g, 0, -141, 11, 21, ink);
  gem(g, 0, -141, 8, 17, gold);
  gem(g, 0, -141, 5, 11, w.light);
  stroke(g, 9, ink, -42, -127, 52, -127);
  stroke(g, 4, gold, -42, -128, 52, -128);
  const wave = sin(2.6 * t) * 6;
  for (const j of [1, -1]) {
    const u = j * 25,
      v = u + wave;
    const base = j === 1 ? -47 : -73;
    plane(g, ink, u - 14, -125, u + 14, -125, v + 11, base, v, base + 15, v - 11, base);
    plane(g, w.banner, u - 12, -125, u + 12, -125, v + 9, base, v, base + 12, v - 9, base);
    stroke(g, 2, gold, u - 10, -125, v - 8, base, v, base + 10, v + 8, base, u + 10, -125);
    gem(g, u + wave * 0.35, -99, 7, 14, gold);
    gem(g, u + wave * 0.35, -99, 4, 9, w.light);
  }
  const u = 46 + 3 * sin(2 * t);
  stroke(g, 2, ink, 46, -127, u, -98);
  gem(g, u, -88, 13, 20, ink);
  gem(g, u, -88, 10, 15, gold);
  gem(g, u, -88, 7, 12, sun);
  light(g, u, -88, 45 + sin(t * 3) * 6, w.light + '88');
}
// These slim votives stand beside the hearth. They fade when crossed, like the parapet above the gate.
export function hearthStandards(add) {
  for (const w of wards) {
    if (w.home === 'ember' || !inView(w.fire.x, w.fire.y, 530)) continue;
    for (const d of [-1, 1]) {
      const x = w.fire.x + d * 183,
        y = w.fire.y - 78;
      add(y, standard, { x, y, w, d }, terrainZ(x, y));
    }
  }
}
