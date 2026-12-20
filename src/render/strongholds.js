// Highcrown and Lumenfall. Static architecture, streets and inlays share a cached ground layer.
import { pavement, avenuesOf } from './wardStreets.js';
import { bounds } from '../world/wards.js';
import { drawMillSails, paintGrand } from './townhouses.js';
import { paintGate, paintWall, paintWallTower, towerPeak } from './battlements.js';
import { elevation, awake } from './statehouses.js';
import { materials, gem, line } from './masonry.js';
import { seal } from './heraldry.js';
// Everything that stands still is painted once into a picture, a piece per frame while you come closer.
import { H, W, cam, ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { paintHorse } from './horses.js';
import { paintSight } from './sights.js';
import { brazier, flag, label } from './war.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { FACTIONS, HOLD_R } from '../world/front.js';
import { strongholds } from '../world/strongholds.js';

const SCALE = 1.05,
  TILE = 24;

const STYLE = {
  sun: {
    ground: '#a68760',
    grass: '#71864a',
    pave: [203, 179, 139],
    gap: '#957853',
    wall: '#cfae7c',
    dark: '#97764d',
    light: '#ecd3a0',
    beam: '#6d4a2c',
    stone: '#a98a62',
    leaf: ['#6f8a3c', '#93a84e'],
    cloth: ['#ae2b31', '#f3e0b4'],
    water: '#4f9fb0',
  },
  moon: {
    ground: '#405a6d',
    grass: '#286470',
    pave: [133, 158, 181],
    gap: '#3b536d',
    wall: '#7d9fb5',
    dark: '#405b79',
    light: '#b8dfdf',
    beam: '#182641',
    stone: '#677f97',
    leaf: ['#2c8593', '#71a9b6'],
    cloth: ['#187a98', '#defefe'],
    water: '#20a6b4',
  },
};
export const poly = (g, color, points, line) => {
  g.fillStyle = color;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
  if (!line) return;
  g.strokeStyle = line;
  g.lineWidth = 1.5;
  g.stroke();
};
export const oval = (g, x, y, rx, ry, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 6.283);
  g.fill();
};
export const box = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};

// ---- Ground ---------------------------------------------------------------------------------------------------------------
// 2 the plaza and the streets, 1 the lanes along the houses, 0 gardens and earth. Not mirrored: x is already the plan's.
function paved(x, y) {
  const d = Math.hypot(x, y);
  if (d < 250) return 2;
  if (d > HOLD_R + 60) return 0;
  if (Math.abs(y) < 62 || (Math.abs(x) < 62 && y > 0) || (Math.abs(x + y) < 78 && x > 0 && y < 0)) return 2;
  const lane = d > HOLD_R - 95 && d < HOLD_R - 25,
    market = x > 190 && x < 640 && y > 60 && y < 395,
    court = x > -300 && x < 150 && y > -420 && y < 0;
  if (market || court) return 2;
  return lane || Math.abs(Math.hypot(x, y) - 620) < 34 ? 1 : 0;
}
function paintGround(g, s, st, from, to) {
  for (let y = from; y < to; y += TILE / 2)
    for (let x = -HOLD_R - 60; x < HOLD_R + 60; x += TILE) {
      const px = x + (Math.round(y / (TILE / 2)) % 2) * (TILE / 2),
        q = paved(px * s.m, y),
        n = hash2(px + 3000, y + 3000);
      if (!q || Math.hypot(px, y) > HOLD_R + 48) continue;
      const tone = (q === 2 ? 1 : 0.84) * (0.74 + n * 0.19),
        [r, gr, b] = st.pave;
      g.fillStyle = `rgb(${r * tone},${gr * tone},${b * tone})`;
      g.beginPath();
      g.roundRect(px - TILE / 2 + 1, y - TILE / 4 + 1, TILE - 2, TILE / 2 - 2, 3);
      g.fill();
      g.fillStyle = '#fff2c930';
      g.fillRect(px - TILE / 2 + 3, y - TILE / 4 + 1, TILE - 6, 1.4);
    }
}
function paintBase(g, s, st) {
  const earth = g.createRadialGradient(0, 0, HOLD_R * 0.4, 0, 0, HOLD_R + 80);
  earth.addColorStop(0, st.gap);
  earth.addColorStop(0.5, st.ground);
  earth.addColorStop(0.94, st.ground);
  earth.addColorStop(1, st.ground + '00');
  oval(g, 0, 0, HOLD_R + 80, HOLD_R + 80, earth);
  for (let i = 0; i < 2600; i++) {
    const a = hash2(i, 11) * 6.283,
      d = Math.sqrt(hash2(i, 12)) * (HOLD_R - 20),
      x = Math.cos(a) * d,
      y = Math.sin(a) * d;
    if (paved(x * s.m, y)) continue;
    g.globalAlpha = 0.3;
    oval(g, x, y, 9 + hash2(i, 3) * 20, 6 + hash2(i, 4) * 11, st.grass);
    g.globalAlpha = 1;
    if (i % 2) continue;
    g.strokeStyle = st.leaf[i % 4 ? 0 : 1] + 'aa';
    g.lineWidth = 1.4;
    g.beginPath();
    for (const q of [-3, 0, 3]) {
      g.moveTo(x, y);
      g.lineTo(x + q, y - 7);
    }
    g.stroke();
  }
}

