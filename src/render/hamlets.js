// Hand-painted market cottages with stepped slate roofs, thatch, tavern signs and flower boxes.
// All coordinates are relative to a building’s front step, including the live lights.
import { light as halo } from './gradients.js';
const kits = new WeakMap(); // 2D context -> the tools that paint on it
export function atelier(g) {
  let kit = kits.get(g);
  if (!kit) kits.set(g, (kit = toolsFor(g)));
  return kit;
}
function toolsFor(g) {
  const ink = '#21192c',
    honey = '#ffcd68';
  function block(x, y, w, h, c, edge = ink) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1.35;
      g.strokeRect(x, y, w, h);
    }
  }
  function tile(c, pts, edge = ink, w = 1.7) {
    g.fillStyle = c;
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.closePath();
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function line(c, w, ...pts) {
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }
  const light = (x, y, r, c = '#ffab35') => halo(g, x, y, r, c + 'ba', 1, 0.1);
  function window(x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    block(-8, -11, 16, 21, '#412533');
    block(-6, -9, 12, 16, '#ed7c2a');
    block(-5, -8, 10, 10, honey, null);
    block(-5, -8, 4, 7, '#fff1a8', null);
    block(-0.8, -10, 1.7, 18, '#6b3131', null);
    block(-7, -2, 14, 2, '#653032', null);
    block(-10, 8, 20, 3, '#956038');
    light(0, -3, 23, '#ffb034');
    g.restore();
  }
  function flowers(x, y, s = 1) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    tile('#85482a', [-15, -6, 15, -6, 12, 1, -13, 1]);
    line('#e29c58', 2, -14, -4, 14, -4);
    for (let i = -3; i <= 3; i++) {
      const v = -7 + Math.sin(i * 7) * 2;
      oval(i * 4, v, 5, 3.4, '#20483a');
      oval(i * 4 - 1, v - 2, 3.5, 2.8, '#74973c');
      oval(i * 4 - 1, v - 4, 2.1, 2.2, i % 2 ? '#ffc850' : '#f36b59');
    }
    g.restore();
  }
  return { block, tile, line, oval, light, window, flowers, ink, honey };
}

