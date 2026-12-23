// How the Cleansing Maw looks: its gate in the Shattered Meridian, the white halls, the cantors, the echoes, and Seraphel.
import { terrainZ } from '../world/elevation.js';
import { seraphGale } from '../render/omens.js';
import { depthSource } from '../render/depth.js';
import { sunlight } from '../world/day.js';
import { heightOf } from '../combat/altitude.js';
import { projectLandscape } from '../render/hills.js';
import { sanctuaryFloor, sanctuarySpires } from './sanctum.draw.js';
import { ink, tau, place, pair, shape as p, plate, trace, rim, lens, light } from './ornament.draw.js';
import { MAW_GATE } from '../core/constants.js';
import { player, slots, state } from '../core/state.js';
import { hiddenBehind, maw } from './maw.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { H, W, cam, ctx, stillCanvas } from '../render/canvas.js';
import { still } from '../render/battlePaint.js';
import { cameraImpact, shake } from '../render/effects.js';
import { keep } from '../render/gradients.js';
import { glowing, line, oval, shape } from '../render/horses.js';
import { drawShapes } from '../render/shapes.js';
import { label } from '../render/war.js';
import { MAW_ARENA, mawDoor, MAW_CHAPELS } from '../world/sanctuary.js';

// ---- The gate, outside ---------------------------------------------------------------------------------------------------------
// Ascendant's exterior is a handful of flat scenery plates. Project the plaza with the terrain;
// let the normal depth pass place each standing object at its own elevation. No collision changes.
const gateArt = new Map();
let approaching = false;
const entrance = [
  // Plate, offset from the interaction point, signed width, normalised foot anchor.
  ['east-arcade', 265, -60, 252, 0.49845, 0.90506],
  ['east-arcade', -265, -60, -252, 0.49845, 0.90506],
  ['choir-nave', 0, 0, 260 * 1.43, 0.5, 0.88979],
  ['east-sunShard', -275, 19, 85, 0.513166, 0.765622],
  ['east-sunShard', 265, 24, -91, 0.513166, 0.765622],
  ['east-reliquary', -192, 58, 98, 0.524627, 0.770363],
  ['east-reliquary', 192, 58, -98, 0.524627, 0.770363],
].map(([key, dx, dy, size, ax, ay]) => ({
  key,
  x: MAW_GATE.x + dx,
  y: MAW_GATE.y + dy,
  w: Math.abs(size),
  flip: size < 0,
  ax,
  ay,
}));
function nearEntrance(pad) {
  return MAW_GATE.x > cam.x - pad && MAW_GATE.x < cam.x + W + pad && MAW_GATE.y > cam.y - pad && MAW_GATE.y < cam.y + H + pad;
}
function prepareGate() {
  approaching = true;
  for (const key of new Set(['maw-plaza', ...entrance.map((o) => o.key)])) {
    const img = new Image();
    img.onload = () => {
      if (key === 'maw-plaza') {
        gateArt.set(key, { img });
        return;
      }
      const shade = stillCanvas(196, 208);
      const g = shade.getContext('2d');
      g.drawImage(img, 0, 0, 196, 208);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#030916';
      g.fillRect(0, 0, 196, 208);
      gateArt.set(key, { img, shade });
    };
    img.src = globalThis.__riftArt?.[key] || './assets/' + key + '.webp';
  }
  depthSource((add) => {
    if (!nearEntrance(620) || !gateArt.has('choir-nave')) return;
    for (const o of entrance) if (gateArt.has(o.key)) add(o.y, paintEntrance, o);
  });
}
// Reuse light and shadow stamps each frame. Only their positions, size and intensity change.
const stamps = new Map();
function stain(x, y, rx, ry, colour, power) {
  let c = stamps.get(colour);
  if (!c) {
    c = stillCanvas(96, 96);
    const g = c.getContext('2d');
    const halo = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    halo.addColorStop(0, colour);
    halo.addColorStop(0.4, colour + '93');
    halo.addColorStop(1, colour + '00');
    g.fillStyle = halo;
    g.fillRect(0, 0, 96, 96);
    stamps.set(colour, c);
  }
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha *= power;
  ctx.drawImage(c, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = alpha;
}
function paintEntrance({ key, x, y, w, flip, ax, ay }) {
  const { img, shade } = gateArt.get(key),
    h = (w * img.height) / img.width;
  const main = key === 'choir-nave',
    t = state.time;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  if (main) {
    for (const d of [-1, 1]) stain(d * 84.5, 0, 52.78, 24.7, '#01040a', 0.78);
  } else {
    stain(w * 0.032, 1, w * 0.58, Math.min(w * 0.24, 43), '#040814', 0.6);
    stain(0, 0, w * 0.35, Math.min(w * 0.105, 23), '#000609', 0.75);
  }
  ctx.save();
  ctx.globalAlpha *= 0.13 + 0.18 * sunlight();
  ctx.transform(1, 0, flip ? 0.51 : -0.51, -0.23, 0, 1);
  ctx.drawImage(shade, -ax * w, -ay * h, w, h);
  ctx.restore();
  if (main) portal(260 * 1.27, t);
  if (player.y < y - 8 && player.y > y - h * ay - 4 && Math.abs(player.x - x) < w * 0.445) ctx.globalAlpha *= main ? 0.53 : 0.45;
  ctx.drawImage(img, -ax * w, -ay * h, w, h);
  if (main) {
    stain(0, -260 * 0.749, 260 * 0.32, 260 * 0.33, '#ffb376', 0.18 + 0.06 * Math.sin(2 * t));
    for (const d of [-1, 1]) stain(d * 260 * 0.376, -4, 260 * 0.15, 260 * 0.112, '#ff8f4b', 0.22 + 0.04 * Math.cos(6 * t + d));
    for(const side of [-1,1])for(let j=0;j<12;j++){
      const f=(j*.083333+t*.064)%1, dx=side*(125-85*f+8*Math.sin(f*9+side)),dy=275-270*f;
      stain(dx,dy,18,5,'#ffb847',.55*Math.sin(f*Math.PI));
      stain(dx,dy-12,7,20,'#fff5bb',.88*Math.sin(f*Math.PI));
    }
    label('THE CLEANSING MAW', 0, -260 * 0.58, '#fff0b0', 18);
    label('RAID · SCALES WITH YOU', 0, -260 * 0.51, '#e8d7a8', 11);
  }
  ctx.restore();
}
function portal(w, t) {
  const g = ctx;
  g.save();
  g.scale(w / 290, w / 290);
  g.translate(0, -64);
  g.fillStyle = keep('maw portal', () => {
    const deep = g.createRadialGradient(0, 0, 1, 0, 0, 94);
    for (const [i, c] of [
      [0, '#08040e'],
      [0.43, '#20112c'],
      [0.66, '#883b38'],
      [0.78, '#ec9949'],
      [0.91, '#482038'],
      [1, '#181527'],
    ])
      deep.addColorStop(i, c);
    return deep;
  });
  g.beginPath();
  g.moveTo(-60, 59);
  g.lineTo(-60, -13);
  g.quadraticCurveTo(-60, -69, 0, -91);
  g.quadraticCurveTo(60, -69, 60, -13);
  g.lineTo(60, 59);
  g.quadraticCurveTo(0, 77, -60, 59);
  g.fill();
  g.clip();
  for (let i = 0; i < 29; i++) {
    const a = t * 0.34 + i * 2.4,
      r = 16 + ((i * 1.63 + t * 11) % 62);
    g.beginPath();
    g.ellipse(0, 1, r * 0.81, r, a, a, a + 1.2 + (i % 5) * 0.48);
    g.strokeStyle = i % 3 ? '#f6b67069' : '#cc70599d';
    g.lineWidth = 1.2;
    g.stroke();
  }
  for (let j = 0; j < 54; j++) {
    const k = (j / 54 + t * 0.19) % 1,
      theta = j * 2.4 + t * 0.56;
    g.globalAlpha = Math.sin(Math.PI * k);
    g.fillStyle = '#ffdf92';
    g.fillRect((1 - k) * 70 * Math.cos(theta), (1 - k) * 89 * Math.sin(theta), 1.8, 1.8);
  }
  g.restore();
}
export function drawMawGate(){
  if(!nearEntrance(1600))return;
  ctx.save();
  ctx.translate(0,-terrainZ(MAW_GATE.x,MAW_GATE.y));
  drawPlaza();
  ctx.restore();
}
function drawPlaza(){
  if (!approaching) prepareGate();
  if (gateArt.has('choir-nave')) {
    const plaza = gateArt.get('maw-plaza');
    if (plaza && nearEntrance(720)) ctx.drawImage(plaza.img, MAW_GATE.x - 536, MAW_GATE.y - 260, 1072, 780);
    return;
  }
  // A cold or failed asset load leaves the original entrance visible and usable.
  const { x, y } = MAW_GATE;
  if (Math.abs(x - cam.x - W / 2) > W / 2 + 320 || Math.abs(y - cam.y - H / 2) > H / 2 + 420) return;
  const t = state.time,
    breath = 0.5 + 0.5 * Math.sin(t * 1.1);
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, -70, 20, 0, -70, 290 + breath * 40);
  g.addColorStop(0, '#fff4c8cc');
  g.addColorStop(0.4, '#ffd98a55');
  g.addColorStop(1, '#ffd98a00');
  ctx.fillStyle = g;
  ctx.fillRect(-340, -410, 680, 680);
  oval(0, 14, 190, 46, '#0004');
  for (let i = 0; i < 4; i++)
    shape(
      i % 2 ? '#f6ecd2' : '#d9cba6',
      [-150 + i * 14, 20 - i * 11],
      [150 - i * 14, 20 - i * 11],
      [146 - i * 14, 8 - i * 11],
      [-146 + i * 14, 8 - i * 11],
    );
  // Two pillars, an arch, and in it a mouth.
  for (const s of [-1, 1]) {
    shape('#efe4c6', [s * 84, -20], [s * 122, -20], [s * 116, -210], [s * 90, -210]);
    shape('#b8a67c', [s * 108, -20], [s * 122, -20], [s * 116, -210], [s * 108, -210]);
    shape('#fff8e0', [s * 78, -206], [s * 128, -206], [s * 124, -224], [s * 82, -224]);
    glowing('#ffe08a', 24, () => shape('#fff6d0', [s * 103, -224], [s * 92, -262], [s * 103, -290], [s * 114, -262]));
  }
  ctx.fillStyle = '#f3e8cb';
  ctx.beginPath();
  ctx.ellipse(0, -206, 124, 76, 0, Math.PI, 6.283);
  ctx.ellipse(0, -206, 82, 44, 0, 6.283, Math.PI, true);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-84, -20);
  ctx.lineTo(-84, -206);
  ctx.ellipse(0, -206, 84, 46, 0, Math.PI, 6.283);
  ctx.lineTo(84, -20);
  ctx.clip();
  ctx.fillStyle = '#fffdf2';
  ctx.fillRect(-90, -260, 180, 250);
  const open = 40 + breath * 46;
  oval(0, -128, 62, open + 10, '#f2b79a');
  oval(0, -128, 52, open, '#8c2f35');
  oval(0, -112, 34, open * 0.5, '#4a0f1c');
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + i * 0.3,
      px = Math.sin(a) * 50;
    shape(
      '#fffef4',
      [px - 6, -128 - open * Math.cos(a)],
      [px + 6, -128 - open * Math.cos(a)],
      [px, -128 - open * Math.cos(a) + 20],
    );
    shape(
      '#fffef4',
      [px - 6, -128 + open * Math.cos(a)],
      [px + 6, -128 + open * Math.cos(a)],
      [px, -128 + open * Math.cos(a) - 17],
    );
  }
  ctx.restore();
  for (let i = 0; i < 16; i++) {
    const k = (t * 0.16 + i / 16) % 1,
      a = i * 2.4;
    ctx.globalAlpha = Math.sin(k * 3.14) * 0.8;
    oval(Math.cos(a) * 200 * (1 - k), -118 + Math.sin(a) * 100 * (1 - k), 3, 3, '#fff3b0');
  }
  ctx.globalAlpha = 1;
  label('THE CLEANSING MAW', 0, 62, '#fff0b0', 20);
  label('RAID · SCALES WITH YOU', 0, 82, '#e8d7a8', 11);
  ctx.restore();
}

