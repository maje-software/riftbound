// How Emberwatch looks: thatched cottages, the palisade and its watchtowers, the campfire, smoke and lantern light.
import { chimneySmoke, cottage as paintHome, flueOf } from './hamlets.js';
import { state } from '../core/state.js';
import { EMBERWATCH, banditCamps, campfire, cottages, stakes, towers } from '../world/emberwatch.js';
import { ctx, inView } from './canvas.js';
import { drawSprite, finishSprite, startSprite } from './sprites.js';
import { depthSource, liftOf } from './depth.js';
import { keep, light } from './gradients.js';

const ink = '#1d1427';
function poly(g, pts, fill, edge = ink, width = 1.6) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
// A cottage of wattle and timber under a thick thatched roof, its foot at (0, 0).
function bakeCottage(c, i) {
  const g = startSprite();
  const { w, h, trade } = c;
  if (!trade) paintHome(g, w, h, i, [2, 4, 0, 1, 3, 2][i % 6]);
  else if (trade === 'longhouse') {
    paintHome(g, w, h * 0.84, i, 4);
    for (const m of [-1, 1]) {
      g.save();
      g.translate(m * w * 0.336, 4);
      paintHome(g, w * 0.31, h * 0.62, i + 3, 0);
      g.restore();
    }
    g.save();
    g.translate(0, -h * 0.42);
    paintHome(g, w * 0.32, h * 0.55, i + 1, 1);
    g.restore();
    g.fillStyle = '#51251e';
    g.fillRect(-23, -h * 0.54, 46, h * 0.34);
    poly(
      g,
      [
        [-19, -h * 0.51],
        [19, -h * 0.51],
        [19, -h * 0.26],
        [0, -h * 0.21],
        [-19, -h * 0.26],
      ],
      '#a93821',
    );
    poly(
      g,
      [
        [0, -h * 0.29],
        [-12, -h * 0.36],
        [4, -h * 0.48],
        [4, -h * 0.4],
        [11, -h * 0.4],
      ],
      '#ffe492',
    );
  } else if (trade === 'smith') {
    g.fillStyle = '#362132';
    g.fillRect(w * 0.15, -h, 31, h * 0.69);
    g.fillStyle = '#b77144';
    g.fillRect(w * 0.15 + 3, -h + 3, 19, h * 0.55);
    paintHome(g, w, h * 0.72, i, 5);
    g.fillStyle = '#2c1e2c';
    g.fillRect(-w * 0.45, -h * 0.31, w * 0.376, h * 0.31);
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#fb7b1c' : '#ffcf43';
      g.fillRect(-w * 0.43 + k * w * 0.043, -h * 0.19 + (k % 3) * 3, w * 0.03, h * 0.14);
    }
  } else paintHome(g, w, h, i, (i + 3) % 6);
  return finishSprite();
}
// As high as the feet have to be to clear it (`vault`, world/emberwatch.js), its point included.
function bakeStake(high) {
  const g = startSprite(),
    h = high - 9;
  poly(
    g,
    [
      [-6, 2],
      [-6, -h],
      [0, -h - 9],
      [6, -h],
      [6, 2],
    ],
    '#8a6238',
    ink,
    1.4,
  );
  g.fillStyle = '#6b4a2a';
  g.fillRect(-1, -h, 2, h);
  g.fillStyle = '#5a3a1e';
  g.fillRect(-7, -h * 0.4, 14, 4);
  return finishSprite();
}
function bakeTower() {
  const g = startSprite();
  for (const s of [-1, 1])
    poly(
      g,
      [
        [s * 18 - 4, 0],
        [s * 18 + 4, 0],
        [s * 14 + 3, -86],
        [s * 14 - 3, -86],
      ],
      '#7a5432',
      ink,
      1.4,
    );
  g.strokeStyle = '#5a3a1e';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-16, -20);
  g.lineTo(16, -60);
  g.moveTo(16, -20);
  g.lineTo(-16, -60);
  g.stroke();
  poly(
    g,
    [
      [-26, -84],
      [26, -84],
      [24, -100],
      [-24, -100],
    ],
    '#8a6238',
    ink,
    1.6,
  );
  poly(
    g,
    [
      [-30, -100],
      [0, -124],
      [30, -100],
    ],
    '#b8904a',
    ink,
    1.6,
  );
  return finishSprite();
}
let art = null;
function bake() {
  return {
    cottages: new Map(cottages.map((c, i) => [c, bakeCottage(c, i)])),
    stakes: new Map([...new Set(stakes.map((o) => o.h))].map((h) => [h, bakeStake(h)])),
    tower: bakeTower(),
    smoking: new Map(cottages.flatMap((c, i) => (c.smoke ? [[c, i]] : []))),
  };
}
// Ground: a trodden yard of earth around the fire.
function drawYard() {
  ctx.fillStyle = keep('emberwatch yard', () => {
    const g = ctx.createRadialGradient(campfire.x, campfire.y, 20, campfire.x, campfire.y, 260);
    g.addColorStop(0, '#6b5134cc');
    g.addColorStop(0.6, '#6b513455');
    g.addColorStop(1, '#6b513400');
    return g;
  });
  ctx.beginPath();
  ctx.ellipse(campfire.x, campfire.y, 260, 190, 0, 0, 6.283);
  ctx.fill();
}
function drawFire(point) {
  const { x, y } = point,
    t = state.time;
  light(ctx, x, y - 10, 150 + Math.sin(t * 7) * 8, '#ffb24a66', 1, 0.027);
  // Stones and logs.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283;
    ctx.fillStyle = i % 2 ? '#6e6a66' : '#85807a';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 26, y + Math.sin(a) * 13, 8, 5.5, a, 0, 6.283);
    ctx.fill();
  }
  ctx.strokeStyle = '#4a2e18';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 4);
  ctx.lineTo(x + 14, y - 6);
  ctx.moveTo(x - 14, y - 6);
  ctx.lineTo(x + 16, y + 4);
  ctx.stroke();
  // Flames: three tongues that lick and flicker.
  for (let i = 0; i < 3; i++) {
    const f = Math.sin(t * (9 + i) + i * 2) * 3,
      h = 30 - i * 7 + Math.sin(t * 13 + i) * 4;
    ctx.fillStyle = ['#ff6a2a', '#ffa83c', '#ffe58a'][i];
    ctx.beginPath();
    ctx.moveTo(x - 13 + i * 4, y - 2);
    ctx.quadraticCurveTo(x - 6 + f, y - h * 0.6, x + f * 0.6, y - h);
    ctx.quadraticCurveTo(x + 6 + f, y - h * 0.6, x + 13 - i * 4, y - 2);
    ctx.fill();
  }
  // Sparks rising.
  for (let i = 0; i < 6; i++) {
    const q = (t * 0.7 + i / 6) % 1;
    ctx.fillStyle = `rgba(255,200,110,${1 - q})`;
    ctx.fillRect(x + Math.sin(i * 5 + t * 2) * 10 * q, y - 24 - q * 70, 2, 2);
  }
}
// With the ground, like the streets of Hearthmere: only the trodden yard.
export function drawEmberwatch() {
  if (cottages.length && inView(campfire.x, campfire.y, 280)) drawYard();
}

