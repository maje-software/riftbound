// Twelve tidal mirrors and the Sister’s drowned heralds. Their glow leads the next pair of arrivals.
import { state } from '../core/state.js';
import { gyreGates, gyrePair, sea } from '../world/tide.js';
import { ctx as g } from './canvas.js';
import { monsterPose } from './colossi.js';
import { art, at, circle, fade, line, sat, shine, tau } from './battlePaint.js';

const dark = '#0c1025',
  gold = '#b27b41',
  sun = '#ffe2ad',
  pearl = '#96ffed',
  coral = '#ee99df';
const { cos, sin } = Math;

function scallop(x, y, s, tilt, lit) {
  at(x, y, s, tilt, () => {
    art(
      'M0 4C-6 0 -19 -6 -16 -14Q-14 -18 -10 -17Q-8 -24 -4 -22Q0 -28 5 -22Q11 -23 12 -17Q22 -14 15 -8L3 5Z',
      fade(-15, 0, 12, -22, '#724357', gold, sun),
      dark,
      2.4,
    );
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.4;
      line('#65324b', 1.35, 0, 2, sin(a) * 19, -cos(a) * 20);
    }
    circle(0, 0, 6, 6, lit ? sun : pearl, 0, dark, 2);
    circle(-1.5, -1.5, 2.3, 2.3, '#ffffff');
  });
}

function mirror(gate, waking, progress) {
  const t = state.time;
  const strength = waking ? sat(1 - (sea.gyreAt - t) / 1.55) : 0;
  const colour = waking ? coral : pearl;
  const bright = waking ? '#fff3e7' : '#4aa5b1';
  const angle = t * 1.7 + gate.a + 2.5 * strength;
  at(gate.x, gate.y, progress, 0, () => {
    g.lineJoin = g.lineCap = 'round';
    circle(0, 5, 67, 17, '#060a238f');
    circle(0, 1, 55, 12, '#273040', 0, gold, 2.4);
    shine(0, -12, 105, waking ? '#ff7ff190' : '#50f4fa52', 0.44);
    art('M-58 -4L-44 -23H44L58 -4L29 4H-29Z', fade(0, -22, 0, 4, '#1b3545', '#306173', '#132949'), dark, 3);
    line(sun, 1.5, -56, -5, -29, 1, 29, 1, 56, -5);
    const cy = -58 - sin(angle) * 2;
    at(0, cy, 1, 0, () => {
      g.scale(0.82, 1);
      circle(0, 0, 54, 54, fade(0, -54, 0, 54, dark, '#16335d', '#030e28'), 0, dark, 7);
      circle(0, 0, 53, 53, null, 0, gold, 4);
      circle(0, 0, 48, 48, null, 0, bright, 2);
      // Curved streams disappear into the throat. Different rates keep the interior distinct from the turning rim.
      g.save();
      g.rotate(-angle);
      for (let i = 0; i < 8; i++) {
        g.rotate(tau / 8);
        art(
          'M-5 -43Q12 -44 21 -32Q-10 -39 -19 0Q-23 -27 -5 -43Z',
          i % 2 ? (waking ? '#a562ad' : '#24748a') : waking ? '#e5a5cf' : '#55cec8',
        );
        line(bright, 1.5, -5, -41, -13, -34, -18, -23);
      }
      g.restore();
      circle(0, 0, 19 + strength * 8, 19 + strength * 8, dark, 0, bright, 1.5);
      shine(0, 0, 43, waking ? '#ef91ef8a' : '#15e1fd41');
      const width = 7 + strength * 11;
      at(0, 0, width / 10, 0, () => art('M0 -10L7 0L0 10L-7 0Z', bright));
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12 + angle * 0.31;
        circle(cos(a) * 48, sin(a) * 48, i % 3 ? 1.5 : 3, i % 3 ? 1.5 : 3, sun);
      }
      if (waking) {
        g.beginPath();
        g.arc(0, 0, 60, -Math.PI / 2, strength * tau - Math.PI / 2);
        g.strokeStyle = '#ffd5ed';
        g.lineWidth = 3;
        g.stroke();
      }
    });
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      art(
        'M28 -8Q49 -36 51 -68L62 -83L58 -50L67 -57L55 -30L62 -6Z',
        fade(31, -61, 59, -27, '#1d3b59', '#25606e', '#5c8d88'),
        dark,
        2.8,
      );
      line(gold, 3, 35, -10, 50, -33, 60, -74);
      line(sun, 1.5, 42, -13, 55, -26, 64, -51);
      scallop(43, -20, 0.62, 0.36, waking);
      for (let i = 0; i < 4; i++) {
        const p = (angle * 0.42 + i * 0.25) % 1;
        circle(53 + 16 * sin(i + p * 3.2), -17 - 100 * p, 1 + p, 1 + p, colour);
      }
      g.restore();
    }
    scallop(0, cy - 50, 1, 0, waking);
    if (waking) shine(0, cy - 49, 38 + strength * 22, '#ff92e4a1');
  });
}

