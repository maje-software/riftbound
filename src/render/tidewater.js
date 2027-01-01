// Shelf colours, cartographic engraving, sand and surf for the folded mainland coast.
import { seaSchools } from './seaLife.js';
import { backdrop } from './viewCache.js';
import { maritime, oceanColour } from './littoral.js';
import { world, OVERWORLD_WIDTH as width } from '../core/constants.js';
import { state } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { coastline, isles } from '../world/relief.js';
import { shoal } from '../world/continent.js';
import { cam, W, H } from './canvas.js';
import { dashes } from './dashes.js';
import { scrolled } from './scrolled.js';

const height = world.h,
  tau = Math.PI * 2;
let current, water, edge, loops, chunks;
// A closed line in pieces of twenty points, each with its box and ending where the next one begins.
function cutUp(loop) {
  const pieces = [];
  for (let j = 0; j < loop.length; j += 20) {
    const pts = loop.slice(j, j + 21);
    if (j + 20 >= loop.length) pts.push(loop[0]);
    const xs = pts.map((v) => v[0]),
      ys = pts.map((v) => v[1]);
    pieces.push({ pts, first: j, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
  }
  return pieces;
}
const REACH = 460; // of the waves and the surf, beyond the view
const close = (q) => q.x1 > cam.x - REACH && q.x0 < cam.x + W + REACH && q.y1 > cam.y - REACH && q.y0 < cam.y + H + REACH;
// The closed line as far as the view shows it: of a piece that is not close only the first point.
function trace(path, pieces) {
  pieces.forEach((q, i) => {
    path[i ? 'lineTo' : 'moveTo'](...q.pts[0]);
    if (close(q)) for (const p of q.pts) path.lineTo(...p);
  });
  path.closePath();
}
// Cache the full clip and small sections separately. Only nearby sections need waves.
function prepare() {
  if (current === coastline[0]) return;
  current = coastline[0];
  edge = new Path2D();
  loops = coastline.map(cutUp);
  chunks = loops.flat();
  sea = null;
  for (const loop of coastline) {
    edge.moveTo(...loop[0]);
    for (const v of loop) edge.lineTo(...v);
    edge.closePath();
  }
  // What grows and lies on each beach, facing the water.
  for (const q of chunks)
    q.shore = q.pts.slice(0, -1).map(([x, y], i) => {
      const k = i + q.first,
        v = hash2(k, 34),
        a = Math.atan2(shoal(x, y + 25) - shoal(x, y - 25), shoal(x + 25, y) - shoal(x - 25, y));
      return { scene: k % 23 === 9, x, y, angle: a - Math.PI / 2, v, seed: hash2(k, 36) };
    });
  water = new Path2D(edge);
  water.rect(-1200, -1200, width + 2400, height + 2400);
}
function bands(g, path, layers) {
  for (const [w, color] of layers) {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke(path);
  }
}
// The mainland beach would otherwise cut across the dry neck of the Claw.
// Clip both coastlines to their exposed edges on the atlas and in the field.
const necks = new WeakMap();
function outsideClaw(g, local) {
  const claw = isles.find((o) => o.id === 'claw');
  if (
    !claw ||
    (local && (claw.x1 + 360 < cam.x || claw.x0 - 360 > cam.x + W || claw.y1 + 360 < cam.y || claw.y0 - 360 > cam.y + H))
  )
    return;
  let pieces = necks.get(claw);
  if (!pieces) necks.set(claw, (pieces = cutUp(claw.pts)));
  const path = new Path2D();
  path.rect(-1500, -1500, width + 3000, height + 3000);
  if (local) trace(path, pieces);
  else {
    path.moveTo(...claw.pts[0]);
    for (const p of claw.pts) path.lineTo(...p);
    path.closePath();
  }
  g.clip(path, 'evenodd');
}
// Allow atlas preparation to return to the title between expensive full-coast strokes.
function* chartBands(g, layers) {
  for (const layer of layers) {
    bands(g, edge, [layer]);
    yield;
  }
}
export function* seaChart(g) {
  if (!coastline.length) return;
  prepare();
  g.save();
  g.lineJoin = g.lineCap = 'round';
  outsideClaw(g, false);
  // Match the open water outside the mainland sheet. The coast bands add local depth.
  g.fillStyle = '#102c41';
  g.fill(water, 'evenodd');
  yield* chartBands(g, [
    [266, '#312a3988'],
    [159, '#362839'],
    [118, '#bf8956'],
    [85, '#ffdc93'],
  ]);
  g.clip(water, 'evenodd');
  yield* chartBands(g, [
    [1390, '#19455d55'],
    [1050, '#1a5065aa'],
    [740, '#215e72'],
    [540, '#296e7f'],
    [310, '#308694'],
    [166, '#6ac0b8'],
    [74, '#d6f3d4'],
  ]);
  for (let i = 0; i < 3700; i++) {
    if (i % 96 === 0) yield;
    const x = hash2(i, 511) * width,
      y = hash2(i, 16) * height,
      k = 68 + hash2(i, 203) * 77;
    g.lineWidth = 11;
    g.strokeStyle = i % 3 ? '#c2f3e756' : '#07172e7a';
    g.beginPath();
    g.moveTo(x - k, y);
    g.quadraticCurveTo(x - k * 0.4, y + 44, x, y);
    g.quadraticCurveTo(x + k * 0.6, y + 43, x + k, y);
    g.stroke();
  }
  g.restore();
}
// One ribbon follows the physical coast. Its palette shifts from frozen gravel
// through pale sand and black volcanic shingle to the warm southern shoals.
function beach(g, rim, near, left, top, right, bottom) {
  const hue = (north, mid, ash, south) => {
    const fill = g.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, north);
    fill.addColorStop(0.09, north);
    fill.addColorStop(0.16, mid);
    fill.addColorStop(0.41, mid);
    fill.addColorStop(0.46, ash);
    fill.addColorStop(0.67, ash);
    fill.addColorStop(0.82, south);
    fill.addColorStop(1, south);
    return fill;
  };
  bands(g, rim, [
    [186, '#20213366'],
    [144, hue('#4b596d', '#806553', '#403545', '#92584a')],
    [118, hue('#768dac', '#c0975d', '#644552', '#c28558')],
    [93, hue('#adc5d1', '#dfbd7a', '#a36157', '#e7bd74')],
    [53, hue('#e6eded', '#f3dc9b', '#dda873', '#f1d790')],
  ]);
  for (const { shore } of near)
    for (const { x, y, angle, v, seed } of shore) {
      if (x < left - 110 || x > right + 110 || y < top - 110 || y > bottom + 110) continue;
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      for (let i = 0; i < 5; i++) {
        const u = hash2(i * 11, v),
          r = 1.2 + 4 * u;
        g.beginPath();
        g.ellipse((u - 0.5) * 46, 8 + hash2(seed, i) * 60, r, r * 0.63, i, 0, tau);
        g.fillStyle = i % 2 ? '#fff4bd82' : '#2d24315e';
        g.fill();
      }
      if (seed < 0.19) {
        g.translate(0, 20 + 28 * v);
        g.scale(0.65 + v, 0.65 + v);
        if (y < 6000 || seed < 0.12) {
          const frozen = y < 6000;
          shape(g, '#25213b91', [-12, -1], [-3, -12], [15, -10], [18, 4], [4, 11], [-12, 7]);
          shape(g, frozen ? '#98b6e3' : '#695362', [-13, 0], [-6, -11], [11, -9], [14, 1], [3, 7], [-9, 5]);
          shape(g, frozen ? '#f1ffff' : '#ad8a74', [-12, -1], [-4, -11], [9, -8], [4, 0]);
        } else {
          g.rotate(v * tau);
          g.beginPath();
          for (let j = 0; j < 10; j++) {
            const r = j % 2 ? 4 : 12;
            g.lineTo(Math.cos((j * tau) / 10) * r, Math.sin((j * tau) / 10) * r);
          }
          g.closePath();
          g.fillStyle = '#e76e48';
          g.lineWidth = 1.5;
          g.strokeStyle = '#803739';
          g.stroke();
          g.fill();
        }
      }
      g.restore();
    }
}
// The surf that runs up each beach: two lines of foam with four flecks each. All of them go as a few paths, one per
// opacity (and width, for the lines): drawn one by one they were some thousand strokes and fills a frame along a coast.
const STEPS = 10;
function breakers(g, near, t) {
  const lines = [],
    flecks = [];
  for (const { shore } of near)
    for (const { x, y, angle, v, seed } of shore) {
      if (x < cam.x - 230 || x > cam.x + W + 230 || y < cam.y - 230 || y > cam.y + H + 230) continue;
      const c = Math.cos(angle),
        s = Math.sin(angle),
        wide = v < 0.34 ? 0 : v < 0.67 ? 1 : 2;
      for (let j = 0; j < 2; j++) {
        const phase = (t * 0.23 + j * 0.5 + x * 0.00097 + y * 0.00082 + seed * 0.1) % 1,
          y0 = -182 * (1 - phase) - 7,
          level = Math.round(Math.sin(phase * Math.PI) ** 1.7 * STEPS);
        if (!level) continue;
        const line = (lines[level * 3 + wide] ??= new Path2D()),
          fleck = (flecks[level] ??= new Path2D());
        line.moveTo(x - 19 * c - (y0 - 3) * s, y - 19 * s + (y0 - 3) * c);
        line.quadraticCurveTo(x + c - (y0 + 9) * s, y + s + (y0 + 9) * c, x + 24 * c - (y0 - 3) * s, y + 24 * s + (y0 - 3) * c);
        for (let k = 0; k < 4; k++) {
          const px = k * 11 - 17,
            py = y0 + Math.sin(phase * 8 + k) * 6 - 6,
            fx = x + px * c - py * s,
            fy = y + px * s + py * c,
            r = 1 + v * 1.7;
          fleck.moveTo(fx + r, fy);
          fleck.arc(fx, fy, r, 0, tau);
        }
      }
    }
  g.strokeStyle = '#dbfff9';
  g.fillStyle = '#f3ffff';
  for (let level = 1; level <= STEPS; level++) {
    g.globalAlpha = (0.36 * level) / STEPS;
    for (let wide = 0; wide < 3; wide++) {
      const line = lines[level * 3 + wide];
      if (!line) continue;
      g.lineWidth = 3.5 + wide;
      g.stroke(line);
    }
    if (flecks[level]) g.fill(flecks[level]);
  }
}
// Keep only one padded patch of the static seabed and beach. The surf, fog and ships
// still use the live clock. A slow pan or a fractional change of zoom can reuse this patch.
const shelf = scrolled();
let density = 0; // pixels per unit that the kept patch was made for; it has fewer where it would grow too large
function shoreBase(target) {
  const wanted = Math.min(2, Math.max(1, Math.ceil(target.getTransform().a * 2) / 2));
  let patch = shelf.shown();
  if (
    !patch ||
    patch.of !== current ||
    cam.x < patch.x ||
    cam.y < patch.y ||
    cam.x + W > patch.x + patch.w ||
    cam.y + H > patch.y + patch.h ||
    wanted > density
  ) {
    const w = Math.ceil(W) + 514,
      h = Math.ceil(H) + 514;
    // One scale for both directions (see setZoom() in render/canvas.js): the patch shows a little more than w by h.
    const scale = Math.min(wanted, Math.sqrt(3800000 / (w * h)));
    patch = shelf.renew(Math.floor(cam.x) - 256, Math.floor(cam.y) - 256, w, h, scale, current, paintShelf);
    density = wanted;
  }
  backdrop(target, patch, (g) => g.drawImage(patch.canvas, patch.x, patch.y, patch.w, patch.h));
}
// Paints a part of the patch (render/scrolled.js).
function paintShelf(g, left, top, wide, high) {
  const right = left + wide,
    bottom = top + high;
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#112e48';
  const rim = new Path2D();
  const near = chunks.filter((q) => q.x1 > left - 360 && q.x0 < right + 360 && q.y1 > top - 360 && q.y0 < bottom + 360);
  for (const { pts } of near) {
    rim.moveTo(...pts[0]);
    for (const p of pts) rim.lineTo(...p);
  }
  g.fill(water, 'evenodd');
  beach(g, rim, near, left, top, right, bottom);
  oceanColour(left, top, right - left, bottom - top, g);
  g.clip(water, 'evenodd');
  g.globalAlpha = 0.19;
  bands(g, rim, [
    [670, '#193b54'],
    [526, '#164863'],
    [404, '#1c576e'],
    [285, '#21667b'],
    [178, '#237e8c'],
    [104, '#43adae'],
    [50, '#85d7be'],
  ]);
}
// The pieces of coast drawn last. When they change, so do the line along them and the outline of the water that is to be seen.
let nearby = [],
  rim,
  sea = null;
function lookAround() {
  prepare();
  const near = chunks.filter(close);
  if (sea && near.length === nearby.length && near.every((q, i) => q === nearby[i])) return;
  nearby = near;
  rim = new Path2D();
  for (const { pts } of near) for (const [i, [x, y]] of pts.entries()) i ? rim.lineTo(x, y) : rim.moveTo(x, y);
  sea = new Path2D();
  for (const pieces of loops) trace(sea, pieces);
  sea.rect(-1200, -1200, width + 2400, height + 2400);
}
// whole: for the atlas, not only for what is in view.
export function clipOcean(g, whole) {
  if (whole) prepare();
  else lookAround();
  g.clip(whole ? water : sea, 'evenodd');
}
export function drawShore(g) {
  if (!coastline.length) return;
  const t = state.time;
  lookAround();
  const near = nearby;
  if (!near.length && shoal(cam.x + W * 0.5, cam.y + H * 0.5) > 0) return;
  g.save();
  outsideClaw(g, true);
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#112e48';
  if (near.length) {
    shoreBase(g);
    g.clip(sea, 'evenodd');
  } else {
    g.fillRect(cam.x - 30, cam.y - 30, W + 60, H + 60);
    oceanColour();
  }
  seaSchools(g, cam.x, cam.y, W, H, t);
  // The small waves of the open water, on a grid over the view: one path per opacity instead of a stroke each, and
  // none where the land lies (they were drawn there too and cut away by the water's outline).
  const waves = [];
  for (let j = Math.floor(cam.y / 68) - 2; j <= (cam.y + H) / 68 + 1; j++)
    for (let i = Math.floor(cam.x / 128) - 2; i <= (cam.x + W) / 128 + 1; i++) {
      const v = hash2(i, j),
        x = i * 128 + v * 99 + Math.sin(v * 12 + t * 0.8) * 18,
        y = j * 68 + hash2(i, j + 67) * 67;
      if (near.length && shoal(x, y) > 70) continue;
      const dx = 9 + v * 41,
        h = 1.8 + 3 * v,
        level = Math.round((0.14 + 0.13 * Math.sin(t * 1.7 + v * 26)) * 48),
        wave = (waves[level] ??= new Path2D());
      wave.moveTo(x - dx, y + 1);
      wave.bezierCurveTo(x - dx * 0.6, y + h, x - dx * 0.18, y + h, x, y);
      wave.quadraticCurveTo(x + dx * 0.5, y - h * 0.42, x + dx, y + 1);
    }
  g.strokeStyle = '#81cfe6';
  g.lineWidth = 2.7;
  for (let level = 1; level < waves.length; level++)
    if (waves[level]) {
      g.globalAlpha = level / 48;
      g.stroke(waves[level]);
    }
  breakers(g, near, t);
  g.globalAlpha = 1;
  // The broken line of foam that runs along the shore, as a path of its own (no setLineDash: render/dashes.js).
  const foam = new Path2D();
  for (const { pts } of near) dashes(pts, [57, 6, 35, 6, 12, 6, 19, 4], t * 13, foam);
  // It comes in three swells at a time: one stroke as strong as the three over one another.
  let through = 1;
  for (let j = 0; j < 3; j++) {
    const phase = (t * 0.19 + j / 3) % 1;
    g.globalAlpha = Math.sin(Math.PI * phase) * 0.29;
    through *= 1 - g.globalAlpha;
    g.strokeStyle = '#e4fffc41';
    g.lineWidth = 26 + phase * 95;
    g.stroke(rim);
  }
  g.globalAlpha = 1 - through;
  g.lineWidth = 4;
  g.strokeStyle = '#deffff';
  g.stroke(foam);
  g.globalAlpha = 1;
  maritime(near, t);
  g.restore();
}
const stacks = {
  ice: ['#284563', '#5c8da1', '#c3dee2', '#f8f8e8'],
  slate: ['#1a2033', '#464352', '#706a72', '#b3a394'],
  gold: ['#402a3a', '#925444', '#c88752', '#f6d17f'],
  sand: ['#2e4243', '#99734f', '#ddba7a', '#ffe298'],
};
function shape(g, fill, ...xy) {
  g.beginPath();
  for (const p of xy) g.lineTo(...p);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function palm(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(25, -47, 0, -90);
  g.strokeStyle = '#573534';
  g.lineWidth = 13;
  g.stroke();
  g.strokeStyle = '#b27554';
  g.lineWidth = 6;
  g.stroke();
  g.translate(0, -90);
  g.rotate(0.047 * Math.sin(state.time * 2.7 + x));
  for (let i = 0; i < 7; i++) {
    g.rotate(tau / 7);
    shape(g, '#194348', [0, 0], [23, -21], [70, -18], [85, 0], [32, 11]);
    shape(g, i % 2 ? '#38965d' : '#89b354', [0, 0], [24, -19], [67, -14], [80, -5], [32, -3]);
  }
  g.restore();
}
// The outline of each skerry, and the two colours of flecks on it.
const outcrops = new WeakMap();
function outcrop(o) {
  let rock = outcrops.get(o);
  if (rock) return rock;
  rock = { land: new Path2D(), flecks: [new Path2D(), new Path2D()] };
  for (const [x, y] of o.pts) rock.land.lineTo(x, y);
  rock.land.closePath();
  for (let k = 0; k < o.r * 0.47; k++) {
    const x = o.x + o.r * (hash2(o.x, k) * 2 - 1),
      y = o.y + o.r * (hash2(k, o.x) * 2 - 1),
      rx = 7 + hash2(o.y, k) * 25;
    rock.flecks[k % 2].moveTo(x + rx, y);
    rock.flecks[k % 2].ellipse(x, y, rx, 4, 0, 0, tau);
  }
  outcrops.set(o, rock);
  return rock;
}
export function drawSkerry(g, o, map) {
  const [shadow, base, top, lite] = stacks[o.ground],
    { land, flecks } = outcrop(o);
  bands(g, land, [
    [310, '#205b6d'],
    [207, '#328791'],
    [122, '#94d6bd'],
  ]);
  if (!map) bands(g, land, [[129 + 13 * Math.sin(state.time * 1.3 + o.y), '#dcfff796']]);
  g.translate(0, 26);
  g.fillStyle = shadow;
  g.fill(land);
  g.translate(0, -26);
  g.fillStyle = top;
  g.fill(land);
  bands(g, land, [
    [90, shadow],
    [64, base],
    [28, lite],
  ]);
  if (map) return;
  g.save();
  g.clip(land);
  g.fillStyle = base + '84';
  g.fill(flecks[0]);
  g.fillStyle = lite + '60';
  g.fill(flecks[1]);
  g.restore();
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + o.r,
      x = o.x + 0.61 * o.r * Math.cos(a),
      y = o.y + 0.33 * o.r * Math.sin(a);
    if (o.ground === 'sand' && i % 2 === 0) {
      palm(g, x, y, 0.64 + 0.27 * (i % 3));
      continue;
    }
    const h = 29 + hash2(i, o.y) * 65;
    shape(g, shadow, [x - 29, y], [x - 39, y - 16], [x - 7, y - h], [x + 19, y - h * 0.61], [x + 29, y], [x, y + 4]);
    shape(g, base, [x - 30, y - 13], [x - 8, y - h + 5], [x + 12, y - h * 0.6], [x + 22, y - 4]);
    shape(g, lite, [x - 33, y - 14], [x - 9, y - h + 6], [x, y - h * 0.5]);
  }
}
