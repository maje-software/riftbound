// One depth-sorted pass for all upright scenery on the ground (trees, wild decor, mountains, Emberwatch's houses…):
// whatever stands lower on the screen (a larger y at its foot) is drawn over what stands behind it, whatever kind it is.
// A source registers once, in its setup…(): depthSource((add) => { for each thing in view: add(footY, paint, thing, lift) }).
// paint(thing) draws it, `lift` higher than the map says: the height of the ground there, from groundLift() or, for something
// that never moves, liftOf(). A painter that raises itself gives none.
// People, creatures and players are drawn after this pass, so they are always on top.
import { canopyLife } from './townsfolk.js';
import { shadowPass } from './sunlight.js';
import { shelfZ } from '../world/scarps.js';
import { ctx, onSurface } from './canvas.js';
import { debugOn } from '../debug/console.js';
import { beginSprites, flushSprites, recorder, replayLater } from './spriteGl.js';
import { landZ } from '../world/landforms.js';
export const groundLift = (x, y) => shelfZ(x, y, landZ(x, y));
const lifts = new WeakMap();
export function liftOf(thing, foot = thing.y) {
  let z = lifts.get(thing);
  if (z === undefined) lifts.set(thing, (z = groundLift(thing.x, foot)));
  return z;
}
const sources = [];
const byFoot = (a, b) => a[0] - b[0] || a[3] - b[3];
// What is to be drawn, sorted by its foot. Both lists and their entries serve every frame: a wide view holds hundreds.
function queue() {
  const items = [], // [footY, paint, thing, order, lift (of the ground under it), batchable]
    list = [];
  let count = 0;
  return {
    size: () => count,
    // batchable: only pictures, see drawBatched().
    add(y, paint, thing, lift = 0, batchable = false) {
      const it = items[count] || (items[count] = [0, null, null, 0, 0, false]);
      it[0] = y;
      it[1] = paint;
      it[2] = thing;
      it[3] = count++; // equal feet keep the order they were added in
      it[4] = lift;
      it[5] = batchable;
    },
    sorted() {
      list.length = count;
      for (let i = 0; i < count; i++) list[i] = items[i];
      return list.sort(byFoot);
    },
    reset() {
      count = 0;
    },
    // Don't hold on to things that were removed.
    release() {
      for (let i = 0; i < count; i++) items[i][1] = items[i][2] = null;
    },
  };
}
const scenery = queue(),
  local = queue();

// fn(add): called every frame while the ground is drawn; add only what is in view.
export function depthSource(fn) {
  sources.push(fn);
}
// How many things the last frame sorted (debug.fps shows it).
export const depthCount = () => scenery.size();
export function drawDepth() {
  scenery.reset();
  for (const fn of sources) fn(scenery.add);
  const list = scenery.sorted();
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
  scenery.release();
}

// EXPERIMENT (debug.glsprites): what is only pictures (trees, wild decor, mountain faces) is recorded and drawn in
// batches on the graphics card; whatever needs the 2D context is drawn there, after the batch before it.
// What such a painter draws besides its pictures (a firefly, a burning tree) comes last, over everything in the pass.
function drawBatched(list) {
  const screen = ctx;
  for (const [, paint, thing, , z, batchable] of list) {
    if (batchable) {
      onSurface(recorder, () => {
        recorder.save();
        try {
          if (z) recorder.translate(0, -z);
          paint(thing);
        } finally {
          recorder.restore();
          recorder.settle();
        }
      });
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
// None of its painters may call it again.
export function drawLocalDepth(fill) {
  local.reset();
  fill(local.add);
  for (const [, paint, thing] of local.sorted()) paint(thing);
  local.release();
}
