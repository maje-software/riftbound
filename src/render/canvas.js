// Canvas, context, viewport size, camera; and where every other canvas comes from (stillCanvas, liveCanvas).

export const canvas = document.getElementById('game');
const display = canvas.getContext('2d', { alpha: false });
export let ctx = display;
// Paint the landscape with extra southern overscan. The overlay and actors stay at native resolution.
let originalHeight;
export function beginGround(target, extra) {
  originalHeight = H;
  H += extra;
  ctx = target;
}
export function finishGround() {
  if (ctx === display) return;
  ctx = display;
  H = originalHeight;
}
// Draw on another canvas for a moment with everything that draws on `ctx` (a picture made once from shapes). The world's
// own context comes back even if a painter fails.
export function onSurface(target, paint) {
  const was = ctx;
  ctx = target;
  try {
    paint();
  } finally {
    ctx = was;
  }
}
export let W = innerWidth,
  H = innerHeight,
  renderQuality = 1,
  zoom = 1;
let DPR = 1;
// Resizing empties the canvas. The next frame has to paint it, also behind a menu that lets the field shine through.
export let blank = true;
export const showsField = () => (blank = false);
export function resize() {
  blank = true;
  // Auto paints at most about 1080p worth of pixels (more costs every frame on laptops with 125–150 % scaling).
  // High also supports 4K / Retina, with a bounded backing store.
  const budget = ultra ? 8400000 : 2100000;
  DPR = Math.min(devicePixelRatio || 1, ultra ? 2 : 1.25, Math.sqrt(budget / (innerWidth * innerHeight))) * renderQuality;
  canvas.width = Math.max(1, Math.round(innerWidth * DPR));
  canvas.height = Math.max(1, Math.round(innerHeight * DPR));
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  setZoom(zoom);
}
// W and H are how much of the world is visible: more than the screen when zoomed out (flying high).
export function setZoom(z) {
  zoom = z;
  W = innerWidth / z;
  H = innerHeight / z;
  // One scale for both directions, canvas.width / W everywhere (the last row of pixels may show half a pixel more or less
  // of the world). The canvas is a whole number of pixels wide and high, so its width and height rarely scale by exactly
  // the same factor, and under a transform that is wider than it is tall, even by that rounding, Firefox draws no outline
  // with the graphics card: every stroke of every person was painted by the processor at any quality below full.
  const s = canvas.width / W;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low';
}
let ultra = false;
export function applyResolution(preset) {
  ultra = preset === 'high';
  setRenderQuality(preset === 'low' ? 0.6 : 1);
  resize();
}
export let cam = { x: 0, y: 0 };
// Whether something that reaches r to the sides of (x, y) and h up and down can be seen, in the coordinates of the world.
export const inView = (x, y, r = 100, h = r) => x + r >= cam.x && x - r <= cam.x + W && y + h >= cam.y && y - h <= cam.y + H;
export function setRenderQuality(v) {
  return (renderQuality = v);
}

// Runs once at startup, called by main.js.
export function setupCanvas() {
  addEventListener('resize', resize);
  resize();
}

// ---- Where every other canvas comes from -----------------------------------------------------------------------------------------
// Firefox (Gecko) paints a canvas with the graphics card only while it has one of 200 places for it, first come, first served.
// The game keeps several hundred sprites and paints them first: they took every place, and the canvases painted each frame
// (the screen, the ground under it) were left to the processor, at half the frame rate. So in Firefox, and only there:
//  · a still canvas asks for no place (willReadFrequently);
//  · a live canvas draws a still one from an ImageBitmap copy, made once the still one has stopped changing. A canvas painted
//    by the processor is sent to the graphics card whole on every drawImage; a bitmap is sent once and kept there;
//  · a live canvas gets frames that cost nothing (vouch): 400 for every new surface, four more after each frame the game
//    paints. Firefox takes a canvas off the graphics card for good, with no way back, once 30 % of its frames so far met
//    mostly new shapes and pictures, as the first frames of the game do, and any frame in a crowd.
// In other browsers both kinds are plain canvases and none of this runs.
// Two more rules hold for all drawing, as Firefox draws a stroke with the graphics card only if it is solid, of one colour,
// and under a transform that scales both directions alike: the game's scale is one number (setZoom), and what is drawn each
// frame has no dashed stroke (render/dashes.js) and no stroke with a gradient or a pattern (fill the shape instead).
const GECKO = /\bGecko\/\d/.test(navigator.userAgent);
const P = CanvasRenderingContext2D.prototype;
const SIZE = ['width', 'height'].map((k) => [k, Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k)]);
// Runs `changed(canvas)` whenever the canvas gets another size (which also empties it).
const onResize = (c, changed, before) => {
  for (const [k, d] of SIZE)
    Object.defineProperty(c, k, {
      configurable: true,
      enumerable: true,
      get: d.get,
      set(v) {
        if (before) changed(this);
        d.set.call(this, v);
        if (!before) changed(this);
      },
    });
};

