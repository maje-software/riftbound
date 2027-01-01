// Real-time navigation on the same two shores as the atlas. The camera crosses the chart seam with the ship.
import { drawWorks } from './homestead.js';
import { ctx as g, cam, W, H, liveCanvas, onSurface } from './canvas.js';
import { player, state, localSlot, slots } from '../core/state.js';
import { clamp, hash2 as random, terrainSmooth as smooth } from '../core/math.js';
import { sunlight } from '../world/day.js';
import { drawCoast } from './coastPaint.js';
import { cay, shift, north } from '../world/tide.js';
import { inReef, lagoon, shrine, altars, range, bearing, chartPoint, pirate } from '../world/navigation.js';
import { openView } from './effects.js';
import { light } from './gradients.js';
import { seaSchools, manta, leviathan, jelly, shoal } from './seaLife.js';
import { island } from './cutlass.js';
import { plane, stroke, spot, gem, box } from './travertine.js';
import { hulk, trench } from '../world/soundings.js';
import { city, garden, ring, caustics } from './nacre.js';
import { colour } from './liveries.js';
import { packet, packetEnd } from './packet.js';
import { paintHero } from './hero.js';
import { drawHarbour } from './harbours.js';
import { plaque } from './landscape.js';

const { sin, cos, PI } = Math,
  gold = '#ffde86',
  ice = '#cdfff6',
  ink = '#071932';
