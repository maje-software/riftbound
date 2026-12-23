// The undercroft of Blackwake. Red canals run under the bronze-lipped dais, below the cataracts.
import { ctx as g, cam, W, H, inView } from './canvas.js';
import { at, art, box, circle, fade, line, shine, still, tau, plate, blaze, gather } from './battlePaint.js';
import { state, player } from '../core/state.js';
import { court, crown, throne, mirror, bridgeEnd, servants, bridgeOut } from '../world/bloodCourt.js';
import { keep } from './gradients.js';
import { turnstones } from './turnstones.js';
import { seeded } from '../core/math.js';

const { sin, cos, PI } = Math,
  dark = '#100e1d',
  gold = '#ca8954',
  bone = '#ffe2a8',
  rose = '#f55066';
const radial = (x, y, r, ...colors) =>
  keep('radial ' + x + ' ' + y + ' ' + r + colors.join(), () => {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    colors.forEach((col, i) => fill.addColorStop(i / (colors.length - 1), col));
    return fill;
  });
function jewel(x, y, s = 1) {
  at(x, y, s, 0, () => {
    art(
      'M0 -24C-5 -13 -13 -4 -13 4A13 13 0 0 0 13 4Q13 -2 0 -24Z',
      fade(-8, -9, 9, 12, '#ffdb97', '#ed2f4e', '#530e2d'),
      bone,
      2,
    );
    art('M-8 3L0 -13L-4 3L-2 11Z', '#ffedbf');
  });
}
export function lancet() {
  still('court-lancet', 254, 589, 568, () => {
    const stone = fade(-110, 0, 93, 0, '#151522', '#504052', '#232033', '#110e20', '#755068', '#191827');
    art('M-120 0V-346Q-114 -458 0 -558Q114 -458 120 -346V0Z', stone, '#070916', 6);
    for (let j = 0; j < 3; j++)
      at(0, -92, 1 - j * 0.069, 0, () => {
        art(
          'M-97 39V-230Q-95 -343 0 -432Q95 -343 97 -230V39Z',
          j === 2 ? fade(0, -432, 0, 80, '#290f30', '#ba2040', '#ff7647', '#7f0824', '#301128') : dark,
          j === 1 ? bone : gold,
          2.4,
        );
      });
    for (let i = -2; i <= 2; i++)
      at(i * 31, -76, 1, 0, () => {
        box(-3, -244, 6, 249, '#351430');
        art('M-15 -224V-283Q-11 -299 0 -312Q11 -299 15 -283V-224', null, '#271127', 5);
        for (let j = 0; j < 3; j++) at(0, -35 - j * 86, 1, 0, () => art('M0 -43L15 0L0 43L-15 0Z', null, '#540d29', 2));
      });
    at(0, -403, 1, 0, () => {
      circle(0, 0, 54, 54, '#3e1129', 0, dark, 6);
      for (let i = 0; i < 8; i++) {
        g.rotate(PI / 4);
        art('M0 -51Q-23 -28 0 -13Q23 -28 0 -51Z', '#ed3548', gold, 2);
      }
      jewel(0, 0, 1.16);
    });
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art('M77 -21L90 -374L106 -442L119 -339L110 -39Z', stone, dark, 3);
      line(gold, 2, 92, -29, 101, -356, 106, -431);
      for (let k = 0; k < 4; k++) box(82, -62 - 78 * k, 38, 7, gold);
      g.restore();
    }
    art('M-121 -69H121L111 -46H-111Z', stone, gold);
    art('M-100 -46H100L70 -14L0 2L-70 -14Z', dark, '#513644', 3);
  });
}
// A winding cataract drops from the basalt lip into the lake. The combs of
// reflected light below each fall drift more slowly than the vertical jets.
function cataract(x, y, width, height, t, flip) {
  const s = width / 240,
    k = height / s / 340, // the picture is 340 units high
    fall = inView(court.x + x, court.y + y - 236 * k * s, 390 * s, 290 * k * s),
    pool = inView(court.x + x, court.y + y + 14 * s, 290 * s);
  if (!fall && !pool) return;
  at(x, y, s, 0, () => {
    g.scale(flip, 1);
    if (pool) shine(0, 14, 284, '#e4193f78', 0.64);
    if (fall) torrent(k, t);
    if (pool) foam(t);
  });
}
function torrent(k, t) {
  g.save();
  g.scale(1, k);
  // A long shelf disappears into the rock bank. The tributary bends towards
  // the viewer over the shelf and tears into thinner ribbons at the edge.
  still('vein-fall', 766, 566, 519, () => {
    art(
      'M-81 -330L-54 -373L95 -450L380 -503V-13L248 -28L186 -71L-90 -88L-98 -135Z',
      fade(0, -495, 0, -10, '#241025', '#521029', '#180e20', '#300e21', '#1f0c22'),
    );
    for (let i = 0; i < 7; i++) {
      at(58 + i * 49, -346 - i * 10, 1, 0.19 - i * 0.024, () => {
        art(
          'M-33 -38L11 -65L64 -37L38 55L63 161L4 283L-20 195L-14 100L-42 77Z',
          fade(-32, 0, 44, 0, '#290c1d', '#541026', '#170d20', '#271029'),
        );
        art('M-41 -33L19 -94L52 -72L42 -29L-7 12Z', '#401125');
        line('#8d2539', 2, -37, -30, 20, -89, 40, -77);
      });
    }
    art(
      'M-60 -334Q-34 -421 112 -422L269 -478L379 -492L381 -399L225 -392L188 -354L66 -312Z',
      fade(0, -465, 0, -313, '#610d2b', '#ca1536', '#7b0a2d', '#dc2441', '#fd4851'),
    );
    art(
      'M-28 -342Q49 -418 148 -409L286 -461L176 -405L268 -424L366 -415L162 -393Q40 -397 -28 -342ZM31 -350Q80 -386 144 -381L88 -375Z',
      '#ff726261',
    );
    art('M-73 -320L-37 -370L11 -388L-42 -363Z', '#f24358');
    art(
      'M-70 -324C-92 -268 -62 -129 -148 2Q-36 22 126 -7C54 -62 135 -273 105 -346Q70 -379 -9 -367Q-54 -362 -70 -324Z',
      fade(
        -118,
        -211,
        112,
        -182,
        '#550a24',
        '#d51539',
        '#831035',
        '#dc183b',
        '#8c0629',
        '#b51133',
        '#600824',
        '#f02b43',
        '#6b092c',
      ),
    );
    art('M-70 -324Q-36 -382 30 -362L74 -361L105 -346L73 -351L55 -323L47 -341L20 -349L6 -320L-1 -348L-32 -341Z', '#ff6762');
    art('M-129 1Q-69 -137 -60 -319Q-51 -97 -77 4ZM27 -338Q53 -208 4 -89L46 -120L19 6L83 6Q61 -36 75 -177L68 -331Z', '#ec234767');
    art('M-102 0Q-54 -138 -47 -294Q-42 -150 -102 0ZM79 -321Q84 -101 56 -67Q102 -208 79 -321Z', '#ff716671');
    art('M104 -322L119 -347L178 -351L152 -335L120 -210L99 -117L122 -269Z', '#5c0927');
    art(
      'M159 -83C165 -233 131 -314 175 -356L238 -377Q172 -333 193 -117L211 -59L155 -35Z',
      fade(140, 0, 208, 0, '#6d102f', '#ba1233', '#79112f', '#e32a43', '#5d0c24'),
    );
    art('M-135 -49L-57 -96L-34 -31L-11 -103L31 -74L77 -97L141 -53L133 14L-135 12Z', fade(0, -96, 0, 0, '#ff3f5900', '#f72b4e82'));
  });
  g.restore();
  // Seventeen falls of 260 marks each: one path for every colour and width.
  const jets = gather();
  for (let j = 0; j < 21; j++) {
    const u = (j * 0.33 + t * 0.49) % 1,
      a = 1 - u;
    const rx = 12 + a * 258,
      ry = -374 - 68 * a + sin(17 * j) * 19;
    jets.line(
      j % 4 ? '#ff72655e' : '#ffac8680',
      1 + (j % 3),
      rx + 19,
      k * (ry - 5),
      rx,
      k * ry,
      rx - 20,
      k * (ry + 5 + u * u * 7),
    );
    const v = (j * 0.53 + t * 0.7) % 1;
    const px = 174 + sin(j) * 15 + 7 * cos(8 * v),
      py = -325 + 245 * v * v;
    jets.line('#fc596459', 2, px, k * py, px - 3, k * (py + 11 + v * 14));
  }
  for (let i = 0; i < 42; i++) {
    const u = (i * 0.618 + t * (0.51 + (i % 7) * 0.04)) % 1,
      z = 2 * u + u * u;
    const a = ((i * 46.7) % 164) - 63,
      b = a * (1 + 0.35 * u * u * u) - 32 * u * u;
    const y = -325 + z * 102;
    jets.line(
      ['#ffb79570', '#61062678', '#f84e5f81', '#ff795d86'][i % 4],
      1 + (i % 5),
      b,
      k * y,
      b + sin(t * 4 + i) * 3,
      k * (y + 7 + u * 18),
      b - 4 * u,
      k * (y + 14 + u * 34),
    );
  }
  jets.draw();
}
// Three reds that are almost the same: drops of one colour would not add up where they overlap.
const FOAM = ['#ff997676', '#ff405579', '#ff40557a', '#ff405678'];
function foam(t) {
  const marks = gather();
  for (let i = 0; i < 67; i++) {
    const u = (i * 0.63 + t * 0.92) % 1,
      b = ((i * 101.35) % 264) - 132;
    marks.drop(FOAM[i % 4], b * (1 + 0.19 * u), 9 * sin(i) - 4 - 21 * u * (1 - u) * 4, 4 + 9 * u, 3 + 8 * u);
    marks.drop('#ffae87ac', b * (1 + 0.24 * u), -15 - 120 * u * (1 - u) * (1 + (i % 3) * 0.6), 1.4, 3.3);
  }
  for (let i = 0; i < 37; i++) {
    const u = i / 37,
      v = 20 + u * 248;
    const mid = sin(i * 5.7 + t) * 74 + sin(t * 3 + i) * 32;
    marks.line(
      i % 5 ? '#ff47585c' : '#ffa6798c',
      1 + (i % 3),
      mid - 45 * (1 - u),
      v,
      mid,
      v + 2 * sin(i + t),
      mid + 30 * (1 - u),
      v - 3,
    );
  }
  marks.draw();
  for (let i = 0; i < 8; i++) {
    const u = (i * 0.125 + t * 0.38) % 1;
    g.beginPath();
    g.ellipse(0, 0, 119 + u * 120, 14 + u * 86, 0, -0.3 + sin(i), PI - 0.45 * cos(i));
    g.strokeStyle = i % 3 ? '#fe476983' : '#ff92728a';
    g.lineWidth = 3.45 * (1 - u);
    g.stroke();
  }
}
function hall() {
  const t = state.time,
    x = cam.x - court.x - 25,
    y = cam.y - court.y - 25;
  g.save();
  g.translate(court.x, court.y);
  box(x, y, W + 50, H + 50, radial(0, 270, 1820, '#370921', '#570b25', '#930e2c', '#420e24', '#230e20'));
  // The near current and the deep return flow travel in opposite directions.
  for (let j = Math.floor(y / 24); j < (y + H + 80) / 24; j++) {
    const v = j * 24;
    g.beginPath();
    for (let u = x - 120; u < x + W + 220; u += 52) {
      const y0 = v + 26 * sin(u * 0.004 + j * 0.27 + t * 0.34) + 9 * sin(u * 0.009 + v * 0.024 - t * 0.6);
      if (u === x - 120) g.moveTo(u, y0);
      else g.lineTo(u, y0);
    }
    g.strokeStyle = j % 3 ? '#310e232f' : '#fe32512b';
    g.lineWidth = 5 + 3 * cos(j);
    g.stroke();
  }
  const ripples = gather();
  for (let i = 0; i < 560; i++) {
    const v = ((i * 1523) % 3043) - 1340,
      w = cos(v * 15) * 38;
    const u = ((i * 2729 + t * (17 + (i % 28))) % 5100) - 2550;
    if (!inView(court.x + u, court.y + v, 120)) continue;
    const dy = v + 10 * sin(t * 0.74 + i * 0.39);
    ripples.line(i % 7 ? '#ef395444' : '#ff917564', 1 + (i % 3), u - 14, dy + 2, u + 9, dy, u + 41 + w, dy + 3);
  }
  ripples.draw();
  // Feed the entire upper lip from the lake above. Tiers meet each
  // bank at different heights, leaving open moving water between them.
  box(-3300, -3300, 6600, 2560, fade(0, -1880, 0, -740, '#170d21', '#3a1026', '#690c25', '#210a1d'));
  for (let i = -4; i <= 4; i++) {
    const u = i * 390,
      v = -694 + Math.min(230, 39 * i * i);
    cataract(u, v, 407 + sin(i * 7) * 63, 616 - 88 * cos(i), t + i + 6, i < 0 ? -1 : 1);
  }
  for (const s of [-1, 1]) {
    cataract(979 * s, -157 + s * 93, 626, 420, t + 3 * s + 6, s);
    cataract(1132 * s, 423 - s * 175, 585, 462, t + 2 * s + 5, s);
    cataract(1573 * s, 1022, 686, 514, t + 3, s);
    cataract(899 * s, 1137 + 138 * s, 528, 348, t + 2 * s + 3, s);
  }
  // The court throws a dark reflection straight down onto the water.
  circle(0, 183, 568, 553, '#2208196e');
  const embers = gather();
  for (let i = 0; i < 56; i++) {
    const a = i * 2.4 + t * 0.13,
      r = 578 + ((i * 23) % 105);
    embers.drop('#ff895669', cos(a) * r, sin(a) * r + 124, 3 + (i % 4), 1.4);
  }
  embers.draw();
  g.restore();
}

