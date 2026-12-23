// Jointed spirits of the night. Their masks, feathers and lanterns wind up in time with the shared attack warnings.
import { state } from '../core/state.js';
import { burrows } from '../world/burrows.js';
import { drawBank } from '../render/hares.js';
import { ctx as g, inView } from '../render/canvas.js';
import { art, at, circle, fade, line, shine, sat } from '../render/battlePaint.js';

const { sin, cos } = Math;
const ink = '#141427',
  bone = '#fff0ce';
const tones = { widow: '#72ead8', hart: '#98c8ff', strix: '#ff8c7e' };

export function drawBurrows() {
  for (const h of burrows) if (inView(h.x, h.y - h.z, 66)) drawBank(h);
}

function lantern(x, y, t, charge) {
  at(x, y, 0.94, 0.18 * sin(4 * t), () => {
    circle(0, -2, 4, 4, null, 0, '#d0ad71', 1);
    art('M-8 4 L0 -3 L8 4 L5 16 L0 19 L-5 16Z', '#352534', ink, 1.5);
    art('M-5 5 L5 5 L3 14 L-3 14Z', '#5be1c7');
    line('#edae65', 1.5, -7, 5, 7, 5);
    line('#edae65', 1.4, -5, 15, 5, 15);
    shine(0, 10, 18 + charge * 13, '#39ffdb9f');
    circle(0, 10, 2.3, 3 + sin(t * 9), bone);
    line('#f9df96', 1, 0, 19, 0, 24);
    circle(0, 24, 2, 3, '#da9b56', 0, ink);
  });
}

function widow(e, t, wind, snap) {
  const lift = sin(3.5 * t) * 3 + wind * 8;
  at(0, -32 - lift, 1, snap * 0.1, () => {
    // Trailing veil, sleeves and wave-embroidered mantle.
    for (const d of [-1, 1])
      at(d * -5, -6, 0.96, 0.28 * d + 0.12 * sin(t * 2), () => {
        art(
          'M-9 0 Q-27 17 -18 28 Q-12 35 -23 41 Q-7 37 -7 22 L5 36 L6 12Z',
          fade(0, 0, 0, 43, '#171632', '#366672', '#5df1d039'),
        );
      });
    art('M-9 -6 Q-28 -9 -29 16 L-36 24 Q-16 28 -5 7Z', fade(-21, 0, -28, 24, '#484569', '#27203e', '#5c9a97'), ink);
    art(
      'M-12 -3 C-16 18 -4 20 -21 30 L-9 29 L-12 37 L-1 28 L6 34 L7 26 L17 29 Q9 17 13 -4Z',
      fade(3, -5, -3, 39, '#333158', '#193955', '#40b49b', '#acf9da59'),
      ink,
    );
    art('M-6 1 C0 9 -4 16 -2 28 L4 23 L8 28 L5 17 L7 1Z', '#81ddd0');
    line('#2c7a7c', 2, -9, 7, -12, 16, -10, 19, -5, 16, -8, 11);
    at(9, 0, 1, -0.14 - 0.74 * wind + 0.33 * snap, () => {
      art('M0 -6 C8 -9 12 8 21 3 L22 11 L14 19 L13 13 L3 18 L4 9 L-3 2Z', fade(0, 0, 0, 18, '#337785', '#272941'), ink);
      line('#ac8055', 1.7, 18, 4, 17, 11, 13, 14);
      circle(21, 5, 4.6, 3.1, '#c0eadb', -0.23, ink, 1.2);
      lantern(23, 10, t, wind);
    });
    art(
      'M-18 0 Q-18 -23 -5 -30 L12 -37 L9 -31 Q22 -26 15 -4 L21 0 L4 6 L-10 3 L-17 7Z',
      fade(-11, -33, 8, 4, '#548a9e', '#29284d', '#15172d'),
      ink,
    );
    art('M-11 -11 Q-5 -31 9 -26 Q19 -22 13 -8 Q5 1 -4 -3Z', '#10142c', '#6fcabb', 1.4);
    art('M-5 -19 L3 -16 L13 -20 Q15 -10 7 -5 Q-1 -6 -5 -19Z', fade(-5, -16, 12, -10, '#7fadb4', bone, '#edce91'), ink, 1.1);
    line('#254455', 1.7, 0, -14, 4, -12);
    line('#254455', 1.6, 8, -13, 12, -16);
    for (const x of [3, 10]) {
      shine(x, -13, 5 + wind * 5, '#27ffffa2');
      circle(x, -13, 1.7, 1, '#ebfff7');
    }
    line('#cd9959', 1.5, -12, -4, -1, 2, 6, 6, 14, 0);
    art('M6 1L10 6L6 11L2 6Z', '#64ecd4', '#eec97b', 1.3);
  });
}

