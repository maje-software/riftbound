// The war: strongholds, banners, soldiers; and the travellers on the roads.
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { war } from '../encounters/war.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawPerson } from './city.js';
import { roads } from '../world/city.js';
import { BANNERS, BANNER_R, FACTIONS, HOLD_R, KEEP, PALISADE, TENTS, envoy, officers } from '../world/front.js';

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
function label(text, x, y, color, size = 14) {
  ctx.textAlign = 'center';
  ctx.font = `bold ${size}px Georgia`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0b0a12cc';
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}
// Cloth that waves, hanging from (x, y) to the right, with the side's sign.
function flag(x, y, w, h, f, seed = 0) {
  const wave = (k) => Math.sin(state.time * 3.4 + seed - k * 4) * 5 * k;
  ctx.fillStyle = f ? f.cloth : '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let k = 0; k <= 1; k += 0.2) ctx.lineTo(x + w * k, y + wave(k));
  for (let k = 1; k >= 0; k -= 0.2) ctx.lineTo(x + w * k * (k === 1 ? 0.82 : 1), y + h + wave(k));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = f ? f.color : '#c9c9cf';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!f) return;
  ctx.fillStyle = f.color;
  ctx.font = `${Math.round(h * 0.72)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText(f.sign, x + w * 0.46, y + h * 0.76 + wave(0.45));
}
function brazier(x, y, color) {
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

// ---- Strongholds -----------------------------------------------------------------------------------------------
function drawHold(side) {
  const f = FACTIONS[side],
    { x, y } = f.hold;
  if (!inView(x, y, 560)) return;
  ctx.save();
  ctx.translate(x, y);
  // Trampled ground.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 26) * 250;
    ctx.globalAlpha = 0.16;
    oval(Math.cos(a) * r, Math.sin(a) * r, 74, 48, side === 'sun' ? '#6b4a30' : '#33304f');
  }
  ctx.globalAlpha = 1;
  oval(0, 20, 118, 78, side === 'sun' ? '#b88a5455' : '#8f88c955');
  const stake = (a) => {
    const px = Math.cos(a) * HOLD_R,
      py = Math.sin(a) * HOLD_R;
    ctx.fillStyle = side === 'sun' ? '#6b4527' : '#3b3857';
    ctx.fillRect(px - 7, py - 42, 13, 48);
    ctx.fillStyle = side === 'sun' ? '#8f6238' : '#57538a';
    ctx.fillRect(px - 7, py - 42, 5, 48);
    shape(side === 'sun' ? '#a87646' : '#6f6ab0', [px - 8, py - 42], [px, py - 56], [px + 7, py - 42]);
  };
  // From back to front: the north palisade, the keep, tents, people, the south palisade.
  for (let a = PALISADE[2][0]; a <= PALISADE[2][1]; a += 0.047) stake(a);
  drawKeep(f, side);
  for (const [i, [tx, ty]] of TENTS.entries()) if (ty < 0) drawTent(tx, ty, f, i);
  brazier(-110, -60, f.color);
  brazier(110, -60, f.color);
  for (const [i, [tx, ty]] of TENTS.entries()) if (ty > 0) drawTent(tx, ty, f, i);
  for (const [from, to] of PALISADE.slice(0, 2)) for (let a = from; a <= to; a += 0.047) stake(a);
  label(f.hold.name, 0, -330, f.color, 24);
  ctx.restore();
  for (const o of officers) if (o.side === side) drawPerson(o);
}
function drawKeep(f, side) {
  const { x, y, w } = KEEP,
    sun = side === 'sun',
    wall = sun ? '#a88a6c' : '#4d4a72',
    dark = sun ? '#7a6049' : '#34325a',
    light = sun ? '#d0b48f' : '#6f6ba6';
  ctx.save();
  ctx.translate(x, y);
  oval(0, 6, w * 0.6, 26, '#0005');
  const tower = (tx, width, height) => {
    ctx.fillStyle = wall;
    ctx.fillRect(tx - width / 2, -height, width, height + 4);
    ctx.fillStyle = dark;
    ctx.fillRect(tx + width * 0.16, -height, width * 0.34, height + 4);
    if (sun) {
      ctx.fillStyle = light;
      for (let k = 0; k < 4; k++) ctx.fillRect(tx - width / 2 - 4 + (k * (width + 8)) / 4, -height - 11, (width + 8) / 7, 13);
      ctx.fillRect(tx - width / 2 - 4, -height, width + 8, 6);
    } else {
      shape('#5c4fb0', [tx - width / 2 - 8, -height], [tx, -height - width * 1.7], [tx + width / 2 + 8, -height]);
      shape('#8676e0', [tx - width / 2 - 8, -height], [tx, -height - width * 1.7], [tx - 2, -height]);
    }
    ctx.fillStyle = sun ? '#ffd27a' : '#bdb2ff';
    ctx.fillRect(tx - 4, -height + 24, 8, 17);
  };
  tower(0, 112, 112);
  tower(-76, 46, 138);
  tower(76, 46, 138);
  shape('#1b1418', [-20, 4], [-20, -34], [0, -52], [20, -34], [20, 4]);
  ctx.strokeStyle = light;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const p of [
    [-20, 4],
    [-20, -34],
    [0, -52],
    [20, -34],
    [20, 4],
  ])
    ctx.lineTo(...p);
  ctx.stroke();
  ctx.fillStyle = '#4b3a30';
  ctx.fillRect(-2, -200, 4, 92);
  flag(2, -198, 58, 34, f, 1);
  ctx.restore();
}
function drawTent(x, y, f, seed) {
  oval(x, y + 14, 58, 17, '#0005');
  shape(f.dark, [x - 52, y + 14], [x, y - 58], [x + 52, y + 14]);
  shape(f.cloth, [x - 52, y + 14], [x, y - 58], [x - 8, y + 14]);
  shape(f.color, [x - 30, y + 14], [x, y - 58], [x - 20, y + 14]);
  shape('#1a1216', [x - 6, y + 14], [x + 4, y - 26], [x + 18, y + 14]);
  ctx.fillStyle = '#4b3a30';
  ctx.fillRect(x - 1.5, y - 80, 3, 24);
  flag(x + 1, y - 80, 24, 13, f, seed);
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
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -state.time * 9;
  ctx.beginPath();
  ctx.ellipse(0, 0, BANNER_R, BANNER_R * 0.94, 0, 0, 6.283);
  ctx.stroke();
  ctx.setLineDash([]);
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
    left = Math.cos(e.face) < 0 ? -1 : 1,
    step = Math.sin(state.time * 9 + e.n * 1.7 + e.x * 0.05) * 3,
    swing = e.swing > 0 ? 1 - e.swing / 0.28 : 0;
  if (archer && swing > 0 && swing < 0.95) {
    // The arrow on its way. (Those shot at players are real bullets.)
    const x = e.x + (e.tx - e.x) * swing,
      y = e.y - 12 + (e.ty - e.y) * swing,
      a = Math.atan2(e.ty - e.y, e.tx - e.x);
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 18, y - Math.sin(a) * 18);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  oval(0, 13 * size, 15 * size, 5.5 * size, '#0007');
  // Friend or enemy at a glance.
  ctx.strokeStyle = e.escort !== undefined ? '#8dffb0' : e.friend ? '#ffffff55' : '#ff4d4d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 13 * size, 17 * size, 7 * size, 0, 0, 6.283);
  ctx.stroke();
  ctx.scale(left * size, size);
  if (captain) {
    const cape = Math.sin(state.time * 3) * 3;
    shape(f.cloth, [-7, -12], [4, -12], [-2, 12], [-22 + cape, 13]);
  }
  ctx.fillStyle = '#2a2226';
  ctx.fillRect(-7, 5, 5, 9 + step * 0.5);
  ctx.fillRect(2, 5, 5, 9 - step * 0.5);
  // Body: plate over the side's colours.
  ctx.fillStyle = e.hit > 0 ? '#fff' : f.cloth;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.quadraticCurveTo(-11, -11, 0, -12);
  ctx.quadraticCurveTo(11, -11, 10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = e.hit > 0 ? '#fff' : archer ? f.dark : '#b9c0cc';
  ctx.fillRect(-7, -9, 14, 9);
  ctx.fillStyle = f.color;
  ctx.fillRect(-10, 2, 20, 3);
  ctx.fillRect(-2, -9, 4, 9);
  // Head.
  oval(0, -17, 7, 7, '#e0b890');
  if (archer) shape(f.cloth, [-9, -12], [-7, -24], [2, -27], [9, -17], [4, -20], [-3, -13]);
  else {
    ctx.fillStyle = captain ? f.color : '#8f98a8';
    ctx.beginPath();
    ctx.arc(0, -18, 8, Math.PI, 6.283);
    ctx.fill();
    ctx.fillRect(-8, -19, 16, 3);
    shape(f.cloth, [-3, -25], [-12, captain ? -37 : -31], [3, -25]);
  }
  if (archer) {
    ctx.strokeStyle = '#8a5a32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, -4, 13, -1.2, 1.2);
    ctx.stroke();
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(13, -16);
    ctx.lineTo(swing ? 13 : 8, -4);
    ctx.lineTo(13, 8);
    ctx.stroke();
  } else {
    // A shield on the arm and a sword that falls with each blow.
    oval(-9, -1, 7, 9, f.dark);
    oval(-9, -1, 4.5, 6.5, f.color);
    ctx.save();
    ctx.translate(10, -3);
    ctx.rotate(swing ? -1.3 + swing * 2.5 : -0.5);
    ctx.fillStyle = '#e6edf5';
    ctx.fillRect(2, -2, captain ? 27 : 21, 4);
    ctx.fillStyle = f.color;
    ctx.fillRect(0, -5, 3, 10);
    ctx.restore();
  }
  ctx.restore();
  const w = e.r * 2,
    top = e.y - 34 * size;
  if (e.hp < e.max || captain) {
    ctx.fillStyle = '#12101bcc';
    ctx.fillRect(e.x - e.r, top, w, 4);
    ctx.fillStyle = f.color;
    ctx.fillRect(e.x - e.r, top, w * clamp(e.hp / e.max, 0, 1), 4);
  }
  if (captain) label(f.captain.toUpperCase(), e.x, top - 7, f.color, 11);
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
];
export function drawTravellers() {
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
    if (!inView(x, y, 80)) continue;
    const dir = (back ? -p.dx : p.dx) < 0 ? -1 : 1,
      step = Math.sin(state.time * speed * 0.16 + i);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    oval(0, 12, 14, 5, '#0006');
    if (kind === 'mule') {
      oval(-38, 13, 24, 6, '#0006');
      ctx.fillStyle = '#5d4636';
      for (const [lx, s] of [
        [-52, 1],
        [-46, -1],
        [-30, -1],
        [-25, 1],
      ])
        ctx.fillRect(lx, 2, 4, 11 + step * s * 2);
      oval(-38, -2, 19, 10, '#7d604a');
      oval(-17, -13, 8, 5.5, '#7d604a', 0.4);
      ctx.fillRect(-22, -25, 3, 9);
      oval(-38, -11, 13, 9, i % 2 ? '#a8543c' : '#4c7c74');
      oval(-44, -18, 8, 7, '#c9a45c');
      oval(-33, -18, 7, 6, '#8c6a42');
    }
    ctx.fillStyle = '#33281f';
    ctx.fillRect(-5, 4, 4, 9 + step * 2);
    ctx.fillRect(1, 4, 4, 9 - step * 2);
    const coat = { mule: '#7a5a34', pilgrim: '#d9d0bd', messenger: '#3f6d8c' }[kind];
    shape(coat, [-9, 9], [-6, -12], [6, -12], [9, 9]);
    oval(0, -17, 6.5, 6.5, '#dcb38a');
    shape(kind === 'mule' ? '#4b3826' : coat, [-10, -18], [0, -29], [10, -18]);
    if (kind === 'pilgrim') {
      ctx.fillStyle = '#6b4c31';
      ctx.fillRect(11, -26, 3, 39);
      oval(12.5, -27, 4, 4, '#ffe08a');
    }
    if (kind === 'messenger') shape('#c9a45c', [-12, -6], [-5, -8], [-4, 1], [-12, 2]);
    ctx.restore();
  }
}
export function drawFront() {
  drawHold('sun');
  drawHold('moon');
  war.banners.forEach(drawBanner);
  if (inView(envoy.x, envoy.y)) drawPerson(envoy);
}
