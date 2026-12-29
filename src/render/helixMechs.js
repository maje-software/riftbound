// The Helix bestiary. Articulated armor follows replicated animation clocks, recoil and facing.
import { state } from '../core/state.js';
import { ctx as g } from './canvas.js';
import { light, linear } from './gradients.js';
import { beginFigure } from './parts.js';
import { strikeAge, strikePose, weaponFx, assembly } from './helixStrike.js';
import { orison } from './orison.js';
import {
  ink,
  metal,
  edge,
  white,
  gilt,
  gold,
  ice,
  fire,
  pink,
  jade,
  violet,
  tau,
  at,
  pair,
  piece,
  p,
  fill,
  line,
  ray,
  arc,
  dot,
  diamond,
  star,
  flare,
  joint,
  optic,
  exhaust,
  dial,
} from './helixForge.js';

const { sin, cos, PI } = Math;

// The swing reaches the target on the simulation's first impact. Follow-through outlasts the flash.
// Derive every joint from the same clock so a guest can enter the animation partway through.
function ease(u) {
  const f = Math.max(0, Math.min(1, u));
  return f * f * (3 - 2 * f);
}
function stroke(e) {
  const age = strikeAge(e);
  const swing = ease((age + 0.17) / 0.17);
  const pull = e.strike ? ease((1 + age / e.strike.delay) * 1.35) * (1 - swing) : 0;
  const drive = swing * (1 - ease((age - 0.06) / 0.52));
  const sparks = age < 0 ? 0 : 1 - ease(age / 0.34);
  return { age, pull, drive, sparks };
}

// Kestrel banks around the fuselage. The swept wings scissor forward as the guns cycle.
function kestrel({ e, t, k, face }) {
  const { pull, drive, sparks } = stroke(e);
  const boost = e.jet > 0 ? sin(PI * Math.min(1, e.jet / 0.48)) : 0;
  const bank = sin(t * 3) * (0.16 + 0.31 * boost) * (1 - pull - drive);
  at(0, -51 + sin(4 * t) * 9 - 20 * pull + 15 * drive, 0, 1, 0.81, () =>
    at(0, 0, (e.jet > 0 ? e.heading : face) - PI / 2, 1, 1, () => {
      pair((s) => {
        const sweep = sin(t * 2.4 + s) * 0.13 + pull * 0.88 - drive * 0.25 - boost * 0.45;
        at(23, -8, sweep, 1 + bank * s, 1, () => {
          piece('foil', () => {
            p('#25345d', 'M-10 -26L68 -55 117 -74 99 -44 74 -31 59 -4 -8 40Z', ink, 3);
            p(edge, 'M2 -20L68 -47 116 -73 90 -39 44 -13 35 2 8 14Z');
            fill('#cee6ee', 'M42 -24L113 -70 90 -42Z');
            p('#f6f0da', 'M-3 -18L41 -24 99 -49 66 -11 36 4 23 26 -2 38Z');
            fill('#86b1ce', 'M6 7L49 -8 97 -47 65 -12 34 4 23 24 6 35Z');
            fill('#d84149', 'M28 -22L46 -25 23 4 8 9Z');
            fill(white, 'M52 -25L95 -46 74 -31 49 -19Z');
            p(metal, 'M20 14L34 9 27 35 22 39 19 34Z');
            line(gold, 2, 'M23 19L23 30');
            line(ice, 2.5, 'M57 -19L71 -27M78 -50L100 -62');
            line(ink, 1.5, 'M16 6L39 -1M9 -10L22 -15');
            diamond(10, -1, 4, 6, gold, ink, 1.2);
          });
          light(g, 97, -60, 22, ice + '80');
          // Suspended rail guns steer independently of the folding wing spars.
          at(78, -24, -sweep + 0.23 * pull, 1, 1, () => {
            at(0, 12 + 20 * pull - 11 * drive, 0, 1, 1, () => {
              piece('kestrel-rail', () => {
                p(metal, 'M-9 -16L9 -16 8 26 4 35 -4 35 -8 26Z');
                line(ice, 3, 'M0 4L0 35');
                line(edge, 2, 'M-6 23L-6 8 M6 23L6 8');
              });
              if (pull > 0) flare(0, 36, 10 * pull, ice);
              if (sparks > 0) at(0, 35, PI, 1, 1, () => exhaust(0, 0, 1.5 * sparks, gold, t, 1));
            });
            joint(0, 0, 13, ice);
          });
        });
        exhaust(32, -52, 0.96 + boost, ice, t + s, k + drive);
        piece('jet', () => {
          p(metal, 'M14 -11L19 -53 40 -55 49 -26 39 5 20 21Z');
          p('#cde6ef', 'M18 -42L22 -74 47 -97 37 -46 32 -35Z');
          fill('#3c629e', 'M24 -53L42 -89 34 -49Z');
          p('#275381', 'M16 -13L23 -38 41 -39 49 -15 37 16 27 23Z');
          fill('#74bfe3', 'M25 -36L38 -37 46 -14 34 11 32 -17Z');
          fill(white, 'M22 -13L28 -27 30 -8 26 12Z');
          line(ice, 3, 'M22 -52L37 -53M21 -46L38 -47');
          line(ink, 2, 'M29 -22L40 -24M30 -17L41 -19');
          p(gilt, 'M9 4L38 10 11 52Z');
          fill(gold, 'M12 8L35 11 21 17Z');
        });
      });
      exhaust(0, -44, 0.86, gold, t, k);
      piece('beak', () => {
        p(metal, 'M0 -68L15 -46 14 -16 24 10 16 55 0 99 -16 55 -24 10 -14 -16 -15 -46Z', ink, 3.4);
        pair(() => {
          p('#d3e6ec', 'M0 -64L12 -45 10 -19 23 11 14 56 0 93Z', ink, 1.7);
          fill('#5c84a8', 'M4 -39L12 -33 10 -18 20 13 14 48 6 70 8 19Z');
          fill(white, 'M19 18L15 43 3 80 6 52Z');
          fill('#ee4146', 'M6 40L16 31 14 43 3 62Z');
        });
        p(
          linear(-13, -23, 13, 15, '#a8fffa', '#53e7ff', '#194684', '#161831'),
          'M0 -26Q21 -8 12 19L0 46 -12 19Q-21 -8 0 -26Z',
          ink,
          3,
        );
        fill('#ffffffbe', 'M-9 5Q-14 -4 0 -21L6 -14Z');
        line(ice, 2, 'M-10 14L0 34 10 14');
        line(ink, 3, 'M-13 8L0 13 13 8');
        diamond(0, -39, 5, 9, gold, ink);
        diamond(0, 62, 5, 14, gold, ink);
      });
      flare(0, -39, 4, ice, 1 + k);
    }),
  );
}

