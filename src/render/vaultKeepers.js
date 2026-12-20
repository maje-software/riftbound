// Articulated dungeon bosses. The pendulums, irises, mantles and wings anticipate the monsters’ own attack clocks.
import { ctx as g } from './canvas.js';
import { oval as o, line as l, shape as p } from './horses.js';
import { glow } from './landscape.js';
import { state } from '../core/state.js';
import { drawSovereign } from './sovereigns.js';
import { vaultPose } from './vaultMotion.js';
import {
  tau,
  ink,
  deep,
  bronze,
  gold,
  bright,
  cold,
  cut,
  round,
  at,
  lens,
  clock,
  fire,
  chime,
  arm,
  ripple,
} from './vaultParts.js';
function tallow(e, t, { air: hop, load, strike, rebound, run, step, hurt, turn }) {
  const fan = turn === 0 ? load : 0;
  const lean = 2.6 * run * Math.sin(step) - 5 * fan + strike * 6;
  const crouch = 7 * strike + 5 * fan - 3 * rebound - 3 * run * Math.abs(Math.sin(step)) + 1.5 * Math.sin(t * 4);
  for (const d of [-1, 1]) {
    const pace = d * Math.sin(step) * run;
    const toe = [d * (14 + hop * 8) + 10 * pace, -4 - Math.max(0, d * Math.cos(step)) * run * 8 - hop * (9 + d * 4)];
    const hip = [lean + d * 10, -20 + crouch];
    const knee = [toe[0] + (d * 6 + 4) * (1 + strike), toe[1] - 11 + 3 * strike];
    arm(hip, knee, toe, 11, '#74243b', bronze);
    at(...toe, 0.5 * pace + 0.44 * d * hop, d, 1, () => {
      cut(bronze, [-7, -6], [6, -9], [9, -2], [16, 4], [-7, 4]);
      l(gold, 3, [-4, 0], [8, -3]);
    });
  }
  g.translate(lean, crouch);
  g.rotate(0.045 * Math.sin(step) * run + 0.09 * hop);
  for (const d of [-1, 1])
    at(15 * d, -32, 0, d, 1, () => {
      const sweep = d === 1 ? -fan : fan;
      const x = 20 + 6 * hop + 11 * strike + 7 * sweep - d * run * Math.sin(step) * 5;
      const y = 9 + 3 * Math.sin(t * 5 + d) - 27 * fan - 19 * hop + 4 * strike;
      arm([0, 0], [13, 8 - 10 * hop + 5 * (d * run * Math.sin(step) - fan * 2)], [x, y], 12, '#f7cd85', '#fff8cd');
      at(x, y, 0.22 + 0.15 * fan + 0.85 * strike - 0.36 * hop + d * run * Math.cos(step) * 0.24, 1, 1, () => {
        if (d === 1) {
          l(ink, 8, [0, 16], [0, -35]);
          l(gold, 4, [0, 16], [0, -35]);
          cut(bronze, [-12, -28], [0, -48], [12, -28], [0, -23]);
          lens(0, -33, 5, '#ff6723');
          fire(0, -43, 0.34 + 0.25 * fan + 0.32 * strike, t + 1);
          ripple(0, -39, 11, strike, '#ffe059');
        }
        round(0, 0, 9, bronze);
        round(1, 1, 6, gold);
        if (d < 0) lens(1, 1, 4 + fan * 2, '#ff6021');
      });
    });
  cut('#704438', [-23, -31], [-10, -49], [11, -49], [24, -32], [13, -12], [-4, -4], [-19, -15]);
  cut(gold, [-25, -33], [-12, -41], [1, -31], [14, -41], [25, -33], [0, -14]);
  lens(0, -24, 6, '#f4511f');
  g.translate(0, Math.sin(t * 5) * 1.6 - 5 * fan + 3 * strike);
  g.rotate(-0.09 * Math.sin(step) * run - 0.11 * fan + 0.11 * strike - 0.14 * hurt);
  fire(-4, -71, 0.8 + 0.16 * fan - 0.11 * hop + 0.18 * strike, t);
  cut('#ca813f', [-26, -56], [-30, -86], [-8, -76], [13, -78], [29, -84], [26, -52], [10, -39], [-9, -38]);
  cut('#fff4be', [-25, -72], [-18, -78], [2, -73], [20, -79], [25, -69], [18, -47], [9, -43], [0, -37], [-13, -43], [-24, -48]);
  p('#ecb970', [-25, -72], [-8, -69], [-18, -50], [-4, -39], [-18, -44]);
  for (const d of [-1, 1]) {
    at(0, 0, 0, d, 1, () => {
      cut('#2a1820', [2, -58], [18, -68], [16, -54], [8, -52]);
      o(10, -59, 3.2, 4.3 - 3 * hurt + 1.35 * fan, '#ff611c');
      l(ink, 3, [2, -63], [20, -71]);
      const drip = 7 + Math.sin(t * 3 + 3 * d) * 3;
      l(bright, 4, [21, -72], [22, -57 + drip]);
      o(22, -57 + drip, 2.7, 3.9, bright);
      o(21, -58 + drip, 1, 1.8, '#fff');
    });
  }
  p(ink, [-8, -48], [7, -48], [0, -43 + 4 * strike + fan]);
  l('#fff', 2, [-4, -47], [0, -46]);
  for (let j = 0; j < 7; j++) {
    const k = (t * 1.2 + j / 7) % 1;
    o(Math.sin(9 * j + k * 3) * 31, -77 - 50 * k, 2 * (1 - k), 3 * (1 - k), gold);
  }
}
function moth(e, t, { motor, load, strike, rebound, hurt, run, face, accent }) {
  const dark = e.twin === 1,
    main = dark ? '#5a319d' : '#e19434',
    rim = dark ? '#b778fc' : '#ffe072',
    lining = dark ? '#eeb7ff' : '#fff9d0',
    spark = dark ? '#ff7fba' : '#7dfbdf';
  const beat = Math.sin(motor * (dark ? 1.21 : 1.49));
  const tuck = load * (dark ? 0.74 : 0.19);
  const sweep = strike * accent - 0.24 * rebound;
  g.translate(face * run * 3, -53 + Math.sin(t * 3) * 4 - beat * 3 - 10 * load + 11 * strike);
  g.rotate(0.05 * Math.sin(t * 2.1) - face * run * 0.11 + 0.14 * sweep * (dark ? -1 : 1));
  glow(0, 0, 98 + 22 * load, lining, 0.29 + 0.22 * load);
  for (const d of [-1, 1]) {
    at(0, 0, 0, d, 1, () => {
      // Forewings and hindwings fold out of phase. Dusksilk cocoons herself before the hush.
      const follow = Math.sin(motor * (dark ? 1.21 : 1.49) - 0.76);
      at(2, 5, 0.18 * follow + 0.44 * tuck - 0.19 * strike, 0.87 + follow * 0.14 - 0.46 * tuck + 0.05 * strike, 1, () => {
        cut(main, [1, 0], [61, 7], [67, 23], [52, 42], [54, 64], [35, 43], [20, 37], [4, 20]);
        cut(rim, [10, 5], [65, 7], [42, 18], [51, 46], [24, 30]);
        round(32, 20, 13, ink, lining, 3);
        lens(32, 20, 7, spark);
        if (dark) {
          const f = Math.cos(t * 4 + d) * 9 + 11 * follow - 18 * strike;
          cut(main, [53, 28], [48 + f, 67], [58 + f, 80], [38 + f, 76], [31, 46]);
          l(lining, 2, [40, 39], [44 + f, 67], [52 + f, 75]);
        }
      });
      at(
        3,
        1,
        -load * (dark ? 0.09 : 0.44) - 0.23 * beat + 0.45 * sweep,
        0.79 + 0.2 * beat - 0.52 * tuck + 0.26 * strike,
        1,
        () => {
          const edge = Math.sin(motor * (dark ? 1.21 : 1.49) - 1) * 9;
          cut(
            main,
            [0, 0],
            [16, -23],
            [54, -58],
            [97 + dark * 7, -66 + edge],
            [85, -41 + edge * 0.46],
            [90 + dark * 9, -26 + edge * 0.42],
            [73, -9],
            [60, 8],
            [30, 11],
          );
          cut(rim, [4, -3], [57, -53], [82, -56], [60, -31], [78, -29], [55, 3], [23, 6]);
          p(lining, [6, -3], [66, -44], [35, -18], [39, -4]);
          round(57, -24, 15, main, ink, 3);
          round(57, -24, 10, ink, lining, 2);
          lens(57, -24, 6 + 3 * load, spark);
          ripple(57, -24, 16, strike, spark);
          if (!dark) {
            l(lining, 2, [74, -43], [86, -55 + edge * 0.6]);
            o(78, -34 + edge * 0.26, 4, 4, lining);
          }
          for (let j = 0; j < 6; j++) o(70 - j * 8, -10 + j * 2, 1.6, 2, lining);
        },
      );
      const bend = 4 * Math.sin(motor * 0.47 + d) + 7 * strike;
      const tip = [23 + bend, -40 - 7 * load + beat * 4];
      l(ink, 5, [3, -15], [12, -34], tip);
      l(rim, 2, [3, -15], [12, -34], tip);
      lens(...tip, 3.8, spark);
      const hook = [13 + 11 * strike - 6 * load, 14 + 4 * beat - 9 * load];
      l(ink, 5, [5, 0], [17, -4 + 4 * follow], hook);
      l(rim, 2, [5, 0], [17, -4 + 4 * follow], hook);
      lens(...hook, 3, spark);
    });
  }
  at(0, 0, 0.28 * Math.sin(t * 3.8) + 0.13 * run + strike * 0.3, 1, 1, () => {
    cut(ink, [-10, -8], [-9, 23], [0, 35], [10, 15], [9, -13]);
    for (let j = 0; j < 4; j++) o(0, 8 + j * 5, 7 - j, 3, main);
    lens(0, 29, 4 + 3 * load, spark);
  });
  g.rotate(0.085 * beat - 0.18 * hurt);
  cut(main, [-14, -17], [-9, -27], [7, -27], [16, -16], [9, 1], [0, 7], [-10, 2]);
  lens(-6, -13, 5, spark);
  lens(6, -13, 5, spark);
  p(lining, [0, -29], [-4, -18], [0, -12], [4, -18]);
}
function kestrel(e, t, { air, dive, load, strike, rebound, channel, drive, run, motor, hurt, turn }) {
  const spread = turn === 1 ? air : load;
  const beat = Math.cos(motor);
  const flap = beat * 0.38 * (1 - dive) * (1 - channel) - 0.19 * spread + 0.29 * strike;
  const bank = 0.49 * dive + 0.12 * run - 0.12 * spread - 0.1 * rebound;
  g.translate(0, -53 + 22 * dive + Math.sin(motor - 0.4) * 4 - 11 * spread);
  g.rotate(bank + 0.045 * Math.sin(t * 2));
  for (let k = -2; k <= 2; k++)
    at(-14, 9, k * (0.27 - 0.14 * dive + 0.14 * strike) + 0.72 + 0.18 * beat + 0.33 * dive, 1, 1, () => {
      cut(k % 2 ? bronze : gold, [-7, 0], [-5, 47], [0, 60], [6, 46], [6, -5]);
      l(bright, 2, [0, 13], [0, 53]);
    });
  for (const d of [-1, 1]) {
    at(0, 0, 0, d, 1, () => {
      at(7, -3, flap - 0.12 + 1.47 * dive - 0.35 * spread + 0.2 * channel * d, 1, 1, () => {
        // The extended primaries trail the heavy upper spar. Pin them around the outer gear.
        at(24, -14, 0.32 * Math.cos(motor - 0.93) - flap * 0.17 + channel * 0.25 * d, 1, 1, () => {
          g.translate(-24, 14);
          for (let k = 0; k < 6; k++) {
            at(
              10 + 5 * k,
              -6 - k * 4,
              0.84 - k * (0.215 - 0.04 * dive + 0.063 * strike) + 0.11 * Math.sin(motor - k * 0.38),
              1,
              1,
              () => {
                const u = 38 + 8 * k;
                cut(k % 2 ? '#ac4932' : '#d76232', [0, -9], [u * 0.61, -13], [u + 4, -9], [u - 10, 2], [u * 0.63, 8], [0, 6]);
                p(gold, [3, -6], [u * 0.61, -10], [u, -7], [u * 0.63, -1], [10, 2]);
                l(bright, 1, [u * 0.55, -8], [u * 0.95, -7]);
              },
            );
          }
        });
        cut(bronze, [-4, 6], [12, -24], [51, -42], [66, -34], [43, -12], [27, 1]);
        p(gold, [2, 2], [14, -22], [55, -38], [40, -23]);
        l(bright, 2, [13, -23], [51, -38]);
        clock(24, -14, 12, -motor * 0.44, cold);
        ripple(24, -14, 13, strike + 0.55 * channel, cold);
      });
      const clawX = 15 + 10 * dive + 3 * beat,
        clawY = 23 + 6 * spread + 6 * strike;
      arm([10, 7], [11, 19], [clawX, clawY], 6, bronze);
      at(clawX, clawY, -0.43 * dive, 1, 1, () => {
        for (const k of [0, 1]) cut(gold, [-6 + 7 * k, 0], [7 * k, 11 + 4 * strike], [5 + 7 * k, 6], [3 + 7 * k, -2]);
      });
    });
  }
  cut(bronze, [-28, -14], [-18, -32], [25, -28], [32, -8], [18, 16], [0, 27], [-23, 13]);
  clock(2, 0, 22, motor * 0.45, channel ? '#ffc773' : cold);
  if (channel) {
    g.save();
    g.globalAlpha *= channel;
    for (const d of [-1, 1]) lens(2 + 18 * d * Math.cos(motor), 18 * d * Math.sin(motor), 4, bright);
    g.restore();
  }
  g.translate(6 * dive + 8 * strike, -3 * load + 3 * strike);
  g.rotate(-bank * 0.6 + 0.13 * beat - 0.16 * hurt);
  cut(gold, [-19, -23], [-32, -54], [0, -47], [22, -49], [33, -31], [22, -15], [3, -11]);
  cut('#6a2e2b', [14, -25], [46, -25], [41, -13], [31, -20], [13, -18]);
  l(bright, 3, [14, -26], [44, -25], [41, -18]);
  lens(17, -33, 7 + drive, drive > 0.46 ? '#ff4a2a' : cold);
  o(19, -32, 2.4, 4, ink);
  cut('#f3b445', [-29, -43], [-48, -65], [2, -55], [23, -42], [28, -33], [-3, -41]);
  l(bright, 3, [-35, -60], [0, -52], [20, -42]);
}
function fox(e, t, { step, run, load, strike, rebound, turn, hurt, motor }) {
  const pace = Math.sin(step) * run;
  const shear = turn === 1 ? load : 0;
  const ember = turn === 2 ? load : 0;
  const heat = turn === 0 ? load : 0;
  const lunge = 12 * strike - 7 * load - 3 * rebound;
  const high = 25 + Math.abs(pace) * 4 - 6 * load + 2 * rebound + 2 * Math.sin(t * 4);
  g.translate(lunge, -high);
  // Three linked vanes fan apart to throw embers and snap shut behind the shears.
  for (let k = 0; k < 3; k++) {
    const swing = Math.sin(t * 3 + k * 0.92);
    at(-26, 1, -0.18 + k * 0.45 + swing * 0.11 + load * 0.23 + (k - 1) * 0.24 * (ember + heat) - strike * 0.22, 1, 1, () => {
      at(-35, 1, 0.24 * Math.sin(t * 3 + k * 0.92 - 0.9) + 0.14 * pace - 0.32 * strike, 1, 1, () => {
        cut('#b8431c', [8, 10], [-22, 11], [-43, -8], [-48, -30], [-24, -13], [7, -11]);
        cut(gold, [9, -9], [-10, 5], [-30, 3], [-44, -21], [-15, -9]);
        l(bright, 1.8, [6, -6], [-20, -5], [-37, -14]);
        fire(-41, -19, 0.16 + 0.2 * ember + 0.34 * heat + 0.19 * strike, t + k);
      });
      cut('#763027', [0, 10], [-30, 16], [-41, 9], [-39, -10], [-26, -10], [0, -9]);
      l(gold, 4, [-17, 0], [-38, -3]);
      clock(-16, 0, 10, motor * 0.41, '#ff4016');
    });
  }
  for (const side of [-1, 1])
    for (const fore of [-1, 1]) {
      // Diagonal pairs land together. The paws remain planted through the shoulder recoil.
      const cycle = step + (side === fore ? 0 : Math.PI);
      const swing = Math.sin(cycle) * run;
      const hip = fore * 21 + side * 6;
      const ankle = [hip + 12 * swing - lunge, high - 5 - Math.max(0, Math.cos(cycle)) * run * 13 + (side < 0 ? -5 : 0)];
      const knee = [hip + 6 * swing - 11 * fore - 3 * load, 11 + 3 * fore * pace - 5 * load];
      arm([hip, 0], knee, ankle, 10, side < 0 ? deep : bronze, side < 0 ? bronze : gold);
      at(...ankle, 0.35 * swing, 1, 1, () => {
        cut(side < 0 ? deep : bronze, [-5, -2], [3, -4], [14, 3], [9, 5], [-5, 4]);
        if (side > 0) l(gold, 2, [-3, 2], [9, 2]);
      });
    }
  g.rotate(0.058 * pace + 0.066 * shear - 0.07 * strike);
  cut('#a23c25', [-45, -11], [-22, -22], [11, -20], [36, -29], [39, 4], [15, 13], [-29, 12]);
  p('#ff7d22', [-41, -9], [-22, -19], [27, -19], [8, -6], [-18, 1]);
  clock(-20, -4, 17, motor * 0.37, '#f65315');
  clock(14, -4, 13, -motor * 0.59, bright);
  const tilt = -0.05 + 0.17 * shear - 0.24 * ember - 0.12 * hurt + 0.06 * Math.sin(t * 3);
  at(28 + strike * 5, -24 - 5 * heat + 4 * shear + run * Math.cos(step * 2) * 2, tilt, 1, 1, () => {
    for (const d of [-1, 1]) {
      at(d * 18, -11, -0.04 + 0.11 * Math.sin(t * 3 + d) - 0.35 * load + 0.29 * strike - 0.1 * pace, 1, 1, () => {
        cut(bronze, [-14, 11], [-17, -37], [16, -1], [14, 13]);
        p('#512333', [-9, -2], [-15, -26], [8, 2]);
        l(gold, 2, [-10, -19], [8, 1]);
      });
    }
    cut('#dc4d22', [-32, -11], [-13, -23], [12, -20], [33, -6], [41, 9], [14, 23], [-12, 17], [-38, 14], [-26, 4]);
    p('#ffdf97', [-29, -3], [4, 8], [33, -1], [38, 8], [14, 20], [-16, 9], [-28, 12]);
    p(ink, [-16, -11], [4, -6], [9, 2], [-4, 3], [29, -12], [28, -3], [18, 1], [9, 2], [-17, -3]);
    lens(-3, -4, 4, bright);
    lens(20, -5, 4, bright);
    cut(ink, [13, 6], [28, 7], [22, 14]);
    l(gold, 3, [-29, -14], [-6, -21], [13, -18]);
  });
  const wrist = [27 - 7 * shear + 16 * strike, 5 + 3 * load - 3 * strike];
  arm([12, 3], [18, 11], wrist, 10, deep, gold);
  at(...wrist, -0.07 + 0.14 * load - 0.21 * strike - 0.1 * pace, 1, 1, () => {
    for (const d of [-1, 1])
      at(6, 0, d * (0.08 + 0.035 * Math.sin(t * 4) + shear * 0.44 + 0.13 * heat - 0.07 * strike), 1, d, () => {
        cut('#6fa1aa', [0, 1], [29, -4], [69, -10], [59, -1], [30, 6], [6, 5]);
        l('#d2ffff', 3, [13, 4], [47, 0], [66, -8]);
        if (strike) glow(63, -5, 20, '#ffc665', strike * 0.87);
      });
    clock(8, 0, 11, motor * 0.65, '#f36212');
  });
}
function owl(e, t, { age, motor, load, strike, accent, turn, hurt, run, face }) {
  const heat = turn === 0 ? load : 0;
  const tick = turn === 2 ? strike : 0;
  const flap = Math.sin(motor * 0.77);
  g.translate(0, -62 + Math.sin(t * 3) * 5 - flap * 5 - 11 * load + 13 * strike);
  g.rotate(0.07 * Math.sin(t * 2.1) + 0.06 * face * run - 0.06 * accent * tick);
  at(0, -22, t * 0.37 + 0.74 * load, 1, 1, () => {
    round(0, 0, 61, '#10172899', gold, 3);
    for (let i = 0; i < 24; i++) {
      g.rotate(tau / 24);
      l(i % 2 ? '#73c4d3' : gold, i % 2 ? 2 : 4, [0, -58], [0, i % 2 ? -54 : -49]);
    }
  });
  // The clock's hands tick through the two successive volleys.
  at(0, -22, 0, 1, 1, () => {
    const shift = turn === 1 ? Math.min(1, Math.max(0, (age - 1.2) * 3)) * 0.785 : 0;
    const angle = turn === 1 ? (e.face || 0) + shift : t;
    for (let k = 0; k < 2; k++) {
      at(0, 0, angle + (k * Math.PI) / 2, 1, 1, () => {
        l(ink, 6, [0, 0], [54, 0]);
        l(gold, 3, [0, 0], [54, 0]);
        lens(55, 0, 4 + 2 * strike, bright);
      });
    }
  });
  at(0, 0, 0.61 * Math.sin(t * 3) + 0.19 * flap + 0.4 * accent * tick, 0.98, 1 + 0.28 * load, () => {
    l(gold, 4, [0, 0], [0, 46]);
    round(0, 46, 10, bronze, gold);
    lens(0, 46, 5, cold);
  });
  for (const d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      const sweep = d * accent * tick;
      at(24, -23, 0.15 + 0.34 * flap - 0.51 * load + 0.38 * strike + 0.24 * sweep, 1, 1, () => {
        at(21, -4, 0.19 * Math.sin(motor * 0.77 - 0.92) - 0.13 * load + 0.18 * strike, 1, 1, () => {
          g.translate(-21, 4);
          for (let j = 0; j < 7; j++) {
            at(0, 0, j * (0.202 + 0.03 * load - 0.032 * strike) + 0.063 * Math.sin(motor * 0.77 - j * 0.31), 1, 1, () => {
              const u = 97 - j * 6;
              cut(j % 2 ? '#226476' : '#285e83', [0, -9], [u * 0.42, -19], [u, -24], [u - 15, -2], [u * 0.42, 9], [7, 6]);
              l(j % 2 ? (heat > 0.28 ? '#ff7942' : cold) : gold, 2, [12, 1], [u * 0.46, -8], [u - 5, -21]);
              p('#d4f3df', [u - 5, -20], [u - 17, -3], [u - 25, -4]);
            });
          }
        });
        cut(bronze, [-2, -9], [15, -22], [38, -18], [51, -7], [29, 4], [11, 10]);
        l(gold, 3, [1, -8], [19, -18], [37, -15], [45, -8]);
        clock(21, -4, 17, motor * 0.39, heat > 0.28 ? '#ff7848' : cold);
        ripple(21, -4, 19, strike, bright);
      });
    });
  cut('#26506c', [-37, -34], [38, -34], [34, 3], [0, 32], [-35, 5]);
  clock(0, 0, 23, motor * 0.44, heat > 0.28 ? '#ff734a' : cold);
  if (heat > 0) glow(0, 0, 79, '#fe5416', heat * 0.74);
  // Keep the head steady on the downstroke. The beak recoils separately on each note.
  g.translate(face * run * 3, flap * 2 - 4 * load + 4 * strike);
  g.rotate(-0.09 * Math.sin(t * 2.1) + 0.08 * Math.sin(t * 0.93) + 0.17 * accent * tick - 0.15 * hurt);
  cut('#216279', [-38, -80], [-13, -72], [0, -68], [18, -74], [42, -78], [35, -35], [0, -14], [-35, -34]);
  for (const d of [-1, 1]) {
    round(d * 17, -47, 19, '#192536', bronze, 3);
    round(d * 17, -47, 14, '#143459', gold, 2);
    lens(d * 17, -47, 8 + load * 3, load > 0.49 ? '#feab52' : cold);
    o(d * 17 + 3 * face, -47 + 3 * strike, 3 + load, 5 - 3 * hurt, ink);
    o(d * 17 + 3 * face - 1, -49 + 3 * strike, 1.25, 1.25, '#fff');
    cut(gold, [0, -60], [d * 27, -70], [d * 51, -87], [d * 35, -62], [d * 8, -52]);
  }
  cut(bronze, [-7, -31], [0, -24 + 7 * strike], [7, -31]);
  cut(gold, [-8, -40], [7, -40], [0, -25]);
  l(bright, 2, [-5, -39], [0, -30]);
}
function diver(e, t, { step, run, load, strike, rebound, hurt }) {
  const spear = e.seed % 2 === 0;
  const shift = 10 * strike - 5 * load - 2 * rebound;
  const high = 32 - 6 * load + Math.abs(Math.sin(step)) * run * 4 + Math.sin(t * 3);
  g.translate(shift, -high);
  for (const j of [-1, 1]) {
    const u = j * 12;
    const x = u + 11 * Math.sin(step) * run * j - shift;
    const y = high - 6 - 8 * run * Math.max(0, j * Math.cos(step));
    arm([u, 9], [u + 5 + 8 * load, 17], [x, y], 13, '#2f6478', '#65a6a4');
    cut('#2f6478', [x - 7, y - 6], [x + 7, y - 4], [x + 15, y + 4], [x - 9, y + 5]);
    l(gold, 3, [x - 7, y], [x + 9, y]);
  }
  g.rotate(-0.19 * load + 0.16 * strike + 0.05 * Math.sin(step) * run);
  at(-17, -4, 0.18 + 0.12 * Math.sin(t * 3), 1, 1, () => {
    cut('#193f5c', [-11, -27], [3, -29], [6, 18], [-11, 15]);
    l(gold, 3, [-11, -20], [4, -21]);
    l(gold, 3, [-11, 10], [4, 11]);
    l(ink, 6, [0, -24], [-6, -34], [5, -43], [20, -27]);
    l('#79cac3', 3, [0, -24], [-6, -34], [5, -43], [20, -27]);
    for (let k = 0; k < 4; k++) {
      const q = (t * 0.61 + k / 4) % 1;
      round(-5 + 5 * Math.sin(9 * q + k), -37 - q * 39, (1 - q) * 3, '#7ddbec4d', '#89dfe789', 1);
    }
  });
  cut('#226775', [-21, -13], [-7, -22], [21, -12], [17, 15], [0, 21], [-21, 14]);
  g.save();
  g.translate(2 * strike, -3 * load);
  g.rotate(-0.13 * hurt + 0.065 * Math.sin(t * 3));
  round(0, -21, 21, '#976442');
  round(3, -19, 17, '#172b40', gold, 2);
  lens(3, -19, 11, load > 0.67 ? '#fff6a1' : cold);
  for (let j of [-1, 1]) l(bronze, 3, [3 + 5 * j, -35], [3 + 6 * j, -4]);
  g.restore();
  const hand = [25 - 3 * load + 13 * strike + 3 * run * Math.sin(step), -9 - 12 * load + 6 * strike];
  arm([13, -3], [19, 9], hand, 11, '#306282');
  at(...hand, 0.24 + 0.17 * Math.sin(step) * run - 0.18 * load + 1.18 * strike - 0.28 * rebound, 1, 1, () => {
    l(ink, 7, [4, 21], [4, -47]);
    l(gold, 3, [4, 21], [4, -47]);
    if (spear) {
      cut('#79cac3', [-3, -44], [5, -74], [11, -44], [4, -36]);
    } else {
      l('#9fecd5', 4, [-11, -62], [-7, -44], [4, -39], [16, -45], [19, -62]);
      l('#9fecd5', 4, [4, -43], [4, -70]);
    }
    round(4, -7, 7, bronze);
  });
  at(-19 + 6 * load - 6 * strike - 4 * Math.sin(step) * run, 5 - 7 * load, -0.2 + load * 0.31, 1, 1, () => {
    round(0, 0, 19, '#185465', gold, 3);
    lens(1, 0, 8, cold);
  });
}
function herald(e, t, { motor, load, strike, accent, hurt, face, run }) {
  const azure = !!e.seed;
  const drape = azure ? '#13596d' : '#56357c',
    glint = azure ? cold : '#e6a6ff';
  const sway = Math.sin(t * 2.4);
  g.translate(0, -48 + Math.sin(t * 3) * 4 - 10 * load + 10 * strike);
  g.rotate(0.058 * sway + 0.05 * face * run);
  glow(0, -28, 75, glint, 0.24 + 0.17 * load);
  at(0, -30, (azure ? 1 : -1) * motor * 0.16, 1, 1, () => {
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      const y = -39 - load * 7;
      p(i % 2 ? glint : gold, [0, y], [2, y - 5], [0, y - 12 - (i % 2) * 5], [-2, y - 5]);
    }
  });
  for (const d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      const edge = 43 + Math.sin(t * 3 + d) * 7 + 6 * load + run * 5 * d * face;
      cut(drape, [0, -16], [25, -29], [edge, 36], [17, 30], [0, 46]);
      p('#12142d77', [20, -12], [edge - 1, 34], [17, 27]);
      l(gold, 3, [28, -13], [edge - 5, 31], [19, 24], [1, 40]);
      const sweep = azure ? load * 0.56 : load * 0.42;
      at(20, -15, -0.22 - sweep + 0.23 * strike + 0.11 * Math.sin(t * 3 + d), 1, 1, () => {
        const hand = [34 + 9 * strike + 4 * d * accent * strike, 10 - 23 * load + 6 * Math.sin(t * 3 + d)];
        arm([3, 0], [19, 10], hand, 12, '#294269', glint);
        cut('#476683', [-14, -5], [-4, -17], [12, -21], [24, 0], [16, 14], [-5, 10]);
        p(gold, [-12, -5], [-3, -14], [12, -17], [20, -8]);
        lens(10, -4, 4, glint);
        if (azure) {
          chime(...hand, 0.79, 0.53 * Math.sin(motor) + load - 0.74 * strike, strike);
        } else
          at(...hand, 0.37 + 0.12 * sway - 0.3 * load + 0.3 * strike, 0.95, 0.95, () => {
            l(ink, 7, [0, -27], [0, 35]);
            l(gold, 4, [0, -27], [0, 35]);
            cut('#ac73ec', [-10, -25], [-1, -47], [10, -24], [0, -17]);
            lens(0, -29, 6 + load * 2, glint);
            ripple(0, -29, 12, strike, glint);
            round(0, 0, 6, bronze);
          });
      });
    });
  g.save();
  g.rotate(0.095 * Math.sin(t * 2) + 0.12 * accent * strike - 0.1 * hurt);
  cut('#304665', [-23, -28], [-14, -52], [0, -74], [18, -51], [24, -27], [2, -10]);
  cut(drape, [-19, -39], [-11, -50], [0, -67], [15, -48], [17, -32], [4, -22]);
  cut(ink, [-13, -39], [0, -54], [14, -37], [0, -20]);
  if (azure) {
    for (const d of [-1, 1])
      at(0, 0, 0, d, 1, () => {
        cut('#518b9c', [16, -41], [29, -61], [33, -69], [21, -63], [12, -50]);
        l('#bbfff9', 2, [17, -52], [25, -61]);
      });
    cut(gold, [-12, -49], [0, -66], [12, -49], [0, -54]);
  } else {
    cut('#804c9b', [-7, -57], [-4, -68], [0, -86], [6, -67], [8, -56], [0, -47]);
    lens(0, -61, 4, glint);
  }
  lens(-5, -36, 4, glint);
  lens(5, -36, 4, glint);
  g.restore();
  cut(gold, [-20, -16], [0, -8], [20, -16], [0, 14]);
  lens(0, 0, 6 + 2 * load, glint);
  ripple(0, 0, 11, strike, glint);
}
function orren(e, t, { age, load, strike, rebound, count, hurt, run, face, turn, motor }) {
  const hard = e.hp < e.max * 0.48,
    c = hard ? '#ff6459' : '#57faed';
  const second = turn === 1 && count > 0;
  const peal = turn === 1 ? strike : 0;
  const drop = turn === 2 ? strike : 0;
  const broad = turn === 0 ? load : 0;
  g.translate(0, -56 + Math.sin(t * 2.6) * 4 - 8 * load + 9 * strike - 4 * rebound);
  g.rotate(0.04 * Math.sin(t * 2) + face * run * 0.055 + 0.04 * (second ? 1 : -1) * peal);
  // Eight arms have a fixed shoulder, a muscular arch and a curling tip. Lay down both outlines along
  // the same spine so that the suckers and luminous barbs travel with the underside.
  for (let j = 7; j >= 0; j--) {
    const d = j % 2 ? 1 : -1,
      u = j >> 1;
    const beat = turn === 0 ? Math.max(0, 1 - Math.abs(age - 1 - 0.06 * j) * 6) : 0;
    at(d * (7 + u * 6), 6, 0, d, 1, () => {
      const phase = t * 2.5 + j * 1.61;
      const rise = 20 + 4 * Math.sin(phase) + 14 * load + 17 * beat + 8 * peal;
      const spread = 40 + 14 * u + 8 * Math.sin(phase + 0.9) + 6 * broad;
      const back = [],
        front = [],
        pads = [];
      for (let n = 0; n <= 15; n++) {
        const k = n / 15;
        const w = 12.4 - 10.5 * k;
        const curl = k * k * k;
        const x = spread * k - 10 * curl * Math.sin(phase + u) + run * 5 * Math.sin(motor + j) * k;
        const y = 11 + (58 - u * 9) * Math.sin(k * 1.71) - rise * curl + 8 * Math.sin(phase - k * 6) * k + 5 * k * strike;
        const a = 0.9 - 0.8 * k - 0.74 * curl;
        const dx = w * Math.sin(a),
          dy = w * Math.cos(a);
        back.push([x + dx, y - dy]);
        front.push([x - dx, y + dy]);
        if (n % 2 === 0 && n > 1) pads.push([x - dx * 0.5, y + dy * 0.56, w * 0.29, a]);
      }
      cut(u % 2 ? '#235563' : '#286d76', ...back, ...front.reverse());
      l('#64bdb6', 1.9, ...back.slice(4, 14));
      for (const [x, y, w, a] of pads) o(x, y, w, w * 0.72, c, a);
      if (beat > 0) glow(...back[15], 22, c, beat);
    });
  }
  glow(0, -46, 140, c, 0.38);
  cut('#622946', [-37, -41], [-51, 38], [-20, 27], [0, 44], [19, 32], [47, 44], [33, -39]);
  l(gold, 4, [-38, 28], [-22, 20], [0, 36], [18, 24], [39, 33]);
  for (let d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      const emphasis = d > 0 ? (second ? 0.29 : 0.72) : turn === 2 ? 0.88 : 0.42;
      at(34, -34, -load * emphasis + 0.13 * Math.sin(t * 2 + d) + 0.18 * strike, 1, 1, () => {
        const hand = [47 + 9 * strike, 20 - 6 * load + 3 * Math.sin(t * 3 + d)];
        arm([19, 0], [32, 18], hand, 20, '#224269', '#6acac5');
        cut('#2b4162', [-16, -9], [31, -21], [56, 14], [12, 27], [-10, 13]);
        p(gold, [-14, -8], [30, -19], [49, 9], [22, -4]);
        l('#74bebe', 4, [6, -4], [16, -2], [25, 12], [47, 6]);
        lens(28, 2, 6, c);
        if (d === 1) {
          chime(...hand, 1.32, -0.32 + 0.34 * Math.sin(t * 4) + load * 0.83 - 0.66 * peal, strike, c);
        } else {
          at(...hand, 0.18 * Math.sin(t * 2.4) - 0.41 * load + 0.56 * drop + 0.19 * strike, 1, 1, () => {
            l(ink, 13, [0, -74], [0, 47]);
            l('#78a4a7', 7, [0, -74], [0, 47]);
            round(0, -73, 14, ink, gold, 5);
            lens(0, -73, 7 + load * 2, c);
            round(0, 0, 11, bronze);
            l(gold, 4, [-7, -4], [6, -4]);
            ripple(0, 31, 29, drop, c);
            l('#9cb9b1', 7, [-21, -45], [21, -45]);
            cut(
              '#a9d3be',
              [-37, 8],
              [-13, 20],
              [-24, 23],
              [0, 37],
              [19, 21],
              [11, 17],
              [38, 7],
              [27, 36],
              [23, 31],
              [0, 54],
              [-24, 36],
              [-33, 40],
            );
          });
        }
      });
    });
  round(0, -7, 31, '#183345', gold, 3);
  for (let n = 0; n < 7; n++) {
    g.save();
    g.translate(0, -7);
    g.rotate(t * 0.6 + (n * tau) / 7);
    p('#528e92', [-3, -24], [0, -13], [4, -24]);
    g.restore();
  }
  lens(0, -7, 13, c);
  g.translate(0, 3 * strike - 3 * load);
  g.rotate(0.044 * Math.sin(t * 2.3) - 0.16 * hurt);
  for (const d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      // Coral antlers sway independently of the crown.
      at(25, -77, 0.12 * Math.sin(t * 2 + d) + 0.19 * strike, 1, 1, () => {
        l(ink, 9, [0, 0], [24, -1], [29, -11], [26, -24]);
        l(hard ? '#ef6343' : '#ac4973', 6, [0, 0], [24, -1], [29, -11], [26, -24]);
        l(hard ? '#ffad6d' : '#ed8395', 4, [28, -8], [37, -13], [39, -20]);
        lens(26, -24, 3 + load, c);
      });
    });
  cut('#112034', [-38, -51], [-27, -89], [0, -101], [30, -75], [41, -50], [0, -22]);
  cut('#447684', [-35, -62], [-25, -85], [0, -102], [29, -74], [38, -60], [-1, -68]);
  cut(
    bronze,
    [-30, -83],
    [-45, -115],
    [-20, -96],
    [-13, -119],
    [0, -103],
    [15, -127],
    [20, -90],
    [44, -112],
    [33, -77],
    [2, -84],
  );
  l(bright, 4, [-27, -84], [0, -91], [31, -80]);
  lens(0, -91, 8, c);
  for (let d of [-1, 1]) {
    lens(d * 13, -54, 6, c);
    for (let j = 1; j <= 3; j++) l('#6ba8a5', 5, [d * j * 6, -43], [d * (j * 9 + Math.sin(t * 5 + j) * 3), -23 - j * 3]);
  }
  ripple(0, -7, 32, peal, c);
}
const burrow = [tallow, moth, kestrel],
  deepSea = [diver, herald, orren];
