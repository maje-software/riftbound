// Orun's charge, breakable shield and lightning. The underlying ground paint uses combat dimensions.
import { state } from '../core/state.js';
import { ctx as g, inView } from '../render/canvas.js';
import { circle, sat, tau } from '../render/battlePaint.js';
import { countdown, ease } from '../render/choreography.js';
import { plaque, shade, glow } from '../render/landscape.js';
import { armour } from '../render/stormwright.js';
import { BROKEN, COLLAPSE, RECOVERY, titan, titanBody } from './titan.js';

const { PI, cos, sin, max, min, abs } = Math,
  sides = [-1, 1],
  lerp = (a, b, k) => a + (b - a) * k;
const cyan = '#50e8ff',
  flash = '#edffff',
  night = '#17142f',
  sun = '#ffd08a',
  ember = '#ffb64d',
  coral = '#ff676d';
const phaseColours = [cyan, '#c39aff', '#ffa64e'];
function stroke(c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function diamond(x, y, w, h, c) {
  g.beginPath();
  g.moveTo(x, y - h);
  g.lineTo(x + w, y);
  g.lineTo(x, y + h);
  g.lineTo(x - w, y);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function arc(x, y, r, w, c, a = 0, b = tau) {
  g.beginPath();
  g.arc(x, y, r, a, b);
  stroke(c, w);
}
function disc(x, y, r, c) {
  circle(x, y, r, r, c);
}
// Bounded segment counts. Lightning changes at 16Hz, independent of render rate.
function fork(x, y, u, v, seed, jitter, w, c) {
  const n = 16,
    t = Math.floor(state.time * 16) * 0.79 + seed;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 1; i < n; i++) {
    const p = i / n,
      size = jitter * sin(PI * p);
    g.lineTo(lerp(x, u, p) + size * sin(i * 11.1 + t), lerp(y, v, p) + size * cos(i * 45.7 + t));
  }
  g.lineTo(u, v);
  stroke(c + '40', w * 6);
  stroke(c, w * 2.3);
  stroke(flash, w);
}
function shatter(x, y, r, p, hue) {
  if (!(p > 0 && p < 1)) return;
  g.save();
  g.translate(x, y);
  g.globalAlpha *= ease(1 - p);
  arc(0, 0, r * (1 - (1 - p) ** 3), 3, hue);
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      d = r * (0.4 + 0.6 * sin(j * 8) ** 2) * Math.sqrt(p);
    const h = r * 0.54 * sin(PI * p);
    armour('splinter', cos(a) * d, sin(a) * d * 0.72 - h * (0.6 + 0.4 * sin(j)), 0.4 + 0.44 * sin(j) ** 2, 6 * p + j);
    diamond(cos(a) * d, sin(a) * d - h, 2, 7, flash);
  }
  g.restore();
}
function hail(t, r, hue) {
  for (let i = 0; i < 14; i++) {
    const k = (i * 0.618 + t * 0.45) % 1;
    const x = sin(i * 8.5 + t * 0.35) * 0.75 * r;
    diamond(x, -r * k, 1.9 * sin(PI * k), 4 * sin(PI * k), i % 2 ? flash : hue);
  }
}
export function drawTitanGround() {
  // Under his feet while he lives: he is drawn between two ticks, titan.x and titan.y are the last one.
  const at = (titan.mode !== 'slain' && titanBody()) || titan;
  if (titan.mode === 'idle' || titan.mode === 'gone' || !inView(at.x, at.y, 660)) return;
  g.save();
  g.translate(at.x, at.y - (at.z || 0));
  if (titan.mode === 'slain') {
    const k = sat(1 - titan.clock / COLLAPSE);
    glow(0, 0, 288, cyan, (1 - k) * 0.86);
    shatter(0, 0, 216, k, cyan);
    if (k < 0.5) {
      g.globalAlpha *= 1 - 2 * k;
      fork(0, 0, 14, -390, 2, 32, 6, cyan);
    }
  } else {
    const hue = titan.open ? ember : cyan;
    glow(0, 0, 140, hue, 0.27);
    g.scale(1, 0.38);
    for (let i = 0; i < 6; i++) {
      const a = state.time * 0.87 + (i * tau) / 6;
      arc(0, 0, 83, 2.2, hue, a, a + 0.57);
    }
  }
  g.restore();
}
function pulse(h, age, k) {
  const r = h.r + max(0, age) * h.speed;
  g.beginPath();
  g.arc(0, 0, r + h.wide, 0, tau);
  g.arc(0, 0, r - h.wide, 0, tau, true);
  g.fillStyle = '#7228bb79';
  g.fill('evenodd');
  for (const sign of sides) arc(0, 0, r + sign * h.wide, 2.6, cyan);
  arc(0, 0, r, 6, '#f2dfff94');
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    arc(0, 0, r + 7 * sin(j + state.time * 9), 3, flash, a, a + 0.4 * k);
    if (age > 0) {
      // Sparks travel around the wave while staying inside its collision band.
      const t = a + state.time,
        d = r + 9 * sin(t * 8),
        x = cos(t) * d,
        y = sin(t) * d;
      glow(x, y, 32, cyan, 0.63);
      diamond(x, y, 3, 7, flash);
    }
  }
}
function lance(h, age, k) {
  g.rotate(h.a);
  g.fillStyle = age < 0 ? '#8324d15e' : '#c798ffab';
  g.fillRect(0, -h.r, h.len, 2 * h.r);
  for (const sign of sides) {
    g.fillStyle = '#5c438e';
    g.fillRect(0, sign * h.r - 3, h.len, 6);
    g.fillStyle = '#edcbff';
    g.fillRect(0, sign * h.r - 1, h.len, 2);
  }
  for (let j = 0; j < 10; j++) {
    const x = ((j + ((state.time * 2) % 1)) * h.len) / 10;
    g.beginPath();
    g.moveTo(x - 9, -18);
    g.lineTo(x, 0);
    g.lineTo(x - 9, 18);
    stroke('#dfc3ffad', 3);
  }
  if (age >= 0 || k > 0.7) fork(0, 0, h.len, 0, h.a * 6, 17, age < 0 ? 1 : 5, '#cd9aff');
}
function seal(h, age, k) {
  const c = h.type === 'storm' ? cyan : coral;
  disc(0, 0, h.r, h.type === 'storm' ? '#056eaa80' : '#bc262264');
  arc(0, 0, h.r, 7, night);
  arc(0, 0, h.r, 3, c);
  arc(0, 0, h.r - 5, 3, flash, -PI / 2, tau * k - PI / 2);
  arc(0, 0, h.r * (1 - k), 2, c);
  for (let j = 0; j < 8; j++) {
    g.rotate(tau / 8);
    diamond(h.r, 0, 10, 5, night);
    diamond(h.r, 0, 7, 3, c);
  }
  if (age >= 0) {
    glow(0, 0, h.r * 1.45, c, 0.87);
    for (let j = 0; j < 7; j++) fork(0, 0, h.r * cos((j * tau) / 7), h.r * sin((j * tau) / 7), j, 8, 2, c);
  } else if (h.type === 'storm') {
    g.beginPath();
    g.moveTo(7, -24);
    g.lineTo(-11, 4);
    g.lineTo(7, -4);
    g.lineTo(-9, 24);
    stroke(night, 9);
    stroke(flash, 4);
  }
}
export function drawTitanHazards() {
  for (const h of titan.marks) {
    if (!inView(h.x, h.y, h.len || 750)) continue;
    const age = h.age - h.wait,
      k = sat(h.age / h.wait);
    g.save();
    g.translate(h.x, h.y - (h.z || 0));
    if (age >= 0) g.globalAlpha *= ease((h.life - age) / min(h.life, 0.19));
    if (h.type === 'pulse') pulse(h, age, k);
    else if (h.type === 'cleave') lance(h, age, k);
    else seal(h, age, k);
    g.restore();
  }
}
function arcs(time, charge, hue, breakApart) {
  g.save();
  g.translate(0, -46);
  const rad = 68 + charge * 6 + breakApart * 12;
  g.globalAlpha *= 1 - breakApart * 0.67;
  glow(0, 0, rad * 2, hue, 0.27 + charge * 0.29);
  for (let j = 0; j < 8; j++) {
    g.save();
    g.rotate((j * tau) / 8 + time * 0.35);
    arc(0, 0, rad, 9, night, 0.02, 0.62);
    arc(0, 0, rad, 4, sun, 0.02, 0.62);
    arc(0, 0, rad - 8, 2, hue, -0.04, 0.38);
    g.rotate(0.72);
    diamond(rad, 0, 14, 6, night);
    diamond(rad, 0, 10, 4, hue);
    diamond(rad, 0, 5, 2, flash);
    g.restore();
  }
  g.restore();
}
function mantle(time, hue, charge, broken) {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    // Drifting plinth chips ascend behind the raised shoulders, settling as the engine goes dark.
    for (let j = 0; j < 3; j++) {
      const x = 72 + j * 21 + 6 * sin(time * 1.7 + j),
        y = -84 + j * 19 + 9 * cos(time * 2.4 + j) + broken * 70;
      const turn = 0.32 * j + 0.23 + sin(time * 1.5 + j) * 0.11;
      if (charge > 0.55) fork(x, y, side * 12, -58, j, 0.16 * x, 1, hue);
      armour('splinter', x, y, 1.16 - 0.18 * j, turn);
    }
    g.restore();
  }
}
function reactor(time, charge, open, hue) {
  const colour = open > 0.4 ? sun : hue,
    r = 16 + 2 * sin(time * 5) + charge * 3 + open * 6;
  glow(0, 0, r * 2.8, colour, 0.87);
  disc(0, 0, r, night);
  arc(0, 0, r, 3, colour);
  g.save();
  g.rotate(time * 0.9);
  for (let k = 0; k < 3; k++) {
    g.rotate(tau / 3);
    arc(0, 0, r - 5, 3.4, colour, 0, 1.68);
    if (open > 0.13) fork(r, 0, r + 29 * open, 12, k, 4, 1.1, colour);
  }
  g.restore();
  diamond(0, 0, 0.75 * r, 1.2 * r, colour);
  diamond(0, 0, 0.38 * r, 0.94 * r, flash);
  glow(0, 0, r, flash, 0.39);
}
// Each fist travels along an arc through its lift, suspension, hammer stroke, and return.
// The end point is the locked position, even if the target has moved since.
function fistPose(e, side, frame) {
  const { t, hue, chestX, chestY, charge, kind, broken, release } = frame;
  const anchorX = chestX + side * 62,
    anchorY = chestY - 14;
  const gait = side * (e.moving ? sin(e.stride || 0) * 13 : 0);
  let x = anchorX + side * (28 + 5 * cos(t * 2 + side)),
    y = anchorY + 69 + gait + 7 * sin(t * 2 + side);
  let yaw = side * 0.25,
    scale = 1.03,
    force = 0;
  const mark = titan.marks.find((h) => h.type === 'fist' && (h.hand || e.hand || 1) === side);
  if (mark) {
    const k = sat(mark.age / mark.wait),
      since = mark.age - mark.wait;
    const rise = ease(k / 0.64),
      plunge = ease((k - 0.68) / 0.32),
      retract = ease((since - 0.085) / max(0.16, mark.life - 0.085));
    const power = 1 - retract;
    const targetX = mark.x - e.x,
      targetY = mark.y - e.y + ((e.z || 0) - (mark.z || 0)) - 43;
    const peakX = lerp(anchorX, targetX, 0.71) + side * (36 + sin(PI * k) * 13);
    const peakY = min(targetY - 174, anchorY - 94);
    x = lerp(x, lerp(peakX, targetX, plunge), rise * power);
    y = lerp(y, lerp(peakY, targetY, plunge), rise * power);
    yaw = side * (0.28 - 0.59 * rise + 0.34 * plunge) * power;
    scale += 0.29 * rise * power;
    force = power * rise;
    if (since < 0.03 && k > 0.73) {
      g.save();
      g.globalAlpha *= 0.22;
      armour('gauntlet', lerp(x, peakX, 0.23), lerp(y, peakY, 0.23), scale, yaw, side);
      g.restore();
    }
  } else if (kind === 'storm') {
    x += side * 30 * charge;
    y -= 139 * charge;
    yaw += side * charge * 1.94;
    force = charge;
  } else if (kind === 'pulse') {
    x -= side * (55 * charge - 40 * sin(PI * release));
    y -= charge * 12;
    force = charge;
  } else if (kind === 'cleave') {
    x += side * 15 * charge + cos(e.face || 0) * 51 * sin(PI * release);
    y -= 47 * charge - sin(e.face || 0) * 49 * sin(PI * release);
    yaw += side * 0.9 * charge;
    force = charge;
  }
  y = lerp(y, -31 + side * 4, broken);
  const elbowX = lerp(anchorX, x, 0.57) + side * (15 + force * 14),
    elbowY = lerp(anchorY, y, 0.57) + 15;
  g.beginPath();
  g.moveTo(anchorX, anchorY);
  g.lineTo(elbowX, elbowY);
  g.lineTo(x, y);
  stroke('#140d2acc', 28);
  stroke('#373562', 20);
  stroke('#6594ba', 7);
  if (force > 0.15 || e.phase > 1) {
    fork(anchorX, anchorY, elbowX, elbowY, side * 11, 14 + force * 14, 1.8, hue);
    fork(elbowX, elbowY, x, y, side * 8, 18, 1.6, hue);
  }
  armour('splinter', elbowX, elbowY, 1.31, Math.atan2(y - anchorY, x - anchorX) - PI / 2);
  armour('pauldron', anchorX, anchorY - force * 16, 1.07, side * (0.04 - 0.44 * force + broken * 0.38), side);
  return { x, y, scale, yaw, force, side };
}
function swing(p, t, hue) {
  const { x, y, scale, yaw, force, side } = p;
  if (force > 0.03) {
    glow(x, y, 78, hue, 0.62 * force);
    for (let k = 0; k < 2; k++) {
      const a = t * 3 + k * PI;
      arc(x, y, 41 * scale, 3, hue, a, a + 2 * force);
    }
  }
  armour('gauntlet', x, y, scale, yaw, side);
  if (force > 0.1) {
    g.save();
    g.globalAlpha *= force;
    fork(x - 29, y - 16, x + 25, y + 6, t, 11, 1.25, hue);
    glow(x, y - 6, 27, hue, 0.62);
    g.restore();
  }
}
function legs(e, x, y) {
  const stride = e.stride || 0;
  for (const side of sides) {
    const step = e.moving ? side * sin(stride) : 0;
    const px = side * 29 + step * cos(e.face || 0) * 14,
      py = -16 - 15 * max(0, step) + 7 * step * sin(e.face || 0);
    shade(px, 2, 34, 12);
    armour('splinter', x * 0.5 + side * 23, (y + py) * 0.5 + 13, 1.55, side * 0.16, side);
    armour('foot', px, py, 1, side * 0.12 + step * 0.13, side);
  }
}
function stormBolt(h, e) {
  const x = h.x - e.x,
    y = h.y - e.y + (e.z || 0) - (h.z || 0),
    age = h.age - h.wait;
  const k = sat(h.age / h.wait);
  if (age < 0) {
    // Preserve the danger edge when the baited lightning lands under the giant.
    if (Math.hypot(x, y) < 212) {
      arc(x, y, h.r, 2.4, cyan);
      arc(x, y, h.r - 5, 2, flash, -PI / 2, tau * k - PI / 2);
    }
    if (k < 0.28) return;
    const height = 44 + 390 * (1 - k);
    g.save();
    g.globalAlpha *= k * 0.78;
    fork(x, y - height, x - 35, y - height - 148, 4, 14, 1.7, cyan);
    glow(x, y - height, 35, flash, 0.51);
    g.restore();
    return;
  }
  g.save();
  g.globalAlpha *= ease(1 - age / h.life);
  const w = lerp(4.5, 1, sat(age / 0.31));
  fork(x, y, x - 40, y - 518, 11, 34, w, cyan);
  for (const d of sides) fork(x - 12, y - 161, x + d * 100, y - 334, d * 18, 18, w * 0.47, '#7daeff');
  shatter(x, y, h.r, age / h.life, cyan);
  glow(x, y, h.r, cyan, 0.92);
  g.restore();
}
function upperVfx(e) {
  for (const h of titan.marks) {
    const age = h.age - h.wait;
    if (h.type === 'storm') {
      stormBolt(h, e);
      continue;
    }
    const x = h.x - e.x,
      y = h.y - e.y + (e.z || 0) - (h.z || 0);
    // Repeat the boundary over scenery if a tree or the boss occludes the ground paint.
    g.save();
    g.translate(x, y);
    g.globalAlpha *= age < 0 ? 0.79 : 0.64 * ease(1 - age / h.life);
    if (h.type === 'fist') {
      arc(0, 0, h.r, 2.4, age < 0 ? coral : ember);
      if (age > 0) shatter(0, 0, h.r * 1.45, age / h.life, ember);
    }
    if (h.type === 'cleave') {
      g.rotate(h.a);
      for (const sign of sides) {
        g.beginPath();
        g.moveTo(0, sign * h.r);
        g.lineTo(h.len, sign * h.r);
        stroke('#cbadff', 2.3);
      }
      if (age >= 0) fork(0, 0, h.len, 0, h.a * 14, 12, 3, cyan);
    }
    g.restore();
  }
}
export function drawTitan(e) {
  // The server sets idle on release. Finish the previous motion against its live marks.
  const release = e.recover > 0 ? ease(countdown(e, 'recover') / RECOVERY) : 0;
  const recoil = release > 0 && e.cast === 'idle' && titan.marks.findLast((h) => h.age >= h.wait);
  const t = state.time,
    kind = recoil ? recoil.type : e.cast || 'idle',
    phase = e.phase || 1,
    hue = phaseColours[phase - 1] || cyan;
  const tWind = countdown(e, 'wind'),
    pace = e.pace || 1;
  const winding = e.wind > 0 ? ease((1 - tWind / pace) / 0.83) : ease((release - 0.21) / 0.79);
  const charge = ['storm', 'pulse', 'cleave', 'fist'].includes(kind) ? winding : 0;
  const open = max(0, e.open || 0),
    broken = ease((BROKEN - open) / 0.19) * ease(open / 0.46);
  const rise = kind === 'rise' ? ease((1 - tWind / pace) * 1.22) : 1;
  const look = cos(e.face ?? PI * 0.5),
    gait = e.moving ? sin(e.stride || 0) : 0;
  const chestX = look * 10 + gait * 4 + sin(t * 1.7) * 2 - (kind === 'fist' ? charge * (e.hand || 1) * 10 : 0);
  const chestY = -94 + sin(t * 2.5) * 3 + broken * 29 - charge * 10 - abs(gait) * 5;
  const frame = { t, hue, chestX, chestY, kind, charge, release, broken };
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  shade(0, 5, 96, 30);
  if (rise < 1) {
    shatter(0, 0, 134, rise, hue);
    g.globalAlpha *= rise;
    g.translate(0, (1 - rise) * 82);
  }
  if (titan.mode === 'roam') {
    plaque('ORUN · THE STORMBREAKER', 0, -262, sun);
    plaque('Approach or attack to challenge', 0, -240, flash);
  }
  legs(e, chestX, chestY);
  g.save();
  g.translate(chestX, chestY);
  arcs(t, charge, hue, broken);
  mantle(t, hue, charge, broken);
  g.restore();
  const fists = sides.map((side) => fistPose(e, side, frame));
  g.save();
  g.translate(chestX, chestY);
  armour('chest', 0, 0);
  reactor(t, charge, broken, hue);
  for (const side of sides) {
    const height = broken * (sin(t * 3 + side) * 4 + 3);
    armour('rib', side * broken * 32, height, 1, -side * broken * 0.36, side);
  }
  g.save();
  g.translate(look * 9, -59 + broken * 11 + sin(t * 2 + 1.2) * 2);
  g.rotate(look * 0.1 + broken * 0.13);
  armour('mask', 0, 0, 1.07);
  for (const side of sides) glow(side * 12, 2, 22, hue, 0.49 + charge * 0.47);
  g.restore();
  if (open > 0) {
    shatter(0, 0, 126, (BROKEN - open) / 0.71, ember);
    arc(0, 0, 33, 3.5, ember, -PI * 0.5, (tau * open) / BROKEN - PI * 0.5);
  }
  if (e.hit > 0) glow(0, 0, 94, flash, min(1, e.hit * 5));
  g.restore();
  for (const p of fists) swing(p, t, hue);
  hail(t, 186, hue);
  upperVfx(e);
  if (open > 0) plaque('CORE EXPOSED · ' + open.toFixed(1) + 's', 0, -203, ember);
  g.restore();
}
