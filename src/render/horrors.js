// The four aberrations of the open Rift, shared between the final cinematic and the world.
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { herald } from './heraldry.js';
import { oval, line, shape } from './horses.js';

const ink = '#100c21',
  bone = '#ffeacc',
  hot = '#ff566c',
  ghost = '#7df9ff',
  gold = '#ffc764',
  violet = '#e679ff';
const { PI, cos, sin } = Math;
const sides = [-1, 1];
const idle = { step: 0, lift: 0, wind: 0, strike: 0, flinch: 0 };
export function drawHorror(type, t, motion = idle, hit = false) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.translate(3 * motion.strike - 4 * motion.flinch, 0);
  if (type === 'ravelWidow') widow(t, motion, hit);
  else if (type === 'choirOfTeeth') choir(t, motion, hit);
  else if (type === 'cradlebreaker') crusher(t, motion, hit);
  else if (type === 'paleWitness') witness(t, motion, hit);
  g.restore();
}
export function paintHorror(style, t, hit, act, motion, type) {
  drawHorror(type, t, motion, hit);
}
const path = (d, fill, outline = ink, weight = 1.45) => herald(g, d, fill, outline, weight);
function at(x, y, angle, k, paint) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(k, k);
  paint();
  g.restore();
}
function mirror(paint) {
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    paint(s);
    g.restore();
  }
}

