// Expedition encounters. The feet and hit warnings stay in world space while the upper body anticipates and releases.
import { drawSovereign } from '../render/sovereigns.js';
import { paintSeraph } from '../render/procession.js';
import { state } from '../core/state.js';
import { ctx as g } from '../render/canvas.js';
import { piece, ink, ivory } from '../render/foeRig.js';
import { line, oval, shape } from '../render/horses.js';
import { monsterPose } from '../render/colossi.js';
import { countdown, gaze, light, tau, ease } from '../render/choreography.js';

function boots({ step, lift }, rock) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    const ankle = [6 + 2.8 * step, -1.5 - 5 * Math.max(0, side * lift)];
    line(ink, 7.6, [5, -11], ankle);
    line(rock ? '#a74933' : '#a3c28f', 4.8, [5, -11], ankle);
    g.translate(...ankle);
    g.rotate(0.3 * side * lift);
    piece('M-3 -3 Q0 -5 5 -2 L7 1 Q3 3 -4 1Z', rock ? '#593240' : '#e7e6af');
    g.restore();
  }
}
function spore(t, m, look) {
  const { wind: w, strike: s, step, flinch } = m;
  boots(m, false);
  const y = -14 + 4 * w - 6 * s - 2 * Math.abs(step);
  g.translate(-1.6 * step + 3 * s * look, y);
  g.rotate(0.12 * step - 0.16 * flinch);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(7, 1);
    g.rotate(0.8 * w - 1.1 * s + 0.28 * step * side);
    piece('M-1 -2 Q6 -4 9 4 Q13 8 7 9 Q3 9 1 4Z', '#93bb89');
    oval(8, 6, 2.8, 2.7, '#ffeec2');
    g.restore();
  }
  piece('M-7 -9 C-6 0 -14 4 -8 8 Q0 12 8 8 C13 3 7 -1 7 -9Z', '#c2c894');
  oval(0, 3, 7, 5.7, '#fff5c9');
  for (const side of [-1, 1]) {
    const x = side * 3.8 + look * 1.8;
    oval(x, 1, 2, 2.7 - w * 1.4, ink);
    oval(x + 0.3, 1, 1, 1.3, '#71ffc4');
  }
  oval(look, -0.1 + 5, 1 + s * 1.5, 0.6 + s * 1.9, '#365243');
  g.translate(0, -5);
  g.rotate(Math.sin(t * 2.5) * 0.06 + 0.07 * step);
  g.scale(1 + 0.24 * w - 0.08 * s, 1 - 0.18 * w + 0.24 * s + 0.03 * Math.sin(t * 3));
  light(0, -4, 31, '#42ffc1', w * 0.72 + s * 0.95);
  piece('M-21 1 Q0 -10 21 1 Q18 9 8 5 Q0 1 -8 5 Q-18 9 -21 1Z', w > 0.8 ? ivory : '#54ffbb');
  for (let x = -16; x <= 16; x += 4) line('#1e8666', 1, [x * 0.72, -3], [x, 2 + Math.abs(x) * 0.12]);
  piece('M-22 1 Q-21 -4 -15 -9 Q-10 -22 1 -20 C14 -19 12 -11 19 -6 L23 1 Q16 4 10 1 Q0 -4 -9 1 Q-17 5 -22 1Z', '#175460', 2);
  piece('M-19 -1 Q-13 -18 0 -19 Q12 -18 16 -6 Q11 -3 5 -5 Q-5 -8 -19 -1Z', '#28a680', 0);
  for (const [x, h, r] of [
    [-12, -6, 3],
    [-4, -13, 4],
    [6, -9, 2.5],
    [14, -4, 2],
  ]) {
    oval(x, h, r, r * 0.75, '#9effab', x * 0.035);
    oval(x - 0.4, h - 0.7, r * 0.68, r * 0.4, ivory);
  }
  for (let i = 0; i < 6; i++) {
    const age = (t * 0.55 + i / 6) % 1;
    oval(Math.sin(3.7 * i + t) * (15 + 12 * s), -7 - age * 26 - s * 10, 1.2, 1.6, 'rgba(149,255,204,' + (1 - age) + ')');
  }
}