// A procession from the central seal to the palace forecourt.
function paintEmblem(g, s) {
  const m = materials[s.side],
    x = -70 * s.m;
  g.save();
  for (const q of [-1, 1]) {
    const edge = x + q * 49;
    line(g, m.joint, 8, edge, -340, edge, -168, q * 45, -110);
    line(g, m.metal, 3, edge, -340, edge, -168, q * 45, -110);
    for (let j = -300; j < -150; j += 40) gem(g, edge, j, 5, m.deep, m.metal);
  }
  g.globalAlpha = 0.75;
  for (const [r, c] of [
    [120, m.joint],
    [116, m.light],
    [112, m.shade],
    [102, m.deep],
    [59, m.metal],
    [56, m.joint],
  ])
    oval(g, 0, 0, r, r, c);
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12);
    if (m.sun) {
      poly(g, i % 2 ? m.light : m.metal, [
        [-6, -66],
        [0, i % 2 ? -93 : -101],
        [6, -66],
        [0, -61],
      ]);
      poly(g, m.shade, [
        [0, -66],
        [0, i % 2 ? -93 : -101],
        [6, -66],
      ]);
    } else {
      const len = i % 2 ? 91 : 101;
      g.beginPath();
      g.moveTo(0, -58);
      g.quadraticCurveTo(-14, -79, 0, -len);
      g.quadraticCurveTo(14, -79, 0, -58);
      g.fillStyle = i % 2 ? m.light : m.cloth;
      g.fill();
      gem(g, 0, -80, 3, m.metal);
    }
    gem(g, 0, -108, 3, m.light);
  }
  seal(g, s.side, 0, 0, 104);
  g.restore();
}

// Market awnings
function paintStall(g, b, st, n) {
  const { w, h } = b;
  oval(g, 2, 2, w * 0.56, 10, '#160d2455');
  box(g, -w / 2 + 5, -h + 12, w - 10, h - 14, '#241a1c');
  box(g, -w / 2 + 2, -24, w - 4, 24, st.beam);
  box(g, -w / 2 + 2, -28, w - 4, 6, st.stone);
  for (let i = 0; i < 13; i++)
    oval(
      g,
      -w / 2 + 10 + i * ((w - 20) / 12),
      -31,
      4.4,
      4,
      [
        ['#e2a13f', '#b6d36b', '#c8506a'],
        ['#8fd1ff', '#d88aff', '#8affc8'],
        ['#c9a06a', '#e8d0a0', '#a8643a'],
      ][n % 3][i % 3],
    );
  const sw = w / 8;
  for (let i = 0; i < 8; i++) {
    const a = -w / 2 + i * sw;
    const fabric = g.createLinearGradient(a, -h, a, -h + 32);
    fabric.addColorStop(0, st.cloth[i % 2]);
    fabric.addColorStop(0.6, i % 2 ? '#ffe2a8' : n % 3 === 2 ? '#a03766' : st.cloth[0]);
    fabric.addColorStop(0.85, i % 2 ? '#b69b7d' : '#5e2841');
    fabric.addColorStop(1, st.cloth[i % 2]);
    poly(g, fabric, [
      [a * 0.94, -h],
      [(a + sw) * 0.94, -h],
      [a + sw, -h + 26],
      [a, -h + 26],
    ]);
    g.beginPath();
    g.arc(a + sw / 2, -h + 26, sw / 2, 0, Math.PI);
    g.fill();
  }
}