const slates = [
  ['#492935', '#842f30', '#bb4836', '#e87842', '#ffb948'],
  ['#2b273e', '#323d60', '#42658a', '#5d88a5', '#b5d4d7'],
  ['#4b2f30', '#8c4924', '#bd732b', '#e7a742', '#ffde78'],
  ['#2b202f', '#482955', '#704077', '#a7568a', '#eb9a91'],
  ['#242838', '#17444a', '#246764', '#549585', '#a7cca0'],
  ['#282337', '#423859', '#696088', '#888ab8', '#bac1e3'],
];
// A deep shopfront, a kiln, a brass orrery, and a steep-gabled guildhall.
// The flue is always at the same place as the small timber cottages.
function tradeHouse(g, kind, roof) {
  const { block, tile, line, oval, light, window, flowers, ink, honey } = atelier(g);
  const [edge, shade, base, lit, high] = slates[roof];
  const half = (paint) => {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      paint(s);
      g.restore();
    }
  };
  // Each course has a different pitch and an exposed lip.
  function course(y, top, bottom, i) {
    tile(
      i === 0 ? shade : base,
      [-top, y - 13, top, y - 13, bottom, y, bottom - 13, y + 2, 0, y + 5, -bottom + 12, y + 2, -bottom, y],
      edge,
    );
    tile('#160f293e', [top * 0.43, y - 12, top, y - 12, bottom, y, bottom * 0.45, y + 3], null);
    const n = Math.ceil(bottom / 7);
    for (let j = 1; j < n; j++) {
      const k = ((j + (i % 2) * 0.45) * 2) / n - 1;
      line(edge, 1.2, k * top, y - 11, k * bottom, y + 4 - 4 * Math.abs(k));
      if (j % 3 !== 0) line(lit, 2, k * top + 2, y - 8, k * bottom + 2, y + 2 - 4 * Math.abs(k));
    }
    line(i === 3 ? high : lit, 1.7, -bottom + 2, y, 0, y + 4, bottom - 2, y);
  }
  function gable(x, y, w, h) {
    tile('#dda463', [x - w, y, x - w, y - 13, x, y - h, x + w, y - 13, x + w, y]);
    line(ink, 10, x - w - 4, y - 9, x, y - h - 5, x + w + 4, y - 9);
    line(base, 6, x - w - 4, y - 10, x, y - h - 6, x + w + 4, y - 10);
    line(high, 1.7, x - w - 4, y - 13, x, y - h - 9, x + w + 4, y - 13);
    block(x - 2, y - h + 3, 4, h - 5, '#814031', null);
    window(x, y - 13, 0.96);
  }
  function lantern(x, y) {
    line(ink, 2, x, y - 12, x, y);
    tile('#953822', [x - 7, y - 2, x, y - 7, x + 7, y - 2, x + 4, y + 11, x - 4, y + 11]);
    block(x - 3, y, 6, 8, '#fff5aa', null);
    light(x, y + 4, 23);
  }
  oval(4, 1, 70, 13, '#21142d6b');
  oval(0, -2, 57, 9, '#191024bd');
  // Stone foundations, half timbering and an inset oak door.
  block(-53, -60, 105, 58, '#b67444');
  block(-51, -47, 100, 32, '#efb86b', null);
  for (let j = 0; j < 8; j++) {
    const x = -55 + 14 * j;
    block(x, -11, 14, 11, ['#756071', '#795b56', '#877078'][j % 3]);
    line('#c79674', 1.8, x + 1, -9, x + 10, -9);
  }
  half(() => {
    line('#69322c', 5, 24, -46, 50, -9);
    for (const x of [17, 48]) {
      block(x - 2, -53, 6, 49, '#66312b');
      line('#ba7741', 1.6, x, -42, x, -9);
    }
    window(33, -28, 1.05);
  });
  oval(0, -21, 16, 16, ink);
  block(-16, -21, 32, 20, ink, null);
  oval(0, -20, 12, 12, '#975132');
  block(-12, -21, 24, 19, '#7e3d2e', null);
  for (const x of [-6, 0, 6]) line('#492333', 1.5, x, -28, x, -3);
  for (const y of [-18, -7]) line(ink, 3, -12, y, -5, y);
  oval(7, -13, 2.3, 2.3, honey);
  tile('#90654c', [-16, -5, 16, -5, 21, 3, -21, 3]);
  line('#ffca76', 2, -17, -3, 17, -3);
  block(23, -111, 17, 52, '#814139');
  for (let i = 0; i < 6; i++) {
    block(24, -106 + i * 7, 14, 6, i % 2 ? '#bf714a' : '#ac573c', '#603533');
    line('#804036', 1.3, 30 + (i % 2) * 4, -106 + i * 7, 30 + (i % 2) * 4, -100 + i * 7);
  }
  block(20, -116, 23, 9, '#633238');
  line('#f8ad66', 2, 21, -114, 41, -114);
  if (kind === 1) {
    // Open masonry hearth, iron jaws, a shoeing anvil and tools in a rack.
    block(-56, -48, 63, 47, '#654657');
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) block(-55 + k * 15, -45 + j * 11, 15, 10, (j + k) % 2 ? '#8c5751' : '#9b6560', '#452637');
    oval(-25, -17, 22, 21, '#301c2b');
    block(-47, -19, 44, 17, '#301c2b', null);
    for (let i = 0; i < 5; i++) {
      const x = -44 + i * 8;
      tile('#f8601a', [x, -6, x + 2, -15, x + 5, -22 - (i % 3) * 5, x + 9, -7], null);
      block(x, -11, 7, 5, '#ffdf5d', null);
    }
    block(-53, -7, 57, 6, '#322131');
    light(-23, -15, 38, '#ff6312');
    for (let j = 0; j < 3; j++) {
      const x = 13 + j * 10;
      line(ink, 5, x, -35, x + 4, -6);
      line('#c9915e', 2, x, -34, x + 4, -6);
      block(x - 5, -37 + j * 3, 11, 6, '#958da1');
    }
    block(17, -12, 31, 16, '#643728');
    tile('#423d56', [9, -22, 46, -22, 46, -15, 38, -14, 42, -7, 20, -7, 24, -15, 16, -16]);
    line('#c2d4e0', 3, 11, -21, 45, -21);
    for (let i = 0; i < 3; i++) course(-48 - i * 10, 54 - i * 8, 63 - i * 8, i);
    gable(-23, -56, 19, 33);
    lantern(48, -32);
  } else if (kind === 3) {
    // The lensmaker's round copper roof and brass fins.
    oval(-4, -54, 50, 40, edge);
    for (let i = 4; i >= 0; i--) {
      const w = Math.sqrt(1 - (i * 0.19) ** 2) * 59;
      const u = Math.sqrt(1 - ((i + 1) * 0.19) ** 2) * 59;
      course(-48 - i * 9, u, w, i);
    }
    for (const x of [-49, -26, 26, 49]) {
      const y = -47 + 4 * (1 - Math.abs(x) / 50);
      line(edge, 4, x, y, x * 0.82, -73, x * 0.28, -92);
      line('#efb461', 2, x, y, x * 0.82, -73, x * 0.28, -92);
    }
    block(-7, -108, 14, 16, '#765038');
    oval(0, -107, 14, 13, honey);
    oval(0, -107, 11, 10, '#342747');
    line('#ffb854', 2, -15, -103, 15, -111);
    tile('#adffec', [0, -119, 6, -109, 0, -99, -6, -109], null);
    light(0, -109, 22, '#75feec');
    flowers(35, -5);
    flowers(-34, -5);
    lantern(-53, -35);
    lantern(53, -35);
  } else if (kind === 4) {
    // Oilcloth canopy and the fruit merchant's trays.
    for (let i = 0; i < 4; i++) course(-55 - i * 10, 50 - i * 7, 59 - i * 7, i);
    gable(-14, -64, 20, 32);
    for (let i = 0; i < 10; i++) {
      const x = -60 + i * 12,
        c = i % 2 ? '#e7c380' : lit;
      tile(c, [x * 0.9, -54, (x + 12) * 0.9, -54, x + 12, -37, x + 12, -30, x + 6, -27, x, -30, x, -37], edge, 1);
      line(i % 2 ? '#fff1bf' : high, 2, x + 1, -37, x + 11, -37);
    }
    half(() => {
      block(53, -35, 4, 34, '#874133');
      block(18, -14, 39, 15, '#7b452c');
      for (let i = 0; i < 8; i++) oval(22 + i * 4, -15 - (i % 3) * 2, 3.6, 4, i % 3 ? '#d43c31' : '#ffc540');
      line('#f5a14b', 3, 19, -12, 57, -12);
    });
    lantern(0, -25);
  } else {
    // A projecting upper floor with carved ends and a heraldic board.
    block(-57, -80, 114, 35, '#dfa467');
    half(() => {
      window(35, -60, 1.08);
      block(50, -73, 5, 31, '#69362e');
    });
    for (let i = 0; i < 3; i++) course(-75 - i * 9, 49 - i * 11, 62 - i * 11, i);
    gable(-5, -48, 26, 59);
    block(-61, -49, 122, 7, '#622f2d');
    line('#f3b96b', 2, -60, -48, 60, -48);
    half(() => {
      line(ink, 5, 21, -27, 46, -44);
      line('#965934', 3, 21, -27, 46, -44);
      lantern(54, -34);
      flowers(34, -7);
    });
    tile('#af263b', [-14, -47, 12, -47, 9, -31, -1, -24, -12, -31]);
    tile('#ffd77e', [-1, -45, 5, -36, -1, -29, -7, -36], null);
  }
}
export function tradeLights(g, b, index, t) {
  const kind = b.trade === 'smith' ? 1 : index % 6;
  if (kind === 2 || kind === 5 || b.trade === 'longhouse') return;
  g.save();
  g.translate(b.x, b.y);
  g.scale(b.w / 128, b.h / 108);
  if (kind === 1) {
    const beat = t * 5 + index;
    halo(g, -24, -15, 29 + Math.sin(beat) * 5, '#ff6a169f');
    for (let j = 0; j < 8; j++) {
      const u = (t * 0.65 + j * 0.37) % 1;
      g.globalAlpha = 1 - u;
      g.fillStyle = j % 2 ? '#fff78a' : '#ff9634';
      g.fillRect(-26 + Math.sin(j * 34 + u * 6) * (8 + u * 10), -11 - u * 36, 1.5, 2.3);
    }
  } else if (kind === 3) {
    const a = t * 1.3 + index;
    halo(g, Math.cos(a) * 15, -107 + Math.sin(a) * 6, 12, '#9bfffded');
    g.fillStyle = '#c4fff7';
    g.fillRect(Math.cos(a) * 15 - 1.3, -108 + Math.sin(a) * 6, 2.6, 2.6);
  } else halo(g, kind === 4 ? 0 : 54, kind === 4 ? -21 : -30, 22 + Math.sin(t * 3 + index) * 3, '#ffad357c');
  g.restore();
}

