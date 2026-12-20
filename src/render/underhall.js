// The unmapped depths beyond the four dungeons. No joints or moving pieces obscure a playable bridge.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { art, at, circle, fade, line, shine, still, tau, view } from './battlePaint.js';

const { sin, cos } = Math;
const night = '#141126',
  pale = '#faca89',
  aqua = '#58dccf';
function both(draw) {
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    draw(side);
    g.restore();
  }
}
function strand(c, w, x, y, a, b, u, v, i, j) {
  g.beginPath();
  g.moveTo(x, y);
  g.bezierCurveTo(a, b, u, v, i, j);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}

// A bell-shaped medusa swims between the submerged towers.
function saint(t, s) {
  const q = cos(t * 1.54);
  for (let j = -5; j <= 5; j++) {
    const u = j * 23,
      v = j * 0.83 + t * 1.52,
      bend = 46 * sin(v);
    const w = 324 + 89 * sin(j * 1.83) + 26 * q;
    const x = u * 1.16 + 45 * cos(v) + 27 * sin(t);
    strand(j % 3 ? '#3a8fb799' : '#72fff179', j % 3 ? 3 : 12, u, 20, u * 1.2 + bend, 108, u * 0.74 - bend, 246, x, w);
    circle(x, w, 3, 6, '#8bf7e7');
    if (j % 2 === 0) shine(x, w, 24, '#34e5f4ad');
  }
  shine(0, 60, 290, '#356ed35c');
  at(0, 0, s, 0, () => {
    g.scale(1 + q * 0.053, 1 - q * 0.12);
    still('bell:saint', 390, 290, 158, () => {
      art(
        'M-179 22C-177 -155 42 -208 139 -75Q171 -34 176 22Q36 120 -179 22Z',
        fade(0, -130, 0, 58, '#5abfbd', '#375791', '#2d285b', '#182348'),
        night,
        4,
      );
      circle(0, 22, 167, 49, '#132550', 0, '#44788a', 5);
      for (let j = -5; j <= 5; j++) {
        const x = j * 31,
          y = 64 - x * x * 0.0017;
        strand('#266390', 6, 0, -121, x * 0.57, -121, x * 1.02, -49, x, y);
        strand('#8bfce492', 2, 0, -123, x * 0.57, -115, x * 1.11, -45, x, y);
        circle(x, y, 9, 9, '#195977', 0, aqua, 3);
      }
      both(() => {
        art('M17 -116C108 -116 132 -62 153 -18Q123 -91 17 -116Z', '#d4ffea8f');
        line('#9effe1', 3, 1, -100, 39, -57, 24, -12, 0, 10);
        line('#ddfeff', 2, 0, -87, 26, -57, 14, -22, 0, -8);
        for (let j = 0; j < 9; j++) circle(23 + j * 14, 9 + 18 * sin(j * 0.44), 3, 4, '#b5fff6');
      });
      circle(0, -52, 10, 24, '#98f8ce');
    });
    for (let j = -5; j <= 5; j++) {
      const x = j * 31,
        y = 64 - x * x * 0.0017;
      circle(x, y, 5, 5, '#dfffea');
      shine(x, y, 26 + 9 * cos(t * 2 + j), '#89ffee94');
    }
    shine(0, -42, 99 + 19 * q, '#3fd7f66b');
  });
}

