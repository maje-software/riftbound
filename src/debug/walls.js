// debug.walls: what really blocks on the mountains, drawn over their pictures (the feet of the ranges, the Gloamspine, Mount Hoarfrost).
import { channel, debugOn } from './console.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { terrainZ } from '../world/elevation.js';
import { crags } from '../world/gloam.js';
import { mountainSolids } from '../world/map.js';
import { footBlocks, peakJoints, peaks } from '../world/relief.js';

// Runs once at startup, called by main.js.
export function setupWallsDebug() {
  channel(
    'walls',
    'Draw what blocks walking and shots on the mountains over their pictures (red: a range, filled where its rock blocks; violet: the Gloamspine, yellow: Mount Hoarfrost)',
    { temporary: true },
  );
}
function feet(list, colour) {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour + '30';
  ctx.beginPath();
  for (const p of list) {
    if (p.x + p.r < cam.x || p.x - p.r > cam.x + W || p.y + p.r < cam.y - 300 || p.y - p.r > cam.y + H + 300) continue;
    const y = p.y - terrainZ(p.x, p.y);
    ctx.moveTo(p.x + p.r, y);
    ctx.arc(p.x, y, p.r, 0, 6.283);
  }
  ctx.fill();
  ctx.stroke();
}
// The cells of a range's foot that block. They never change, so each range is sampled once, when it first comes into view.
const rock = new Map();
function cellsOf(p, z) {
  let cells = rock.get(p);
  if (!cells) {
    rock.set(p, (cells = new Path2D()));
    for (let y = p.y - p.r; y < p.y + p.r; y += 12)
      for (let x = p.x - p.r; x < p.x + p.r; x += 12)
        if ((x + 6 - p.x) ** 2 + (y + 6 - p.y) ** 2 < p.r * p.r && footBlocks(p, x + 6, y + 6)) cells.rect(x, y - z, 12, 12);
  }
  return cells;
}
// Called by render/scene.js inside the camera transform, after everything else in the world.
export function drawWalls() {
  if (!debugOn.walls) return;
  ctx.save();
  // A range: the circle of every foot as a thin line, and filled where the rock of its picture stands, which is what blocks.
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#ff424280';
  ctx.fillStyle = '#ff424270';
  ctx.beginPath();
  const shown = [];
  for (const p of peaks) {
    if (p.x + p.r < cam.x || p.x - p.r > cam.x + W || p.y + p.r < cam.y - 300 || p.y - p.r > cam.y + H + 300) continue;
    const z = terrainZ(p.x, p.y);
    ctx.moveTo(p.x + p.r, p.y - z);
    ctx.arc(p.x, p.y - z, p.r, 0, 6.283);
    shown.push(cellsOf(p, z));
  }
  ctx.stroke();
  for (const cells of shown) ctx.fill(cells);
  ctx.lineWidth = 3;
  feet(peakJoints, '#ff4242');
  feet(crags, '#c56bff');
  // Mount Hoarfrost's boxes lie on the hills like everything else: each corner and every 60 units between them is lifted.
  ctx.strokeStyle = '#ffd23c';
  ctx.fillStyle = '#ffd23c30';
  ctx.beginPath();
  for (const b of mountainSolids) {
    if (b.x + b.w < cam.x || b.x > cam.x + W || b.y + b.h < cam.y - 300 || b.y > cam.y + H + 300) continue;
    const corners = [
      [b.x, b.y],
      [b.x + b.w, b.y],
      [b.x + b.w, b.y + b.h],
      [b.x, b.y + b.h],
    ];
    corners.forEach(([x, y], i) => {
      const [x2, y2] = corners[(i + 1) % 4],
        steps = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y) / 60));
      for (let k = 0; k < steps; k++) {
        const px = x + ((x2 - x) * k) / steps,
          py = y + ((y2 - y) * k) / steps;
        ctx[i + k ? 'lineTo' : 'moveTo'](px, py - terrainZ(px, py));
      }
    });
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
