// The Underroads: rock, halls, tunnels, lakes, chasms, crystals and the light you carry.
import { drawKestrelForge } from './kestrel.js';
import { drawWorks } from './homestead.js';
import { PIT_DEPTH } from '../world/shafts.js';
import { paintSection } from './shaftView.js';
import { revealCave } from './descent.js';
import { drawOverhang } from './overhang.js';
import { layGalleries, drawPools } from './galleries.js';
import { caveGarden, livingCaves } from './deepWilds.js';
import { blackwakeFloor, blackwakeSkyline } from './blackwake.js';
import { drawBanks } from './terraceArt.js';
import { terrainZ } from '../world/elevation.js';
import { projectLandscape } from '../render/hills.js';
import { bellHall, deepLake } from './bellworks.js';
import { glow } from './landscape.js';
import { hash2 } from '../core/math.js';
import { player, enemyShots, localSlot, projectiles, slots, state } from '../core/state.js';
import { drawArchiveDoor } from '../encounters/archive.draw.js';
import { drawCombat, drawParty, drawTradersAndChests } from './actors.js';
import { H, W, cam, ctx, inView, stillCanvas } from './canvas.js';
import { openView } from './effects.js';
import { light, orb } from './gradients.js';
import { ribbon } from './ribbon.js';
import { LAKE, chasms, hallAt, hallEdge, halls, tunnels, veins } from '../world/caves.js';
import { chests } from '../world/chests.js';
import { grown } from '../world/exploring.js';

const tau = 2 * Math.PI;
const oval = (x, y, rx, ry, color, rot = 0) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fill();
};
let rock = null,
  floor = null;
function pattern(base, light, dark, seed) {
  const c = stillCanvas(256, 256),
    g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.28;
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, seed) * 256,
      y = hash2(i, seed + 1) * 256,
      r = 5 + hash2(i, seed + 2) * 26;
    g.fillStyle = i % 2 ? light : dark;
    // Drawn nine times, so the tile repeats without seams.
    for (const ox of [-256, 0, 256])
      for (const oy of [-256, 0, 256]) {
        g.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = (k * tau) / 7,
            d = r * (0.84 + 0.12 * Math.sin(k + i));
          g.lineTo(x + ox + Math.cos(a) * d, y + oy + Math.sin(a) * d * 0.61);
        }
        g.closePath();
        g.strokeStyle = '#16152688';
        g.lineWidth = 1.5;
        g.stroke();
        g.fill();
      }
  }
  return ctx.createPattern(c, 'repeat');
}
const tunnelInView = (t, pad = 60) =>
  t.box[2] > cam.x - pad && t.box[0] < cam.x + W + pad && t.box[3] > cam.y - pad && t.box[1] < cam.y + H + pad;
