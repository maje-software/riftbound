// Vesperra's ports, signal bells, airborne wildlife and the three decks of the Mercy.
import { ctx as g, W, H, cam } from './canvas.js';
import { oval as o, line as l, shape as p } from './horses.js';
import { glow, shade, plaque } from './landscape.js';
import { drawPeople } from './quests.js';
import { state, player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { villages, bells, secrets } from '../world/coast.js';
import { decks, sea, landing, anchorage, wreck, land } from '../world/tide.js';
const ink = '#211a29',
  pale = '#ffeeae',
  brass = '#f0aa4d',
  seafoam = '#7de8cb';
const visible = (h, r = 130) => Math.abs(h.x - cam.x - W / 2) < r + W / 2 && Math.abs(h.y - cam.y - H / 2) < r + H / 2;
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
function house(x, y, i, scale, feature = false) {
  const [dark, tile, hi] = [
    ['#1b3645', '#2b788a', '#8fd8c2'],
    ['#7c3231', '#c25435', '#ffc775'],
    ['#173e39', '#397964', '#c0dc9c'],
    ['#354365', '#556ead', '#d0e2ed'],
    ['#733749', '#bb405b', '#ffab7d'],
    ['#452f53', '#785482', '#ceaced'],
  ][i];
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  shade(9, 2, 96, 22);
  const tower = feature && (i === 3 || i === 1 || i === 5);
  const top = tower ? -141 : -72;
  if (feature && i === 4) {
    rect(-57, -145, 35, 85, ink);
    rect(-52, -145, 25, 82, '#834745');
    for (let s = 0; s < 8; s++) {
      const y = (state.time * 40 + s * 12) % 96;
      o(-40 + Math.sin(y / 25) * 18, -145 - y, 7 + y * 0.14, 5 + y * 0.12, '#e8e0c52b');
    }
  }
  p(ink, [-75, 5], [-67, top], [67, top], [75, 5]);
  p('#b67649', [-70, 1], [-62, top + 4], [62, top + 4], [70, 1]);
  p('#d7ad75', [-67, -7], [-62, top + 4], [51, top + 4], [22, -7]);
  for (let j = top + 5; j < 0; j += 22) {
    l('#936049', 2, [-66, j], [64, j]);
    rect((j % 44 === -1 ? 1 : -1) * 30, j, 2, 16, '#9a6342');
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
  if (feature) flag(-12, top - 58, tile);
  if (feature && i === 1) {
    g.translate(0, -102);
    g.rotate(state.time * 0.44);
    for (let j = 0; j < 4; j++) {
      g.rotate(Math.PI / 2);
      l(ink, 7, [0, 0], [0, -89]);
      p(ink, [-2, -90], [25, -86], [15, -25], [-2, -13]);
      p('#f0d49a', [3, -86], [21, -82], [11, -27], [3, -22]);
      for (let y = 32; y < 88; y += 12) l('#b17447', 2, [0, -y], [y * 0.23, -y]);
    }
    o(0, 0, 10, 10, ink);
    o(0, 0, 6, 6, brass);
  } else if (tower) {
    rect(-47, -128, 94, 39, ink);
    rect(-42, -125, 84, 32, i === 3 ? '#c7fff9' : '#fceaaa');
    for (let a = -24; a <= 24; a += 24) rect(a, -125, 5, 36, ink);
    glow(0, -110, 105, i === 3 ? '#7febf1' : '#fea83c', 0.82);
  }
  g.restore();
}
function berth(h, side) {
  g.save();
  g.translate(h.x, h.y);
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
  plaque(side ? 'RETURN · BELLHAVEN' : 'DUNGEON · THE STRANDED MERCY', h.x, h.y + 41, seafoam);
}
function town(h, i) {
  const { x, y } = h;
  if (!visible(h, 610)) return;
  g.save();
  g.translate(x, y);
  for (let j = 0; j < 5; j++) o(0, -21, 335 - j * 32, 170 - j * 11, '#f1b07415');
  for (let j = -12; j < 12; j++) {
    const end = Math.cos(j * 2.1 + i) * 9;
    o(j * 21, 83 + end, 9, 4, '#36233660');
    o(j * 21, 81 + end, 9, 3, '#e7c08d9b');
  }
  if (!i) {
    house(-316, -114, 0, 0.9);
    house(-41, -122, 4, 1.08, true);
    house(204, -102, 0, 0.77);
    house(372, -31, 0, 0.64);
    for (const x of [-208, 94]) {
      l(ink, 7, [x, -29], [x, -132]);
      l('#563637', 4, [x, -29], [x, -132]);
      lantern(x, -100);
      for (let j = 0; j < 12; j++) {
        const a = x + j * 19;
        l(ink, 2, [a, -136 + Math.sin(j * 0.262) * 28], [a + 19, -136 + Math.sin((j + 1) * 0.262) * 28]);
        p(
          [brass, '#c95368', seafoam][j % 3],
          [a, -136 + Math.sin(j * 0.262) * 28],
          [a + 16, -136 + Math.sin((j + 1) * 0.262) * 28],
          [a + 9, -122 + Math.sin(j * 0.262) * 28],
        );
      }
    }
  } else {
    house(-70, -92, i, 0.93, true);
    house(101, -72, i, 0.62);
    if (i === 2)
      for (let j = 0; j < 7; j++) {
        l(ink, 12, [-164 + j * 7, -20], [-136 + j * 7, 8]);
        l('#b58155', 7, [-164 + j * 7, -20], [-136 + j * 7, 8]);
      }
    for (const s of [-1, 1]) {
      l(ink, 7, [s * 176, 6], [s * 176, -85]);
      lantern(s * 176, -63);
      if (i % 2 === 1) flag(s * 176, -76, i === 1 ? '#c6503d' : '#2b788a');
    }
  }
  plaque(h.name.toUpperCase(), 0, -(i === 1 || i === 3 || i === 5 ? 364 : 298));
  g.restore();
}
function deckPaint(h, i) {
  if (!visible(h, 512)) return;
  const { x, y, rx, ry } = h;
  if (i && sea.deck >= i) {
    rect(x - 576, y - 74, 203, 148, ink);
    for (let j = 0; j < 11; j++) rect(x - 574 + j * 18, y - 71, 16, 142, '#a16c47');
    for (const s of [-1, 1]) l(brass, 5, [x - 575, y + 70 * s], [x - 390, y + 70 * s]);
  }
  g.save();
  g.translate(x, y);
  o(0, 9, rx + 12, ry + 12, '#58c7b4');
  o(0, 0, rx + 9, ry + 9, ink);
  o(0, 0, rx, ry, '#69413a');
  g.save();
  g.beginPath();
  g.ellipse(0, 0, rx - 9, ry - 9, 0, 0, Math.PI * 2);
  g.clip();
  for (let j = -12; j <= 12; j++) {
    rect(-440, j * 28, 880, 26, j % 3 === 0 ? '#875441' : '#925f4b');
    for (let k = -4; k < 4; k++) rect(k * 186 + Math.sin(j * 47) * 150, j * 28, 4, 26, '#553a34');
    l('#da986352', 1, [-430, j * 28 + 1], [430, j * 28 + 1]);
  }
  o(0, 0, rx, ry, '#1724354d');
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const u = a * 220,
        v = b * 200;
      for (let j = 0; j < 3; j++) {
        rect(u - 24 + j * 21, v - 21 + j * 9, 36, 36, ink);
        rect(u - 21 + j * 21, v - 18 + j * 9, 30, 29, '#926240');
        l('#cf9562', 4, [u - 20 + j * 21, v - 16 + j * 9], [u + 8 + j * 21, v + 9 + j * 9]);
      }
      lantern(u - 25, v - 39);
    }
  if (i === 1) {
    for (let j = 0; j < 8; j++) {
      o(Math.sin(j * 411) * 176, Math.cos(j * 145) * 232, 70, 24, '#27506982');
    }
  }
  for (let j = 0; j < 8; j++) {
    g.rotate(Math.PI / 4);
    p('#fcd36a68', [-12, -30], [0, -154], [12, -30], [0, 0]);
    l('#30262aab', 4, [0, 0], [0, -135]);
  }
  ring(0, 0, 138, '#ffe89876');
  ring(0, 0, 159, '#312e39a8', 7);
  g.restore();
  for (const s of [-1, 1]) {
    for (let j = -5; j < 6; j++) {
      const a = j * 0.212;
      o(Math.sin(a) * rx, s * Math.cos(a) * ry, 10, 10, ink);
      o(Math.sin(a) * rx, s * Math.cos(a) * ry, 6, 6, brass);
    }
  }
  plaque(h.name.toUpperCase(), 0, -224, pale);
  if (i === 2 && sea.crossing === 'clear') {
    glow(0, 0, 110, seafoam, 0.8);
    ring(0, 0, 55, seafoam);
    plaque('E · BELLHAVEN', 0, 62, seafoam);
  }
  g.restore();
}
function bell(b) {
  if (!visible(b)) return;
  g.save();
  g.translate(b.x, b.y);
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
  plaque(b.name.toUpperCase(), b.x, b.y + 24);
}
function flotsam(h, i) {
  if (!visible(h) || progress().bosses.includes('drift' + i)) return;
  g.save();
  g.translate(h.x, h.y);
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
  villages.forEach(town);
  bells.forEach(bell);
  secrets.forEach(flotsam);
  decks.forEach(deckPaint);
  for (const h of [anchorage, landing]) if (visible(h)) berth(h, h === landing);
  for (let i = 0; i < 8; i++) {
    const x = cam.x + ((i * 641 + state.time * 39) % W),
      y = cam.y + ((i * 433) % H) + Math.sin(state.time + i) * 25;
    const flap = 4 + Math.sin(state.time * 4 + i) * 7;
    l('#eeeabd88', 2, [x - 12, y - flap], [x - 3, y - 4], [x, y], [x + 6, y - 5], [x + 13, y - flap]);
  }
  if (!wreck(player)) drawPeople();
  g.restore();
}
export function chartWreck(c, X, Y, scale, names) {
  c.save();
  c.strokeStyle = '#f6be7a';
  c.lineWidth = 1.4;
  for (const [i, h] of decks.entries()) {
    if (i && sea.deck >= i) {
      c.beginPath();
      c.moveTo(X(decks[i - 1].x), Y(h.y));
      c.lineTo(X(h.x), Y(h.y));
      c.stroke();
    }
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