function antler(flip, side) {
  at(-3, -9, side, 0.08 * flip, () => {
    // Bark forks grow out of a cut gold browband.
    const wood = flip === 1 ? '#e8b779' : '#8e7993';
    for (const [c, w] of [
      [ink, 4.3],
      [wood, 2.2],
    ]) {
      line(c, w, 1, 3, -3, -7, -15, -10, -23, -22, -29, -26);
      line(c, w, -9, -9, -11, -20, -7, -26);
      line(c, w, -19, -15, -29, -16, -37, -21);
      line(c, w, -25, -16, -28, -10, -34, -8);
      line(c, w, -17, -14, -18, -24, -16, -30);
    }
    for (const [x, y] of [
      [-29, -26],
      [-7, -26],
      [-34, -8],
      [-16, -30],
    ]) {
      circle(x, y, 1.7, 2.1, '#9beafa');
    }
  });
}

function hart(e, t, wind, snap) {
  const pace = e.beat,
    gallop = e.rush > 0 ? 1 : 0;
  // Long springy hocks and hooves follow the ground even when the stag dips its antlers.
  for (const fore of [-1, 1])
    for (const side of [-1, 1]) {
      const s = sin(pace + side * 1.7) * fore,
        dx = fore * 16 + side * 4 + gallop * fore * 5;
      const knee = dx - fore * 5 + s * 5;
      const x = dx + s * (gallop ? 14 : 7),
        y = -3 - Math.max(0, fore * side * cos(pace)) * (5 + gallop * 7);
      const colour = side === 1 ? '#698ba8' : '#374464';
      line(ink, 7, dx, -23, knee, -13, x, y);
      line(colour, 4, dx, -23, knee, -13, x, y);
      line(bone, 1, knee + 1, -12, x + 1, y);
      line(ink, 5, x - 1, y, x + 3, y);
      line('#8fdaf9', 1.6, x - 1, y + 1, x + 3, y + 1);
    }
  at(0, -22 + 1.9 * cos(2 * pace), 1, wind * 0.14, () => {
    at(-21, -5, 1, 0.2 * sin(t * 7), () => {
      art('M3 4 Q-1 -5 -14 -10 L-6 -3 L-16 -5 Q-7 4 3 4Z', '#d1e9f2', ink);
    });
    art(
      'M-23 6Q-32 -3 -21 -12Q-13 -16 2 -11L16 -16L22 -9Q28 1 15 6L9 4Q4 8 -12 4Z',
      fade(-4, -14, 2, 8, '#9cc4d7', '#445277', '#23263f'),
      ink,
    );
    circle(-17, -1, 7.5, 8.4, '#566385', -0.7);
    for (let i = 0; i < 6; i++) {
      const x = -13 + i * 4;
      line('#d9e3dc', 1.4, x, -7, x - 2, -5, x, -1);
    }
    at(14, -6, 1, 0.12 + 0.8 * wind + 0.6 * gallop - 0.23 * snap, () => {
      art(
        'M-6 8L-14 3L-9 0L-16 -5L-9 -7L-12 -13L-4 -12L-8 -22L1 -20L7 -34L13 -30L9 -4L5 6Z',
        fade(0, -33, 0, 6, '#7194b4', '#242e59', '#485c87'),
        ink,
      );
      art('M7 -23L13 -20L12 -9L16 -6L11 0L9 9L1 4L5 -5Z', '#cfdfdc', ink, 1.2);
      at(9, -23, 1, -0.14 + sin(t * 4) * 0.06, () => {
        antler(-1, 0.72);
        art('M-3 -9L-16 -14Q-15 -7 -4 -4L-2 2L6 8L14 5L14 1L8 -7L4 -11Z', fade(-4, -12, 5, 6, '#e6c7a4', bone, '#ab9f9d'), ink);
        antler(1, 1);
        art('M-4 -5L7 -5L1 0Z', ink);
        circle(2, -3, 2.5, 1.4, '#76f3ff');
        circle(13, 3, 2.3, 2.3, '#212139');
        shine(1, -3, 9 + wind * 6, '#4abfffb9');
        if (wind > 0) shine(-18, -26, 36 * wind, '#72cbff65');
      });
      line('#ffc16b', 2.4, -7, -15, 3, -9, 11, -9);
      art('M3 -11L7 -5L3 1L-1 -5Z', '#9fdcff', '#1e293e');
    });
  });
}

