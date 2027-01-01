// Store the real pointer in CSS pixels. Every rendered frame has its own interpolated camera and zoom.
import { pickGround } from '../core/projection.js';
import { input, player, state } from '../core/state.js';
import { canvas, liveCanvas, zoom, cam } from './canvas.js';

// Keep the reticle above the HUD without intercepting clicks on the portrait or action bar.
const reticle = liveCanvas(76, 76);
const ctx = reticle.getContext('2d');
reticle.setAttribute('aria-hidden', 'true');
reticle.style.cssText = 'position:fixed;left:-19px;top:-19px;width:38px;height:38px;pointer-events:none;z-index:10000';
reticle.hidden = true;
document.body.append(reticle);
let hostile,
  lastBeat = 0;
const attack = document.querySelector('#mobile [data-key="j"]');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let pressed = false,
  contact = null,
  padMark = '';
// This is a receipt from the simulation. A draw, a whiff and another player's hit give no mark.
// Combine both daggers or a row of cleave targets into one impression, keeping the strongest hit.
export function confirmHit(n) {
  const rank = n.fallen ? 3 : n.crit ? 2 : 1;
  if (contact && state.time - contact.at < 0.09 && player.tp === contact.tp) {
    contact.rank = Math.max(rank, contact.rank);
    return;
  }
  contact = { at: state.time, rank, tp: player.tp };
}
function updateContact() {
  if (
    contact &&
    (player.tp !== contact.tp ||
      state.dead ||
      state.shopOpen ||
      state.talentsPaused ||
      state.time < contact.at ||
      state.time - contact.at > 0.18)
  )
    contact = null;
  const mark = contact ? ['', 'hit', 'critical', 'finish'][contact.rank] : '';
  if (attack && padMark !== mark) {
    padMark = mark;
    if (mark) attack.dataset.contact = mark;
    else delete attack.dataset.contact;
  }
  const down = !!input.holdAttack && state.started && !state.dead;
  if (attack && pressed !== down) {
    pressed = down;
    attack.classList.toggle('pressed', down);
  }
}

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
  reticle.hidden = true;
  canvas.style.cursor = '';
}
export function locatePointer() {
  updateContact();
  // Never write this sample into a player's input. A remote cast may still be using that slot.
  drawnAim.known = pointer.inside && state.started && !state.dead && !state.talentsPaused && !state.shopOpen;
  if (!drawnAim.known) {
    reticle.hidden = true;
    if (canvas.style.cursor) canvas.style.cursor = '';
    return;
  }
  const x = pointer.x / zoom + cam.x,
    y = pointer.y / zoom + cam.y;
  Object.assign(drawnAim, pickGround(x, y, player));
  drawnAim.planeY = y;
}

export function drawReticle(target) {
  if (!drawnAim.known) return;
  if (canvas.style.cursor !== 'none') canvas.style.cursor = 'none';
  reticle.style.transform = `translate(${pointer.x}px,${pointer.y}px)`;
  reticle.hidden = false;
  const phase = contact && !still.matches ? Math.min(9, Math.floor((state.time - contact.at) * 56)) : 0;
  const beat = contact ? contact.rank * 10 + phase : 0;
  if (hostile === !!target && lastBeat === beat) return;
  hostile = !!target;
  lastBeat = beat;
  ctx.clearRect(0, 0, 76, 76);
  ctx.save();
  ctx.scale(2, 2);
  ctx.translate(19, 19);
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
  if (contact) {
    // Four corner cuts leave the centre and the target's warning colour visible.
    const u = phase / 10,
      rank = contact.rank,
      inside = 5 + u * 6,
      tip = 12 + rank * 1.7 + u * 2;
    ctx.rotate(Math.PI / 4);
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 1 - u * u;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(inside, 0);
      ctx.lineTo(inside + 4, -1.1 - rank * 0.35);
      ctx.lineTo(tip, 0);
      ctx.lineTo(inside + 4, 1.1 + rank * 0.35);
      ctx.closePath();
      ctx.rotate(Math.PI / 2);
    }
    ctx.strokeStyle = '#140e1a';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = rank === 3 ? '#ff825f' : rank === 2 ? '#ffda50' : '#fffbe9';
    ctx.fill();
  }
  ctx.restore();
}
