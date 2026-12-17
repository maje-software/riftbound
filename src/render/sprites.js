// Baking drawings into sprites (trees, scenery, landmarks) without ever cutting off their edges.
import { ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';

// Everything is painted on one roomy canvas, then copied into a sprite trimmed to what was really painted.
const WIDTH = 720,
  HEIGHT = 640,
  FOOT_X = 360, // where the drawing's (0, 0), the foot of a tree, is on that canvas
  FOOT_Y = 520;
let paper = null;
export let cutSprites = 0; // drawings that reached the edge of the canvas: must stay 0 (checked by the tests)

// Start a drawing: paint around (0, 0) on the returned context, then call finishSprite().
export function startSprite() {
  if (!paper) {
    const c = terrainCanvas(WIDTH, HEIGHT);
    paper = c.getContext('2d', { willReadFrequently: true });
  }
  paper.reset();
  paper.translate(FOOT_X, FOOT_Y);
  return paper;
}
export function finishSprite() {
  const px = new Uint32Array(paper.getImageData(0, 0, WIDTH, HEIGHT).data.buffer),
    rowUsed = (y) => {
      for (let i = y * WIDTH, end = i + WIDTH; i < end; i++) if (px[i] >>> 24) return true;
      return false;
    },
    columnUsed = (x, from, to) => {
      for (let i = from * WIDTH + x, end = to * WIDTH + x; i <= end; i += WIDTH) if (px[i] >>> 24) return true;
      return false;
    };
  let top = 0,
    bottom = HEIGHT - 1,
    left = 0,
    right = WIDTH - 1;
  while (top < bottom && !rowUsed(top)) top++;
  while (bottom > top && !rowUsed(bottom)) bottom--;
  while (left < right && !columnUsed(left, top, bottom)) left++;
  while (right > left && !columnUsed(right, top, bottom)) right--;
  if (!top || !left || bottom === HEIGHT - 1 || right === WIDTH - 1) cutSprites++;
  // One empty pixel all around keeps the edges soft when the sprite is drawn larger.
  const w = right - left + 3,
    h = bottom - top + 3,
    sprite = terrainCanvas(w, h);
  sprite.getContext('2d').drawImage(paper.canvas, 1 - left, 1 - top);
  return Object.assign(sprite, { footX: FOOT_X - left + 1, footY: FOOT_Y - top + 1, w, h });
}
// A changed copy of a sprite: paint(context, w, h) starts with an empty canvas of `size` times the original's size.
export function spriteFrom(sprite, paint, size = 1) {
  const c = terrainCanvas(Math.ceil(sprite.w * size), Math.ceil(sprite.h * size));
  paint(c.getContext('2d'), c.width, c.height);
  return Object.assign(c, { footX: sprite.footX, footY: sprite.footY, w: sprite.w, h: sprite.h });
}
// Draw a sprite with its foot at (x, y).
export function drawSprite(sprite, x, y, scale = 1) {
  ctx.drawImage(sprite, x - sprite.footX * scale, y - sprite.footY * scale, sprite.w * scale, sprite.h * scale);
}