function dais() {
  still('court-dais', 1130, 1268, 560, () => {
    const r = court.r;
    circle(0, 125, r, r, '#160d1f', 0, dark, 5);
    for (let i = 0; i < 48; i++) {
      const a = (i * PI) / 48,
        u = cos(a) * r,
        v = sin(a) * r,
        x = cos(a + PI / 48) * r,
        y = sin(a + PI / 48) * r;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(x, y);
      g.lineTo(x, y + 110);
      g.lineTo((u + x) / 2, (v + y) / 2 + 120);
      g.lineTo(u, v + 110);
      g.closePath();
      g.fillStyle = fade(0, v, 0, v + 123, '#160e1b', '#302032', '#671630', '#220b22');
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = 3;
      g.stroke();
      if (i % 3 === 1) line('#bd5949', 2, u, v + 14, u, v + 97);
    }
    circle(0, 0, r, r, '#201420', 0, dark, 7);
    const rnd = seeded(73821);
    const tones = ['#2c2131', '#251d2e', '#2d2234', '#251c2b', '#302434', '#281f30'];
    for (let j = 0; j < 10; j++) {
      const n = 12 + 6 * j,
        inc = tau / n,
        inner = 58 + j * 45;
      for (let k = 0; k < n; k++) {
        const a = (k + (j % 2) / 2) * inc;
        g.beginPath();
        g.arc(0, 0, inner + 45, a, a + inc);
        g.arc(0, 0, inner, a + inc, a, true);
        g.closePath();
        g.fillStyle = tones[Math.floor(rnd() * tones.length)];
        g.strokeStyle = '#100f1ca6';
        g.lineWidth = 1.2;
        g.fill();
        g.stroke();
      }
    }
    circle(0, 0, 520, 520, radial(-30, -90, 615, '#8d344745', '#21142a05', '#0e0c2068'));
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      art('M0 -485L42 -355L15 -307L0 -137L-15 -307L-42 -355Z', '#160f2082', '#865d4e69', 2);
      art('M0 -442L15 -354L0 -371L-15 -354Z', '#d19d6f44');
      art('M-34 -510L0 -458L34 -510L0 -484Z', '#9c5344', dark, 1.5);
      art('M-21 -509L0 -467L21 -509L0 -489Z', '#f1c38c');
      at(0, -524, 0.86, PI, () => jewel(0, 0));
    }
    for (const [w, c] of [
      [548, '#ffc181'],
      [542, dark],
      [536, '#b26550'],
      [512, gold],
      [506, '#110e1e'],
      [139, '#a56e54'],
      [132, '#69463f'],
    ])
      circle(0, 0, w, w, null, 0, c, w > 519 ? 4 : 2);
    for (let j = 0; j < 60; j++) {
      g.rotate(tau / 60);
      if (j % 5) line('#a36e57', 2, 0, -535, 0, -518);
    }
    circle(0, 0, 60, 60, '#180f22', 0, gold, 2);
    jewel(0, 2, 2);
  });
}
function throneArt() {
  still('heartseat', 408, 399, 346, () => {
    for (let i = 2; i >= 0; i--) {
      const r = 116 + 29 * i;
      circle(0, i * 14, r, 24, '#1c1225', 0, dark, 5);
      circle(0, i * 14 - 6, r, 24, fade(0, -24, 0, 40, '#3a2432', '#5e2633', '#1e1626'), 0, gold, 2);
    }
    for (let i = -4; i <= 4; i++)
      at(0, -10, 1, i * 0.133, () => {
        const h = 318 - Math.abs(i) * 17;
        g.scale(1, h / 318);
        art(
          'M0 0L-13 -241L-20 -248L0 -318L20 -248L13 -241L9 0Z',
          fade(-16, 0, 16, 0, '#120e21', '#493348', '#151025'),
          gold,
          1.4,
        );
        art('M0 -314L4 -254L0 -264L-4 -254Z', bone);
      });
    art('M-94 -10L-79 -144L-102 -190L-58 -174L0 -247L58 -174L102 -190L79 -144L94 -10Z', '#312033', gold, 4);
    art('M-57 -32L-54 -146L0 -205L54 -146L57 -32Z', fade(-60, 0, 60, 0, '#58132a', '#aa2a42', '#4e0f29'), bone, 2);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art('M60 -9V-84L109 -99L88 -72L94 -8Z', '#25192e', gold, 3);
      jewel(78, -54, 0.82);
      g.restore();
    }
    art('M-55 -45H55L71 -11H-71Z', '#7f142d', gold);
    jewel(0, -212, 1.77);
  });
}
export function drawHall(home) {
  hall();
  const { x, y } = court,
    t = state.time;
  const bridge = !bridgeOut();
  at(x, y, 1, 0, () => {
    dais();
    if (bridge) {
      circle(0, 907, 161, 161, '#261827', 0, gold, 5);
      box(-108, 484, 216, 455, '#392133');
      for (let j = 0; j < 17; j++) {
        const h = 486 + j * 26;
        line(dark, 3, -108, h, 108, h);
        line('#876458', 1, -108, h + 4, 108, h + 4);
      }
      box(-65, 468, 130, 466, '#671329');
      for (const i of [-1, 1]) {
        line(gold, 4, 59 * i, 468, 59 * i, 936);
        line(gold, 3, i * 103, 487, i * 103, 937);
      }
      circle(0, 946, 64, 64, '#1f1423', 0, gold, 3);
      jewel(0, 946, 1.42);
    }
    if (!bridge) {
      const f = 0.58 + 0.18 * sin(6 * t);
      g.globalAlpha = f;
      circle(0, 0, 547, 547, null, 0, '#ff4757', 6);
      g.globalAlpha = 1;
      for (let j = 0; j < 12; j++) {
        g.rotate(PI / 6);
        const sparks = gather();
        for (let i = 0; i < 6; i++) sparks.drop('#ff8e71', 14 * sin(j * 7 + i * 13), -558 - ((i * 17 + t * 39) % 52), 1.1, 3);
        sparks.draw();
      }
    }
  });
  if (crown.ringAt != null) turnstones('hemon', court, 504, { at: crown.ringAt, phase: crown.phase, speed: 470 });
  at(throne.x, throne.y - 68, 1, 0, throneArt);
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const u = x + s * (211 + j * 213),
        v = y - 444 + 143 * j;
      at(u, v, 1, 0, () => {
        art('M-17 0L-9 -38L-27 -70L-18 -88H18L27 -70L9 -38L17 0Z', dark, gold, 2);
        blaze(0, -78, 1, j);
      });
    }
  if (bridge) {
    plate('BLACKWAKE HOLD', bridgeEnd.x, bridgeEnd.y + 85, bone);
    if (home) {
      plate('THRONE OF BLACKWAKE', throne.x, throne.y - 10, bone);
      servants.forEach((n, j) => attendant(n, j, t));
      at(mirror.x, mirror.y, 1, 0, () => {
        circle(0, 0, 44, 11, dark, 0, gold, 2);
        at(0, -50 + sin(t * 2) * 4, 1, 0, () => {
          shine(0, 0, 80, '#ff145666');
          art('M-41 -56L-12 -43L0 -68L12 -43L41 -56L31 -20L0 43L-31 -20Z', dark, gold, 2);
          art('M0 -44L25 -11L0 34L-25 -11Z', fade(0, -44, 0, 34, '#eb3753', '#47112c', '#fb2955'), bone, 2);
          jewel(0, -7, 0.81);
        });
        plate('HEMON’S ECHO', 0, 22, bone);
      });
    } else
      at(x, y, 1, 0, () => {
        shine(0, -46, 113, '#ee244679');
        art(
          'M-22 0L-4 -11L-5 -33Q-27 -34 -32 -71L0 -62L32 -71Q27 -34 5 -33L4 -11L22 0Z',
          fade(-32, 0, 32, 0, gold, bone, '#5a363b', gold),
          dark,
          3,
        );
        circle(0, -65, 29, 8, '#da1846', 0, bone, 2);
        jewel(0, -95 + 4 * sin(t * 3));
        plate('THE KING’S CHALICE', 0, -138, bone);
      });
  }
}
function attendant(n, j, t) {
  at(n.x, n.y, 1, 0, () => {
    const bow = Math.max(0, 1 - Math.hypot(n.x - player.x, n.y - player.y) / 130);
    circle(0, 0, 29, 8, '#0c0b18ae');
    art('M-12 -43L-26 -4L-7 0L0 -9L8 0L26 -4L12 -43Z', fade(-25, 0, 24, 0, '#23152d', '#ac1b3b', '#32152d'), dark, 3);
    at(0, 6 * bow, 1, -0.17 * bow, () => {
      art('M-21 -40L-14 -63L0 -79L14 -63L21 -40L0 -29Z', j === 0 ? '#902640' : j === 1 ? '#2c3249' : '#542451', dark, 3);
      art('M-11 -57L0 -51L11 -57L8 -42L0 -34L-8 -42Z', '#171229', gold);
      for (const s of [-1, 1]) {
        circle(5 * s, -48, 2, 2, bone);
        line(gold, 2, s * 15, -39, s * 8, -22, s * 6, -12);
      }
      line(dark, 8, -18, -36, -9, -26, 11, -27, 19, -37);
      line(gold, 2, -16, -35, -9, -28, 9, -28, 17, -35);
      if (j === 0) jewel(0, -31, 0.54);
      if (j === 1) art('M-14 -37H8L12 -27L2 -22L-13 -24Z', gold, dark, 2);
      if (j === 2) {
        circle(0, -32, 10, 10, dark, 0, gold, 2);
        circle(0, -32, 5, 6, rose);
      }
    });
    plate(n.name.toUpperCase(), 0, -94 + 2 * sin(t + j), bone);
  });
}