export function drawTidegates(visible) {
  if (sea.stage !== 1 || sea.mode !== 'battle') return;
  const active = sea.oath ? 0 : gyrePair() & ~sea.gyreMask;
  const age = state.time - sea.crownWaveAt;
  for (const gate of gyreGates) {
    if (!visible(gate.x, gate.y, 168)) continue;
    const p = sat((age - (gate.i % 6) * 0.058) / 0.5);
    if (p) mirror(gate, !!(active & (1 << gate.i)), p * (2 - p));
  }
}

function fin(side, lift, col) {
  g.save();
  g.scale(side, 1);
  at(7, -5, 1, 0.32 + lift, () => {
    art('M-4 4L9 -2L23 -22L26 -2L36 -9Q27 10 7 15Z', col, dark, 2);
    line('#72bcbd', 1.7, 4, 9, 17, 4, 22, -14);
    line(gold, 1.4, 4, 9, 21, 8, 29, -1);
  });
  g.restore();
}

export function drawHerald(e) {
  const t = state.time,
    age = t - e.born;
  const m = monsterPose(e, e.wind, 0.84);
  const p = sat(age / 0.49),
    rise = (1 - p) * (1 - p);
  const phase = t * 4.8 + e.gyreGate;
  const turn = Math.cos(e.face) < 0 ? -1 : 1;
  at(e.x, e.y, 1, 0, () => {
    g.lineCap = g.lineJoin = 'round';
    circle(0, 0, 22, 7, '#0713288e');
    if (p < 1) circle(0, 0, 34 * p + 3, 11 * p + 1, '#77fded46', 0, pearl, 1.8);
    g.globalAlpha *= sat(p * 2);
    g.save();
    g.scale(turn * (1 - 0.66 * rise), 1 - 0.75 * rise);
    g.translate(8 * m.strike - 3 * m.wind, -23 + 2.8 * sin(phase) - Math.abs(m.step) * 2);
    g.rotate(0.06 * m.step - 0.24 * m.wind + 0.18 * m.strike);
    // Linked streamer instead of a rigid cape. The glimmer lags behind each lunge.
    for (let i = 9; i >= 0; i--) {
      const k = i / 9,
        sway = sin(phase - 4 * k);
      const x = -6 - k * (22 + 12 * m.strike) + sway * 7;
      const y = 5 + sin(k * 2.1) * 11 + 4 * sway;
      circle(x, y, 10 - k * 8, 9 - k * 7, i % 2 ? '#26718a' : '#42a5a3', 0, '#0e2746', 1.6);
      circle(x, y - 4, 2, 1.5, pearl);
    }
    fin(-1, 0.18 * sin(phase), '#1c5665');
    art('M-13 -10Q-17 3 -6 16L1 22L13 6L12 -9Z', fade(-8, -8, 15, 8, '#326076', '#223144', '#496686'), dark, 2.4);
    art('M-12 -7L1 -2L12 -8L10 4L2 10L-9 5Z', gold, dark, 1.8);
    circle(1, 3, 4, 4, coral, 0, dark, 1.8);
    fin(1, 0.11 * sin(phase + 0.7) - 0.22 * m.wind, '#246878');
    // Bronze diving mask and a hooked sickle that draws back on the same timer as the cone.
    at(1, -16, 1, -0.16 * m.flinch, () => {
      circle(0, 0, 14, 13, '#0f1a33', 0, dark, 2.5);
      art(
        'M-15 4L-18 -6L-9 -14L-8 -22L-1 -16L7 -21L7 -14Q16 -10 15 -4L3 -1L0 11L-5 -1L-11 -3Z',
        fade(-11, -17, 6, 0, '#754765', '#bd8151', sun),
        dark,
        2.2,
      );
      line(pearl, 2.6, -9, 0, -5, 2);
      line(pearl, 2.6, 5, 2, 11, -1);
      circle(0, -10, 3.5, 4.5, coral, 0, dark);
      if (e.hit > 0) circle(0, -3, 13, 11, '#ffedf878');
    });
    at(13, 8, 1, 0.37 - 1.05 * m.wind + 0.96 * m.strike, () => {
      line(dark, 6, 2, 9, 5, -21);
      line(gold, 3, 2, 8, 5, -21);
      art('M2 -17L4 -28L13 -28Q28 -24 19 -12L15 -9Q18 -23 5 -18Z', sun, dark, 1.8);
      circle(3, -2, 4, 4, '#5b5579', 0, dark, 2);
    });
    if (e.wind > 0) shine(3, -23, 26, '#e4a4ff85');
    g.restore();
    if (p === 1) {
      line(dark, 5, -16, 7, 16, 7);
      line(coral, 2.8, -16, 7, -16 + (32 * e.hp) / e.max, 7);
    }
  });
}
