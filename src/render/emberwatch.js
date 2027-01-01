// How Emberwatch looks: thatched cottages, the palisade and its watchtowers, the campfire, smoke and lantern light.
import { addPatrol, addMemorial } from './patrol.js';
import { patrolId } from '../quests/book/patrol.js';
import { atelier, tradeLights, chimneySmoke, cottage as paintHome, flueOf } from './hamlets.js';
import { localSlot, player, state } from '../core/state.js';
import { EMBERWATCH, banditCamps, campfire, cottages, signalCart, stakes, towers } from '../world/emberwatch.js';
import { drawAnswer, drawSignalCart } from './signalCart.js';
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
    paintHome(g, w * 0.77, h, 0, 4);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * w * 0.36, 4);
      paintHome(g, w * 0.3, h * 0.55, 2, 1);
      g.restore();
    }
  } else if (trade === 'smith') paintHome(g, w, h, 1, 5);
  else paintHome(g, w, h, i, (i + 3) % 6);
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
  const g = startSprite('brush'),
    { tile, oval, block, line, honey } = atelier(g);
  g.lineJoin = 'round';
  oval(3, -1, 32, 8, '#1c122777');
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    tile('#704137', [14, 1, 10, -88, 19, -87, 23, 1]);
    line('#cf8242', 2, 16, -4, 13, -78);
    tile('#524558', [11, -2, 13, -12, 23, -14, 27, 0, 18, 3]);
    tile('#a99a8e', [11, -2, 13, -12, 18, -9, 18, 3], null);
    line(ink, 7, 19, -20, -16, -63);
    line('#9e5835', 4, 19, -20, -16, -63);
    block(10, -27, 14, 6, '#563144');
    oval(17, -24, 1.6, 1.6, honey);
    g.restore();
  }
  for (let i = 0; i < 6; i++) block(-11, -73 + i * 9, 22, 3, '#9c623e');
  block(-22, -104, 44, 27, '#352438');
  block(10, -98, 8, 13, '#ffc652');
  block(12, -95, 3, 8, '#fffabb', null);
  for (let i = 0; i < 7; i++) {
    const x = i * 8 - 28;
    block(x, -84, 8, 16, i % 2 ? '#95502e' : '#ba7445');
    line('#eb9f53', 1.5, x + 2, -83, x + 2, -71);
  }
  for (const y of [-86, -72]) {
    block(-31, y, 62, 6, '#633731');
    line('#d79a55', 1.7, -30, y + 1, 29, y + 1);
  }
  tile('#a6263e', [-11, -86, 11, -86, 9, -62, 0, -54, -9, -62]);
  tile('#f1ae4c', [-7, -72, 0, -83, 7, -72, 0, -61], null);
  tile('#fff8ab', [-3, -72, 0, -78, 3, -72, 0, -66], null);
  // Tiled conical canopy with a gilt ridgeline.
  for (let i = 0; i < 3; i++) {
    const y = -101 - i * 8,
      w = 35 - i * 11;
    tile(i === 0 ? '#285066' : '#336b7d', [-w, y, -w + 12, y - 11, w - 12, y - 11, w, y, 0, y + 4]);
    tile('#120d2959', [0, y + 4, 0, y - 11, w - 12, y - 11, w, y], null);
    line('#a3e6c7', 1.25, -w + 2, y, 0, y + 4, w - 3, y);
    for (let x = -w + 7; x < w; x += 7) line('#193553', 1.4, x, y + 2, x * 0.6, y - 8);
  }
  tile('#c78940', [0, -139, 6, -126, 0, -123, -6, -126]);
  line('#ffe892', 1.8, -1, -133, -3, -127, 0, -126);
  return finishSprite();
}
let hearth;
function bakeHearth() {
  const g = startSprite('brush'),
    { tile, line, oval } = atelier(g);
  g.lineJoin = 'round';
  oval(0, 1, 34, 17, '#1a0e20a6');
  oval(0, -2, 28, 14, '#501325');
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    g.save();
    g.translate(28 * Math.cos(a), 13 * Math.sin(a));
    tile(j % 3 ? '#5e4b52' : '#805f55', [-7, -2, -2, -7, 6, -5, 8, 1, 3, 5, -5, 4], ink, 1.2);
    tile('#cb9771', [-7, -2, -2, -7, 6, -5, 3, -2, -3, 0], null);
    line('#ffbb66', 1.2, -3, -6, 4, -5);
    g.restore();
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    tile('#673131', [-22, 3, 14, -11, 19, -4, -15, 11, -21, 10]);
    line('#f35522', 2, -18, 3, -1, -2, 3, -5, 13, -8);
    oval(-19, 7, 4, 4, '#cf7646');
    oval(-19, 7, 2, 2, '#73342e');
    g.restore();
  }
  return finishSprite();
}
let art = null;
function bake() {
  return {
    cottages: new Map(cottages.map((c, i) => [c, { sprite: bakeCottage(c, i), index: i }])),
    stakes: new Map([...new Set(stakes.map((o) => o.h))].map((h) => [h, bakeStake(h)])),
    tower: bakeTower(),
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
  drawSprite((hearth ??= bakeHearth()), x, y);
  light(ctx, x, y - 5, 37, '#ff5417b0');
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? -1 : 1,
      pulse = Math.sin(t * (8 + i * 0.63) + i * 3.6),
      lean = Math.cos(t * 5 + i * 2) * 5,
      h = i === 0 ? 42 + pulse * 6 : 32 - i * 3 + pulse * 4,
      w = i === 0 ? 13 : 8,
      u = x + side * (i === 0 ? 0 : (7 - i) * 2.4);
    ctx.fillStyle = i === 0 ? '#ec3822' : i < 3 ? '#ff651e' : i < 5 ? '#ffaf25' : '#fff7aa';
    ctx.beginPath();
    ctx.moveTo(u - w, y);
    ctx.bezierCurveTo(u - w - 4, y - h * 0.45, u + lean + 2, y - h * 0.55, u + lean - 3, y - h);
    ctx.bezierCurveTo(u + lean + 3, y - h * 0.75, u + w + 6, y - h * 0.26, u + w, y);
    ctx.quadraticCurveTo(u, y + 5, u - w, y);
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
      const { sprite, index } = art.cottages.get(c);
      drawSprite(sprite, c.x, c.y);
      tradeLights(ctx, c, index, state.time);
      if (c.smoke) chimneySmoke(ctx, ...flueOf(c), index, state.time);
    },
    stake = (o) => drawSprite(art.stakes.get(o.h), o.x, o.y),
    tower = (o) => {
      drawSprite(art.tower, o.x, o.y);
      light(ctx, o.x + 14, o.y - 91, 24 + Math.sin(state.time * 4 + o.y) * 3, '#ffb24499');
      drawAnswer(o);
    };
  depthSource((add) => {
    for (const site of banditCamps)
      if (inView(site.x, site.y, 330)) add(site.y + (site.fort ? 170 : 50), hideout, site, liftOf(site));
    if (!inView(EMBERWATCH.x, EMBERWATCH.y, 1760)) return;
    art ??= bake();
    for (const c of cottages) if (inView(c.x, c.y, 340)) add(c.y, cottage, c, liftOf(c));
    for (const o of stakes) if (inView(o.x, o.y, 60)) add(o.y, stake, o, liftOf(o));
    for (const o of towers) if (inView(o.x, o.y, 250)) add(o.y, tower, o, liftOf(o));
    const cart = signalCart();
    if (cart && inView(cart.x, cart.y, 210)) add(cart.y, drawSignalCart, cart, liftOf(cart));
    if (localSlot?.patrol) addPatrol(add, localSlot.patrol);
    else if (cart && inView(cart.x, cart.y, 230) && localSlot?.progress.story?.done?.[patrolId(player.classId)])
      addMemorial(add, cart, player.classId);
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