export function ship(t, h, speed, boost, style = 0) {
  const wake = colour(style, 3)[1];
  const f = smooth(0, 690, speed);
  g.save();
  g.rotate(h);
  for (const k of [-1, 1]) {
    g.save();
    g.scale(1, k);
    plane(g, wake + '4d', 86, 0, -127 - f * 335, 38 + f * 117, -108, 8);
    for (let i = 0; i < 28; i++) {
      const u = (t * (0.64 + f * 0.85) + 0.13 * i) % 1;
      const x = 86 - u * (237 + 310 * f),
        y = 14 + sin(i * 43) * 17 + u * (27 + 104 * f);
      stroke(g, 2 + 4 * random(i, k), i % 3 ? wake + 'cb' : '#e5fff790', x, y, x + 14 + 23 * u, y - 6);
    }
    g.restore();
  }
  if (boost) {
    light(g, 111, 0, 118, '#fff4a563');
    for (let i = 0; i < 18; i++) {
      const y = sin(i * 4) * 113,
        x = 110 - ((t * 360 + i * 213) % 510);
      stroke(g, 2, '#ffea87cb', x, y, x + 35, y);
    }
  }
  g.restore();
  const side = cos(h),
    tilt = sin(h);
  g.save();
  g.translate(0, 2.5 * sin(t * 2));
  spot(g, 0, 4, 82 + 77 * Math.abs(side), 24 + 39 * Math.abs(tilt), '#06243699');
  if (Math.abs(side) < 0.5) {
    g.rotate(-side * tilt * 0.4);
    g.scale(0.84, 0.84);
    packetEnd(t, tilt > 0, side, style);
  } else {
    const dir = side > 0.02;
    g.rotate((dir ? 1 : -1) * tilt * 0.32);
    g.scale(0.72 * (0.53 + 0.47 * Math.abs(side)), 0.68);
    g.save();
    g.scale(1, -0.37);
    g.globalAlpha *= 0.19;
    packet(dir, true, t, style);
    g.restore();
    packet(dir, true, t, style);
  }
  g.restore();
  if (f > 0.05) {
    const x = cos(h) * 177,
      y = sin(h) * 127;
    g.save();
    g.translate(x, y);
    g.rotate(h);
    plane(g, '#0d2f4d', 18, 0, -11, -11, -6, 0, -11, 11);
    stroke(g, 3, ice, -9, -9, 13, 0, -9, 9);
    g.restore();
  }
}
function swimmer(a, v, t) {
  const f = v.depth,
    speed = clamp(Math.hypot(v.vx, v.vy) / 300, 0, 1);
  const dir = cos(v.heading) < 0 ? -1 : 1;
  const phase = v.stroke;
  g.save();
  g.translate(0, sin(phase) * 2 - 6);
  light(g, 0, 0, 108, '#a7fff45e');
  if (v.boost > 0) {
    g.save();
    g.rotate(v.heading);
    g.globalAlpha *= smooth(0, 0.16, v.boost);
    for (let i = 0; i < 15; i++) {
      const k = (t * 3.4 + i * 0.373) % 1,
        y = sin(i * 153.6) * (22 + 25 * k);
      stroke(g, 1.8, i % 2 ? '#b4fffe81' : '#6ed7ffd2', -k * 225, y, -k * 225 - 53, y * 1.08);
    }
    g.restore();
  }
  spot(g, 7, 25 + f * 13, 37, 12, '#051d3b54');
  if (v.metres < 0.5 && speed > 0.12) {
    for (const k of [-1, 1])
      stroke(g, 2, '#cdffeea4', k * 16, 5, k * 25 - v.vx * 0.09, 14 - v.vy * 0.09, k * 23 - v.vx * 0.17, 15 - v.vy * 0.17);
  }
  g.save();
  if (f < 0.58) {
    g.beginPath();
    g.rect(-110, -138, 220, 148 + 55 * f);
    g.clip();
  }
  g.rotate(dir * (0.14 + speed * 0.59 + f * 0.64 + sin(phase) * 0.095 + sin(v.heading) * 0.46 + clamp(v.vz / 27, -1, 1) * 1.43));
  g.translate(0, 11);
  paintHero(g, a, t, v.heading);
  g.restore();
  if (f < 0.56) stroke(g, 2.7, '#f8ffff98', -20, 10, -2, 12, 23, 9);
  g.restore();
}
export function voyager(a) {
  const v = a.voyage,
    t = state.time;
  g.save();
  if (a === player && v.swim && v.anchor && !openPassage(a) && v.metres < 5) {
    const q = chartPoint(a);
    g.save();
    g.translate(a.x + v.anchor.x - q.x, a.y + v.anchor.y - q.y);
    ship(t, v.anchor.heading, 0, 0, v.style);
    g.restore();
  }
  g.translate(a.x, a.y);
  if (v.swim) swimmer(a, v, t);
  else ship(t, v.heading, Math.hypot(v.vx, v.vy), v.boost, v.style);
  g.restore();
}
function buoy(x, y, t, lit) {
  const f = sin(t * 2.5 + x) * 3;
  ring(x, y, 22 + f, 7, ice, 1.2);
  spot(g, x, y, 17, 6, ink);
  stroke(g, 7, ink, x, y, x, y - 54 + f);
  stroke(g, 4, '#c96b41', x, y - 1, x, y - 51 + f);
  plane(g, lit ? gold : '#fc6646', x, y - 49 + f, x + 27, y - 46 + f, x, y - 31 + f);
  light(g, x, y - 56 + f, 53, '#ffcc5cbe');
  gem(g, x, y - 56 + f, 6, 10, gold);
  gem(g, x, y - 56 + f, 3, 6, ice);
}
// Red floats mark shallow water. The pennants run along the western headland to Bellhaven.
export function coastBuoys() {
  if (!player.voyage || player.x - shift > -26200) return;
  g.save();
  g.translate(shift, -north);
  for (let y = 10500; y < 20444; y += 650) {
    if (Math.abs(player.y + north - y) > H / 2 + 280) continue;
    buoy(-28610, y, state.time, false);
  }
  g.restore();
}
// The drowned mast and the spiral are visible to sailors following the route between the ports.
function landmarks(p, t) {
  if (range(p, hulk) < W + H) {
    g.save();
    g.translate(hulk.x, hulk.y);
    light(g, 0, 0, 365, '#06214fc2', 0.64);
    for (let i = 0; i < 4; i++) ring(0, 0, 47 + i * 32 + 6 * sin(t + i), 15 + i * 12, '#86e1df84', 2);
    g.rotate(0.21);
    stroke(g, 12, ink, 0, 0, 0, -103);
    stroke(g, 7, '#a57445', 0, 0, 0, -103);
    plane(g, '#fcd676', 3, -100, 71, -98 + 4 * sin(t * 3), 47, -86, 61, -66, 30, -79, 21, -64, 3, -70);
    gem(g, 24, -87, 7, 8, ink);
    g.restore();
  }
  if (range(p, trench) < W + H + 600) {
    g.save();
    g.translate(trench.x, trench.y);
    g.scale(1, 0.72);
    light(g, 0, 0, 1050, '#080423e6', 1, 0.3);
    light(g, 0, 0, 620, '#6245c783', 1, 0.2);
    for (let i = 0; i < 58; i++) {
      const a = 2.4 * i + t * 0.26,
        r = 109 + random(i, 7) * 818;
      g.beginPath();
      for (let k = 0; k < 13; k++) {
        const q = a + k * 0.032,
          u = r - k * 3.8;
        g.lineTo(cos(q) * u, sin(q) * u);
      }
      g.strokeStyle = i % 2 ? '#a295ff54' : '#82fff24f';
      g.lineWidth = 2 + 3 * random(4, i);
      g.stroke();
    }
    for (const k of [-1, 1]) {
      light(g, 65 * k, 0, 100, '#a4ffff85');
      spot(g, 65 * k, 0, 23, 12, '#b6ffee');
      gem(g, 65 * k, 0, 5, 14, ink);
    }
    g.restore();
  }
}
// Both sides of the chart draw the same feathered edge, including moving schools and buoys.
let overlap;
export function westernWater() {
  if (cam.x >= 340 || !player.voyage) return;
  const w = Math.ceil(W),
    h = Math.ceil(H);
  if (overlap?.width !== w || overlap.height !== h) overlap = liveCanvas(w, h);
  const c = overlap.getContext('2d');
  c.save();
  c.translate(-cam.x, -cam.y);
  onSurface(c, () => water(cam.x, cam.y, state.time, chartPoint(player), player.voyage.depth));
  const mask = c.createLinearGradient(0, 0, 340, 0);
  mask.addColorStop(0, '#fff');
  mask.addColorStop(1, '#fff0');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = mask;
  c.fillRect(cam.x, cam.y, w, h);
  c.restore();
  g.drawImage(overlap, cam.x, cam.y);
}
// Map both ocean addresses to the same island tiles. Blend the whole layer once so
// internal draw calls that change alpha cannot reveal a rectangular chart boundary.
let shoreLayer;
function islandBlend(p) {
  return (
    smooth(-30800, -29280, p.x) * (1 - smooth(-9600, -8200, p.x)) * smooth(11000, 12240, p.y) * (1 - smooth(26950, 28200, p.y))
  );
}
function westernShelf(left, top, p) {
  const weight = islandBlend(p);
  if (weight <= 0) return;
  const w = Math.ceil(W),
    h = Math.ceil(H);
  if (shoreLayer?.width !== w || shoreLayer.height !== h) shoreLayer = liveCanvas(w, h);
  const c = shoreLayer.getContext('2d'),
    oldX = cam.x,
    oldY = cam.y;
  c.save();
  try {
    cam.x = left + shift;
    cam.y = top - north;
    c.clearRect(0, 0, w, h);
    c.translate(-cam.x, -cam.y);
    onSurface(c, drawCoast);
  } finally {
    c.restore();
    cam.x = oldX;
    cam.y = oldY;
  }
  g.save();
  g.globalAlpha *= weight;
  g.drawImage(shoreLayer, left, top);
  g.restore();
}
function water(left, top, t, p, depth) {
  const night = 1 - sunlight();
  const wash = smooth(0, 1, Math.min(1, 2.08 - inReef(p.x, p.y)));
  box(g, left - 60, top - 60, W + 120, H + 120, '#093656');
  // Soft, overlapping patches of shallow sand, blue trenches and warm currents.
  for (let i = Math.floor(left / 620) - 2; i <= Math.ceil((left + W) / 620) + 1; i++)
    for (let j = Math.floor(top / 494) - 2; j <= Math.ceil((top + H) / 494) + 1; j++) {
      const v = random(i + 14, j);
      light(g, i * 620, j * 494, 853, v < 0.38 ? '#040929e8' : v < 0.64 ? '#17567fcc' : '#239694d2', 0.74);
    }
  light(g, -11800, 9560, 2090, '#54ffdfee', 0.78, 0.29);
  light(g, lagoon.x, lagoon.y, 2690, '#3ef9d6f0', 0.78, 0.36);
  if (wash > 0) light(g, lagoon.x, lagoon.y, 1540, '#68d4ae9f', 0.72);
  for (let i = Math.floor(left / 240) - 1; i <= (left + W) / 240 + 1; i++)
    for (let j = Math.floor(top / 155) - 1; j <= (top + H) / 155 + 1; j++) {
      const x = i * 240 + random(i, j) * 240,
        y = j * 155 + random(i + 3, j) * 155;
      const b = random(j, i + 7),
        reef = inReef(x, y);
      if (reef < 1.65 || b > 0.81) {
        spot(g, x, y, 73 + b * 48, 22 + b * 14, '#05295326');
        for (let k = 0; k < 11; k++)
          spot(
            g,
            x + random(k, i) * 113 - 55,
            y + random(j, k) * 47 - 23,
            1 + random(i, k) * 7,
            2,
            k % 2 ? '#b2f3ce67' : '#234c635c',
          );
        if (reef > 1.1 && b > 0.93) garden(x, y, (i * j) & 7, t, 0.55 + b * 0.33);
      }
    }
  landmarks(p, t);
  if (depth > 0) {
    g.save();
    g.globalAlpha *= depth;
    box(g, left - 50, top - 50, W + 100, H + 100, '#021c53a6');
    light(g, lagoon.x, lagoon.y, 1160, '#11bdcc95', 0.79, 0.2);
    for (const o of altars) light(g, o.x, o.y, 324, '#39f4da62');
    g.restore();
  }
  if (Math.abs(p.x - lagoon.x) < W / 2 + 2060 && Math.abs(p.y - lagoon.y) < H / 2 + 1730) {
    city(p, left, top, W, H, t, depth, localSlot.progress);
    ring(lagoon.x, lagoon.y, lagoon.rx, lagoon.ry, '#baffee78', 3);
    for (let i = 0; i < 28; i++) {
      const a = (2 * PI * i) / 28;
      buoy(lagoon.x + cos(a) * lagoon.rx, lagoon.y + sin(a) * lagoon.ry, t, true);
    }
  }
  seaSchools(g, left, top, W, H, t, null, p);
  for (let i = Math.floor(left / 1710) - 1; i <= (left + W) / 1710 + 1; i++) {
    const jellies = i % 3 !== 0 && i % 3 !== -1, // they swim by themselves around a fixed place
      drift = jellies ? 0 : t;
    const x = i * 1710 + sin(0.25 * drift + i) * 426 + 617,
      y = 10330 + sin(i * 18.2 + drift * 0.58) * 192;
    if (Math.abs(x - p.x) > W / 2 + 540 || inReef(x, y) < 1.04) continue;
    if (jellies) for (let k = 0; k < 8; k++) jelly(g, x + sin(k) * 270, y + cos(k * 17) * 118, t, 0.8, i * 8 + k);
    else if (i % 3 === 0) leviathan(g, x, y, t + i, 0.84 + 0.39 * random(i, 9), PI + 0.23 * cos(t * 0.8));
    else manta(g, x, y, t + i, 1.13);
  }
  const shine = (1 - smooth(0.08, 0.25, wash)) * smooth(-5100, -3900, p.x);
  if (shine > 0) caustics(left, top, W, H, t, 0.31 * shine);
  if (depth < 1) {
    g.save();
    g.globalAlpha *= 1 - depth;
    for (let i = Math.floor(left / 131) - 2; i <= (left + W) / 131 + 2; i++)
      for (let j = Math.floor(top / 74) - 1; j <= (top + H) / 74 + 1; j++) {
        const k = random(i, j),
          x = i * 131 + 113 * k + 24 * cos(t * 0.83 + j * 69),
          y = j * 74 + random(i + 10, j) * 74;
        const a = sin(t * 2 + j * 31 + i * 3),
          r = 11 + 32 * k;
        stroke(g, 1.5, k > 0.52 ? '#aaffed52' : '#84dde835', x - r, y, x, y + a * 4, x + r, y - 2);
        if (a > 0.72) gem(g, x, y, 5, 3 + k * 6, ice);
      }
    g.restore();
  }
  if (night > 0.02) box(g, left - 50, top - 50, W + 100, H + 100, 'rgba(5,10,44,' + night * 0.43 + ')');
  westernShelf(left, top, p);

  if (p.x > -28860 && p.y < 12040) {
    for (let i = Math.floor(left / 700); i < (left + W) / 700 + 1; i++) {
      if (i > 1 || inReef(i * 700, 10480) < 1.25) continue;
      buoy(i * 700, 10500 + sin(i * 18) * 41, t, false);
    }
  }
}
// The sea around the chart point `at`, laid under the world point `o` of a scene that has its own view open.
export function openSea(o, at) {
  const sx = o.x - at.x,
    sy = o.y - at.y,
    left = cam.x - sx,
    top = cam.y - sy;
  g.save();
  g.translate(sx, sy);
  water(left, top, state.time, at, 0);
  gulls(left, top, state.time);
  g.restore();
}
// Gulls wheel around fixed places over the sea, so the ship sails past them. Each belongs to a cell of the chart.
const PERCH = { w: 520, h: 400, reach: 230 };
function gulls(left, top, t) {
  const { w, h, reach } = PERCH;
  for (let i = Math.floor((left - reach) / w); i <= (left + W + reach) / w; i++)
    for (let j = Math.floor((top - reach) / h); j <= (top + H + reach) / h; j++) {
      const seed = random(i, j + 37);
      if (seed < 0.35) continue;
      const pace = random(j, i + 11),
        way = pace < 0.5 ? -1 : 1,
        a = way * t * (0.38 + pace * 0.22) + seed * 40,
        r = 90 + 110 * random(i + 5, j);
      const x = (i + random(i, j + 71)) * w + cos(a) * r,
        y = (j + random(i + 23, j)) * h + sin(a) * r * 0.62;
      // Some wingbeats, then a glide.
      const beat = smooth(-0.2, 0.5, sin(t * 0.9 + seed * 60)),
        k = beat * sin(t * 7 + seed * 30) * 9 + (1 - beat) * 3,
        bank = -way * sin(a) * 5;
      stroke(g, 4, '#12335979', x - 15, y + 39 - k - bank, x, y + 45, x + 15, y + 39 - k + bank);
      stroke(g, 4, ice, x - 15, y - k - bank, x, y + 6, x + 15, y - k + bank);
    }
}
export const atCay = (a) => range(a, cay) < 965;
export function openPassage(a) {
  if (!a.voyage) return atCay(a);
  const p = chartPoint(a);
  if (p.x >= 0) return false;
  return islandBlend(p) < 1;
}
// Keep the existing campaign positions in the simulation. Only the ocean painter uses atlas units.
// The painters of heroes and combat come from the caller: actors.js already imports this module.
export function drawPassage({ drawMember, drawParty, drawCombat, drawContinuousGround, drawRelief }) {
  const p = chartPoint(player),
    sx = player.x - p.x,
    sy = player.y - p.y;
  const left = cam.x - sx,
    top = cam.y - sy,
    t = state.time,
    v = player.voyage,
    depth = v?.depth || 0;
  openView(g);
  g.save();
  g.translate(sx, sy);
  g.lineJoin = g.lineCap = 'round';
  if (left + W <= 0) water(left, top, t, p, depth);
  const point = chartPoint(cay),
    nearCay = Math.abs(point.x - p.x) < W / 2 + 1220 && Math.abs(point.y - p.y) < H / 2 + 1100;
  if (nearCay) {
    g.save();
    g.translate(point.x, point.y);
    island(t, localSlot.progress, !v);
    if (v) plaque('CUTLASS CAY', 0, 309, gold);
    g.restore();
  }
  if (left + W > 0) {
    const oldX = cam.x,
      oldY = cam.y;
    try {
      cam.x = left;
      cam.y = top;
      g.save();
      g.beginPath();
      g.rect(0, top, W, H);
      g.clip();
      drawContinuousGround();
      drawRelief();
      g.restore();
      westernWater();
      drawHarbour(false);
    } finally {
      cam.x = oldX;
      cam.y = oldY;
    }
  }
  if (v?.swim && v.anchor && range(v.anchor, p) < W + 300) {
    g.save();
    g.translate(v.anchor.x, v.anchor.y);
    g.globalAlpha *= 1 - depth * 0.88;
    ship(t, v.anchor.heading, 0, 0, v.style);
    g.restore();
  }
  g.restore();
  coastBuoys();
  drawWorks(null, false);
  // Shots, hits, loot and creatures on the cay, also for a sailor who passes it.
  if (nearCay && !v?.swim)
    drawCombat((x, y, pad = 80) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H);
  if (v) drawCrew(drawMember, p, sx, sy);
  else drawParty();
  g.translate(sx, sy);

  if (!v?.swim) gulls(left, top, t);
  g.restore();
}
export function drawCrew(drawMember, p, sx, sy, underwater = false) {
  // Keep party members together even when two boats straddle the meridian.
  for (const s of slots) {
    if (s === localSlot) continue;
    const a = s.avatar,
      q = chartPoint(a);
    if (range(q, p) > W + H) continue;
    g.save();
    const diff = Math.abs((a.voyage?.metres || 0) - (player.voyage?.metres || 0));
    if (underwater) g.globalAlpha *= a.voyage?.swim ? 1 - smooth(10, 49, diff) : 0;
    else g.globalAlpha *= 1 - smooth(0, 10, diff);
    g.translate(sx + q.x - a.x, sy + q.y - a.y + (underwater ? ((a.voyage?.metres || 0) - player.voyage.metres) * 3 : 0));
    drawMember(s);
    g.restore();
  }
  drawMember(localSlot);
}
export function compass() {
  const v = player.voyage;
  if (!v) return;
  const p = chartPoint(player);
  let goal = bearing(player),
    name = goal.name || (v.westbound ? 'Bellhaven' : 'Saltwind');
  if (v.swim) {
    if (v.metres >= 155 && range(p, trench) < 1160) return;
    if (v.metres > 1 && inReef(p.x, p.y) < 1.2) {
      const q = altars.filter((o) => !(localSlot.progress.nacreLights & o.id)).sort((a, b) => range(a, p) - range(b, p))[0];
      goal = q || shrine;
      name = q ? 'Conch' : 'Temple';
    } else if (v.metres > 1 && range(p, hulk) < 1150 && !localSlot.progress.aurelia) {
      goal = hulk;
      name = 'Aurelia';
    } else if (v.metres > 1 && range(p, trench) < 2300) {
      goal = trench;
      name = 'Starless Trench';
    } else name = v.anchor ? 'Sunfin' : 'Shore';
  } else if (!v.helm) {
    if (range(p, trench) < 2200) {
      goal = trench;
      name = 'Starless Trench';
    } else if (range(p, hulk) < 1550) {
      goal = hulk;
      name = 'Aurelia';
    } else if (range(p, chartPoint(pirate)) < 1400) {
      goal = chartPoint(pirate);
      name = 'Cutlass Cay';
    } else if (inReef(p.x, p.y) < 1.45) {
      goal = lagoon;
      name = 'Glasswater';
    }
  }
  const d = range(p, goal),
    angle = Math.atan2(goal.y - p.y, goal.x - p.x);
  const x = W * 0.5,
    y = H * 0.144;
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  const line =
    (v.swim ? (v.metres > 0.5 ? '↓ ' + Math.round(v.metres) + ' m' : 'Surface') : v.helm ? 'Pilot' : 'Helm') +
    '   ·   ' +
    name +
    '   ' +
    Math.round(d / 10) +
    ' m';
  g.font = 'bold 14px Georgia';
  const w = g.measureText(line).width + 73;
  g.fillStyle = '#081b2beb';
  g.strokeStyle = '#d4ac62';
  g.lineWidth = 1.5;
  g.beginPath();
  g.roundRect(-w / 2, -17, w, 34, 14);
  g.fill();
  g.stroke();
  g.fillStyle = ice;
  g.textAlign = 'center';
  g.fillText(line, 12, 5);
  g.translate(-w / 2 + 22, 0);
  g.rotate(angle);
  plane(g, gold, -9, -8, 11, 0, -9, 8, -5, 0);
  g.restore();
}