function foundryStack(t, k) {
  exhaust(0, -34, 0.78, fire, t, k);
  piece('stack', () => {
    p(metal, 'M-13 27L-15 -32 14 -35 16 36Z', ink, 3);
    fill('#81404b', 'M-11 -26L2 -27 4 19 -10 19Z');
    for (const y of [-35, -11, 7])
      at(0, y, 0, 1, 1, () => {
        p(gilt, 'M-18 0L-12 -5 15 -6 18 -1 18 5 -17 8Z');
        line(gold, 2, 'M-14 1L11 -1');
      });
    line(fire, 3, 'M-7 -22L-7 -13M0 -24L0 -15M7 -24L7 -15');
  });
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.95 + i * 0.25) % 1;
    diamond(14 * sin(i * 11 + f * 4), -42 - 80 * f, 2.7 * (1 - f), 6 * (1 - f), i % 2 ? gold : fire);
  }
}
function molt({ e, t, k, look, step, lift }) {
  const { pull, drive, sparks, age } = stroke(e);
  const rise = sin(t * 3) * 5 - 19 * pull + 19 * drive;
  const plant = pull + drive;
  pair((s) => {
    at(39 + step * s * 9 + 19 * plant, -19 - Math.max(0, lift * s) * 19 * (1 - plant), 0.06, 1, 1, () =>
      piece('molt-foot', () => {
        p(metal, 'M-23 -50L18 -49 30 8 15 22 -22 20 -26 5Z', ink, 4);
        p('#933433', 'M-24 -20L-16 -36 14 -32 23 -15 18 2 -21 -1Z');
        fill('#fd853e', 'M-17 -33L15 -30 17 -24 -12 -24 -20 -14Z');
        p('#58607a', 'M-22 -6L16 -5 30 6 26 15 -24 13Z');
        line(ink, 3, 'M-14 -2L-18 12M-1 -4L-1 13M13 -3L18 12');
        line(gold, 2, 'M-12 3L-6 3M2 4L9 4');
      }),
    );
  });
  at(0, -86 + rise, 0, 1, 1, () => {
    pair((s) => {
      at(46, -40, 0.24 + sin(t * 2) * 0.04, 1, 1, () => foundryStack(t + s, k));
      at(75, -23, 0.48, 0.65, 0.7, () => foundryStack(t + s * 0.7, k));
      const main = s === (e.casts % 2 ? 1 : -1);
      const x = 89 + pull * (main ? 29 : 8) + drive * 35;
      const y = 22 + sin(3 * t + s) * 10 * (1 - plant) - pull * (main ? 96 : 64) - 8 * drive;
      const elbow = x + pull * 31 + 5;
      for (const [color, width] of [
        [ink, 34],
        ['#554152', 26],
        [gilt, 8],
      ]) {
        ray(39, -20, elbow, y - 38, color, width);
        ray(elbow, y - 38, x, y, color, width);
      }
      joint(elbow, y - 38, 15, fire);
      if (sparks > 0) {
        for (let i = 0; i < 9; i++) {
          const dir = (PI * (i + 0.5)) / 9;
          const d = (age * 350 + 21) * (0.8 + 0.35 * sin(9 * i));
          star(x + d * cos(dir), y + 56 - d * sin(dir) * 0.75 + age * age * 260, 9 * sparks, i % 2 ? fire : gold, i + age * 5);
        }
        flare(x, y + 54, 23 * sparks, fire);
      }
      at(x, y, -0.13 + 1.07 * pull + 0.13 * drive, 1, 1, () => {
        piece('maul', () => {
          p(metal, 'M-26 -29L23 -32 36 10 30 40 4 58 -25 45 -35 11Z', ink, 4);
          p('#ae3c31', 'M-27 -24L17 -29 34 -4 31 22 -6 35 -32 18Z');
          fill('#f47535', 'M-26 -23L16 -27 30 -5 7 -13 -28 -9Z');
          fill('#66273a', 'M21 -12L32 -3 30 21 -4 32 -16 21 10 12Z');
          p('#34334a', 'M-32 0L34 -12 36 8 -30 21Z');
          line(gilt, 5, 'M-22 16L-16 2M-7 14L0 -1M10 10L16 -4M24 7L28 -6');
          for (let i = -1; i < 2; i++)
            at(i * 16, 38 - i * 4, -0.14, 1, 1, () => {
              p('#636277', 'M-8 -10L6 -10 8 6 3 14 -6 12Z');
              fill('#a29697', 'M-6 -8L4 -8 -5 5Z');
              line(fire, 2, 'M-4 7L4 6');
            });
          joint(17, -19, 9, gold);
        });
        if (k > 0.08) light(g, 0, 33, 53 * k, fire + 'd0');
      });
      piece('molt-shoulder', () => {
        p('#be422d', 'M25 -35L59 -51 83 -42 96 -15 61 -4 34 9Z', ink, 3);
        fill('#ff9947', 'M32 -37L58 -48 82 -40 87 -30 59 -39Z');
        line('#541f35', 4, 'M50 -23L67 -30M54 -16L72 -24');
        joint(79, -23, 6, gold);
      });
    });
    piece('kiln', () => {
      p('#492034', 'M-60 -21L-26 -55 25 -55 60 -21 54 21 32 57 -32 57 -54 21Z', ink, 4);
      pair(() => {
        p('#ab372c', 'M0 -47L32 -47 59 -19 42 -2 6 -11Z');
        fill('#ff8b39', 'M17 -43L32 -46 55 -21 36 -26Z');
        p('#713047', 'M20 32L53 8 48 37 27 56 6 49Z');
        line(fire, 4, 'M33 40L45 28');
      });
      dot(0, 16, 40, 38, metal, ink, 4);
      dot(0, 16, 36, 34, '#af4325', gilt, 3);
      dot(0, 16, 31, 30, ink);
    });
    light(g, 0, 15, 75, fire + 'a3');
    dot(0, 16, 28, 27, fire);
    at(0, 28, 0, 1, 0.95 + k * 0.16 + sin(15 * t) * 0.1, () => {
      fill('#ffba38', 'M-23 3Q-28 -9 -17 -27L-11 -13 0 -40 8 -17 19 -30 Q33 -3 12 10L-12 10Z');
      fill(white, 'M-13 5L-10 -11 -5 -4 0 -25 6 -7 13 -13 11 6Z');
    });
    at(0, -27 * pull, 0, 1, 1, () =>
      piece('grill', () => {
        line(ink, 4, 'M-20 -6L-16 40M-7 -13L-6 44M7 -13L6 44M20 -6L16 40');
        line('#8c362b', 1.4, 'M-19 -5L-15 39M-6 -13L-5 43M8 -13L7 43M21 -5L17 39');
      }),
    );
    if (pull > 0) flare(0, 22, pull * 18, gold);
    at(look * 8, -43 + 14 * drive, 0, 1, 1, () =>
      piece('molt-mask', () => {
        p('#7e3432', 'M-25 -9L-14 -24 14 -24 25 -9 19 14 0 23 -20 14Z', ink, 3);
        fill('#e26630', 'M-22 -9L-12 -21 13 -21 21 -10 10 -13 -5 -9Z');
        p(ink, 'M-23 -7L0 -3 23 -7 15 7 0 9 -15 7Z');
        line('#ff9c42', 5, 'M-16 -2L0 2 16 -2');
        line(white, 2, 'M-13 -1L0 2 13 -1');
        p(edge, 'M-13 9L0 6 13 9 5 22 -5 22Z');
        line(ink, 2, 'M-6 12L-4 17M0 11L0 18M6 12L4 17');
      }),
    );
    light(g, look * 8, -41 + 14 * drive, 35 + 20 * k, fire + '80', 0.36);
  });
}

