// The two expeditionary fleets, their pontoons and the arrival arches of the flood valley.
import { ctx as g, inView } from './canvas.js';
import { state } from '../core/state.js';
import {
  at,
  art,
  blaze,
  box,
  bronze,
  circle,
  dusk,
  fade,
  line,
  lords,
  pearl,
  pennant,
  seal,
  shine,
  still,
} from './battlePaint.js';

function rig(side, x, y, size) {
  const f = lords[side],
    sun = side === 'sun';
  at(x, y, size, 0, () => {
    line(dusk, 10, 0, -224, 0, -8);
    line('#8e573c', 6, -1, -224, -1, -8);
    line('#cf9748', 2, -2, -224, -2, -8);
    for (const sign of [-1, 1]) {
      const x = sign * 88;
      line('#38242f', 2, 0, -181, x, -18);
      line('#512b32', 1.8, 0, -155, x * 0.63, -21);
      for (let j = 1; j < 8; j++) {
        const u = j / 8;
        line('#614139', 2, u * x, -181 + u * 163, u * x * 0.63, -155 + u * 134);
      }
    }
    art('M-19 -178H19L13 -163L-12 -163Z', '#8b4b38', dusk, 3);
    line(f.edge, 3, -17, -175, 17, -175);
    if (sun) {
      line(dusk, 8, -72, -151, 73, -151);
      line('#c18749', 4, -72, -152, 73, -152);
      art(
        'M-65 -149H67Q41 -108 68 -46Q7 -82 -67 -43Q-98 -89 -65 -149Z',
        fade(-72, 0, 66, 0, '#a56840', '#fff5c5', '#edd794', '#bc8056'),
        dusk,
        3,
      );
      art(
        'M-43 -149H44Q23 -110 43 -60Q-5 -79 -46 -58Q-76 -98 -43 -149Z',
        fade(-55, -108, 45, -110, f.shade, '#cc3941', f.cloth, f.shade),
        bronze,
        2,
      );
      art('M-64 -145Q-94 -94 -67 -53L-63 -86L-58 -73Q-70 -119 -56 -145Z', '#ffdd9e83');
      seal(side, -7, -107, 2.85, pearl);
    } else {
      line(dusk, 8, -80, -100, 50, -190);
      line('#c18749', 4, -80, -101, 50, -191);
      art(
        'M-74 -101L48 -183Q19 -117 74 -37Q12 -72 -74 -48Q-85 -77 -74 -101Z',
        fade(-79, 0, 66, 0, '#4b8e98', '#e8faed', '#9cd4ce'),
        dusk,
        3,
      );
      art(
        'M-60 -106L33 -169Q5 -122 44 -56Q6 -74 -58 -56Q-72 -86 -60 -106Z',
        fade(-58, 0, 39, 0, f.shade, '#167f94', f.cloth, f.shade),
        f.edge,
        2,
      );
      seal(side, -10, -103, 2.66);
      art('M45 -181Q23 -101 67 -49L44 -69Q24 -128 45 -181Z', '#f0fff080');
    }
  });
}
function broadside(side) {
  const f = lords[side];
  art('M-152 -66L-124 -78L-77 -67Q16 -77 121 -57L176 -74L126 -16L-144 -22Z', '#864733', dusk, 4);
  for (let j = 0; j < 6; j++) line('#c79558', 2, -128, -57 + j * 5, 122, -50 + j * 5);
  rig(side, 74, -22, 0.7);
  rig(side, -37, -22, 1);
  line(dusk, 9, 98, -34, 218, -106);
  line('#bd8f55', 5, 98, -35, 218, -107);
  line('#fcddac', 2, 76, -173, 212, -104, 162, -57);
  art('M130 -112L197 -104L130 -71Z', '#f3dca3', dusk, 2);
  art(
    'M-154 -76L-80 -62L-64 -29Q26 -16 109 -34L154 -82L190 -91L126 -4Q14 39 -127 7Z',
    fade(0, -68, 0, 26, '#83462e', '#a76643', '#483044', '#221b31'),
    dusk,
    5,
  );
  art('M-149 -69L-88 -58L-83 -25L-143 -34Z', f.cloth, f.edge, 3);
  for (let i = 0; i < 4; i++) {
    box(-143 + 14 * i, -58 + 2 * i, 9, 17, dusk);
    box(-141 + 14 * i, -56 + 2 * i, 5, 10, '#ffe182');
  }
  art('M-140 -31Q2 -1 127 -27L166 -68L128 -9Q0 19 -138 -14Z', f.shade, bronze, 3);
  art('M-128 -6Q29 28 117 -5M-148 -75L-79 -63L-63 -30Q26 -17 103 -34L151 -83L190 -93', null, f.edge, 3);
  for (let i = -4; i <= 4; i++) {
    const x = i * 27,
      y = -3 - i * i * 0.84;
    box(x - 9, y - 8, 19, 14, dusk);
    circle(x, y, 6, 6, '#645773', 0, dusk, 2);
    circle(x, y + 1, 4, 4, '#120e1b');
  }
  if (side === 'sun') art('M138 -52L152 -85L156 -110L162 -88L178 -113L173 -88L196 -92L161 -72Z', bronze, dusk, 2.4);
  else art('M122 -34Q185 -95 152 -115Q202 -98 167 -55Z', f.edge, dusk, 2.4);
  circle(-112, -21, 16, 16, f.cloth, 0, f.edge, 3);
  seal(side, -112, -22, 1);
}
function ship(side, x, y, size, fire) {
  if (!inView(x, y, 295 * size)) return;
  const t = state.time + 0.073 * x;
  at(x, y, size, 0, () => {
    if (side === 'moon') g.scale(-1, 1);
    shine(0, 15, 224, '#111527c1', 0.28);
    for (let i = 0; i < 9; i++) {
      const wave = Math.sin(i * 1.2 + t),
        a = i * 6 + 17;
      circle(wave * 31, a, 163 - i * 14, 4, i % 2 ? '#061c3f58' : '#26415181');
      line('#d5fff4ba', 2, 99 + wave * 23, a, 126 + 48 * wave, a - 2, 129 + 48 * wave, a - 2);
    }
    g.translate(0, Math.sin(t * 1.26) * 4);
    g.rotate(0.031 * Math.sin(t));
    still('ship-' + side, 460, 310, 267, () => broadside(side));
    pennant(-37, -244, side, 0.94, true);
    pennant(74, -176, side, 0.64, true);
    if (fire) {
      blaze(-95, -36, 1.62, 1);
      blaze(74, -65, 1.9, 2);
      blaze(-10, -110, 1.4, 3);
      shine(60, 5, 110, '#ff963d9e', 0.24);
    }
  });
}