// The eyes keep watching during a hit. Only the outer shell takes the white flash.
function eye(x, y, r, c, t, open = 1) {
  at(x, y, 0, r / 10, () => {
    light(g, 0, 0, 22, c + '6b');
    g.scale(1, Math.max(0.095, open));
    path('M-13 0Q-2 -14 13 0Q-2 14 -13 0Z', bone);
    oval(0, 0, 6.6, 6.6, ink);
    oval(0, -0.2, 5.9, 5.9, c);
    const d = 1.55 * sin(t * 1.8 + sin(t * 3));
    oval(d, 0, 2.1, 6.1, ink);
    oval(d - 1.8, -2.5, 1.3, 1.4, '#fff');
    oval(d + 2, 3.6, 0.7, 0.7, '#fff');
  });
}
function diamond(x, y, w, h, c) {
  shape(c, [x, y - h], [x + w, y], [x, y + h], [x - w, y]);
}
function smoke(t, c, spread, h) {
  for (let j = 0; j < 9; j++) {
    const u = (t * 0.45 + j * 0.731) % 1;
    const x = (spread + sin(t * 2 + j) * 7) * cos(j * 8.44);
    const y = -h * u;
    const r = sin(PI * u);
    light(g, x, y, 7, c + '77');
    diamond(x, y, 1.25 * r, 3 * r, c);
  }
}
function filament(x, y, amp, len, t, c) {
  for (const [color, width] of [
    [ink, 4],
    [c, 1.5],
  ]) {
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + amp * 1.6 * cos(t), y + len * 0.27, x - amp * sin(t), y + len * 0.67, x + amp * sin(t * 0.69), y + len);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
}
function widow(t, m, h) {
  const beat = sin(3 * t),
    y = -15 + beat * 2 - m.wind * 7 + 4 * m.strike;
  smoke(t, violet, 39, 65);
  light(g, 0, y, 65, '#c646fc52');
  // Eight legs, staggered pairs with a spined carapace and scissor points.
  for (let j = 0; j < 4; j++)
    mirror((s) => {
      const step = s * (j % 2 ? 1 : -1);
      const x = 35 + 9 * sin(j * 1.34) + 6 * step * m.step;
      const knee = y - 26 + j * 9 - 8 * m.wind + 5 * m.strike;
      const foot = x + 14 - j * 6;
      const sole = 4 + 5 * j - 10 * Math.max(0, m.lift * step) - m.wind * (j === 3 ? 34 : 0) - 3 * m.strike;
      const swing = x + 6 * beat * (j === 3 ? 0.62 : 0.12);
      line(ink, 6, [2, y + 6], [swing, knee], [foot, sole - 8]);
      line(j < 2 ? '#553676' : '#9958c2', 3, [2, y + 5], [swing, knee], [foot, sole - 9]);
      shape(
        ink,
        [swing - 8, knee + 2],
        [swing + 3, knee - 10],
        [foot + 3, sole - 12],
        [foot - 3, sole + 2],
        [foot - 4, sole - 12],
      );
      shape(
        j < 2 ? '#402060' : '#714598',
        [swing - 4, knee + 3],
        [swing + 2, knee - 6],
        [foot + 1, sole - 12],
        [foot - 2, sole - 7],
      );
      line(violet, 1, [swing - 3, knee + 2], [swing + 1, knee - 4], [foot + 1, sole - 12]);
      diamond(swing, knee, 2, 3, bone);
    });
  at(0, y - 19, 0.12 * sin(t * 2), 1, () => {
    path('M0 14Q-27 3 -19 -17L-12 -13L-14 -29L-5 -22L0 -35L6 -22L14 -29L12 -13L19 -17Q26 0 0 14Z', h ? '#fff' : '#51326f');
    path('M-16 -13L-9 -8L-11 -21L0 -13L11 -21L9 -8L16 -13L10 4L0 13L-10 4Z', '#210e3c');
    mirror(() => {
      path('M2 -12L11 -19L7 -6L4 -3L9 1L7 4L0 -2Z', '#d960fc', null);
    });
    diamond(0, -5, 3, 15, '#ffd6ff');
  });
  at(0, y, 0.04 * beat, 1, () => {
    path('M-8 16L-17 3L-22 -14L-10 -8L0 -15L10 -8L22 -14L17 3L8 16Z', h ? '#fff' : '#311544');
    mirror(() => {
      path('M1 -6L19 -11L11 0L3 4Z', '#ad79de');
      at(9, 7, -0.37 * m.wind + 0.35 * m.strike, 1, () => {
        path('M4 -3Q12 7 -5 18Q3 7 -4 4L-3 -1Z', bone);
        path('M5 0L-1 9L-4 4L-3 1Z', '#b957ca', null);
      });
      for (let i = 0; i < 3; i++) {
        oval(5 + i * 4, 2 - i * 2, 2.85 - i * 0.4, 3 - i * 0.45, ink);
        oval(5 + i * 4, 1 - i * 2, 1.88 - i * 0.4, 1.96 - i * 0.45, '#ff79e8');
      }
    });
    eye(0, -7, 5.6, violet, t, 1 + 0.21 * m.wind);
  });
}
function choir(t, m, h) {
  const u = t * 1.72;
  const y = -29 + 3.4 * sin(u) - m.wind * 9 + m.strike * 6;
  light(g, 0, y, 67, '#3ffbeb4e');
  smoke(t, ghost, 33, 68);
  for (let i = -3; i <= 3; i++)
    filament(i * 4, y + 2, 12, 39 - 1.5 * Math.abs(i * 2), u + i * 0.81, i % 2 ? '#216678' : '#6bfde8');
  at(0, y - 5, 0.12 * sin(t), 1, () => {
    mirror(() => {
      path('M0 5Q29 -23 35 -4L22 10L11 29L15 10L5 13Z', '#234957');
      path('M1 -2L12 -21L9 -17L20 -35L21 -19L30 -22L26 0Z', '#246376');
      path('M4 -6L18 -27L14 -8L24 -16L16 -1Z', '#50bbb9', null);
    });
  });
  function mask(i) {
    const scale = i ? 0.74 : 1;
    const j = sin(t * 4 + i * 1.9);
    at(i * (24 + 3 * sin(u) + m.wind * 9), y + (i ? -8 : 3) + j * 3, i * 0.25 + 0.095 * j, scale, () => {
      const gape = 3 + 2 * j + 8 * m.wind + 6 * m.strike;
      light(g, 0, 3, 31, '#6ff7ff91');
      path('M-13 -10Q-10 -23 0 -16Q10 -23 13 -10L11 5L0 16L-11 5Z', ink);
      at(0, 6 + gape, 0, 1, () => {
        path('M-9 -5L-6 -6L0 0L6 -6L9 -5L5 6L0 9L-5 6Z', '#c3ede2');
        for (let k = -2; k <= 2; k++) shape(bone, [k * 2.5 - 1, -1], [k * 2.5 + 1, -2], [k * 2.5, -5 - (k % 2 ? 2 : 0)]);
      });
      oval(0, 7, 7, gape, '#130e2b');
      oval(0, 6, 3.5, Math.max(0.3, gape * 0.48), '#68fff9');
      path('M-11 -2L-15 -10L-10 -23L-5 -14L0 -26L5 -14L10 -23L15 -10L11 -2L7 6L3 2L0 3L-3 2L-7 6Z', h ? '#fff' : '#ffedc2');
      for (let k = -2; k <= 2; k++) shape(bone, [k * 2.7 - 1.26, 2], [k * 2.7 + 1.26, 2], [k * 2.7, 5.1 + Math.abs(k)]);
      mirror(() => {
        path('M1 -4L10 -10L9 -3L3 0Z', ink);
        oval(6, -4, 1.75, 2.1, ghost);
        path('M1 -12L5 -14L13 -10L9 -10L3 -6Z', '#95bdb8', null);
      });
      diamond(0, -12, 2, 6, '#287883');
    });
  }
  mask(-1);
  mask(1);
  mask(0);
}

