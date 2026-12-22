// Depth submission and view culling for painted mountain chains on the ground and above the clouds.
import { ctx, cam, W, H } from './canvas.js';
import { planRanges } from '../world/ridgePlan.js';
import { hasFace, paintFace, warmFace } from './ridgeArt.js';

import { cutaways, windowAt, maskedFace, groupJoints, drawLedges } from './ridgeDepth.js';
const plans = new WeakMap();
function ranges(runs) {
  let plan = plans.get(runs);
  // Rebuilding a seeded world replaces the runs, but retains the exported array.
  if (!plan || plan.first !== runs[0]) {
    plan = { first: runs[0], groups: groupJoints(runs, planRanges(runs)) };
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
function paintOutcrop(site) {
  site.windows ? maskedFace(ctx, site) : paint(site);
}
export function groundRanges(add, runs, fallback) {
  let r;
  for (let i of ranges(runs))
    if (visible(i, 0)) {
      if (hasFace(i.face))
        ((i.windows = windowAt(i, (r ??= cutaways()))), drawLedges(ctx, i, 0, i.windows), add(i.y, paintOutcrop, i, true));
      else for (let t of i.feet) add(t.y, fallback, t);
    }
}
export function cloudRanges(runs, offset, fallback) {
  let r = ranges(runs).filter((e) => visible(e, offset));
  for (let e of r) hasFace(e.face) && drawLedges(ctx, e, offset);
  for (let e of r)
    if (hasFace(e.face)) (ctx.save(), ctx.translate(0, offset), paint(e), ctx.restore());
    else for (let t of e.feet) fallback(t);
}
