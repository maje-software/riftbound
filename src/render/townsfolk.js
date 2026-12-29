// Off-duty workers, lamplighters and patrols. Only ambient residents change places, so quest givers always stay available.
import { ctx as g, W, H, cam } from './canvas.js';
import { line, oval, shape } from './horses.js';
import { part, beginFigure } from './parts.js';
import { piece } from './foeRig.js';
import { pool } from './sunlight.js';
import { sunlight } from '../world/day.js';
import { terrainSmooth } from '../core/math.js';
import { state, slots } from '../core/state.js';
import { frontSettings } from '../save/settings.js';

const ink = '#231925',
  gold = '#e4ae50',
  wool = '#e5d3b8';
const seen = (x, y, r = 85) => x >= cam.x - r && x <= cam.x + W + r && y >= cam.y - r && y <= cam.y + H + r + 200;
// Dress every moving joint around the same 48-unit figure, with fixed contours cached by role.
function arm(a, b, c, cloth, skin = '#f8bd82') {
  line(ink, 8, a, b, c);
  line(cloth, 5, a, b, c);
  oval(...b, 3.2, 3.2, '#2918335c');
  oval(...c, 4, 4, ink);
  oval(...c, 2.8, 2.8, skin);
  oval(c[0] + 0.6, c[1] - 1, 1.8, 0.94, '#ffffd478');
}
function dress(role, coat) {
  const guard = role === 'guard',
    bard = role === 'lute';
  part('resident ' + role + coat, () => {
    piece('M-8 -26L6 -28 11 -21 9 -15 13 -7 4 -5 -1 -9 -5 -6 -13 -8 -10 -16 -12 -21Z', coat);
    piece('M-11 -21L-3 -17 7 -20 8 -15 2 -12 -3 -7 -12 -8 -9 -15Z', '#21132d66', 0);
    line('#ffe4aa', 1.4, [-11, -10], [-5, -8], [1, -12], [5, -7], [11, -9]);
    if (guard) {
      piece('M-9 -24L8 -24 10 -17 2 -12 -6 -14Z', '#7191ac');
      piece('M-9 -23L1 -21 8 -23 2 -14 -6 -16Z', '#a6c7d9', 0);
      piece('M1 -21L2 -14 8 -23Z', '#334360', 0);
      piece('M-15 -21Q-14 -29 -7 -27L-3 -24 -6 -19 -14 -18Z', '#769dbb');
      line(wool, 1.3, [-14, -22], [-11, -25], [-7, -25]);
      line(gold, 1.6, [-14, -20], [-7, -21]);
    } else if (!bard) {
      piece('M-8 -24L-4 -26 0 -19 5 -25 8 -24 6 -19 9 -10 7 -6 -6 -7 -9 -16Z', role === 'wood' ? '#98502c' : '#bea073', 1);
      line('#ffda84', 1.2, [-5, -18], [-3, -13], [5, -13]);
    } else {
      piece('M-10 -24L8 -25 4 -16 1 -14Z', '#e8c38d', 0.9);
      line('#66233f', 3, [-9, -24], [9, -13]);
    }
    line(ink, 4, [-10, -14], [1, -13], [9, -15]);
    piece('M-1 -16L5 -16 5 -11 -1 -11Z', gold, 1);
    line('#9f592d', 1.4, [1, -14], [3, -14]);
    piece('M-13 -15L-6 -16 -5 -10 -10 -8 -13 -10Z', '#814134', 1.1);
    line('#e8a64d', 1.2, [-12, -14], [-9, -12], [-7, -14]);
  });
}
function head(role, coat, t, tilt) {
  const guard = role === 'guard',
    bard = role === 'lute',
    wood = role === 'wood';
  g.save();
  g.translate(1, -33);
  g.rotate(tilt);
  const shut = Math.cos(t * 1.58) > 0.993;
  part('resident face ' + role + coat + shut, () => {
    const skin = role === 'porter' ? '#af7052' : '#f7b77e';
    piece('M-10 -3Q-8 -12 4 -10L10 -6 10 3 7 8 0 10 -8 6Z', skin);
    piece('M-9 -4L0 -3 -1 2 3 7 8 5 4 9 -6 6Z', '#9b463b66', 0);
    if (wood) {
      piece('M-10 -3L-6 -2 -4 4 2 3 9 4 10 9 5 12 4 10 0 13 -8 9 -11 3Z', '#78392b');
      piece('M-6 5L-3 7 1 6 -1 10Z', '#be6734', 0);
      line('#401e27', 1.5, [2, 6], [5, 6]);
    } else line('#663133', 1.1, [2, 5], [5, 5.6], [7, 4]);
    for (const x of [0, 7]) {
      if (!shut) {
        oval(x, 0, 2.3, 2.15, '#fff6db');
        oval(x + 0.4, 0, 1.65, 2.1, ink);
        oval(x - 0.1, -0.7, 0.63, 0.63, '#fffae6');
      } else line(ink, 1.4, [x - 1.5, 0], [x + 1.5, 0.4]);
      line('#432336', 1.35, [x - 2, -2.9], [x + 1.6, -2.3]);
      oval(x - 0.6, 2.8, 1.5, 0.6, '#de654970');
    }
    if (guard) {
      piece('M-11 3L-11 -5Q-8 -14 2 -13Q11 -11 11 -4L13 -2 5 -3 4 1 2 -3 -5 -2 -5 5 -10 7Z', '#647d9f');
      piece('M-9 -6Q-4 -13 4 -11L1 -6Z', '#d5e9e7', 0);
      piece('M5 -11L9 -7 9 -5 6 -6Z', '#abcce0', 0);
      line(gold, 1.8, [-11, -3], [3, -6], [11, -4]);
      piece('M1 -7L3 -11 6 -7 4 -4Z', coat, 0.8);
      line('#bfd8da', 1.3, [-8, -1], [-8, 3]);
    } else {
      const hair = bard ? '#d7813e' : wood ? '#6d3227' : '#342338';
      piece('M-9 -5L-4 -9 8 -6 3 -4 0 -5 -4 1 -5 4 -8 4 -10 7 -13 4 -11 1 -12 -2Z', hair);
      if (bard) {
        piece('M-10 2Q-13 8 -5 6L-9 11 -15 8 -13 4Z', hair);
        piece('M-11 -8L-22 -13 -18 -14 -24 -18Q-11 -21 -8 -11Z', '#62d4bb', 1);
        line('#fafcd2', 1, [-20, -16], [-9, -9]);
      }
      if (wood) {
        piece('M-12 -5Q-12 -13 -3 -15L6 -13 10 -6Z', coat);
        line('#ffffff66', 1.2, [-9, -8], [-6, -12], [-1, -13]);
      } else piece('M-13 -6Q-16 -14 -2 -13L12 -8Q14 -3 7 -5Z', coat);
      piece('M-12 -7L6 -9 13 -5 8 -4 1 -6 -11 -3Z', bard ? gold : coat, 1);
      line('#ffe49f', 1.4, [-10, -6], [3, -8], [11, -5]);
      piece('M-8 -7L-5 -10 -2 -7 -5 -4Z', gold, 0.8);
    }
  });
  if (guard) {
    g.translate(-1, -12);
    g.rotate(0.09 * Math.sin(t * 3.2) - 0.11 * tilt);
    part('plume ' + coat, () => {
      piece('M1 1Q-7 -12 -21 -1L-17 -1 -18 3Q-9 -3 0 2Z', coat, 1.4);
      line('#ffffff66', 1.2, [-14, -3], [-8, -4], [-4, -3]);
    });
  }
  g.restore();
}
function lantern(t, step) {
  const lit = 1 - sunlight();
  const lift = 1.8 * Math.sin(2.3 * t) + step;
  arm([7, -22], [12, -17], [18, -26 + lift], '#7d9abb', '#ba8f69');
  g.save();
  g.translate(18, -26 + lift);
  g.rotate(0.12 * Math.sin(3.2 * t) + 0.23 * step);
  part('watch lamp', () => {
    line(gold, 1.6, [0, 0], [-3, 5], [3, 5], [0, 0]);
    piece('M-7 7L-4 4 4 4 7 7 5 8 4 17 0 19 -5 17 -6 8Z', '#573543');
    piece('M-4 8H4L3 15 -3 15Z', '#d17526', 1);
    line(gold, 1.7, [-6, 7], [6, 7]);
    line(gold, 1.4, [-4, 16], [4, 16]);
  });
  if (lit > 0.1) {
    g.globalAlpha *= lit;
    oval(0, 11, 2.9, 3.8, '#fff7a8');
    oval(0, 10, 8, 9, '#ffae2f44');
    const u = (t * 1.65) % 1;
    oval(5 + Math.sin(5 * t) * 2, 9 - u * 18, 1.2 * (1 - u), 2 * (1 - u), '#ffdf75');
  }
  g.restore();
}
function instrument(t) {
  g.save();
  g.translate(-1, 0);
  g.rotate(0.04 * Math.sin(t * 5.5));
  const fret = 14 + 3 * Math.sin(t * 2.75);
  arm([7, -21], [11, -14], [fret, -14 - fret * 0.58], '#6978bc');
  part('road cittern', () => {
    piece('M-6 -17L22 -32 26 -30 23 -26 -2 -10Z', '#a1632b');
    piece('M-2 -21Q2 -22 7 -18Q11 -12 2 -6Q-6 0 -14 -7Q-22 -18 -8 -21Z', '#9a512e');
    piece('M-2 -20Q7 -22 7 -15Q5 -8 -5 -6Q-17 -6 -14 -15Q-12 -21 -2 -20Z', '#ffca63', 1);
    oval(-1, -14, 4.5, 4, ink, -0.4);
    oval(-1, -14, 3.6, 3, '#532734', -0.4);
    for (let i = 0; i < 3; i++) line(wool, 0.5, [-8, -12 + i], [23, -30 + i]);
    line('#57312b', 2, [-9, -14], [-6, -9]);
    for (let i = 0; i < 3; i++) oval(19 + i * 2, -32 - i, 1.2, 1.6, gold);
  });
  oval(fret, -14 - fret * 0.58, 3.6, 3.7, ink);
  oval(fret, -14 - fret * 0.58, 2.7, 2.7, '#e9a976');
  arm([-9, -23], [-15, -16], [-5, -14 + 4 * Math.sin(t * 11)], '#6978bc');
  g.restore();
  const u = (t * 0.88) % 1;
  g.save();
  g.translate(20 + 5 * Math.cos(u * 4), -32 - 14 * u);
  g.globalAlpha *= Math.sin(Math.PI * u);
  oval(0, 0, 2.5, 1.8, '#ffe883', -0.4);
  line('#ffe883', 1.35, [2, 0], [2, -7], [5, -6]);
  g.restore();
}
// The near and far hands grip the same haft. The axe rests in the cut while the halves and bark fall away.
function splitLog(u, lift, body) {
  const split = terrainSmooth(0.52, 0.67, u) * (1 - terrainSmooth(0.8, 0.97, u));
  g.save();
  g.translate(32, -body);
  part('splitting block', () => {
    oval(1, 2, 17, 5, '#21142b66');
    piece('M-12 -8L-9 -12 10 -12 13 1 3 5 -12 3Z', '#663626');
    oval(0, -9, 12, 5, ink);
    oval(0, -9, 11, 4, '#c08452');
    oval(0, -9, 7, 3, '#f5c677');
    line('#ab603a', 2, [-8, -5], [-8, 2]);
    line('#b97a43', 1.7, [-5, -3], [-4, 1]);
  });
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.translate(10 * split, 4 * split);
    g.rotate(split * 0.83);
    part('log half', () => {
      piece('M0 -9V-17L6 -16 7 -9 5 -7 0 -7Z', '#964f31', 1);
      piece('M0 -18Q8 -18 6 -15L1 -14Z', '#efc07f', 0.8);
    });
    g.restore();
  }
  const progress = (u - 0.51) / 0.24;
  if (progress >= 0 && progress < 1) {
    g.globalAlpha = 1 - progress;
    for (let i = 0; i < 9; i++)
      oval(
        (i * 6 - 20) * progress,
        -15 - (15 + 6 * (i % 4)) * 4 * progress * (1 - progress),
        2.8,
        0.85,
        i % 2 ? gold : wool,
        i + 7 * progress,
      );
  }
  g.restore();
  const angle = 0.43 + lift * 1.04,
    hand = [9 + 3 * lift, -29 + 5 * lift];
  const low = [hand[0] - Math.sin(angle) * 7, hand[1] + Math.cos(angle) * 7];
  g.save();
  g.translate(...hand);
  g.rotate(angle);
  part('woodsman axe', () => {
    line(ink, 5, [0, 11], [0, -23]);
    line('#d69b50', 2.7, [0, 11], [0, -23]);
    piece('M-5 -22L2 -22Q7 -23 10 -26L12 -14Q7 -16 2 -18L-5 -18Z', '#8293ac');
    piece('M8 -23L10 -26 12 -14 9 -16Z', '#fbfbea', 0);
    line(gold, 1.5, [-2, -16], [2, -16]);
  });
  g.restore();
  arm([8, -22], [15, -17], hand, '#ae6439');
  arm([-7, -21], [-5, -14], low, '#a35b31');
}