// A sword and a folding war fan. The two helmets are halves of the same prism.
function twins({ t, k, look, e }) {
  const moon = !!e.twin,
    c = moon ? ice : pink,
    high = moon ? '#d6f6fa' : '#ffdddd',
    enamel = moon ? '#3863ad' : '#a42461';
  const { pull, drive, sparks, age } = stroke(e);
  const side = moon ? -1 : 1;
  const lean = (drive * 0.36 - pull * 0.28) * side;
  at((drive - pull) * 15 * side, -81 + sin(4 * t) * 9 - pull * 13 + drive * 7, lean, side, 1, () => {
    // Only Umbra carries the suspended crescent. Lux's rays slide out on separate rails.
    if (moon) {
      at(0, -17, 0.24 * sin(t * 2) + drive * 0.62, 1, 1, () => {
        p('#314795', 'M-86 -64 Q0 60 86 -64 C73 65 -73 65 -86 -64Z', ink, 6);
        line(ice, 4, 'M-86 -64 Q0 60 86 -64');
        for (const s of [-1, 1]) {
          const y = -74 + sin(t * 3 + s) * 8;
          diamond(86 * s, y, 7, 16, ice, ink, 3);
          star(86 * s, y, 9, white, t);
        }
      });
    } else {
      for (let i = 0; i < 12; i++) {
        at(0, -9, (i * tau) / 12 + t * 0.22 + drive * 0.55, 1, 1, () => {
          const r = 57 + (i % 2) * 9 + 18 * pull;
          diamond(0, -r, 9, 23, gilt, ink, 3);
          diamond(0, -r, 4, 19, gold);
          star(0, -r - 14, 6, white, t);
        });
      }
    }
    pair((s) => {
      at(12, 14, -0.27 + s * (0.18 + 0.58 * drive) + sin(t * 3 + s) * 0.14, 1, 1, () =>
        piece('saber-leg' + c, () => {
          p(metal, 'M-10 -8L7 -13 13 19 7 46 -3 60 -7 31Z');
          p(high, 'M-8 19L5 14 14 18 6 41 -2 53Z');
          fill(enamel, 'M5 19L11 18 4 39 -1 47Z');
          diamond(1, 20, 4, 8, c, ink, 1);
          line(c, 2, 'M-2 50L-4 62');
        }),
      );
      at(20, 4, -0.32 + 0.25 * sin(t * 4 + s) - 0.7 * drive, 1, 1, () =>
        piece('silk' + c, () => {
          p(enamel, 'M-15 7L3 -10 10 25 25 41 11 38 20 60 -9 32Z');
          fill(c, 'M1 19L5 27 14 35 9 33 15 48 7 37Z');
          line(gold, 1.5, 'M-11 13L-6 31 16 54');
        }),
      );
    });
    at(-25, -25, 0.1 * sin(t * 3) + 0.37 * k, 1, 1, () => {
      piece('crest' + c, () => {
        p(enamel, 'M14 3Q-38 0 -55 -39Q-26 -22 -4 -35L-20 -22 22 -15Z');
        fill(c, 'M0 -4Q-23 -8 -49 -33Q-23 -18 2 -23L-11 -17Z');
      });
    });
    piece('twin-shell' + c, () => {
      p(metal, 'M-16 6L-29 -24 0 -39 29 -24 16 6 23 15 0 25 -23 15Z', ink, 3);
      pair(() => {
        p(enamel, 'M6 -19L24 -39 43 -21 23 -16 12 0Z');
        fill(c, 'M17 -27L24 -36 39 -22 24 -28Z');
        p(high, 'M0 -28L24 -20 11 -4 0 10Z');
        fill(edge, 'M5 -14L20 -19 9 -5 3 1Z');
        line(gold, 2, 'M7 11L22 -4 24 10');
      });
      diamond(0, -13, 9, 15, c, ink);
      diamond(0, -13, 3, 7, white);
    });
    for (const s of [-1, 1]) {
      const x = s * (40 + 13 * pull + 33 * drive),
        y = s === 1 ? 6 - 46 * pull + 11 * drive : 12 + 8 * pull - 37 * drive;
      ray(23 * s, -17, x, y, ink, 18);
      ray(23 * s, -17, x, y, edge, 11);
      if (s === 1)
        at(x, y, 0.65 - 0.23 * sin(3 * t) - 0.71 * pull + (moon ? 0.72 : 1.57) * drive, 1, 1, () => {
          if (moon) {
            const spread = 0.3 - 0.22 * pull + 0.41 * drive;
            for (let i = -2; i <= 2; i++)
              at(0, 0, i * spread, 1, 1 - 0.08 * Math.abs(i), () =>
                piece('peacock', () => {
                  p('#305498', 'M0 -1L-13 -55 0 -91 13 -55Z');
                  fill(ice, 'M0 -9L-10 -55 0 -86Z');
                  diamond(0, -56, 6, 13, gold, ink);
                  diamond(0, -56, 3, 8, white);
                }),
              );
            if (drive > 0) arc(0, 0, 94, -PI / 2 - 2 * spread, -PI / 2 + 2 * spread, ice + 'b4', 5 * drive);
          } else {
            if (age > -0.17 && age < 0.34) {
              const sweep = age < 0 ? drive : sparks;
              for (let j = 0; j < 4; j++)
                arc(
                  0,
                  0,
                  105 - 12 * j,
                  -PI / 2 - (2.45 - j * 0.36) * sweep,
                  -PI / 2,
                  j === 0 ? white : pink + 'aa',
                  sweep * (7 - j),
                );
            }
            piece('saber', () => {
              p(gold, 'M-5 21L-5 -8 -21 -20 0 -15 23 -22 5 -8 5 21Z');
              p('#c22c61', 'M-10 -15L-11 -70 6 -111 16 -58 9 -21 0 -9Z');
              fill(pink, 'M-9 -65L5 -105 12 -58 1 -15Z');
              fill(white, 'M-9 -68L5 -106 1 -66 1 -15Z');
              diamond(0, -19, 6, 11, gold, ink);
            });
            light(g, 2, -61, 18, pink + '80', 2.7);
          }
        });
      else
        at(x, y, 1 - 1.3 * pull + 1.1 * drive, 1, 1, () => {
          p(high, 'M-4 4L11 -31 0 -56 -9 -24Z');
          fill(c, 'M0 -49L7 -29 0 -4Z');
        });
      joint(x, y, 10, c);
    }
    at(look * (moon ? -7 : 7), -42, 0.09 - 0.21 * k, 1, 1, () =>
      piece('twin-helm' + c, () => {
        p(metal, 'M0 -20L20 -5 15 13 0 23 -17 10 -20 -6Z', ink, 3);
        pair(() => {
          p(high, 'M-2 -18L14 -16 29 -33 25 -9 1 7Z');
          fill(enamel, 'M2 -11L13 -11 24 -23 19 -9 2 2Z');
          line(c, 3, 'M4 8L15 3');
          if (moon) p(gold, 'M12 -14L9 -31 18 -38 19 -24Z');
        });
        if (!moon) diamond(0, -20, 7, 20, gold, ink);
        diamond(0, -10, 6, 13, c, ink);
      }),
    );
    light(g, 0, -39, 35, c + '66', 0.47);
  });
}

