// Inlaid cathedral stone, a burrow woven from glowing silk, and brass pressure plates over molten slag.
import { plant } from './silva.js';
import { structure } from './masonry.js';
import { ctx as g, cam, W, H } from './canvas.js';
import { line as l, shape as p, oval as o } from './horses.js';
import { glow, plaque } from './landscape.js';
import { hash2 as rand } from '../core/math.js';
import { state } from '../core/state.js';
import { openTo, activated, rooms, wings, passages } from '../world/annexes.js';
import { depths, inView, monument } from './deepHalls.js';
const tau = Math.PI * 2,
  ink = '#151526',
  gold = '#ffce71',
  palette = {
    belfry: ['#1c2c43', '#4b7981', '#9fbeba', '#69efdf'],
    warren: ['#452739', '#986043', '#d5984c', '#ffc464'],
    mine: ['#1e1a29', '#774436', '#ce7736', '#ffb85e'],
  };
const tiles = new Map();
// A seamless relief impression shared by all the floors. The marks follow world space and never swim under the mouse.
let relief;
function patina() {
  if (relief) return relief;
  relief = document.createElement('canvas');
  const size = (relief.width = relief.height = 256);
  const pen = relief.getContext('2d'),
    pixels = pen.createImageData(size, size),
    data = pixels.data;
  const height = new Float32Array(size * size);
  let seed = 44533;
  for (let grid = 4; grid <= 128; grid *= 2) {
    const field = new Float32Array(grid * grid);
    for (let i = 0; i < field.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      field[i] = seed / 4294967296 - 0.5;
    }
    for (let y = 0; y < size; y++) {
      const vy = (y * grid) / size,
        y0 = Math.floor(vy),
        d = vy - y0,
        ya = y0 * grid,
        yb = ((y0 + 1) % grid) * grid;
      const fade = d * d * (3 - 2 * d);
      for (let x = 0; x < size; x++) {
        const vx = (x * grid) / size,
          x0 = Math.floor(vx),
          x1 = (x0 + 1) % grid,
          f = vx - x0,
          k = f * f * (3 - 2 * f);
        height[y * size + x] +=
          ((field[ya + x0] * (1 - k) + field[ya + x1] * k) * (1 - fade) +
            (field[yb + x0] * (1 - k) + field[yb + x1] * k) * fade) *
          Math.pow(grid, -0.24);
      }
    }
  }
  for (let i = 0; i < height.length; i++) {
    const slope = height[i] - height[(i + size + 1) % height.length];
    const value = 129 + 73 * height[i] + slope * 84;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  pen.putImageData(pixels, 0, 0);
  return relief;
}
function etch(c, key, r, i, side) {
  const sea = key === 'belfry',
    mine = key === 'mine',
    amethyst = key === 'warren' && i === 1;
  const metal = c.createLinearGradient(-84, -102, 82, 99);
  const colours = sea
    ? ['#345369', '#9bcebf', '#517174', '#b1e6ca', '#51867a']
    : ['#874922', '#fed077', '#68412f', '#f2bd63', '#9a4b28'];
  colours.forEach((v, i) => metal.addColorStop(i / 4, v));
  const light = sea ? '#63c2bd' : mine ? '#ff8d45' : amethyst ? '#ba87f7' : '#fcbc60';
  c.save();
  c.beginPath();
  c.arc(0, 0, r - 2, 0, tau);
  c.clip();
  const wash = c.createRadialGradient(-r * 0.24, -r * 0.25, 0, 0, 0, r);
  wash.addColorStop(0, sea ? '#c4e8e61d' : amethyst ? '#edc7ff22' : '#ffddb71e');
  wash.addColorStop(0.46, '#05062103');
  wash.addColorStop(0.85, '#06021632');
  wash.addColorStop(0.97, '#02051674');
  wash.addColorStop(1, '#1724365f');
  c.fillStyle = wash;
  c.fillRect(-r, -r, r * 2, r * 2);
  const trace = (rad, col, w, begin = 0, stop = tau) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, rad, begin, stop);
    c.stroke();
  };
  // The central crest is set into a bevelled brass or nacre compass.
  if (!side) {
    trace(120, '#120d22aa', 13);
    trace(121, metal, 4.2);
    trace(112, metal, 1.5);
    trace(101, '#090c1db0', 5);
    trace(101, '#ffffff4c', 2, 3.43, 5.5);
    const teeth = mine ? 60 : sea ? 48 : 36;
    for (let j = 0; j < teeth; j++) {
      const a = (j * tau) / teeth;
      const large = j % 4 === 0;
      trace(116, large ? light : metal, large ? 4 : 2.6, a, a + (tau / teeth) * (large ? 0.62 : 0.31));
      if (!large) continue;
      c.save();
      c.rotate(a);
      c.fillStyle = metal;
      c.beginPath();
      c.moveTo(0, -116);
      c.lineTo(-4, -124);
      c.lineTo(0, -137);
      c.lineTo(4, -124);
      c.fill();
      c.fillStyle = '#090e21';
      c.beginPath();
      c.arc(0, -124, 2, 0, tau);
      c.fill();
      c.restore();
    }
  }
  const count = mine ? 30 : sea ? 16 : 24;
  for (let j = 0; j < count; j++) {
    const k = (j * tau) / count;
    const a = k + 0.027,
      b = k + tau / count - 0.027;
    for (const d of [r * 0.79, r * 0.82]) {
      trace(d + 2, '#0a071c70', 2.2, a, b);
      trace(d, light + '61', 1.7, a, b);
    }
    if (!side && mine) {
      for (const f of [0.38, 0.63, 0.8]) {
        const x = r * f * Math.cos(k),
          y = r * f * Math.sin(k);
        for (const [dx, dy, r, c0] of [
          [1, 2, 4, '#100b19a5'],
          [0, 0, 3.3, metal],
          [-1, -1, 1.4, '#ffe8cc97'],
        ]) {
          c.fillStyle = c0;
          c.beginPath();
          c.arc(x + dx, y + dy, r, 0, tau);
          c.fill();
        }
      }
    }
  }
  // Warm and cool bounced light with a different falloff for each material.
  for (let j = 0; j < 7; j++) {
    const a = (tau * (j + 0.18 * i)) / 7;
    const px = Math.cos(a) * r * 0.84,
      py = Math.sin(a) * r * 0.84;
    const pool = c.createRadialGradient(px, py, 0, px, py, r * 0.37);
    pool.addColorStop(0, light + (mine ? '51' : '34'));
    pool.addColorStop(0.43, light + '14');
    pool.addColorStop(1, light + '00');
    c.fillStyle = pool;
    c.fillRect(px - r * 0.4, py - r * 0.4, r * 0.8, r * 0.8);
  }
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = mine ? 0.45 : sea ? 0.55 : 0.49;
  c.fillStyle = c.createPattern(patina(), 'repeat');
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