// ---- The inside ---------------------------------------------------------------------------------------------------------------------
const inView = (x, y, pad = 90) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
// Standing or broken: two pictures, each painted once.
function drawColumn(x, y, whole) {
  if (!inView(x, y - 100, 240)) return;
  ctx.save();
  ctx.translate(x, y);
  if (whole) still('maw-column', 124, 324, 290, () => paintColumn(true));
  else still('maw-stump', 132, 90, 56, () => paintColumn(false));
  ctx.restore();
}
function paintColumn(whole) {
  const x = 0,
    y = 0,
    up = 190;
  oval(x + 8, y + 8, 50, 24, '#4a382066');
  oval(x, y + 2, 46, 26, '#b9a67e');
  oval(x, y - 6, 46, 26, '#f6edd4');
  if (!whole) {
    shape('#e9dcb8', [x - 30, y - 8], [x - 30, y - 44], [x - 8, y - 26], [x + 8, y - 52], [x + 30, y - 22], [x + 30, y - 8]);
    for (let i = 0; i < 6; i++)
      oval(x + Math.cos(i * 2.4) * 52, y + Math.sin(i * 2.4) * 24, 10, 7, i % 2 ? '#d8c99e' : '#f3e8c8');
    return;
  }
  const g = ctx.createLinearGradient(x - 32, 0, x + 32, 0);
  g.addColorStop(0, '#fffaf0');
  g.addColorStop(0.5, '#e6d8b4');
  g.addColorStop(1, '#a8936a');
  ctx.fillStyle = g;
  ctx.fillRect(x - 31, y - up, 62, up - 6);
  for (let i = -2; i < 3; i++) line('#a8936a66', 2, [x + i * 12, y - up], [x + i * 12, y - 10]);
  oval(x, y - up, 42, 18, '#fff6de');
  oval(x, y - up - 10, 48, 20, '#f6ebcb');
  place(x, y);
  for (const h of [-11, -23, -up + 18, -up + 32]) {
    rim('#89542a', 4, 0, h, 34, 11, 0, 0, Math.PI);
    rim('#fff6c5', 2, 0, h - 3, 34, 11, 0, 0, Math.PI);
  }
  plate('#3a4458', -15, -up + 53, 0, -up + 42, 15, -up + 53, 16, -42, 0, -21, -16, -42);
  trace('#f2d586', 3, 0, -up + 50, 0, -34);
  lens(0, -up * 0.53, 10, 24, '#60cbf7');
  for (const side of [-1, 1]) plate('#967340', side * 37, -up - 3, side * 48, -up - 37, side * 29, -up - 28, side * 19, -up - 10);
  lens(0, -up - 40, 15, 32, '#a3ebff');
  light(0, -up - 38, 58, '#8ce7ff', 0.43);
  ctx.restore();
}
export function drawMawScene() {
  const t = state.time;
  ctx.fillStyle = '#5c4a42';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) cameraImpact(ctx);
  ctx.translate(-cam.x, -cam.y);
  sanctuaryFloor(maw);
  drawArenaFloor(t);
  drawShapes(inView, true);
  // Pillars behind the players first; those in front of them are drawn later.
  const pillars = maw.pillars || [],
    me = player.y;
  projectLandscape();
  sanctuarySpires(maw);
  for (const p of pillars) if (p.y < me) drawColumn(p.x, p.y - heightOf(p), p.whole);
  drawCombat(inView);
  drawParty();
  for (const p of pillars)
    if (p.y >= me) {
      ctx.globalAlpha = Math.abs(p.x - player.x) < 60 && p.y - me < 190 ? 0.45 : 1;
      drawColumn(p.x, p.y - heightOf(p), p.whole);
      ctx.globalAlpha = 1;
    }
  drawBrand();
  if (maw.swallow > 0 && maw.boss && player.hp > 0) {
    const safe = hiddenBehind(player.x, player.y);
    label(safe ? 'SAFE' : 'HIDE!', player.x, player.y - heightOf(player) - 62, safe ? '#a4ffbc' : '#ff8a80', 20);
  }
  ctx.restore();
  // The breath: the whole picture leans towards white.
  if (maw.swallow > 0) {
    ctx.fillStyle = `rgba(255,252,236,${0.5 * (1 - maw.swallow / Math.max(0.1, maw.breath))})`;
    ctx.fillRect(0, 0, W, H);
  }
  const edge = maw.phase >= 3 ? '#8c1c2066' : '#8a5a2055';
  ctx.fillStyle = keep('maw edge ' + W + ' ' + H + edge, () => {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, '#fff0');
    g.addColorStop(1, edge);
    return g;
  });
  ctx.fillRect(0, 0, W, H);
}
function drawArenaFloor(t) {
  const { x, y, r } = MAW_ARENA;
  if (!inView(x, y, r + 100)) return;
  // The floor that the light has taken.
  if (maw.mode === 'fight' && maw.edge < r - 2) {
    ctx.fillStyle = `rgba(255,236,150,${0.62 + 0.12 * Math.sin(t * 4)})`;
    // A ring: the floor inside the edge is still safe and keeps its own colour. (The inner circle, drawn backwards from 0
    // to 6.283, was a sliver of an arc, and the light covered the whole floor.)
    ctx.beginPath();
    ctx.arc(x, y, r + 30, 0, 6.283);
    ctx.moveTo(x + maw.edge, y);
    ctx.arc(x, y, maw.edge, 0, 6.283);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#d8482c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, maw.edge, 0, 6.283);
    ctx.stroke();
  }
  if (!mawDoor.open || (maw.mode === 'fight' && maw.boss)) {
    ctx.save();
    ctx.translate(x, y + r - 8);
    still('maw-bars', 330, 190, 156, () =>
      glowing('#ffd76a', 27, () => {
        for (let i = -3; i < 4; i++) line('#fff6d0', 9, [i * 44, 0], [i * 44, -120]);
      }),
    );
    ctx.restore();
  }
}
function drawBrand() {
  const s = maw.brand && slots.find((q) => q.id === maw.brand.id);
  if (!s || s.sim.dead) return;
  const x = s.avatar.x,
    y = s.avatar.y - heightOf(s.avatar),
    k = Math.max(0, maw.brand.left / 4);
  ctx.strokeStyle = '#e0304a';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(x, y, 96 + k * 134, state.time, state.time + 6.283);
  ctx.stroke();
  ctx.setLineDash([]);
  label('CHOSEN · ' + maw.brand.left.toFixed(1), x, y - 78, '#ff9aa8', 15);
}

