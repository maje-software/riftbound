// A joined atlas of the two shores. The western continent keeps its host coordinates everywhere outside this projection.
import { stillCanvas } from './canvas.js';
import { OVERWORLD_WIDTH, world, pocketAt } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { player } from '../core/state.js';
import { land, west, dock, port, shift, north, cay, beach } from '../world/tide.js';
import { trench, hulk } from '../world/soundings.js';
import { chartPoint, address, channel, lagoon, pirate, altars, shrine } from '../world/navigation.js';
import { outline, roads } from '../world/coast.js';
import { chartHarbours } from './harbours.js';
import { chartChasms } from './chasms.js';
import { printCliffs } from './reliefInk.js';
import { ship } from './cartography.js';
import { survey } from '../core/scout.js';

const split = 0;
const left = -33000,
  right = OVERWORLD_WIDTH + 1500;
export const surfaceKey = (id) => id === 'ground' || id === 'tide';
export const projectCoast = chartPoint;
export const unprojectCoast = address;
export function fitSurface(view, w, h) {
  const min = Math.min(w / (right - left), h / world.h) * 0.96;
  view.scale = clamp(view.scale, min, 0.41);
  const half = (w * 0.5) / view.scale,
    tall = (h * 0.5) / view.scale;
  view.x = half * 2 >= right - left ? (right + left) * 0.5 : clamp(view.x, left + half, right - half);
  view.y = tall * 2 >= world.h ? world.h * 0.5 : clamp(view.y, tall, world.h - tall);
  return view;
}

export function mistCoast(g, zone, coastline, isles, shore) {
  // An unwalked coast is charted in silhouette. No inland destination or fog cell is revealed.
  if (zone !== 'ground' && zone !== 'tide') return;
  g.save();
  g.lineJoin = g.lineCap = 'round';
  const boundary = new Path2D();
  if (zone === 'tide') {
    for (const h of land) {
      const p = new Path2D();
      outline(p, h);
      boundary.addPath(p);
    }
  } else {
    for (const loop of [...coastline, ...isles.map((o) => o.pts), shore]) {
      boundary.moveTo(...loop[0]);
      for (const p of loop) boundary.lineTo(...p);
      boundary.closePath();
    }
  }
  for (const [w, c] of [
    [1200, '#133447'],
    [710, '#174258'],
    [304, '#21556a'],
    [142, '#86a2a3'],
  ]) {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke(boundary);
  }
  g.fillStyle = '#1e2b3a';
  g.fill(boundary);
  g.clip(boundary);
  g.lineWidth = 390;
  g.strokeStyle = '#263546';
  g.stroke(boundary);
  g.lineWidth = 19;
  g.strokeStyle = '#5c7e8e30';
  g.beginPath();
  const offset = zone === 'tide' ? west - 2000 : 0,
    span = zone === 'tide' ? 23500 : OVERWORLD_WIDTH;
  for (let i = -world.h; i < span; i += 366) {
    g.moveTo(offset + i, 0);
    g.lineTo(offset + i + world.h, world.h);
  }
  g.stroke();
  g.restore();
}