function wing() {
  g.translate(145, 0);
  still('silk:forewing', 335, 328, 294, () => {
    g.translate(-145, 0);
    art(
      'M0 16C-11 -133 130 -200 296 -266Q263 -240 262 -200C261 -106 240 -56 178 -41L92 13Z',
      fade(30, 0, 230, -256, '#412753', '#844b76', '#953947', '#33193d'),
      night,
      6,
    );
    art('M6 -12Q56 -142 254 -229Q84 -129 36 -15Z', '#f8b576');
    art('M39 -27C103 -85 186 -74 251 -197Q231 -108 176 -77Q110 -44 39 -27Z', '#feb04b');
    art('M136 -75L226 -193L187 -141L177 -207L120 -163L77 -60Z', '#cf7959');
    for (let i = 0; i < 3; i++) {
      const a = 4.93 - 0.23 * i;
      strand('#693051', 3, 12, 0, 105, -70, 132, -44, 262 + 19 * cos(a), -208 + 41 * i);
    }
    at(143, -132, 1, 0.73, () => {
      for (const [c, n] of [
        ['#ffce6a', 57],
        ['#953343', 51],
        ['#491532', 42],
        ['#93cecd', 31],
        ['#17283c', 24],
        ['#79ffe9', 10],
      ])
        circle(0, 0, n * 0.61, n, c);
      circle(-5, -13, 5, 6, '#fff7bc');
    });
    for (let n = 0; n < 7; n++) circle(68 + n * 22, -111 - n * 14, 4, 7, pale, 0.86);
  });
}
function moth(t) {
  const flap = sin(3.1 * t);
  shine(0, 0, 290, '#db8e5248');
  both(() => {
    at(6, 4, 0.84, -0.18 + 0.086 * flap, () => {
      g.scale(1 + 0.13 * flap, 1);
      art(
        'M0 -21C96 -66 204 -41 209 78C166 39 177 124 124 124Q68 117 37 188C-6 120 0 63 0 -21Z',
        fade(15, 16, 173, 86, '#793b61', '#48315e', '#a55b4c'),
        night,
        5,
      );
      strand('#eca55e', 8, 22, 1, 85, -4, 145, -43, 185, 40);
      strand('#fdce72', 5, 29, 15, 162, 50, 67, 96, 45, 150);
      circle(91, 48, 32, 39, '#21173d', -0.52, '#eba746', 9);
      circle(91, 48, 14, 16, '#5fe4c7');
    });
    at(4, 0, 1, 0.074 * flap, () => {
      g.scale(0.79 + flap * 0.19, 0.93);
      wing();
    });
    strand(pale, 3, 8, -41, 16, -91, 67 + 6 * flap, -123, 24, -167);
    circle(24, -167, 5, 11, pale, -0.4);
    for (let i = 0; i < 5; i++) line('#ffb674', 2, 33, -119 + i * 7, 50 + flap * 3, -130 + i * 8);
  });
  for (let i = 6; i >= 0; i--) {
    circle(0, i * 13, 25 - i * 2.3, 16, i % 2 ? '#dd9051' : '#583055', 0, night, 3);
  }
  circle(0, -18, 28, 36, fade(-22, -18, 24, -18, '#7b4b3d', '#e1a162', '#542a3e'), 0, night, 3);
  both(() => {
    circle(14, -41, 9, 12, '#18213a', 0.34);
    circle(14, -44, 4, 7, aqua);
    line('#4b2846', 3, 5, -1, 28, 13, 42, 6 + 8 * sin(t * 5));
  });
  for (let i = 0; i < 19; i++) {
    const u = (i * 0.134 + t * 0.31) % 1;
    const x = (i % 2 ? -1 : 1) * (56 + 179 * sin(i * 3.47 + u * 0.78));
    circle(x, 273 * u - 36, 2 + 3 * (1 - u), 2 + 2 * sin(t + i), pale);
  }
}

