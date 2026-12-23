// Depth submission and view culling for painted mountain chains on the ground and above the clouds.
import { ctx, cam, W, H } from './canvas.js';
import { planRanges } from '../world/ridgePlan.js';
import { hasFace, paintFace, warmFace } from './ridgeArt.js';
import { cutaways, drawLedges, groupJoints, paintOpened, windowsIn } from './ridgeDepth.js';
import { liftOf } from './depth.js';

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
const AHEAD = 880; // how far outside the view the picture of a face is asked for
// Whether a face is in view. One that is, or nearly, also gets its picture fetched and painted (ridgeArt.js).
function prepareVisible(site, offset) {
  const dx = site.w * 0.5 + 92;
  // Leave room for a long sunrise shadow beyond an off-screen summit.
  const extent = offset ? dx : dx + site.h * 1.2;
  if (site.x + extent < cam.x - AHEAD || site.x - extent > cam.x + W + AHEAD) return false;
  const tilt = Math.abs(site.slope) * dx;
  const y = site.y + site.toe + offset;
  // Include the highest possible terrain lift as well as the painted crest.
  const bottom = y + tilt + 235 + site.h * 0.4,
    top = y - site.h - tilt - 420;
  if (bottom < cam.y - AHEAD || top >= cam.y + H + AHEAD) return false;
  if (!hasFace(site.face)) warmFace(site.face);
  return site.x + extent >= cam.x && site.x - extent <= cam.x + W && bottom >= cam.y && top < cam.y + H;
}
function paint(site, g = ctx) {
  paintFace(g, site.face, site.x, site.y + site.toe, site.w, site.h, site.flip, site.slope);
}
// site.windows: written by groundRanges() for the frame that is being drawn.
function paintOutcrop(site) {
  if (site.windows) paintOpened(ctx, site.windows, (g) => paint(site, g));
  else paint(site);
}
// fallback(foot): draws one foot of a range whose picture is not there yet.
export function groundRanges(add, runs, fallback) {
  let actors;
  for (const site of ranges(runs)) {
    if (!prepareVisible(site, 0)) continue;
    if (!hasFace(site.face)) {
      for (const foot of site.feet) add(foot.y, fallback, foot, liftOf(foot));
      continue;
    }
    actors ??= cutaways();
    site.windows = windowsIn(site, actors);
    drawLedges(ctx, site, 0, site.windows);
    add(site.y, paintOutcrop, site, liftOf(site), !site.windows);
  }
}
export function cloudRanges(runs, offset, fallback) {
  const seen = ranges(runs).filter((site) => prepareVisible(site, offset));
  for (const site of seen) if (hasFace(site.face)) drawLedges(ctx, site, offset);
  for (const site of seen)
    if (hasFace(site.face)) {
      ctx.save();
      ctx.translate(0, offset);
      paint(site);
      ctx.restore();
    } else for (const foot of site.feet) fallback(foot);
}