// Merged shore strokes are drawn before the islands, so region joins do not look like beaches.
let plate;
const FRAME = { x: west - 1200, y: 5800, w: 1090, h: 690, unit: 20 }; // its corner in the world, its size, units to a pixel
function westernSheet() {
  const img = stillCanvas(FRAME.w, FRAME.h),
    g = img.getContext('2d');
  g.scale(1 / FRAME.unit, 1 / FRAME.unit);
  g.translate(-FRAME.x, -FRAME.y);
  g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [
    [1000, '#17415a'],
    [650, '#205771'],
    [454, '#287080'],
    [245, '#77b2a3'],
    [140, '#efcb8a'],
  ]) {
    g.lineWidth = w;
    g.strokeStyle = c;
    for (const h of land) {
      outline(g, h);
      g.stroke();
    }
  }
  for (const h of land) {
    outline(g, h);
    g.save();
    g.clip();
    const fill = g.createLinearGradient(h.x - h.rx, h.y - h.ry, h.x + h.rx, h.y + h.ry);
    fill.addColorStop(0, '#d2bd82');
    fill.addColorStop(0.45, h.color);
    fill.addColorStop(1, '#2a3744');
    g.fillStyle = fill;
    g.fill();
    for (let i = 0; i < 215; i++) {
      const x = h.x + (hash2(i, 23) - 0.5) * h.rx * 2,
        y = h.y + (hash2(i, 43) - 0.5) * h.ry * 2;
      g.strokeStyle = i % 3 ? '#f9ebaf2b' : '#13223838';
      g.lineWidth = 13 + hash2(i, 6) * 25;
      g.beginPath();
      g.moveTo(x - 99, y + 27);
      g.quadraticCurveTo(x - 18, y - 94, x + 97, y);
      g.stroke();
    }
    if (h === land[2] || h === land[0])
      for (let i = 0; i < 96; i++) {
        const x = h.x + (hash2(i, 492) - 0.5) * h.rx * 2,
          y = h.y + (hash2(i, 49) - 0.5) * h.ry * 2;
        g.beginPath();
        g.moveTo(x - 62, y);
        g.lineTo(x, y - 159);
        g.lineTo(x + 62, y + 12);
        g.fillStyle = '#243f3b8a';
        g.fill();
      }
    g.restore();
  }
  printCliffs(g, true);
  chartChasms(g, true);
  for (const [weight, colour] of [
    [81, '#3724328a'],
    [42, '#efca8f'],
  ]) {
    g.lineWidth = weight;
    g.strokeStyle = colour;
    for (const [a, b] of roads) {
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
  }
  chartHarbours(g, true);
  return img;
}
export function westernLand(g, X, Y, scale) {
  plate ??= westernSheet();
  const x = X(FRAME.x),
    y = Y(FRAME.y),
    k = FRAME.unit * scale;
  const i = Math.max(0, -x / k - 1),
    j = Math.max(0, -y / k - 1);
  const w = Math.min(plate.width - i, g.canvas.width / k + 2),
    h = Math.min(plate.height - j, g.canvas.height / k + 2);
  if (w > 0 && h > 0) g.drawImage(plate, i, j, w, h, x + i * k, y + j * k, w * k, h * k);
}
const ferryLandfall = projectCoast(dock);
const midway = [-5800, 10304];
// Called in local coordinates on the minimap and in chart coordinates on the atlas.
export function nauticalMarks(g, X, Y, k, atlas = false) {
  const reef = { ...lagoon, ...address(lagoon) };
  for (const [site, r, c] of [
    [trench, 1160, '#fe779c'],
    [hulk, 150, '#ffc166'],
  ]) {
    const q = address(site);
    g.save();
    g.beginPath();
    g.arc(X(q.x), Y(q.y), Math.max(6, r * k), 0, 2 * Math.PI);
    g.fillStyle = c + '37';
    g.strokeStyle = c;
    g.lineWidth = 1.6;
    g.fill();
    g.stroke();
    g.restore();
  }
  g.save();
  g.beginPath();
  g.ellipse(X(reef.x), Y(reef.y), k * lagoon.rx, k * lagoon.ry, 0, 0, Math.PI * 2);
  g.fillStyle = '#258f99';
  g.fill();
  g.lineWidth = 1.5;
  g.strokeStyle = '#89ffee';
  g.stroke();
  if (k > 0.024) {
    for (const q of [shrine, ...altars]) {
      const p = address(q);
      g.fillStyle = q === shrine ? '#ffe482' : '#d9fff9';
      g.beginPath();
      g.arc(X(p.x), Y(p.y), q === shrine ? 4 : 3, 0, 6.29);
      g.fill();
    }
  }
  g.beginPath();
  for (let i = 0; i < 80; i++) {
    const a = (i * Math.PI) / 40;
    g.lineTo(X(cay.x + Math.cos(a) * cay.rx * beach(a)), Y(cay.y + Math.sin(a) * cay.ry * beach(a)));
  }
  g.closePath();
  g.fillStyle = '#619865';
  g.fill();
  g.lineWidth = Math.max(2, k * 77);
  g.strokeStyle = '#f3cf84';
  g.stroke();
  if (atlas) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 12px Georgia';
    g.fillStyle = '#ffe7a7';
    g.lineWidth = 3;
    g.strokeStyle = '#102438';
    for (const [q, z] of [
      [cay, -1],
      [reef, 1],
      [{ ...address(hulk), name: k < 0.019 ? 'Aurelia' : hulk.name, ry: 150 }, 1],
      [{ ...address(trench), name: k < 0.019 ? 'Starless' : trench.name, ry: 1160 }, -1],
    ]) {
      const y = Y(q.y) + z * (q.ry * k + 16);
      g.strokeText(q.name, X(q.x), y);
      g.fillText(q.name, X(q.x), y);
    }
  } else {
    g.beginPath();
    for (const q of channel) g.lineTo(X(q.x + shift), Y(q.y - north));
    g.lineWidth = 1.4;
    g.strokeStyle = '#ffc067';
    g.setLineDash([3, 5]);
    g.stroke();
  }
  g.restore();
}
function passage(g, X, Y, k, named) {
  const anchor = (x, y) => {
    g.save();
    g.translate(x, y);
    g.lineWidth = 1.4;
    g.fillStyle = '#153348';
    g.strokeStyle = '#ffe3a4';
    g.beginPath();
    g.arc(0, 0, 7.75, 0, 6.29);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -3.6);
    g.lineTo(0, 4.2);
    g.moveTo(-3, -1.5);
    g.lineTo(3, -1.5);
    g.moveTo(-4.4, 1.3);
    g.quadraticCurveTo(0, 7.3, 4.4, 1.3);
    g.stroke();
    g.restore();
  };
  nauticalMarks(
    g,
    (x) => X(x - shift),
    (y) => Y(y + north),
    k,
    true,
  );
  const { x, y } = ferryLandfall;
  g.save();
  g.beginPath();
  g.moveTo(X(port.x), Y(port.y));
  for (const q of channel) g.lineTo(X(q.x), Y(q.y));
  g.lineTo(X(x), Y(y));
  g.strokeStyle = '#03172586';
  g.lineWidth = 3.8;
  g.stroke();
  g.setLineDash([4, 5]);
  g.lineWidth = 1.65;
  g.strokeStyle = '#ffcf70';
  g.stroke();
  g.setLineDash([]);
  for (const [p, name, target] of [
    [port, 'Saltwind · Sunfin to Vesperra', port],
    [chartPoint(pirate), cay.name, pirate.land],
    [lagoon, lagoon.name, address(lagoon)],
    [hulk, hulk.name, address(hulk)],
    [trench, trench.name, address(trench)],
    [ferryLandfall, 'Bellhaven · Sunfin to the mainland', dock],
  ]) {
    const a = X(p.x),
      b = Y(p.y);
    anchor(a, b);
    named.push({ x: a, y: b, name, ferry: target });
  }
  if (k < 0.04) {
    ship(g, X(midway[0]), Y(midway[1]), 0.05);
    named.push({ x: X(midway[0]), y: Y(midway[1]), name: 'Saltwind crossing · pin your departure pier', ferry: currentPort() });
  }
  g.restore();
}
const currentPort = () => (pocketAt(player.x, player.y) === 'tide' ? dock : port);
function waters(g, X, Y, k, w, h, named) {
  g.save();
  // A restrained chart grid in the open western sea, varying smoothly with the zoom.
  if (k < 0.029) {
    g.save();
    g.beginPath();
    g.rect(0, 0, Math.max(0, X(-2200)), h);
    g.clip();
    const grid = g.createLinearGradient(X(-11000), 0, X(-1700), 0);
    grid.addColorStop(0, '#78afac25');
    grid.addColorStop(1, '#78afac00');
    g.strokeStyle = grid;
    g.lineWidth = 0.8;
    g.beginPath();
    for (let x = left; x < -2000; x += 5000) {
      g.moveTo(X(x), 0);
      g.lineTo(X(x), h);
    }
    for (let y = 0; y < world.h; y += 5000) {
      g.moveTo(0, Y(y));
      g.lineTo(X(-2200), Y(y));
    }
    g.stroke();
    g.restore();
  }
  if (k < 0.021) {
    const word = (x, y, title, colour, size) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = colour;
      g.font = '700 ' + size + 'px Cinzel, Georgia';
      g.letterSpacing = '2px';
      g.fillText(title, X(x), Y(y));
    };
    const c = X(-19300),
      v = Y(30840),
      r = Math.min(k * 10300, 116);
    g.strokeStyle = '#dfb76ab8';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(c - r, v);
    g.lineTo(c + r, v);
    g.stroke();
    g.fillStyle = '#e7bf79';
    g.save();
    g.translate(c, v);
    g.rotate(0.785);
    g.fillRect(-3, -3, 6, 6);
    g.restore();
    word(-19300, 30840 - 16 / k, 'Vesperra', '#f2cd86', clamp(k * 1900, 14, 22));
    word(-19300, 30840 + 11 / k, 'Western Isles', '#92c6c5', 11);
    if (!survey.debug && !named.some((s) => s.landmark)) word(23600, 21800, 'The mainland', '#bda97d', clamp(k * 1650, 14, 21));
    if (k < 0.016 && w > 700) word(-14670, 4910, 'Saltwind Passage', '#81b8c9', 11);
  }
  passage(g, X, Y, k, named);
  g.restore();
}
export function worldChart(g, w, h, view, paint) {
  const k = view.scale,
    X = (x) => w * 0.5 + (x - view.x) * k,
    Y = (y) => h * 0.5 + (y - view.y) * k;
  const breakAt = Math.round(X(split)),
    named = [];
  for (const id of ['ground', 'tide']) {
    const tide = id === 'tide';
    if (tide ? breakAt <= 0 : breakAt >= w) continue;
    g.save();
    g.beginPath();
    g.rect(tide ? 0 : Math.max(0, breakAt), 0, tide ? Math.min(w, breakAt) : w - breakAt, h);
    g.clip();
    const at = tide ? { x: view.x + shift, y: view.y - north, scale: k } : view;
    const signs = paint(g, w, h, at, { names: true, surface: id });
    for (const n of signs) if (tide ? n.x < breakAt : n.x >= breakAt) named.push(n);
    g.restore();
  }
  waters(g, X, Y, k, w, h, named);
  return named;
}