// Its cage is split at the sternum. The ribs pull away from the second, captive heart when it inhales.
function crusher(t, m, h) {
  const beat = sin(2.7 * t),
    fire = '#ffb845';
  const y = -16 + 1.85 * beat - 7 * m.wind + 9 * m.strike;
  smoke(t, hot, 37, 62);
  light(g, 0, -22, 56, '#e936565f');
  mirror((s) => {
    at(13 + 5 * m.step * s, 15 - 8 * Math.max(0, m.lift * s), m.step * s * 0.14, 1, () => {
      path('M-8 -29L9 -21L8 -8L12 -1L10 4L-7 4L-8 -14Z', '#633448');
      path('M-8 -19L0 -24L9 -15L4 -8L-3 -8Z', '#ab5755');
      path('M-7 -19L0 -24L6 -18L0 -19Z', '#ffc19b', null);
      line(hot, 1.4, [-5, -6], [3, -5], [7, -8]);
      path('M-9 4L-6 -3L-3 3L1 -5L5 3L8 -4L13 3Z', bone);
    });
  });
  at(0, y, -m.step * 0.05, 1, () => {
    path('M0 -44L19 -35L29 -26L19 16L0 22L-19 16L-29 -26L-19 -35Z', h ? '#fff' : '#532238');
    path('M0 -31L17 -22L13 7L0 17L-13 7L-17 -22Z', '#180d1b');
    light(g, 0, -3, 34, '#ff4545ca');
    const pulse = 1 + 0.07 * sin(t * 6) + 0.26 * m.wind;
    at(0, -5, 0, pulse, () => {
      diamond(0, 0, 9, 14, hot);
      diamond(0, 0, 6.2, 12, fire);
      diamond(0, 0, 3, 8, bone);
    });
    mirror((s) => {
      for (let k = 0; k < 4; k++)
        at(15, -17 + k * 7, -0.24 * m.wind, 1, () => {
          const x = 3 + 6 * m.wind;
          shape(ink, [2, -4], [4, 2], [-10 + x, 8], [-17 + x, 8], [-9, 1]);
          shape('#c3837b', [2, -3], [2, 1], [-10 + x, 6], [-15 + x, 7], [-9, 1]);
          line(bone, 1.4, [1, -3], [-5, 2], [-14 + x, 6]);
        });
      at(24, -24, 0.15 + 0.38 * m.wind - 0.42 * m.strike + 0.14 * s * m.step, 1, () => {
        path('M-7 2L11 5L13 24L21 17L18 35L8 38L-1 24Z', '#4c2637');
        at(12, 26 - 0.9 * beat - 9 * m.wind, 0, 1, () => {
          path('M-13 -10L-5 -17L5 -12L13 -17L11 -5L17 -8L14 9L-7 12Z', '#884348');
          path('M-12 -9L-5 -16L5 -11L12 -15L7 -5L-4 -2Z', '#d77959');
          path('M-5 -1L6 -3L13 -7L8 5L-6 8Z', '#321d32', null);
          line(hot, 1.65, [-10, -5], [-4, 0], [5, -2], [12, -6]);
          for (let j = -1; j <= 1; j++)
            at(j * 6, 7 - Math.abs(j), 0.13 * j, 1, () => {
              path('M-3 0L0 -4L4 0L4 5L0 10L-2 5Z', bone);
            });
        });
        path('M-9 -8L-3 -22L4 -13L18 -25L16 -10L24 -13L15 6L2 11L-9 5Z', h ? '#fff' : '#904054');
        path('M-6 -9L-3 -17L3 -9L14 -18L10 -5L16 -7L2 1Z', '#fab37b', null);
        path('M-6 0L3 3L13 -1L4 8L-4 5Z', '#422136', null);
        diamond(4, -4, 3, 5, fire);
      });
    });
    at(0, -29 + 0.7 * beat, 0.04 * beat, 1, () => {
      mirror(() => {
        path('M5 4Q33 -12 16 -31Q18 -17 6 -15L5 -24L1 -9Z', '#ac7a76');
        path('M11 -8Q24 -13 16 -30Q30 -13 11 -8Z', bone, null);
      });
      path('M-14 -10L0 -20L14 -10L10 6L0 15L-10 6Z', h ? '#fff' : '#792e3e');
      path('M-12 -8L0 -15L12 -8L0 -5Z', '#d96557', null);
      path('M-13 -6L0 -1L13 -6L8 5L0 9L-8 5Z', ink, null);
      mirror(() => {
        line(fire, 2, [2, 3], [9, -1]);
        path('M3 7L8 4L10 0L10 9L6 14Z', bone);
      });
      diamond(0, -9, 2.7, 7, hot);
      diamond(0, -9, 1.1, 4, bone);
    });
  });
}
// Splintered brass orbits turn independently. Vanes are behind the lens when the eye is shut.
function witness(t, m, h) {
  const y = -29 + sin(t * 2.8) * 3 - 4 * m.wind + 7 * m.strike;
  smoke(t, gold, 40, 75);
  for (let j = -2; j <= 2; j++) filament(j * 6, y + 11, 8 + j * 2, 34 - 3 * Math.abs(j), t * 2 + j, j ? '#723976' : '#ffbd70');
  at(0, y, 0, 1, () => {
    light(g, 0, 0, 68, '#ffa02d63');
    for (let j = 0; j < 3; j++) {
      const d = 28 + j * 5;
      const amp = j === 0 ? 0.39 : j === 1 ? 0.75 : 1;
      at(0, 0, t * (j % 2 ? 0.42 : -0.6) + 0.75 * j + m.wind * 0.7, 1, () => {
        g.scale(1, amp);
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2;
          for (const [color, width] of [
            [ink, 5],
            [j ? gold : bone, 2],
          ]) {
            g.strokeStyle = color;
            g.lineWidth = width;
            g.beginPath();
            g.arc(0, 0, d, a + 0.19, a + 1.36);
            g.stroke();
          }
          at(d * cos(a), d * sin(a), a, 1, () => {
            diamond(0, 0, 8, 6, ink);
            diamond(0, 0, 6, 4, gold);
            diamond(0, 0, 3.5, 2, '#904177');
          });
        }
      });
    }
    mirror(() => {
      for (let i = -1; i <= 1; i++)
        at(0, 0, 0.34 * i + 0.13 * sin(t * 3), 1, () => {
          path('M17 -4L31 -6L49 -15L36 -3L40 -4L22 7Z', h ? '#fff' : '#5f3a57');
          path('M26 -3L44 -12L28 1L21 2Z', gold, null);
        });
    });
    path('M0 -31Q10 -18 27 -14L22 1L27 14L12 17L0 30L-9 17L-26 14L-22 0L-26 -14L-8 -19Z', h ? '#fff' : '#291932');
    mirror(() => {
      path('M1 -29L10 -18L26 -13L21 -8L8 -14L4 -11Z', '#dd8e54');
      path('M0 26L9 12L20 6L13 17Z', '#de934d');
      line(bone, 1, [5, -22], [10, -18], [24, -13]);
    });
    diamond(0, -20, 3.5, 8, bone);
    const open = 1 - 0.96 * Math.pow(Math.max(0, sin(t * 1.91)), 72) + m.wind * 0.45;
    eye(0, 0, 18, gold, t, open);
    if (m.wind > 0) light(g, 0, 0, 28 * m.wind, '#fff1a9c8');
    for (const i of [-1, 1]) eye(10 * i, 12, 4.1, gold, t + i);
  });
}