function pier(side, x, y) {
  if (!inView(x, y, 360)) return;
  at(x, y, 1, 0, () => {
    if (side === 'sun') g.scale(-1, 1);
    still('dock', 760, 184, 92, () => {
      box(0, -37, 349, 99, '#1615216c');
      for (let j = 0; j < 19; j++) {
        const v = j * 18;
        box(v, -42 + (j % 3), 17, 91, j % 3 ? '#764539' : '#965939');
        box(v + 1, -42 + (j % 3), 15, 88, fade(v, -42, v, 42, '#f1c27e', '#ba8a5c', '#95573b'));
        line('#593635a3', 1, v + 4, -29, v + 6, -22, v + 4, 27);
      }
      for (const s of [-1, 1]) {
        const v = s * 39;
        line(dusk, 8, 0, v, 343, v);
        line('#ab6338', 5, 0, v - 1, 343, v - 1);
        for (let j = 0; j <= 4; j++) {
          box(j * 84 - 7, v - 21, 16, 31, '#582e34');
          box(j * 84 - 6, v - 19, 7, 23, '#a26244');
          circle(j * 84, v - 21, 9, 6, '#d79d5d', 0, dusk, 2);
        }
      }
      art('M0 -56Q42 -35 84 -56T168 -56T252 -56T336 -56', null, '#eec595', 3);
    });
  });
}
export function invasion(field) {
  pier('sun', field.x - 1450, field.y);
  pier('moon', field.x + 1450, field.y);
  for (const [idx, x, y, scale, onFire] of [
    [0, -1809, -42, 1, false],
    [1, 1820, -52, 1, false],
    [0, -1692, 310, 0.63, true],
    [1, 1518, 412, 0.61, false],
    [1, -1306, -1045, 0.82, false],
    [1, -398, -1584, 0.67, true],
    [0, -740, -696, 0.58, true],
    [0, 359, -1294, 0.82, false],
    [0, 1018, -1321, 0.65, true],
    [1, 1610, -695, 0.76, false],
    [1, 1371, 1068, 0.76, true],
    [0, 752, 1468, 0.68, false],
    [0, -88, 1343, 0.73, true],
    [1, -1149, 1338, 0.7, false],
  ])
    ship(idx ? 'moon' : 'sun', field.x + x, field.y + y, scale, onFire);
}
