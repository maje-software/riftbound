// The Helix Engine's last rotation. The host clock runs the cuts and dialogue even with sound disabled.
import { ctx as g, W, H } from './canvas.js';
import { at, tau, circle, line, box, shine, fade, poly, sat, art } from './battlePaint.js';
import { drawMech } from './helixMechs.js';
import { current } from './orisonStorm.js';
import { drawHorror } from './horrors.js';
import { regionAt } from '../world/regions.js';
import { vortex } from '../world/vortex.js';
import { paintVortex } from './vortex.js';
import { breaking, endgameTime, fallLength, ripTime, unmakingTime } from '../world/breach.js';
import { lastWords, lastCaption } from '../encounters/helixVoice.js';

const { sin, cos, PI, sqrt, pow } = Math;
const ink = '#090619',
  lilac = '#dc99ff',
  gold = '#ffcd74',
  bone = '#fff8d1';
const noise = (i) => 0.5 + 0.5 * sin(i * 732.03 + 12 * cos(i * 8.16));
const smooth = (v) => {
  const q = sat(v);
  return q * q * (3 - 2 * q);
};
const fadeAt = (a, draw) => {
  if (a <= 0) return;
  g.save();
  g.globalAlpha *= sat(a);
  draw();
  g.restore();
};
function words(str, y, size, tint, bold = false) {
  g.font = (bold ? 'bold ' : '') + size + 'px Georgia,serif';
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = '#0a061bbd';
  g.strokeText(str, 0, y);
  g.fillStyle = tint;
  g.fillText(str, 0, y);
}
function spindle(x, y, r, c) {
  poly(
    [
      [x - r * 0.52, y],
      [x, y - r],
      [x + r * 0.52, y],
      [x, y + r],
    ],
    c,
    ink,
    2,
  );
  poly(
    [
      [x - r * 0.43, y],
      [x, y - r * 0.93],
      [x, y + r * 0.8],
    ],
    '#ffffff75',
  );
}
function flare(t, x, y, size, c) {
  shine(x, y, size, c + 'af');
  shine(x, y, 1.8 * size, c + 'a0', 0.088);
  const r = (0.82 + 0.17 * sin(t * 13)) * size;
  poly(
    [
      [x - r, y],
      [x - 4, y - 4],
      [x, y - r * 0.52],
      [x + 4, y - 4],
      [x + r, y],
      [x + 4, y + 4],
      [x, y + r * 0.51],
      [x - 4, y + 4],
    ],
    bone,
  );
}
// Gold links go slack, then fly off the ring in the direction they were moving.
function seal(t, i) {
  const since = t - breaking[i],
    q = sat(since * 1.21),
    angle = (i * tau) / 9 - PI / 2 + t * 0.128 + q * 0.21;
  const radius = 342 + q * 243;
  const x = cos(angle) * radius,
    y = sin(angle) * radius * 0.92 + q * q * 245;
  const tint = since < -0.28 ? gold : '#ff6866';
  if (since < 0) {
    const intensity = 1 - sat(-since / 0.62);
    line('#872632', 7, 0, 0, x, y);
    line(tint, 1.55, 0, 0, x, y);
    if (intensity) current(t, 0, 0, x, y, '#ffcc9e', i + 16, 0.65 + intensity);
    for (let j = 0; j < 8; j++) {
      const d = 1.11 + j * 0.09;
      at(x * d, y * d, 1, angle, () => {
        circle(0, 0, 19, j % 2 ? 4 : 9, ink, 0, '#8b5d66', 5);
        circle(0, -2, 19, j % 2 ? 4 : 9, null, 0, '#ffd786', 1.45);
      });
    }
  }
  fadeAt(1 - q, () =>
    at(x, y, 1 + 0.4 * q, angle + PI / 2 + q * 3, () => {
      shine(0, 0, 79, tint + '96');
      for (let j = 0; j < 8; j++) at(0, 0, 1, (j * tau) / 8, () => box(-6, -45, 12, 15, '#b37a55'));
      circle(0, 0, 37, 37, '#381634', 0, '#ffdc96', 3.2);
      circle(0, 0, 31, 31, ink, 0, '#b27461', 1.8);
      spindle(0, 0, 27, tint);
      spindle(0, 0, 12, '#8c193e');
    }),
  );
  if (since >= 0 && q < 1) {
    fadeAt(1 - q, () => {
      flare(t, x, y, 170 * (1 - q), '#ff9952');
      for (let j = 0; j < 21; j++) {
        const a = j * 2.4,
          d = q * (69 + noise(j + i) * 105);
        at(x + cos(a) * d, y + sin(a) * d + 85 * q * q, 1, a + q, () => box(-3, -2, 22, 3, j % 2 ? bone : '#ff6e47'));
      }
    });
  }
}
function lastTurn(t) {
  const pull = smooth((t - 0.85) / 3.35),
    q = sat((t - 5.53) / 1.87),
    burst = smooth((t - 6.6) / 1.12);
  box(-1800, -1050, 3600, 2100, fade(0, -500, 0, 500, '#040619', '#361329', '#13061a'));
  shine(0, 0, 910, '#ff453070');
  at(0, 94 * (1 - pull), 1.86 - 0.92 * pull + 0.46 * burst, 0.06 * (1 - pull), () => {
    for (let i = 0; i < 3; i++) {
      const r = 348 + i * 92;
      circle(0, 0, r, r, null, 0, '#0d091d', 65);
      circle(0, 0, r - 29, r - 29, null, 0, i === 0 ? '#ffc777' : '#ad5d52', 3);
      circle(0, 0, r + 24, r + 24, null, 0, '#72303e', 6);
      for (let j = 0; j < 48; j++)
        at(0, 0, 1, (j * tau) / 48 + t * 0.09 * (i % 2 ? 1 : -1), () => {
          box(-5, -r - 18, 10, j % 3 ? 20 : 37, j % 3 ? '#563043' : '#a66354');
          if (!(j % 3)) box(-2, -r - 17, 4, 23, i === 0 ? '#ffe698' : '#ec6450');
        });
    }
    for (let i = 0; i < 9; i++) seal(t, i);
    const drop = smooth((t - 1) / 4) * 62 - 57;
    at(sin(t * 69) * q * 6, drop + 211, 1 - 0.07 * q, sin(t * 3) * 0.018 - q * 0.051, () => {
      drawMech({
        x: 0,
        y: 0,
        r: 99,
        anim: 40 + t,
        face: PI / 2 + 0.13 * sin(t * 3),
        hit: 0,
        model: 6,
        critical: true,
        phase: 3,
        hp: 1,
        max: 100,
        flash: 0.26 + 0.22 * sin(t * 6),
        rupture: q * q,
      });
    });
    for (let i = 0; i < 72; i++) {
      const a = i * 2.4 + t * 0.33,
        b = (t * (0.31 + noise(i) * 0.47) + noise(-i)) % 1;
      const d = (1 - b) * 502;
      line(
        i % 2 ? '#e2adff99' : '#ffa67e99',
        1 + (i % 2),
        cos(a) * d,
        sin(a) * d,
        cos(a + 0.014) * (d + 17),
        sin(a + 0.014) * (d + 17),
      );
    }
    if (q > 0) {
      shine(0, drop, 420 * q, '#ff674aae');
      flare(t, 0, drop, 34 + q * q * 244, '#ffa568');
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7 + t * 0.65;
        const d = 480 * q * (1 + 0.18 * sin(t * 12 + i));
        current(t, 0, drop, d * cos(a), d * sin(a), '#ffda85', i * 6, 0.43 + 0.54 * q);
      }
    }
    if (burst > 0) {
      for (let i = 0; i < 19; i++)
        at(0, 0, 1, t * 0.35 + (i * tau) / 19, () => {
          const d = burst * (440 + 390 * noise(i));
          poly(
            [
              [0, 0],
              [-d * 0.052, -d],
              [d * 0.09, -d],
            ],
            i % 3 ? '#fff6c655' : '#ff794c95',
          );
        });
      circle(0, 0, burst * 516, burst * 516, '#ffde97b0', 0, bone, 15);
    }
  });
  const hit = breaking.reduce((p, at) => p + Math.max(0, 1 - Math.abs(t - at) * 4), 0);
  fadeAt(0.098 * hit, () => box(-2000, -1100, 4000, 2200, '#ffdad4'));
}
function pine(x, y, s, tint) {
  at(x, y, s, 0, () => {
    box(-4, -107, 8, 110, tint);
    for (let i = 0; i < 4; i++) {
      const w = 37 - i * 5,
        p = -i * 26;
      poly(
        [
          [-w, p],
          [0, p - 74],
          [w, p],
          [12, p - 6],
          [7, p + 1],
          [-6, p - 3],
          [-14, p + 2],
          [-17, p - 5],
        ],
        tint,
      );
    }
  });
}
function city(x, y, k, t) {
  at(x, y, k, 0, () => {
    for (let i = -6; i <= 6; i++) {
      const u = i * 23,
        h = i === 0 ? 111 : (i % 3 === 0 ? 76 : 35) + 32 * noise(i * 4);
      box(u - 12, -h, 24, h + 14, '#180e25');
      poly(
        [
          [u - 16, -h],
          [u, -h - 37 - (i % 3 === 0 ? 22 : 0)],
          [u + 16, -h],
        ],
        '#210f28',
      );
      line('#e68966', 1.5, u - 16, -h, u, -h - 37 - (i % 3 === 0 ? 22 : 0));
      for (let j = 0; j < 4; j++)
        if (noise(i * 14 + j) > sat((t - 9.18) / 1.86)) box(u - 6 + 9 * (j % 2), -h + 7 + 12 * (j >> 1), 3, 6, gold);
    }
  });
}
// Looking out over the Marches. The light in the windows fails as the wave passes each ridge.
// A travelling fracture. Each piece of the valley floor heaves out of the
// preceding crack, shedding chips before the weight of the slab settles.
function faultFront(ring, base) {
  for (const sign of [-1, 1]) {
    let lastX = 0,
      lastY = base;
    for (let i = 0; i < 10; i++) {
      const n = noise(i + sign * 43),
        w = 45 + 42 * n;
      const m = sat((ring - Math.abs(lastX) / 900) * 4);
      if (!m) break;
      const x = lastX + sign * w,
        y = base + 18 + noise(i + sign) * 72;
      const h = (29 + 91 * n + 52 * sin(i * 0.35)) * (smooth(m) + 0.21 * sin(m * PI));
      const dx = sign * h * 0.32;
      line('#4f1b68', 21, lastX, lastY, x, y);
      line(lilac, 4, lastX, lastY, x, y);
      const u = lastX + dx,
        v = lastY - h,
        tip = x + dx,
        top = y - h * 0.87;
      poly(
        [
          [lastX, lastY + 12],
          [u, v],
          [tip, top],
          [x, y + 14],
        ],
        '#211032',
        '#150922',
        4,
      );
      poly(
        [
          [u, v],
          [u + sign * 14, v - 16],
          [tip + sign * 5, top - 17],
          [tip, top],
        ],
        '#a14bb0',
        lilac,
        1.6,
      );
      poly(
        [
          [lastX, lastY + 11],
          [u, v],
          [u + sign * w * 0.32, v + 5],
          [u + sign * w * 0.19, v + h * 0.56],
        ],
        '#592570',
      );
      line('#e68bff', 2, u, v, u + sign * w * 0.46, v + 8, u + sign * w * 0.55, v + h * 0.34);
      for (let j = 0; j < 6; j++) {
        const f = sat(m * 1.3 - j * 0.045),
          size = 2 + noise(i * 6 + j) * 7;
        if (f === 1) continue;
        at(u + sign * f * (j * 23 - 64), v - (64 + j * 18) * sin(f * PI), size, f * (3 + j), () =>
          poly(
            [
              [-1, -1],
              [1, -0.3],
              [0.2, 1],
              [-1, 0.6],
            ],
            '#230e35',
            lilac,
            0.16,
          ),
        );
      }
      lastX = x;
      lastY = y;
    }
  }
}
function witness(t) {
  const u = t - ripTime,
    q = smooth((u - 0.94) / 3.51),
    plunge = pow(sat((u - 4.7) / 2.22), 3);
  box(-1800, -950, 3600, 1900, fade(0, -470, 0, 250, '#070822', '#833b60', '#ffaf6c', '#59284a'));
  fadeAt(q, () => box(-1800, -950, 3600, 1900, fade(0, -460, 0, 170, '#060413', '#201048', '#982abb', '#3c1267')));
  at(0, -plunge * 310, 1 + 0.036 * u + plunge * 2.6, 0, () => {
    fadeAt(1 - q, () => shine(0, -84, 530, '#ff977887'));
    fadeAt(q, () => shine(0, -84, 530, '#ad64ffbb'));
    circle(0, -119, 124, 124, '#ffddb1');
    const r = 26 + q * 115;
    circle(0, -119, r, r, '#150922', 0, '#e794fb', 4);
    for (let j = 0; j < 26; j++) {
      const a = 2.4 * j + t * 0.14;
      at(cos(a) * (r + 11), -119 + sin(a) * (r + 11), 0.33 + noise(j), a, () =>
        poly(
          [
            [-2, 2],
            [5, -3],
            [10, 1],
            [1, 7],
          ],
          ink,
        ),
      );
    }
    for (let i = 0; i < 31; i++) {
      const x = ((i * 373 + u * (22 + (i % 6)) + 1300) % 2600) - 1300;
      const y = -410 + 345 * noise(i);
      at(x, y, 0.49 + noise(i + 6), 0, () =>
        poly(
          [
            [-227, 3],
            [-122, -6],
            [-91, -15],
            [0, -20],
            [19, -12],
            [65, -13],
            [99, -5],
            [175, -3],
            [247, 6],
          ],
          '#32203e70',
        ),
      );
    }
    for (let j = 0; j < 4; j++) {
      const base = 36 + j * 87 + plunge * j * 19;
      for (let i = -10; i <= 10; i++) {
        const x = 132 * i + 58 * sin(i * 32 + j * 30) - u * (5 + j * 3);
        const h = (96 + 213 * noise(i * 24 + j) - j * 13) * (0.51 + 0.49 * sat(Math.abs(x) / 319));
        const y = base - h;
        poly(
          [
            [x - 207, base + 62],
            [x - 76, y + 91],
            [x - 51, y + 91],
            [x, y],
            [x + 47, y + 72],
            [x + 67, y + 64],
            [x + 240, base + 67],
            [x + 240, 900],
            [x - 207, 900],
          ],
          ['#5a2952', '#3e1e49', '#251331', '#100b21'][j],
        );
        poly(
          [
            [x - 76, y + 91],
            [x - 51, y + 91],
            [x, y],
            [x - 18, y + 84],
            [x - 12, y + 76],
            [x - 37, y + 160],
          ],
          ['#b1616c', '#76405d', '#4b2450', '#2d1739'][j],
        );
        if (j > 1)
          for (let k = -3; k < 4; k++) pine(x + k * 23, base - 18 - 18 * cos(k * 2), 0.22 + 0.37 * noise(k + i), '#150d27');
      }
      if (j === 1) {
        city(-315, 110, 0.92, t);
        city(303, 100, 0.54, t - 0.54);
      }
      if (j < 3) shine(0, base, 730, '#ffab8f40', 0.13);
    }
    if (u > 0.35) {
      const s = sat((u - 0.35) * 1.62),
        base = 154;
      const y = -650 + 804 * s;
      for (let i = 0; i < 4; i++) current(t, 0, -570, 0, y, lilac, 5 * i, 0.79);
      box(-4, -650, 8, 804 * s, bone);
      flare(t, 0, y, 81 + 77 * q, '#d66dff');
      if (s >= 1) {
        const ring = sat((u - 0.94) / 3.31);
        for (let i = 0; i < 3; i++) {
          const d = ring * (830 - 77 * i);
          circle(0, base, d, d * 0.23, null, 0, i === 1 ? lilac : '#cd77ff70', i === 1 ? 3 : 14);
        }
        for (let i = -7; i <= 7; i++) {
          const x = i * 112 * ring,
            y = base + ring * (311 * noise(i) - 104);
          current(t * 0.23, 0, base, x, y, '#ca72ff', i + 91, 0.86);
          if (i % 3 === 0) shine(x, y, 126, '#c773ff69');
        }
        faultFront(ring, base);
        shine(0, base, 510, '#ed77ffa6', 0.39);
      }
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 14; i++) {
        const x = side * (259 + i * 49 + u * 7);
        pine(x, 438 + 58 * noise(i), 1.2 + noise(i + side) * 1.91, ink);
      }
  });
}