// The outline of a tunnel or a hall, `more` wider than it is. None of them ever changes, so each is made once.
const outlines = new WeakMap(); // tunnel or hall -> { more: Path2D }
function outlineOf(o, more) {
  let all = outlines.get(o);
  if (!all) outlines.set(o, (all = {}));
  if (all[more]) return all[more];
  const p = (all[more] = new Path2D());
  if (o.line) ribbon(p, o.line, o.half + more);
  else
    for (let i = 0; i <= 64; i++) {
      const a = (i * 6.283) / 64,
        e = hallEdge(o, a) + more;
      p.lineTo(o.x + Math.cos(a) * e, o.y + Math.sin(a) * e);
    }
  return p;
}
// All open ground as one shape, grown by `more` and moved down by `dy`.
function openGround(color, more, dy = 0) {
  ctx.save();
  ctx.translate(0, dy);
  ctx.fillStyle = color;
  for (const t of tunnels) if (tunnelInView(t)) ctx.fill(outlineOf(t, more));
  for (const h of halls) if (inView(h.x, h.y, h.r + 80)) ctx.fill(outlineOf(h, more));
  ctx.restore();
}
export function drawMushroom(x, y, size, hue, i) {
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 1.6 + i);
  oval(x, y + 2, 9 * size, 3.5 * size, '#0007');
  ctx.fillStyle = '#d8d2c0';
  ctx.fillRect(x - 2.5 * size, y - 15 * size, 5 * size, 17 * size);
  ctx.fillStyle = `hsl(${hue} 75% ${48 + pulse * 16}%)`;
  ctx.beginPath();
  ctx.ellipse(x, y - 15 * size, 13 * size, 9 * size, 0, Math.PI, 6.283);
  ctx.fill();
  ctx.fillStyle = `hsla(${hue} 90% 82% / .8)`;
  for (const q of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.arc(x + q * size, y - (18 + (q ? 0 : 3)) * size, 1.8 * size, 0, 6.283);
    ctx.fill();
  }
}
function drawCrystals(x, y, size, hue, dull = false) {
  for (const [dx, k, tone] of [
    [-11, 0.62, 48],
    [11, 0.7, 58],
    [0, 1, 70],
  ]) {
    ctx.fillStyle = dull ? '#3d4450' : `hsl(${hue} 80% ${tone}%)`;
    ctx.strokeStyle = dull ? '#59616e' : '#e9fbff';
    ctx.lineWidth = 1.4;
    const h = (dull ? 9 : 38) * k * size;
    ctx.beginPath();
    ctx.moveTo(x + (dx - 7) * size, y + 4);
    ctx.lineTo(x + dx * 1.5 * size, y - h);
    ctx.lineTo(x + (dx + 7) * size, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// ---- Darkness --------------------------------------------------------------------------------------------
let lights = []; // [x, y, radius], collected while drawing, then cut out of the darkness
// A light reaches further than the thing that gives it, so it is looked at with a radius of its own, or holes in the dark
// would open and close at the edge of the view. drawDarkness() looks again, at the height the light really has.
const RISE = 100;
function shed(x, y, r) {
  if (inView(x, y, r + RISE)) lights.push([x, y, r]);
}
const HOLE = [
  [0.15, 'rgba(0,0,0,1)'],
  [0.6175, 'rgba(0,0,0,.6)'],
  [1, 'rgba(0,0,0,0)'],
];
let dark = null;
function drawDarkness() {
  const q = 0.25,
    w = Math.ceil(W * q),
    h = Math.ceil(H * q);
  dark ??= stillCanvas(1, 1);
  if (dark.width !== w || dark.height !== h) {
    dark.width = w;
    dark.height = h;
  }
  const g = dark.getContext('2d');
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(7,6,21,.84)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const [x, ground, r] of lights) {
    const y = ground - terrainZ(x, ground);
    if (inView(x, y, r)) orb(g, (x - cam.x) * q, (y - cam.y) * q, r * q, HOLE);
  }
  ctx.drawImage(dark, 0, 0, W, H);
}

// ---- The scene -------------------------------------------------------------------------------------------
export function drawDeepScene() {
  rock ??= pattern('#1b1a29', '#2a283d', '#100f1a', 3);
  floor ??= pattern('#423753', '#725a78', '#201c3a', 9);
  lights = [];
  openView(ctx);
  ctx.fillStyle = rock;
  ctx.fillRect(cam.x - 30, cam.y - 30, W + 60, H + 60);
  ctx.lineCap = ctx.lineJoin = 'round';
  openGround('#0b0a13', 30, -14);
  openGround('#2c2837', 16, -20); // the wall behind, seen from above
  layGalleries(floor);
  openGround(floor, 0);
  caveGarden(lights);
  drawPools(lights, state.time);
  blackwakeFloor(lights);
  drawBanks(ctx, cam.x, cam.y, W, H, 2);
  // The pits first: in the halls of the haul shafts the arch of the way out stands at the edge of one.
  for (const c of chasms) if (inView(c.x, c.y, c.r + 60)) drawChasm(c);
  for (const h of halls) {
    if (inView(h.x, h.y, Math.max(h.r + 150, h.r * 1.48) + RISE)) lightHall(h);
    if (inView(h.x, h.y, h.r + 60)) drawHall(h);
  }
  drawTunnelPlants();
  for (const v of veins) {
    const empty = !grown(v);
    if (!empty) shed(v.x, v.y - 12, 120);
    if (!inView(v.x, v.y)) continue;
    drawCrystals(v.x, v.y, 0.92, 190, empty);
    if (!empty) {
      glow(v.x, v.y - 18, 62, '#3ee8ff', 0.53);
      const pulse = (state.time * 0.54 + v.x * 0.12) % 1;
      oval(v.x + 7 * Math.cos(pulse * 6), v.y - 31 - pulse * 29, 1.8, 2.7, '#9bfff9');
    }
  }
  projectLandscape();
  livingCaves(lights);
  drawOverhang(lights);
  blackwakeSkyline(lights);
  drawArchiveDoor();
  drawWorks(lights);
  drawKestrelForge(lights);
  drawTradersAndChests(inView);
  for (const c of chests) shed(c.x, c.y, 130);
  drawCombat(inView);
  revealCave();
  if (player.dive) paintSection();
  else drawParty();
  ctx.restore();
  for (const s of slots) lights.push([s.avatar.x, s.avatar.y - 10, s === localSlot ? 430 : 300]);
  for (const p of projectiles) shed(p.x, p.y, 110);
  for (const p of enemyShots) shed(p.x, p.y, 110);
  if (player.dive) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (PIT_DEPTH - player.dive.depth) / 160));
    drawDarkness();
    ctx.restore();
  } else drawDarkness();
  // Dust in the light.
  ctx.fillStyle = '#bfe8ff';
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.18 + 0.12 * Math.sin(state.time + i);
    ctx.fillRect((i * 211 + state.time * 6 * (1 + (i % 3))) % W, (i * 157 + Math.sin(state.time * 0.4 + i) * 40 + H) % H, 2, 2);
  }
  ctx.globalAlpha = 1;
}
// The mushrooms along the walls of a tunnel, where no hall and no chasm is: [x, y, i]
const growth = new WeakMap();
function plantsOf(t) {
  let list = growth.get(t);
  if (list) return list;
  growth.set(t, (list = []));
  for (let i = 2; i < t.line.length - 1; i += 2) {
    const [x, y] = t.line[i],
      [px, py] = t.line[i - 1],
      a = Math.atan2(y - py, x - px) + (i % 4 ? 1.57 : -1.57),
      mx = x + Math.cos(a) * (t.half - 14),
      my = y + Math.sin(a) * (t.half - 14);
    if (!hallAt(mx, my) && !chasms.some((c) => Math.hypot(c.x - mx, c.y - my) < c.r + 20)) list.push([mx, my, i]);
  }
  return list;
}
function drawTunnelPlants() {
  for (const [n, t] of tunnels.entries()) {
    if (!tunnelInView(t, 150 + RISE)) continue;
    for (const [x, y, i] of plantsOf(t)) {
      if (inView(x, y)) drawMushroom(x, y, 0.8 + hash2(i, n) * 0.7, 160 + ((n * 47) % 150), i);
      if (i % 4 === 0) shed(x, y - 10, 150);
    }
  }
}
// The nine places at the wall of a hall where mushrooms and crystals grow.
const rims = new WeakMap();
function rimOf(h) {
  let rim = rims.get(h);
  if (!rim) {
    rim = Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4 + h.seed,
        r = hallEdge(h, a) - 20;
      return [h.x + Math.cos(a) * r, h.y + Math.sin(a) * r];
    });
    rims.set(h, rim);
  }
  return rim;
}
function lightHall(h) {
  for (const [x, y] of rimOf(h)) lights.push([x, y - 12, 170]);
  if (h.style) lights.push([h.x, h.y, h.r * 1.48], [h.x, h.y - h.r * 0.51, 385]);
  lights.push([h.x, h.y, h.kind === 'entrance' ? 340 : h.kind === 'lake' ? h.r * LAKE * 1.5 : h.r * 0.9]);
}
function drawHall(h) {
  rimOf(h).forEach(([x, y], i) => {
    if (i % 3) drawMushroom(x, y, 1 + hash2(i, 4), h.kind === 'vault' ? 44 : 170 + (h.seed % 110), i);
    else drawCrystals(x, y, 1.1, h.kind === 'vault' ? 44 : 260);
  });
  bellHall(h);
  if (h.kind === 'entrance') drawDaylight(h);
  else if (h.kind === 'lake') drawLake(h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px Georgia';
  ctx.fillStyle = '#ffe6be';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#24142e';
  ctx.strokeText(h.name.toUpperCase(), h.x, h.y - h.r + 44);
  ctx.fillText(h.name.toUpperCase(), h.x, h.y - h.r + 44);
}
// Daylight falls through the mouth above.
function drawDaylight(h) {
  light(ctx, h.x, h.y, 135, '#fff2c4aa', 1, 10 / 135);
  ctx.fillStyle = '#fff6d422';
  ctx.beginPath();
  ctx.moveTo(h.x - 30, h.y - 420);
  ctx.lineTo(h.x + 30, h.y - 420);
  ctx.lineTo(h.x + 96, h.y + 10);
  ctx.lineTo(h.x - 96, h.y + 10);
  ctx.fill();
}
function drawLake(h) {
  const rx = h.r * LAKE,
    ry = rx / 1.25;
  oval(h.x, h.y, rx + 14, ry + 12, '#2c2735');
  oval(h.x, h.y, rx, ry, '#123a52');
  oval(h.x - rx * 0.1, h.y + ry * 0.08, rx * 0.78, ry * 0.72, '#1d6a80');
  ctx.strokeStyle = '#8ff0e6';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const k = (state.time * 0.22 + i / 5) % 1;
    ctx.globalAlpha = (1 - k) * 0.5;
    ctx.beginPath();
    ctx.ellipse(h.x + (hash2(i, 6) - 0.5) * rx, h.y + (hash2(i, 7) - 0.5) * ry, 10 + k * 70, 6 + k * 40, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Pale fish that glow.
  for (let i = 0; i < 7; i++) {
    const a = state.time * (0.2 + i * 0.03) * (i % 2 ? 1 : -1) + i;
    oval(h.x + Math.cos(a) * rx * 0.6, h.y + Math.sin(a) * ry * 0.6, 11, 4, '#b7fff0cc', a + 1.57);
  }
  deepLake(h);
}
function drawChasm(c) {
  // The haul shafts have amber masonry, the older vault throats expose violet stone.
  const r = c.r,
    rim = c.shaft ? '#ffc079' : '#98bcff';
  ctx.save();
  oval(c.x, c.y, r + 11, r + 11, '#100d1e');
  ctx.translate(c.x, c.y);
  const n = c.shaft ? 32 : 24,
    step = tau / n;
  for (let i = 0; i < n; i++) {
    const a = step * i,
      thickness = 8 + 9 * hash2(i, c.x);
    ctx.beginPath();
    ctx.arc(0, 0, r + thickness, a, a + step - 0.014);
    ctx.arc(0, 0, r - 1, a + step - 0.014, a, true);
    ctx.fillStyle = c.shaft ? (i % 4 ? '#705246' : '#b88454') : i % 3 ? '#504166' : '#6c6791';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, tau);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = '#060513';
  ctx.fillRect(-r, -r, r * 2, r * 2);
  const strata = ['#322946', '#211c35', '#17122b', '#131124'];
  for (let j = 1; j <= strata.length; j++) {
    const y = j * j * r * 0.035;
    ctx.beginPath();
    ctx.arc(0, y, r * (1 - j * 0.07), Math.PI, tau);
    ctx.strokeStyle = strata[j - 1];
    ctx.lineWidth = r * (0.13 + 0.045 * j);
    ctx.stroke();
    ctx.strokeStyle = rim + '38';
    ctx.lineWidth = 1.7;
    ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 6; i++) {
    const f = (state.time * 0.32 + i / 6) % 1;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r * 0.94 * f, r * 0.7 * f, 0.28 * state.time + f, 0, tau);
    ctx.strokeStyle = 'rgba(120,93,245,' + 0.49 * (1 - f) + ')';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  // An updraft: here you can fly.
  for (let i = 0; i < 12; i++) {
    const k = (state.time * 0.7 + i / 12) % 1,
      x = c.x + (hash2(i, 14) - 0.5) * c.r * 1.3,
      y = c.y + c.r * 0.6 - k * c.r * 1.3;
    ctx.globalAlpha = Math.sin(k * 3.14) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y - 22);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  lights.push([c.x, c.y, 150]);
}
