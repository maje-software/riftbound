// A player in the air: shadow on the ground, and the camera that zooms out with the height.
import {liftOf,FALL_TIME} from '../world/air.js';
import { frontSettings } from '../ui/frontierPanel.js';
// Draws the current player with paint(), lifted to its height.
import { pocketAt } from '../core/constants.js';
import { wreck } from '../world/tide.js';
import { input, player, state } from '../core/state.js';
import { ctx, setZoom, zoom } from './canvas.js';
import { layerOf } from '../world/layers.js';

export function drawInFlight(paint) {
  if (player.fallT) {
    const phase = Math.min(1,player.fallT/FALL_TIME), {x,y}=player;
    if(phase===1)return;
    ctx.save();
    ctx.beginPath();ctx.ellipse(x,y-41,82,109,0,0,Math.PI*2);ctx.clip();
    ctx.translate(x, y-liftOf(player));
    ctx.rotate(phase*0.57*Math.sin(x));
    ctx.scale(1-phase*0.83,1-phase*0.83);
    ctx.translate(-x,-y);
    ctx.globalAlpha *= Math.min(1,1.5*(1-phase));
    paint();
    ctx.restore();
    return;
  }
  const alt = player.alt || 0;
  if (!alt) {
    paint();
    return;
  }
  const lift = liftOf(player),
    size = 1 + alt * 0.22,
    { x, y } = player;
  // The shadow stays below and fades.
  ctx.save();
  ctx.globalAlpha = 0.42 * (1 - alt * 0.6);
  ctx.fillStyle = '#05070d';
  ctx.beginPath();
  ctx.ellipse(x + 23 * alt, y + 11 + alt * 8, 19 * (1 - alt * 0.35), 8 * (1 - alt * 0.35), 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 0.96;
  ctx.translate(x, y - lift);
  ctx.rotate((player.bank||0)*0.22);
  ctx.scale(size, size);
  ctx.globalAlpha = 1;
  ctx.translate(-x, -y);
  paint();
  ctx.restore();
}
// Called once per frame: the higher you fly, the more of the world you see.
export function updateZoom(dt) {
  const alt = player.alt || 0,
    layer = layerOf(player.y),
    base = Math.max(0.8, Math.min(1.7, Number(frontSettings.cameraZoom) || 1)),
    area = pocketAt(player.x,player.y),
    stance = area === 'maw' || area === 'verdant' ? .77 : area && (area!=='tide' || wreck(player)) ? .83 : 1,
    want = state.dead ? 1 : base * stance * (layer === 'sky' ? 0.72 : layer === 'deep' ? 1 - alt * 0.2 : 1 - alt * 0.3),
    // Always toward the target: a step with dt < 0 would push the zoom away, through zero, and a zoom near zero shows
    // so much of the world that drawing it takes minutes (core/loop.js keeps dt from going below zero too).
    now = Math.abs(want - zoom) < 0.002 ? want : zoom + (want - zoom) * (1 - Math.exp(-Math.max(0, dt) * 5));
  if (now === zoom) return;
  // The mouse keeps pointing at the same place on the screen.
  input.aimX *= zoom / now;
  input.aimY *= zoom / now;
  setZoom(now);
}
