// How Emberwatch looks: thatched cottages, the palisade and its watchtowers, the campfire, smoke and lantern light.
import { state } from '../core/state.js';
import { EMBERWATCH, campfire, cottages, stakes, towers } from '../world/emberwatch.js';
import { H, W, cam, ctx } from './canvas.js';
import { drawSprite, finishSprite, startSprite } from './sprites.js';
import { depthSource } from './depth.js';

const ink = '#1d1427',
  ROOFS = [
    ['#c9a25a', '#9a7638'],
    ['#b8904a', '#87642c'],
    ['#d4b06a', '#a07c40'],
  ];
const seen = (x, y, pad) => x + pad > cam.x && x - pad < cam.x + W && y + pad > cam.y && y - pad < cam.y + H;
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
function bakeCottage(w, h, roof) {
  const g = startSprite(),
    front = h * 0.5,
    [lit, shade] = ROOFS[roof];
  g.fillStyle = '#0006';
  g.beginPath();
  g.ellipse(6, 0, w * 0.58, 12, 0, 0, 6.283);
  g.fill();
  poly(
    g,
    [
      [-w / 2 + 6, 0],
      [-w / 2 + 6, -front],
      [w / 2 - 6, -front],
      [w / 2 - 6, 0],
    ],
    '#d9c7a2',
    '#4a382b',
  );
  g.fillStyle = '#6b4a30';
  for (const x of [-w / 2 + 6, -4, w / 2 - 11]) g.fillRect(x, -front, 5, front);
  g.fillRect(-w / 2 + 6, -front * 0.55, w - 12, 4);
  g.fillStyle = '#857a6c';
  g.fillRect(-w / 2 + 5, -8, w - 10, 8);
  g.fillStyle = '#3a2619';
  g.beginPath();
  g.roundRect(w * 0.16 - 10, -34, 20, 34, [9, 9, 0, 0]);
  g.fill();
  g.fillStyle = '#8f6238';
  g.beginPath();
  g.roundRect(w * 0.16 - 7, -31, 14, 31, [7, 7, 0, 0]);
  g.fill();
  g.fillStyle = '#4a3325';
  g.fillRect(-w * 0.28 - 10, -front * 0.75, 20, 17);
  g.fillStyle = '#ffd98a';
  g.fillRect(-w * 0.28 - 8, -front * 0.75 + 2, 16, 13);
  g.fillStyle = '#4a3325';
  g.fillRect(-w * 0.28 - 1, -front * 0.75 + 2, 2, 13);
  // Thatch: a far slope, then the near slope in rough bundles hanging over the eaves.
  const ridge = -h,
    eaves = -front + 12;
  poly(
    g,
    [
      [-w / 2 + 10, ridge + 16],
      [-w / 2 + 22, ridge],
      [w / 2 - 22, ridge],
      [w / 2 - 10, ridge + 16],
    ],
    shade,
    '#3a2a18',
  );
  poly(
    g,
    [
      [-w / 2 - 6, eaves],
      [-w / 2 + 10, ridge + 16],
      [w / 2 - 10, ridge + 16],
      [w / 2 + 6, eaves],
    ],
    lit,
    '#3a2a18',
  );
  g.strokeStyle = shade;
  g.lineWidth = 1.2;
  for (let x = -w / 2; x < w / 2; x += 7) {
    g.beginPath();
    g.moveTo(x * 0.8, ridge + 18);
    g.lineTo(x * 1.02, eaves - 1);
    g.stroke();
  }
  g.strokeStyle = '#3a2a18';
  g.lineWidth = 1.4;
  g.beginPath();
  for (let x = -w / 2 - 5; x < w / 2 + 5; x += 9) g.lineTo(x, eaves + (x % 2 ? 3 : 0));
  g.stroke();
  g.fillStyle = '#6d625b';
  g.fillRect(w * 0.22, ridge - 6, 13, 22);
  g.fillStyle = '#45403d';
  g.fillRect(w * 0.22 - 2, ridge - 9, 17, 5);
  return finishSprite();
}
function bakeStake(h) {
  const g = startSprite();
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
  art = {
    cottages: cottages.map((c) => bakeCottage(c.w, c.h, c.roof)),
    stakes: [26, 30, 34].map(bakeStake),
    tower: bakeTower(),
  };
}
// Ground: a trodden yard of earth around the fire.
function drawYard() {
  const g = ctx.createRadialGradient(campfire.x, campfire.y, 20, campfire.x, campfire.y, 260);
  g.addColorStop(0, '#6b5134cc');
  g.addColorStop(0.6, '#6b513455');
  g.addColorStop(1, '#6b513400');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(campfire.x, campfire.y, 260, 190, 0, 0, 6.283);
  ctx.fill();
}
function drawFire() {
  const { x, y } = campfire,
    t = state.time;
  const glow = ctx.createRadialGradient(x, y - 10, 4, x, y - 10, 150 + Math.sin(t * 7) * 8);
  glow.addColorStop(0, '#ffb24a66');
  glow.addColorStop(1, '#ffb24a00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 170, y - 180, 340, 340);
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
function drawSmoke(c, i) {
  const t = state.time;
  for (let k = 0; k < 4; k++) {
    const age = (t * 0.22 + k / 4 + i * 0.13) % 1;
    ctx.fillStyle = `rgba(214,212,206,${0.26 * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(c.x + c.w * 0.22 + 6 + Math.sin(age * 5 + i) * 7 + age * 16, c.y - c.h - 14 - age * 58, 4 + age * 11, 0, 6.283);
    ctx.fill();
  }
}
// Drawn with the ground layer, like Hearthmere: the yard, the cottages, the palisade, the fire.
export function drawEmberwatch() {
  if (!cottages.length && !stakes.length) return;
  if (!seen(EMBERWATCH.x, EMBERWATCH.y, 1100)) return;
  if (!art) bake();
  if (seen(campfire.x, campfire.y, 280)) drawYard();
}

// Runs once at startup, called by main.js: the cottages, the palisade's stakes and the watchtowers stand in the
// depth-sorted pass (render/depth.js), so a tree in front of a cottage covers it and one behind it doesn't.
export function setupEmberwatchLooks() {
  const cottage = (c) => {
      drawSprite(art.cottages[c.i], c.x, c.y);
      if (c.smoke) drawSmoke(c, c.i);
    },
    stake = (o) => drawSprite(art.stakes[o.i % 3], o.x, o.y),
    tower = (o) => drawSprite(art.tower, o.x, o.y);
  depthSource((add) => {
    if (!art || !seen(EMBERWATCH.x, EMBERWATCH.y, 1100)) return;
    cottages.forEach((c, i) => seen(c.x, c.y, 200) && add(c.y, cottage, ((c.i = i), c)));
    stakes.forEach((o, i) => seen(o.x, o.y, 60) && add(o.y, stake, ((o.i = i), o)));
    for (const o of towers) if (seen(o.x, o.y, 140)) add(o.y, tower, o);
    if (seen(campfire.x, campfire.y, 200)) add(campfire.y, drawFire);
  });
}