// ---- Its creatures ---------------------------------------------------------------------------------------------------------------------
export function drawMawMob(e) {
  if (e.kind === 'maw') return drawSeraphel(e);
  const t = state.time + e.seed;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === 'mawEcho') {
    // Somebody whom you know, made of light.
    ctx.globalAlpha = 0.72;
    oval(0, 16, 15, 5, '#8a6a3a66');
    glowing('#ffe9a0', 18, () => {
      shape(e.hit > 0 ? '#fff' : '#fff6d8', [-11, 14], [-9, -10], [9, -10], [11, 14]);
      oval(0, -18, 8, 8.5, '#fffbe9');
    });
    oval(-3, -18, 1.6, 2.4, '#7a5a3a');
    oval(3, -18, 1.6, 2.4, '#7a5a3a');
    line('#fff6d8', 5, [-8, -4], [-4 + Math.cos(e.face) * 16, -6 + Math.sin(t * 3) * 3]);
    line('#fff6d8', 5, [8, -4], [4 + Math.cos(e.face) * 16, -6 - Math.sin(t * 3) * 3]);
    ctx.restore();
    bar(e, -40, 40, '#c98a2c');
    return;
  }
  if (e.kind === 'mawKnight') {
    sealKeeper(e, t);
    ctx.restore();
    bar(e, -169, 110, MAW_CHAPELS[e.variant].color);
    return;
  }
  cantor(e, t);
  ctx.restore();
  label(e.asleep > 0 ? `SILENT · ${Math.ceil(e.asleep)}` : e.name.toUpperCase(), e.x, e.y - 164, '#ffe9b0', 12);
  if (!(e.asleep > 0)) bar(e, -156, 92, e.low ? '#ff94c5' : '#ffce6a');
}
function bar(e, up, w, color) {
  ctx.fillStyle = '#3a2410cc';
  ctx.fillRect(e.x - w / 2, e.y + up, w, 6);
  ctx.fillStyle = color;
  ctx.fillRect(e.x - w / 2 + 1, e.y + up + 1, (w - 2) * Math.max(0, e.hp / e.max), 4);
}