const brass = () => linear(-9, 0, 10, 0, '#6b3845', '#f0af50', '#ffedac', '#b96d32', '#542341');
function cantor({ e, t, k, look }) {
  const { pull, drive, age } = stroke(e);
  const y = -82 + sin(t * 2.8) * 9 - pull * 17 + drive * 16;
  at(0, y, 0, 1, 1, () => {
    pair((s) => {
      for (let i = 0; i < 4; i++) {
        const pulse = sin(t * 5 + i * 1.6 + s);
        const h = 135 - 18 * i + pulse * 14 + pull * (8 + i * 16) - drive * 25;
        // The wind chest opens like a fan. Each pipe emits its own expanding sound wave.
        const sweep = 0.075 + i * 0.12 + pull * 0.2 * (i + 1) + 0.05 * sin(t * 2 + s);
        at(28 + i * 20, 21, sweep, 1, h / 100, () =>
          piece('pipe', () => {
            p(brass(), 'M-9 0L-9 -86 -13 -98 12 -98 9 -86 9 0Z');
            dot(0, -98, 13, 5, ink, gold, 2);
            dot(0, -97, 8, 2, violet);
            line(ink, 2, 'M-9 -84L9 -84M-9 -77L9 -77M-9 -34L9 -34');
            fill('#351943', 'M-4 -71L4 -71 4 -52 -4 -48Z');
            line(violet, 2, 'M-1 -68L-1 -55');
          }),
        );
        const u = 28 + i * 20 + sin(sweep) * h,
          v = 21 - cos(sweep) * h;
        if (pull > 0) flare(u, v, pull * 9, violet);
        const beat = (age - 0.055 * i) / 0.58;
        if (beat >= 0 && beat < 1) {
          at(u, v, sweep, 1, 1, () => {
            g.globalAlpha *= 1 - beat;
            dot(0, -beat * 83, 15 + beat * 38, 5 + beat * 12, null, '#ffe8ff', 4);
            star(0, -beat * 48, 13 * (1 - beat), violet, t);
          });
        }
      }
      // The two arms conduct the downbeat and sweep wide as the pipes collapse.
      const angle = 0.2 + 0.24 * sin(3 * t + s) - 0.92 * pull + 0.85 * drive;
      at(47, 3, angle, 1, 1, () => {
        ray(0, 0, 57, 0, ink, 13);
        ray(0, 0, 57, 0, gilt, 6);
        at(57, 0, -0.53 + 0.58 * sin(t * 2 + s) + 0.96 * pull - 0.55 * drive, 1, 1, () => {
          ray(0, 15, 0, -75, ink, 8);
          ray(0, 15, 0, -75, gold, 4);
          diamond(0, -73, 7, 18, violet, ink);
          star(0, -73, 6 + 6 * k, white, t * 3);
        });
        joint(57, 0, 10, gold);
      });
      at(65, -7, -0.24 - 0.65 * pull, 1, 1, () =>
        piece('buttress', () => {
          p('#542763', 'M-39 4L13 -26 36 -43 30 -5 16 11 10 44 -12 69 -13 23Z', ink, 3);
          p(gilt, 'M-21 1L35 -42 23 -6 -7 17Z');
          fill(gold, 'M-16 0L31 -36 18 -11Z');
          diamond(8, 12, 8, 19, violet, ink);
          diamond(8, 12, 3, 10, white);
          line(gold, 2, 'M4 37L-8 54 -9 23');
        }),
      );
      at(41, 39, PI, 0.7, 0.7, () => exhaust(0, 0, 0.63, violet, t + s, k));
    });
    at(0, -6, 0.4 * sin(0.7 * t) + 1.9 * pull - drive, 1, 1, () => {
      piece('rose-window', () => {
        dot(0, 0, 59, 59, '#2c163f', ink, 5);
        for (let i = 0; i < 12; i++) {
          g.rotate(tau / 12);
          p(i % 2 ? '#6632ab' : '#b44592', 'M0 -9Q-19 -34 0 -53Q19 -34 0 -9Z', gold, 1.5);
          diamond(0, -36, 5, 11, i % 2 ? violet : '#ffabbb');
          diamond(0, -36, 2, 5, white);
        }
      });
      dial(63, t * 0.52, gold);
    });
    piece('cantor-coat', () => {
      p(metal, 'M-39 9L0 21 39 9 33 52 0 80 -33 52Z');
      pair(() => {
        p('#70388e', 'M0 14L38 9 29 52 0 77Z');
        line(gold, 3, 'M2 66L25 49 31 23M8 49L15 43 19 30');
      });
      diamond(0, 44, 8, 17, gold, ink);
      diamond(0, 44, 4, 11, white);
    });
    at(look * 5, -12 + 4 * k, 0, 1, 1, () =>
      piece('choirmaster', () => {
        p('#f4ecda', 'M0 -48L14 -29 24 -41 23 -4 14 20 0 37 -14 20 -23 -4 -24 -41 -14 -29Z', ink, 3);
        p('#45264c', 'M-21 -27L0 -12 21 -27 14 10 0 23 -14 10Z');
        line(gold, 3, 'M-15 -8L0 -2 15 -8M-8 3L-6 11M0 5L0 16M8 3L6 11');
        diamond(0, -23, 8, 18, gold, ink);
        diamond(0, -23, 4, 9, violet);
      }),
    );
    light(g, 0, -10, 42, violet + '80');
    for (let i = 0; i < 2; i++) {
      const f = (t * 1.45 + i * 0.5) % 1;
      g.save();
      g.globalAlpha *= (1 - f) * (0.42 + 0.55 * k);
      dot(look * 5, 2, 20 + f * 75, 11 + f * 41, null, '#ffe6fb', 2);
      g.restore();
    }
  });
}

