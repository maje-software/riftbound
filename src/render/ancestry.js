// Ancestry portraits and field models share the same face, hair and expression under every hood.
import { enclosed, templeClip } from './headTurn.js';
import { insignia, houses } from './insignia.js';
import { paintRelic } from './relicArt.js';
import { outline } from './outlines.js';

const ink = '#171125',
  cream = '#fff2d3',
  gold = '#ffdf87';
export const bodies = {
  human: [1, 1],
  sylvan: [0.89, 1.09],
  dreadborn: [1.095, 1.06],
  stonekin: [1.22, 0.85],
  tidekin: [0.94, 1.035],
};
function path(g, d, fill, edge = ink, width = 1.1) {
  const shape = outline(d);
  g.fillStyle = fill;
  g.fill(shape);
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke(shape);
  }
  return shape;
}
const profiles = {
  human: [
    'M-14 -4Q-13 -15 0 -14Q14 -14 14 -5L13 6 7 13Q0 15 -8 12L-13 6Z',
    'M-13 -4Q-12 -15 0 -14Q13 -14 13 -4L12 4Q10 10 1 13Q-2 14 -9 8Q-13 5 -13 -4Z',
  ],
  sylvan: [
    'M-13 -5Q-9 -15 0 -14Q11 -14 13 -5L11 5 6 12 2 14 -5 13 -11 7Z',
    'M-12 -6Q-7 -15 2 -14Q12 -13 12 -5L11 4Q10 9 1 14Q-7 11 -11 5Z',
  ],
  dreadborn: [
    'M-14 -5L-8 -12 7 -14 14 -7 14 3 10 10 5 14 -5 14 -13 7Z',
    'M-13 -4L-9 -12 0 -14 9 -12 13 -6 12 3Q11 8 1 14L-6 11 -12 5Z',
  ],
  stonekin: [
    'M-15 -6L-9 -13 10 -13 15 -6 15 7 10 12 -8 13 -15 8Z',
    'M-14 -5L-9 -12 4 -14 12 -10 14 -4 13 5 7 11 1 13 -6 12 -13 6Z',
  ],
  tidekin: [
    'M-14 -3Q-12 -14 0 -14Q13 -14 14 -3L13 4 9 10Q2 15 -6 12L-13 6Z',
    'M-13 -3Q-11 -14 0 -14Q12 -14 13 -3Q14 8 1 13Q-12 11 -13 -3Z',
  ],
};
function ear(g, b, v, s) {
  const { p, oval, ramp, jewel } = b,
    { race, skin, hair, eye, t, fem } = v;
  const side = v.side;
  if (s === 1 && side > 0.91) return;
  g.save();
  if (s < 0) {
    g.translate((race === 'human' ? 6 : 4.9) * side * side - 0.75 * side, side * 0.8);
    g.scale(1 - side * 0.1, 1 - side * 0.12);
  } else g.scale(1 - side * 0.89, 1);
  g.scale(s, 1);
  const flick = Math.sin(t * 2.7 + s) * 0.9;
  if (race === 'human') {
    oval(12, 1, 3.8, 4.7, ink);
    oval(12, 1, 2.8, 3.6, skin);
    oval(12.6, 1, 1.5, 2.15, '#742a5077');
    if (fem || s < 0) {
      oval(13, 5, 1.4, 1.45, ink);
      oval(13, 5, 1, 1, gold);
      if (fem) jewel(13.2 + flick, 8, 1.55, eye);
    }
  } else if (race === 'sylvan') {
    g.rotate(fem ? -0.18 : 0.07);
    g.rotate(flick * 0.032);
    path(g, 'M8 -4Q18 -5 29 -15Q22 2 11 5Z', ramp(11, 2, 13, -10, skin, skin, '#fcdd93'));
    p('#632a4694', [11, 0, 16, -3, 25, -11 + flick, 19, -1, 11, 3], null);
    p(gold, [18, -6, 20, -7, 21, -1, 19, 1], ink, 0.65);
    oval(19, 1.9, 1.1, 2.35, gold);
    jewel(19, 2, 1.75, eye);
    if (fem) jewel(19 + flick, 6, 1.35, gold);
  } else if (race === 'dreadborn') {
    p(ramp(11, -4, 9, 4, skin, '#802342'), fem ? [9, -3, 20, -8, 18, 0, 10, 4] : [10, -4, 22, -4, 17, 3, 10, 5]);
    jewel(16, 2, 1.85, gold);
  } else if (race === 'tidekin') {
    g.rotate(flick * 0.052 - (fem ? 0.14 : 0));
    path(g, 'M9 -3Q19 -6 25 -14Q22 -4 29 -1Q22 -1 24 9Q16 5 12 8Z', ramp(11, -3, 13, 10, hair, skin, eye));
    path(g, 'M12 1Q21 -4 24 -12Q21 -4 19 -2L27 -1L19 1L23 8Q17 2 12 3Z', '#ffffff86', null);
    path(g, 'M14 0L22 -5L18 -1L25 -1L18 1L21 5Z', '#17285060', null);
    oval(19, -3, 1, 1, cream);
    oval(17, -4, 0.65, 0.65, cream);
    jewel(15, 5, 1.8, gold);
    if (fem) jewel(15 + flick, 10, 1.4, eye);
  } else if (race === 'stonekin') {
    p(ramp(10, -5, 3, 10, '#f0ded2', skin, ink), [11, -4, 17, -6, 18, 2, 15, 6, 11, 5]);
    p('#ffffff50', [12, 0, 15, -3, 17, 1, 14, 3], null);
    jewel(16, 2, 2, eye);
  }
  g.restore();
}
// The lid aperture, iris and brows are independent so a gaze can track without
// sliding outside the face. Each ancestry retains its profile during blinks.
const eyeShapes = {
  human: ['M-4 -1Q-1 -3 4 -2Q4 3 .5 3Q-3 3 -4 -1Z', 'M-4 1Q-4 -3 3.8 -3Q5 2.7 .4 3.5Q-3 3.6 -4 1Z'],
  sylvan: ['M-4 0Q-2 -2 4.7 -3Q3.5 2 .5 2.5Q-3 3 -4 0Z', 'M-4 .7Q-3 -2 5 -4Q4 2.6 .3 3Q-3 3 -4 .7Z'],
  dreadborn: ['M-4 -.6L4.5 -3.2L3.6 .7L1 2.5Q-2 3 -4 -.6Z', 'M-4 0Q-2 -2 4.6 -4Q4 3 -.1 3Q-3 3 -4 0Z'],
  stonekin: ['M-4 -.65L4 -1.5L3.5 1L1 2.5L-2 2Z', 'M-4 0Q-2 -3 4 -2.7Q4 3 .5 3.1Q-3 3 -4 0Z'],
  tidekin: ['M-4 -.5Q-1 -3.8 4 -2.2Q5 3 0 3.3Q-3.8 3 -4 -.5Z', 'M-4 0Q-2 -4 4 -3.5Q5.1 3.5 .4 3.9Q-3.6 3.7 -4 0Z'],
};
function gaze(g, b, v, s) {
  const { fem, eye, turn, hair, t, race, rig } = v,
    { p, oval, ramp } = b;
  const solid = race === 'stonekin',
    born = race === 'dreadborn',
    sea = race === 'tidekin',
    elf = race === 'sylvan';
  const phase = v.a.posedForPortrait ? 0 : turn * 0.18 + v.cut * 0.37 + v.mark * 0.69;
  const tick = (t + phase) % 4.66;
  const blink =
    rig.hit > 0.32 ? 0.09 : v.swing > 0 || v.a.portraitStill ? 1 : 1 - Math.max(0, 1 - Math.abs(tick - 3.61) / 0.087);
  g.save();
  g.translate(solid ? 6.08 : sea ? 5.73 : 5.45, 0.48);
  g.scale((sea ? 1.06 : 1) * (1 - s * turn * 0.075), 1);
  const shape = (eyeShapes[race] || eyeShapes.human)[+fem];
  g.save();
  g.translate(0, (1 - blink) * 0.7);
  g.scale(1, Math.max(0.08, blink) * (1 - 0.09 * rig.focus));
  const mask = path(g, shape, born ? '#402036' : sea ? '#d3fff4' : cream, ink, 1.04);
  g.save();
  g.clip(mask);
  const x = s * (turn * (0.7 + 0.77 * rig.focus) + rig.look * 1.45) - 0.18;
  g.translate(x, 0.74 * rig.focus * Math.sin(rig.face));
  const w = solid && !fem ? 2.35 : sea ? 3.12 : 2.85;
  oval(0, 0, w, 3.88, born ? eye : ink);
  oval(0, 0.26, w - 0.45, 3.25, ramp(0, -2, 0, 5.6, ink, eye, eye, '#fffbc7'));
  if (solid) p(ink, [0, -2.7, 1.53, 0, 0, 2.21, -1.55, 0], null);
  else oval(0, -0.52, born ? 0.79 : elf ? 1.11 : sea ? 1.76 : 1.43, 2.27, ink);
  path(g, 'M-6 -5L6 -5L6 -1Q0 -2 -6 .8Z', '#1e092d4a', null);
  oval(-s * 0.96, -0.92, fem ? 0.93 : 0.74, 0.81, '#fffbea');
  oval(s * 0.81, 1.57, 0.49, 0.41, '#fff9d3');
  g.restore();
  path(
    g,
    fem
      ? 'M-4 1Q-3.3 -4 4 -4L5.8 -5L4.5 -3L6 -3L4 -1.3Q2 -3.5 -4 1Z'
      : solid
        ? 'M-4 -2L5 -2L4 -.9L-4 -.3Z'
        : 'M-4 -.6Q-2 -2 4 -3L5 -3.7L4 -2Q-1 -1.9 -4 .2Z',
    ink,
    null,
  );
  g.restore();
  const lift = (s < 0 ? 1 : 0) * (v.swing ? 0 : 0.55) + Math.sin(t * 2 + s) * 0.15;
  g.translate(0, v.swing * 0.81 - lift);
  if (fem) path(g, born ? 'M-4 -2Q-1 -6 5 -7L0 -5L-4 -1Z' : 'M-4 -3.2Q-1 -7 4 -5Q0 -5 -4 -2.5Z', ink, null);
  else {
    path(
      g,
      solid ? 'M-5 -1L-5 -4L1 -5L6 -4L4 -2Z' : 'M-4 -1.6L-4.6 -3.7Q1 -6 5 -5L3 -4L5 -3.4Q1 -4 -4 -1.6Z',
      hair,
      ink,
      0.73,
    );
    p('#fff2bc76', [-3.7, -3.5, 1, -4.7, 3, -4.5, -2.7, -3], null);
  }
  g.restore();
}
// The mouth turns round the chin. The far eye runs out of visible cheek before the near eye.
function expression(g, b, v, nose, far, near) {
  const { p, oval, ramp, jewel } = b,
    { fem, race, eye, mark, hair } = v;
  const stone = race === 'stonekin',
    born = race === 'dreadborn';
  g.save();
  g.translate(nose * (0.5 - 0.13 * v.side), 0.2);
  g.scale(1 - nose * 0.026, 1);
  const shortBeard = !fem && ((race === 'human' && [0, 3].includes(v.cut)) || (born && v.cut === 2));
  if (shortBeard) {
    path(g, 'M-13 -3L-10 -2Q-9 6 -2 7L4 7Q12 5 12 -2L13 4L12 8L9 11L8 10L5 13L-3 14L-10 11L-13 5Z', hair, null);
    path(g, 'M-11 4L-7 8L-3 9L0 10L5 9L9 7L5 11L0 13L-7 10Z', '#2e162c58', null);
    path(g, 'M-10 6L-9 9L-6 10L-5 9Z', '#fff7e855', null);
  }
  if (stone && !fem) {
    path(
      g,
      'M-15 1L-8 5L-4 6L0 5L7 6L14 1L15 9L12 14L9 12L7 17L4 16L0 20L-5 16L-9 17L-10 13L-13 14L-15 8Z',
      ramp(-11, 4, 4, 15, hair, hair, ink),
      ink,
      0.95,
    );
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      path(g, 'M5 7L10 7L14 3L12 9L10 8L8 14Z', '#2413229a', null);
      path(g, 'M6 11L11 9L11 11L8 13Z', gold, ink, 0.64);
      g.restore();
    }
    p('#fff2de58', [-13, 5, -6, 9, -10, 9, -9, 13], null);
    p('#00000045', [4, 10, 8, 8, 6, 12, 1, 16], null);
    jewel(0, 14.4, 2.45, gold);
  }
  g.restore();
  for (const s of [-1, 1]) {
    const w = s > 0 ? far : near;
    if (w < 0.06) continue;
    g.save();
    g.translate(s > 0 ? nose * 1.05 : nose - 1.45 * v.side - 1.8 * (1 - near), 0.2);
    g.scale(s * w, 1);
    p('#51143527', [1, 1, 7, -2, 11, 1, 8, 5, 4, 4], null);
    p('#fff9c54d', [4, 3, 11, 1, 10, 3, 7, 4], null);
    if (stone) {
      p('#31194086', [9, 0, 14, -2, 11, 2, 13, 4, 8, 6, 10, 3], null);
      p(eye, [10, -1, 13, -2, 10, 2, 12, 4, 9, 3], null);
    }
    if (born) p('#7e204599', [1, -2, 12, -7, 10, 0, 5, 4], null);
    if (fem) oval(8.5, 4.1, 2.85, 1.25, '#eb51646b');
    if (mark === 1) p('#b01d37', [2, -1, 3, -3, 12, 1, 11.5, 5.2, 7, 3, 6, 7, 5, 2], null);
    if (mark === 2 || race === 'sylvan') {
      const c = mark === 2 ? cream : '#542933aa';
      for (let i = 0; i < 3; i++) oval(6.5 + 1.68 * i, 4.2 + (i % 2), 0.62, 0.62, c);
    }
    if (mark === 4 || race === 'tidekin')
      for (let i = 0; i < 2; i++)
        p(mark === 4 ? '#34263b' : '#135565', [6.5, 4 + i * 2, 11.9, 1 + i * 2, 10, 3 + i * 2, 6.8, 5 + i * 2], null);
    gaze(g, b, v, s);
    g.restore();
  }
  g.save();
  g.translate(nose, 0.2);
  g.scale(1 - 0.62 * v.side, 1);
  if (mark === 3) jewel(0, -4, 2.1, eye);
  if (!fem) {
    const w = stone ? 4 : 2.7;
    p('#5a163775', [-1, -0.4, 1, 1.8, w, 3.8, 1, 5.25, -w, 4.3], null);
    p('#ffe7a9aa', [-1, 1.6, 1.1, 1.7, 2.4, 3.7, -1.4, 3], null);
    p('#3b172d94', [-1.7, 4, 0.3, 4.65, 2.6, 3.95, 0.3, 5.4], null);
  } else {
    p('#5b193a80', [-0.45, 1.9, 1.55, 3.5, -1.1, 4.3], null);
    p('#ffe1b0ad', [-0.2, 1.9, 1, 2.9, -1.3, 2.8], null);
  }
  // The lips turn under the cheek before the bridge of the nose reaches the silhouette.
  g.translate(-5 * v.side, 0);
  g.scale(1 + 0.95 * v.side, 1);
  if (v.swing > 0.4) {
    path(g, 'M-3.2 6Q-.5 5.7 3.8 6L2 9L-2 9Z', ink, null);
    p(cream, [-2, 6.6, 2, 6.6, 1.3, 7.4, -1.5, 7.4], null);
  } else if (stone && !fem) {
    path(g, 'M-9 9Q-6 5 0 6Q6 5 9 9L5 8L3 10L0 8L-4 10L-5 8Z', ramp(0, 5, 0, 5, cream, hair, hair), ink, 0.75);
  } else if (born) {
    path(g, 'M-5 6Q-1 8 5 5Q3 10 -1 9Z', ink, null);
    if (!fem) p(cream, [-4, 6.6, -2.2, 7.3, -2.8, 9], ink, 0.32);
  } else if (race === 'sylvan') {
    path(g, 'M-3 6.1Q.3 7.9 4.4 5.7Q2.8 8.7 -.6 7.8Z', ink, null);
    p('#ffecbeaa', [-1, 8.4, 2, 8.3, 0.5, 9], null);
  } else if (fem) {
    path(g, 'M-3.7 6.6Q-.5 7.7 4.4 5.6Q1.1 10 -3.7 6.6Z', race === 'tidekin' ? '#2b4765' : '#8d334a', ink, 0.45);
    p('#ffd3a8bb', [-1.1, 8, 2, 7.5, 0.9, 8.33], null);
  } else {
    path(g, shortBeard ? 'M-4 6Q.1 7.5 5.4 5.5Q2 9 -2 8Z' : 'M-4 6Q1 7.3 5.2 5.6Q4.3 9.6 -.5 9Q-3.5 8.6 -4 6Z', ink, null);
    path(g, 'M-3 6.8Q.2 7.5 4 6.55Q1 8.3 -2 7.8Z', cream, null);
  }
  if (born) p(cream, [1.3, 6.9, 3.8, 6.4, 2.5, 9.6], ink, 0.36);
  if (race === 'human' && fem) oval(-5, 5.77, 0.4, 0.42, '#712937');
  g.restore();
}
// Each cut has its own rear silhouette as well as a distinct fringe. The swing at the free end
// trails the head by a quarter beat. Plaits and ribbons remain visible beneath helmets.
function locks(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { fem, t, run, hair, dye, cut } = v;
  const drift = Math.sin(t * 3) * 1.6 - v.rig.wind * 5 + 4 * v.rig.trailing + run * 1.45 * Math.sin(v.rig.phase - 0.54);
  const shade = ramp(-9, -18, 4, 37, hair, hair, ink);
  if (cut === 0 && v.race !== 'human') {
    // Wind-swept hair follows the local silhouette. Break the symmetry in
    // motion while keeping the visible length above the player's hands.
    for (const s of [-1, 1]) {
      g.save();
      g.translate(-5 * v.side * (s > 0 ? 2 : 0.38), 0);
      g.scale(s, 1);
      g.rotate(-s * drift * 0.022);
      if (v.race === 'sylvan') {
        path(
          g,
          fem
            ? 'M6 -12Q18 -14 15 2Q13 15 23 17Q14 19 12 10Q18 22 9 26Q11 15 5 7Z'
            : 'M5 -12Q14 -12 14 -1L18 11L14 8L13 14L8 7Z',
          shade,
        );
        path(g, fem ? 'M14 -5Q11 10 17 14Q11 12 10 4Z' : 'M11 -4L15 7L12 6Z', '#fff6c766', null);
      } else if (v.race === 'dreadborn') {
        path(g, fem ? 'M5 -11Q16 -8 15 4L20 16L16 13L16 21L8 14Z' : 'M4 -11L14 -7L16 2L20 5L15 6L17 13L8 9Z', shade);
        if (fem) {
          p(dye, [13, 7, 17, 6, 18, 10, 13, 11], ink, 0.83);
          p(gold, [15, 7, 17, 7, 16, 9], null);
        }
      } else if (v.race === 'stonekin') {
        if (fem) {
          oval(12, 5, 6.5, 8.7, ink);
          oval(12, 5, 5.7, 7.9, shade);
          path(g, 'M11 12L17 9L20 16L14 21L10 16Z', shade);
          p(gold, [11, 11, 16, 9, 18, 12, 12, 14], ink, 0.8);
          jewel(15, 16, 2, v.eye);
        } else path(g, 'M8 -12L14 -10L18 4L13 1L12 5L8 1Z', shade);
      } else if (v.race === 'tidekin') {
        path(
          g,
          fem
            ? 'M6 -7Q18 -7 17 8Q14 21 24 16Q21 25 12 20Q8 16 10 12Q8 18 5 22Z'
            : 'M5 -6L13 -4Q13 7 17 10L13 8L14 13L9 10Z',
          shade,
        );
        if (fem) path(g, 'M13 1Q12 21 20 19Q11 23 11 12Z', '#97f8f883', null);
      }
      g.restore();
    }
  }
  if (cut === 0 && fem && v.race === 'human') {
    g.save();
    g.translate(-8, -9);
    g.scale(0.91, 0.94);
    g.rotate(0.08 - drift * 0.037);
    path(g, 'M4 -5C-11 -13 -18 0 -14 11Q-10 24 -18 23Q-12 30 -7 21Q-6 31 -14 34C2 32 -4 10 1 9L3 20Q8 13 4 -5Z', shade);
    path(g, 'M-10 3Q-9 -4 -2 -5Q-13 1 -10 13L-13 8L-11 -1Z', '#fff1b840', null);
    path(g, 'M-4 7Q0 20 -9 27L-5 14L-10 16Z', '#190a2b4d', null);
    p(dye, [-9, 1, -11, -7, -4, -2, -2, -9, 1, -4, -3, 0, -3, 9, -7, 3, -10, 8], ink, 0.82);
    jewel(-5, 0.5, 2, gold);
    g.restore();
  }
  if (cut === 1 || cut === 4 || (fem && cut === 0 && v.race === 'human')) {
    for (const s of [-1, 1]) {
      g.save();
      g.translate(-5 * v.side * (s > 0 ? 2 : 0.38), 0);
      g.scale(s, 1);
      g.rotate(-s * drift * 0.019);
      const ends = cut === 4 ? (fem ? 15 : 8) : fem ? 22 : 14;
      p(shade, [6, -11, 13, -8, 15, 4, 17, ends - 2, 12, ends - 4, 10, ends, 6, 8]);
      p('#fff0bf38', [11, 1, 13, -2, 15, ends - 4, 12, ends - 7], null);
      if (cut === 1 && (fem || s < 0)) {
        const length = fem ? 5 : 4;
        for (let i = 0; i < length; i++) {
          const x = 13 + i * 0.8,
            y = 6 + 4 * i;
          g.save();
          g.translate(x, y);
          g.scale(i % 2 ? -1 : 1, 1);
          path(g, 'M-3 -3Q2 -4 4 -2Q6 1 1 5Q-5 3 -3 -3Z', hair, ink, 0.86);
          path(g, 'M-2 -2Q2 -1 2 3L-2 1Z', '#31132c70', null);
          path(g, 'M-2 -2Q2 -3 3 1L1 -1Z', '#fff2ba8c', null);
          g.restore();
        }
        jewel(13 + length * 0.8, 5 + length * 4, 2.6, gold);
      }
      g.restore();
    }
  }
  if (cut === 2) {
    if (fem) {
      g.save();
      g.translate(-3, -14);
      g.rotate(0.2 - drift * 0.03);
      path(g, 'M-3 3Q-12 -9 -19 7Q-16 4 -13 6C-12 12 -25 16 -17 28Q-11 19 -6 21Q2 22 -3 3Z', shade);
      path(g, 'M-15 21L-13 11Q-11 11 -9 6L-8 11Z', '#fff2ba66', null);
      g.restore();
    }
    const x = -2 + drift * 0.55,
      y = fem ? -18 : -17;
    oval(x, y, 9, 8, ink);
    oval(x, y, 7.8, 6.9, ramp(-10, -25, 8, 9, '#fffabf', hair, hair, ink));
    p(dye, [-9, -15, 4, -17, 5, -14, -10, -12], ink, 0.85);
    jewel(-2, -16, 1.85, gold);
  }
  if (cut === 3) {
    g.save();
    g.translate(drift * 0.28, 0);
    path(
      g,
      fem
        ? 'M-12 -8L-18 -19L-9 -17L-12 -24L-4 -21L-1 -26L4 -17L9 -20L9 -9Z'
        : 'M-11 -8L-12 -17L-7 -15L-4 -24L0 -19L5 -22L10 -11L5 -6Z',
      ramp(0, -24, 0, 15, cream, hair, hair, ink),
    );
    g.restore();
  }
}
const haircuts = [
  [
    'M-13 3L-17 -5L-14 -5L-19 -12L-11 -11L-13 -16Q-4 -15 5 -22L5 -18Q18 -16 15 -5L13 2L11 -6L8 -9L-3 -6L0 -10Q-10 -6 -10 -8L-10 -3Z',
    'M-13 7Q-19 -5 -12 -13Q-2 -21 9 -15Q16 -12 13 5L10 1L10 -6Q6 -7 5 -12Q-1 -3 -11 -4Q-13 0 -10 3Z',
  ],
  [
    'M-12 4L-15 -4L-12 -13L-6 -17L5 -16Q16 -15 14 -6L12 3L10 -5L5 -8L3 -11L1 -6L-4 -10L-11 -5Z',
    'M-13 10Q-18 0 -14 -10Q-10 -19 1 -17Q13 -18 15 -7L13 11Q10 3 11 -4Q3 -6 1 -12Q0 -6 -10 -4Q-10 5 -13 10Z',
  ],
  [
    'M-13 0L-15 -7Q-12 -16 -1 -15Q12 -16 14 -7L13 2L10 -6L6 -10L2 -7L-4 -10L-11 -6Z',
    'M-13 6Q-17 -6 -11 -12Q0 -17 10 -13Q17 -8 12 8L10 -6L3 -10Q0 -7 -7 -7L-3 -11L-10 -8Z',
  ],
  [
    'M-11 -8L-8 -13L-2 -16L6 -14L11 -8L6 -9L1 -4L-5 -10Z',
    'M-11 -7L-8 -14L-1 -17L6 -14L12 -8Q6 -10 1 -9Q0 -4 -6 -4L-3 -9Z',
  ],
  [
    'M-14 9L-17 -4L-12 -14L-1 -17L12 -13L15 -7L14 8L10 4L10 -5L7 -5L5 -9L4 -5L-2 -6L-5 -10L-5 -6L-10 -5L-11 7Z',
    'M-15 12C-21 -5 -13 -17 -2 -17Q15 -19 15 -3L13 12L10 8L10 -5L6 -4L6 -9L2 -4L-1 -5L-1 -9L-4 -5L-10 -4L-11 9Z',
  ],
];
const windSwept = {
  sylvan: [
    'M-12 2Q-18 -7 -15 -13L-12 -11Q-12 -16 -18 -20Q-4 -19 1 -15Q5 -20 13 -18Q17 -11 12 1L9 -8Q3 -9 2 -13Q0 -7 -6 -5L-4 -10L-9 -7Z',
    'M-12 8Q-18 -9 -10 -14Q1 -22 11 -15Q16 -9 12 6L9 -6Q5 -8 3 -13Q-1 -7 -10 -5L-9 4Z',
  ],
  dreadborn: [
    'M-13 1L-15 -8L-10 -10L-10 -19L-5 -15L4 -23L4 -17L12 -17L15 -6L12 2L9 -7L4 -10L0 -5L-6 -10L-10 -7Z',
    'M-12 9L-14 -10L-7 -17L3 -19L10 -16L14 -10L12 8L10 -5L5 -9L0 -6L4 -12Q0 -9 -9 -6Z',
  ],
  stonekin: [
    'M-15 1L-14 -11L-9 -15L-6 -19L-1 -16L5 -18L13 -13L15 -2L10 -7L2 -8L-3 -6L-7 -8L-10 -7Z',
    'M-14 8Q-18 -12 -9 -14Q-7 -20 2 -18Q11 -19 13 -11L14 6L10 -6L7 -6L4 -12L1 -7L-2 -11L-7 -5L-10 -4Z',
  ],
  tidekin: [
    'M-12 2L-14 -10Q-8 -22 7 -22L2 -18Q14 -21 16 -11L11 -13L13 3L9 -6Q8 -11 3 -11Q0 -6 -7 -6L-4 -10L-10 -6Z',
    'M-13 8Q-17 -11 -9 -14Q-7 -20 4 -18Q10 -17 10 -21Q12 -17 8 -16Q18 -12 12 6L9 -5Q2 -5 0 -11Q-3 -6 -10 -5L-10 2Z',
  ],
};
function fringe(g, b, v, back) {
  const { p, ramp, jewel } = b,
    { cut, hair, t, fem } = v;
  const gloss = ramp(-8, -22, 11, back ? 37 : 26, '#ffe2ac', hair, hair, ink);
  g.save();
  g.translate(0, 0.24 * Math.sin(3 * t));
  if (back) {
    if (cut === 0) {
      const style = (windSwept[v.race] || haircuts[0])[+fem];
      path(g, style, gloss);
    }
    path(
      g,
      fem
        ? 'M-14 -6Q-12 -18 3 -16Q19 -13 14 6L12 12L9 9L6 15L-1 12L-6 17L-12 12L-14 4Z'
        : 'M-14 -6L-11 -14L-1 -17L9 -14L14 -6L12 7L8 13L4 10L-2 14L-5 10L-8 12L-13 5Z',
      gloss,
    );
    path(g, 'M-12 -7Q-4 -16 8 -10Q-3 -13 -4 -9L-5 -11Z', '#ffe3ac55', null);
    path(g, 'M-13 -4Q-8 1 -5 0L-8 -5L-2 -2L-6 -8Q-2 -1 9 -6Q3 -1 0 -2L4 1L8 -1Q5 5 0 7L0 3L-5 7L-4 3L-10 2Z', '#190e334d', null);
    path(g, 'M-11 -6L-9 -3L-6 -2L-10 -1Z M-4 -7Q1 -5 6 -8L1 -5Z M7 -6L12 -8L10 -4L9 -5L7 -3Z', '#fff2cf59', null);
    path(g, 'M-11 3L-6 6L-6 10Z M-4 4L1 7L5 4L0 10Z M6 7L12 2L8 9Z', '#ecd9ac35', null);
    path(g, 'M-12 -1Q-6 10 0 8L4 3L5 10L11 6L7 12L1 10L-4 12Z', '#15062755', null);
    if (cut === 1 || cut === 2 || (fem && cut === 0)) {
      p(v.dye, [-13, -4, -1, 0, 13, -4, 12, -1, 0, 3, -12, -1], ink, 0.78);
      jewel(0, 2, 2.4, gold);
    }
  } else {
    const styles = (cut === 0 && windSwept[v.race]) || haircuts[cut];
    const fringe = path(g, styles[+fem], gloss, ink, 1.23);
    g.save();
    g.clip(fringe);
    path(
      g,
      cut === 3
        ? 'M-9 -13L1 -15L-2 -8L10 -13L2 -3L-11 2Z'
        : fem
          ? 'M-16 -8Q-12 -12 -2 -12Q-7 -8 -11 -7Q1 -9 5 -15Q8 -10 17 -7L15 11L-13 8Z'
          : 'M-19 -11L-12 -6L5 -14L1 -10L15 -12L17 10L-12 12Z',
      '#1d11315d',
      null,
    );
    path(
      g,
      cut === 4
        ? 'M-11 -12Q0 -17 9 -11L5 -12L3 -10L-5 -12Z'
        : fem
          ? 'M-9 -8Q-3 -11 1 -14Q-3 -9 -9 -8Z'
          : 'M-16 -12L-7 -14L-10 -12L2 -16L-11 -10Z',
      '#fff5c858',
      null,
    );
    g.restore();
    if (cut === 3) p('#fff5c856', [-6, -11, -1, -15, 4, -12, -1, -13], null);
    else {
      path(
        g,
        fem ? 'M-12 -7Q-9 -16 2 -15Q-4 -14 -7 -10L-7 -12L-10 -8Z' : 'M-12 -11Q-5 -12 3 -18Q0 -12 -6 -11L-4 -13L-9 -10Z',
        '#fff1c654',
        null,
      );
      path(g, 'M6 -13L10 -12L13 -9L10 -10L11 -8Z', '#fff6ce40', null);
    }
    if (fem && (cut === 0 || cut === 4) && v.race === 'human') {
      p(gold, [-14, -5, -13, -10, -9, -9, -11, -6, -9, -3], ink, 0.7);
      jewel(-11.9, -6, 1.62, v.eye);
    }
  }
  g.restore();
}
// These outlines stay visible above or beside headgear in both views.
function crown(g, b, v, helm) {
  const { p, ramp, jewel, oval } = b,
    { fem, race, skin, eye, t } = v;
  for (const s of [-1, 1]) {
    g.save();
    g.translate(-2.4 * v.side, -1.4 * v.side);
    g.scale(s * (1 - v.side * (s > 0 ? 0.32 : 0.16)), 1);
    if (race === 'dreadborn') {
      // Tall barbed horns or a heavy spiral with a broken ivory tip.
      const horn = ramp(10, -4, 9, -16, '#48203e', '#87374a', '#cb673f', '#ffe6ad');
      path(
        g,
        fem
          ? 'M10 -8Q18 -15 14 -23L21 -31Q18 -23 22 -18Q24 -9 14 -4Z'
          : 'M10 -7Q16 -23 24 -17C33 -9 24 -2 20 -7Q27 -9 22 -12Q19 -13 17 -3Z',
        horn,
        ink,
        1.23,
      );
      path(g, fem ? 'M16 -23L20 -29Q18 -22 20 -20L17 -18Z' : 'M23 -16Q30 -11 23 -7Q27 -13 21 -14Z', cream, null);
      path(g, fem ? 'M12 -8L18 -15L17 -11L15 -8Z' : 'M12 -7Q15 -16 21 -16L16 -11L17 -12L16 -9Z', '#ffe49590', null);
      p(gold, fem ? [14, -13, 21, -15, 21, -12, 14, -10] : [14, -14, 16, -16, 20, -11, 18, -8], ink, 0.64);
      if (fem) jewel(15, -8, 1.63, eye);
    } else if (race === 'stonekin') {
      // Split geodes grow low and broad on the bearded profile.
      p(
        ramp(10, -19, 0, 19, cream, skin, ink),
        fem ? [8, -8, 15, -21, 18, -10, 16, -4, 11, -4] : [8, -8, 12, -15, 20, -12, 17, -4, 12, -4],
      );
      p('#ffffff88', fem ? [9, -8, 15, -19, 14, -8] : [10, -9, 12, -14, 18, -12, 14, -10], null);
      p('#1c182c92', [12, -5, 14, -10, 17, -9, 16, -5], null);
      jewel(14, -7, 1.48, eye);
      if (fem) path(g, 'M15 4L19 6L18 13L15 10Z', ramp(16, 4, 0, 10, cream, skin, eye), ink, 0.78);
    } else if (race === 'sylvan') {
      g.rotate(Math.sin(t * 2.44 + s) * 0.045);
      const leaf = ramp(9, -7, 6, -14, '#2a5a3e', '#78b454', '#f4e891');
      path(g, fem ? 'M10 -8Q6 -18 14 -24Q13 -15 10 -8Z' : 'M9 -8L15 -16L23 -15Q17 -9 9 -8Z', leaf, ink, 0.93);
      path(g, fem ? 'M10 -8Q12 -16 20 -16Q17 -9 10 -8Z' : 'M10 -8Q15 -11 18 -9L13 -7Z', leaf, ink, 0.76);
      p('#fffaad', [10, -8, 17, -14, 14, -10], null);
      if (fem) jewel(11, -9, 1.75, gold);
    } else if (race === 'tidekin') {
      g.rotate(Math.sin(t * 3.4 + s) * 0.047);
      path(
        g,
        fem ? 'M10 -6Q11 -19 20 -22L16 -14L21 -15L15 -8Z' : 'M10 -7L16 -17L22 -13L17 -12L19 -9Z',
        ramp(10, -6, 9, -13, skin, '#3979a5', eye),
        ink,
        0.95,
      );
      p('#dcfffbaf', [12, -8, 16, -15, 15, -11, 18, -12], null);
      oval(13, -8, 1.64, 1.65, ink);
      oval(13, -8, 1.08, 1.11, cream);
    } else if (fem && helm) {
      jewel(15 + Math.sin(t * 3) * 0.4, 7, 1.83, eye);
    }
    g.restore();
  }
}
// The silhouette follows training. The material, facings and inlay follow
// the item, so changing an equipped piece is visible from either direction.
export function helmet(g, b, v) {
  const { p, oval, ramp, jewel } = b;
  const { mage, ranger, warrior, hemo, necro, stalker, fem, back, t, race, run } = v;
  const { rank, variant, base, shade, light, rim, gem, material } = v.kit.head;
  const plate = material === 'plate';
  const soft = material === 'hide' || material === 'leather';
  const sway = Math.sin(t * 3) * 0.8 - v.rig.wind * 2 + run * 1.6 * Math.sin(v.rig.phase - 0.85);
  const rich = rank >= 3,
    ornate = rank >= 4,
    relic = rank === 5;
  const band = rank < 2 ? light : rim;
  const steel = plate
    ? ramp(-10, -20, 14, 23, cream, light, base, base, shade)
    : ramp(-9, -21, 12, 25, light, base, base, shade);
  const trim = ramp(-10, -16, 14, 15, cream, band, band, shade);
  const edge = rank ? band : base;
  const visor = back ? 'M-15 -7L-9 -12L10 -12L15 -7L15 7L9 13L-2 14L-13 10Z' : null;
  if (visor) path(g, visor, ramp(-8, -11, 10, 25, base, shade, ink));
  if (warrior) {
    if (rank > 0) {
      g.save();
      g.translate(0, -17);
      g.rotate(0.08 * sway);
      const plume = rank < 2 ? base : rank < 4 ? v.dye : gem;
      const silk = ramp(-7, -10, 4, 20, cream, plume, plume, ink);
      if (rich) {
        path(
          g,
          fem
            ? 'M3 1C0 -16 -26 -17 -24 -2Q-22 6 -27 12Q-17 8 -17 2Q-17 6 -14 8Q-16 -11 -3 3Z'
            : 'M4 0Q4 -9 -10 -12L-7 -9Q-19 -14 -27 -5L-21 -6L-27 0L-16 -1L-18 2Q-7 -5 -2 3Z',
          silk,
        );
        path(g, 'M0 -4Q-7 -13 -20 -7Q-11 -9 -6 -5L-10 -8Z', '#fff1c085', null);
        if (relic) path(g, 'M-1 -5Q-8 -14 -16 -12L-12 -15L-24 -11Q-9 -21 1 -7Z', trim, ink, 0.76);
      } else path(g, 'M-3 1Q-6 -8 -14 -7L-11 -9L-19 -8Q-9 -14 3 0Z', silk);
      g.restore();
    }
    path(
      g,
      back
        ? 'M-16 7L-16 -6Q-15 -19 0 -20Q16 -19 16 -5L16 8L0 12Z'
        : fem
          ? 'M-15 7L-16 -6Q-15 -19 0 -20Q16 -19 16 -5L15 7L12 4L11 -5L1 -9L-11 -6L-11 3Z'
          : 'M-16 7L-16 -7Q-14 -20 1 -20Q16 -18 16 -5L16 7L10 5L11 -5L0 -9L-11 -5L-10 5Z',
      steel,
    );
    path(g, 'M-14 -9Q-10 -19 3 -18Q-7 -17 -9 -12L-8 -15Z', '#fffbe897', null);
    path(g, 'M5 -17Q15 -14 14 -7L8 -11L11 -11Z', '#10133057', null);
    if (rank > 0) path(g, 'M-4 -19L0 -22L4 -19L2 -10L-2 -10Z', trim, ink, 0.88);
    path(g, 'M-15 -8L-2 -13L0 -11L3 -13L15 -8L13 -5L0 -9L-14 -5Z', trim, ink, 0.83);
    if (!back) {
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        path(g, fem ? 'M11 -5L16 -6L16 0L10 9L12 0Z' : 'M11 -5L16 -5L16 4L9 10L10 5L12 2Z', steel, ink, 0.93);
        p(edge, [14, -4, 15, 0, 11, 6], null);
        if (ornate) path(g, 'M12 -6L17 -15L18 -9L21 -12L18 -5L13 -3Z', trim, ink, 0.93);
        g.restore();
      }
      path(g, variant === 1 ? 'M-4 -12L0 -16L4 -12L1 -7L0 -2L-2 -8Z' : 'M-4 -12L0 -16L4 -12L0 -6Z', trim, ink, 0.81);
    }
  } else if (ranger) {
    // Folded leather bycocket. Its longer brim turns up on one side.
    path(g, 'M-16 -4Q-10 -18 -2 -19Q8 -22 19 -19L15 -17L22 -15Q14 -13 15 -4L-2 -10Z', steel);
    if (rank > 0) {
      g.save();
      g.rotate(0.044 * sway);
      const feather = ramp(8, -10, 13, -20, shade, rank < 3 ? v.dye : gem, cream);
      path(
        g,
        rich
          ? 'M5 -12Q8 -23 17 -23L15 -25Q21 -25 26 -31Q24 -20 19 -19L22 -20Q19 -15 5 -12Z'
          : 'M6 -13Q12 -23 21 -24Q19 -16 6 -13Z',
        feather,
        ink,
        0.9,
      );
      p(cream, [5, -12, 15, -20, 20, -22, 10, -15], null);
      if (ornate) path(g, 'M6 -12Q5 -23 9 -25L9 -22L13 -30L14 -22L10 -17Z', trim, ink, 0.86);
      g.restore();
    }
    path(g, 'M-12 -11Q-1 -16 14 -14L15 -9L-12 -6Z', rank ? trim : shade, ink, 0.8);
    path(g, 'M-20 -6Q-11 -12 0 -12Q16 -6 19 -11L16 -3Q7 -4 1 -8Q-10 -4 -20 -6Z', steel);
    path(g, 'M-18 -6L-2 -11L6 -9L0 -9Z', edge, null);
    if (rank >= 2) jewel(7, -12, rich ? 2.54 : 1.83, gem);
  } else if (mage) {
    // An intentionally off-centre, floppy cap opens to a wide brim.
    path(
      g,
      rich ? 'M-15 -9Q-6 -19 -2 -28L9 -32L20 -24L9 -25Q10 -17 16 -10Z' : 'M-15 -8Q-6 -27 10 -23L18 -18Q10 -18 15 -10Z',
      steel,
    );
    if (rich) {
      path(g, 'M-1 -25L9 -31L17 -26L7 -28L4 -22Z', '#fff9c45b', null);
      oval(19, -23, 1.8, 2, ink);
      jewel(19 + sway, -20, 1.88, gem);
    }
    path(g, 'M-11 -14Q-4 -18 11 -16L14 -10L-13 -8Z', trim, ink, 0.91);
    path(g, 'M-23 -8Q-7 -14 3 -12Q16 -8 22 -10Q19 -2 10 -5L1 -8Q-16 -2 -23 -8Z', steel);
    path(g, 'M-21 -8Q-8 -13 7 -10L-3 -10Z', edge, null);
    if (ornate) path(g, 'M-8 -14L-13 -21L-6 -18L0 -23L7 -17L11 -20L8 -13Z', trim, ink, 0.95);
  } else if (hemo) {
    // Bloodward coronet. A cut garnet hangs above the wearer's brow.
    path(g, 'M-14 7L-17 -4Q-15 -18 -2 -18Q13 -19 16 -7L15 8L10 3L11 -6L3 -10Q-3 -7 -11 -5L-11 4Z', steel);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      path(g, rich ? 'M-1 -10Q5 -21 13 -24L9 -16L17 -19Q12 -10 1 -8Z' : 'M-1 -10Q6 -16 15 -14L10 -8Z', trim, ink, 0.92);
      path(g, 'M3 -10Q6 -15 12 -16L8 -12Z', base, null);
      if (rich) jewel(15 + sway * 0.4, 4, fem ? 2.1 : 1.6, gem);
      g.restore();
    }
    path(g, ornate ? 'M-5 -13L0 -26L5 -13L0 -7Z' : 'M-5 -13L0 -18L5 -13L0 -7Z', trim, ink, 0.91);
    path(g, 'M0 -18Q-6 -10 0 -9Q6 -10 0 -18Z', rank < 2 ? base : gem, ink, 0.75);
    oval(-0.75, -12, 0.68, 1.08, cream);
  } else {
    // Wraith and shadow hoods share a cowl, but differ in profile and closure.
    const hood = necro
      ? 'M-16 10L-17 -6Q-15 -20 1 -25Q18 -18 17 -4L16 10L11 4L11 -5L0 -10L-11 -5L-11 5Z'
      : fem
        ? 'M-15 10Q-22 -17 -2 -20L11 -17Q19 -10 15 10L11 3L11 -5L0 -9L-12 -5L-10 5Z'
        : 'M-16 7L-17 -6Q-14 -23 6 -20Q16 -17 17 -4L15 9L10 3L11 -5L0 -9L-11 -6L-11 4Z';
    path(g, hood, steel);
    path(g, 'M-14 -6Q-10 -17 0 -18L-5 -15L-5 -12L-9 -12Z', '#ffebce61', null);
    path(g, 'M11 -12L14 -9L14 2L12 -6L5 -13Z', '#190d304d', null);
    if (rank) path(g, 'M-13 -6L0 -13L13 -6L11 -5L0 -10L-11 -5Z', trim, ink, 0.62);
    if (necro && rank) {
      if (rich && race !== 'dreadborn')
        for (const s of [-1, 1]) {
          g.save();
          g.scale(s, 1);
          path(g, 'M9 -11Q17 -13 18 -24Q24 -11 11 -7Z', ramp(12, -8, 6, -14, shade, rim, cream), ink, 0.84);
          p(ink, [15, -13, 19, -14, 17, -12], null);
          g.restore();
        }
      path(g, 'M-5 -14Q-6 -20 0 -20Q6 -20 5 -14L3 -12L2 -9H-2L-3 -12Z', cream, ink, 0.85);
      oval(-2, -14.5, 1.54, 1.77, ink);
      oval(2, -14.5, 1.54, 1.77, ink);
      if (ornate) for (const x of [-2, 2]) oval(x, -14.5, 0.81, 0.9, gem);
      p(ink, [0, -13, 1, -11, -1, -11], null);
    }
    if (stalker && !back) {
      path(g, 'M-13 3L-5 5L0 2L6 5L13 3L10 10L2 15L-7 13Z', ramp(-5, 3, 5, 12, base, shade, ink), ink, 0.95);
      path(g, 'M-11 5L0 3L9 6L1 5L-4 8L-1 5Z', light, null);
      path(g, 'M-7 9L1 7L8 10L2 9L-3 12Z', '#72498473', null);
      if (ornate) p(rim, [-5, 8, 0, 11, 6, 8, 1, 13], null);
    }
  }
  if (ornate && stalker) {
    path(g, 'M-14 -8L-9 -15L-4 -13L0 -18L4 -13L9 -15L14 -8L5 -11L0 -8L-5 -11Z', trim, ink, 0.79);
  }
  if (ornate && necro && !hemo) {
    path(g, 'M-8 -14L-10 -21L-5 -17L-3 -21L0 -25L3 -21L5 -17L10 -21L8 -14L4 -16L0 -20L-4 -16Z', trim, ink, 0.77);
  }
  if (soft && rank >= 1)
    for (let i = 0; i < 3; i++) p(edge, [-10 + 2 * i, -10 - i, -10.5 + 2 * i, -9 - i, -11 + 2 * i, -11 - i], null);
  if (back) {
    path(g, plate ? 'M-14 1L0 5L14 1L15 6L0 10L-14 6Z' : 'M-15 -3Q0 6 15 -3L13 2L1 7L-13 3Z', trim, ink, 0.83);
    path(g, 'M-11 -3L-3 0L-6 -4L3 -1L11 -3L3 1Z', '#ffe8bf52', null);
    if (rank > 1) jewel(0, plate ? 7 : 4, rich ? 2.92 : 2.22, gem);
  }
  if (!back) {
    const { label } = v.kit.head;
    if (label === 'Star Lily Crown') {
      path(g, 'M0 -10Q-10 -11 -14 -21L-4 -17L0 -27L4 -17L14 -21Q10 -11 0 -10Z', cream, ink, 1);
      jewel(0, -15, 3, '#ffa541');
    } else if (label === 'Corvin’s Second-Best Lens') {
      oval(-9, -8, 6, 6, ink);
      oval(-9, -8, 5, 5, trim);
      jewel(-9, -8, 3.8, gem);
    } else if (label === 'Night Moth Cowl') {
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        path(g, 'M5 -11Q10 -21 23 -23L18 -13L21 -11Q14 -5 5 -11Z', trim, ink, 1);
        jewel(14, -14, 3, gem);
        g.restore();
      }
    } else if (label === 'Halo, Broken') {
      path(g, 'M-3 -24Q-28 -22 -7 -18L-6 -15Q-35 -23 -2 -27Z M3 -27Q32 -24 2 -15L5 -19Q23 -23 1 -24Z', '#ffdf7e', ink, 1);
    } else if (label === 'Riveted Sallet' || label === 'Ironcap') {
      if (label === 'Riveted Sallet') path(g, 'M-14 -10L0 -18L14 -10L0 -8Z', steel, ink, 1);
      for (const x of [-9, -5, 5, 9]) jewel(x, -13 + Math.abs(x) * 0.35, 1.5, rim);
    }
  }
  if (rank >= 2 && !ranger && !hemo && !necro) jewel(0, -13, rich ? 2.82 : 2.06, gem);
  const house = v.kit.head.house;
  if (houses[house]) {
    g.save();
    g.translate(0, -15);
    if (house === 'valedorn' || house === 'necromancer' || house === 'warrior') {
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        const horn =
          house === 'valedorn'
            ? 'M6 4L14 -1L12 -10L17 -5L23 -14L22 -5L26 -6L19 1L11 6Z'
            : house === 'necromancer'
              ? 'M7 2Q23 -1 16 -13Q32 0 11 6Z'
              : 'M6 3L6 -7L11 -4L14 -12L17 -10L16 3L11 6Z';
        path(g, horn, trim, ink, 1.3);
        jewel(13, 0, 2, gem);
        g.restore();
      }
    } else if (house === 'mage' || house === 'caelune') {
      g.rotate(0.18 * Math.sin(t * 1.4));
      path(g, 'M-21 -4Q0 -19 21 -4Q0 -13 -21 -4Z', trim, ink, 1);
      for (const x of [-21, 21]) jewel(x, -4, 2, gem);
    } else if (house === 'hemomancer') {
      path(g, 'M0 0L-17 -7L-10 -6L-10 -11L-3 -7L0 -13L3 -7L10 -11L10 -6L17 -7Z', trim, ink, 1);
    }
    if (!back) insignia(g, house, t, 0.76);
    g.restore();
  }
  if (relic) {
    const y = warrior ? -20 : mage ? -23 : -21;
    g.save();
    g.translate(0, y);
    path(g, 'M0 -9L2 -3L6 0L2 2L0 6L-2 2L-6 0L-2 -3Z', trim, ink, 0.86);
    jewel(0, 0, 2.2, gem);
    g.restore();
  }
}
export function faceArt(g, b, v, helm) {
  const { fem, race, skin, hair, back } = v;
  g.save();
  g.translate(0, fem ? -27.1 : -26.5);
  const piece = v.kit.head;
  if (piece?.design?.rear) {
    // The shell replaces the entire head. Hair, ears and facial markings stay inside it.
    enclosed(g, b, v, piece);
    g.restore();
    return;
  }
  if (v.cut !== 3 || !helm) locks(g, b, v);
  const { side, depth } = v;
  // Carry the rear hair across the cheek only after the head turns away.
  const temple = Math.min(1, Math.max(0, (0.79 - depth) / 1.35)) - 0.145 * side * side * Math.max(0, Math.min(1, 1 + depth * 2));
  const exposed = temple < 1;
  const earOver = !helm && side > 0.39;
  if (!earOver) ear(g, b, v, -1);
  ear(g, b, v, 1);
  const profile = (profiles[race] || profiles.human)[+fem];
  path(g, profile, exposed ? skin : hair, ink, 1.65);
  if (exposed) {
    path(g, profile, b.ramp(-6, -9, 9, 21, '#fff3c764', '#ffc06b0d', '#53163051'), null);
    g.save();
    g.clip(outline(profile));
    path(g, 'M-16 -8Q-9 -20 14 -13L13 -2Q10 -8 5 -6L2 -8Q-3 -4 -10 -4L-13 3Z', '#38153453', null);
    path(g, 'M-14 0Q-10 10 1 12Q10 10 12 3L15 0L11 14L-3 17L-13 10Z', '#4514334a', null);
    path(g, 'M-10 2L-6 4L-8 7L-11 4Z', '#fff5c436', null);
    g.restore();
    const nose = Math.min(fem ? 11.4 : 12, Math.max(0, 11.35 * (1 - depth)));
    const far = Math.max(0, Math.min(1, (depth - 0.12) * 1.44));
    const near = Math.min(1, Math.max(0, 0.81 + depth * 1.42));
    if (near > 0.28) expression(g, b, v, nose, far, near);
    if (side > 0.53 && depth > -0.21) {
      const x = (fem ? 12.3 : 13.6) + (race === 'stonekin' ? 1 : race === 'sylvan' ? -1 : 0);
      const tip = x + (side - 0.53) * (fem ? 1.9 : 3.2);
      b.p(skin, [x - 1.7, -0.2, x - 0.4, -0.4, tip, 3, x - 2.3, 4.6], null);
      g.beginPath();
      g.moveTo(x - 0.2, -0.4);
      g.lineTo(tip, 3);
      g.lineTo(x - 1.2, 4.1);
      g.strokeStyle = ink;
      g.lineWidth = 1.23;
      g.stroke();
      b.p('#ffe6a481', [x - 1, 1.8, tip - 0.45, 2.8, x - 1.3, 3.25], null);
    }
  }
  // In profile the nape covers the trailing cheek. Open helms need the same
  // occlusion under the brim, even when the design itself has no rear plate.
  if (exposed && !helm) {
    g.save();
    // Sweep the far bang up over the brow as the head turns, keeping the near eye clear.
    const sweep = side * side;
    g.transform(1, -0.07 * sweep, 0.18 * sweep, 1 - 0.32 * sweep, 1.25 * sweep, -5.7 * sweep);
    fringe(g, b, v, false);
    g.restore();
  }
  if (temple > 0) {
    g.save();
    if (exposed) templeClip(g, temple, side);
    if (helm) path(g, profile, hair, ink, 1.65);
    else fringe(g, b, v, true);
    g.restore();
  }
  if (piece?.design) {
    paintRelic(g, piece.design, v.t);
    if (piece.socket) b.jewel(0, -20, 2.3, piece.gem);
  } else if (helm) helmet(g, b, v);
  if (earOver) ear(g, b, v, -1);
  crown(g, b, v, helm);
  // The clasp sits on the nape. A braided cord hangs below an enclosed helmet
  // without changing the selected haircut or concealing the race silhouette.
  if (helm && back) {
    const k = v.kit.head;
    g.save();
    g.translate(0, 9);
    if (fem) {
      g.rotate(0.14 * Math.sin(v.t * 2.4) + 0.21 * v.rig.step);
      path(
        g,
        'M-4 -3Q-4 3 2 5L-3 14L3 12L0 22L7 18L6 9L5 4L4 -2Z',
        b.ramp(-4, 0, 9, 0, k.shade, v.dye, k.rim, v.dye, k.shade),
        ink,
        1,
      );
      b.p(k.rim, [-1, 4, 5, 2, 6, 5, 1, 7], ink, 0.6);
      b.jewel(1, 0, 2.3, k.gem);
    } else {
      path(g, 'M-9 -1L0 2L9 -1L7 3L0 6L-7 3Z', k.rim, ink, 0.84);
      b.p(k.shade, [-5, 1, 0, 3, 5, 1, 0, 5], null);
    }
    g.restore();
  }
  g.restore();
}