// A canvas that is painted once, or now and then, and otherwise only drawn from: a sprite, a texture, a mask, a small buffer.
// Never use document.createElement('canvas') (tests/structure.mjs forbids it): in Firefox that canvas takes a place.
export function stillCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  if (GECKO) c.getContext('2d', { willReadFrequently: true });
  return c;
}
// A canvas for a WebGL context (render/drapeGl.js): it must not have a 2D context, which the other two may be given here.
export function glCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
// A canvas as large as the screen that is painted while playing and drawn onto the screen: the landscape, the ground under
// it. `attributes` are those of its 2D context, which exists from here on (canvas.getContext('2d') returns it).
export function liveCanvas(w, h, attributes) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.live = true; // painted again while playing: render/spriteGl.js keeps no copy of it
  const g = c.getContext('2d', attributes);
  if (GECKO) tend(c, g);
  return c;
}
// The 2D context of a canvas on the page that shows still canvases as large as itself (the maps): in Firefox painted by the
// processor like them, as a mask that changes while walking would otherwise be sent to the graphics card again and again.
export const stillContext = (c) => c.getContext('2d', GECKO ? { willReadFrequently: true } : undefined);

// For debug.canvas: draws straight from a still canvas (each one sends it to the graphics card) and the copies made.
export const stills = { raw: 0, copies: 0 };
function tend(c, g) {
  c.still = false; // never copied: it is on the graphics card itself
  g.drawImage = drawStill;
  onResize(c, vouch);
  vouch(c);
}
// drawImage of a live canvas: a still canvas is drawn from its copy.
function drawStill(s, a, b, c, d, e, f, g, h) {
  if (!this.painted) {
    this.painted = true; // until the next good frame, which comes after this task
    vouch(this.canvas, BEATS);
  }
  const copy = s.still;
  if (copy) s = copy;
  else if (copy !== false) {
    notice(s);
    stills.raw++;
  }
  const n = arguments.length; // the method on the prototype is looked up each time: debug.canvas wraps it while it is on
  return n === 3
    ? P.drawImage.call(this, s, a, b)
    : n === 5
      ? P.drawImage.call(this, s, a, b, c, d)
      : P.drawImage.call(this, s, a, b, c, d, e, f, g, h);
}
const QUIET = 120; // ms without a stroke before a canvas that was painted again is copied again
function notice(s) {
  if (s.still === undefined) {
    // The first time it is drawn: from now on its strokes are seen, so a copy can never show an older picture.
    const g = s instanceof HTMLCanvasElement && !s.isConnected && s.width && s.height ? s.getContext('2d') : null;
    if (!g) return void (s.still = false); // an image, a bitmap, a canvas on the page
    s.still = null;
    s.stillStamp = s.stillSeen = 0;
    s.stillSince = -Infinity;
    for (const m of PAINTS) if (P[m]) g[m] = painted[m];
    onResize(s, stale, true);
    return;
  }
  if (s.stillBusy) return;
  if (s.stillSeen !== s.stillStamp) {
    s.stillSeen = s.stillStamp;
    s.stillSince = performance.now();
  } else if (performance.now() - s.stillSince >= QUIET && s.width && s.height) {
    s.stillBusy = true;
    stills.copies++;
    const stamp = s.stillStamp;
    createImageBitmap(s).then(
      (copy) => {
        s.stillBusy = false;
        if (s.stillStamp === stamp) s.still = copy;
        else copy.close();
      },
      () => (s.still = false),
    );
  }
}
// A stroke on a still canvas that has been drawn from: its copy is out of date.
function stale(c) {
  c.stillStamp++;
  if (c.still) {
    c.still.close();
    c.still = null;
  }
}
const PAINTS = [
  'fill',
  'stroke',
  'fillRect',
  'strokeRect',
  'clearRect',
  'fillText',
  'strokeText',
  'drawImage',
  'putImageData',
  'reset',
];
const painted = Object.fromEntries(
  PAINTS.map((m) => [
    m,
    function () {
      stale(this.canvas);
      return P[m].apply(this, arguments);
    },
  ]),
);
// Good frames: tasks with one draw each that touches no pixel. To Firefox each is a frame of the canvas that went well.
// With four after every frame the game paints, at most one frame in five can fail, whatever is drawn.
const VOUCH = 400, // for a new surface, whose first frames meet nothing but new shapes
  BEATS = 4;
const { save, restore, setTransform, fillRect } = P; // as they are now: debug.canvas does not count these
const owed = new Map(); // live canvas -> good frames still to add
let knock = null, // the port that asks for the next one
  knocking = false;
function vouch(c, frames = VOUCH) {
  owed.set(c, Math.min(VOUCH, (owed.get(c) || 0) + frames));
  if (knocking) return;
  if (!knock) {
    const channel = new MessageChannel();
    channel.port1.onmessage = goodFrame;
    knock = channel.port2;
  }
  knocking = true;
  knock.postMessage(0);
}
function goodFrame() {
  for (const [c, left] of owed) {
    const g = c.getContext('2d');
    g.painted = false;
    save.call(g);
    setTransform.call(g, 1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    fillRect.call(g, -9999, -9999, 1, 1);
    restore.call(g);
    if (left > 1) owed.set(c, left - 1);
    else owed.delete(c);
  }
  if (owed.size) knock.postMessage(0);
  else knocking = false;
}
if (GECKO) tend(canvas, display);