// Eight legs plant in alternating groups. Two independent links solve each knee from its foot.
function gardener({ e, t, k, look, step, lift }) {
  const { pull, drive, age } = stroke(e);
  const y = -66 + 7 * sin(3 * t) - 21 * pull + 14 * drive;
  function legs(front) {
    pair((s) => {
      for (let i = front ? 2 : 0; i < (front ? 4 : 2); i++) {
        const side = s * (i % 2 === 0 ? 1 : -1),
          stride = sin(t * 5 + i * 1.6 + s) * 0.28 + lift * side;
        const x = [103, 143, 131, 84][i] + 17 * side * step + (i === 3 ? 67 : 18) * drive;
        const foot = -55 + i * 21 - 18 * Math.max(stride, 0) - (i === 3 ? 84 : 0) * pull;
        const knee = x * 0.75 + 8 * sin(t * 3 + i) + (i === 3 ? 35 * pull : 0),
          h = y - 44 + 18 * i - 12 * stride - pull * (i === 3 ? 66 : 15);
        const a = Math.atan2(h - y, knee - 24);
        at(24, y, a, Math.hypot(h - y, knee - 24) / 60, 1, () =>
          piece('petiole', () => {
            p(metal, 'M0 -8L46 -12 63 -6 60 9 39 5 9 12Z');
            line(jade, 3, 'M4 1L35 -3 53 -3');
            line(edge, 2, 'M10 -6L41 -9');
          }),
        );
        at(knee, h, Math.atan2(knee - x, foot - h), 1, Math.hypot(x - knee, foot - h) / 100, () =>
          piece('thorn', () => {
            p('#27474e', 'M-9 4L2 -17 13 -4 10 39 0 100 -8 60Z', ink, 3);
            fill('#659786', 'M-6 11L1 -12 5 7 -4 60Z');
            fill(jade, 'M4 8L10 4 7 39 0 78Z');
            line('#b2ffd5', 2, 'M-5 18L-4 42');
          }),
        );
        joint(knee, h, 10, jade);
        light(g, x, foot, 15, jade + '77', 0.4);
      }
    });
  }
  legs(false);
  at(0, y, 0, 1, 1, () => {
    // A living canopy unfolds above the seed vault.
    for (let i = -3; i <= 3; i++) {
      const u = i * 0.46 + sin(t * 2 + i) * 0.08 + drive * i * 0.09;
      at(0, -12, u, 1, 0.86 + 0.16 * cos(i) + 0.19 * pull, () => {
        p('#164a44', 'M0 -26 Q-39 -76 0 -123 Q38 -72 0 -26Z', ink, 4);
        fill('#419649', 'M0 -35 L-16 -74 0 -120Z');
        line(jade, 2, 'M0 -40V-115M0 -66L12 -83M0 -80L-10 -92');
        diamond(0, -116, 5, 10, gold, ink, 2);
      });
    }
    // The seed vault opens on six hinge plates, then expels the seed pods.
    pair((side) => {
      for (let i = 0; i < 3; i++) {
        const bloom = pull + drive * 0.45;
        const angle = 0.18 + i * 0.39 + 0.09 * sin(t * 3 + side + i) + (i - 0.68) * bloom * 0.44;
        at(13, -21, angle, 1, 0.64 + bloom * 0.49, () => {
          piece('vault-petal', () => {
            p('#2e6e70', 'M0 0L-20 -52 -12 -87 0 -113 14 -83 21 -52Z', ink, 3);
            fill('#90d495', 'M0 -15L-15 -55 0 -107Z');
            line(jade, 3, 'M0 -10L1 -84');
            diamond(0, -75, 7, 16, gold, ink);
          });
          if (age >= 0 && age < 0.63) {
            const f = age / 0.63;
            g.globalAlpha *= 1 - f;
            ray(0, -82, 0, -82 - f * 112, jade + '9b', 5);
            diamond(0, -82 - f * 112, 10, 17, white, jade);
          }
        });
      }
    });
    piece('carapace', () => {
      dot(0, -5, 67, 53, '#153444', ink, 4);
      dot(0, -21, 54, 54, '#20424a', ink, 3);
      dot(0, -21, 46, 46, linear(-25, -61, 22, 16, '#82ffb6', '#009687', '#105669', '#171a3f'), jade, 2);
      fill('#d8ffed90', 'M-40 -28Q-26 -72 14 -59L-1 -45Q-32 -43 -40 -28Z');
      pair(() => {
        p('#3a6b6a', 'M29 8L58 -32 71 -16 62 16 37 39 14 28Z');
        fill('#b1dbc3', 'M36 8L59 -27 64 -19 56 3Z');
        line(jade, 2.4, 'M42 18L56 11 64 -5');
        dot(46, 19, 5, 5, jade, ink);
      });
    });
    at(0, -23, t * 0.37, 0.56, 0.56, () => dial(60, -t * 1.2, jade));
    for (let i = 0; i < 3; i++) {
      const a = t * 2.4 + (i * tau) / 3;
      diamond(cos(a) * 23, -22 + sin(a) * 20, 5, 10, jade, ink);
    }
    at(look * 4, 16, 0, 1, 1, () =>
      piece('seed', () => {
        p('#3a6477', 'M-43 -10L0 -24 43 -10 40 14 17 33 -17 33 -40 14Z', ink, 3);
        pair(() => {
          p('#ceeaaf', 'M15 12L35 4 31 36 11 50 18 28Z');
          fill('#65baa0', 'M21 19L32 9 28 32 17 41Z');
          dot(24, -1, 7, 7, jade, ink);
          dot(24, -1, 3, 3, white);
        });
        optic(0, 5, 14, jade);
      }),
    );
    light(g, look * 4, 21, 40 + k * 32, jade + '99');
    for (let i = 0; i < 7; i++) {
      const f = (t * 0.55 + i * 0.14) % 1;
      const x = sin(t * 1.5 + i * 9) * 49;
      const d = 2 + 3 * sin(f * PI);
      diamond(x, -31 - 72 * f, d, d, jade);
    }
  });
  legs(true);
}