// Runs once at startup, called by main.js: the cottages, the palisade, its watchtowers and the fire stand in the
// depth-sorted pass (render/depth.js), so a tree in front of a cottage covers it and one behind it doesn't.
export function setupEmberwatchLooks() {
  const cottage = (c) => {
      drawSprite(art.cottages.get(c), c.x, c.y);
      if (art.smoking.has(c)) chimneySmoke(ctx, ...flueOf(c), art.smoking.get(c), state.time);
    },
    stake = (o) => drawSprite(art.stakes.get(o.h), o.x, o.y),
    tower = (o) => drawSprite(art.tower, o.x, o.y);
  depthSource((add) => {
    for (const site of banditCamps)
      if (inView(site.x, site.y, 330)) add(site.y + (site.fort ? 170 : 50), hideout, site, liftOf(site));
    if (!inView(EMBERWATCH.x, EMBERWATCH.y, 1760)) return;
    art ??= bake();
    for (const c of cottages) if (inView(c.x, c.y, 340)) add(c.y, cottage, c, liftOf(c));
    for (const o of stakes) if (inView(o.x, o.y, 60)) add(o.y, stake, o, liftOf(o));
    for (const o of towers) if (inView(o.x, o.y, 140)) add(o.y, tower, o, liftOf(o));
    if (inView(campfire.x, campfire.y, 200)) add(campfire.y, drawFire, campfire, liftOf(campfire));
  });
}