function paintBuilding(g, s, st, b, n) {
  g.save();
  g.translate(b.x - s.x, b.y - s.y);
  if (b.kind === 'stall') paintStall(g, b, st, n);
  else if (b.kind === 'windmill') paintGrand(g, { ...b, x: 0, y: 0 }, n);
  else elevation(g, b, s.side, n);
  g.restore();
}
const pictures = new Map(); // stronghold -> { canvas, jobs }
function startPicture(s) {
  const st = STYLE[s.side],
    { x0, x1, y0, y1 } = bounds[s.side],
    w = x1 - x0 + 200,
    h = y1 - y0 + 324,
    c = terrainCanvas(Math.ceil(w * SCALE), Math.ceil(h * SCALE)),
    g = c.getContext('2d');
  g.scale(SCALE, SCALE);
  g.translate(100 - x0, 224 - y0);
  g.lineJoin = 'round';
  const jobs = [
    () => {
      pavement(g, s.side);
      paintBase(g, s, st);
    },
  ];
  for (let y = -HOLD_R - 48; y < HOLD_R + 48; y += 24 * 12) jobs.push(() => paintGround(g, s, st, y, y + 24 * 12));
  jobs.push(
    () => avenuesOf(g, s.side, s),
    () => paintEmblem(g, s),
  );
  for (const gate of s.gates) jobs.push(() => paintGate(g, s, gate));
  for (const o of s.sights) if (o.r === 0 || o.kind === 'pond') jobs.push(() => paintSight(g, s, st, o));
  // From north to south, so that what stands in front covers what is behind.
  const things = [
    ...s.buildings.filter((b) => !b.ward).map((b, n) => [b.y, () => paintBuilding(g, s, st, b, n)]),
    ...s.walls.map((w) => [(w.y + w.y2) / 2 + 8, () => paintWall(g, s, w)]),
    // A joining tower masks the cut ends of both wall segments.
    ...s.towers.map((t) => [t.y + 110, () => paintWallTower(g, s, t)]),
    ...s.sights.filter((o) => o.r && o.kind !== 'pond').map((o) => [o.y, () => paintSight(g, s, st, o)]),
  ].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < things.length; i += 8) jobs.push(() => things.slice(i, i + 8).forEach(([, paint]) => paint()));
  return { canvas: c, jobs, w, h, x: s.x + x0 - 100, y: s.y + y0 - 224 };
}
const away = (s) => {
  const { x0, x1, y0, y1 } = bounds[s.side];
  return Math.max(s.x + x0 - cam.x - W - 100, cam.x - s.x - x1 - 100, s.y + y0 - cam.y - H - 224, cam.y - s.y - y1 - 100);
};
export function drawStrongholds(inView) {
  for (const s of strongholds) {
    const far = away(s);
    if (far > 900) {
      // Big pictures: forget them when far away.
      if (far > 6000) pictures.delete(s);
      continue;
    }
    let p = pictures.get(s);
    if (!p) pictures.set(s, (p = startPicture(s)));
    for (let n = far < 60 ? p.jobs.length : 1; n > 0 && p.jobs.length; n--) p.jobs.shift()();
    if (far > 60) continue;
    ctx.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    drawAlive(s, inView);
  }
}
// What moves: fire, water, flags, smoke, ducks, Biscuit.
function drawAlive(s, inView) {
  const t = state.time,
    f = FACTIONS[s.side];
  for (const [x, y] of [
    [-190, -350],
    [50, -350],
    [-230, 90],
    [230, 90],
    [-100, 250],
    [110, 250],
    [700, 100],
    [-700, 100],
    [80, 700],
    [-80, 800],
  ]) {
    const p = s.at(x, y);
    if (inView(p.x, p.y, 90)) brazier(p.x, p.y, s.side === 'sun' ? '#ff9a3c' : '#66eff0');
  }
  for (const [i, b] of s.buildings.entries()) {
    if (!inView(b.x, b.y - b.h / 2, b.h)) continue;
    if (b.kind === 'windmill') drawMillSails(b);

    awake(ctx, b, s.side, t);
    if (b.kind === 'keep') {
      if (s.side === 'sun') {
        box(ctx, b.x - 1.5, b.y - 422, 3, 65, '#3e2a24');
        flag(b.x + 1, b.y - 422, 78, 41, f, 1);
      } else {
        for (const q of [-1, 1]) {
          box(ctx, b.x + q * 146 - 1, b.y - 332, 3, 48, '#18354c');
          flag(b.x + q * 146 + 1, b.y - 332, 45, 28, f, 2 + q);
        }
      }
    }
    if ((b.kind === 'house' && i % 3 === 0) || b.kind === 'smithy' || b.kind === 'tavern')
      for (let k = 0; k < 4; k++) {
        const age = (t * 0.2 + k / 4 + i * 0.13) % 1;
        ctx.fillStyle = `rgba(${s.side === 'sun' ? '220,210,196' : '160,160,206'},${0.24 * (1 - age)})`;
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.24 + Math.sin(age * 5 + i) * 7 + age * 16, b.y - b.h - 8 - age * 58, 4 + age * 12, 0, 6.283);
        ctx.fill();
      }
  }
  for (const [i, w] of s.towers.entries())
    if (w.gate && inView(w.x, w.y - 150, 70)) {
      const y = w.y - towerPeak(s.side, true) - 40;
      box(ctx, w.x - 1.5, y, 3, 44, '#4b3a30');
      flag(w.x + 1, y, 34, 19, f, i);
    }
  for (const o of s.sights) {
    if (!inView(o.x, o.y, 130)) continue;
    if (o.kind === 'fountain') {
      ctx.strokeStyle = s.side === 'sun' ? '#d9f6fb' : '#aceaff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283,
          far = 28 + 3 * Math.sin(t * 6 + i);
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 9 + i * 2);
        ctx.beginPath();
        ctx.moveTo(o.x, o.y - 48);
        ctx.quadraticCurveTo(o.x + Math.cos(a) * far * 0.6, o.y - 76, o.x + Math.cos(a) * far, o.y - 4 + Math.sin(a) * far * 0.6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (o.kind === 'pond')
      for (let i = 0; i < 4; i++) {
        const a = t * (0.12 + i * 0.03) + i * 1.7,
          x = o.x + Math.cos(a) * (34 + i * 10),
          y = o.y - 4 + Math.sin(a) * (22 + i * 7),
          q = -Math.sin(a) < 0 ? -1 : 1;
        ctx.fillStyle = i === 2 ? '#c9a24e' : '#f4efe0';
        ctx.beginPath();
        ctx.ellipse(x, y, 8, 5, 0, 0, 6.283);
        ctx.arc(x + q * 7, y - 6, 4, 0, 6.283);
        ctx.fill();
        ctx.fillStyle = '#e8862c';
        ctx.fillRect(x + q * 10 - 2, y - 7, 5, 2);
      }
    if (o.kind === 'paddock') {
      ctx.save();
      ctx.translate(o.x + Math.sin(t * 0.3) * 30, o.y - 14);
      ctx.scale(Math.cos(t * 0.3) < 0 ? -0.95 : 0.95, 0.95);
      ctx.lineCap = 'round';
      paintHorse(s.side === 'sun' ? 'courser' : 'veil', t, 0.3, false);
      ctx.restore();
    }
    if (o.kind === 'graves') {
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 4);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#ffe9a0';
        ctx.beginPath();
        ctx.arc(o.x - 78 + i * 39, o.y + 70 - (i % 2) * 46, 3, 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  label(s.name, s.x, s.y + bounds[s.side].y0 - 150, f.color, 30);
}
