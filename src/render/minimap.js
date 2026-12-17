// The small map in the corner and the dark edges of the screen. Same size however far the camera is zoomed out.
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { localSlot, player, slots } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { dungeonInside } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { ctx, zoom } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { weather } from './weather.js';
import { groundY } from '../world/layers.js';
import { enemies, shards, shrine, traders } from '../world/map.js';
import { rivers } from '../world/rivers.js';

let vignetteCache = null;
export function drawMinimap() {
  const W = innerWidth,
    H = innerHeight;
  ctx.save();
  ctx.scale(1 / zoom, 1 / zoom);
  const mw = 130,
    mh = 94,
    mx = W - mw - 20,
    my = H - mh - 18;
  ctx.fillStyle = worldBloodAmount() > 0 ? '#310b18dd' : '#07131dcc';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = worldBloodAmount() > 0 ? '#c94b6088' : '#92c6bd88';
  ctx.strokeRect(mx, my, mw, mh);
  const dot = (x, y, c, r = 3) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(mx + (x / OVERWORLD_WIDTH) * mw, my + (groundY(y) / world.h) * mh, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const f of fights()) for (const mark of f.marks?.() || []) dot(...mark);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = worldBloodAmount() > 0 ? '#a3304a' : '#5aa3bd';
  for (const { course } of rivers) {
    ctx.beginPath();
    for (const [x, y] of course) ctx.lineTo(mx + clamp(x / OVERWORLD_WIDTH, 0, 1) * mw, my + clamp(y / world.h, 0, 1) * mh);
    ctx.stroke();
  }
  for (const t of traders) dot(t.x, t.y, '#e5b962', 3);
  for (const s of slots)
    if (s !== localSlot && !s.sim.dead) if (!dungeonInside(s.avatar.x, s.avatar.y)) dot(s.avatar.x, s.avatar.y, s.color, 3);
  dot(player.x, player.y, '#ffffff', 3);
  dot(shrine.x, shrine.y, '#ffe18a', 3);
  shards.filter((s) => !s.got).forEach((s) => dot(s.x, s.y, '#6ffff0', 3));
  for (const e of enemies) if (e.kind === 'dogmonkey' && e.hp > 0) dot(e.x, e.y, '#ff426b', 2);
  // Cached gradient (rebuild only after viewport resize).
  if (!vignetteCache || vignetteCache.w !== W || vignetteCache.h !== H) {
    const c = terrainCanvas(384, Math.max(1, Math.round((384 * H) / W))),
      g = c.getContext('2d'),
      w = c.width,
      h = c.height,
      gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
    gr.addColorStop(0, '#0000');
    gr.addColorStop(1, '#02080c99');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    vignetteCache = { w: W, h: H, c };
  }
  ctx.globalAlpha = 1 - weather.sun * 0.6; // brighter edges in the sun
  ctx.drawImage(vignetteCache.c, 0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.restore();
}