// Red canvas, stolen freight and a split pennant mark the crews even after a clear.
function hideout(site) {
  const g = ctx;
  g.save();
  g.translate(site.x, site.y);
  function tent(x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    poly(
      g,
      [
        [-50, 4],
        [-19, -9],
        [52, -1],
        [25, 13],
      ],
      '#23172688',
      null,
    );
    poly(
      g,
      [
        [-46, 0],
        [-20, -55],
        [15, -59],
        [48, -3],
        [8, 6],
      ],
      '#8f2634',
    );
    poly(
      g,
      [
        [-46, 0],
        [-20, -55],
        [9, 6],
      ],
      '#dc563f',
    );
    poly(
      g,
      [
        [-33, 0],
        [-19, -41],
        [-5, 4],
      ],
      '#261522',
    );
    poly(
      g,
      [
        [-23, -52],
        [15, -58],
        [20, -51],
        [-17, -46],
      ],
      '#f4a751',
    );
    for (const u of [0, 17])
      poly(
        g,
        [
          [-13 + u, -45],
          [-8 + u, -46],
          [15 + u, 2],
        ],
        '#631f32',
        null,
      );
    g.restore();
  }
  function flag(x, y) {
    g.save();
    g.translate(x, y);
    g.fillStyle = ink;
    g.fillRect(-3, -90, 6, 92);
    g.fillStyle = '#db9955';
    g.fillRect(-2, -88, 2, 87);
    const tip = 41 + Math.sin(state.time * 4) * 4;
    poly(
      g,
      [
        [0, -86],
        [tip, -81],
        [tip - 12, -69],
        [tip, -52],
        [0, -57],
      ],
      '#bb2037',
    );
    poly(
      g,
      [
        [7, -79],
        [24, -60],
        [20, -60],
        [6, -74],
      ],
      '#ffe1ae',
      null,
    );
    poly(
      g,
      [
        [23, -78],
        [19, -78],
        [6, -61],
        [10, -61],
      ],
      '#ffe1ae',
      null,
    );
    g.restore();
  }
  if (site.fort) {
    // The deck stands sixty units above the foot of the ten-step stair.
    poly(
      g,
      [
        [-202, 16],
        [-166, -84],
        [-94, -130],
        [113, -142],
        [184, -65],
        [201, 44],
        [114, 120],
        [-135, 119],
      ],
      '#44343a',
    );
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      for (let i = 0; i < 5; i++) {
        const x = 56 + i * 26,
          y = 116 - i * 13;
        poly(
          g,
          [
            [x, y],
            [x + 16, -66],
            [x + 39, -22],
            [x + 24, y - 9],
          ],
          i % 2 ? '#715653' : '#5b4645',
        );
        poly(
          g,
          [
            [x, y - 48],
            [x + 16, -66],
            [x + 34, -20],
          ],
          '#897264',
          null,
        );
      }
      g.restore();
    }
    for (let x = -121; x <= 121; x += 16)
      poly(
        g,
        [
          [x, -117],
          [x, -163],
          [x + 7, -180],
          [x + 14, -163],
          [x + 14, -117],
        ],
        '#703e2a',
      );
    g.fillStyle = '#321f27';
    g.fillRect(-128, -21, 256, 58);
    for (let i = 0; i < 10; i++) {
      const y = -139 + i * 12;
      g.fillStyle = i % 2 ? '#99613e' : '#845039';
      g.fillRect(-128, y, 256, 11);
      g.fillStyle = '#d59856';
      g.fillRect(-128, y, 256, 1.6);
    }
    for (let i = 0; i < 10; i++) {
      const y = -19 + i * 18;
      g.fillStyle = '#44262a';
      g.fillRect(-52, y, 104, 18);
      g.fillStyle = i % 2 ? '#a66942' : '#895238';
      g.fillRect(-52, y + 6, 104, 11);
      g.fillStyle = '#edb873';
      g.fillRect(-52, y + 6, 104, 2);
      g.fillStyle = '#972335';
      g.fillRect(-22, y + 2, 44, 15);
      g.fillStyle = '#edaa60';
      g.fillRect(-20, y + 2, 2, 15);
      g.fillRect(18, y + 2, 2, 15);
    }
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#42222a';
        g.fillRect(57 + i * 12, -20, 10, 60);
        g.fillStyle = '#774132';
        g.fillRect(58 + i * 12, -20, 4, 59);
      }
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#2f1e27';
        g.fillRect(56, 39 + i * 12, 81, 12);
        g.fillStyle = i % 2 ? '#794832' : '#956748';
        g.fillRect(57, 40 + i * 12, 79, 10);
      }
      g.restore();
    }
    tent(0, -112, 1.36);
    for (const s of [-1, 1]) {
      flag(s * 110, -65);
      for (let i = 0; i < 4; i++) {
        const y = -19 + 54 * i;
        g.fillStyle = ink;
        g.fillRect(s * 55 - 5, y - 26, 10, 32);
        g.fillStyle = '#d88942';
        g.fillRect(s * 55 - 4, y - 24, 8, 5);
      }
      drawFire({ x: s * 86, y: -38 });
      tent(s * 110, 103, 0.89);
    }
  } else {
    tent(-22, -24, 1);
    flag(35, -19);
    drawFire({ x: 0, y: 25 });
  }
  for (let i = 0; i < 3; i++) {
    const x = (site.fort ? -150 : 30) + i * 14,
      y = (site.fort ? 33 : 42) - (i % 2) * 13;
    g.fillStyle = ink;
    g.fillRect(x, y, 21, 19);
    g.fillStyle = '#ae7042';
    g.fillRect(x + 2, y + 2, 17, 15);
    poly(
      g,
      [
        [x + 2, y + 3],
        [x + 6, y + 3],
        [x + 19, y + 16],
        [x + 15, y + 16],
      ],
      '#edb879',
      null,
    );
  }
  g.restore();
}
