// Orryx's body is suspended between two moving fans of carved ivory quills.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { at, art, line, circle, shine, fade, tau, sat, pearl } from './battlePaint.js';

const { sin, cos, PI, max } = Math;
const night = '#090d21',
  bronze = '#9e5e31',
  light = '#fff0b2',
  sides = [-1, 1];
const metal = (x, w) => fade(x, 0, x + w, 0, '#6d3740', '#cf8941', '#ffeab4', '#cc8342', '#72414a');
const bone = (x, w) => fade(x, 0, x + w, 2, '#9495b6', '#fff5d6', '#ddcdb0', '#827486');
const cloth = (x, w) => fade(x, 0, x + w, 6, '#0b0c21', '#49427b', '#25264e', '#070e22');
function twin(fn) {
  for (const d of sides) {
    g.save();
    g.scale(d, 1);
    fn(d);
    g.restore();
  }
}

function iris(x, y, k, colour, t, open = 1) {
  at(x, y, k, 0, () => {
    shine(0, 0, 44, colour + '70');
    g.scale(1, 0.12 + 0.88 * open);
    art('M-27 0Q0 -28 27 0Q0 28 -27 0Z', night, light, 2);
    art('M-22 0Q0 -20 22 0Q0 20 -22 0Z', colour);
    circle(sin(t) * 3, 0, 9, 11, '#132035');
    circle(sin(t) * 3, 0, 4, 10, colour);
    circle(-3, -4, 3, 3, 'white');
  });
}
function quills(t, phase, wind, plume, release, c) {
  for (let i = 0; i < phase + 4; i++) {
    const wave = sin(t * 2 - i * 0.66);
    at(
      36 + i * 7,
      -15 + i * 8,
      1 - i * 0.058,
      0.45 + i * 0.226 + wave * 0.055 + wind * 0.46 - plume * 0.28 + release * 0.25,
      () => {
        g.scale(1, 1 + 0.12 * wave + plume * 0.28);
        art('M-7 13Q-32 -57 6 -151L12 -114L23 -128L13 -80L19 -90Q5 -20 2 15Z', cloth(-17, 38), night, 5);
        art('M-5 2Q-28 -68 6 -151L-3 -74L11 -96L2 -48Z', bone(-20, 26), bronze, 1.3);
        art('M6 -151L12 -114L23 -128L-4 -42L5 -107L-9 -71Z', metal(-9, 31));
        line(c, 1.6, 0, -9, 14, -75, 4, -54);
        art('M-17 -71Q-7 -45 15 -65L-2 -37Z', metal(-17, 32), night);
        if (phase > 1 && i % 2 === 0) iris(0, -69, 0.48, c, t, sat(1 + sin(t * 2 + i) * 0.85));
        for (let j = 1; j < 4; j++) {
          const u = (t * 0.58 + i * 0.21 + j / 3) % 1;
          g.save();
          g.globalAlpha *= 1 - u;
          circle(-7 + wave * 5, -127 - u * 65, 1 + j * 0.42, 4, c, 0.23);
          g.restore();
        }
      },
    );
  }
}
function hand(t, sweep, lift, pressure, c) {
  at(48, 1, 1, -lift * 0.55 + sweep * 0.22 + sin(t * 2) * 0.054, () => {
    // The shoulder, elbow and three phalanges close in sequence.
    art('M-6 -11Q31 -6 42 49L32 101L16 62L12 81L6 32Z', cloth(0, 41), night, 4);
    art('M5 10L18 37L29 31L43 61L31 56L29 82Z', metal(10, 27));
    at(32, 35, 1, -0.67 - lift * 1.31 - 0.18 * sin(t * 2 + 0.9), () => {
      circle(0, 0, 14, 14, metal(-14, 28), 0, night, 3);
      art('M-13 1L-17 -10L-8 -7L7 18L18 -11L17 10L10 39L-3 54L-12 31Z', bone(-16, 33), night, 3);
      art('M-14 -2L0 18L16 -2L5 27L0 43L-5 29Z', metal(-14, 30));
      line(c, 2, 0, 14, 0, 31);
      at(0, 44, 1, 0.47 + lift * 0.16 - sweep * 0.33, () => {
        art('M-9 -6L11 -4L15 9L10 19L-10 21L-18 8Z', bone(-18, 33), night, 2.5);
        for (let i = -2; i <= 1; i++) {
          at(7 * i + 2, 16 - 2 * i * i, 0.96 - 0.09 * i * i, i * (0.25 - 0.13 * pressure), () => {
            art('M-3 -4L4 -2L3 13L0 17L-3 12Z', bone(-4, 9), night);
            at(0, 14, 1, 0.15 + pressure * 0.7 + sin(t * 4 + i) * 0.2, () =>
              art('M-3 1L3 -2Q5 13 -6 20Q-2 9 -3 1Z', light, bronze, 1.2),
            );
          });
        }
        circle(0, 5, 7, 8, night, 0, light, 1.6);
        circle(0, 5, 4, 5, c);
        if (pressure > 0.12) shine(0, 5, 50 * pressure, c + 'bc');
      });
    });
    art('M-28 -24L-9 -44L-2 -28L34 -56L25 -29L48 -20L34 7L7 22L-13 6Z', metal(-28, 73), night, 3);
    art('M-19 -19L-8 -33L-4 -15L26 -39L15 -18L37 -16L9 12Z', cloth(-21, 55), light, 1.1);
    art('M-6 -9L12 -18L22 -12L9 3Z', c, night, 2);
  });
}
function crown(t, c, open, tilt) {
  at(sin(tilt) * 3, -47, 1, tilt * 0.05, () => {
    art('M-32 1Q0 -55 32 1L27 36L13 25L0 47L-18 20L-27 29Z', cloth(-33, 64), night, 4);
    twin(() => {
      art('M6 -21L28 -33L22 -19L53 -55L40 -20L22 0L12 24L1 34Z', metal(2, 41), night, 2.5);
      art('M17 -10L44 -39L29 -14L17 -5L11 26L3 33Z', bone(6, 26), bronze, 1.2);
      art('M0 -11L21 -18L17 0L21 11L12 15L6 36L0 26Z', bone(0, 21), night, 1.5);
      art('M0 4L20 -5L12 10L5 8L0 18Z', night);
      line(c, 2.8, 5, 5, 15, 1);
      art('M0 -9L10 -18L16 -49L19 -23L25 -31L19 -11L0 0Z', metal(0, 22), bronze, 1);
    });
    art('M0 -72L10 -22L0 3L-10 -22Z', metal(-10, 20), night, 2);
    art('M0 -53L4 -27L0 -14L-4 -27Z', c);
    shine(0, -23, 20, c + '99');
    if (open > 0.01) iris(0, -35, open * 1.35, c, t, open);
  });
}
function dial(t, phase, energy, c) {
  at(0, -46, 1 + energy * 0.31, t * 0.18, () => {
    for (const r of [70, 76, 99]) circle(0, 0, r, r, null, 0, r === 76 ? light : '#d39e61aa', r === 76 ? 2.5 : 1);
    for (let i = 0; i < 36; i++)
      at(0, 0, 1, (i * tau) / 36, () => {
        if (i % 3) line(light, 1.2, 0, 82, 0, 88);
        else {
          art('M0 -117L5 -87L0 -79L-5 -87Z', i % 9 ? bronze : metal(-5, 10), light, 0.9);
          if (phase === 3 && i % 6 === 0) iris(0, -121, 0.66, c, t + i, 1);
        }
      });
  });
}
export function drawWitness(e, collapse = 0) {
  const t = state.time,
    p = e.phase,
    c = p === 1 ? '#67fbe1' : p === 2 ? '#c094ff' : '#ff7958';
  const progress = sat(1 - e.wind / e.pace);
  const opening = e.cast === 'wake' ? sin(progress * PI * 0.5) : 1;
  const wind = e.wind > 0 ? sin(progress * 1.57) : 0;
  const release = e.wind > 0 ? 0 : sat(1 - ((e.recover || 0) - (e.clock || 0)) * 2.9);
  const lift = e.cast === 'eye' || e.cast === 'erase' ? wind : wind * 0.46;
  const jump = e.cast === 'rush' ? sin(PI * sat((progress - 0.34) / 0.66)) : 0;
  const strike = e.cast === 'stroke' || e.cast === 'blades' || e.cast === 'hands';
  const pulse = sin(2.6 * t);
  at(e.x, e.y, 1, 0, () => {
    shine(0, 5, 117, night + 'de', 0.46);
    circle(0, 3, 61, 31, '#080b2180', 0, c + 'a6', 2.4);
    for (let i = 0; i < 3; i++) circle(0, 2, 56 - i * 6, 23 - i * 3, null, 0, c + '68', 1.2);
    g.globalAlpha *= sat(1.4 - collapse * 1.9) * (0.36 + opening * 0.64);
    const bob = sin(2.6 * t) * 6 - 148 * jump + 100 * (1 - opening) - collapse * 124;
    at(0, bob - 99, 0.68 + opening * 0.32, cos(e.face || 0) * 0.08 * (1 + wind), () => {
      shine(0, -26, 177, c + '3b');
      dial(t, p, lift, c);
      twin((d) => quills(t + d * 0.15, p, jump, wind + collapse * 0.34, release, c));
      // Long, independently trailing panels of the robe.
      twin((d) => {
        for (let i = 0; i < 3; i++)
          at(i * 9, 19, 1 - i * 0.08, -0.22 * i + 0.09 * sin(t * 2.2 + i + d) + 0.06 * d, () => {
            art('M-11 -25Q6 -26 15 4L27 85L35 74L32 103L12 85L16 99L-8 80Z', cloth(-11, 42), night, 2.4);
            art('M1 2L11 54L23 79L8 70L12 84L1 62Z', i === 0 ? metal(0, 20) : '#565087');
            line(i === 0 ? light : c, 1.35, 5, 4, 18, 60, 27, 75);
          });
      });
      art('M-48 -20L0 -42L48 -20L28 32L0 65L-28 32Z', cloth(-48, 96), night, 4);
      twin((d) => {
        hand(t + d * 0.28, strike ? d * sin(t * 5) : 0, lift + wind * (strike ? 0.44 : 0) + collapse, wind, c);
        for (let i = 0; i < 4; i++)
          at(0, i * 11, 1 - i * 0.095, 0.02 * pulse, () => {
            art('M0 17L35 -9L45 -6L31 8L0 25Z', bone(0, 40), bronze, 1.3);
          });
      });
      art('M0 -23L28 9L0 61L-28 9Z', metal(-28, 56), night, 2.6);
      art('M0 -14L20 10L0 46L-20 10Z', night);
      iris(0, 11, 1 + wind * 0.3, c, t, sat(1.75 + sin(t * 2.9)));
      crown(t, c, lift, cos(e.face || 0) * 1.3);
      if (e.hit > 0) shine(0, 6, 108, '#fff3de95');
      if (lift > 0.08) iris(0, -149 - lift * 36, 2.75 * lift, c, t, lift);
      if (collapse > 0) shine(0, 0, 192, '#fff0b7cd');
    });
    g.globalAlpha = sat((1 - collapse) * 1.8);
    if (collapse > 0) {
      for (let i = 0; i < 86; i++) {
        const a = i * 2.4,
          l = collapse * (150 + (i % 17) * 19);
        at(cos(a) * l, sin(a) * l * 0.82 - 90 - collapse * 90, sat(1.3 - collapse), a + collapse * 5, () => {
          art('M-6 -8L6 -10L5 8L-6 9Z', i % 3 ? pearl : c, bronze, 1);
          line(bronze, 1, -4, -4, 3, -5, -3, 2, 3, 2);
        });
      }
      circle(0, -18, 520 * collapse, 235 * collapse, null, 0, pearl, 5 * (1 - collapse));
    }
  });
}