const bronze = '#995037',
  gold = '#ffbd53',
  bone = '#fff4bb',
  rose = '#ff7ca8';
function sealKeeper(e, t) {
  const v = e.variant,
    q = MAW_CHAPELS[v],
    c = q.color;
  const cast = Math.max(0, 1 - e.cool / 0.86),
    heave = Math.sin(t * 2.7) * 3;
  oval(0, 9, 56, 17, '#120d2377');
  place(0, -46 + heave);
  pair((s) => {
    const l = Math.cos(t * 4.3 + s * 1.5) * 4;
    plate('#212345', 8, -3, 41, -34, 76, 40 + l, 39, 27, 29, 51, 7, 22);
    trace(c, 3, 43, -20, 62, 28, 36, 10);
    plate('#39445a', 2, 17, 24, 11, 23, 37 + l, 29, 46 + l, 9, 46 + l);
    lens(17, 27 + l, 5, 7, gold);
    plate('#575597', 16, -31, 44, -55, 62, -19, 38, -3, 13, -8);
    trace(c, 3, 22, -30, 42, -51, 57, -22);
    place(43, -8, s * 0.16 - cast * 0.48);
    trace(ink, 17, 0, -4, 9, 15, 31, 2);
    trace(bronze, 10, 0, -4, 9, 15, 31, 2);
    if (v === 0 || v === 2) {
      plate('#e6d9bd', 27, -1, 18, -46, 30, -79, 46, -40, 35, 3);
      p(c, 31, -3, 29, -61, 40, -40);
      trace(gold, 5, 16, -3, 48, -3);
    } else {
      trace('#342438', 9, 32, 23, 32, -59);
      rim(gold, 4, 32, -63, v === 3 ? 21 : 14, 19);
      lens(32, -63, 8, 18, c);
      light(32, -63, 42, c, 0.54);
    }
    ctx.restore();
  });
  plate(e.hit > 0 ? '#fff' : '#243353', -34, -27, 33, -27, 26, 12, 0, 30, -24, 12);
  trace(gold, 4, -28, -7, 0, 20, 27, -6);
  lens(0, 0, 12, 16, c);
  plate('#475274', -22, -49, -16, -74, 19, -74, 25, -49, 13, -29, 0, -20, -17, -32);
  plate(ink, -20, -54, 21, -54, 9, -43, 0, -32, -9, -43);
  pair(() => {
    trace(c, 3, 4, -45, 14, -50);
    if (v === 0) plate(gold, 11, -60, 18, -81, 27, -93, 24, -58);
    if (v === 1) plate(c, 11, -60, 43, -85, 34, -57, 24, -48);
    if (v === 2) trace(gold, 6, 13, -61, 31, -81, 25, -102);
    if (v === 3) rim(gold, 4, 0, -68, 36, 36);
  });
  lens(0, -63, 6, 11, c);
  light(0, -32, 87, c, cast * 0.68);
  ctx.restore();
}
function cantor(e, t) {
  const mute = e.asleep > 0,
    c = e.low ? rose : gold,
    glow = e.low ? '#ffbed6' : bone;
  const beat = Math.sin(t * (e.low ? 2.5 : 3.3)),
    side = e.low ? -1 : 1;
  if (mute) ctx.globalAlpha = 0.44;
  oval(0, 8, 48, 15, '#190d26a5');
  place(0, -62 + beat * 5 + (mute ? 45 : 0), mute ? 1.34 : 0);
  rim('#553045', 9, 0, -28, 64, 63);
  rim(c, 3, 0, -28, 66, 65);
  pair((s) => {
    if (e.low) {
      // Vesper plays a double bass fan of serrated reeds.
      for (let j = 0; j < 4; j++) {
        place(11, 11, 0.32 + j * 0.27 + 0.07 * beat);
        const h = 102 - j * 8;
        plate('#682744', 0, 0, -16, -h + 28, -13, -h, 3, -h - 11, 11, -h + 7, 10, -31);
        trace(c, 4, -8, -h + 9, -5, -27);
        lens(2, -h + 4, 6, 11, glow);
        ctx.restore();
      }
    } else {
      // Aurel's strings run to a pair of articulated lyres.
      place(9, -36, -0.27 + beat * 0.12);
      for (let i = 0; i < 5; i++) {
        const x = 26 + i * 11;
        trace('#ffc35f', 2, x, -39 - i * 5, x, 34 - i * 2);
      }
      trace(ink, 12, 13, -30, 87, -66, 85, -5, 67, 27, 14, 43);
      trace(gold, 6, 13, -30, 87, -66, 85, -5, 67, 27, 14, 43);
      lens(87, -65, 10, 14, bone);
      ctx.restore();
    }
    plate(e.low ? '#7f2552' : '#8c4d30', 0, -30, 23, -44, 40, 3, 47 + beat * 4, 61, 14, 40, 0, 73);
    trace(c, 4, 10, -9, 30, 28, 35, 45, 21, 38);
    const v = (e.still > 0 ? -52 : -20) + s * beat * 11;
    trace(ink, 15, 18, -28, 42, 0, 70, v);
    trace(glow, 8, 18, -28, 42, 0, 70, v);
    lens(69, v, 10, 13, c);
  });
  plate(e.hit > 0 ? '#fff' : glow, -22, -25, 21, -25, 17, 15, 1, 53, -19, 14);
  lens(0, 3, 12, 23, c);
  plate('#413250', -23, -49, -20, -68, 0, -82, 20, -68, 23, -49, 0, -18);
  pair(() => plate(c, 0, -63, 12, -71, 34, -80, 21, -49, 2, -42));
  oval(0, -42, 7, 7 + 4 * beat, ink);
  rim(glow, 2, 0, -42, 7, 7 + 4 * beat);
  if (e.still > 0) rim(c, 3, 0, -42, 7 + (1 - e.still) * 71);
  lens(0, -68, 6, 13, bone);
  ctx.restore();
}
function seraphWing(k, time, open, scale) {
  const beat = time * 2.12 - k * 0.72;
  const angle = k * 0.85 - 1.1 + Math.sin(beat) * 0.19 - open * 0.22;
  place(42, -17 + k * 11, angle, scale, scale);
  const edge = ['#d99945', '#d3894a', '#ba6048'][k];
  for (let i = 7; i >= 0; i--) {
    const flex = Math.sin(beat - 0.57 - i * 0.18);
    const reach = 246 - k * 38 - i * 13 + 12 * flex + 17 * open;
    place(12, 0, i * (0.095 + open * 0.011) + 0.073 * flex);
    plate('#623548', 13, -21, reach * 0.72, -28, reach + 14, -5, reach - 41, 14, 49, 21, 5, 12);
    p(i % 2 ? bone : '#ffdd91', 25, -14, reach * 0.67, -24, reach + 8, -5, reach - 39, 7, 33, 14);
    p(open > 0.46 ? '#f1724a' : edge, reach * 0.46, 0, reach * 0.88, -6, reach - 43, 5);
    trace('#fff9d0', 3, reach * 0.4, -12, reach * 0.65, -16, reach - 9, -6);
    ctx.restore();
  }
  plate('#493149', 5, -32, 72, -62, 138, -32, 69, -23, 98, 17, 68, 13, 77, 48, 8, 32);
  trace(edge, 7, 13, -30, 73, -53, 117, -34, 55, -28);
  lens(53, -7, 21, 29, open > 0.4 ? rose : gold);
  ctx.restore();
}
function eyeWheel(t, n, open) {
  const color = n >= 3 ? '#ff743f' : gold;
  for (let k = 0; k < 2; k++) {
    const r = k ? 124 : 147;
    place(0, -27, Math.sin(t * 0.39 + k * 1.88) * 0.41);
    rim('#422237', 12, 0, 0, r, r * 0.79);
    rim(color, 7, 0, 0, r, r * 0.79);
    rim(bone, 2, 0, 0, r + 2, r * 0.79 + 2);
    for (let i = 0; i < 9; i++) {
      const a = t * (k ? 0.49 : -0.33) + (i * tau) / 9;
      place(r * Math.cos(a), r * 0.79 * Math.sin(a), a + 1.57);
      const blink = Math.sin(1.9 * t + 3 * i + k) > 0.92 && open < 0.65;
      plate(bronze, -21, 0, 0, -16, 19, -2, 0, 16);
      oval(0, 0, 15, blink ? 1 : 10, '#fffedb');
      if (!blink) {
        oval(0, 0, 8, 9, n >= 3 ? '#cf183b' : '#158a9b');
        oval(0, 0, 3, 7, ink);
        oval(-3, -3, 2, 2, 'white');
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
function drawSeraphel(e) {
  const t = state.time,
    n = maw.phase || 1;
  const rise = Math.max(0.02, maw.mode === 'waking' ? Math.min(1, 1 - maw.wake / 8.5) : 1);
  const open = maw.swallow > 0 ? 1 : n >= 3 ? 0.72 + 0.18 * Math.sin(t * 6) : n === 2 ? 0.27 : 0;
  const color = n >= 3 ? '#fb6739' : gold;
  place(e.x, e.y);
  oval(0, 34, 128 * rise, 36 * rise, '#161026b8');
  ctx.globalAlpha = rise;
  place(0, -47 + Math.sin(t * 1.7) * 8, 0, 0.94 * rise);
  light(0, -30, 320, color, 0.46);
  seraphGale(ctx, t, n, maw.swallow > 0);
  pair(() => {
    for (let k = 2; k >= 0; k--) seraphWing(k, t, open, 1);
  });
  eyeWheel(t, n, open);
  pair((s) => {
    const sway = Math.sin(t * 2.4 + s) * 5;
    // Segmented, gilt robes and hands draw inward as the boss inhales.
    plate('#ac6031', 0, -20, 40, -57, 69, 11, 92 + sway, 72, 53, 61, 31, 107, 0, 60);
    p('#f1d29a', 0, -11, 30, -39, 62, 22, 58, 49, 29, 87, 8, 45);
    trace(bone, 6, 30, -2, 62, 46, 74, 55);
    trace(ink, 24, 42, -24, 87, 13, 126 - open * 35, -38 + sway);
    trace('#ffd582', 16, 42, -24, 87, 13, 126 - open * 35, -38 + sway);
    place(126 - open * 35, -44 + sway, open * 0.71 - 0.21);
    for (let j = 0; j < 4; j++) trace(bone, 5, -12 + j * 7, 3, -21 + j * 12, -20, -23 + j * 14, -32 - Math.cos(j * 3) * 4);
    lens(0, 1, 16, 18, color);
    ctx.restore();
  });
  plate('#462847', -47, -56, 46, -56, 48, 2, 17, 58, 0, 99, -20, 49, -42, 4);
  lens(0, 34, 18, 29, color);
  pair(() => {
    plate('#d7803d', 0, 25, 27, -9, 70, -35, 56, 10, 14, 45);
    trace(bone, 4, 4, 24, 33, -7, 59, -25);
  });
  if (open > 0.04) {
    place(0, -48 + open * 11, 0, 0.65 + open * 0.45, 0.42 + open * 0.7);
    oval(0, 0, 52, 76, '#a82a45');
    oval(0, 0, 41, 63, '#400a2d');
    for (let i = 0; i < 23; i++) {
      const a = (tau * i) / 23 + t * 0.25,
        x = Math.cos(a) * 48,
        y = Math.sin(a) * 67;
      plate(bone, x + Math.sin(a) * 6, y - Math.cos(a) * 7, x - Math.sin(a) * 6, y + Math.cos(a) * 7, x * 0.62, y * 0.61);
    }
    lens(0, 0, 13, 23, rose);
    ctx.restore();
  }
  pair(() => {
    place(open * 49, -67, open * 0.17);
    plate(e.hit > 0 ? '#fff' : bone, 0, -58, 30, -43, 43, -11, 32, 14, 14, 36, 0, 41);
    p('#c38950', 19, -39, 35, -16, 28, 11, 15, 29, 25, 4);
    plate('#dc923a', 0, -44, 14, -69, 25, -52, 61, -73, 53, -43, 23, -16, 8, -23);
    trace('#7b3b26', 4, 5, -3, 16, 1, 28, -8);
    trace(gold, 3, 13, 3, 18, 11, 12, 19);
    if (open < 0.3) trace('#924333', 2, 0, 24, 12, 19);
    ctx.restore();
  });
  lens(0, -119, 14, 19, color);
  rim('#693741', 11, 0, -151, 69, 16);
  rim(bone, 6, 0, -151, 69, 16);
  for (let i = 0; i < 7; i++) {
    place(0, -153, (i - 3) * 0.32);
    lens(0, -30, 6, 18 + 7 * Math.cos(i * 3), color);
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
  if (maw.swallow > 0) {
    ctx.save();
    for (let j = 0; j < 37; j++) {
      const u = (t * 0.88 + j / 37) % 1,
        a = j * 2.4;
      ctx.globalAlpha = u;
      line(
        bone,
        3,
        [e.x + Math.cos(a) * 570 * (1 - u), e.y - 80 + Math.sin(a) * 570 * (1 - u)],
        [e.x + Math.cos(a) * 570 * (0.92 - u), e.y - 80 + Math.sin(a) * 570 * (0.92 - u)],
      );
    }
    ctx.restore();
  }
}
