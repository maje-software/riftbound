// Vesperra's ports, signal bells, airborne wildlife and the three decks of the Mercy.
import { ctx as g, W, H, cam } from './canvas.js';
import { field } from './drift.js';
import { oval as o, line as l, shape as p } from './horses.js';
import { still } from './battlePaint.js';
import { glow, shade, plaque } from './landscape.js';
import { deckPaint } from './mercy.js';
import { state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { bells, secrets, villageWall, villages } from '../world/coast.js';
import { decks, ship, landing, anchorage, land, coast } from '../world/tide.js';
import { terrainZ } from '../world/elevation.js';
const ink = '#211a29',
  pale = '#ffeeae',
  brass = '#f0aa4d',
  seafoam = '#7de8cb';
// A single projected footing per structure keeps its verticals, sign and shadow together.
const groundY = (h) => h.y - terrainZ(h.x, h.y);
const visible = (h, r = 130) => Math.abs(h.x - cam.x - W / 2) < r + W / 2 && Math.abs(groundY(h) - cam.y - H / 2) < r + H / 2;
function rect(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function ring(x, y, r, c, width = 3) {
  g.strokeStyle = c;
  g.lineWidth = width;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}
function flag(x, y, c) {
  const f = Math.sin(state.time * 3 + x + y) * 8;
  l(ink, 7, [x, y], [x, y - 58]);
  l(brass, 2, [x - 1, y], [x - 1, y - 59]);
  p(ink, [x, y - 56], [x + 57, y - 49 + f], [x + 44, y - 37 + f], [x + 54, y - 25 + f], [x, y - 25]);
  p(c, [x + 2, y - 53], [x + 52, y - 47 + f], [x + 40, y - 37 + f], [x + 49, y - 28 + f], [x + 2, y - 28]);
  ring(x + 17, y - 41, 6, pale, 2);
  o(x, y - 57, 5, 5, pale);
}
function lantern(x, y) {
  glow(x, y, 48, '#fe942b', 0.85);
  rect(x - 7, y - 11, 14, 21, ink);
  rect(x - 5, y - 7, 10, 14, '#ffac34');
  rect(x - 4, y - 5, 5, 9, '#fff1b6');
  p(ink, [x - 10, y - 8], [x, y - 17], [x + 10, y - 8]);
}
// The tiles of each village: dark, plain and lit. Bellhaven has houses of its own (render/harbours.js).
const TILES = [
  null,
  ['#7c3231', '#c25435', '#ffc775'],
  ['#173e39', '#397964', '#c0dc9c'],
  ['#354365', '#556ead', '#d0e2ed'],
  ['#733749', '#bb405b', '#ffab7d'],
  ['#452f53', '#785482', '#ceaced'],
];
const hasTower = (i) => i % 2 === 1;
// What of a village's house never moves: painted once.
function paintHouse(i) {
  const [dark, tile, hi] = TILES[i],
    top = hasTower(i) ? -141 : -72;
  shade(9, 2, 96, 22);
  if (i === 4) {
    rect(-57, -145, 35, 85, ink);
    rect(-52, -145, 25, 82, '#834745');
  }
  p(ink, [-75, 5], [-67, top], [67, top], [75, 5]);
  p('#b67649', [-70, 1], [-62, top + 4], [62, top + 4], [70, 1]);
  p('#d7ad75', [-67, -7], [-62, top + 4], [51, top + 4], [22, -7]);
  for (let j = top + 5, side = -1; j < 0; j += 22, side = -side) {
    l('#936049', 2, [-66, j], [64, j]);
    rect(side * 30, j, 2, 16, '#9a6342');
  }
  for (const s of [-1, 1]) {
    l(ink, 9, [s * 65, 2], [s * 60, top]);
    l('#744136', 5, [s * 64, 2], [s * 59, top]);
    const k = s * 42;
    rect(k - 12, -51, 25, 32, ink);
    rect(k - 9, -46, 19, 21, '#ffae40');
    rect(k - 8, -45, 13, 15, '#fff095');
    rect(k - 1, -47, 3, 25, '#693920');
    rect(k - 12, -37, 23, 3, '#693920');
    rect(k - 14, -21, 29, 4, ink);
    glow(k, -35, 32, '#ffb257', 0.38);
  }
  o(0, -28, 19, 20, ink);
  rect(-19, -29, 38, 33, ink);
  o(0, -28, 15, 16, dark);
  rect(-15, -28, 30, 27, dark);
  for (let k = -12; k < 14; k += 6) rect(k, -35, 2, 32, ink);
  o(-10, -16, 3, 3, brass);
  l(ink, 10, [-25, 3], [25, 3]);
  l('#c0956e', 5, [-24, 1], [24, 1]);
  p(
    ink,
    [-96, top + 16],
    [-60, top - 29],
    [-28, top - 68],
    [35, top - 68],
    [70, top - 24],
    [96, top + 16],
    [60, top + 10],
    [0, top + 19],
    [-65, top + 10],
  );
  for (let j = 0; j < 5; j++) {
    const a = top - 61 + j * 15,
      w = 32 + j * 10;
    p(dark, [-w, a - 1], [w, a - 1], [w + 15, a + 20], [0, a + 25], [-w - 15, a + 20]);
    p(tile, [-w, a], [w, a], [w + 12, a + 14], [0, a + 18], [-w - 12, a + 14]);
    for (let k = -w; k < w; k += 16) l(dark, 1.8, [k, a], [k * 1.12, a + 15]);
    l(hi, 2, [-w - 10, a + 12], [-16, a + 15]);
  }
  l(ink, 9, [-35, top - 61], [34, top - 61]);
  l(brass, 4, [-35, top - 63], [34, top - 63]);
  if (i === 2) {
    // The tar shed has a timber gable and split barn doors.
    p(ink, [-68, -67], [0, -128], [68, -67]);
    p('#713f35', [-57, -71], [0, -121], [57, -71]);
    l(brass, 3, [-46, -75], [0, -115], [46, -75]);
    ring(0, -90, 13, ink, 6);
    ring(0, -90, 9, brass, 3);
    rect(-27, -55, 54, 56, ink);
    for (const side of [-1, 1]) {
      rect(side * 12 - 11, -50, 21, 48, '#85482e');
      l('#daa55b', 4, [side * 20, -48], [side * 4, -6]);
    }
  } else if (i === 4) {
    for (let n = 0; n < 3; n++) {
      const x = n * 23 + 8;
      rect(x, -101, 16, 26, ink);
      rect(x + 3, -99, 10, 21, '#50c7c3');
      p(ink, [x - 4, -101], [x + 8, -116], [x + 19, -101]);
    }
    for (const x of [-68, 70]) {
      l(ink, 9, [x, 4], [x, -45], [x * 0.54, -65]);
      l('#c04b4b', 4, [x, 4], [x, -45], [x * 0.54, -65]);
    }
  } else if (i === 5) {
    o(0, top + 2, 86, 82, ink);
    o(0, top, 81, 77, dark);
    o(-8, top - 5, 69, 69, tile);
    for (let j = -2; j <= 2; j++) l(dark, 4, [0, top - 79], [26 * j, top - 43], [j * 35, top]);
    ring(0, top - 38, 18, brass);
    o(0, top - 38, 13, 13, pale);
    o(6, top - 42, 12, 12, dark);
    p(ink, [-98, top + 14], [-72, top - 6], [72, top - 6], [98, top + 14]);
    l(brass, 4, [-88, top + 10], [88, top + 10]);
    l(ink, 7, [0, top - 75], [0, top - 106]);
    ring(0, top - 108, 9, brass);
  }
  if (i === 3 || i === 5) {
    // The lamp room.
    rect(-47, -128, 94, 39, ink);
    rect(-42, -125, 84, 32, i === 3 ? '#c7fff9' : '#fceaaa');
    for (let a = -24; a <= 24; a += 24) rect(a, -125, 5, 36, ink);
    glow(0, -110, 105, i === 3 ? '#7febf1' : '#fea83c', 0.82);
  }
}
function house(i) {
  const scale = i === 2 ? 1.42 : 1.16; // the tar shed is a barn
  still('vesperra house ' + i, 244 * scale, 296 * scale, 266 * scale, () => {
    g.scale(scale, scale);
    paintHouse(i);
  });
  g.scale(scale, scale);
  if (i === 1 || i === 3) flag(-12, -199, TILES[i][1]);
  if (i === 1) {
    // The sails of the mill.
    g.translate(0, -102);
    g.rotate(state.time * 0.44);
    still('vesperra sails', 192, 192, 96, () => {
      for (let j = 0; j < 4; j++) {
        g.rotate(Math.PI / 2);
        l(ink, 7, [0, 0], [0, -89]);
        p(ink, [-2, -90], [25, -86], [15, -25], [-2, -13]);
        p('#f0d49a', [3, -86], [21, -82], [11, -27], [3, -22]);
        for (let y = 32; y < 88; y += 12) l('#b17447', 2, [0, -y], [y * 0.23, -y]);
      }
      o(0, 0, 10, 10, ink);
      o(0, 0, 6, 6, brass);
    });
  }
  if (i === 4)
    for (let s = 0; s < 8; s++) {
      const y = (state.time * 40 + s * 12) % 96;
      o(-40 + Math.sin(y / 25) * 18, -145 - y, 7 + y * 0.14, 5 + y * 0.12, '#e8e0c52b');
    }
}
function berth(h, side) {
  const y = groundY(h);
  g.save();
  g.translate(h.x, y);
  if (!side) {
    // The boarding prompt belongs on solid stone. The boat rides below the quay.
    l(ink, 5, [0, -112], [9, -78], [28, -52]);
    l(brass, 2, [0, -112], [9, -78], [28, -52]);
    o(28, -52, 7, 5, ink);
    o(28, -54, 5, 3, brass);
    g.translate(0, -114);
  }
  o(-8, 4, 80, 36, '#132943a6');
  o(-8, 4, 77, 32, '#178488');
  o(-8, 4, 68, 27, '#184862');
  g.translate(0, 2.7 * Math.sin(state.time * 2));
  g.rotate(-0.1);
  p(ink, [-66, -10], [1, -28], [59, -11], [31, 15], [-25, 16]);
  p('#ac5f39', [-56, -8], [1, -22], [51, -9], [30, 10], [-21, 11]);
  p('#462334', [-54, -8], [-8, -18], [43, -8], [9, 0], [-33, 0]);
  l('#ffce8b', 4, [-60, -9], [-12, 4], [39, -2], [54, -10]);
  l(ink, 6, [-5, -6], [-5, -78]);
  p('#ffeed5', [-2, -74], [37, -22], [-3, -22]);
  p('#c04a4c', [2, -65], [32, -25], [4, -25]);
  lantern(-35, -26);
  g.restore();
  plaque(side ? 'RETURN · BELLHAVEN' : 'DUNGEON · THE STRANDED MERCY', h.x, y + 41, seafoam);
}
// The work yard of each village: what of it never moves.
function paintYard(i) {
  shade(0, 10, 133, 32);
  if (i === 1) {
    // Honeywell's apiary and open-sided honey stall.
    for (const x of [-86, 72]) {
      rect(x, -128, 12, 133, ink);
      rect(x + 2, -126, 5, 120, '#be7751');
    }
    rect(-109, -52, 212, 59, ink);
    rect(-105, -46, 204, 47, '#784531');
    for (let x = -92; x < 98; x += 27) rect(x, -43, 23, 39, '#aa6737');
    for (let j = 0; j < 9; j++) {
      const x = -111 + j * 25,
        c = j % 2 ? '#d55e33' : '#ffe2a3';
      p(ink, [x, -104], [x * 0.76, -152], [(x + 26) * 0.76, -152], [x + 26, -104]);
      p(c, [x + 1, -105], [x * 0.76 + 2, -148], [(x + 23) * 0.76, -148], [x + 24, -105]);
      o(x + 12, -104, 13, 14, ink);
      o(x + 12, -105, 11, 11, c);
      o(x + 12, -66, 10, 14, ink);
      o(x + 12, -65, 8, 10, '#da761b');
      o(x + 10, -69, 4, 4, pale);
      rect(x + 5, -84, 14, 6, '#b87846');
    }
    for (const x of [-136, 136]) {
      for (let j = 0; j < 6; j++) {
        o(x, 10 - j * 8, 34 - j * 3, 13, ink);
        o(x, 8 - j * 8, 32 - j * 3, 10, '#d39331');
        o(x - 8, 6 - j * 8, 18 - j * 2, 5, '#ffe390');
      }
      o(x, -1, 8, 7, ink);
    }
  } else if (i === 2) {
    // The frame that a vat of pine pitch hangs from.
    for (const [a, b] of [
      [
        [-86, 5],
        [-61, -190],
      ],
      [
        [-60, -154],
        [104, -193],
      ],
      [
        [-67, -67],
        [29, -170],
      ],
      [
        [-55, -93],
        [1, 7],
      ],
    ]) {
      l(ink, 22, a, b);
      l('#945539', 15, a, b);
      l('#d49655', 4, a, b);
    }
    ring(85, -188, 13, brass, 4);
    for (let j = 0; j < 5; j++) {
      const x = -123 + j * 17;
      l(ink, 19, [x, -32], [x + 69, 10]);
      l('#7a492e', 14, [x, -32], [x + 69, 10]);
      o(x + 69, 10, 6, 6, '#ffc67f');
    }
  } else if (i === 3) {
    // The observatory sits on a piled deck at the cliff edge.
    for (const x of [-73, 10, 85]) {
      o(x, 82, 22, 6, '#e7f8ff55');
      l(ink, 15, [x, -5], [x, 80]);
      l('#ad7142', 9, [x, 1], [x, 76]);
    }
    for (let x = -125; x < 122; x += 18) {
      rect(x, -80, 18, 125, ink);
      rect(x + 1, -77, 16, 117, (x + 125) % 72 === 54 ? '#906044' : '#af7450');
      rect(x + 2, -76, 14, 3, '#f7bf80');
      o(x + 10, 33, 2, 2, ink);
    }
    l(ink, 7, [-126, 42], [125, 42]);
    for (let j = 0; j < 4; j++) {
      o(0, 6 - j * 12, 114 - j * 7, 33, ink);
      o(0, 2 - j * 12, 111 - j * 7, 31, '#59688b');
      o(0, -4 - j * 12, 108 - j * 7, 27, '#a4b8ca');
    }
    for (const x of [-63, 0, 63]) {
      l(ink, 15, [x, -29], [0, -103]);
      l('#ad724d', 9, [x, -29], [0, -103]);
    }
  } else if (i === 4) {
    // A kiln and a row of bottles.
    rect(-127, -148, 37, 123, ink);
    rect(-122, -142, 27, 118, '#953e42');
    rect(-128, -51, 110, 61, ink);
    o(-71, -49, 79, 73, ink);
    o(-71, -49, 74, 69, '#b5503d');
    for (let j = 0; j < 6; j++) rect(-122, -103 + j * 16, 102, 4, '#74303a');
    for (let j = 0; j < 7; j++) {
      const a = Math.PI + (j * Math.PI) / 6;
      l('#773735', 16, [-71 + 52 * Math.cos(a), -35 + 52 * Math.sin(a)], [-71 + 66 * Math.cos(a), -35 + 66 * Math.sin(a)]);
    }
    rect(-150, -4, 154, 20, ink);
    rect(-145, -1, 144, 13, '#83413a');
    o(-71, -33, 47, 48, ink);
    o(-71, -32, 41, 41, '#ff6a17');
    glow(-71, -36, 123, '#ff782a', 0.7);
    rect(6, -22, 137, 37, ink);
    rect(10, -17, 129, 22, '#864832');
    for (let j = 0; j < 5; j++) {
      const x = 22 + j * 26,
        c = ['#b04168', '#e39847', '#27baa9', '#926ab5', '#5694be'][j];
      rect(x - 5, -58 - j * 4, 10, 26 + j * 4, c);
      o(x, -36, 12, 15, ink);
      o(x, -36, 10, 13, c);
      o(x - 3, -41, 3, 5, pale);
    }
  } else {
    // Widows’ Watch, a memorial made from the upturned ribs of lost keels.
    for (let j = -2; j <= 2; j++) {
      const x = j * 54,
        y = -10 - Math.cos(j) * 32;
      o(x, y, 24, 10, '#33263f');
      p(ink, [x - 18, y], [x - 13, y - 56], [x, y - 69], [x + 14, y - 56], [x + 18, y]);
      p('#95829d', [x - 14, y - 3], [x - 9, y - 54], [x, y - 62], [x + 11, y - 54], [x + 13, y - 3]);
      ring(x, y - 40, 7, '#483556');
      l('#483556', 3, [x - 6, y - 24], [x + 6, y - 24]);
      lantern(x + 12, y - 5);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = (153 - j * 17) * s;
        const pts = [
          [x, 7],
          [x * 0.95, -83],
          [x * 0.55, -157 + j * 19],
          [0, -206 + j * 19],
        ];
        l(ink, 16, ...pts);
        l('#815141', 10, ...pts);
        l('#dfaa6b', 3, ...pts);
      }
    }
    l(ink, 5, [0, -191], [0, -153]);
    ring(0, -132, 25, ink, 11);
    ring(0, -132, 25, brass, 5);
    glow(0, -132, 60, '#ce7afe', 0.84);
    o(0, -131, 10, 12, '#ffeaf9');
  }
}
function paintTelescope() {
  for (let j = 0; j < 4; j++) {
    const x = -75 + j * 47,
      r = 14 + j * 6;
    rect(x, -r, 49, r * 2, ink);
    rect(x + 2, -r + 4, 44, r * 2 - 8, '#22516a');
    rect(x + 2, -r + 4, 44, 6, '#5fbebf');
    rect(x, -r - 2, 8, 2 * r + 4, brass);
  }
  o(114, 0, 17, 35, ink);
  o(114, 0, 13, 31, brass);
  o(117, 0, 10, 26, '#2284a4');
  o(120, -9, 6, 13, '#abffff');
  o(0, 0, 16, 16, ink);
  o(0, 0, 11, 11, brass);
}
function yard(i) {
  const t = state.time;
  still('vesperra yard ' + i, 350, 310, 218, () => paintYard(i));
  if (i === 1) {
    for (const x of [-136, 136])
      for (let j = 0; j < 4; j++) o(x + Math.sin(t * 3 + j * 2) * 27, -47 - 7 * j + Math.sin(4 * t + j) * 7, 3, 2, pale); // bees
  } else if (i === 2) {
    // Pine pitch drains into a suspended iron vat.
    const y = -51 + 8 * Math.sin(1.5 * t);
    l(ink, 5, [85, -190], [85, y - 45], [37, y]);
    l(ink, 4, [85, y - 45], [129, y]);
    o(85, y + 7, 48, 37, ink);
    o(85, y + 6, 42, 32, '#424250');
    o(85, y, 52, 17, '#e2803a');
    o(85, y, 46, 13, ink);
    for (let j = 0; j < 12; j++) {
      const v = (t * 0.38 + j / 12) % 1;
      o(84 + Math.sin(6 * v + j) * 25, y - 116 * v, 6 + 16 * v, 6 + 9 * v, '#b6caae38');
    }
  } else if (i === 3) {
    // Gull Tower's brass glass follows the sky.
    g.translate(0, -104);
    g.rotate(-0.56 + 0.22 * Math.cos(0.85 * t));
    still('vesperra telescope', 268, 74, 37, paintTelescope);
  } else if (i === 4) {
    // The fire and a blowing iron in it.
    for (let j = 0; j < 7; j++) o(-101 + j * 10, -23, 9, 14 + 10 * Math.sin(j + 8 * t), '#fff2a3');
    l(ink, 8, [-48, -41], [84, -104]);
    l(brass, 3, [-48, -42], [84, -105]);
    o(-49, -40, 16, 16, pale);
  }
}
// The cobbles of each village: their shadows and the two shades of stone, as one path each. None overlaps another.
const cobbles = new Map();
function layCobbles(h, i) {
  const [shadow, pale, dark] = [new Path2D(), new Path2D(), new Path2D()];
  for (let row = -6; row < 6; row++) {
    for (let col = -10; col <= 10; col++) {
      const seed = Math.sin(72 * row + 19 * col + i);
      const x = col * 39 + 19 * (row % 2),
        y = row * 23 - 20;
      if (Math.hypot(x / 410, y / 177) > 1 + seed * 0.1 || !coast(h.x + x, h.y + y, 38)) continue;
      shadow.addPath(new Path2D(`M${x - 18} ${y}l7 -10l29 1l-1 21h-33Z`));
      (seed > 0.2 ? pale : dark).addPath(new Path2D(`M${x - 18} ${y - 2}l7 -9l29 1l-1 18h-33Z`));
    }
  }
  return [
    ['#35273452', shadow],
    ['#e9bb8c63', pale],
    ['#be93795f', dark],
  ];
}
// A lamp post of the square, its foot at (0, 0).
function paintLamp() {
  l(ink, 9, [0, 0], [0, -95]);
  l('#aa704a', 4, [0, -4], [0, -95]);
  lantern(0, -70);
}
function town(h, i) {
  if (!visible(h, 670)) return;
  g.save();
  g.translate(h.x, groundY(h));
  let stones = cobbles.get(i);
  if (!stones) cobbles.set(i, (stones = layCobbles(h, i)));
  for (const [colour, path] of stones) {
    g.fillStyle = colour;
    g.fill(path);
  }
  g.restore();
  for (const [place, paint] of [
    [h.house, house],
    [h.yard, yard],
  ]) {
    g.save();
    g.translate(place.x, groundY(place));
    paint(i);
    g.restore();
  }
  for (const s of [-1, 1]) {
    const x = h.x + s * 330;
    if (!coast(x, h.y, 42)) continue;
    g.save();
    // Where a building stands at this side it goes to the front corner of the square.
    g.translate(x, groundY(h) + (villageWall(x, h.y, 40) ? 104 : 12));
    still('vesperra lamp', 100, 124, 120, paintLamp);
    if (s === -1) flag(0, -94, ['', '#c6503d', '#307561', '#2b788a', '#ee7257', '#7563a5'][i]);
    g.restore();
  }
  plaque(h.name.toUpperCase(), h.x, Math.min(groundY(h) - 396, groundY(h.house) - 320));
}
function gangway(h, i) {
  if (!i || ship.deck < i) return;
  const prev = decks[i - 1];
  // Extend the boards under both curved rims. The centreline follows the same grade as the walkable floor.
  const start = prev.x + prev.rx - 64,
    end = h.x - h.rx + 64;
  if (start > cam.x + W || end < cam.x || !visible(h, h.x - start + 180)) return;
  const count = Math.ceil((end - start) / 18),
    edge = [];
  for (let j = 0; j <= count; j++) {
    const x = start + ((end - start) * j) / count;
    edge.push([x, h.y - terrainZ(x, h.y)]);
  }
  for (let j = 0; j < count; j++) {
    const [x, y] = edge[j],
      [u, v] = edge[j + 1];
    p(ink, [x - 1, y - 77], [u + 1, v - 77], [u + 1, v + 84], [x - 1, y + 84]);
    p('#5b3730', [x, y + 74], [u - 2, v + 74], [u - 2, v + 81], [x, y + 81]);
    p(j % 3 ? '#aa7147' : '#97603e', [x, y - 74], [u - 2, v - 74], [u - 2, v + 74], [x, y + 74]);
    l('#d99857', 2, [x + 2, y - 68], [x + 2, y + 68]);
    for (const side of [-1, 1]) o(x + 8, y + side * 59, 2, 2, ink);
  }
  for (const side of [-1, 1]) {
    const points = edge.map(([x, y]) => [x, y + 71 * side]);
    l(ink, 8, ...points);
    l(brass, 4, ...points);
  }
}
function bell(b) {
  if (!visible(b)) return;
  const y = groundY(b);
  g.save();
  g.translate(b.x, y);
  shade(0, 2, 42, 9);
  for (const d of [-1, 1]) {
    l(ink, 12, [d * 35, 0], [d * 35, -88]);
    l('#ad6641', 6, [d * 35, 0], [d * 35, -86]);
  }
  l(ink, 11, [-46, -82], [46, -82]);
  l(brass, 5, [-46, -84], [46, -84]);
  g.save();
  g.translate(0, -80);
  g.rotate(Math.sin(state.time * 1.6 + b.x) * 0.12);
  l(ink, 5, [0, -4], [0, 19]);
  o(0, 52, 7, 7, '#ffa437');
  p(ink, [-26, 51], [-15, 34], [-14, 17], [0, 8], [14, 17], [15, 34], [26, 51]);
  p(brass, [-20, 47], [-11, 32], [-10, 19], [0, 12], [11, 19], [12, 32], [20, 47]);
  l(pale, 4, [-14, 39], [-7, 22]);
  l(pale, 4, [-20, 47], [20, 47]);
  g.restore();
  g.restore();
  plaque(b.name.toUpperCase(), b.x, y + 24);
}
function flotsam(h, i) {
  if (!visible(h) || progress().bosses.includes('drift' + i)) return;
  g.save();
  g.translate(h.x, groundY(h));
  glow(0, -9, 54, '#ffd262', 0.67);
  o(0, 0, 28, 10, '#19182966');
  rect(-17, -27, 34, 27, '#603d35');
  rect(-13, -26, 26, 25, '#b2733f');
  for (const y of [-24, -6]) rect(-18, y, 36, 4, '#383744');
  g.rotate(0.36);
  rect(-6, -46, 12, 28, seafoam);
  rect(-3, -54, 6, 10, '#bc7941');
  rect(-4, -42, 8, 12, pale);
  g.restore();
}
export function drawVesperra() {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  villages.forEach((v, i) => {
    if (i) town(v, i);
  });
  bells.forEach(bell);
  secrets.forEach(flotsam);
  decks.forEach(gangway);
  decks.forEach(deckPaint);
  for (const h of [anchorage, landing]) if (visible(h)) berth(h, h === landing);
  // This pass is already in world coordinates. The gulls move on a fixed near plane,
  // so crossing a screen edge or changing zoom cannot reshuffle the flock.
  for (let i = 0; i < 8; i++) {
    const t = state.time,
      x = i * 641 + t * (33 + (i % 4) * 4),
      y = i * 433 + Math.sin(t + i) * 25,
      flap = 4 + Math.sin(t * 4 + i) * 7;
    field(x, y, 1.06, 1580, 940, 18, 15, (u, v) => {
      const a = u + cam.x,
        b = v + cam.y;
      l('#eeeabd88', 2, [a - 12, b - flap], [a - 3, b - 4], [a, b], [a + 6, b - 5], [a + 13, b - flap]);
    });
  }
  g.restore();
}
export function chartWreck(c, X, Y, scale, names) {
  c.save();
  c.strokeStyle = '#f6be7a';
  c.lineWidth = 1.4;
  for (let i = 1; i < decks.length && i <= ship.deck; i++) {
    c.beginPath();
    c.moveTo(X(decks[i - 1].x), Y(decks[i - 1].y));
    c.lineTo(X(decks[i].x), Y(decks[i].y));
    c.stroke();
  }
  for (const h of decks) {
    c.beginPath();
    c.ellipse(X(h.x), Y(h.y), h.rx * scale, h.ry * scale, 0, 0, Math.PI * 2);
    c.fillStyle = '#7e5040';
    c.fill();
    c.stroke();
  }
  for (const [i, h] of villages.entries()) {
    if (i) {
      c.beginPath();
      c.moveTo(X(h.x), Y(h.y));
      c.lineTo(X(land[i].x), Y(land[i].y));
      c.stroke();
    }
    c.fillStyle = '#ffe2a4';
    c.fillRect(X(h.x) - 3, Y(h.y) - 3, 6, 6);
    if (names && scale > 0.18) {
      c.textAlign = 'center';
      c.font = 'bold 12px Georgia';
      c.fillText(h.name, X(h.x), Y(h.y) + 24);
    }
  }
  c.textAlign = 'center';
  c.fillStyle = '#fff3cd';
  c.font = 'bold 14px Georgia';
  c.fillText('The Stranded Mercy', X(decks[1].x), Y(decks[1].y) - 14);
  for (const [n, h] of [anchorage, landing].entries()) {
    c.fillStyle = seafoam;
    c.fillRect(X(h.x) - 5, Y(h.y) - 5, 10, 10);
    if (names) {
      c.fillStyle = pale;
      c.fillText(n ? 'To quay' : 'Skiff', X(h.x), Y(h.y) + 21);
    }
  }
  c.restore();
}