export function cottage(g, w, h, i, roof = 0) {
  g.save();
  g.scale(w / 128, h / 108);
  g.lineCap = g.lineJoin = 'round';
  if (![2, 5].includes(i % 6)) {
    tradeHouse(g, i % 6, roof % slates.length);
    g.restore();
    return;
  }
  const { block, tile, line, oval, light, window, flowers, ink, honey } = atelier(g);
  const variant = i % 4,
    [base, shade, main, lit, glint] = slates[roof % slates.length],
    b = '#5b3030';
  oval(6, -2, 77, 14, '#160e2669');
  oval(0, -4, 60, 10, '#170f28ac');
  block(-54, -51, 108, 51, '#774334');
  block(-51, -49, 86, 42, variant === 2 ? '#a56845' : '#d39860', b);
  block(-51, -38, 86, 22, variant === 2 ? '#ce8a51' : '#efc48a', null);
  for (const x of [-54, -28, 8, 33, 50]) {
    block(x, -50, 6, 45, b);
    block(x + 1, -40, 2, 32, '#a8653f', null);
  }
  for (let j = 0; j < 8; j++) {
    const x = -56 + j * 14;
    block(x, -9, 14, 10, j % 3 ? '#69555a' : '#867167');
    block(x + 2, -8, 10, 2, '#af927f', null);
  }
  block(-55, -15, 110, 5, '#864733');
  line('#ffd08a', 1.5, -54, -15, 54, -15);
  window(-39, -27, 0.89);
  window(22, -27, 0.9);
  flowers(-40, -10, 0.8);
  for (const x of [-25, 3]) {
    block(x, -40, 5, 40, b);
    line('#c58749', 1.5, x + 1, -33, x + 1, -7);
  }
  oval(-8, -23, 13, 13, ink);
  block(-21, -24, 26, 24, ink, null);
  oval(-8, -23, 10, 10, '#c06e2f');
  block(-18, -24, 20, 24, '#99532b', null);
  for (const x of [-15, -10, -5, -1]) line('#5c2d28', 1.2, x, -26, x, -2);
  for (const y of [-8, -23]) block(-19, y, 22, 3, '#402a30', null);
  oval(-2, -15, 2, 2, honey);
  tile('#987869', [-23, -3, 6, -3, 13, 5, -29, 5]);
  line('#e6c49d', 2, -24, 0, 6, 0);
  // The chimney. flueOf() says where it ends.
  const y0 = variant === 1 ? -112 : -105;
  block(24, y0, 15, 40, '#765058');
  block(25, y0 + 2, 8, 35, '#b87b58', null);
  for (let j = 0; j < 4; j++) line('#66383c', 1, 24, y0 + 6 + j * 6, 39, y0 + 6 + j * 6);
  block(21, y0 - 4, 21, 8, '#975044');
  line('#f0a56b', 2, 22, y0 - 3, 41, y0 - 3);
  tile(base, [-65, -36, -34, -97, 35, -97, 66, -37, 37, -32, -28, -36], ink, 3);
  for (let j = 5; j >= 0; j--) {
    const hz = -43 - 8 * j,
      sz = 60 - 4.6 * j,
      drop = variant === 2 ? 2 : 0;
    tile(
      j === 5 ? lit : j > 1 ? main : shade,
      [-sz, hz, -sz + 7, hz - 13, sz - 7, hz - 13, sz, hz, sz - 13, hz + drop + 3, 4, hz + 4, -sz + 11, hz + 3],
      base,
      1.35,
    );
    tile('#1d11274d', [sz * 0.52, hz - 12, sz - 7, hz - 13, sz, hz, sz * 0.6, hz + 3], null);
    for (let k = 0; k < 9; k++) {
      const x = -sz + (sz * 2 * k) / 9 + 2;
      line(k % 3 === 0 ? base : lit, 1.8, x, hz + 1, x * 0.89, hz - 8);
      if ((k + j) % 2) line(glint, 1.2, x + 2, hz - 1, x + sz * 0.15, hz - 1);
    }
    line(lit, 1.7, -sz + 1, hz - 1, -sz + 6, hz - 10, sz * 0.55, hz - 10);
  }
  for (const sign of [-1, 1]) {
    const edge = sign * 62;
    line(ink, 7, edge, -39, sign * 33, -93);
    line('#8f5033', 4, edge, -39, sign * 33, -93);
    line(honey, 1.7, edge - 1, -41, sign * 33 - 1, -94);
  }
  line(ink, 7, -38, -94, 37, -94);
  line(glint, 3, -38, -95, 37, -95);
  if (variant !== 1) {
    const x = variant === 2 ? 18 : -9,
      y = variant === 2 ? -57 : -60,
      q = variant === 2 ? 19 : 26;
    tile('#422432', [x - q, y + 12, x - q + 4, y - 3, x, y - q - 7, x + q - 3, y - 2, x + q, y + 12]);
    tile('#d89958', [x - q + 5, y + 8, x - q + 6, y - 1, x, y - q - 1, x + q - 6, y - 1, x + q - 4, y + 8]);
    line(ink, 9, x - q - 3, y + 2, x, y - q - 8, x + q + 3, y + 2);
    line(lit, 5, x - q - 3, y + 2, x, y - q - 8, x + q + 3, y + 2);
    line(glint, 1.5, x - q - 3, y, x, y - q - 10, x + q + 3, y);
    window(x, y - 3, variant === 2 ? 0.66 : 0.9);
    oval(x, y - q - 7, 3.6, 3.6, honey);
  } else {
    for (let j = 0; j < 4; j++)
      tile('#cada8744', [-49 + j * 21, -68, -41 + j * 21, -76, -32 + j * 21, -55, -38 + j * 21, -55], null);
    line(b, 4, -65, -42, 62, -42);
  }
  if (variant === 0 || variant === 3) {
    // Striped rain hood and baskets.
    for (let j = 0; j < 7; j++) {
      const x = -53 + j * 12,
        c = j % 2 ? lit : '#f9d58e';
      tile(c, [x, -44, x + 12, -44, x + 9, -34, x - 3, -34], base, 1);
      oval(x + 3, -34, 6, 3, c);
    }
    flowers(21, -4, 0.94);
  } else {
    line(ink, 3, -20, -39, 5, -39, 10, -33);
    line(honey, 1.6, -20, -40, 4, -40);
  }
  const x = 46;
  line(ink, 3, x, -38, x, -29);
  tile('#90432e', [40, -30, 52, -30, 50, -17, 42, -17]);
  block(43, -28, 6, 8, '#ffeb8c', null);
  light(x, -23, 20);
  if (variant === 2) flowers(47, 3);
  else {
    oval(45, -5, 9, 7, ink);
    block(36, -16, 17, 16, '#915132');
    oval(44, -16, 9, 3, ink);
    oval(44, -16, 7, 2, '#ba834d');
    line('#deb572', 2, 37, -11, 52, -11);
    line('#dbac6b', 2, 37, -4, 52, -4);
  }
  g.restore();
}
// Where the chimney of a cottage ends that was painted `w` wide and `h` high with its front step at (x, y).
export const flueOf = ({ x, y, w, h }) => [x + w * 0.246, y - h * 1.07 - 4];
// Smoke rising from the mouth of a chimney at (x, y). `seed` keeps the breaths of two of them apart.
export function chimneySmoke(g, x, y, seed, time, colour = '#d6d4ce') {
  const was = g.globalAlpha;
  g.fillStyle = colour;
  for (let k = 0; k < 4; k++) {
    const age = (time * 0.22 + k / 4 + seed * 0.13) % 1;
    g.globalAlpha = was * 0.26 * (1 - age);
    g.beginPath();
    g.arc(x + Math.sin(age * 5 + seed) * 7 + age * 16, y - age * 58, 4 + age * 11, 0, 6.283);
    g.fill();
  }
  g.globalAlpha = was;
}

