// The war: strongholds, banners, soldiers; and the travellers on the roads.
import {onSpan} from './spans.js';
import { motion, piece, boots, longbow, weapon, ink, ivory } from './foeRig.js';
import { traveller } from './wayfarers.js';
import { atSea } from '../world/relief.js';
import { inChasm } from '../world/chasms.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { line } from './horses.js';
import { dashedRing } from './dashes.js';
import { heightOf } from '../combat/altitude.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { war } from '../encounters/war.js';
import { roads } from '../world/city.js';
import { BANNERS, BANNER_R, FACTIONS } from '../world/front.js';
import { H, W, cam, ctx } from './canvas.js';
import { seal } from './heraldry.js';
import { drawStrongholds } from './strongholds.js';

const inView = (x, y, pad = 80) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
const oval = (x, y, rx, ry, color, rot = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fill();
};
const shape = (color, ...points) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
};
export function label(text, x, y, color, size = 14) {
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px Georgia`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0b0a12cc';
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
// Cloth that waves, hanging from (x, y) to the right, with the side's sign.
export function flag(x, y, w, h, f, seed = 0) {
  const side = f === FACTIONS.sun ? 'sun' : 'moon',
    wave = (k) => Math.sin(state.time * 3.4 + seed - k * 4) * Math.min(6, h * 0.17) * k,
    trim = f?.color || '#c9c9cf';
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let k = 1; k <= 10; k++) ctx.lineTo(w * k * 0.1, wave(k * 0.1));
  if (f && side === 'sun') ctx.lineTo(w * 0.79, h * 0.5 + wave(0.79));
  else ctx.lineTo(w * 0.95, h * 0.6 + wave(0.95));
  for (let k = 10; k >= 0; k--) ctx.lineTo(w * k * 0.1, h + wave(k * 0.1));
  ctx.closePath();
  ctx.fillStyle = f?.cloth || '#8d8d94';
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.clip();
  for (const [k, c] of [
    [0.09, trim],
    [0.22, '#ffffff27'],
    [0.56, '#0e132f40'],
  ]) {
    const start = k + Math.cos(state.time * 3.4 + seed + k * 4) * 0.041;
    ctx.fillStyle = c;
    ctx.fillRect(start * w, -8, w * (k === 0.09 ? 0.026 : 0.1), h + 16);
  }
  if (f) seal(ctx, side, w * 0.46, h * 0.5 + wave(0.46), h * 0.89);
  ctx.restore();
}
export function brazier(x, y, color) {
  oval(x, y + 4, 12, 5, '#0006');
  ctx.fillStyle = '#3b3136';
  ctx.fillRect(x - 3, y - 18, 6, 22);
  ctx.fillRect(x - 10, y - 23, 20, 6);
  for (let i = 0; i < 4; i++) {
    const h = 15 + Math.sin(state.time * 11 + i * 2 + x) * 5;
    shape(i % 2 ? '#fff0b0' : color, [x - 8 + i * 4, y - 22], [x - 4 + i * 3, y - 22 - h], [x + i * 3, y - 22]);
  }
  const g = ctx.createRadialGradient(x, y - 24, 4, x, y - 24, 70);
  g.addColorStop(0, color + '66');
  g.addColorStop(1, color + '00');
  ctx.fillStyle = g;
  ctx.fillRect(x - 70, y - 94, 140, 140);
}

// ---- Banners -----------------------------------------------------------------------------------------------------
function drawBanner(b, i) {
  const { x, y, name } = BANNERS[i];
  if (!inView(x, y, 240)) return;
  const f = FACTIONS[b.owner],
    tone = f?.color || '#d4d4da';
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = tone;
  ctx.lineWidth = 3;
  ctx.stroke(dashedRing(0, 0, BANNER_R, BANNER_R * 0.94, [16, 13], -state.time * 9));
  ctx.globalAlpha = 1;
  // Who is winning it: the ring at the foot fills in the colour of the side.
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#1a1820aa';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 22, 0, 0, 6.283);
  ctx.stroke();
  ctx.strokeStyle = FACTIONS[b.hold > 0 ? 'sun' : 'moon'].color;
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 22, 0, -1.57, -1.57 + Math.abs(b.hold) * 6.283);
  ctx.stroke();
  for (const [sx, sy, r] of [
    [-17, 6, 13],
    [15, 7, 12],
    [0, 1, 16],
  ])
    oval(sx, sy, r, r * 0.62, '#6c6672');
  ctx.fillStyle = '#5a412d';
  ctx.fillRect(-3.5, -128, 7, 132);
  oval(0, -130, 6, 6, tone);
  flag(3, -124, 74, 44, f, i);
  label(name, 0, 44, tone);
  ctx.restore();
}

// ---- Soldiers -----------------------------------------------------------------------------------------------------
export function drawSoldier(e) {
  const f = FACTIONS[e.side],
    captain = e.role === 'captain',
    archer = e.role === 'archer',
    size = captain ? 1.5 : 1,
    a = motion(e, Math.cos(e.face)),
    swing = 1 - (e.swing || 0) / 0.28,
    dawn = e.side === 'sun',
    highlight = dawn ? '#ffe79a' : '#c1f4ff',
    plate = dawn ? '#c4844b' : '#4f869f',
    shine = dawn ? '#fff2c9' : '#def9ff',
    release = archer ? Math.max(0, 1 - swing * 2) : 0;
  // Shots aimed at players have their own projectile. Only battles between soldiers need a drawn arrow.
  if (archer && e.ai?.state !== 'combat' && swing >= 0 && swing < 0.95 && Number.isFinite(e.tx + e.ty)) {
    const dx = e.tx - e.x,
      dy = e.ty - e.y + heightOf(e) - heightOf({ x: e.tx, y: e.ty }),
      x = e.x + dx * swing,
      y = e.y - 9 + dy * swing - 38 * swing * (1 - swing),
      angle = Math.atan2(dy - 38 + 76 * swing, dx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    line(ink, 3, [-17, 0], [0, 0]);
    line(shine, 1.4, [-17, 0], [0, 0]);
    shape(f.color, [4, 0], [-2, -3], [-2, 3]);
    ctx.restore();
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  oval(0, 11 * size, 17 * size, 6 * size, '#0007');
  ctx.strokeStyle = e.escort !== undefined ? '#8dffb0' : e.friend ? '#ffffff55' : '#ff4d4d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 11 * size, 17 * size, 7 * size, 0, 0, 6.283);
  ctx.stroke();
  ctx.scale(a.facing * size, size);
  ctx.lineJoin = ctx.lineCap = 'round';
  boots(a, plate, f.color);
  ctx.translate(3 * a.strike - 2 * a.wind - 3 * a.hit + a.sway, -a.bob - 2 * a.hit + 2.2 * a.stagger);
  ctx.rotate(-0.15 * a.hit + 0.12 * a.strike - 0.08 * a.wind + a.turn);
  if (captain) {
    ctx.save();
    ctx.translate(-3, -13);
    ctx.rotate(0.16 * Math.sin(a.tide * 3.6) + a.walk * 0.22 + 0.16 * a.sway + 0.22 * a.strike);
    piece('M-5 1Q-9 14 -22 21L-13 20L-14 25L3 19L5 4Z', f.cloth);
    piece('M-5 3L-17 19L-10 17L-2 8L-8 21L2 17Z', f.dark, 0);
    line(highlight, 1.2, [-12, 22], [2, 17]);
    ctx.restore();
  }
  piece('M-10 -13L9 -13L8 -3L11 4L2 8L-9 5Z', f.cloth);
  piece('M-10 -12L0 -14L10 -12L6 -2L0 1L-8 -3Z', archer ? f.dark : plate);
  piece('M-8 -11L-1 -11L2 -3L-5 -5Z', archer ? f.cloth : shine, 0);
  line(ink, 3.3, [-8, -1], [8, -1]);
  piece('M-2 -2L3 -3L4 1L-1 2Z', f.color, 0.9);
  if (!archer) weapon(a, f.color, false);
  ctx.save();
  ctx.translate(1, -18 + 0.55 * a.breath);
  ctx.rotate(0.13 * a.strike - 0.6 * a.turn + 0.055 * Math.sin(a.tide * 1.58) * (1 - a.walk));
  if (archer) {
    piece('M-10 7Q-13 -8 0 -13Q12 -8 10 7L3 11Z', f.cloth);
    piece('M-9 -2L-6 -7L0 -12L7 -7L0 -9Z', f.color, 0);
    piece('M-5 -1L1 -6L8 -2L7 4L2 8L-4 4Z', ink, 1.1);
    piece('M-6 2L8 3L4 9L-6 6Z', f.dark, 0);
    line(shine, 1.35, [-2, -1], [1, 0]);
    line(shine, 1.35, [4, 0], [6, -1]);
  } else {
    ctx.save();
    ctx.translate(-2, -9);
    ctx.rotate(0.1 * a.breath + 0.16 * a.walk - 0.26 * a.sway + 0.18 * a.hit);
    piece(dawn ? 'M0 3Q-3 -6 -17 -3Q-8 -13 4 -4L4 3Z' : 'M1 3L-15 -10L-10 -3L-16 -4Q-10 3 1 4Z', f.cloth);
    piece('M-11 -6L-5 -7L2 -3L0 -2Z', f.color, 0);
    ctx.restore();
    piece('M-9 0Q-11 -12 1 -11Q11 -11 10 1L7 8L1 10L-7 6Z', captain ? f.color : plate);
    piece('M-7 -4Q-4 -11 3 -10L-1 -7Z M-7 0L-3 1L-4 6L-7 4Z', shine, 0);
    piece('M-5 -2L3 0L10 -2L8 2L4 3L3 8L1 3L-4 2Z', ink, 0);
    piece('M-8 -4L1 -5L2 -9L4 -5L10 -5L10 -2L2 -1L-7 -2Z', f.color, 1);
    line(highlight, 1.1, [-2, 0.2], [1, 1]);
    line(highlight, 1.1, [5, 1], [8, 0.4]);
    if (!captain) {
      piece(
        dawn
          ? 'M-6 -2L-13 -7L-14 -13L-11 -9L-9 -15L-9 -8L-5 -5Z M7 -5L10 -9L11 -15L12 -9L15 -13L13 -6L8 -2Z'
          : 'M-7 1Q-17 -2 -15 -12L-7 -8L-3 -4L-10 -6L-4 -1Z M8 -1Q16 -3 16 -12L10 -9L5 -4L11 -6L7 -2Z',
        highlight,
        1,
      );
    }
    if (captain) {
      piece(
        dawn ? 'M-9 -4L-11 -13L-2 -8L2 -15L6 -9L11 -13L9 -4Z' : 'M-10 -4Q-17 -13 -11 -19Q-12 -10 0 -8Q10 -10 11 -16L10 -4Z',
        highlight,
      );
      piece('M-2 -6L1 -10L5 -6L1 -2Z', f.cloth, 1);
    }
  }
  ctx.restore();
  piece('M-16 -8Q-16 -15 -8 -15L-4 -9L-11 -5Z', e.hit > 0.08 ? ivory : plate);
  piece('M-15 -9Q-13 -15 -8 -14L-10 -12Z', shine, 0);
  if (archer) longbow(a, e.cool > 0 ? Math.max(0, 1 - e.cool / 0.58) : 0, release, highlight, f.color);
  else {
    ctx.save();
    const grip = [-10 + 3 * a.wind - 3 * a.strike - 1.7 * a.sway, -2 + 0.8 * a.breath - 4 * a.hit + 1.4 * a.sway];
    line(ink, 7, [-8, -11], [-12, -7], grip);
    line(plate, 4, [-8, -11], [-12, -7], grip);
    ctx.translate(...grip);
    ctx.rotate(-0.1 + 0.28 * a.wind + 0.19 * a.sway + 0.28 * a.hit);
    piece(dawn ? 'M-9 -6L0 -10L9 -6L7 6L0 11L-8 6Z' : 'M-8 -9L0 -6L8 -9Q10 3 0 12Q-9 3 -8 -9Z', f.color);
    piece('M-6 -5L0 -6L6 -5L5 4L0 8L-5 4Z', f.dark, 0.8);
    seal(ctx, e.side, 0, 0, 13, shine);
    ctx.restore();
  }
  ctx.restore();
  const w = e.r * 2,
    top = e.y - 43 * size;
  if (e.hp < e.max || captain) {
    ctx.fillStyle = '#12101bcc';
    ctx.fillRect(e.x - e.r, top, w, 4);
    ctx.fillStyle = f.color;
    ctx.fillRect(e.x - e.r, top, w * clamp(e.hp / e.max, 0, 1), 4);
  }
  if (captain) label(f.captain.split(' ').at(-1).toUpperCase(), e.x, top - 7, highlight, 11);
}

// ---- Travellers ---------------------------------------------------------------------------------------------------
// Merchants with mules, pilgrims and messengers walk the roads up and down. Only decoration: the time alone decides
// where they are, so everybody online sees the same.
const TRAVELLERS = [
  [0, 0.1, 46, 'mule'],
  [0, 0.62, 62, 'pilgrim'],
  [1, 0.2, 48, 'mule'],
  [1, 0.5, 118, 'messenger'],
  [1, 0.85, 58, 'pilgrim'],
  [3, 0.4, 60, 'pilgrim'],
  [4, 0.3, 50, 'mule'],
  [5, 0.5, 112, 'messenger'],
  [6, 0.71, 57, 'pilgrim'],
  [6, 0.16, 118, 'messenger'],
  [7, 0.084, 46, 'mule'],
  [7, 0.32, 119, 'messenger'],
  [7, 0.49, 58, 'pilgrim'],
  [7, 0.74, 46, 'mule'],
  [7, 0.96, 52, 'pilgrim'],
  [8, 0.42, 105, 'messenger'],
  [9, 0.39, 48, 'mule'],
  [10, 0.45, 54, 'pilgrim'],
  [11, 0.75, 47, 'mule'],
];
export function drawTravellers(add) {
  if (!frontSettings.scenery) return;
  for (const [i, [r, start, speed, kind]] of TRAVELLERS.entries()) {
    const line = roads[r].points,
      n = line.length - 1,
      trip = (start * 2 * n + (state.time * speed) / 30) % (2 * n),
      back = trip > n,
      at = back ? 2 * n - trip : trip,
      p = line[Math.floor(at)],
      q = line[Math.min(n, Math.floor(at) + 1)],
      k = at % 1,
      x = p.x + (q.x - p.x) * k - p.dy * 16,
      y = p.y + (q.y - p.y) * k + p.dx * 16;
    if (!inView(x, y, 310) || atSea(x, y, 4) || inChasm(x, y, 4)) continue;
    const dir = (back ? -p.dx : p.dx) < 0 ? -1 : 1;
    onSpan(add, traveller, { x, y, dir, kind, i, phase: state.time * speed * (kind === 'messenger' ? 0.108 : 0.146) + i },p.dx,p.dx * 16);
  }
}
export function drawFront() {
  drawStrongholds(inView);
  war.banners.forEach(drawBanner);
}
