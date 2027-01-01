// Roadside letter boxes, hand-made chimes and a woven nest. The marks can be read without colour or sound.
import { state } from '../core/state.js';
import { progress } from '../core/record.js';
import { answer, cranePost as post } from '../world/cranePost.js';
import { ctx as g } from './canvas.js';
import { light, linear } from './gradients.js';
import { box, line, oval, shape } from './masonry.js';
import { herald } from './heraldry.js';
import { drawPostCrane } from './postCrane.js';

const { sin, cos, PI } = Math;
const ink = '#21192b',
  bone = '#fff4cd',
  brass = '#ffbb50',
  wax = '#e34338';
const bright = ['#ffc960', '#8fefff', '#ff9bc4'];
const glyph = [
  'M0 -12L3 -6L8 -8L6 -3L12 0L6 3L8 8L3 6L0 12L-3 6L-8 8L-6 3L-12 0L-6 -3L-8 -8L-3 -6Z',
  'M3 -11C-4 -7 -5 5 10 5C6 13 -8 12 -10 2C-12 -6 -5 -12 3 -11Z',
  'M-10 9L-9 0Q-7 -9 11 -11Q11 -6 1 -3L9 -4Q8 1 -1 1L5 1Q3 6 -4 6Z',
];
function symbol(i, x, y, r, on = true) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  oval(g, 0, 0, 15, 15, on ? brass : '#6c748c', ink);
  oval(g, 0, 0, 12.8, 12.8, '#172341');
  herald(g, glyph[i], on ? bright[i] : bone);
  if (!i) oval(g, 0, 0, 3.3, 3.3, '#fff8cf');
  g.restore();
}
function envelope(x, y, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  box(g, -13, -8, 26, 16, '#ffdb99', ink);
  shape(g, bone, ink, -13, -8, 13, -8, 0, 2);
  oval(g, 0, 1, 3.1, 3.1, wax, ink);
  g.restore();
}
function flag(x, y, snow, open, t) {
  const a = sin(t * 3.5) * 3.6,
    b = sin(t * 3.5 - 1.4) * 5;
  const color = !open ? '#6f5562' : snow ? '#1da2bc' : '#ba3031';
  g.save();
  g.translate(x, y);
  shape(g, color, ink, 0, -1, 17, -3 + a, 39, -2 + b, 32, 6 + b, open ? 39 : 26, 16 + b, 17, 14 + a, 0, 17);
  line(g, open ? bone : '#d89f76', 1.6, 3, 2, 17, a, 34, 1 + b);
  if (open) envelope(14, a + 7, 0.57);
  else line(g, ink, 2.7, 18, 14 + a, 17, 9 + a, 24, 6 + b);
  g.restore();
}
function trunk(h) {
  oval(g, 0, 0, 30, 8, '#180e265c');
  box(g, -7, -h, 14, h, '#703a30', ink);
  box(g, -6, -h + 2, 4, h - 5, '#c07447');
  line(g, ink, 1.4, 2, -4, 2, -17, 0, -21, 3, -27);
  for (const y of [-14, -h + 6]) {
    box(g, -9, y, 18, 7, '#ad612d', ink);
    line(g, '#ffcb6c', 2, -7, y + 2, 6, y + 2);
  }
}
function supplies(open) {
  g.save();
  g.translate(40, 5);
  oval(g, 0, 0, 31, 7, '#130e2259');
  box(g, -22, -23, 44, 24, '#a35b35', ink);
  box(g, -20, -18, 39, 12, '#62302a');
  if (open) {
    shape(g, '#af7344', ink, -22, -24, -28, -40, 15, -40, 22, -24);
    shape(g, ink, null, -22, -24, -16, -31, 18, -31, 22, -24);
  } else {
    shape(g, '#e99c54', ink, -23, -23, -17, -31, 16, -31, 23, -23);
    box(g, -23, -23, 46, 6, brass, ink);
    envelope(1, -15, 0.72);
  }
  for (const x of [-17, 13]) box(g, x, -23, 4, 24, '#8994a9', ink);
  g.restore();
}
export function mailbox(snow) {
  const open = snow ? post.snow === 3 : post.ash;
  const t = state.time,
    edge = snow ? '#9ceeff' : brass;
  trunk(96);
  flag(4, -101, snow, open, t);
  oval(g, 0, -105, 4.6, 5, brass, ink);
  box(g, -24, -68, 48, 41, linear(0, -68, 0, -25, '#426578', '#22223a', '#6b4650'), ink);
  for (const k of [-1, 1]) line(g, edge, 2, k * 21, -64, k * 21, -30);
  box(g, -26, -32, 52, 6, '#bc7045', ink);
  herald(g, 'M-34 -62L-19 -79L0 -84L19 -79L34 -62L12 -65L0 -60L-12 -65Z', snow ? '#388796' : '#bd3931', ink, 2.4);
  line(g, snow ? '#fff' : brass, 3, -27, -71, -18, -80, 0, -85, 19, -80, 27, -71);
  line(g, ink, 6, -14, -53, 14, -53);
  line(g, brass, 1.4, -14, -50, 14, -50);
  if (open) {
    const waiting = !progress().claimed.includes(snow ? 'post-sleet' : 'post-ash');
    if (waiting) light(g, 0, -48, 32, '#fff4977a');
    envelope(0, waiting ? -50 + sin(t * 3) * 2 : -42, waiting ? 1.1 : 0.7);
    if (post.cargo === 'watch') supplies(snow ? post.tower : post.forge);
    if (post.cargo === 'home') {
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate(27 + i * 8, -4 - i * 1.6);
        g.rotate((i - 1.5) * 0.28);
        envelope(0, 0, 0.74);
        g.restore();
      }
    }
  } else {
    herald(g, 'M-12 -52H9L13 -35L6 -38L3 -34L-8 -36Z', bone, ink);
    line(g, '#9f6240', 1.6, -6, -47, 6, -47, -4, -43, 3, -42);
    light(g, 0, -45, 29 + 3 * sin(t * 4), '#ffd46254');
  }
}
function bells(i, amp, t) {
  for (let j = -1; j <= 1; j++) {
    g.save();
    g.translate(j * 13, -70);
    g.rotate((0.05 + amp * 0.32) * sin(t * 5 + j * 1.3));
    const n = 14 - j * 3;
    line(g, ink, 1.6, 0, 0, 0, n);
    g.translate(0, n);
    if (i === 0) {
      herald(g, 'M0 -3L6 7L3 18L0 24L-5 15L-5 5Z', '#ffb836', ink);
      shape(g, '#fffbbd', null, 0, -2, 1, 15, -4, 8);
    } else if (i === 1) {
      herald(g, 'M-4 0H4L5 18L-5 21Z', linear(-5, 0, 5, 0, '#167594', '#bdffff', '#43a6c0'), ink);
      line(g, bone, 1.3, -2, 3, -2, 16);
    } else {
      for (let k = 0; k < 3; k++) {
        herald(g, 'M0 0Q9 6 4 11L-4 11Q-9 6 0 0Z', k ? '#f5b7da' : '#ed74af', ink);
        line(g, bone, 1.6, 0, 3, -2, 8);
        g.translate(0, 9);
      }
    }
    g.restore();
  }
}
export function chime(i) {
  const t = state.time,
    age = t - post.echo;
  const hit = i === post.struck && age >= 0 && age < 1.1;
  const amp = hit ? (1 - age / 1.1) ** 2 : 0;
  const lit = answer.indexOf(i) < post.snow;
  const tint = hit && post.miss ? '#ff483a' : bright[i];
  trunk(83);
  herald(g, 'M-27 -84L-15 -80Q0 -85 15 -80L27 -84L21 -71Q0 -67 -21 -71Z', '#604249', ink, 2);
  line(g, brass, 2, -21, -77, 0, -75, 21, -77);
  if (lit || hit) {
    light(g, 0, -56, 51 + amp * 14, tint + '86');
    for (let m = 0; m < 6; m++) {
      const u = (m / 6 + t * 0.54) % 1;
      oval(g, cos(7 * u + m) * 22, -36 - 63 * u, 1.5, 2.5, tint);
    }
  }
  bells(i, amp, t);
  symbol(i, 0, -86, 1.18, lit || hit);
  if (hit) {
    g.save();
    g.globalAlpha *= amp;
    g.beginPath();
    g.ellipse(0, 0, 20 + 65 * age, 8 + 23 * age, 0, 0, 2 * PI);
    g.strokeStyle = tint;
    g.lineWidth = 4;
    g.stroke();
    g.restore();
  }
}
export function nesting() {
  const t = state.time,
    show = t - post.read;
  oval(g, 0, 2, 46, 16, '#132a484e');
  oval(g, 0, -8, 37, 15, '#c98a58', ink);
  oval(g, 0, -10, 28, 10, '#512f3b');
  g.save();
  g.translate(3, -8);
  drawPostCrane(g, t, {
    snow: true,
    small: true,
    flip: sin(t * 1.22) < 0,
    bend: post.miss && t - post.echo < 0.7 ? 0.87 : Math.max(0, cos(t * 1.7)) ** 8 * 0.55,
  });
  g.restore();
  herald(g, 'M-39 -15Q-4 1 39 -15L26 5Q0 18 -29 4Z', '#9d5e43', ink, 2);
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      line(g, i % 2 ? '#ffcc83' : '#c18452', 2, -k * (38 - i * 5), -12 + k * i, 0, 6 - i * 2, k * (30 + i * 4), -2 - i * 4);
    }
  if (post.snow < 3) {
    const reveal = show >= 0 && show < 16;
    g.save();
    g.translate(0, reveal ? -88 : 24);
    if (reveal) g.scale(1.25, 1.25);
    herald(g, 'M-46 -9L-34 -13L35 -13L46 -9L42 10H-42Z', '#7b4941', ink);
    answer.forEach((id, n) => {
      if (reveal && Math.floor(show * 2) % 4 === n) light(g, 28 * (n - 1), 0, 31, bright[id] + 'a6');
      symbol(id, (n - 1) * 28, 0, 0.82, true);
    });
    g.restore();
  }
}
export function catchWire() {
  const t = state.time;
  if (!post.ash) {
    g.save();
    g.translate(-11, 0);
    drawPostCrane(g, t, { bend: 0.34 + 0.3 * sin(4 * t) });
    g.restore();
    for (const k of [-1, 1]) {
      line(g, ink, 7, k * 40, 5, k * 40, -30);
      line(g, '#b97740', 4, k * 40, 3, k * 40, -29);
      line(g, ink, 4, k * 40, -24, 0, -13, -k * 40, -6);
      line(g, '#e7ba8e', 1.8, k * 40, -24, 0, -13, -k * 40, -6);
    }
    oval(g, 0, -13, 5, 5, wax, ink);
  } else {
    line(g, '#e7ba8e', 1.8, 40, 0, 20, -2, 24, -6);
    line(g, '#e7ba8e', 1.8, -39, -1, -21, 0, -15, -4);
  }
}
export function blades() {
  const t = state.time;
  oval(g, 0, 0, 25, 7, '#1a0b275c');
  light(g, 3, -7, 28 + 2 * sin(t * 3), '#ffd15f79');
  g.rotate(-0.78);
  for (const k of [-1, 1]) {
    oval(g, k * 6, 3, 5, 6, '#d57631', ink);
    oval(g, k * 6, 3, 2.7, 3.2, ink);
    shape(g, k === 1 ? '#e0ffff' : '#8fb6c7', ink, k * 6, -1, -k * 8, -30, -k * 5, -12);
  }
  oval(g, 0, -9, 2.5, 2.5, brass, ink);
}
export function folded() {
  const t = state.time;
  const open = progress().claimed.includes('post-fold');
  oval(g, 0, 2, 22, 7, '#1f101d52');
  if (open) return envelope(0, 0, 0.82);
  light(g, 0, -6, 46, '#ffeb98a2');
  g.scale(1.23, 1.23);
  g.translate(0, -6 + sin(t * 2));
  shape(g, '#ffd27c', ink, -7, -7, -27, -16, -14, -2, 1, 3, 13, -1, 19, -25, 25, -19, 19, -20, 14, -6);
  shape(g, bone, ink, 6, 0, -20, -22, -10, 0, 2, 3);
  line(g, '#db9854', 1.4, -14, -14, -3, -1);
  line(g, ink, 1.4, 7, -1, 13, -8, 18, -19);
  oval(g, -1, 0, 4, 4, wax, ink);
}