const lamps = { leaf: '#c5ff7a', stone: '#67dfff', tent: '#ff5827', lodge: '#ffba42', stilt: '#67f4ec' };
// The roof of each kind of hut: its shade, its colour, its light and its height.
const roofs = {
  leaf: ['#235345', '#50a25c', '#b8eb6d', 88],
  stone: ['#34354e', '#666b8d', '#b3d9ea', 102],
  lodge: ['#692d2b', '#df7131', '#ffd859', 74],
  tent: ['#502337', '#a23332', '#f79338', 86],
  stilt: ['#80512a', '#db9c44', '#fff199', 89],
};
const chimney = (seed) => (seed > 0.5 ? -28 : 25);
// Give each starting settlement its own trade and architecture. Use the actual hut width for anchor alignment.
// Nothing here moves: render/homelands.js keeps it as a picture, and hutLife() goes over that.
export function hutTrade(g, { kind, role, w, seed }) {
  g.save();
  g.scale(w / 106, w / 106);
  g.lineJoin = 'round';
  const { tile, line, oval, window, flowers, ink, honey } = atelier(g);
  const glow = lamps[kind];
  if (kind === 'leaf') {
    for (const d of [-1, 1]) {
      line(ink, 4, 35 * d, -37, 29 * d, -7, 19 * d, 2);
      line('#c48c4b', 2, 35 * d, -37, 29 * d, -7, 19 * d, 2);
      for (let k = 0; k < 4; k++) oval(36 * d - k * 2 * d, -30 + k * 8, 5, 3, k % 2 ? '#80b641' : '#dd9044');
    }
    window(-22, -17, 0.64);
    flowers(31, 0, 0.86);
  } else if (kind === 'stone') {
    for (const d of [-1, 1]) {
      line(ink, 7, 50 * d, -32, 0, -92);
      line('#cd8648', 4, 50 * d, -32, 0, -92);
      line(honey, 1, 49 * d, -34, 0, -92);
    }
    tile(ink, [-12, -45, 0, -66, 12, -45, 0, -36]);
    tile(glow, [-6, -48, 0, -58, 6, -48, 0, -39]);
    window(-27, -16, 0.77);
  } else if (kind === 'tent') {
    for (const d of [-1, 1]) {
      line(ink, 6, d * 51, -4, 0, -79);
      line('#e87d36', 3, d * 51, -4, 0, -79);
    }
    tile('#f2c59b', [-15, -41, -5, -45, 0, -55, 5, -45, 15, -41, 5, -39, 0, -28, -5, -39]);
    oval(0, -41, 3, 3, '#ff6842');
  } else if (kind === 'stilt') {
    window(-26, -38, 0.55);
    for (let k = 0; k < 4; k++) line('#ab7043', 4, -12, -23 + k * 7, 12, -23 + k * 7);
  } else {
    window(-25, -23, 0.72);
    line(ink, 5, -51, -39, -30, -68, 30, -68, 51, -39);
    line('#ffcf64', 2, -51, -39, -30, -68, 30, -68, 51, -39);
  }
  roofline(g, kind, role, seed);
  const d = seed > 0.5 ? -1 : 1;
  line(ink, 3, 38 * d, -28, 51 * d, -27, 51 * d, -13);
  oval(51 * d, -14, 6, 8, ink);
  oval(51 * d, -14, 4, 6, glow);
  g.restore();
}
// What moves on a hut: the flag of the hall, the smoke of the workshop, the light of the lantern and the crates before it.
export function hutLife(g, { kind, role, w, seed }, time) {
  g.save();
  g.scale(w / 106, w / 106);
  g.lineJoin = 'round';
  const { block, tile, line, oval, light, ink, honey } = atelier(g),
    [, lit, shine, high] = roofs[kind],
    d = seed > 0.5 ? -1 : 1;
  if (role === 'hall') {
    // A forked silk tail follows the wind.
    const y = -high - 32,
      wave = Math.sin(time * 2.3 + seed) * 4;
    tile(lit, [1, y + 3, 17, y + 5, 42, y + 3 + wave, 31, y + 13 + wave, 40, y + 23 + wave, 16, y + 21, 1, y + 21], ink, 2);
    line(shine, 2, 1, y + 5, 17, y + 7, 39, y + 5 + wave);
    tile(honey, [8, y + 13, 15, y + 7, 22, y + 14, 15, y + 19], null);
    tile(honey, [-5, y + 1, 0, y - 9, 5, y + 1, 0, y + 7]);
  } else if (role === 'workshop' && kind !== 'tent') {
    const x = chimney(seed);
    for (let j = 0; j < 5; j++) {
      const u = (time * 0.33 + j * 0.2 + seed) % 1;
      oval(
        x + u * 21 + Math.sin(5 * u + time) * 4,
        -high + 10 - u * 65,
        5 + u * 12,
        5 + u * 7,
        'rgba(209,194,180,' + 0.32 * (1 - u) + ')',
      );
    }
    chimneyTop(g, kind, seed); // it stands before the smoke
  }
  light(51 * d, -14, 19 + Math.sin(time * 2.5 + seed) * 3, lamps[kind]);
  if (seed > 0.58) {
    for (let j = 0; j < 2; j++) {
      const x = d * (39 + j * 14);
      block(x - 7, -9, 14, 12, '#815032');
      line('#daa26a', 1.6, x - 6, -8, x + 5, 2, x + 5, -8, x - 5, 1);
    }
  }
  g.restore();
}

