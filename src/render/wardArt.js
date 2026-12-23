// The new city blocks have their own silhouettes, stonework and moving crowns. Each roof is anchored to one terrain sample.
import { ctx, cam, W, H, stillCanvas } from './canvas.js';
import { buildings } from '../world/city.js';
import { strongholds } from '../world/strongholds.js';
import { terrainZ } from '../world/elevation.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { materials, dome as cupola, sign } from './masonry.js';
import { seal } from './heraldry.js';
import { glow } from './landscape.js';

// The colours of a ward: those of its capital's masonry, and what only stands here.
const wardColours = (m, own) => ({
  ink: m.ink,
  line: m.joint,
  shade: m.shade,
  stone: m.stone,
  lit: m.light,
  tileDark: m.slate,
  tileL: m.cloth,
  tile: m.tile,
  tileH: m.lip,
  gold: m.metal,
  glass: m.white,
  ...own,
});
const colours = {
  home: {
    ink: '#251d2e',
    line: '#50333a',
    shade: '#916044',
    stone: '#c59260',
    lit: '#f3d596',
    tileDark: '#233a51',
    tileL: '#23616c',
    tile: '#3e9a9b',
    tileH: '#86c5b2',
    gold: '#e1a246',
    glass: '#fff9b5',
    flame: '#f18334',
  },
  sun: wardColours(materials.sun, { gold: '#efae4b', flame: '#fc540e' }),
  moon: wardColours(materials.moon, { tileL: '#125369', flame: '#71fafa' }),
};
const images = new Map();
function painter(g, b) {
  const { ward: side, w, h, ordinal: id, kind } = b,
    moon = side === 'moon',
    sun = side === 'sun';
  const { ink, line, shade, stone, lit, tileDark, tileL, tile, tileH, gold, glass, flame } = colours[side];
  const rand = (i) => hash2(id + 4, i * 137 + side.length);
  function shape(c, edge, ...pts) {
    g.fillStyle = c;
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.closePath();
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 2;
      g.stroke();
    }
  }
  function rect(c, x, y, a, d, edge) {
    g.fillStyle = c;
    g.fillRect(x, y, a, d);
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1.8;
      g.strokeRect(x, y, a, d);
    }
  }
  function oval(c, x, y, rx, ry = rx, edge) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 2;
      g.stroke();
    }
  }
  function lineTo(c, l, ...pts) {
    g.lineWidth = l;
    g.strokeStyle = c;
    g.beginPath();
    for (let j = 0; j < pts.length; j += 2) g.lineTo(pts[j], pts[j + 1]);
    g.stroke();
  }
  function star(x, y, r, c, points = 8) {
    const p = [];
    for (let i = 0; i < points * 2; i++) {
      const a = (i * Math.PI) / points,
        k = i % 2 ? r * 0.49 : r;
      p.push(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    shape(c, line, ...p);
  }
  function arch(c, x, y, a, t, border) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - a / 2, y);
    g.lineTo(x - a / 2, y - t * 0.6);
    g.quadraticCurveTo(x - a / 2, y - t * 0.87, x, y - t);
    g.quadraticCurveTo(x + a / 2, y - t * 0.87, x + a / 2, y - t * 0.6);
    g.lineTo(x + a / 2, y);
    g.closePath();
    g.fill();
    if (border) {
      g.lineWidth = 2;
      g.strokeStyle = border;
      g.stroke();
    }
  }
  function window(x, y, a, t, j) {
    arch(lit, x, y + 1, a + 7, t + 6, line);
    arch(ink, x, y, a + 2, t + 1);
    arch(j % 6 === 0 ? tileDark : flame, x, y - 2, a - 3, t - 5);
    if (j % 6) arch(glass, x - 1, y - 4, a - 6, t - 9);
    rect(line, x - 1, y - t + 2, 2, t);
    rect(line, x - a / 2, y - t * 0.5, a, 2);
    rect(ink, x - a / 2 - 5, y - 1, a + 10, 5);
    rect(gold, x - a / 2 - 4, y - 1, a + 8, 2);
  }
  function door(x, y, a, t) {
    const base = moon ? tileDark : line;
    arch(shade, x, y, a + 20, t + 16, ink);
    arch(gold, x, y, a + 10, t + 9, line);
    arch(ink, x, y, a + 4, t + 4);
    arch(base, x, y, a, t);
    for (let i = -2; i <= 2; i++) rect(i === 0 ? ink : stone + '70', x + a * i * 0.18 - 1, y - t * 0.71, 2, t * 0.71);
    for (const j of [0.25, 0.62]) {
      rect(ink, x - a / 2, y - j * t, a, 5);
      rect(gold, x - a / 2 + 2, y - j * t, a - 4, 1);
      for (const m of [-1, 1]) oval(gold, x + m * a * 0.36, y - j * t + 2, 2);
    }
    oval(gold, x, y - t * 0.42, 4, 4, ink);
    shape(gold, line, x - 6, y - t - 8, x, y - t - 20, x + 6, y - t - 8, x, y - t);
  }
  function ledge(x, y, a, trim = lit) {
    rect(ink, x - a / 2 - 4, y - 3, a + 8, 10);
    rect(shade, x - a / 2 - 2, y - 1, a + 4, 6);
    rect(trim, x - a / 2 - 3, y - 2, a + 6, 3);
  }
  function facade(x, y, a, t, levels = 2, entry = false) {
    const root = x - a / 2,
      top = y - t;
    rect(stone, root, top, a, t, ink);
    rect(shade, root + a * 0.73, top, a * 0.27, t);
    rect(lit + 'aa', root + 3, top, a * 0.17, t);
    const rows = Math.floor(t / 10);
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < a / 22; k++) {
        const u = root + ((k * 21 + (i % 2) * 11) % Math.max(1, a - 13)),
          v = y - i * 10 - 9;
        const r = rand(i * 37 + k + x);
        rect(r > 0.55 ? line + '54' : lit + '65', u + 1, v, 7 + r * 5, 4 + r * 4);
      }
    }
    for (const m of [-1, 1]) {
      const u = x + m * (a / 2 - 5);
      rect(shade, u - 5, top, 10, t, ink);
      rect(lit, u - 4, top, 3, t);
      for (let i = 0; i < t / 13; i++) rect(line, u - 5, y - i * 13 - 2, 10, 2);
    }
    rect(ink + '69', root + 2, top, a - 4, 13);
    const n = Math.max(1, 2 * Math.floor(a / 73) + 1),
      dy = t / levels;
    for (let j = 0; j < levels; j++) {
      const floor = y - dy * j;
      ledge(x, floor - 4, a, j ? lit : stone);
      if (dy >= 30) {
        for (let k = 0; k < n; k++) {
          const offset = ((k - (n - 1) / 2) * (a - 8)) / n;
          if (entry && j === 0 && Math.abs(offset) < 36) continue;
          window(x + offset, floor - 10, Math.min(19, ((a - 10) / n) * 0.39), Math.min(dy - 15, 49), id + k + j);
        }
      }
    }
    if (entry) door(x, y, Math.min(a * 0.38, 44), Math.min(67, dy * 0.8));
    ledge(x, top, a, gold);
  }
  function roof(x, y, a, t, spire = false) {
    const r = a / 2,
      span = spire ? 0 : (0.16 + rand(x) * 0.25) * r;
    shape(tileDark, ink, x - r - 6, y, x - span, y - t, x + span, y - t, x + r + 6, y, x, y + 8);
    shape(tile, null, x - r, y - 2, x - span, y - t + 2, x + span, y - t + 2, x + r * 0.47, y - 1);
    shape(tileL, null, x - r, y, x - span, y - t, x - r * 0.48, y);
    shape(tileH, null, x - r, y - 3, x - span, y - t, x - r * 0.81, y - 6);
    const levels = Math.max(2, Math.ceil(t / 14));
    for (let j = 1; j < levels; j++) {
      const f = j / levels,
        dx = (1 - f) * r + span * f,
        v = y - t * f;
      lineTo(tileDark + 'cf', 2, x - dx, v, x, v + 3, x + dx, v);
      lineTo(tileH + '88', 1.3, x - dx, v + 2, x + dx * 0.47, v + 3);
      if (dx > 16)
        for (let i = 0; i < dx / 17; i++) {
          const xm = x - dx + 10 + 20 * i + (j % 2) * 5;
          lineTo(tileDark + '8a', 1, xm, v, xm + 3, v - 7);
        }
    }
    lineTo(gold, 3, x - r - 6, y, x, y + 6, x + r + 6, y);
    if (spire) {
      star(x, y - t, 7, gold, 4);
      if (moon) shape(glass, tileDark, x, y - t - 15, x - 4, y - t - 8, x, y - t, x + 4, y - t - 8);
    } else ledge(x, y - t, span * 2, gold);
  }
  function dome(x, y, a, t, c = tile) {
    const r = a * 0.5;
    g.fillStyle = c;
    g.strokeStyle = ink;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x - r, y);
    g.bezierCurveTo(x - r, y - t * 0.82, x - r * 0.22, y - t * 0.73, x, y - t);
    g.bezierCurveTo(x + r * 0.22, y - t * 0.73, x + r, y - t * 0.82, x + r, y);
    g.closePath();
    g.fill();
    g.stroke();
    for (let i = -2; i <= 2; i++) {
      g.strokeStyle = i < 1 ? gold : tileDark;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, y - t);
      g.quadraticCurveTo(x + i * r * 0.52, y - t * 0.65, x + i * r * 0.36, y);
      g.stroke();
    }
    ledge(x, y, a, gold);
    star(x, y - t, 8, gold, 6);
  }
  function tower(x, y, a, t, spire = true) {
    const apex = t * (moon ? 0.43 : 0.33);
    facade(x, y, a * 0.76, t - apex, Math.max(1, Math.round((t - apex) / 72)));
    ledge(x, y - t + apex + 16, a * 0.86);
    if (moon && (!spire || a > 52)) cupola(g, materials.moon, x, y - t + apex - 5, a * 0.5, apex - 8, id % 3 !== 0);
    else if (spire) roof(x, y - t + apex, a, apex, true);
    else dome(x, y - t + apex, a, apex);
  }
  function banner(x, y, a, t) {
    shape(tileL, ink, x - a / 2, y, x + a / 2, y, x + a / 2, y + t, x, y + t + a * 0.47, x - a / 2, y + t);
    lineTo(gold, 2, x - a * 0.4, y, x - a * 0.4, y + t - 3, x, y + t + a * 0.31, x + a * 0.4, y + t - 3, x + a * 0.4, y);
    if (sun || moon) seal(g, side, x, y + t * 0.5, a * 0.85);
    else star(x, y + t * 0.55, a * 0.35, gold, 4);
  }
  function wings(wide, t, spire) {
    for (const d of [-1, 1]) {
      const u = d * w * (0.49 - wide / 2);
      tower(u, -3, w * wide, t, spire);
      banner(u, -t * 0.48, w * wide * 0.32, t * 0.26);
    }
  }
  function ridge() {
    const span = w * 0.91;
    facade(0, -7, span, h * 0.42, h > 220 ? 2 : 1, true);
    roof(0, -7 - h * 0.42, span, h * 0.28);
  }
  function timber() {
    ridge();
    const panes = Math.max(2, Math.floor(w / 76));
    for (let i = 0; i < panes; i++) {
      const x = ((i - (panes - 1) / 2) * w * 0.82) / panes;
      gable(x, -h * 0.49, (w * 0.7) / panes, h * 0.22);
    }
  }
  function gable(x, y, a, t) {
    rect(stone, x - a * 0.44, y - t * 0.5, a * 0.88, t * 0.5, line);
    shape(lit, ink, x - a / 2, y - t * 0.5, x, y - t, x + a / 2, y - t * 0.5);
    lineTo(tileDark, 4, x - a / 2 - 4, y - t * 0.45, x, y - t - 4, x + a / 2 + 4, y - t * 0.45);
    if (t > 29) window(x, y, 11, t * 0.6, 1);
  }
  function render() {
    oval('#100c256a', 6, 3, w * 0.51, 18);
    if (kind === 'clock' || kind === 'mill') {
      timber();
      const u = kind === 'mill' ? w * 0.14 : 0;
      facade(u, -10, w * 0.27, h * 0.72, 3, true);
      roof(u, -10 - h * 0.72, w * 0.37, h * 0.2, true);
      if (kind === 'clock') {
        const v = -h * 0.58;
        oval(line, u, v, 42, 42, ink);
        oval(gold, u, v, 37);
        oval(ink, u, v, 31);
        oval(lit, u, v, 28);
        for (let j = 0; j < 12; j++) {
          const t = (Math.PI * j) / 6;
          oval(line, u + Math.sin(t) * 23, v - Math.cos(t) * 23, 2);
        }
      }
    } else if (kind === 'arena') {
      // A cross section of a continuous oval, with two banks of vaulted
      // galleries and an open sand floor. Each arch faces along the same ellipse.
      g.save();
      g.scale(w / 630, h / 566);
      const sweep = (rx, ry, y, a, b, col, d) => {
        g.beginPath();
        g.ellipse(0, y, rx, ry, 0, a, b);
        g.strokeStyle = col;
        g.lineWidth = d;
        g.stroke();
      };
      const band = (rx, ry, y, drop, front, colour) => {
        const a = front ? 0 : Math.PI,
          b = a + Math.PI;
        g.beginPath();
        g.ellipse(0, y, rx, ry, 0, a, b);
        g.ellipse(0, y + drop, rx, ry, 0, b, a, true);
        g.closePath();
        g.fillStyle = colour;
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 3;
        g.stroke();
        sweep(rx, ry, y, a, b, gold, 3);
        sweep(rx, ry, y + 7, a, b, lit, 2);
      };
      function vault(x, y, width, height, gate = false) {
        const a = width / 2;
        g.save();
        g.translate(x, y);
        for (const [j, col] of [
          [0, ink],
          [3, gate ? gold : lit],
          [6, shade],
          [8, ink],
        ]) {
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(-a + j, 0);
          g.arc(0, -height + a, a - j, Math.PI, Math.PI * 2);
          g.lineTo(a - j, 0);
          g.fill();
        }
        for (let i = -2; i <= 2; i++) {
          const u = (i * (width - 18)) / 5;
          const top = -height + a - Math.sqrt(Math.max(0, (a - 9) ** 2 - u * u));
          rect(gate ? '#675241' : '#3d3540', u, top, 2, -top);
        }
        rect(gold, -4, -height - 4, 8, 10, ink);
        if (gate) {
          rect(gold, -a + 7, -18, width - 14, 2);
          seal(g, side, 0, -40, 29);
        }
        g.restore();
      }
      oval('#160f2090', 0, -134, 310, 145);
      const stoneWash = g.createLinearGradient(-295, 0, 290, 0);
      for (const [at, c] of [
        [0, ink],
        [0.16, stone],
        [0.5, shade],
        [0.88, stone],
        [1, ink],
      ])
        stoneWash.addColorStop(at, c);
      band(293, 127, -341, 179, false, stoneWash);
      for (let i = -9; i <= 9; i++) {
        const a = i * 0.155,
          x = 283 * Math.sin(a),
          y = -257 - 120 * Math.cos(a),
          k = Math.cos(a);
        if (i % 3 === 0) {
          banner(x, y - 64, 24 + 13 * k, 78);
        } else vault(x, y, 21 + 20 * k, 65);
      }
      for (let i = 0; i < 8; i++) {
        const r = 287 - i * 8;
        oval(i % 2 ? '#4d4752' : '#262638', 0, -248 + i * 9, r, 116 - i * 4, ink);
        sweep(r, 116 - i * 4, -248 + i * 9, Math.PI, 2 * Math.PI, i % 3 ? lit : gold, 3);
      }
      const sand = g.createRadialGradient(-53, -214, 7, 0, -189, 237);
      sand.addColorStop(0, '#fce1a0');
      sand.addColorStop(0.57, '#c49055');
      sand.addColorStop(1, '#704636');
      oval(sand, 0, -186, 227, 104, ink);
      for (let i = 0; i < 220; i++) {
        const r = Math.sqrt(rand(i)),
          a = i * 2.41;
        oval(i % 2 ? '#653c2f4d' : '#fff2b56d', r * 209 * Math.cos(a), -187 + r * 87 * Math.sin(a), 1 + rand(i + 240) * 3, 1);
      }
      for (const r of [60, 75, 193]) sweep(r, r * 0.445, -188, 0, Math.PI * 2, '#f8d691', 2);
      g.save();
      g.translate(0, -189);
      g.scale(1, 0.55);
      seal(g, side, 0, 0, 85, '#85582f');
      g.restore();
      for (const s of [-1, 1]) {
        const x = s * 141;
        oval('#45263255', x, -181, 30, 7);
        rect('#5b3929', x - 4, -223, 8, 43);
        for (const r of [20, 15, 10, 5]) oval(r % 2 ? '#eed6a0' : '#572e2d', x, -224, r * 0.76, r, ink);
        tower(s * 265, -193, 81, 219);
        banner(s * 265, -324, 32, 66);
        for (const i of [-1, 1]) {
          const u = s * 162 + i * 20;
          lineTo(ink, 6, u, -408, u + i * 12, -521);
          lineTo(gold, 3, u, -408, u + i * 12, -521);
          shape(gold, ink, u + i * 12, -543, u + i * 12 - 7, -521, u + i * 12, -514, u + i * 12 + 7, -521);
        }
      }
      facade(0, -383, 128, 79, 1, true);
      roof(0, -461, 152, 72, true);
      banner(0, -452, 43, 53);
      band(293, 114, -212, 87, true, stoneWash);
      band(299, 117, -272, 61, true, stoneWash);
      for (let i = -8; i <= 8; i++) {
        const t = i * 0.17,
          k = Math.cos(t),
          x = 289 * Math.sin(t),
          y = -133 + k * 113;
        if (Math.abs(i) < 2) continue;
        vault(x, y - 1, 20 + 21 * k, 71);
        if (i % 2 === 0) banner(x, y - 125, 22 + 8 * k, 39);
        else vault(x, y - 83, 20 + 12 * k, 45);
      }
      for (const s of [-1, 1]) {
        tower(83 * s, -17, 74, 219);
        banner(s * 83, -140, 28, 76);
      }
      for (let i = 0; i < 5; i++) rect(i % 2 ? stone : shade, -80 + i * 5, 8 - i * 5, 160 - i * 10, 6, ink);
      facade(0, -14, 119, 135, 1);
      vault(0, -13, 71, 111, true);
      ledge(0, -149, 124, gold);
      roof(0, -151, 141, 52, true);
      g.restore();
    } else if (kind === 'glass') {
      facade(0, 0, w * 0.91, h * 0.33, 1, true);
      for (const d of [-1, 1]) dome(d * w * 0.29, -h * 0.33, w * 0.33, h * 0.36, '#338d91');
      dome(0, -h * 0.33, w * 0.43, h * 0.6, '#51b5b2');
      for (let k = 0; k < 7; k++) {
        const x = (k - 3) * w * 0.112;
        oval('#25543e', x, -h * 0.34, 22, 9);
        oval('#9bbb59', x, -h * 0.36, 14, 8);
      }
      for (const d of [-1, 1]) tower(d * w * 0.438, 0, w * 0.092, h * 0.61);
    } else if (kind === 'forge') {
      for (let j = -1; j <= 1; j++) {
        const x = j * w * 0.24,
          t = h * (0.94 - Math.abs(j) * 0.17);
        facade(x, -h * 0.22, w * 0.12, t - h * 0.22, 1);
        rect(line, x - w * 0.08, -t, w * 0.16, 20, ink);
        rect(gold, x - w * 0.08, -t + 7, w * 0.16, 4);
        oval(ink, x, -t, w * 0.08, 8, gold);
      }
      ridge();
      for (let k of [-1, 1]) {
        const x = k * w * 0.27;
        arch(ink, x, -5, w * 0.21, h * 0.34, gold);
        arch(flame, x, -7, w * 0.165, h * 0.29);
        arch(glass, x, -8, w * 0.13, h * 0.19);
        for (let q = -2; q <= 2; q++) rect(line, x + q * w * 0.034, -h * 0.322, 5, h * 0.321);
      }
    } else if (kind === 'spire' || kind === 'crown') {
      ridge();
      wings(0.198, h * (moon ? 0.71 : 0.78), sun);
      tower(0, -3, w * 0.303, h * 0.94, sun);
      banner(0, -h * 0.56, w * 0.085, h * 0.24);
      door(0, 0, w * 0.105, h * 0.19);
      if (!moon) star(0, -h * 0.69, w * 0.083, gold, 12);
    } else if (kind === 'shrine') {
      for (let j = -2; j <= 2; j++)
        tower(j * w * 0.187, -h * (0.59 - 0.23 * Math.abs(j)), w * 0.145, h * (0.34 + 0.04 * Math.abs(j)));
      facade(0, 0, w * 0.89, h * 0.24, 1, true);
      oval(tileDark, 0, -h * 0.52, w * 0.15, h * 0.173, gold);
      oval(ink, 0, -h * 0.52, w * 0.13, h * 0.147);
      oval(glass, 0, -h * 0.52, w * 0.084, h * 0.097);
      oval(ink, 10, -h * 0.546, w * 0.077, h * 0.092);
    } else if (kind === 'orrery') {
      facade(0, -3, w * 0.9, h * 0.22, 2, true);
      wings(0.156, h * 0.583, true);
      dome(0, -h * 0.22, w * 0.637, h * 0.305);
      for (const d of [-1, 1]) tower(d * w * 0.277, -h * 0.16, w * 0.132, h * 0.7, true);
    } else if (kind === 'quay') {
      ridge();
      for (const d of [-1, 1]) {
        const q = (id % 2 === 0 ? d : -d) > 0;
        tower(d * w * 0.346, -2, w * 0.237, h * (q ? 0.945 : 0.68), q);
      }
      gable(0, -h * 0.41, w * 0.46, h * 0.29);
      banner(0, -h * 0.41, w * 0.097, h * 0.158);
    } else if (kind === 'arcade') {
      facade(0, 0, w * 0.91, h * 0.66, 1);
      roof(0, -h * 0.66, w * 0.94, h * 0.235);
      const n = Math.floor(w / 50);
      for (let j = 0; j < n; j++) {
        const x = ((j - (n - 1) / 2) * w * 0.84) / n;
        arch(ink, x, 0, (w * 0.67) / n, h * 0.537, gold);
        arch(tileDark, x, 0, (w * 0.54) / n, h * 0.453);
        banner(x, -h * 0.43, 18, h * 0.27);
      }
    } else if (kind === 'pavilion') {
      const d = w * 0.87;
      for (let i = -2; i <= 2; i++) rect(stone, i * d * 0.24 - 5, -h * 0.54, 10, h * 0.54, line);
      roof(0, -h * 0.46, d, h * 0.443);
      for (let i = -2; i <= 2; i++) {
        rect(i % 2 ? tile : lit, d * 0.2 * i - w * 0.089, -h * 0.453, w * 0.175, h * 0.104, ink);
        oval(i % 2 ? tile : lit, d * 0.2 * i, -h * 0.36, w * 0.087, h * 0.093, ink);
      }
      rect(line, -w * 0.48, -h * 0.195, w * 0.96, h * 0.183, ink);
      for (let i = 0; i < 41; i++)
        oval([lit, flame, gold, '#529951'][i % 4], (rand(i) - 0.5) * w * 0.9, -h * (0.21 + 0.06 * rand(i + 70)), 5);
    } else {
      timber();
      if (kind === 'hall') wings(0.161, h * 0.875, side !== 'sun');
      if (kind === 'bakery') {
        rect(line, -w * 0.31, -h * 0.911, w * 0.106, h * 0.317, ink);
        ledge(-w * 0.257, -h * 0.911, w * 0.118);
        gable(0, -h * 0.37, w * 0.42, h * 0.474);
      }
    }
  }
  return render;
}
// The pictures drawn last are kept: fifteen of them, or as many as are on the screen together.
function image(b) {
  const frame = images.get(b);
  if (frame) {
    images.delete(b);
    images.set(b, frame);
    frame.at = state.time;
    return frame.canvas;
  }
  const k = 1.35,
    c = stillCanvas(Math.ceil((b.w + 50) * k), Math.ceil((b.h + 48) * k));
  const g = c.getContext('2d');
  g.scale(k, k);
  g.translate(b.w / 2 + 25, b.h + 20);
  g.lineJoin = g.lineCap = 'round';
  painter(g, b)();
  const [oldest, last] = images.entries().next().value || [];
  if (images.size > 14 && Math.abs(state.time - last.at) > 1) images.delete(oldest);
  images.set(b, { canvas: c, at: state.time });
  return c;
}
function move(b) {
  const g = ctx,
    t = state.time,
    { kind, w, h } = b;
  if (kind === 'clock') {
    g.save();
    g.translate(0, -h * 0.58);
    for (const r of [20, 15]) {
      g.save();
      g.rotate(t * (r === 20 ? 0.23 : 0.019) + r);
      g.fillStyle = '#49212d';
      g.fillRect(-2, -r, 4, r + 3);
      g.restore();
    }
    g.restore();
  } else if (kind === 'mill') {
    g.save();
    g.translate(w * 0.14, -h * 0.61);
    g.rotate(t * 0.57);
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#41262c';
      g.fillRect(-3, -h * 0.305, 7, h * 0.31);
      g.fillStyle = i % 2 ? '#e5c384' : '#9c4e38';
      g.fillRect(-26, -h * 0.295, 22, h * 0.221);
      g.strokeStyle = '#371929';
      g.strokeRect(-26, -h * 0.295, 22, h * 0.221);
      for (let j = 1; j < 5; j++) g.fillRect(-26, -h * 0.295 + h * 0.045 * j, 22, 1);
    }
    g.fillStyle = '#f4ae45';
    g.beginPath();
    g.arc(0, 0, 10, 0, 6.284);
    g.fill();
    g.restore();
  } else if (kind === 'orrery') {
    g.save();
    g.translate(0, -h * 0.73);
    glow(0, 0, 145, '#466aff', 0.75);
    for (let i = 0; i < 4; i++) {
      const a = t * (i % 2 ? 0.26 : -0.21) + i * 1.6;
      g.strokeStyle = i % 2 ? '#ffbc50' : '#ffedbd';
      g.lineWidth = 4;
      g.beginPath();
      g.ellipse(0, 0, 117, 39 + 13 * Math.cos(t + i), a, 0, 6.284);
      g.stroke();
      g.beginPath();
      g.arc(117 * Math.cos(a), 117 * Math.sin(a), 9, 0, 6.284);
      g.fillStyle = i % 2 ? '#93f6ff' : '#cc83ff';
      g.fill();
    }
    g.fillStyle = '#e7faff';
    g.beginPath();
    g.arc(0, 0, 21, 0, 6.284);
    g.fill();
    glow(0, 0, 58, '#83dfff', 0.92);
    g.restore();
  } else if (kind === 'forge' || kind === 'bakery') {
    const ovens = kind === 'forge';
    const count = ovens ? 3 : 1;
    for (let j = 0; j < count; j++) {
      const x = ovens ? (j - 1) * w * 0.24 : -w * 0.257,
        v = ovens ? -h * (0.94 - Math.abs(j - 1) * 0.17) : -h * 0.911;
      for (let k = 0; k < 6; k++) {
        const age = (t * 0.25 + j * 0.39 + k / 6) % 1;
        g.fillStyle = 'rgba(215,203,190,' + 0.42 * (1 - age) + ')';
        g.beginPath();
        g.arc(x + age * 31 + Math.sin(6 * age) * 7, v - 92 * age, 5 + 16 * age, 0, 6.284);
        g.fill();
      }
      if (ovens) glow(x, v, 40, '#ff771a', 0.58 + 0.19 * Math.cos(t * 6 + j));
    }
  }
}
let landmarks; // the buildings of all three wards
const widths = new Map(); // of the signs in the home ward
export function drawWardLandmarks() {
  landmarks ??= [buildings, ...strongholds.map((s) => s.buildings)].flat().filter((b) => b.ward);
  for (const b of landmarks) {
    if (b.x + b.w * 0.55 < cam.x || b.x - b.w * 0.55 > cam.x + W || b.y + 64 < cam.y || b.y - b.h - 300 > cam.y + H) continue;
    ctx.save();
    ctx.translate(b.x, b.y - terrainZ(b.x, b.y));
    ctx.drawImage(image(b), -b.w / 2 - 25, -b.h - 20, b.w + 50, b.h + 48);
    move(b);
    if (b.sign && b.ward !== 'home') sign(ctx, materials[b.ward], 0, -47, b.sign);
    else if (b.sign) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px Georgia';
      let width = widths.get(b.sign);
      if (!width) widths.set(b.sign, (width = ctx.measureText(b.sign).width + 27));
      ctx.fillStyle = '#271c2dee';
      ctx.strokeStyle = '#edae53';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-width / 2, -57, width, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdfa3';
      ctx.fillText(b.sign, 0, -42);
    }
    ctx.restore();
  }
}
