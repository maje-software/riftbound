// The Verdant Covenant: scene, enemies, portal.
import { vaultDoor } from '../render/vaultDoors.js';
import { heightOf } from '../combat/altitude.js';
import { projectLandscape } from '../render/hills.js';
import { clamp } from '../core/math.js';
import { damageNumbers, enemyShots, localSlot, particles, pickups, player, projectiles, state } from '../core/state.js';
import { dungeon, dungeonInside, dungeonRooms, dungeonStart } from './dungeon.js';
import { lootItems } from '../items/loot.js';
import { drawAbilityFx, drawAfflictions, drawMinions, drawZones } from '../render/abilities.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { drawParty } from '../render/actors.js';
import { drawClassShot, originPoly } from '../render/players.js';
import { enemies } from '../world/map.js';
import { groveFloor, groveLandmarks, setGroves } from './covenant.draw.js';
import { drawNatureMob } from './wardens.draw.js';

export function drawPortal(x, y, exit = false) {
  if (vaultDoor(ctx, 'verdant', x, y, state.time)) {
    ctx.save();
    ctx.font = 'bold 11px Georgia';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c6efba';
    ctx.fillText(exit ? 'RETURN PORTAL' : 'THE VERDANT COVENANT', x, y + 40);
    ctx.restore();
    return;
  }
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
  ctx.fillText(exit ? 'RETURN PORTAL' : 'THE VERDANT COVENANT', 0, 40);
  ctx.restore();
}
export function drawDungeonScene() {
  ctx.fillStyle = '#091913';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  groveFloor();
  for (const h of dungeon.hazards) {
    const q = clamp(h.age / 1.15, 0, 1);
    ctx.fillStyle = h.hit ? '#b8e59599' : '#63a05d55';
    ctx.strokeStyle = h.kind === 'storm' ? '#9ce5ff' : '#e5e9a1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * q, 0, 6.283);
    ctx.stroke();
    if (h.hit)
      for (let k = 0; k < 8; k++) {
        const a = k * 0.785;
        originPoly(
          [
            [h.x + Math.cos(a) * h.r * 0.6, h.y + Math.sin(a) * h.r * 0.6],
            [h.x + Math.cos(a) * h.r * 0.8, h.y + Math.sin(a) * h.r * 0.8 - 25],
            [h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r],
          ],
          '#b8cf7d',
        );
      }
  }
  projectLandscape();
  groveLandmarks();
  for (const p of [dungeonStart, ...(dungeon.mode === 'complete' ? [dungeonRooms[2]] : [])]) {
    if (Math.abs(p.x - player.x) < W && Math.abs(p.y - player.y) < H) drawPortal(p.x, p.y - heightOf(p), true);
  }
  for (const e of enemies)
    if (e.dungeonMob && e.hp > 0 && Math.abs(e.x - player.x) < W + 300 && Math.abs(e.y - player.y) < H + 300) {
      ctx.save();
      ctx.translate(0, -heightOf(e));
      drawNatureMob(e);
      drawAfflictions(e);
      ctx.restore();
    }
  // Use the same animation layers as outdoor combat, including both sworn companions and Blood Eclipse.
  drawParty(false, dungeonInside);
  drawZones(dungeonInside);
  drawMinions(dungeonInside);
  drawAbilityFx(dungeonInside);
  for (const p of projectiles) if (dungeonInside(p.x, p.y)) drawClassShot(p);
  for (const p of enemyShots)
    if (dungeonInside(p.x, p.y)) {
      ctx.fillStyle = p.natureShot ? '#b1e6a1' : '#d7c9e8';
      ctx.beginPath();
      ctx.arc(p.x, p.y - heightOf(p), p.r, 0, 6.283);
      ctx.fill();
    }
  for (const it of pickups)
    if (dungeonInside(it.x, it.y) && it.pid === localSlot.id) {
      ctx.fillStyle = lootItems[it.type]?.color || '#e3cb88';
      ctx.beginPath();
      ctx.arc(it.x, it.y - heightOf(it), 6, 0, 6.283);
      ctx.fill();
    }
  for (const p of particles) {
    if (!dungeonInside(p.x, p.y)) continue;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y - heightOf(p), p.r, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const n of damageNumbers) {
    if (!dungeonInside(n.x, n.y)) continue;
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = n.color || '#ffdb98';
    ctx.globalAlpha = clamp(n.life / n.max, 0, 1);
    ctx.fillText(n.text, n.x, n.y - heightOf(n));
    ctx.globalAlpha = 1;
  }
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