function moth(t, { wind: w, strike: s, flinch }, angle) {
  g.translate(-Math.cos(angle) * s * 4, -17 + Math.sin(t * 4) * 2 - w * 5 - Math.sin(angle) * s * 4);
  g.rotate(angle + Math.PI / 2 + flinch * 0.15);
  const beat = t * 12;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    for (let rear = 1; rear >= 0; rear--) {
      g.save();
      const flap = Math.sin(beat - rear * 0.72);
      g.translate(2, rear ? 2 : -4);
      g.rotate(0.13 * flap + w * (rear ? 0.43 : 0.78) - s * 0.37);
      g.scale(0.68 + 0.29 * flap * (1 - w) + w * 0.19 + s * 0.17, 1);
      if (rear) {
        piece('M0 0 L19 -3 L26 7 L18 21 L13 15 L10 18 L5 7Z', '#8966badf');
        shape('#b8e6ff', [2, 2], [24, 6], [16, 11], [17, 17]);
        line('#e6c3ff', 1, [1, 1], [11, 6], [15, 14]);
      } else {
        piece('M0 1 Q6 -14 15 -20 L34 -24 L29 -10 L32 -6 L21 2 L9 3Z', '#7749b2ed', 2);
        shape('#decbff', [2, 0], [16, -19], [31, -22], [19, -5]);
        shape('#a4eefe', [3, -1], [28, -20], [19, -6]);
        line(ivory, 1.25, [1, 1], [19, -6], [30, -20]);
        piece('M14 -7 L20 -14 L26 -9 L21 -2Z', '#58307d', 1);
        oval(20, -8, 2.5, 3, '#ffca70');
      }
      g.restore();
    }
    line(ink, 2, [1, -9], [5, -18], [11 + Math.sin(t * 4), -22]);
    oval(11 + Math.sin(t * 4), -22, 1.8, 1.8, '#ffe795');
    g.restore();
  }
  for (let j = 0; j < 5; j++) {
    const r = 4.6 - j * 0.64,
      x = Math.sin(t * 4 - j * 0.57) * j * 0.57;
    oval(x, 14 - j * 4.5, 2.2 + j * 0.7, 3.9, ink);
    oval(x, 14 - j * 4.5, 1 + j * 0.7, 2.2, r > 3 ? '#a176bc' : '#6e438b');
  }
  oval(0, -10, 6, 5, ink);
  for (const side of [-1, 1]) oval(3 * side, -11, 1.7, 2.2, '#ffc860');
  light(0, -6, 15 + 12 * w, '#ffb63d', 0.48 + w);
  oval(0, -3, 3 + w, 4 + w, s || w > 0.78 ? ivory : '#ffb341');
}

