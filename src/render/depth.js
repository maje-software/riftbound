// One depth-sorted pass for all upright scenery on the ground (trees, wild decor, mountains, Emberwatch's houses…):
import { canopyLife } from './townsfolk.js';
import { shadowPass } from './sunlight.js';
import { shelfZ } from '../world/scarps.js';
// whatever stands lower on the screen (a larger y at its foot) is drawn over what stands behind it, whatever kind it is.
// A source registers once, in its setup…(): depthSource((add) => { for each thing in view: add(footY, paint, thing) }).
// paint(thing) draws it. People, creatures and players are drawn after this pass, so they are always on top.
import { ctx, paintOn } from './canvas.js';
import { debugOn } from '../debug/console.js';
import { beginSprites, flushSprites, recorder, replayLater } from './spriteGl.js';
import { landZ } from '../world/landforms.js';
const sources = [];
const items = []; // [footY, paint, thing, order] reused every frame
let count = 0;
function add(y, paint, thing) {
  const it = items[count] || (items[count] = [0, null, null, 0]);
  it[0] = y;
  it[1] = paint;
  it[2] = thing;
  it[3] = count++; // equal feet keep the order they were added in
}
const byFoot = (a, b) => a[0] - b[0] || a[3] - b[3];

// fn(add): called every frame while the ground is drawn; add only what is in view.
export function depthSource(fn) {
  sources.push(fn);
}
// How many things the last frame sorted (debug.fps shows it).
export const depthCount = () => count;
export function drawDepth() {
  count = 0;
  for (const fn of sources) fn(add);
  const list = items.slice(0, count).sort(byFoot);
  for (const item of list) {
    const x = item[2]?.x,
      y = item[0];
    item[4] = Number.isFinite(x) ? shelfZ(x, y, landZ(x, y)) : 0;
  }
  shadowPass(list);
  if (debugOn.glsprites && beginSprites(ctx)) drawBatched(list);
  else
    for (const [, paint, thing, , z] of list) {
      ctx.save();
      if (z) ctx.translate(0, -z);
      paint(thing);
      ctx.restore();
    }
  canopyLife(list);
  for (let i = 0; i < count; i++) items[i][2] = null; // don't hold on to things that were removed
}

// EXPERIMENT (debug.glsprites): what is only pictures (trees, wild decor, mountain faces) is recorded and drawn in
// batches on the graphics card; whatever needs the 2D context is drawn there, after the batch before it.
// What such a painter draws besides its pictures (a firefly, a burning tree) comes last, over everything in the pass.
const PICTURES = new Set(['drawScenery', 'drawDecor', 'paintOutcrop']);
function drawBatched(list) {
  const screen = ctx;
  for (const [, paint, thing, , z] of list) {
    if (PICTURES.has(paint.name)) {
      try {
        paintOn(recorder, () => {
          recorder.save();
          if (z) recorder.translate(0, -z);
          paint(thing);
          recorder.restore();
        });
      } catch {
        // more pictures than one batch holds, or an empty one: left out for this frame
      }
      recorder.settle();
      continue;
    }
    flushSprites(screen);
    ctx.save();
    if (z) ctx.translate(0, -z);
    paint(thing);
    ctx.restore();
  }
  flushSprites(screen);
  replayLater(screen);
}

// A separate local pass lets multi-level surfaces occlude people here without changing the old world's paint order.
export function drawLocalDepth(queue) {
  const list = [];
  queue((y, paint, thing) => list.push([y, paint, thing, list.length]));
  list.sort(byFoot);
  for (const [, paint, thing] of list) paint(thing);
}