function janus({ e, t, k, look }) {
  const { pull, drive, age } = stroke(e);
  const y = -87 + 10 * sin(t * 2.1) - 11 * pull;
  // Ratchet backwards, release, and complete exactly one revolution with no jump at recovery.
  const rewind = -2.2 * pull + tau * ease((age + 0.08) / 0.67);
  const open = pull + drive * 0.73;
  at(0, y, 0, 1, 1, () => {
    dial(82 + 18 * open, t * 0.4 + rewind, gold, 'gear');
    at(0, 0, -t * 0.24 - rewind, 1, 1, () =>
      piece('astrolabe', () => {
        dot(0, 0, 66, 66, '#1b1531', ink, 3);
        for (let i = 0; i < 12; i++) {
          g.rotate(tau / 12);
          line(i % 2 ? ice : gold, 2, 'M0 -64L0 -54M-4 -61L-4 -54');
        }
      }),
    );
    for (const angle of [(Math.floor(t) * PI) / 6 + 0.17 * sin(t * 6) + rewind, -t * 2.5 - rewind * 2]) {
      at(0, 0, angle, 1, 1, () => {
        p(gold, 'M0 18L-4 -52 0 -70 4 -52Z', ink, 1);
      });
    }
    pair((s) => {
      const day = s > 0,
        c = day ? gold : ice;
      const turn = rewind * s;
      const x = 78 + open * 54;
      const y = 11 + sin(3 * t + s) * 16 - 38 * pull + 17 * drive;
      if (open > 0.05) {
        const sweep = s * (pull * 2.25 + drive * 2.6);
        arc(0, 0, x, Math.min(0, sweep), Math.max(0, sweep), c + '96', 4);
        diamond(cos(sweep) * x, sin(sweep) * x, 7, 13, c, ink);
      }
      at(x, y, s * 0.2 + turn, 1, 1, () =>
        piece('balance' + c, () => {
          p(day ? '#86452d' : '#243365', 'M-12 -21L15 -51 34 -18 25 -4 9 31 -5 43 -22 11Z', ink, 3.5);
          fill(day ? gilt : '#4562aa', 'M-8 -16L14 -47 27 -17 15 -21 1 12 -14 18Z');
          line(c, 2.5, 'M-4 -15L14 -37 16 -29M-12 24L-5 33 0 21');
          diamond(7, 1, 12, 23, c, ink);
          diamond(7, 1, 6, 12, white);
        }),
      );
      at(22, 24, -0.36 + sin(2 * t + s) * 0.12, 1, 1, () =>
        piece('robes' + c, () => {
          p(metal, 'M-16 -7L12 -23 20 19 3 57 -21 19Z');
          line(c, 3, 'M-7 5L3 39 11 15');
        }),
      );
      at(
        2 + open * 36 + look * 4 * s,
        -15 + sin(2 * t + s) * 4 - pull * 15 * s,
        0.025 * s - 0.28 * pull + drive * 0.28,
        1,
        1,
        () =>
          piece('janus' + c, () => {
            p(day ? '#f9e8be' : '#393d72', 'M0 -47L22 -40 36 -19 33 -2 47 9 37 12 30 30 8 40 0 34Z', ink, 3);
            fill(day ? '#ce8350' : '#20213f', 'M3 -37L17 -29 7 2 8 28 27 22 10 36 2 33Z');
            p(ink, 'M10 -8L37 -19 28 -2 17 1Z');
            line(c, 3, 'M16 -7L30 -12');
            line(ink, 2, 'M23 15L35 16');
            p(day ? gilt : edge, 'M4 -37L25 -46 43 -56 36 -28 8 -15Z');
            line(c, 3, 'M10 -31L38 -47');
          }),
      );
    });
    at(0, 43, sin(t * 1.8) * 0.91 - pull * 1.15 + drive * 1.4, 1, 1, () => {
      ray(0, -23, 0, 27, gold, 4);
      diamond(0, 27, 10, 18, gilt, ink);
      diamond(0, 27, 6, 12, ice);
    });
    at(0, 18 - 29 * open, rewind, 1 + open * 0.4, 1 + open * 0.4, () =>
      piece('hourglass', () => {
        p('#29345d', 'M-22 -9L22 -9 8 7 20 24 -20 24 -8 7Z', gold, 3);
        fill(ice, 'M-14 -5L14 -5 0 7Z');
        fill(gold, 'M0 9L14 20 -14 20Z');
      }),
    );
    light(g, 0, 25, 34 + 26 * k, gold + '66');
  });
}

