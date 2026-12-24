// Look back up through the opening. Only the nearby piece of the actual surface
// is cached. Its missing floor, bridge and islands use the same surveyed profile.
import { skylights, apronDistance, shelfHeight } from '../world/crossings.js';
import { SHAFT_DEPTH, belowDaylight, liftOf } from '../world/air.js';
import { DEEP } from '../core/constants.js';
import { player, state } from '../core/state.js';
import { terrainSmooth as smooth } from '../core/math.js';
import { terrainZ } from '../world/elevation.js';
import { trees } from '../world/map.js';
import { felled } from '../world/collision.js';
import { ctx, cam, W, H, onSurface, liveCanvas } from './canvas.js';
import { mainland } from './ground.js';
import { overheadCut } from './chasms.js';
import { drawTree } from './trees.js';
import { paintThroat } from './outlands.js';
import { groundCover } from './landscape.js';
import { orb, light } from './gradients.js';

let tile, mask, cached;
const clear = [
  [0, '#000'],
  [0.29, '#000'],
  [0.55, '#000c'],
  [1, '#0000'],
];
function ceiling(o, x, y, s) {
  const border = 310,
    w = W + 2 * border,
    h = H + 2 * border;
  const l = x - border,
    t = y - border;
  const sw = Math.ceil(w * s),
    sh = Math.ceil(h * s);
  tile ??= liveCanvas(sw, sh);
  if (tile.width !== sw) tile.width = sw;
  if (tile.height !== sh) tile.height = sh;
  const g = tile.getContext('2d');
  g.setTransform(s, 0, 0, s, -l * s, -t * s);
  g.clearRect(l, t, w, h);
  const { step, canvas } = mainland;
  const z = terrainZ(o.x, o.y);
  g.drawImage(canvas, l / step, (t + z) / step, w / step, h / step, l, t, w, h);
  g.save();
  g.translate(0, -z);
  groundCover(l, t + z, w, h, g);
  g.restore();
  g.lineJoin = g.lineCap = 'round';
  if (o.cut) overheadCut(g, o.cut);
  else {
    g.save();
    g.translate(o.x, o.y - z);
    onSurface(g, () => paintThroat(o.m));
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.ellipse(0, 0, o.rx - 1, o.ry - 1, 0, 0, Math.PI * 2);
    g.fillStyle = '#000';
    g.fill();
    g.restore();
  }
  const grove = trees.filter((v) => v.x > l - 185 && v.x < l + w + 185 && v.y > t - 110 && v.y < t + h + 510);
  const bare = new Set(grove.filter((v) => felled.has(v)));
  onSurface(g, () => {
    for (const v of grove.sort((a, b) => a.y - b.y)) {
      if (bare.has(v)) continue;
      g.save();
      g.translate(0, -terrainZ(v.x, v.y));
      drawTree(v);
      g.restore();
    }
  });
  cached = { o, l, t, w, h, s, grove, bare };
}

export function drawOverhang(lights) {
  if (!mainland) return;
  if (player.dive) return;
  const depth = belowDaylight(player);
  if (depth > 274) return;
  let opening,
    distance = 960;
  for (const o of skylights) {
    const d = apronDistance(o, player.x, player.y - DEEP);
    if (d < distance) {
      opening = o;
      distance = d;
    }
  }
  if (!opening) return;
  const close = (1 - smooth(198, 274, depth)) * (1 - smooth(220, 960, distance));
  if (close < 0.015) return;
  const o = opening;
  const loft = DEEP - shelfHeight - SHAFT_DEPTH + terrainZ(o.x, o.y);
  const x = cam.x,
    y = cam.y - loft;
  const s = Math.min(0.88, 2048 / (W + 620), 1600 / (H + 620));
  if (
    !cached ||
    o !== cached.o ||
    cached.grove.some((v) => cached.bare.has(v) !== felled.has(v)) ||
    x < cached.l ||
    y < cached.t ||
    x + W > cached.l + cached.w ||
    y + H > cached.t + cached.h ||
    Math.abs(cached.s - s) > 0.24
  )
    ceiling(o, x, y, s);
  // Cut a soft window around the moving hero. The opacity elsewhere follows actual shelf elevation.
  const scale = cached.s,
    w = Math.ceil(W * scale),
    h = Math.ceil(H * scale);
  mask ??= liveCanvas(w, h);
  if (mask.width !== w) mask.width = w;
  if (mask.height !== h) mask.height = h;
  const g = mask.getContext('2d');
  g.globalCompositeOperation = 'copy';
  g.drawImage(tile, (cached.l - x) * scale, (cached.t - y) * scale);
  g.globalCompositeOperation = 'destination-out';
  const px = (player.x - x) * scale,
    py = (player.y - player.z - liftOf(player) - cam.y - 23) * scale;
  orb(g, px, py, 278 * scale, clear, 0.87);
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalAlpha = close * (0.39 + 0.26 * smooth(195, 102, depth));
  ctx.drawImage(mask, cam.x, cam.y, W, H);
  ctx.restore();
  // Shafts of dust in the light below the void. Leave an actual shadow below a bridge.
  if (!o.cut) return;
  const c = o.cut;
  ctx.save();
  ctx.globalAlpha = close;
  for (let i = 4; i < c.n - 2; i += 6) {
    const [u, n] = c.north[i],
      b = c.south[i][1];
    if (u < x - 280 || u > x + W + 280 || b - n < 126) continue;
    const v = (n + b) * 0.5 + DEEP;
    lights.push([u, v, 335]);
    light(ctx, u, v - shelfHeight, 245, '#afcdff1c', 1.42);
    const t = (i * 0.62 + state.time * 0.042) % 1;
    ctx.fillStyle = '#b4d9ff0e';
    ctx.beginPath();
    ctx.moveTo(u - 9 + 12 * Math.cos(t * 6), v - 700);
    ctx.lineTo(u + 48, v - 700);
    ctx.lineTo(u + 5, v - 64);
    ctx.lineTo(u - 138, v - 138);
    ctx.fill();
  }
  if (c.bridge) {
    const top = DEEP + c.bridge.top - shelfHeight;
    ctx.fillStyle = '#07051c4d';
    ctx.fillRect(c.x - 84, top, 128, c.bridge.bottom - c.bridge.top);
  }
  ctx.restore();
}