function chimneyTop(g, kind, seed) {
  const { block, line } = atelier(g),
    [, lit, light, high] = roofs[kind],
    x = chimney(seed);
  block(x - 10, -high + 6, 21, 7, lit);
  line(light, 2, x - 9, -high + 8, x + 7, -high + 8);
}

// The rear hall has a finial, the inn an upper storey, the workshop a chimney. Which one it is, world/homelands.js says.
function roofline(g, kind, role, seed) {
  const { tile, line, block, window, ink, honey, oval, flowers } = atelier(g);
  const [roof, lit, light, high] = roofs[kind];
  const timber = '#502c2d';
  if (role === 'hall') {
    // The standard of the elder's hall.
    const y = -high - 32;
    line(ink, 6, 0, y, 0, -high + 18);
    line('#9c6238', 3, 0, y, 0, -high + 19);
    for (let i = 3; i >= 0; i--) {
      const k = i * 5,
        h = -high + 9 + i * 6;
      tile(roof, [-13 - k, h, -3, -high - 4, 6, -high - 4, 14 + k, h, 0, h + 7]);
      line(light, 1.55, -12 - k, h, 0, h + 5, 13 + k, h);
    }
  } else if (kind === 'tent') {
    // The Ashfall structures are hides. Lash bone, banners and shields to their poles.
    if (role === 'inn') {
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        tile('#c48159', [4, -66, 26, -71, 43, -92, 44, -75, 32, -61, 12, -56]);
        tile('#f3d6a3', [8, -64, 28, -69, 39, -85, 34, -71, 24, -66], null);
        line('#733a35', 2, 16, -70, 21, -60);
        line('#733a35', 2, 20, -71, 25, -61);
        for (let k = 0; k < 3; k++) {
          const x = 21 + k * 5,
            y = -54 - k * 3;
          line(ink, 1.5, x, y - 10, x, y + 6);
          tile('#e7bd82', [x - 2, y + 3, x + 3, y, x + 1, y + 11]);
        }
        g.restore();
      }
      tile(ink, [-6, -75, 5, -75, 11, -64, 5, -54, 0, -51, -6, -55, -11, -64]);
      tile('#f3dbb6', [-4, -72, 4, -72, 8, -64, 2, -55, -2, -55, -8, -64], null);
      oval(-3, -64, 2, 3, ink);
      oval(3, -64, 2, 3, ink);
    } else if (role === 'workshop') {
      for (const d of [-1, 1]) {
        line(ink, 5, 30 * d, -2, 39 * d, -65);
        tile('#de9760', [33 * d, -61, 39 * d, -74, 44 * d, -59]);
        tile(lit, [36 * d, -55, 53 * d, -57, 52 * d, -20, 43 * d, -26, 35 * d, -21]);
        tile(honey, [39 * d, -46, 45 * d, -50, 50 * d, -46, 45 * d, -36], null);
      }
    } else {
      const d = seed > 0.5 ? -1 : 1;
      for (const x of [24, 33]) {
        line(ink, 5, x * d, -5, (x + 9) * d, -61);
        tile('#cfcbc8', [(x + 6) * d, -56, (x + 11) * d, -71, (x + 13) * d, -57]);
      }
      for (let j = 0; j < 2; j++) {
        const x = (36 - 13 * j) * d,
          y = -15 + j * 5;
        oval(x, y, 13, 15, ink);
        oval(x, y, 11, 13, j ? roof : lit);
        for (let a = 0; a < 6.2; a += 1.05) oval(x + 8 * Math.sin(a), y + 10 * Math.cos(a), 1, 1, honey);
        oval(x, y, 6, 6, '#9d653b');
        oval(x - 1, y - 1, 3, 3, honey);
      }
    }
  } else if (role === 'inn') {
    // Small overhanging dormer.
    const y = -47;
    block(-21, y - 29, 41, 29, timber);
    block(-17, y - 29, 31, 26, '#d19355', null);
    for (const x of [-10, 6]) window(x, y - 14, 0.75);
    tile(roof, [-30, y - 22, -4, y - 50, 29, y - 22, 23, y - 17, -3, y - 34, -25, y - 17]);
    tile(lit, [-28, y - 24, -4, y - 48, 25, y - 23, -4, y - 39], null);
    line(light, 2, -26, y - 23, -4, y - 46, 10, y - 36);
    block(-23, y - 3, 46, 5, timber);
    flowers(0, y, 1.17);
  } else if (role === 'workshop') {
    const x = chimney(seed);
    block(x - 7, -high + 8, 16, 43, timber);
    for (let j = 0; j < 6; j++) block(x - 5, -high + j * 6 + 11, 13, 5, j % 2 ? lit : roof);
    chimneyTop(g, kind, seed);
  } else if (kind === 'leaf' || kind === 'stilt') {
    // Laddered fronds, an extra canopy and a pair of seedpods.
    for (let i = 0; i < 4; i++) {
      const d = i % 2 ? -1 : 1,
        x = (12 + i * 7) * d,
        y = -high + i * 8 + 4;
      tile(roof, [x - 16, y + 10, x, y - 4, x + 21, y + 8, x + 13, y + 8, x + 8, y + 13, x, y + 7, x - 6, y + 16, x - 8, y + 9]);
      line(light, 1.8, x - 12, y + 8, x, y - 2, x + 10, y + 5);
      oval(x + 1, y + 10, 3, 5, '#f5a84b');
    }
  } else {
    // Lower log store with a different roof pitch.
    const d = seed > 0.5 ? -1 : 1;
    g.save();
    g.scale(d, 1);
    block(13, -39, 40, 33, timber);
    for (let i = 0; i < 4; i++) block(14, -34 + i * 8, 35, 7, '#956038');
    tile(roof, [5, -38, 14, -55, 48, -55, 57, -36, 53, -32, 8, -34]);
    line(lit, 5, 10, -44, 51, -44);
    line(light, 1.4, 8, -37, 54, -37);
    window(31, -21, 0.75);
    g.restore();
  }
}