function riveter({ t, k, look, step, lift, brace, recoil }) {
  pair((s) => {
    at(12 + s * step * 4, -7 - 5 * Math.max(0, s * lift), 0, 1, 1, () =>
      piece('bolt-boot', () => {
        p(metal, 'M-8 -18L6 -17 10 2 4 7 -9 6Z');
        line(gilt, 2, 'M-5 1L6 0');
      }),
    );
    const fist = 21 + 16 * recoil,
      y = -19 + sin(6 * t + s) * 5 - 21 * brace + recoil * 9;
    ray(9, -22, fist, y, ink, 10);
    ray(9, -22, fist, y, edge, 5);
    at(fist, y, -0.28 - brace * 0.65, 1.15, 1.15, () =>
      piece('cuff', () => {
        p('#a93931', 'M-8 -10L9 -14 13 3 4 11 -9 7Z');
        line(gold, 2, 'M-5 -6L8 -9');
        joint(3, 2, 6, fire);
      }),
    );
  });
  at(0, -29 + sin(t * 5) * 3, 0, 1, 1, () => {
    piece('rivet', () => {
      p(metal, 'M-21 -3L-11 -19 11 -19 21 -3 15 12 0 19 -15 12Z');
      p(gilt, 'M-21 -2L-13 -18 0 -22 15 -17 20 -4 0 -9Z');
      line(gold, 2, 'M-14 -12L-3 -17 4 -15');
      line(fire, 2, 'M-7 10L7 10');
    });
    optic(look * 6, 0, 7, fire);
  });
}
function lance({ t, k, face }) {
  const y = -34 + sin(t * 4) * 4;
  at(0, y, 0, 1, 0.79, () =>
    at(0, 0, face - PI / 2, 1, 1, () => {
      pair(() => {
        exhaust(13, -12, 0.43, ice, t, k);
        at(6 * k, 0, 0.33 * k, 1, 1, () =>
          piece('lance-wing', () => {
            p('#395886', 'M4 -12L31 -31 23 0 8 13Z');
            fill('#e9f6ff', 'M11 -11L28 -26 23 -14 10 0Z');
            line(ice, 2, 'M16 0L24 -8');
          }),
        );
      });
      at(0, -13 * k, 0, 1, 1, () =>
        piece('lance', () => {
          p(edge, 'M-6 -4L6 -4 6 29 3 41 -4 41 -6 30Z');
          line(ink, 3, 'M0 19L0 40');
          line(ice, 2, 'M-6 31L6 31');
        }),
      );
      diamond(0, -5, 15, 22, metal, ink);
      optic(0, -2, 8, ice);
      if (k > 0.08) flare(0, 41 - 7 * k, 10 * k, ice);
    }),
  );
}
function loom({ t, k }) {
  at(0, -32 + sin(3 * t) * 5, 0, 1, 1, () => {
    dial(26, -t, jade);
    for (let i = 0; i < 3; i++)
      at(0, 0, t * 2 + (i * tau) / 3, 1, 1, () => {
        diamond(0, -24 - 16 * k, 7, 14, gold, ink);
        diamond(0, -24 - 16 * k, 4, 8, jade);
      });
    dot(0, 0, 16, 16, '#254555', ink);
    line(jade, 6, 'M-8 0L8 0M0 -8L0 8');
    light(g, 0, 0, 25 + 22 * k, jade + 'aa');
  });
}
function pylon({ t, k, e }) {
  const c = e.hp / e.max < 0.3 ? fire : ice;
  piece('pylon', () => {
    p(metal, 'M-45 -11L-30 -31 30 -31 45 -11 34 0 0 10 -34 0Z', ink, 3);
    p(edge, 'M-44 -12L-19 -37 22 -37 44 -12 0 -2Z');
    p(metal, 'M-22 -19L-13 -66 12 -66 22 -19 0 -9Z');
    pair(() => {
      p(gilt, 'M8 -21L30 -52 39 -72 39 -32 29 -11Z');
      fill(gold, 'M13 -22L36 -59 32 -36Z');
    });
    dot(0, -51, 23, 10, metal, ink);
  });
  const y = -75 + sin(t * 3) * 5;
  light(g, 0, y, 54 + k * 38, c + 'a2');
  diamond(0, y, 20, 35, metal, ink, 3);
  diamond(0, y, 16, 31, c);
  diamond(sin(t * 4) * 5, y - 4, 8, 23, white);
  dot(0, y, 31, 9, null, c + 'cc', 2);
  for (let i = 0; i < 3; i++) {
    const a = t * 2 + (i * tau) / 3;
    diamond(cos(a) * 32, y + sin(a) * 9, 4, 7, gold, ink);
  }
}