function mill(t) {
  // A travelling crucible, pouring into a toothed ore breaker.
  shine(0, 0, 499, '#cf401aa1');
  for (let j = 0; j < 3; j++) {
    at(j === 0 ? 0 : j === 1 ? -217 : 217, j === 0 ? 5 : -149, j === 0 ? 1 : 0.51, (j === 0 ? 1 : -2) * t * 0.54, () => {
      still('works:shredder', 415, 415, 208, () => {
        for (let i = 0; i < 22; i++) {
          g.rotate(tau / 22);
          art('M-22 -141L-17 -192L13 -192L24 -136Z', fade(-17, -173, 14, -167, '#633340', '#e4843d', '#502534'), night, 5);
        }
        for (let [r, w, c] of [
          [151, 28, night],
          [152, 21, '#814238'],
          [157, 3, pale],
          [141, 2, '#ffa534'],
        ])
          circle(0, 0, r, r, null, 0, c, w);
        for (let i = 0; i < 7; i++) {
          g.rotate(tau / 7);
          art('M-24 0L-11 -140L20 -140L29 0Z', '#602d34', night, 5);
          line('#ee8538', 5, 5, -21, 8, -136);
          circle(7, -151, 5, 5, '#ffdb89');
        }
        circle(0, 0, 60, 60, night, 0, '#ae5940', 9);
        art('M-38 22V-22L0 -44L38 -22V22L0 44Z', '#bb5f41', '#ffa838', 5);
        circle(0, 0, 22, 22, '#3b2030');
      });
    });
  }
  const y = -112 + 56 * sin(t * 1.71);
  for (let d of [-1, 1]) {
    const x = 99 * d;
    line(night, 35, x, -466, x, y);
    line('#955044', 21, x, -466, x, y);
    line('#e6925e', 5, x + 5, -466, x + 5, y);
  }
  at(0, y, 1, 0, () => {
    art('M-142 -83H142L107 -3L26 15L0 46L-26 15L-107 -3Z', fade(0, -72, 0, 24, '#98503d', '#311826', '#723238'), night, 7);
    line(pale, 3, -110, -61, 110, -61);
    for (let i = -3; i <= 3; i++) line('#f48232', 12, i * 25 - 3, -42, i * 25 + 4, -14);
    art('M0 -49L34 -6L0 29L-34 -6Z', '#5f202e', '#d15f37', 5);
    art('M0 -28L20 -5L0 11L-20 -5Z', '#ffc95f');
  });
  strand('#a23920', 24, 0, y + 19, -11, -21, 16, 31, 0, 70);
  strand('#ff8a22', 17, 0, y + 19, -11, -21, 16, 31, 0, 70);
  strand('#fff5a1', 7, 0, y + 19, 3, -21, 5, 31, 3, 70);
  shine(0, 64, 176, '#ff892191');
  for (let i = 0; i < 42; i++) {
    const u = (t * 1.45 + i * 0.268) % 1;
    const x = sin(i * 51) * u * (122 + i * 4),
      v = 70 - 408 * u + 565 * u * u;
    line(i % 3 ? '#ff9929' : '#ffdf6e', 2 + (i % 3), x, v, x + sin(i * 51) * 8, v + u * 11 - 6);
  }
}
export function depthsBeyond(key, rooms) {
  const t = state.time;
  const a = rooms[0];
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (key === 'mine') {
    for (const [dx, dy, s] of [
      [1240, -360, 1.19],
      [924, 372, 0.92],
      [-665, -26, 0.77],
      [2701, 10, 0.68],
    ]) {
      if (!view(a.x + dx, a.y + dy, 558)) continue;
      at(a.x + dx, a.y + dy, s, 0, () => mill(t + dx * 0.18));
    }
  } else if (key === 'warren') {
    for (const [i, dx, dy, s] of [
      [0, 368, -540, 0.93],
      [1, -542, 346, 0.74],
      [1, 377, -582, 1.02],
      [2, 548, 268, 0.8],
    ]) {
      const h = rooms[i],
        u = t + dx;
      if (!view(h.x + dx, h.y + dy, 437)) continue;
      at(h.x + dx + 74 * sin(0.46 * u), h.y + dy + 48 * cos(0.94 * u), s, 0.47 * sin(0.5 * u), () => moth(u));
    }
  } else {
    for (const [i, dx, dy, s] of [
      [0, -584, 20, 0.89],
      [0, 493, -455, 1.06],
      [1, 433, 417, 0.84],
      [2, -429, -543, 1],
      [2, 587, 138, 0.82],
    ]) {
      const h = rooms[i],
        u = t * 0.85 + dx;
      if (!view(h.x + dx, h.y + dy, 566)) continue;
      at(h.x + dx + 69 * sin(u * 0.29), h.y + dy + 104 * sin(0.44 * u), s, 0.14 * cos(u * 0.51), () => saint(u, 1));
    }
  }
  g.restore();
}