const sculpture = new Map([
  [tallow, ['wickthief', 1.39, 0.21]],
  [moth, ['silkwing', 1.59, 0]],
  [kestrel, ['brassKestrel', 1.76, 0.22]],
  [fox, ['brassFox', 1.29, 0.28]],
  [owl, ['clockOwl', 1.92, 0]],
  [diver, ['brassDiver', 1.37, 0.17]],
  [herald, ['splitChime', 1.53, 0]],
  [orren, ['tideKeeper', 1.98, 0]],
]);
// Keep fast i-frame, vault and recoil cues on the main clock, even between mesh deliveries.
function consecrated(e, paint, pose) {
  const [id, scale, yaw] = sculpture.get(paint);
  const { t, face, step, run, load, strike, hurt, motor, drive, turn, rebound } = pose;
  const dark = paint === moth ? e.twin === 1 : paint === herald ? !e.seed : paint === diver ? !!(e.seed % 2) : false;
  const seaborne = paint === diver || paint === herald || paint === orren;
  const rage = e.hp < e.max * 0.48;
  const hue =
    paint === moth && dark ? '#f995ff' : paint === orren && rage ? '#ff7357' : paint === owl || seaborne ? '#69e9e0' : '#ffbe53';
  const cast = pose.air + load;
  const bob = paint === moth || paint === owl || paint === herald || paint === kestrel;
  g.save();
  g.translate((strike * 3 - load * 2) * (yaw ? 1 : face), Math.sin(t * 3.41) * (bob ? 2.8 : 1.1) + strike * 3.7 - rebound * 1.6);
  g.rotate(
    0.022 * Math.sin(t * 2.9 + 1.8) + 0.028 * run * Math.sin(step) + 0.053 * strike * (pose.accent || face) - load * 0.029,
  );
  const ok = drawSovereign(g, e, id, {
    ...pose,
    scale,
    face: -yaw - 0.088 * Math.sin(t * 1.83) + load * 0.105 - 0.15 * strike,
    elev: 0.276,
    step: Math.sin(step) * run,
    lift: Math.cos(step) * run,
    wind: load,
    flinch: hurt,
    action: turn,
    phase: dark ? 1 : 0,
    dark: dark ? 1 : 0,
    rage: rage ? 1 : 0,
    ground: bob ? 0.21 : 0.37,
    key: 1.17,
  });
  g.restore();
  if (!ok) return false;
  const z = paint === diver ? 74 : paint === tallow ? 77 : paint === fox ? 54 : paint === orren ? 118 : 97;
  // Escaping dust, soot, motes and rising bubbles have no hit areas.
  const intensity = 0.5 + 0.25 * Math.sin(4 * t) + 0.23 * drive;
  g.save();
  for (let j = 0; j < (paint === diver ? 3 : 8); j++) {
    const v = (t * (0.45 + 0.09 * (j % 3)) + j * 0.381) % 1;
    const x = (j % 2 ? 1 : -1) * (e.r * 0.65 + v * (e.r * 0.8 + 18 * cast) + 4 * Math.sin(j + 6 * v));
    const y = -z * 0.35 - v * z * (paint === orren ? 1.28 : 1.1);
    g.globalAlpha = Math.max(0, 0.38 + intensity * 0.42) * Math.sin(v * Math.PI);
    if (seaborne) {
      g.strokeStyle = hue;
      g.lineWidth = 0.9;
      g.beginPath();
      g.arc(x, y, 1.2 + 2.6 * v, 0, tau);
      g.stroke();
    } else o(x, y, 1 + drive, 2.5, hue);
  }
  g.restore();
  if (drive > 0.01) {
    glow(0, -z, 38 + 24 * load, hue, Math.min(0.35, drive * 0.26));
    if (strike > 0.02) ripple(0, 0, e.r * 0.78, strike, hue);
  }
  return true;
}
function rig(e, paint, top, scale = 1) {
  const pose = vaultPose(e, state.time);
  const { t, face, air, strike, drive, hurt } = pose;
  const lift = paint === tallow ? air * 58 : 0;
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  const contact = 1 - air * 0.38 + strike * 0.08;
  o(0, 2, e.r * 1.43 * contact, e.r * 0.51 * contact, '#06082087');
  g.save();
  const flip = paint !== moth && paint !== owl && paint !== herald && paint !== orren && face < 0;
  g.scale(flip ? -scale : scale, scale);
  g.translate(-5 * hurt, -lift);
  g.rotate(-0.105 * hurt);
  if (!consecrated(e, paint, pose)) paint(e, t, pose);
  g.restore();
  if (e.hit > 0) glow(0, -top * 0.42 - lift, e.r * 1.8, '#fff', 0.5);
  top += lift;
  const w = Math.max(47, e.r * 2);
  g.fillStyle = ink;
  g.fillRect(-w * 0.5 - 2, -top, w + 4, 8);
  g.fillStyle = drive > 0.06 ? '#ffd879' : '#ed554f';
  g.fillRect(-w * 0.5, -top + 2, w * Math.max(0, e.hp / e.max), 4);
  g.restore();
}
export function drawLanternling(e) {
  rig(e, burrow[e.role], [151, 162, 192][e.role], e.role === 1 ? 0.89 : 1);
}
export function drawBellGuard(e) {
  rig(e, deepSea[e.role], [120, 162, 226][e.role], [0.9, 1, 1.04][e.role]);
}
export function clockmaker(e) {
  rig(e, e.index ? owl : fox, e.index ? 213 : 128, 1.03);
}