const models = [kestrel, molt, twins, cantor, gardener, janus, orison, riveter, lance, loom, pylon];
const hues = [ice, fire, pink, violet, jade, gold, pink, fire, ice, jade, ice];
export function drawMech(e) {
  const time = state.time,
    motor = e.motorAt == null ? (e.anim ?? time) : Math.max(0, time - e.motorAt),
    t = e.model === 10 ? time : motor + (e.seed || 0),
    pose = strikePose(e),
    face = pose && pose.left > -0.15 ? pose.angle : e.face || 0,
    look = cos(face);
  const flinch = Math.min(1, (e.hit || 0) * 8);
  const f = Math.min(1, Math.max(0, (e.flash || 0) / 0.65));
  const brace = pose?.brace || 0,
    recoil = pose?.recoil || 0;
  const k = pose ? Math.max(brace, 0.5 * recoil) : sin(PI * Math.sqrt(1 - f));
  const r = e.r,
    model = e.model;
  const c = model === 2 && e.twin ? ice : hues[model];
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  dot(0, 0, r * 1.29, r * 0.48, '#07061c77');
  dot(0, 0, r * 0.95, r * 0.33, '#05061789');
  light(g, 0, -1, r * 1.4, c + '40', 0.4);
  g.translate(-flinch * look * r * 0.05, -flinch * r * 0.03);
  assembly(e, c);
  g.save();
  const thrust = r * (recoil * 0.38 - brace * 0.21);
  g.translate(thrust * look, thrust * sin(face));
  if (model >= 7 && model < 10) g.scale(1.22, 1.22);
  if (model === 6 && e.motorAt != null) g.scale(1.15, 1.15);
  if (model !== 6) g.rotate((brace - recoil) * look * 0.14);
  beginFigure();
  models[model]({ e, t, k, look, face, brace, recoil, step: sin(t * 6), lift: cos(t * 6) });
  g.restore();
  weaponFx(e, pose, c, t);
  if (flinch > 0.01) light(g, 0, -r, r * 1.2 * flinch, '#ffe0cf9c');
  if (e.hp < e.max * 0.34) {
    for (let i = 0; i < 4; i++) {
      const a = (time * 2 + i * 0.25) % 1;
      star(r * (0.45 * sin(i * 7) + 0.28 * cos(a * 5)), -r * (0.8 + a), r * 0.084 * (1 - a), i % 2 ? gold : fire, a * 5);
    }
  }
  g.restore();
}
