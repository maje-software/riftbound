// A brass falcon cast around a swinging bell. Its hinged pinions open on the same clock as its warnings.
import { state, slotById } from '../core/state.js';
import { ctx as g, inView } from '../render/canvas.js';
import { art, circle, still, tau } from '../render/battlePaint.js';
import { light, linear } from '../render/gradients.js';
import { tower } from '../world/kestrel.js';
import { terrainZ } from '../world/elevation.js';
import { chime, wave, waveRadius, echoRadius } from './chime.js';

const ink = '#1e1526',
  verdigris = '#236362',
  copper = '#b9542d',
  gold = '#ffc76c',
  ivory = '#fff3bc',
  mint = '#71ffe8';
function paint(d, fill, outline = ink, w = 2) {
  art(d, fill, outline, w);
}
function stroke(c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function disc(x, y, rx, ry, fill, edge, width = 2) {
  circle(x, y, rx, ry, fill, 0, edge, width);
}
function joint(x, y, r, c) {
  disc(x, y, r, r, copper, ink);
  disc(x - 0.5, y - 0.65, r * 0.72, r * 0.72, ink, gold, 1.2);
  disc(x, y, r * 0.37, r * 0.37, c);
}
function wing(side, t, spread, droop, c) {
  g.save();
  g.scale(side, 1);
  g.translate(15, -8);
  const fold = Math.sin(t * 5.1);
  g.rotate(0.19 * fold - 0.23 * spread + 0.63 * droop);
  paint('M0 0Q17 -26 39 -24L49 -9L17 20L7 22Z', verdigris);
  paint('M4 4L20 -13L35 -18L14 5Z', mint, null);
  g.save();
  g.translate(29, -17);
  g.rotate(0.18 * Math.sin(t * 5.1 - 1.05) - 0.32 * spread + 0.28 * droop);
  // Each shaft pivots separately as it moves through the downstroke.
  for (let i = 5; i >= 0; i--) {
    g.save();
    g.rotate(-0.62 + i * (0.305 + spread * 0.046) + 0.087 * Math.sin(t * 5.1 - i * 0.44));
    g.scale(1 - i * 0.062, 1);
    // Six immutable feathers (two castings in each of three phases), with independent pivots.
    g.translate(32, 0);
    still('hollow-quill:' + c + (i % 2), 76, 34, 19, () => {
      g.translate(-32, 0);
      paint('M-3 1Q14 -11 35 -9L58 -15L67 -16Q55 1 35 5L23 5L26 8L9 11Z', i % 2 ? '#77372d' : '#8b4832');
      paint('M0 1L21 -7L44 -8L63 -14L44 -1L30 1L36 -2L10 5Z', i % 2 ? '#e59042' : gold, null);
      paint('M17 -6L39 -8L62 -13L46 -7L27 -4Z', ivory, null);
      paint('M2 2L17 -4L26 0L19 4L9 7Z', verdigris, ink, 1.15);
      paint('M8 1L17 -2L21 0L15 1Z', c, null);
    });
    g.restore();
  }
  paint('M-10 -9L8 -15L37 -22L22 -6L8 5Z', copper);
  paint('M-6 -9L18 -16L33 -20L15 -10L2 -6Z', gold, null);
  joint(0, 0, 10, c);
  g.restore();
  paint('M-2 3L2 -16L20 -24L31 -19L10 1L8 10Z', copper);
  paint('M1 -1L4 -15L20 -21L26 -19L13 -12Z', gold, null);
  joint(3, 0, 7, c);
  g.restore();
}
function bell(t, charge, stun, c) {
  g.save();
  g.rotate(Math.sin(t * 5.1 + 0.24) * (0.08 + charge * 0.19) + stun * 0.19);
  paint(
    'M-18 -9Q-21 13 -30 21L-30 26Q0 37 30 26L30 21Q21 13 18 -9Z',
    linear(-28, 0, 27, 0, '#784029', '#e98a3b', '#ffdc83', '#aa4e28', '#603032'),
  );
  paint('M-18 -6Q0 1 18 -6L22 11Q0 20 -22 11Z', verdigris, ink, 1.6);
  paint('M-19 2L-11 8L-6 4L0 8L7 4L11 8L19 2L15 10L0 13L-15 10Z', c, null);
  paint('M-28 20Q0 29 28 20', null, ivory, 2.3);
  disc(0, 26, 30, 6.5, '#3f1b29', ink);
  disc(0, 26, 23, 4, '#793f2e', gold, 1);
  g.rotate(Math.sin(t * 6.13) * (0.24 + charge * 0.29));
  paint('M-2 10L-1 35L2 34L2 10Z', gold, ink, 1.6);
  joint(0, 35, 7, c);
  light(g, 0, 35, 24 + charge * 22, c + '95');
  g.restore();
}
function hood(charge, droop, c, face) {
  g.save();
  g.translate(Math.cos(face) * 5, -23 + Math.sin(face) * 3 + droop * 11 - charge * 4);
  g.rotate(Math.cos(face) * 0.13 - droop * 0.26);
  // Broken diadem, hooked bill, and hinged orbital plates.
  paint('M-16 -16L-10 -31L-6 -25L1 -42L7 -24L13 -32L17 -14L0 0Z', copper);
  paint('M-9 -20L1 -37L5 -19L1 -8Z', gold, null);
  paint('M0 -23L18 -17L26 -22L22 1L12 12L0 18L-13 12L-22 1L-26 -22L-18 -17Z', '#323142', ink, 2.8);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    paint('M9 -9L30 -17L24 0L29 -1L15 15L4 7Z', verdigris);
    paint('M11 9L22 2L15 12Z', mint, null);
    paint('M0 -9L19 -11L18 0L6 9L0 4Z', ink);
    if (droop < 0.5) {
      paint('M4 -2L17 -7L13 1L7 3Z', c, null);
      disc(11, 0, 2, 2.5, ivory);
      light(g, 11, 0, 12 + 9 * charge, c + '76');
    } else paint('M5 1L13 4L17 0', null, c, 1.5);
    paint('M0 -19L10 -21L16 -17L31 -28L25 -11L9 -5L2 2Z', copper, ink, 1.8);
    paint('M4 -16L16 -14L28 -24L17 -11L6 -6Z', gold, null);
    paint('M12 -14L26 -22L16 -14Z', ivory, null);
    g.restore();
  }
  paint('M-6 -1L0 -5L7 1L1 17L-3 11Z', gold);
  paint('M0 -4L5 1L1 14Z', copper, null);
  paint('M-6 -17L1 -27L6 -15L0 -7Z', ink, gold, 1.5);
  paint('M-3 -16L0 -22L3 -15L0 -11Z', c, null);
  g.restore();
}
export function drawChime(e) {
  if (e.move === 'listen') {
    const slot = slotById(e.echoPid);
    if (slot && !slot.sim.dead) {
      const a = slot.avatar;
      g.save();
      g.translate(0, e.z || 0);
      const c = Math.hypot(a.x - e.x, a.y - e.y) <= echoRadius ? mint : gold;
      curve(a, echoRadius);
      stroke(ink, 5);
      stroke(c, 2.5);
      const left = Math.max(0, (e.until - state.time) / 1.55);
      curve(a, echoRadius - 7, -Math.PI / 2, -Math.PI / 2 + tau * left);
      stroke(ivory, 3);
      for (let i = 0; i < 6; i++) {
        const angle = (tau * i) / 6 + state.time;
        arrow(a.x + Math.cos(angle) * echoRadius, a.y + Math.sin(angle) * echoRadius, angle + Math.PI, c);
      }
      g.restore();
    }
  }
  const t = state.time,
    angry = e.hp < e.max * 0.5,
    stunned = e.move === 'stagger',
    falling = e.move === 'wake';
  const charge = e.move === 'fan' || e.move === 'echo' || e.move === 'peal' ? Math.min(1, Math.max(0, 1 - (e.until - t))) : 0;
  const droop = stunned ? Math.min(1, Math.max(0, (e.until - t) * 4)) : 0;
  const descent = falling ? Math.max(0, (e.until - t) / 1.2) : 0;
  const c = stunned ? '#e6c3a3' : angry ? '#ff6748' : mint;
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.translate(e.x, e.y);
  disc(0, 0, 37, 12, '#14213785');
  disc(0, 0, 29, 9, null, c, 1.5);
  g.translate(0, -47 + Math.sin(t * 5.1) * 4 + droop * 21 - 54 * descent * descent);
  g.rotate(Math.cos(e.face) * 0.055 + Math.cos(t * 2.3) * 0.036);
  light(g, 0, -11, 100 + charge * 25, c + '5a');
  if (!stunned) {
    g.save();
    g.rotate(t * 0.58);
    const radius = 43 + 10 * charge;
    disc(0, -2, radius, radius, null, '#482e31', 3.6);
    disc(0, -2, radius, radius, null, gold, 1.8);
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      g.save();
      g.translate(radius, 0);
      paint('M-4 0L0 -3L8 0L0 3Z', i % 3 ? gold : c, ink, 1.2);
      g.restore();
    }
    g.restore();
  }
  for (const side of [-1, 1]) wing(side, t, charge, droop, c);
  bell(t, charge, droop, c);
  paint('M0 -28L23 -8L14 5L0 13L-14 5L-23 -8Z', e.hit > 0.1 ? ivory : copper);
  paint('M-15 0L0 5L15 0L1 11Z', gold, null);
  joint(0, 4, 6, c);
  hood(charge, droop, c, e.face);
  for (let i = 0; i < 6; i++) {
    const f = (i * 0.36 + t * 0.71) % 1;
    const x = (i % 2 ? 1 : -1) * (36 + 13 * Math.sin(t * 3 + i)) * (0.9 + f);
    const y = 14 - f * 83;
    disc(x, y, 1.5, 3.6, c);
  }
  g.restore();
}

