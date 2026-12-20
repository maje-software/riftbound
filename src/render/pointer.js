// Store the real pointer in CSS pixels. Every rendered frame has its own interpolated camera and zoom.
import { pickGround } from '../core/projection.js';
import { player, state } from '../core/state.js';
import { canvas, ctx, zoom, cam } from './canvas.js';

export const pointer = { x: 0, y: 0, inside: false };
export const drawnAim = { x: 0, y: 0, known: false };
export function trackPointer(e) {
  if (e.pointerType === 'touch') return leavePointer();
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.inside = true;
}
export function leavePointer() {
  pointer.inside = drawnAim.known = false;
  canvas.style.cursor = '';
}
export function locatePointer() {
  // Never write this sample into a player's input. A remote cast may still be using that slot.
  drawnAim.known = pointer.inside && state.started && !state.dead && !state.won && !state.talentsPaused && !state.shopOpen;
  if (!drawnAim.known) {
    if (canvas.style.cursor) canvas.style.cursor = '';
    return;
  }
  const x = pointer.x / zoom + cam.x,
    y = pointer.y / zoom + cam.y;
  Object.assign(drawnAim, pickGround(x, y, player));
  drawnAim.planeY = y;
}

// The reticle and its immediate background are presented in the same frame, even on
// browsers that use a separate hardware cursor plane during accelerated canvas blits.
export function drawReticle(target) {
  if (!drawnAim.known) return;
  if (canvas.style.cursor !== 'none') canvas.style.cursor = 'none';
  ctx.save();
  ctx.translate(pointer.x, pointer.y);
  ctx.lineCap = 'round';
  const accent = target ? '#ffbe7b' : '#fff3cb';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.moveTo(6, 0);
    ctx.lineTo(11, 0);
    ctx.moveTo(7, 2.7);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(7, -2.7);
    ctx.rotate(Math.PI / 2);
  }
  ctx.strokeStyle = '#0e1019';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.45;
  ctx.stroke();
  ctx.fillStyle = '#151623';
  ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
  ctx.fillStyle = target ? '#ff7560' : '#fff6d1';
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