// Foreshortened fingers curl around the edge before the first wave breaks loose.
function talon(t, turn, mirror, size) {
  const q = smooth(t / 1.25);
  if (q <= 0) return;
  at(0, 6, size * q, turn, () => {
    g.scale(mirror, 1);
    const bend = sin(t * 2.7);
    let x = 0,
      y = 0;
    for (let i = 0; i < 12; i++) {
      const r = 43 - 1.59 * i;
      const nx = x - 2 + i * 2.9 + sin(i * 0.44 + t * 1.3) * 11,
        ny = y - 36 + i * 0.61;
      poly(
        [
          [x - r, y + 12],
          [nx - r * 0.86, ny - 9],
          [nx + r * 0.77, ny - 9],
          [x + r, y + 12],
        ],
        '#1a0c2b',
        ink,
        3,
      );
      poly(
        [
          [nx - r, ny],
          [nx - 6, ny - 8],
          [x + r * 0.65, y - 4],
          [x - 5, y + 4],
          [x - r * 1.3, y - 7],
        ],
        '#49224e',
        '#9b4787',
        1.5,
      );
      line('#c487b5', 2, nx - r, ny, nx - 8, ny - 8);
      if (i % 2 === 1) spindle(x + 4, y - 6, 8, '#ff7591');
      x = nx;
      y = ny;
    }
    at(x, y, 1, 0.49 + bend * 0.15, () => {
      art('M -26 17 Q -46 -56 68 -94 Q 27 -61 20 10 L 0 31 Z', '#cc90bf', ink, 5);
      art('M -23 9 Q -20 -52 68 -94 Q -6 -70 -23 9', '#ffddba');
      line('#450f35', 3, 2, -4, 9, -38, 22, -50);
    });
  });
}
const horrors = ['ravelWidow', 'cradlebreaker', 'choirOfTeeth', 'paleWitness'];
function abyss(t) {
  const u = t - unmakingTime,
    zoom = smooth((u - 3.52) / 3.79);
  box(-1700, -980, 3400, 1960, '#10091f');
  shine(0, 0, 990, '#8023afb9');
  at(0, 8, 1.02 + zoom * 1.31, 0.025 * sin(t), () => {
    paintVortex(g, t, 0.31 + 0.69 * smooth((u + 0.35) / 1.61));
    for (const side of [-1, 1]) {
      talon(u - 0.75 + side * 0.17, side * 1.04, side, 1.05);
      talon(u - 1.49 + side * 0.19, side * 2.24, side, 0.73);
    }
    for (let i = 0; i < horrors.length; i++) {
      const v = sat((u - 1.18 - i * 0.54) / 3.13);
      if (!v || v === 1) continue;
      // First they claw against the suction. A broken tether lets each
      // creature accelerate outwards on its own path, past the camera.
      const path = (f) => {
        const recoil = smooth((f - 0.27) / 0.14);
        const jump = sat((f - 0.42) / 0.58);
        const turn = [-2.83, -0.32, 2.54, 0.55][i] + (i % 2 ? -1 : 1) * (1.56 * (1 - smooth(f * 1.8)) + 0.09 * sin(f * 17 + i));
        const d = 170 * smooth(f / 0.28) - 73 * recoil + 1090 * jump ** 1.65;
        return [cos(turn) * d, sin(turn) * d * 0.65 + 46 - 139 * sin(PI * jump) + 12 * sin(f * 18 + i)];
      };
      const [x, y] = path(v),
        launch = sat((v - 0.42) / 0.58);
      fadeAt(Math.min(8 * v, 8 * (1 - v)), () => {
        if (v < 0.48) current(t, 0, 0, x, y, '#eeaaff', i * 5, 0.54);
        else
          for (const sign of [-1, 1]) {
            const trail = [];
            for (let j = 6; j >= 0; j--) {
              const [u, w] = path(v - 0.014 * j);
              trail.push(u, w + sign * (24 + 17 * launch) * sin((6 - j) * 0.48));
            }
            line('#b537ff52', 10, ...trail);
            line('#ffcbfaaf', 1.7, ...trail);
          }
        const flex = sin(PI * sat((v - 0.31) / 0.26));
        at(
          x,
          y,
          0.12 + 1.35 * smooth(v / 0.29) + 3.42 * launch ** 2,
          (i % 2 ? 1 : -1) * (0.47 * flex - 0.36 * launch) + 0.12 * sin(18 * v + i),
          () => {
            g.scale(1 - 0.21 * flex, 1 + 0.34 * flex);
            shine(0, -26, 109, '#ff7cfe82');
            drawHorror(horrors[i], t * 1.8 + i);
          },
        );
      });
    }
    // The thing underneath is larger than the opening.
    const q = smooth((u - 3.9) / 1.74);
    if (q > 0)
      at(0, 15, 0.58 + 0.49 * q, 0, () => {
        g.scale(1, q * (1 - 0.95 * smooth((u - 6) / 0.75)));
        shine(0, 0, 187, '#ff3279d9', 0.58);
        art('M -131 4 Q -9 -106 131 -3 Q 23 90 -131 4', '#ffbdab', ink, 10);
        art('M -122 6 Q 0 71 121 -1 Q -9 92 -122 6', '#b42858');
        at(9 * sin(u * 2.2), -3, 1, 0, () => {
          circle(0, 0, 47, 47, '#aa1c5f', 0, '#5c0e41', 3);
          for (let j = 0; j < 44; j++)
            at(0, 0, 1, (j * tau) / 44, () => line(j % 2 ? '#ff6d46' : '#f7488c', 2, 0, 20, 1, 29 + noise(j) * 16));
          spindle(0, 0, 49, ink);
          circle(-11, -17, 8, 10, bone);
        });
      });
  });
}
function epilogue(t) {
  const a = smooth((t - endgameTime + 0.48) / 0.95),
    q = sat((t - endgameTime) / 4.8);
  fadeAt(a, () => {
    box(-1800, -1000, 3600, 2000, '#060311ed');
    shine(0, 0, 822, '#6b247f72', 0.68);
    for (let i = 0; i < 84; i++) {
      const p = (noise(i) + t * (0.073 + 0.13 * noise(i + 14))) % 1;
      const x = sin(i * 31) * 823,
        y = 471 - p * 937;
      fadeAt(0.68 * sin(p * PI), () => line(i % 2 ? lilac : '#cca0f7', 1 + (i % 2), x, y, x + 3, y - 11));
    }
    at(0, -153, 1 + q * 0.16, t * 0.2, () => {
      for (let j = 0; j < 9; j++)
        at(0, 0, 1, (tau * j) / 9, () => {
          line('#d7846f', 1.4, -12, 57, -8, 63, 10, 63, 17, 58);
          spindle(0, 48, 10, gold);
        });
      g.rotate(-t * 0.2);
      spindle(0, 0, 41, gold);
      spindle(0, 0, 34, ink);
      spindle(0, 0, 21, lilac);
    });
    at(0, 0, 0.962 + 0.058 * q, 0, () => {
      words('T H E   W H E E L   H A S   S T O P P E D', -41, 19, gold, true);
      words('THE  SECOND  BREACH', 53, 78, fade(0, -21, 0, 64, '#fffef3', '#ffdfb7', '#d68a85'), true);
      for (const s of [-1, 1]) line('#b18b7b', 1.7, s * 22, 88, s * 389, 88);
      spindle(0, 88, 12, gold);
      fadeAt(smooth((t - endgameTime - 0.51) / 1.11), () => {
        words('The Rift is open. Horrors stalk the old roads.', 155, 31, '#fbeaff');
        words('THE UNMAKING    ·    ' + regionAt(vortex.x, vortex.y).name.toUpperCase(), 219, 22, lilac, true);
      });
    });
  });
}
export function drawLastTurn(t) {
  g.save();
  g.translate(W / 2, H / 2);
  const s = Math.min(H / 900, W / 1280);
  g.scale(s, s);
  box(-W / s / 2, -H / s / 2, W / s, H / s, ink);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  g.rect(-1240, -450, 2480, 900);
  g.clip();
  if (t < ripTime) lastTurn(t);
  else if (t < unmakingTime) witness(t);
  else {
    if (t < endgameTime + 0.52) abyss(t);
    epilogue(t);
  }
  const pulse = Math.max(1 - Math.abs(t - ripTime) / 0.52, 1 - Math.abs(t - unmakingTime) / 0.41);
  fadeAt(pulse, () => box(-1400, -500, 2800, 1000, t < 10 ? '#fff8d8' : '#ce92ff'));
  box(-1400, -450, 2800, 58, '#060511ef');
  box(-1400, 365, 2800, 85, '#060511ef');
  if (t < ripTime) {
    words('O R I S O N     /     T H E   L A S T   T U R N', -413, 18, gold, true);
    for (const [idx, [start, key]] of lastWords.entries()) {
      const duration = [2.38, 2.02, 1.56][idx];
      fadeAt(smooth((t - start) / 0.16) * smooth((start + duration - t) / 0.26), () =>
        words(lastCaption(key), 413, 31, '#fff2e0'),
      );
    }
  } else if (t < endgameTime) {
    const region = t < unmakingTime ? 'THE OLD CONTINENT' : 'THE UNMAKING';
    fadeAt(1 - pulse, () => words(region, -414, 19, lilac, true));
  }
  fadeAt(Math.max(1 - t * 3, 1 - (fallLength - t) * 1.37), () => box(-1400, -480, 2800, 960, ink));
  g.restore();
}