export function drawResident({ x, y, role: routine, coat, face: heading, walkBlend: walk = 0 }, portrait = false) {
  if (!portrait && !seen(x, y)) return;
  const face = Math.cos(heading) < 0 ? -1 : 1,
    guard = routine === 'guard',
    bard = routine === 'lute',
    f = state.time,
    t = f + (guard ? 0 : routine === 'porter' ? 1 : x),
    u = (t * 0.54) % 1,
    swing = terrainSmooth(0.36, 0.53, u) * (1 - terrainSmooth(0.66, 0.96, u)),
    step = walk * Math.sin(f * 8),
    crouch = bard ? 7 : routine === 'wood' ? swing * 3 : 0;
  g.save();
  if (guard) {
    const lit = 1 - sunlight();
    g.globalCompositeOperation = 'lighter';
    pool(x + 17 * face, y - 20, 67, 63, '#ffb453', 0.43 * lit);
    pool(x + 21 * face, y, 86, 39, '#ff9e3d', 0.28 * lit);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.translate(x, y);
  g.scale(face, 1);
  beginFigure();
  oval(0, 3, 18, 5, '#140e2382');
  for (const s of [-1, 1]) {
    const dx = s * (4 + step * 5),
      dy = -4 * walk * Math.max(0, Math.cos(f * 8) * s);
    const leg = [
      [4 * s, -10],
      [4 * s + 3 + step * s * 2, -5 + dy * 0.72],
      [dx, -2 + dy],
    ];
    line(ink, 7, ...leg);
    line('#634042', 4, ...leg);
    oval(dx + 1, dy, 4.6, 2.7, '#31232b');
  }
  if (bard) {
    // The seated musician keeps time with a toe.
    line(ink, 7, [-4, -4], [4, 0], [7, 2 + Math.sin(t * 5.5)]);
    line('#855039', 4, [-4, -4], [4, 0], [7, 2 + Math.sin(t * 5.5)]);
  }
  const body = crouch - Math.abs(step) * 1.9 + Math.sin(t * 2.8) * 0.58;
  g.translate(0, body);
  if (guard) {
    piece('M-8 -25L4 -21 0 -6 -15 -4 -18 -12Z', coat);
    shape('#230f3744', [-9, -25], [-14 - 3 * step, -9], [-20, -12], [-16 - 2 * step, -4], [-4, -9]);
    g.save();
    g.translate(-14, -19);
    g.rotate(0.055 * step);
    part('watch spear', () => {
      line(ink, 5, [0, 18], [0, -23]);
      line('#b38354', 2.4, [0, 18], [0, -23]);
      piece('M-4 -23L0 -33 4 -23 0 -20Z', '#d1e7ee', 1.3);
      piece('M0 -33L4 -23 0 -20Z', '#557697', 0);
      line(gold, 1.7, [-2, -19], [2, -19]);
    });
    g.restore();
  }
  dress(routine, coat);
  head(
    routine,
    coat,
    t,
    0.075 * step +
      (bard ? 0.18 * Math.sin(t * 5.5) : guard ? 0.055 * Math.sin(t * 2.1) : routine === 'porter' ? 0.05 : 0.22 * swing - 0.11),
  );
  if (guard) {
    arm([-8, -22], [-11, -15], [-14, -19], '#7e99b3', '#c9a679');
    lantern(f, step);
  } else if (bard) {
    instrument(t);
  } else if (routine === 'porter') {
    g.save();
    g.translate(8, -16);
    g.rotate(-0.16 + 0.074 * step);
    part('sealed parcel', () => {
      piece('M-12 -9H10L14 -5V10H-10L-13 7Z', '#9c593d');
      piece('M-12 -9H10V7H-12Z', '#d59a50', 1.3);
      line(wool, 2, [-2, -9], [-2, 7], [1, 10]);
      line(wool, 1.8, [-12, -2], [10, -2], [14, 1]);
      piece('M-5 -3L-3 -6 1 -4 1 0 -2 2 -5 0Z', '#be3342', 0.8);
      line(gold, 1.3, [-3, -4], [-2, -2]);
    });
    g.restore();
    arm([-9, -22], [-12, -13], [0, -11 + step], '#764734');
    oval(20, -12 + step, 3.5, 4, ink);
    oval(20, -12 + step, 2.7, 3, '#b8795a');
  } else if (walk || portrait) {
    arm([-7, -20], [-9, -12], [-5, -9], '#915735');
    arm([7, -20], [11, -16], [14, -13], '#915735');
    line(ink, 5, [9, -7], [19, -32]);
    line('#b47845', 2.5, [9, -7], [19, -32]);
    piece('M15 -32L21 -35 30 -31 27 -23 18 -28Z', '#98b4c4', 1.6);
  } else splitLog(u, swing, body);
  g.restore();
}
// A pair of songbirds leaves a tree when a nearby character approaches. Night brings bats with a faster, irregular wingbeat.
export function canopyLife(list) {
  if (!frontSettings.scenery || !list.length) return;
  const t = state.time,
    bat = sunlight() < 0.31;
  g.save();
  for (const [, , o, , z] of list) {
    // Select by tree, not order in the culled depth list. Zooming out must not
    // replace a visible bird with one attached to a newly visible tree.
    if (!o?.tree || o.hp <= 0 || o.id % 9 !== 0) continue;
    const x = o.x,
      y = o.y - z - 74 * o.tree.scale;
    if (!seen(x, y, 256)) continue;
    let flee = 0,
      dir = Math.sin(o.id) * 0.67;
    for (const s of slots) {
      const dx = x - s.avatar.x,
        d = Math.hypot(dx, o.y - s.avatar.y);
      if (d < 220) {
        flee = Math.max(flee, 1 - terrainSmooth(54, 220, d));
        dir = Math.tanh(dx / 112);
      }
    }
    const a = t * 0.36 + o.id,
      flight = terrainSmooth(0.55, 1, Math.cos(a));
    const height = Math.max(flee, flight, bat ? 0.8 : 0);
    const u = x + 92 * Math.sin(a * 2) * height + dir * 144 * flee;
    const v = y - height * (78 + Math.sin(a * 8) * 18);
    if (height < 0.05) continue;
    const flap = Math.sin(t * (bat ? 16 : 12) + o.id) * 6;
    g.globalAlpha = height * 0.87;
    g.translate(u, v);
    for (const s of [-1, 1]) {
      shape(
        bat ? '#27182f' : '#37434f',
        [0, 0],
        [s * 5, -4],
        [s * 13, flap - 3],
        [s * 8, flap * 0.4],
        [s * 7, flap * 0.2 + (bat ? 3 : 0)],
        [s * 2, 3],
      );
      if (!bat) line('#edd0a4', 1.4, [0, 0], [s * 5, -4], [s * 10, flap - 3]);
    }
    oval(0, 1, 2.1, 3.1, bat ? '#150f26' : '#222434');
    g.translate(-u, -v);
  }
  g.restore();
}
