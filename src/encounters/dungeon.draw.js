// The Verdant Covenant: scene, enemies, portal.
import { heightOf } from '../combat/altitude.js';
import { state } from '../core/state.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { H, W, ctx, inView } from '../render/canvas.js';
import { openView } from '../render/effects.js';
import { eruption } from '../render/groveSpells.js';
import { projectLandscape } from '../render/hills.js';
import { groveFloor, groveLandmarks, setGroves } from './covenant.draw.js';
import { dungeon, dungeonRooms, dungeonStart } from './dungeon.js';

function drawPortal(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#061d14';
  ctx.beginPath();
  ctx.ellipse(0, 8, 47, 24, 0, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = '#7edbb0';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * 6.283) / 8 + state.time * 0.2;
    ctx.strokeStyle = '#39563b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 47, Math.sin(a) * 23);
    ctx.quadraticCurveTo(Math.cos(a) * 55, -25, Math.cos(a) * 26, -72 + Math.sin(a) * 9);
    ctx.stroke();
  }
  ctx.fillStyle = '#b8f5a2';
  ctx.globalAlpha = 0.6 + 0.2 * Math.sin(state.time * 3);
  ctx.beginPath();
  ctx.ellipse(0, -29, 22, 40, 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = 'bold 11px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('RETURN PORTAL', 0, 40);
  ctx.restore();
}
export function drawDungeonScene() {
  ctx.fillStyle = '#091913';
  ctx.fillRect(0, 0, W, H);
  openView(ctx);
  groveFloor();
  for (const h of dungeon.hazards) eruption(h);
  projectLandscape();
  groveLandmarks();
  for (const p of [dungeonStart, ...(dungeon.mode === 'complete' ? [dungeonRooms[2]] : [])])
    if (inView(p.x, p.y, 220)) drawPortal(p.x, p.y - heightOf(p));
  drawCombat(inView);
  drawParty();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#c9eeb0';
  for (let i = 0; i < 65; i++) {
    const x = (i * 163 + state.time * (8 + (i % 6))) % W,
      y = (i * 239 + Math.sin(state.time + i) * 25) % H;
    ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(state.time * 2 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}
export function setupDungeonDraw() {
  setGroves();
}