// The tail curls around the raised fists, then follows the slam with a delayed wave.
function imp(t, m, look) {
  const { wind: w, strike: s, step, flinch } = m,
    heat = w > 0.74 || s > 0.3 ? '#fff296' : '#ff8537';
  let x = -6,
    y = -9;
  for (let j = 0; j < 7; j++) {
    const a = 2.84 + j * (0.29 + 0.19 * w) + 0.39 * Math.sin(t * 4 - j * 0.57) - 0.42 * s;
    const next = [x + 4.7 * Math.cos(a), y + 4.7 * Math.sin(a)];
    line(ink, 5 - j * 0.35, [x, y], next);
    line('#b45639', 2.3 - j * 0.16, [x, y], next);
    [x, y] = next;
  }
  light(x, y, 10, '#ff571e', 0.68);
  shape(heat, [x - 3, y], [x + 2, y - 7], [x + 3, y + 1], [x, y + 4]);
  boots(m, true);
  g.translate(step * 1.8, -13 - 3 * w + 3 * s - 2 * Math.abs(step));
  g.rotate(0.11 * step - 0.16 * flinch);
  piece('M-8 -8 L9 -8 L10 2 L6 8 L-6 8 L-10 2Z', '#63313c');
  line(heat, 1.8, [-6, -6], [-1, 0], [-3, 3], [0, 6], [1, 1], [6, -4]);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(8, -5);
    g.rotate(-1.75 * w + 0.57 * s + 0.24 * step * side);
    line(ink, 8, [0, 0], [7, 2], [9, 8]);
    line('#ae4434', 5, [0, 0], [7, 2], [9, 8]);
    g.translate(10, 7);
    piece('M-5 -4 L0 -7 L6 -5 L7 2 L3 6 L-4 5 L-6 1Z', '#422339');
    shape('#965044', [-5, -4], [0, -6], [5, -4], [0, -1]);
    line(heat, 1.4, [-5, 0], [0, 2], [5, -2]);
    g.restore();
  }
  g.translate(look * 3, -11 + Math.sin(t * 3) + s * 2);
  light(0, -10, 21, '#ff6724', 0.28 + 0.57 * w);
  g.save();
  g.rotate(0.15 * Math.sin(t * 11));
  piece('M-7 -6 Q-2 -11 -5 -17 L-1 -14 L2 -23 Q8 -17 7 -6Z', '#ff4d26', 0);
  piece('M-4 -6 L2 -17 Q1 -11 5 -6Z', '#ffca46', 0);
  g.restore();
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    piece('M5 -3 Q13 -6 14 -15 Q19 -5 9 1Z', '#ffd599');
    g.restore();
  }
  piece('M-11 -7 L-3 -9 L0 -6 L5 -9 L11 -7 L9 3 L3 8 L-4 8 L-10 3Z', '#482638', 2);
  for (const side of [-1, 1]) oval(side * 4.6, -1, 3.6, 1.7, heat, -side * 0.42);
  line(heat, 1.2, [-4, 4], [-2, 3], [0, 5], [3, 3], [5, 4]);
}

function warning(site, left, angle, c) {
  const ready = ease(1 - left / 0.65);
  g.save();
  g.globalAlpha *= 0.46 + 0.5 * ready;
  if (site === 'glass') {
    g.rotate(angle);
    for (const a of [-0.22, 0, 0.22]) {
      g.save();
      g.rotate(a);
      const fade = g.createLinearGradient(22, 0, 235, 0);
      fade.addColorStop(0, c);
      fade.addColorStop(1, c + '00');
      line(fade, 2 + ready, [25, 0], [235, 0]);
      g.translate(38 + 44 * ready, 0);
      line(c, 2, [-5, -4], [0, 0], [-5, 4]);
      g.restore();
    }
  } else {
    const r = site === 'cinder' ? 110 : 68;
    oval(0, 0, r, r, c + '1c');
    g.strokeStyle = c + '99';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.stroke();
    g.strokeStyle = c;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, r, -tau / 4, tau * (ready - 0.25));
    g.stroke();
  }
  g.restore();
}
export function paintExpeditionFoe(e, color) {
  const left = e.windup > 0 ? Math.max(0.001, countdown(e, 'windup')) : 0;
  const m = monsterPose(e, left, 0.65);
  const [x, y] = gaze(e),
    t = state.time + (e.seed || 0);
  const aim = Number.isFinite(e.aim) && (left || m.strike) ? e.aim : Math.atan2(y, x);
  const r = e.r;
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  if (left) warning(e.site, left, aim, color);
  g.globalAlpha *= e.arrival > 0 ? 0.25 + 0.75 * ease(1 - e.arrival / 1.6) : 1 - m.flinch * 0.23;
  oval(0, 2, r * 1.2, r * 0.47, '#08071080');
  const lit =
    e.site === 'glass'
      ? paintSeraph(g, e, t, m, aim)
      : drawSovereign(g, e, e.site === 'spore' ? 'sporekin' : 'cinderFiend', {
          ...m,
          t,
          scale: r / 20.9,
          face: aim - Math.PI / 2,
          ground: 0.28,
        });
  if (!lit) {
    g.scale(r / 16, r / 16);
    if (e.site === 'glass') moth(t, m, aim);
    else if (e.site === 'spore') spore(t, m, x);
    else imp(t, m, x);
  }
  g.restore();
  const top = e.y - r * 3.35 - 7;
  g.fillStyle = ink;
  g.fillRect(e.x - r, top, 2 * r, 4);
  g.fillStyle = color;
  g.fillRect(e.x - r, top, (2 * r * e.hp) / e.max, 4);
}
