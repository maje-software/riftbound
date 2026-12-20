// Bake the Sunken Crown's three brass and stone floors. No game state or browser work at play time.
import puppeteer from '../tests/browser.mjs';
import { writeFile } from 'node:fs/promises';
const browser = await puppeteer.launch({ headless: true, args: ['--disable-gpu'] });
try {
  const p = await browser.newPage();
  for (let n = 0; n < 3; n++) {
    const art = await p.evaluate(plate, n);
    await writeFile('public/assets/crown-' + n + '.webp', Buffer.from(art, 'base64'));
    console.log('Finished floor', n, Math.floor((art.length * 0.75) / 1024), 'KiB');
  }
} finally {
  await browser.close();
}
function plate(n) {
  let a = 245 + 874 * n;
  const rand = () => ((a = Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { PI, sin, cos, round, max, floor, abs } = Math,
    tau = 2 * PI;
  const r = [960, 1000, 1080][n],
    w = 2 * r;
  const c = document.createElement('canvas');
  c.width = c.height = w;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(r, r);
  g.scale(r / 1000, r / 1000);
  const point = (a, r) => [cos(a) * r, sin(a) * r];
  const ring = (d, col, w = 1) => {
    g.beginPath();
    g.arc(0, 0, d, 0, tau);
    g.lineWidth = w;
    g.strokeStyle = col;
    g.stroke();
  };
  const ellipse = (x, y, r, h, col) => {
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, tau);
    g.fillStyle = col;
    g.fill();
  };
  const line = (col, width, ...pts) => {
    g.beginPath();
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.strokeStyle = col;
    g.lineWidth = width;
    g.stroke();
  };
  const shape = (col, ...pts) => {
    g.beginPath();
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.fillStyle = col;
    g.fill();
  };
  const colours = [
    ['#35444e', '#222934', '#b08e5c', '#ffd580'],
    ['#214852', '#152834', '#598e8a', '#99fbda'],
    ['#49323b', '#251e32', '#b06747', '#ffa37d'],
  ][n];
  const [base, shadow, edge, ink] = colours;
  const dark = '#080b16',
    gold = '#b18353',
    shine = '#edd7a1';
  function gild(path, width, color = edge) {
    g.lineWidth = width + 5;
    g.strokeStyle = '#090813bd';
    g.stroke(path);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke(path);
    g.translate(-1, -1);
    g.lineWidth = max(1, width * 0.4);
    g.strokeStyle = '#ffe8ba63';
    g.stroke(path);
    g.translate(1, 1);
  }
  function petals(num, fn) {
    g.save();
    for (let i = 0; i < num; i++) {
      fn(i);
      g.rotate(tau / num);
    }
    g.restore();
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  ellipse(0, 0, 1000, 1000, dark);
  // Two generations of repairs. Each curved paving block has one lit bevel and a chipped grout edge.
  let ri = 0;
  const R = [0, 115, 171, 242, 312, 406, 499, 577, 664, 750, 818, 891, 955, 997];
  for (const radius of R.slice(1)) {
    const inner = R[ri],
      brightness = [6, 7, 1, 4, 9, 1, 12, 3, 7, 0, 2, 6, 13][ri],
      count = [8, 12, 16, 24, 24, 36, 40, 40, 48, 56, 64, 72, 88][ri++];
    const turn = tau / count;
    const offset = ri * 0.163;
    for (let i = 0; i < count; i++) {
      const start = i * turn + offset + 0.00123,
        end = start + turn - 0.0024;
      const outside = radius - 1 - rand() * 1.2,
        inside = inner + 0.9 + rand() * 0.7;
      const path = new Path2D();
      path.arc(0, 0, outside, start, end);
      path.lineTo(...point(end, inside));
      path.arc(0, 0, inside, end, start, true);
      path.closePath();
      const radial = g.createLinearGradient(...point(start, inside), ...point(end, outside));
      radial.addColorStop(0, base);
      radial.addColorStop(0.7, rand() > 0.8 ? base : shadow);
      radial.addColorStop(1, shadow);
      g.fillStyle = radial;
      g.fill(path);
      g.fillStyle = rand() < 0.25 ? '#10071a26' : 'rgba(201,233,236,' + (brightness + rand() * 9) / 255 + ')';
      g.fill(path);
      g.save();
      g.clip(path);
      g.translate(1.75, 2.25);
      g.strokeStyle = '#abc8c843';
      g.lineWidth = 2.8;
      g.stroke(path);
      g.translate(-3, -4);
      g.strokeStyle = '#07051768';
      g.lineWidth = 3;
      g.stroke(path);
      g.restore();
    }
  }
  // Ancient shifted veins, salt and tides cut through the stones, below the surviving metal.
  for (let j = 0; j < 74; j++) {
    g.save();
    g.rotate(rand() * tau);
    let x = 0,
      y = -(rand() * 770 + 216);
    const arr = [[x, y]];
    for (let i = 0; i < 6 + rand() * 7; i++) {
      x += -31 + rand() * 52;
      y += rand() * 26;
      arr.push([x, y]);
    }
    line('#c8d5de37', 2, ...arr.map(([x, y]) => [x + 1, y + 2]));
    line('#070d1c6b', 2.5, ...arr);
    g.restore();
  }
  g.save();
  g.beginPath();
  g.arc(0, 0, 998, 0, tau);
  g.clip();
  for (let i = 0; i < 1800; i++) {
    const pt = point(rand() * tau, Math.sqrt(rand()) * 1000);
    const dx = rand() * 5;
    shape(rand() > 0.52 ? '#e2eaeb2a' : '#0a0e1a70', pt, [pt[0] + 3, pt[1] + dx], [pt[0] + dx, pt[1] - dx]);
  }
  // Inner relief. Center is quiet enough to read warnings and footprints.
  g.globalAlpha = 0.56;
  if (n === 0) {
    petals(16, (i) => {
      const y = -(i % 4 ? (i % 2 ? 302 : 473) : 623),
        w = i % 4 ? 26 : 41;
      shape('#121e2b', [0, -36], [-w, -155], [0, y], [w, -155]);
      shape('#a68050', [0, -36], [-w, -155], [0, y]);
      line('#d8c68c', 2, [0, -36], [w, -155], [0, y]);
      if (i % 4 === 0) {
        gild(new Path2D('M-32 -317 Q-178 -480 -75 -616 Q-101 -552 -55 -494 M32 -317 Q178 -480 75 -616 Q101 -552 55 -494'), 5);
      }
    });
    petals(4, () =>
      gild(
        new Path2D(
          'M-22 -573 Q-43 -660 -201 -690 Q-166 -713 -103 -693 L-139 -740 Q-55 -712 0 -667 Q55 -712 139 -740 L103 -693 Q166 -713 201 -690 Q43 -660 22 -573',
        ),
        5,
      ),
    );
    ring(0.1, shadow, 171);
    ring(82, gold, 7);
    ring(96, edge, 3);
    const anchor = new Path2D('M0 -22 L0 59 Q-51 47 -56 1 M0 59 Q51 47 56 1 M-37 -10 H37 M-67 27 L-56 1 L-36 17 M67 27 L56 1 L36 17');
    gild(anchor, 11);
    g.save();
    g.translate(0, -39);
    ring(16, edge, 9);
    g.restore();
  } else if (n === 1) {
    petals(6, () => {
      const P = new Path2D(
        'M0 -42 C-21 -147 39 -177 167 -235 Q352 -320 364 -593 Q412 -492 394 -412 C548 -631 395 -714 332 -640 Q374 -631 369 -596 Q292 -617 328 -691 C473 -777 567 -588 474 -420 C375 -241 104 -261 0 -42',
      );
      g.fillStyle = '#307f8d69';
      g.fill(P);
      gild(P, 5);
      gild(new Path2D('M65 -157 C178 -249 343 -243 370 -512 M298 -267 C471 -385 565 -543 441 -685'), 3, ink);
      for (let j = 0; j < 10; j++) ellipse(17 + 11 * j, -129 - j * 8, 1 + j * 0.39, 2 + j * 0.39, ink);
    });
    ring(42, ink, 6);
    ring(20, ink, 12);
  } else {
    petals(8, () => {
      const P = new Path2D(
        'M0 -123 Q65 -271 13 -398 Q-16 -494 52 -622 Q-70 -562 -91 -467 L-133 -521 Q-119 -335 -25 -298 L-30 -247 Q-63 -311 -98 -284 Q-61 -208 0 -123',
      );
      g.fillStyle = '#873e395e';
      g.fill(P);
      gild(P, 5);
      gild(
        new Path2D(
          'M4 -221 Q-49 -490 43 -632 L117 -731 M2 -362 L-116 -457 M-13 -420 L-57 -539 M-79 -496 L-64 -602 L-87 -672 M-62 -601 L-32 -678',
        ),
        4,
      );
      for (let j = 0; j < 6; j++) ellipse(-75 + rand() * 110, -604 - rand() * 101, 5, 5, ink);
    });
    g.save();
    g.scale(1, 0.61);
    ring(151, edge, 7);
    ring(109, ink, 4);
    ellipse(0, 0, 44, 94, shadow);
    g.restore();
  }
  g.restore();
  for (const d of [168, 311, 574, 745, 815, 886, 906, 951, 988]) {
    const w = d > 800 ? 9 : 3;
    ring(d, dark, w + 5);
    ring(d, edge, w);
    ring(d - 1, '#d0c6a487', 1.5);
  }
  petals(32, (i) => {
    const y = -925,
      k = i % 4 === 0;
    const lineArt = new Path2D('M0 -881 L-70 -844 L-34 -799 L-7 -784 L-25 -816 L0 -858 L25 -816 L7 -784 L34 -799 L70 -844 Z');
    g.save();
    g.globalAlpha = 0.66;
    gild(lineArt, 5);
    shape('#080f1b6a', [-18, -823], [0, -849], [18, -823], [0, -792]);
    shape(ink + '59', [0, -792], [18, -823], [0, -849]);
    g.restore();
    shape(dark, [0, y - 46], [-31, y], [0, y + 46], [31, y]);
    shape(gold, [0, y - 40], [-26, y], [0, y + 40], [26, y]);
    shape(shadow, [0, y - 33], [-20, y], [0, y + 33], [20, y]);
    ellipse(0, y, 12, 12, edge);
    ellipse(0, y, 8, 8, k ? ink : dark);
    ellipse(-3, y - 3, 3, 3, shine);
    for (let j = 0; j < 3; j++) {
      const v = 30 + j * 18;
      line(edge, 3, [v, -942], [v + 6, -924], [v, -913]);
    }
  });
  petals(192, (i) => line(i % 3 ? gold : ink, 2, [0, -956], [0, -(i % 3 ? 963 : 976)]));
  // Directional wash and dark recesses.
  const wash = g.createLinearGradient(-600, -822, 758, 794);
  wash.addColorStop(0, '#dcefc53a');
  wash.addColorStop(0.46, '#4079a211');
  wash.addColorStop(1, '#140a297c');
  ellipse(0, 0, 996, 996, wash);
  const tex = g.getImageData(0, 0, w, w);
  const d = tex.data;
  // Band-limited stone colour. Seeded local coordinates keep details stationary during camera movement.
  const table = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  function noise(x, y) {
    const a = x | 0,
      b = y | 0,
      i = a & 255,
      j = (b & 255) << 8,
      k = (a + 1) & 255,
      h = ((b + 1) & 255) << 8;
    const u = x - a,
      v = y - b;
    return (table[i + j] * (1 - u) + table[k + j] * u) * (1 - v) + (table[i + h] * (1 - u) + table[k + h] * u) * v;
  }
  for (let y = 0; y < w; y++)
    for (let x = 0; x < w; x++) {
      let i = (y * w + x) * 4;
      if (!d[i + 3]) continue;
      const sx = x + 0.42 * y,
        sy = y + 0.12 * x;
      const u = noise(sx / 24, sy / 18);
      const diffuse = noise(sx / 180, sy / 175) * 28 + u * 15 + noise(x / 7, y / 6) * 10 + noise(sx / 2, sy / 2) * 10 + noise(x, y) * 7;
      const calcite = max(0, 1 - abs(u + noise(x / 75, y / 83)) * 19) * 12;
      for (let j = 0; j < 3; j++) d[i + j] = d[i + j] + (diffuse + calcite) * (0.74 + j * 0.13);
    }
  g.putImageData(tex, 0, 0);
  return c.toDataURL('image/webp', 0.86).split(',')[1];
}
