// Vhoruun and the shelf hunters. The cast paths below are the same circles and capsules the host tests.
import { ctx as g } from './canvas.js';
import { slots } from '../core/state.js';
import { clamp, terrainSmooth as smooth } from '../core/math.js';
import { abyss, species, nearDepth } from '../world/hadal.js';
import { range } from '../world/soundings.js';
import { art, both, circle, still } from './battlePaint.js';
import { light, linear } from './gradients.js';
import { plane, gem, stroke, spot, box } from './travertine.js';
import { ring } from './nacre.js';
const { sin, cos, PI } = Math,
  ink = '#07091d',
  ivory = '#ffffd9',
  sky = '#6deefa',
  carmine = '#ff476e',
  amber = '#ffbf67';

function eye(x, y, s, c, a = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  light(g, 0, 0, 53, c + 'c8');
  circle(0, 0, 18, 12, c, 0, ink, 4);
  spot(g, -2, -1, 10, 9, ivory);
  gem(g, -2, 0, 3, 11, ink);
  spot(g, 4, -4, 2.8, 2.5, 'white');
  g.restore();
}
// The centres follow a travelling wave. Offset both edges along its normal for a taper and a row of suckers.
function arm(k, t, charge, c) {
  const a = [],
    b = [],
    row = [];
  const phase = t * (1.67 + k * 0.13) + k * 2.12;
  let x = 60,
    y = -36 + k * 12;
  for (let i = 0; i <= 27; i++) {
    const u = i / 27,
      w = (1 - u) ** 0.78 * (29 - k * 1.5) + 1;
    const dir = -0.97 + k * 0.59 + 0.74 * sin(phase - u * 6.4) + u * u * (k % 2 ? 2.9 : -2.8) + charge * (0.51 - 0.36 * k);
    const dx = cos(dir),
      dy = sin(dir);
    x += dx * (13.4 - k * 0.6);
    y += dy * (12 - k * 0.52);
    a.push(x + dy * w, y - dx * w);
    b.unshift(x - dy * w, y + dx * w);
    if (i % 2 === 0) row.push([x - dy * w * 0.51, y + dx * w * 0.51, w * 0.24]);
  }
  plane(g, '#281949', ...a, ...b);
  stroke(g, 6, ink, ...a, ...b);
  stroke(g, 3.9, '#5a5bb4', ...a);
  stroke(g, 2.6, c, ...b);
  for (const [x, y, w] of row) {
    spot(g, x, y, w * 1.5, w, c);
    spot(g, x, y, w * 0.94, w * 0.59, '#4b255d');
  }
  light(g, x, y, 24, c + '7b');
}
function carapace(c) {
  const armour = linear(0, -221, 0, 60, '#7794cf', '#263a81', '#161440', '#472860');
  both(() => {
    art('M26 -100 Q115 -121 195 -214 L179 -124 241 -155 204 -66 246 -87 170 -4 111 15Z', armour, ink, 7);
    art('M108 -87 L181 -183 164 -113 217 -136 158 -63 117 -16Z', '#4657a0', ink, 3);
    art('M137 -64 L196 -126 174 -84 215 -93 140 -27Z', c);
    art('M15 -106 Q60 -179 57 -238 L88 -181 98 -131 133 -172 120 -75Z', armour, ink, 6);
    art('M46 -119 L69 -204 82 -151 72 -118Z', c);
  });
  art('M0 -177 Q138 -181 155 -21 Q168 56 94 99 L0 122 -94 99 Q-168 56 -155 -21 Q-138 -181 0 -177Z', armour, ink, 7);
  both(() => {
    art('M0 -157 L60 -153 121 -116 149 -69 119 -90 96 -94 38 -112 0 -91Z', '#45539b');
    art('M4 -111 L52 -91 121 -125 168 -95 144 -44 184 -46 146 3 126 47 83 61 49 -6 0 -18Z', '#110e30', ink, 5);
    art('M11 -81 L39 -88 166 -154 146 -97 115 -69 85 -71 34 -44Z', armour, ink, 5);
    art('M23 -79 L153 -139 118 -99 87 -91 50 -73Z', '#86aff4');
    art('M93 20 L161 -30 210 -37 168 18 199 22 149 70 94 81Z', armour, ink, 5);
    art('M127 35 L185 -17 154 27 171 31 126 62Z', c);
    stroke(g, 3, c, 94, -104, 118, -113, 138, -129);
    for (let i = 0; i < 4; i++) gem(g, 113 + i * 9, -4 - i * 7, 2.8, 5, c);
  });
  art('M0 -215 L42 -145 28 -67 0 -18 -28 -67 -42 -145Z', armour, ink, 6);
  gem(g, 0, -120, 24, 62, '#0e122f');
  gem(g, 0, -120, 18, 51, c);
  gem(g, 0, -120, 7, 34, ivory);
}
function jaws(t, charge, c) {
  const k = 0.62 + 0.15 * sin(2.8 * t) + charge * 0.56;
  g.save();
  g.translate(0, 21);
  g.scale(1, k);
  art('M-108 -10 Q-8 -62 108 -10 Q102 122 0 123 Q-102 122 -108 -10Z', '#772655', ink, 8);
  art('M-102 -7 Q0 -46 102 -7 Q89 109 0 110 Q-89 109 -102 -7Z', '#14091e', ink, 5);
  light(g, 0, 59, 85, c + '88');
  gem(g, 0, 65, 23, 31, ink);
  gem(g, 0, 65, 14, 21, c);
  for (let i = -7; i <= 7; i++) {
    const x = i * 13,
      f = x / 95,
      y = -27 + 22 * f * f,
      b = 107 - 67 * f * f;
    plane(g, ivory, x - 6, y, x + 6, y, x - f * 12, y + (i % 3 ? 29 : 51) - f * f * 9);
    plane(g, '#f7b6ce', x - 6, b, x + 6, b, x - f * 8, b - (i % 2 ? 27 : 16));
  }
  both(() => {
    art('M45 117 Q112 88 102 6 L138 31 135 86 92 119Z', '#34346f', ink, 5);
    art('M92 87 Q142 53 118 -12 Q112 45 92 50Z', ivory, ink, 3);
    stroke(g, 3, c, 77, 110, 121, 83, 132, 56);
  });
  g.restore();
}
function vhoruun(e, t, charge) {
  const c = [sky, sky, '#fd76bb', '#ff9753'][e.phase || 1];
  const f = smooth(0, 1.22, t - e.born);
  g.translate(0, 86 * (1 - f) - 43);
  g.scale(0.68 + 0.32 * f, 0.68 + 0.32 * f);
  light(g, 0, 14, 495, c + '49', 0.79);
  both((side) => {
    for (let i = 0; i < 4; i++) arm(i, t + side * 0.38, charge, c);
  });
  g.translate(0, sin(t * 1.88) * 11);
  g.rotate(0.035 * sin(t));
  still('crown ' + c, 534, 430, 258, () => carapace(c));
  both(() => {
    eye(76, -36, 1.35, c, -0.44);
    eye(119, -55, 0.64, amber, -0.41);
    eye(98, -9, 0.48, c, -0.42);
  });
  light(g, 0, -116, 77, c + '9d');
  jaws(t, charge, c);
  if (e.fury && t - e.fury < 1) {
    const k = t - e.fury;
    g.globalAlpha *= 1 - k;
    ring(0, 0, 69 + k * 465, 68 + k * 385, c, 7);
  }
}
function shark(t) {
  g.save();
  g.translate(-61, -4);
  g.scale(0.94 + 0.21 * sin(t * 7), 1);
  g.rotate(0.13 * sin(t * 6));
  art('M7 14 L-49 46 -36 5 -61 -53 -25 -32 18 -4Z', '#335495', ink, 4);
  art('M-60 -53 L-22 -33 -13 -16 -32 -23Z', carmine);
  g.restore();
  art(
    'M-52 -6 L-27 -25 -43 -63 Q-7 -56 11 -31 Q72 -31 93 5 L72 8 58 29 22 29 -17 17 -75 8 -72 -5Z',
    linear(0, -50, 0, 30, '#789bb3', '#293e74', '#6494b8'),
    ink,
    4,
  );
  art('M-45 7 Q11 -6 86 4 L58 28 15 28Z', '#a8cace', ink, 2);
  art('M-9 7 L-52 44 -19 37 15 18Z', '#254a7e', ink, 3);
  for (let i = 0; i < 3; i++) stroke(g, 3, ink, 7 + 6 * i, -15, 3 + 6 * i, -7, 6 + 6 * i, 2);
  art('M28 3 L84 5 58 23 42 19Z', ink);
  for (let i = 0; i < 6; i++) {
    const x = 35 + i * 7;
    plane(g, ivory, x, 4, x + 6, 4, x + 1, 13);
  }
  eye(45, -8, 0.52, carmine, 0.23);
}
function eel(t) {
  const top = [],
    low = [];
  for (let j = 0; j <= 24; j++) {
    const f = j / 24,
      x = -160 + 186 * f,
      y = sin(t * 5 + f * 6) * 29 * (1 - f),
      r = 2 + 17 * f;
    top.push(x, y - r);
    low.unshift(x, y + r);
    if (j % 3 === 0) plane(g, amber, x - 3, y, x - 17, y - r * 2.1, x + 12, y);
  }
  plane(g, '#23606e', ...top, ...low);
  stroke(g, 3, ink, ...top, ...low);
  for (let j = 0; j < 24; j += 2) gem(g, top[j * 2], top[j * 2 + 1] + j * 0.76, 4, j * 0.42, amber);
  art('M6 -15 Q34 -46 70 -16 L43 2 70 9 Q41 38 6 14', '#2a8592', ink, 4);
  eye(41, -15, 0.58, amber);
  light(g, 68, 0, 42, '#ffe25985');
  stroke(g, 2, ivory, 54, -6, 69, 0, 64, 9, 86, 12 * sin(t * 18));
}
function widow(t) {
  light(g, 0, 0, 102, '#fa2f9080');
  for (let j = -3; j <= 3; j++) {
    const x = j * 11;
    for (let w = 6; w > 0; w -= 4) {
      g.beginPath();
      g.moveTo(x, 0);
      for (let i = 1; i < 18; i++) g.lineTo(x + 16 * sin(i * 0.35 - t * 4 + j * 0.46), i * (4 + cos(j)));
      g.strokeStyle = w === 6 ? '#77275e' : '#ff939a';
      g.lineWidth = w;
      g.stroke();
    }
  }
  g.scale(1 + 0.13 * sin(t * 3), 1 - 0.16 * sin(t * 3));
  art(
    'M-55 7 C-55 -80 55 -80 55 7 L34 -2 24 12 0 -5 -24 12 -34 -2Z',
    linear(0, -54, 0, 7, '#ffcba8', '#f54e92', '#581454'),
    ink,
    4,
  );
  eye(0, -21, 0.93, amber);
}
function area(a, alpha, hot) {
  g.save();
  g.globalAlpha *= alpha;
  const c = hot ? '#ffce79' : carmine;
  if (a.ex != null) {
    // A stroked capsule has rounded ends, including behind the caster.
    stroke(g, a.r * 2, c + '50', a.x, a.y, a.ex, a.ey);
    const angle = Math.atan2(a.ey - a.y, a.ex - a.x);
    g.beginPath();
    g.arc(a.x, a.y, a.r, angle + PI / 2, angle + (3 * PI) / 2);
    g.arc(a.ex, a.ey, a.r, angle - PI / 2, angle + PI / 2);
    g.closePath();
    g.strokeStyle = c;
    g.lineWidth = 3;
    g.stroke();
    stroke(g, hot ? 15 : 2, hot ? ivory : c, a.x, a.y, a.ex, a.ey);
  } else {
    g.beginPath();
    g.arc(a.x, a.y, a.r, 0, 2 * PI);
    if (a.inner) {
      g.moveTo(a.x + a.inner, a.y);
      g.arc(a.x, a.y, a.inner, 0, 2 * PI, true);
    }
    g.fillStyle = c + '5a';
    g.fill();
    g.strokeStyle = c;
    g.lineWidth = hot ? 12 : 4;
    g.stroke();
    if (hot) light(g, a.x, a.y, a.r, c + '75');
  }
  g.restore();
}
function nameplate(e, t, v) {
  const hit = t - e.flash,
    k = e.kind === 'king';
  g.save();
  g.translate(e.x, e.y - (k ? 174 : 89));
  g.textAlign = 'center';
  g.strokeStyle = ink;
  g.lineWidth = 4;
  if (!k) {
    const label = species[e.kind] + (nearDepth(v, e) ? '' : ' · ' + Math.round(e.m) + ' m');
    g.font = 'bold 16px Georgia';
    g.fillStyle = '#ffedd8';
    g.strokeText(label, 0, -7);
    g.fillText(label, 0, -7);
    box(g, -51, -1, 102, 8, ink);
    box(g, -49, 1, (98 * e.hp) / e.max, 4.5, carmine);
  }
  if (hit < 0.36) {
    g.font = 'bold 24px Georgia';
    g.fillStyle = amber;
    const y = -27 - hit * 100;
    g.strokeText(e.hit, 0, y);
    g.fillText(e.hit, 0, y);
  }
  g.restore();
}
function weapons(v, t) {
  const w = v.wave,
    s = v.shot;
  if (w && t - w.t < 0.95) {
    const k = Math.max(0, (t - w.t) / 0.95);
    g.save();
    g.globalAlpha *= 1 - k;
    const r = 470 * (1 - (1 - k) ** 3);
    ring(w.x, w.y, r, r, sky, 14);
    ring(w.x, w.y, r * 0.92, r * 0.92, ivory, 3);
    light(g, w.x, w.y, 490, '#54e1ff78');
    g.restore();
  }
  if (!s || t - s.t > 0.32) return;
  const k = clamp((t - s.t) / 0.32, 0, 1);
  g.save();
  g.globalAlpha *= 1 - k;
  stroke(g, 12, '#13ffff65', s.x, s.y, s.ex, s.ey);
  stroke(g, 3, ivory, s.x, s.y, s.ex, s.ey);
  light(g, s.ex, s.ey, 67, '#8df7ffaa');
  for (let i = 0; i < 9; i++) {
    const x = s.ex + cos(i * 2.4) * k * 106,
      y = s.ey + sin(i * 2.4) * k * 106;
    gem(g, x, y, 4, 12, i % 2 ? amber : sky);
  }
  g.restore();
}
export function oceanCombat(v, t, p) {
  for (const e of abyss.pack) {
    if (range(p, e) > 1820) continue;
    const s = e.strike,
      boss = e.kind === 'king',
      z = Math.abs(v.metres - e.m);
    const power = s ? smooth(s.start, s.at, t) * (1 - smooth(s.at, s.at + 0.42, t)) : 0;
    const death = e.dead ? clamp((t - e.dead) / 1.4, 0, 1) : 0;
    g.save();
    g.translate(e.x, e.y + 7 * sin(t * 2 + e.id) + death * 127);
    g.globalAlpha *= smooth(0, 0.72, t - e.born) * (1 - death) * (1 - smooth(boss ? 33 : 15, boss ? 83 : 40, z) * 0.8);
    if (boss) vhoruun(e, t, power);
    else {
      g.scale(e.sign, 1);
      if (e.kind === 'shark') shark(t);
      else if (e.kind === 'bell') widow(t);
      else eel(t);
    }
    g.restore();
    if (t - e.flash < 0.16) light(g, e.x, e.y, boss ? 144 : 84, '#fff79a76');
    if (e.hp) nameplate(e, t, v);
    if (s) for (const a of s.areas) area(a, Math.abs(s.m - v.metres) > 12 ? 0.13 : 0.54 + 0.46 * power, t >= s.at);
  }
  for (const s of slots) {
    const other = s.avatar.voyage;
    if (other?.swim && Math.abs(v.metres - other.metres) < 42) weapons(other, t);
  }
}
