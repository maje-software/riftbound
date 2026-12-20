// How the Cleansing Maw looks: its gate in the Shattered Meridian, the white halls, the cantors, the echoes, and Seraphel.
import { drawSovereign } from '../render/sovereigns.js';
import { monsterPose } from '../render/colossi.js';
import { cathedral, builtChoir } from '../render/choir.js';
import { heightOf } from '../combat/altitude.js';
import { projectLandscape } from '../render/hills.js';
import { sanctuaryFloor, sanctuarySpires } from './sanctum.draw.js';
import { ink, tau, place, pair, shape as p, plate, trace, rim, lens, light } from './ornament.draw.js';
import { MAW_GATE, pocketAt } from '../core/constants.js';
import { player, slots, state } from '../core/state.js';
import { hiddenBehind, maw } from './maw.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { cameraImpact, shake } from '../render/effects.js';
import { glowing, line, oval, shape } from '../render/horses.js';
import { drawShapes } from '../render/shapes.js';
import { label } from '../render/war.js';
import { MAW_ARENA, mawDoor, MAW_CHAPELS } from '../world/sanctuary.js';

// ---- The gate, outside ---------------------------------------------------------------------------------------------------------
import { smallImage, cathedralPortal } from '../render/easternCourt.js';
export function drawMawGate() {
  if (smallImage('gate')) return;
  const { x, y } = MAW_GATE;
  if (Math.abs(x - cam.x - W / 2) > W / 2 + 320 || Math.abs(y - cam.y - H / 2) > H / 2 + 420) return;
  const t = state.time,
    breath = 0.5 + 0.5 * Math.sin(t * 1.1);
  ctx.save();
  ctx.translate(x, y);
  if (cathedralPortal(260, t)) {
    ctx.restore();
    return;
  }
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
    const k = (t * 0.16 * (breath > 0.5 ? 1 : 1) + i / 16) % 1,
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
// Position, not object identity, survives replacement of the guest snapshot.
const intact = new Map();
function drawColumn(x, y, whole = true, up = 190) {
  const key = Math.round(x) + ':' + Math.round(y);
  if (intact.size > 50) intact.clear();
  const last = intact.get(key);
  if (!last || last.whole !== whole) intact.set(key, { whole, broken: last?.whole ? state.time : -100 });
  if (builtChoir(whole ? 'shelter' : 'fragments')) {
    const age = state.time - intact.get(key).broken;
    if (whole) {
      place(x, y, 0.43);
      const penumbra = ctx.createLinearGradient(0, 0, 126, 0);
      penumbra.addColorStop(0, '#0e0919a4');
      penumbra.addColorStop(1, '#0e091900');
      p(penumbra, 0, -28, 0, 26, 124, 43, 153, 3, 118, -25);
      ctx.restore();
    }
    oval(x + 4, y + 2, 53, 26, '#090c22a3');
    cathedral(ctx, whole ? 'shelter' : 'fragments', x, y, whole ? 98 : 122);
    if (whole) {
      const breath = maw.swallow > 0;
      light(x, y - 201, breath ? 94 : 61, breath ? '#80ffea' : '#65caff', 0.27 + 0.05 * Math.sin(state.time * 5 + x));
      if (breath) {
        rim('#97fff5', 2, x, y - 203, 26, 9, Math.sin(state.time * 2) * 0.17);
        for (let i = 0; i < 9; i++) {
          const a = state.time * 1.63 + i * 2.39;
          const k = (state.time * 0.35 + i / 9) % 1;
          oval(x + Math.cos(a) * 39, y - k * 215, 1.54, 2.6, '#a1ffefd6');
        }
      }
    } else if (age >= 0 && age < 1) {
      // Spall from the old capital falls behind the intact safety rim.
      place(x, y);
      ctx.globalAlpha *= 1 - age;
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        place(Math.cos(a) * age * 94, Math.min(16, -185 + 13 * i - 84 * age + 430 * age * age), age * (6 + i));
        p(i % 4 ? '#b9ad9d' : '#93deff', -4, -8, 9, -4, 1, 12, -5, 6);
        ctx.restore();
      }
      ctx.restore();
    }
    return;
  }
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
// Project the same tangent as hiddenBehind, with a conservative half-unit inset.
// The narrow end starts beyond the pillar. Broken pillars never show a refuge.
function safeAisles() {
  const b = maw.boss;
  if (!b || !(maw.swallow > 0)) return;
  const { x, y, r } = MAW_ARENA;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, Math.min(r, maw.edge || r), 0, tau);
  ctx.clip();
  for (const p of maw.pillars || []) {
    if (!p.whole) continue;
    const dx = p.x - b.x,
      dy = p.y - b.y,
      d = Math.hypot(dx, dy);
    if (d < 43) continue;
    const s = 41.5 / Math.sqrt(d * d - 41.5 * 41.5),
      l = 2 * r;
    place(b.x, b.y, Math.atan2(dy, dx));
    const q = ctx.createLinearGradient(d, 0, l, 0);
    q.addColorStop(0, '#2cecca70');
    q.addColorStop(0.38, '#216f995b');
    q.addColorStop(1, '#21778826');
    shape(q, [d + 7, -s * (d + 7)], [l, -s * l], [l, s * l], [d + 7, s * (d + 7)]);
    for (const sign of [-1, 1]) {
      const k = sign * s;
      trace('#97ffecbc', 2, d + 7, k * (d + 7), l, k * l);
    }
    ctx.restore();
  }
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
  safeAisles();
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
      ctx.globalAlpha = Math.abs(p.x - player.x) < 63 && p.y - me < 232 ? 0.34 : 1;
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
    ctx.fillStyle = `rgba(255,252,236,${0.225 * (1 - maw.swallow / Math.max(0.1, maw.breath))})`;
    ctx.fillRect(0, 0, W, H);
  }
  const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  edge.addColorStop(0, '#fff0');
  edge.addColorStop(1, maw.phase >= 3 ? '#8c1c2066' : '#8a5a2055');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
}
function drawArenaFloor(t) {
  const { x, y, r } = MAW_ARENA;
  if (!inView(x, y, r + 100)) return;
  // The floor that the light has taken.
  if (maw.mode === 'fight' && maw.edge < r - 2) {
    ctx.fillStyle = `rgba(255,236,150,${0.62 + 0.12 * Math.sin(t * 4)})`;
    ctx.beginPath();
    ctx.arc(x, y, r + 30, 0, 6.283);
    ctx.arc(x, y, maw.edge, 0, 6.283, true);
    ctx.fill();
    ctx.strokeStyle = '#d8482c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, maw.edge, 0, 6.283);
    ctx.stroke();
  }
  if (!mawDoor.open || (maw.mode === 'fight' && maw.boss)) {
    for (let i = -3; i < 4; i++) {
      const px = x + i * 44,
        py = y + r - 8;
      glowing('#ffd76a', 18, () => line('#fff6d0', 9, [px, py], [px, py - 120]));
    }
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
  const t = state.time + (e.seed || 0);
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === 'mawEcho') {
    const motion = monsterPose(e);
    light(0, -18, 36, '#fdd97c', 0.27);
    ctx.globalAlpha = 0.87;
    if (
      drawSovereign(ctx, e, 'mawLost', { ...motion, t, scale: 0.61, y: 9, face: -Math.cos(e.face || 0) * 0.33, ground: 0.23 })
    ) {
      ctx.restore();
      bar(e, -51, 40, '#c98a2c');
      return;
    }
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
    const wind = e.cool > 0 && e.cool < 0.58 ? e.cool : 0;
    const motion = monsterPose(e, wind, 0.58);
    const color = MAW_CHAPELS[e.variant].color;
    light(0, -59, 125, color, 0.08 + 0.29 * motion.wind);
    oval(0, 9, 54, 15, '#16112570');
    if (
      !drawSovereign(ctx, e, 'mawVigil', {
        ...motion,
        t,
        scale: 1.54,
        phase: e.variant,
        y: 8,
        ground: 0.35,
        face: -Math.cos(e.face || 0) * 0.4,
      })
    )
      sealKeeper(e, t);
    ctx.restore();
    bar(e, -169, 110, MAW_CHAPELS[e.variant].color);
    return;
  }
  const motion = monsterPose(e, e.still > 0 ? e.still : 0, 0.9);
  const c = e.low ? rose : gold;
  const asleep = e.asleep > 0;
  oval(0, 8, 53, 15, '#130d2189');
  if (!asleep) {
    light(0, -76, 116, c, 0.12 + 0.19 * motion.wind);
    for (let j = 0; j < 4; j++) {
      const k = (t * 0.45 + 0.25 * j) % 1;
      place(Math.sin(t * 2 + j * 4) * 88, -139 * k, Math.sin(t + j) * 0.3 + k * 0.63);
      ctx.globalAlpha = 0.82 * Math.sin(k * Math.PI);
      oval(0, 0, 3.76, 2.81, c);
      trace(c, 1.29, 2, -1, 2, -11, 7, -8);
      ctx.restore();
    }
  }
  ctx.save();
  if (asleep) {
    ctx.globalAlpha = 0.48;
    ctx.scale(1, 0.49);
  }
  const lit = drawSovereign(ctx, e, e.low ? 'vesperChoir' : 'aurelChoir', {
    ...motion,
    t,
    scale: 1.48,
    y: 7,
    face: -0.28 * Math.cos(e.face || 0),
    ground: 0.21,
    asleep,
  });
  ctx.restore();
  if (!lit) cantor(e, t);
  else if (e.still > 0 && !asleep) {
    rim(c + 'b5', 1.91, 0, -91, 13 + 68 * (1 - e.still), 6 + 23 * (1 - e.still));
  }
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
  rose = '#ff7ca8',
  water = '#a5ffff';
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
  const angle = k * 0.85 - 1.1 + Math.sin(time * 1.86 + k * 0.8) * 0.15 - open * 0.22;
  place(42, -17 + k * 11, angle, scale, scale);
  const edge = ['#d99945', '#d3894a', '#ba6048'][k];
  for (let i = 7; i >= 0; i--) {
    const reach = 246 - k * 38 - i * 13;
    place(12, 0, i * 0.095 + 0.025 * Math.sin(time * 3 + i));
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
  place(0, 23, 0, 1, 0.32);
  light(0, 0, 186 * rise, '#060616', 0.82);
  light(0, 0, 115 * rise, '#050313', 0.72);
  ctx.restore();
  ctx.globalAlpha = rise;
  place(0, -47 + Math.sin(t * 1.7) * 8, 0, 0.94 * rise);
  const motion = monsterPose(
    e,
    maw.swallow > 0 ? maw.swallow : e.cool > 0 && e.cool < 0.6 ? e.cool : 0,
    maw.swallow > 0 ? maw.breath : 0.6,
  );
  const face = 0.076 * Math.sin(t * 0.79);
  light(0, -78, 249, color, 0.29);
  // Six independently flexing spans, a split ceramic mask, moving irises, and a second turning ring of teeth.
  const lit = drawSovereign(ctx, e, 'seraphel', {
    ...motion,
    t,
    open,
    phase: n,
    rage: n >= 3 ? 1 : 0,
    action: maw.swallow > 0 ? 'inhale' : e.act || 'watch',
    scale: 2.79,
    y: 109,
    face,
    elev: 0.19,
    priority: 2,
    key: 1.24,
  });
  if (lit) {
    // Burning pinions drift outwards during the final sentence.
    for (let i = 0; i < (n === 4 ? 34 : 17); i++) {
      const k = (t * (0.27 + (i % 5) * 0.013) + i / 17) % 1;
      const side = i % 2 ? 1 : -1;
      const x = side * (94 + Math.sin(i * 4.31) * 65 + 131 * k + 15 * Math.sin(t * 3.2 + i));
      const y = -197 + Math.cos(i * 1.17) * 90 + 302 * k;
      place(x, y, k * 4 + i, 0.47 * Math.sin(Math.PI * k));
      ctx.globalAlpha *= 0.69;
      p(n >= 3 ? '#ffce84' : '#ffe7b7', 0, -19, -5, 0, -3, 13, 3, 9, 6, -4);
      trace('#b58954', 1.54, 0, -16, 0, 16);
      ctx.restore();
    }
    if (maw.swallow > 0 || n >= 3) light(0, -61, 58, '#ff574b', 0.18 + 0.13 * Math.cos(5 * t));
  } else {
    light(0, -30, 320, color, 0.46);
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
export const insideMaw = () => pocketAt(player.x, player.y) === 'maw';