// Map the centre line onto the local ground, even across the slopes above the tower.
function vertex(x, y) {
  g.lineTo(x, y - terrainZ(x, y));
}
function curve(h, r, a = 0, b = tau) {
  const steps = Math.max(22, Math.ceil((r * (b - a)) / 28));
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const angle = a + ((b - a) * i) / steps;
    vertex(h.x + Math.cos(angle) * r, h.y + Math.sin(angle) * r);
  }
  if (b === tau && a === 0) g.closePath();
}
function arrow(x, y, angle, c) {
  g.save();
  g.translate(x, y - terrainZ(x, y));
  g.rotate(angle);
  paint('M-8 -7L7 0L-8 7L-4 0Z', c, ink, 1.4);
  g.restore();
}
function quill(h) {
  const elapsed = h.age - h.wait,
    hot = elapsed >= 0;
  if (hot) g.globalAlpha *= Math.max(0, 1 - elapsed / 0.24);
  const dx = h.x2 - h.x,
    dy = h.y2 - h.y;
  const d = Math.atan2(dy, dx);
  const ox = Math.sin(d) * h.r,
    oy = -Math.cos(d) * h.r;
  g.beginPath();
  for (let i = 0; i <= 18; i++) vertex(h.x + (dx * i) / 18 + ox, h.y + (dy * i) / 18 + oy);
  for (let i = 1; i < 10; i++) {
    const angle = d + (i / 10 - 0.5) * Math.PI;
    vertex(h.x2 + h.r * Math.cos(angle), h.y2 + h.r * Math.sin(angle));
  }
  for (let i = 18; i >= 0; i--) vertex(h.x + (dx * i) / 18 - ox, h.y + (dy * i) / 18 - oy);
  for (let i = 1; i < 10; i++) {
    const angle = d + (i / 10 + 0.5) * Math.PI;
    vertex(h.x + h.r * Math.cos(angle), h.y + h.r * Math.sin(angle));
  }
  g.closePath();
  g.fillStyle = hot ? '#ffb649ad' : '#b11c3260';
  g.fill();
  stroke('#331b2dc5', 5.8);
  stroke(hot ? ivory : '#ff8053', 2.8);
  if (hot) {
    g.beginPath();
    for (let i = 0; i <= 18; i++) vertex(h.x + (dx * i) / 18, h.y + (dy * i) / 18);
    stroke(ivory, 5);
  } else {
    const n = Math.ceil(Math.hypot(dx, dy) / 95);
    for (let i = 0; i < n; i++) {
      const u = (i + h.age / h.wait) / n;
      arrow(h.x + dx * u, h.y + dy * u, d, ivory);
    }
  }
}
function echo(h) {
  const u = h.age / h.wait,
    hot = u >= 1;
  if (hot) g.globalAlpha *= Math.max(0, 1 - (h.age - h.wait) / 0.24);
  curve(h, h.r);
  g.fillStyle = hot ? '#ffe693a0' : '#c13d2754';
  g.fill();
  stroke(ink, 6);
  stroke(hot ? ivory : '#ff9951', 3);
  curve(h, h.r * Math.abs(1 - u) * (hot ? 5 : 1));
  stroke(ink, 4.5);
  stroke(ivory, 2.5);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6 + h.age;
    arrow(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r, a + Math.PI, ivory);
  }
  light(g, h.x, h.y - h.z, hot ? 113 : 54, hot ? '#ffa34797' : '#ffa3474d');
}
function peal(h) {
  const until = h.wait - h.age;
  if (h.reverse && until > 0.73) return;
  // Stop the projected wave at the north lip, where the fight also stops.
  g.beginPath();
  for (let x = tower.x - 850; x <= tower.x + 850; x += 34) vertex(x, tower.y + 116);
  g.lineTo(tower.x + 850, tower.y - 1300);
  g.lineTo(tower.x - 850, tower.y - 1300);
  g.closePath();
  g.clip();
  const a = h.gap + wave.gap,
    b = h.gap + tau - wave.gap;
  const hot = until <= 0,
    r = waveRadius(h),
    direction = h.reverse ? -1 : 1;
  curve(h, r, a, b);
  if (hot) {
    stroke('#270c22b5', 2 * wave.width + 5);
    stroke('#ff633cce', 2 * wave.width);
    stroke('#ffa03a', 11);
    stroke(ivory, 3);
  } else {
    stroke(ink, 6);
    stroke('#ff8b55', 3.7);
  }
  if (!hot) {
    curve(h, h.reverse ? wave.inner : wave.outer, a, b);
    stroke('#ff9245ab', 2.5);
    // Clearly mark the one quiet arc the wave will leave intact.
    for (const angle of [a, b]) {
      g.beginPath();
      for (let r = wave.inner; r <= wave.outer; r += 20) vertex(h.x + Math.cos(angle) * r, h.y + Math.sin(angle) * r);
      stroke('#153337c7', 4);
      stroke(mint, 2);
    }
  }
  for (let i = 0; i < 12; i++) {
    const angle = a + ((b - a) * (i + 0.5)) / 12;
    const d = r + direction * (hot ? 12 : 65 + 35 * Math.sin(until * 6));
    arrow(h.x + Math.cos(angle) * d, h.y + Math.sin(angle) * d, angle + (h.reverse ? Math.PI : 0), ivory);
  }
}
export function drawChimeMarks() {
  for (const h of chime.marks) {
    if (!inView(h.x, h.y, h.kind === 'echo' ? 218 : 680)) continue;
    g.save();
    g.lineCap = h.kind === 'quill' ? 'round' : 'butt';
    g.lineJoin = 'round';
    if (h.kind === 'quill') quill(h);
    else if (h.kind === 'echo') echo(h);
    else peal(h);
    g.restore();
  }
}
