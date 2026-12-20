// Depth submission and view culling for painted mountain chains on the ground and above the clouds.
import { ctx, cam, W, H } from './canvas.js';
import { planRanges } from './ridgePlan.js';
import { hasFace, paintFace, warmFace } from './ridgeArt.js';

const plans = new WeakMap();
function ranges(runs) {
  let plan = plans.get(runs);
  // Rebuilding a seeded world replaces the runs, but retains the exported array.
  if (!plan || plan.first !== runs[0]) {
    plan = { first: runs[0], groups: planRanges(runs) };
    plans.set(runs, plan);
  }
  return plan.groups;
}
function visible(p, offset) {
  const dx = p.w * 0.5 + 92;
  // Leave room for a long sunrise shadow beyond an off-screen summit.
  const extent = offset ? dx : dx + p.h * 1.2;
  const margin = 880;
  if (p.x + extent < cam.x - margin || p.x - extent > cam.x + W + margin) return false;
  const tilt = Math.abs(p.slope) * dx;
  const y = p.y + p.toe + offset;
  // Include the highest possible terrain lift as well as the painted crest.
  const bottom = y + tilt + 235 + p.h * 0.4,
    top = y - p.h - tilt - 420;
  if (bottom < cam.y - margin || top >= cam.y + H + margin) return false;
  if (!hasFace(p.face)) warmFace(p.face);
  return p.x + extent >= cam.x && p.x - extent <= cam.x + W && bottom >= cam.y && top < cam.y + H;
}
function paint(p) {
  paintFace(ctx, p.face, p.x, p.y + p.toe, p.w, p.h, p.flip, p.slope);
}
export function groundRanges(add, runs, fallback) {
  for (const p of ranges(runs)) {
    if (!visible(p, 0)) continue;
    if (hasFace(p.face)) add(p.y, paint, p);
    else for (const foot of p.feet) add(foot.y, fallback, foot);
  }
}
export function cloudRanges(runs, offset, fallback) {
  for (const p of ranges(runs)) {
    if (!visible(p, offset)) continue;
    if (!hasFace(p.face)) {
      for (const foot of p.feet) fallback(foot);
      continue;
    }
    ctx.save();
    ctx.translate(0, offset);
    paint(p);
    ctx.restore();
  }
}