function pave(key, room) {
  const { r, i, k } = room,
    side = !!room.use;
  const [dark, base, trim] = palette[key];
  const tile = document.createElement('canvas');
  const m = r + 20;
  tile.width = tile.height = 2 * m;
  const c = tile.getContext('2d');
  c.translate(m, m);
  function path(fill, stroke, w, ...pts) {
    c.beginPath();
    for (const a of pts) c.lineTo(...a);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function disc(x, y, u, fill, stroke, w = 1) {
    c.beginPath();
    c.arc(x, y, u, 0, tau);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  disc(0, 0, r + 8, ink, ink, 6);
  disc(0, 0, r, dark, trim, 5);
  c.save();
  disc(0, 0, r - 8, dark);
  c.clip();
  // Different media and different joint layouts, including individually bevelled tesserae.
  if (key === 'belfry') {
    const shades = [
      ['#24444d', '#31525c', '#305669', '#345a6b', '#2e5261'],
      ['#34395a', '#384367', '#42425f', '#413d63', '#454268'],
      ['#304454', '#314955', '#344755', '#3a5164', '#2d4658'],
    ][i];
    c.rotate((side ? k % 3 === 1 : i === 1) ? 0.785 : 0);
    for (let j = -13; j <= 13; j++)
      for (let n = -13; n <= 13; n++) {
        const x = n * 56,
          y = j * 56;
        if (Math.hypot(x, y) > r + 42) continue;
        const v = rand(j + 21, n + 31 + i);
        c.fillStyle = shades[Math.floor(v * 5)];
        c.fillRect(x - 27, y - 27, 54, 54);
        path(null, '#88c1ba36', 1.6, [x - 25, y + 23], [x - 25, y - 25], [x + 24, y - 25]);
        if (v < 0.32) path(null, '#1124376a', 1.3, [x - 7, y + 26], [x + 3, y + 9], [x - 6, y + 2], [x + 2, y - 10]);
        if ((j + n) % 2 === 0) {
          path('#789aa22a', null, 0, [x, y - 15], [x + 13, y], [x, y + 15], [x - 13, y]);
          disc(x, y, 5, '#10203636');
        }
      }
    // An ebbing tide, the broken tuning fork, and the rose window of the nave.
    if (i === 0) {
      for (let j = -6; j <= 6; j++) {
        const u = j * 71;
        c.beginPath();
        c.moveTo(-r, u);
        for (let n = -r; n < r; n += 128) {
          c.quadraticCurveTo(n + 24, u - 52, n + 64, u);
          c.quadraticCurveTo(n + 88, u + 52, n + 128, u);
        }
        c.lineWidth = 4;
        c.strokeStyle = '#86cbbb49';
        c.stroke();
        c.translate(0, 12);
        c.strokeStyle = '#1122365f';
        c.stroke();
        c.translate(0, -12);
      }
    } else if (i === 1) {
      for (let j = 0; j < 4; j++) {
        c.rotate(tau / 4);
        path('#26476e45', '#ce9fd548', 3, [0, -r * 0.22], [-138, -r * 0.48], [0, -r * 0.82], [138, -r * 0.48]);
        path(
          '#26203852',
          '#b780b258',
          4,
          [-123, -r * 0.52],
          [-97, -r * 0.52],
          [0, -r * 0.69],
          [97, -r * 0.52],
          [123, -r * 0.52],
          [0, -r * 0.75],
        );
        for (let k = -2; k <= 2; k++) {
          const x = k * 22,
            y = -r * 0.46;
          path(null, '#baa1c083', 9, [x, y + 49], [x, y - 50 + k * k * 13]);
        }
      }
    } else
      for (let n = 0; n < 16; n++) {
        c.rotate(tau / 16);
        path(
          '#459d9d38',
          '#bec4ae52',
          2,
          [0, -r * 0.26],
          [r * 0.09, -r * 0.45],
          [r * 0.045, -r * 0.72],
          [0, -r * 0.85],
          [-r * 0.045, -r * 0.72],
          [-r * 0.09, -r * 0.45],
        );
        path('#1f3a543d', null, 0, [0, -r * 0.26], [0, -r * 0.85], [-r * 0.045, -r * 0.72], [-r * 0.09, -r * 0.45]);
        disc(0, -r * 0.68, r * 0.034, '#1c3442', '#948357', 2);
        disc(0, -r * 0.68, r * 0.017, '#5da69e');
      }
  } else if (key === 'warren') {
    const shades = [
      ['#754131', '#854937', '#7e4935', '#774334'],
      ['#44314f', '#4b3452', '#513655', '#4a3050'],
      ['#71482e', '#7d5034', '#734730', '#765033'],
    ][i];
    for (let j = -17; j <= 17; j++)
      for (let n = -16; n <= 16; n++) {
        const x = (n + (j % 2) * 0.5) * 52,
          y = j * 45;
        if (Math.hypot(x, y) > r + 35) continue;
        const v = rand(j + 43, n - 12 + i);
        path(
          shades[Math.floor(v * 4)],
          '#110a161d',
          1,
          [x, y - 30],
          [x + 26, y - 15],
          [x + 26, y + 15],
          [x, y + 30],
          [x - 26, y + 15],
          [x - 26, y - 15],
        );
        path(null, '#f7e9ac26', 2, [x - 22, y - 14], [x, y - 27], [x + 19, y - 16]);
        if (v < 0.35) disc(x + 6, y - 5, 4, '#3117274d');
      }
    for (let n = 0; n < 24; n++) {
      c.rotate(tau / 24);
      if (i === 1) {
        for (let j = 1; j < 7; j++) {
          let d = (r * j) / 7;
          c.beginPath();
          c.moveTo(0, -d);
          c.quadraticCurveTo(0.12 * d, -0.877 * d, 0.259 * d, -0.966 * d);
          c.strokeStyle = '#d9c4fb58';
          c.lineWidth = 1.8;
          c.stroke();
        }
        path(null, '#ecd1ff51', 2, [0, 0], [0, -r]);
      } else if (i === 0) {
        const u = r * (0.31 + 0.45 * rand(i, n));
        c.beginPath();
        c.moveTo(0, -r);
        c.bezierCurveTo(42, -r * 0.84, -61, -u * 1.3, 0, -u);
        c.strokeStyle = '#2d112535';
        c.lineWidth = 14;
        c.stroke();
        c.strokeStyle = '#ffb9515c';
        c.lineWidth = 3;
        c.stroke();
        path('#ffc9734a', null, 0, [0, -u], [8, -u + 15], [0, -u + 39], [-8, -u + 15]);
      } else {
        path('#eda13c44', '#d5924b63', 2, [-r * 0.036, -r * 0.29], [0, -r * 0.74], [r * 0.036, -r * 0.29]);
        disc(0, -r * 0.82, 7, '#e7bf76');
      }
    }
  } else {
    for (let a = 0; a < 36; a++) {
      c.rotate(tau / 36);
      for (let j = 0; j < 4; j++) {
        const u = r * (0.155 + j * 0.195),
          v = u + r * 0.193;
        const colors = i ? ['#383d54', '#2d3747', '#304250', '#314754'] : ['#492e38', '#47343a', '#42333b', '#4a353b'];
        path(colors[(a + j) % 4], ink, 2, [u, 0], [v, 0], [v * 0.985, v * 0.174], [u * 0.985, u * 0.174]);
        path(null, '#cfba9a47', 2, [u + 3, 4], [v - 4, 4], [v * 0.98, v * 0.162]);
        disc(v - 11, v * 0.08, 2.5, '#11101d', '#998276');
      }
      if (a % 3 === 0) path('#d9ac60', ink, 2, [r * 0.69, 0], [r * 0.86, -8], [r * 0.87, 9]);
      else path(null, '#dc874789', 3, [r * 0.82, 0], [r * 0.87, 0]);
    }
    for (let j = 0; j < 5; j++) disc(0, 0, r * (0.155 + j * 0.195), null, '#916144', 3);
  }
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, r);
  shade.addColorStop(0, '#ffecb511');
  shade.addColorStop(0.68, '#0c0c2100');
  shade.addColorStop(1, '#08041091');
  disc(0, 0, r, shade);
  c.restore();
  // An inset border of segmented coping stones. The inner metal strip catches the light.
  disc(0, 0, r - 27, null, ink, 5);
  disc(0, 0, r - 23, null, trim, 3);
  for (let n = 0; n < (side ? 36 : 72); n++) {
    c.rotate(tau / (side ? 36 : 72));
    path(null, ink, 3, [0, -r + 3], [0, -r + 22]);
    if (n % 2 === 1) disc(10, -r + 13, 3.4, trim, ink);
    if (n % 6 === 0) path('#ffdb85', base, 2, [0, -r + 4], [-6, -r + 14], [0, -r + 34], [6, -r + 14]);
  }
  if (side) {
    disc(0, 0, r * 0.51, null, '#ceb99548', 4);
    disc(0, 0, 57, dark, trim, 4);
  } else {
    disc(0, 0, 118, null, '#bfa37861', 3);
    disc(0, 0, 104, dark, trim, 3);
    if (key === 'mine' && i === 0) {
      for (let j = 0; j < 3; j++) {
        c.rotate(tau / 3);
        path('#c86d37', '#f8b656', 2, [0, -19], [-34, -57], [-30, -78], [4, -92], [53, -67], [19, -57]);
        path('#563638', null, 0, [0, -19], [-10, -64], [26, -78], [43, -67], [19, -57]);
      }
    } else if (key === 'mine') {
      disc(0, 0, 95, '#361f24', gold, 3);
      for (let j = 0; j < 12; j++) {
        c.rotate(tau / 12);
        path('#ebba67', ink, 1, [-7, -88], [7, -88], [5, -61], [-5, -61]);
      }
      path(null, '#fac158', 6, [33, -60], [0, 0], [-43, -12]);
    } else if (key === 'warren' && i === 0) {
      path(
        '#c6693f',
        trim,
        3,
        [-58, 37],
        [-55, -25],
        [-36, -11],
        [-2, -83],
        [17, -38],
        [42, -57],
        [53, -21],
        [52, 32],
        [15, 64],
        [-19, 63],
      );
      path('#edb25f', null, 0, [-26, 29], [-1, -27], [13, 4], [33, -19], [26, 37], [0, 55]);
    } else if (key === 'warren' && i === 2) {
      for (let j = 0; j < 3; j++) {
        c.save();
        c.rotate((tau / 6) * j);
        c.beginPath();
        c.ellipse(0, 0, 89, 35, 0, 0, tau);
        c.lineWidth = 3;
        c.strokeStyle = '#e6b35e';
        c.stroke();
        disc(89, 0, 10, '#e6a64f', ink, 2);
        c.restore();
      }
    } else if (key === 'warren') {
      for (let d of [-1, 1]) {
        path(
          i === 1 ? '#994cb3' : '#b57638',
          trim,
          3,
          [0, -11],
          [d * 45, -67],
          [d * 84, -40],
          [d * 68, 4],
          [d * 37, 6],
          [d * 71, 37],
          [d * 37, 63],
          [0, 22],
        );
        disc(d * 49, -26, 14, dark, trim, 3);
        disc(d * 49, -26, 6, trim);
      }
      path(trim, ink, 2, [0, -51], [13, -11], [0, 53], [-13, -11]);
    } else if (i === 0) {
      path(
        '#60b3c8',
        trim,
        3,
        [-11, 48],
        [-60, -11],
        [-71, -6],
        [-54, -31],
        [-28, -11],
        [-39, -12],
        [-4, 26],
        [-4, -38],
        [4, -38],
        [4, 26],
        [39, -12],
        [28, -11],
        [54, -31],
        [71, -6],
        [60, -11],
        [11, 48],
        [0, 68],
      );
      disc(0, -47, 18, null, trim, 6);
    } else if (i === 1) {
      for (const d of [-1, 1]) {
        disc(d * 43, 0, 33, '#613970', '#ae9bb9', 4);
        disc(d * 43, 0, 18, '#354070', '#eda4e8', 5);
      }
    } else {
      const count = 8;
      for (let n = 0; n < count; n++) {
        c.rotate(tau / count);
        path(base, trim, 1, [0, -20], [12, -56], [0, -92], [-12, -56]);
        path('#10142489', null, 0, [0, -20], [0, -92], [-12, -56]);
      }
    }
    disc(0, 0, 19, trim, ink, 2);
    disc(0, 0, 12, '#73c3b3', ink);
  }
  etch(c, key, r, i, side);
  if (tiles.size >= 14) tiles.delete(tiles.keys().next().value);
  tiles.set(room, tile);
  return tile;
}
function floor(key, h, stage) {
  if (!inView(h.x, h.y, h.r + 150)) return;
  const tile = tiles.get(h) || pave(key, h);
  g.save();
  g.translate(h.x, h.y);
  const m = tile.width / 2;
  g.drawImage(tile, -m, -m);
  if (h.i > stage) o(0, 0, h.r, h.r, '#09061bc3');
  g.restore();
}
function bridge(key, link, stage) {
  if (link.i > stage) return;
  const { a, b, len, angle, r } = link;
  if (!inView((a.x + b.x) / 2, (a.y + b.y) / 2, len / 2 + 160)) return;
  const [dark, base, trim, lit] = palette[key];
  g.save();
  g.translate(a.x, a.y);
  g.rotate(angle);
  const start = a.r * 0.6,
    end = len - b.r * 0.41;
  g.fillStyle = ink;
  g.fillRect(start, -r - 9, end - start, 2 * r + 18);
  const spacing = key === 'belfry' ? 44 : 28;
  const beam = g.createLinearGradient(0, -r, 0, r);
  for (const [v, col] of [
    [0, ink],
    [0.18, dark],
    [0.41, base],
    [0.48, base],
    [0.83, dark],
    [1, ink],
  ])
    beam.addColorStop(v, col);
  for (let u = start, j = 0; u < end; u += spacing, j++) {
    g.fillStyle = beam;
    g.fillRect(u, -r, spacing - 2, r * 2);
    g.fillStyle = j % 3 ? '#ffffff34' : '#ffffff46';
    g.fillRect(u, -r, 2, r * 2);
    if (key === 'warren')
      for (let v = 0; v < 4; v++) {
        const k = rand(j, v);
        l('#2410224d', 1, [u + 4 + k * 17, -r + 7], [u + 7 + k * 14, k * r], [u + 4 + k * 18, r - 3]);
      }
    for (const y of [-r + 9, r - 9]) {
      o(u + 6, y, 3, 3, ink);
      o(u + 5.6, y - 0.7, 2.2, 2.2, trim);
    }
    if (key === 'mine' && j % 2 === 0) l('#f7ce6699', 7, [u - 31, -18], [u, -1], [u - 31, 18]);
    if (key === 'belfry') p('#7eafa149', [u, -16], [u + 21, 0], [u, 16], [u - 21, 0]);
  }
  for (const d of [-1, 1]) {
    l(ink, 11, [start, r * d], [end, r * d]);
    l(trim, 4, [start, r * d], [end, r * d]);
    for (let u = start; u < end; u += spacing * 2) {
      o(u, d * (r - 12), 6, 6, ink);
      o(u, d * (r - 12), 3.5, 3.5, lit);
    }
  }
  g.restore();
}
function marks(key, link, stage, run) {
  if (link.i > stage) return;
  const { a, b, angle } = link;
  const lit = b.use ? activated(b, run) : false;
  const c = lit ? '#77b9a7' : b.use === 'rest' ? '#b7f785' : palette[key][3];
  g.save();
  g.translate(a.x, a.y);
  g.rotate(angle);
  const f = (state.time * 0.5) % 1;
  for (let j = 1; j <= 3; j++) {
    const u = a.r - 100 + j * 25;
    g.globalAlpha = lit ? 0.35 : 0.58 + Math.sin(tau * f - j) * 0.33;
    l(c, 4, [u - 8, -12], [u + 6, 0], [u - 8, 12]);
  }
  g.restore();
}
function emblem(key, h, run) {
  if (!inView(h.x, h.y, h.r + 120) || h.i > openTo(key, run)) return;
  if (h.use === 'switch') {
    if (!run.power && run.mode !== 'levers') plaque('SEALED · DEFEAT FLINT', h.x, h.y - 66, gold);
    return;
  }
  const t = state.time,
    done = activated(h, run),
    c = done ? '#80938d' : palette[key][3];
  g.save();
  g.translate(h.x, h.y);
  o(0, 4, 52, 19, '#0c0a1caf');
  const lift = -6 + 6 * Math.cos(t * 2);
  if (!done) glow(0, -46, 118, c, 0.42);
  if (h.use === 'ring') {
    l(ink, 18, [-45, 0], [-45, -102], [45, -102], [45, 0]);
    l(gold, 5, [-45, 0], [-45, -102], [45, -102], [45, 0]);
    g.save();
    g.translate(0, -98);
    g.rotate(done ? 0 : 0.18 * Math.sin(t * 2));
    p(ink, [-35, 67], [-25, 31], [-15, 12], [15, 12], [25, 31], [35, 67]);
    p('#dc9647', [-27, 57], [-11, 14], [11, 14], [27, 57]);
    l(gold, 6, [-33, 60], [33, 60]);
    o(0, 69, 7, 8, c);
    o(0, 31, 7, 9, c);
    g.restore();
  } else if (h.use === 'free') {
    for (const d of [-1, 1]) {
      const u = 21 + 8 * Math.sin(t * 6);
      if (!done) {
        p('#743092', [d * 3, -36 + lift], [d * u, -68 + lift], [d * (u + 10), -39 + lift], [d * 14, -17 + lift]);
        o(d * 14, -40 + lift, 5, 7, c);
      }
      l(gold, 4, [d * 38, -2], [d * 38, -66], [d * (done ? 42 : 0), -89]);
    }
    if (!done) o(0, -40 + lift, 5, 18, gold);
    l(ink, 12, [-46, 0], [46, 0]);
    l('#bd6d3d', 5, [-46, -3], [46, -3]);
  } else if (h.use === 'vent') {
    l(ink, 25, [0, -70], [0, 0]);
    l('#957162', 15, [0, -70], [0, 0]);
    g.translate(0, -50);
    o(0, 0, 40, 40, '#251425');
    o(0, 0, 36, 36, '#b64327');
    o(0, 0, 27, 27, '#271b2b');
    for (let j = 0; j < 6; j++) {
      g.rotate(tau / 6);
      l(c, 6, [0, 0], [28, 0]);
    }
    o(0, 0, 11, 11, '#efac54');
    g.translate(0, 50);
  } else {
    for (let j = -1; j <= 1; j++) {
      const u = 25 * j,
        v = Math.abs(j) * 7;
      l(ink, 18, [u, v], [u, v - 41]);
      l('#988164', 9, [u, v], [u, v - 35]);
      if (!done) {
        o(u, v - 42 + lift, 9, 13, '#8eec77');
        o(u, v - 42 + lift, 4, 8, '#ffffff');
      }
    }
    if (!done) {
      l('#deffac', 6, [0, -92], [0, -64]);
      l('#deffac', 6, [-14, -78], [14, -78]);
    }
  }
  g.restore();
  plaque(done ? '✓ ' + h.name : 'E · ' + h.name, h.x, h.y - 131, c);
}
// Room-specific dressing is painted below all hostile warning decals.
function borderDetail(key, h) {
  const { x, y, r, i } = h;
  if (!inView(x, y, r + 175)) return;
  const t = state.time;
  g.save();
  g.translate(x, y);
  for (let n = 0; n < 22; n++) {
    const a = (tau * n) / 22,
      dx = Math.cos(a),
      dy = Math.sin(a);
    if (Math.abs(dy) < 0.25) continue;
    if (
      passages[key].some(
        (link) => link.a === h && link.b.use && Math.abs(Math.atan2(Math.sin(a - link.angle), Math.cos(a - link.angle))) < 0.49,
      )
    )
      continue;
    const u = dx * (r - 32),
      v = dy * (r - 32);
    if (!inView(x + u, y + v, 180)) continue;
    g.save();
    g.translate(u, v);
    const f = rand(n, i + 9);
    if (key === 'belfry') {
      if (f < 0.48 && structure(g, 'crystal', 0, 3, 87 + f * 75, 130 + f * 77, n % 2 === 0)) {
        glow(-7, -80, 78, '#66e3ed', 0.18 + 0.06 * Math.cos(t * 2 + n));
        g.restore();
        continue;
      }
      if (f > 0.84 && structure(g, 'tooth', 0, 0, 103 + f * 11, 121 + 23 * f, n % 2 === 0)) {
        plant(g, 'kelp', -15, 5, 67, 70);
        g.restore();
        continue;
      }
      o(3, 3, 52, 19, '#03142772');
      p(ink, [-30, 4], [-23, -42], [0, -62], [25, -41], [32, 4], [0, 13]);
      p('#3c626d', [-28, 3], [-18, -42], [0, -54], [2, 11]);
      l('#ac8858', 4, [-25, -38], [0, -28], [26, -39]);
      if (f < 0.62) {
        const b = Math.cos(t * 3 + n) * 6;
        p('#67ecdf', [-14, -53], [b, -109 - f * 47], [14, -54], [0, -40]);
        p('#c5ffec', [-4, -51], [b, -113 - f * 47], [1, -43]);
        glow(0, -61, 74, '#3de8ff', 0.49);
      } else {
        for (let j = 0; j < 3; j++) {
          const w = 13 * j - 10;
          l('#9f5549', 5, [w, -40], [w + 3, -56], [w - 4, -76 - f * 28]);
          l('#daa389', 3, [w + 4, -61], [w + 14, -73 - f * 26]);
        }
      }
    } else if (key === 'warren') {
      if (i > 0 || f < 0.54) {
        const shroom = i === 2 ? 'inkcap' : i === 1 ? 'violet' : 'kelp';
        plant(g, shroom, 18, -12, 62 + f * 69);
        plant(g, n % 2 ? 'violet' : 'inkcap', -12, 0, 39 + 22 * f);
      }
      for (let j = 0; j < (i === 0 ? 8 : 3); j++) {
        const k = rand(n, j),
          m = rand(j + i, n),
          a = 28 - m * 69,
          b = 9 - k * 24;
        const c = i === 0 ? '#ffa558' : i === 1 ? '#cf9fff' : '#ffde6a';
        p('#376243', [a - 9, b + 5], [a - 6, b - 8], [a - 19, b - 22 - m * 11], [a + 5, b - 8], [a + 13, b - 18], [a + 9, b + 2]);
        if (j > 3) continue;
        o(a, b, 14, 7, '#1a0d274d');
        const z = b - 18 - 28 * k;
        l(ink, 12, [a, b], [a + 2, z]);
        l('#f3d3aa', 8, [a, b], [a + 2, z]);
        if (i === 0) {
          o(a + 2, z, 7, 4, '#f7ba73');
          o(a + 2, z - 9, 4.2, 7 + Math.cos(t * 5 + j) * 2, '#fff6ad');
        } else {
          o(a + 3, z, 16, 14, i === 1 ? '#6f4da8' : '#bf5a26');
          o(a + 3, z + 4, 17, 7, c);
          o(a - 1, z - 7, 4, 3, '#fff5c9');
        }
        glow(a, z, 37, c, 0.45);
      }
    } else {
      if (f < 0.42) plant(g, 'kiln', dx * 44, dy * 43, 161 + 92 * f);
      g.rotate(a);
      p('#151522', [-106, -36], [22, -31], [26, 28], [-99, 34]);
      for (let j = 0; j < 6; j++) {
        const s = -92 + j * 18;
        l('#a54721', 11, [s, -28], [s, 27]);
        l('#ec6f1a', 8, [s, -23], [s, 24]);
        l('#ffd754', 3, [s, -9], [s, 17]);
      }
      glow(-41, 0, 104, '#ff4c12', 0.49 + 0.2 * Math.cos(t * 5 + n));
      l('#9a6a46', 4, [-102, -29], [14, -27]);
      l('#9a6a46', 4, [-102, 29], [14, 27]);
    }
    g.restore();
  }
  if (key === 'belfry') {
    // Sun shafts refract through the rose windows and break into suspended silt.
    for (let j = -1; j <= 1; j++) {
      const u = 251 * j + Math.sin(t * 0.62 + i) * 22;
      const beam = g.createLinearGradient(u + 120, -r, u - 160, r * 0.64);
      beam.addColorStop(0, '#88fde716');
      beam.addColorStop(0.68, '#95d8ff08');
      beam.addColorStop(1, '#66aaef00');
      for (let k = 0; k < 3; k++) {
        const b = u + 51 * k;
        p(beam, [b + 81, -r + 71], [b + 105, -r + 71], [b - 109, 346], [b - 177, 336]);
      }
      glow(u - 51, 171, 109, '#53b7c3', 0.1);
    }
  }
  for (let j = 0; j < 49; j++) {
    const a = rand(j, i) * tau,
      dist = 160 + (r - 186) * rand(j + 22, i * 3);
    const u = Math.cos(a) * dist + Math.sin(t + j) * 7,
      v = Math.sin(a) * dist + Math.cos(t * 2 + j) * 13;
    const s = 0.5 + 0.5 * Math.sin(t * 1.91 + j * 2);
    if (key === 'mine') {
      l('#ffb45b9c', 1.6, [u, v], [u - 2, v + s * 7]);
    } else {
      const c = key === 'belfry' ? '#bcfaff' : '#fff6a2';
      glow(u, v, 12, c, s * 0.4);
      o(u, v, s * 2, s * 2, c);
    }
  }
  g.restore();
}

export function drawDelve(key, run) {
  const stage = openTo(key, run);
  g.save();
  g.translate(-cam.x, -cam.y);
  g.lineJoin = 'round';
  depths(key);
  const all = [...rooms[key], ...wings[key]];
  for (const h of all) {
    if (!inView(h.x, h.y, h.r + 184)) continue;
    for (let j = 5; j >= 1; j--) {
      o(h.x, h.y + 18 * j, h.r + 11, h.r + 11, ink);
      o(h.x, h.y + 18 * j - 4, h.r + 8, h.r + 8, palette[key][0]);
    }
  }
  for (const link of passages[key]) bridge(key, link, stage);
  for (const h of all) floor(key, h, stage);
  for (const h of rooms[key]) {
    borderDetail(key, h);
    monument(key, h);
    if (h.i > stage) plaque('LOCKED', h.x - h.r + 18, h.y, gold);
  }
  for (const link of passages[key]) marks(key, link, stage, run);
  for (const h of wings[key]) emblem(key, h, run);
  g.restore();
}