// Faces in the greenwood, the crystal wood and the Elderheart. The trees themselves
// grow around the hollows, so a guardian can't be hidden behind a foreground crown.
const faces = [
  [-407, -418, '#153943', '#387446', '#92cc4d', '#ceff76'],
  [610, -38, '#202744', '#305170', '#67a8ac', '#8afbec'],
  [407, -418, '#4c2138', '#a34329', '#ef8e29', '#ffcd6b'],
];
export function keeperClearing(rooms, x, y) {
  return rooms.some((r, i) => Math.hypot(x - r.x - faces[i][0], (y - r.y - faces[i][1] - 60) * 0.89) < 256);
}
function spirit(i, t) {
  const [, , bark, copper, crown, light] = faces[i];
  still('covenant:root' + i, 550, 477, 289, () => {
    circle(0, 54, 260, 125, '#09172994');
    circle(0, 36, 216, 97, '#14152499', 0, copper, 7);
    both(() => {
      art(
        'M0 37Q116 -18 247 61L203 58L255 112L161 91L199 149Q76 96 39 153L-11 111Z',
        fade(0, 20, 0, 151, copper, bark),
        night,
        6,
      );
      art('M7 54Q151 17 216 51Q131 43 107 63L165 108Q52 62 7 79Z', '#d589495f');
      for (let j = 0; j < 5; j++) {
        at(33 + 35 * j, -152 + j * 11, 0.9, 1.25 * j, () => {
          art(
            'M-38 -60Q9 -93 74 -39L89 -11L65 -15Q78 25 50 65L23 51Q-27 101 -76 5Q-96 -39 -38 -60Z',
            fade(0, -79, 0, 71, crown, copper, bark),
            night,
            4,
          );
          art('M-56 -39L-34 -66L-41 -42L-16 -70L-7 -70L-13 -54L31 -68L24 -53L4 -43L-23 -29Z', light);
        });
      }
    });
    art(
      'M-163 71L-102 5L-146 -83L-98 -78L-63 -167L0 -104L70 -166L101 -89L147 -101L107 -2L157 85L88 72L0 148L-93 72Z',
      fade(-123, -99, 111, 120, copper, bark, '#211c35'),
      night,
      8,
    );
    both(() => {
      art('M12 -65L148 -108L117 -50L65 -14L28 -25L38 11L21 68L17 4Z', fade(0, -106, 0, 21, crown, copper, bark), night, 4);
      art('M25 70L74 1L98 -14L90 35L65 64L68 42Z', copper, night, 3);
      line(crown, 3, 26, -51, 51, -41, 94, -60, 123, -87);
      line(copper, 4, 21, 96, 79, 60, 108, 62);
      art('M27 -27Q91 -37 101 -47Q72 8 27 -27Z', night, night, 4);
    });
    art('M0 -151L29 -84L12 -36L23 40L0 89L-23 40L-12 -36L-29 -84Z', bark, copper, 4);
    art('M0 -126L16 -84L0 -43L-16 -84Z', light);
    art('M0 -97L8 -80L0 -63L-8 -80Z', bark);
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 29,
        y = 40 - Math.abs(x) * 0.48;
      circle(x, y, 7, 16, copper, -x * 0.009);
    }
  });
  const open = 0.15 + 0.85 * Math.min(1, (1 - Math.cos(t * 0.94)) * 15);
  shine(0, -78, 98 + 14 * sin(t * 2), light + '65');
  both((d) => {
    at(61, -25, 1, -0.3, () => {
      g.scale(1, open);
      art('M-24 -5L23 -4Q0 22 -24 -5Z', light);
      circle(3 * sin(t) * d, 0, 4, 10, night);
    });
    shine(66, -27, 57, light + '69');
    for (let j = 0; j < 6; j++) {
      const x = 160 + 15 * j,
        y = -111 - (j % 3) * 11;
      const q = sin(t + j) * 8,
        k = 65 + 68 * sin(j * 1.7);
      strand(bark, 5, x, y, x + q, y + 24, x + q, k - 29, x + q * 2, k);
      circle(x + q * 2, k, 5, 11, light, -q * 0.06);
      shine(x + q * 2, k, 27, light + '88');
    }
    for (let j = 0; j < 12; j++) {
      const q = (t * 0.103 + j * 0.083) % 1;
      const x = 134 + 87 * cos(j * 1.45 + t * 0.57) + 35 * sin(t + q * 7.1);
      at(x, q * 418 - 277, Math.sin(q * Math.PI), t * 1.58 + j, () => {
        art('M0 -11Q16 -7 0 13Q-12 3 0 -11Z', crown, bark, 1);
      });
    }
  });
}
export function elderCanopy(rooms) {
  rooms.forEach((r, i) => {
    const x = r.x + faces[i][0],
      y = r.y + faces[i][1];
    if (view(x, y, 315)) at(x, y, 1, 0, () => spirit(i, state.time + i));
  });
}