function wing(side, beat, wind, snap) {
  g.save();
  g.scale(side, 1);
  g.rotate(0.42 * beat - 0.62 * wind + 0.57 * snap);
  art('M8 8 Q14 -25 27 -26 L52 -24 L41 -16 L46 -14 Q34 -4 19 7Z', fade(6, -20, 28, 6, '#9e546a', '#4c314d', '#1a1729'), ink);
  for (let j = 5; j >= 0; j--) {
    const len = 17 + 3 * j;
    at(12 + 1.6 * j, -2 - 3.7 * j, 1, 1.45 - 0.33 * j + 0.2 * beat, () => {
      g.scale(len / 29, 1);
      art('M-4 -3Q8 -9 29 -4L21 -1L25 0 Q12 6 -3 4Z', fade(0, -2, 28, 2, '#4b304e', '#6d445e', '#261d35'), ink, 1.25);
      art('M6 0L12 -3L21 -3L13 1L16 2L9 2Z', j % 2 ? '#d07557' : '#ffab68');
    });
  }
  art('M9 3Q9 -18 26 -24L36 -21L28 -16L24 -9L18 -7L16 1Z', fade(11, -24, 26, -3, '#e4a667', '#a44440', '#472139'), ink);
  line('#f9ca86', 1.7, 12, -9, 18, -14, 22, -19, 30, -20);
  g.restore();
}

function strix(e, t, wind, snap) {
  const beat = sin(t * 7.6);
  at(0, -31 - beat * 4 - wind * 12 + snap * 12, 1, sin(t * 3) * 0.07, () => {
    wing(-1, beat, wind, snap);
    wing(1, beat, wind, snap);
    for (const s of [-1, 1])
      at(s * 6, 12, 1, 0.36 * s + 0.2 * beat, () => {
        line(ink, 6, 0, 1, -2, 8, -2, 12);
        line('#dc9051', 3, 0, 1, -2, 8, -2, 12);
        for (const i of [-1, 1]) line('#f2d18a', 1.8, -2, 10, i * 4 - 1, 13, -1 + i * 2, 16);
      });
    art(
      'M-12 -12 Q-21 10 -9 18L-7 15L-2 22L3 17L7 21L8 15L12 17Q19 10 11 -13Z',
      fade(-8, -10, 4, 19, '#9a4c4d', '#552d49', '#33243c'),
      ink,
    );
    for (const x of [-7, 0, 7])
      at(x, 8 - Math.abs(x) * 0.3, 0.84, 0, () => {
        art('M-4 -2 Q0 -6 4 -2 L0 6Z', '#eda661', '#352038', 1.35);
      });
    at(0, -10, 1, 0.2 * cos(t * 1.82), () => {
      art(
        'M-17 -2L-21 -19L-11 -14L-14 -20L0 -15L14 -20L11 -14L21 -19L17 -2L19 2L11 9L0 13L-11 9L-19 2Z',
        fade(0, -14, 0, 15, '#a34b40', '#42243e'),
        ink,
      );
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        art('M0 -8Q8 -17 15 -9 L11 3 L6 10 L0 7Z', fade(0, -10, 4, 8, bone, '#ffbb63', '#8a4037'), ink);
        circle(7, -3, 5.9, 6.3, ink);
        shine(7, -3, 10 + 10 * wind, '#ff6a405c');
        circle(7, -3, 4, 4, '#ff6835');
        circle(7, -3, 2.4, 3.5, '#291228');
        circle(8, -4, 1.3, 1.25, bone);
        line('#4d2338', 2.8, 1, -6, 13, -11);
        g.restore();
      }
      art('M-3 0L0 -3L3 0L0 7Z', '#ffcf6d', ink);
    });
  });
}

export function drawNightCreature(e) {
  const t = state.time + e.seed,
    c = tones[e.species];
  const wind = sat(e.wind / 0.23) * (0.58 + 0.4 * cos(e.wind * 6)),
    snap = sat(e.recover / 0.52);
  at(e.x, e.y, 1, 0, () => {
    g.globalAlpha *= 0.15 + 0.85 * sat((state.time - e.born) / 0.85);
    g.lineJoin = g.lineCap = 'round';
    circle(0, 0, 26, 7, '#09091885');
    shine(0, -15, 46 + wind * 18, c + '47', 0.82);
    for (let i = 0; i < 8; i++) {
      const u = (t * 0.52 + 0.15 * i) % 1;
      circle(30 * sin(i * 1.9 + t * 0.5) + 4 * cos(t * 3), -u * 62, 1.1, 2.2, c + (u > 0.7 ? '62' : 'ac'), 0.24 * sin(t + i));
    }
    g.save();
    if (cos(e.face) < 0) g.scale(-1, 1);
    g.translate(-sat(e.hit * 6) * 4, 0);
    if (e.species === 'hart') hart(e, t, wind, snap);
    else if (e.species === 'strix') strix(e, t, wind, snap);
    else widow(e, t, wind, snap);
    g.restore();
    if (e.hit > 0) shine(0, -20, 35, '#ff827865');
    if (e.hp < e.max) {
      circle(0, 10, 24, 3, '#191729');
      line('#171726', 6, -20, 10, 20, 10);
      line(c, 3, -20, 10, -20 + (40 * e.hp) / e.max, 10);
    }
  });
}
