// A player in the air: shadow on the ground, wings of blue wind, and the camera that zooms out with the height.
import { progress } from '../player/progress.js';
import { frontSettings } from '../ui/frontierPanel.js';
// Draws the current player with paint(), lifted to its height.
import { pocketAt } from '../core/constants.js';
import { wreck } from '../world/tide.js';
import { hash2 } from '../core/math.js';
import { input, player, state } from '../core/state.js';
import { ctx, setZoom, zoom } from './canvas.js';
import { layerOf } from '../world/layers.js';

export function drawInFlight(paint) {
  const alt = player.alt || 0;
  if (!alt) {
    paint();
    return;
  }
  const t = state.time,
    lift = Math.min(1, alt * 4) * 26 + alt * 46,
    size = 1 + alt * 0.22,
    { x, y } = player;
  // The shadow stays below and fades.
  ctx.save();
  ctx.globalAlpha = 0.42 * (1 - alt * 0.6);
  ctx.fillStyle = '#05070d';
  ctx.beginPath();
  ctx.ellipse(x, y + 11, 19 * (1 - alt * 0.35), 8 * (1 - alt * 0.35), 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = 0.96;
  ctx.translate(x, y - lift);
  ctx.scale(size, size);
  // Articulated primaries fold toward the body on the upstroke. Relay finishers
  // gain gilt tips. Recovering the four-note choir adds a violet inner fan.
  const beat = Math.sin(t * (player.flying ? 8.5 : 4.2)),
    spread = 0.91 + 0.17 * Math.cos(t * (player.flying ? 8.5 : 4.2));
  const gold = !!progress().relayBest,
    dusk = !!progress().choir;
  for (const d of [-1, 1]) {
    ctx.save();
    ctx.scale(d, 1);
    ctx.translate(4, -14);
    ctx.rotate(0.31 * beat - d * Math.cos(player.face) * 0.28);
    for (let i = 6; i >= 0; i--) {
      const x = (60 - i * 4) * spread,
        y = -38 + 12 * i + beat * (7 + i);
      ctx.beginPath();
      ctx.moveTo(0, i * 2 - 2);
      ctx.quadraticCurveTo(17, -30 + i * 7, x, y);
      ctx.quadraticCurveTo(x - 13, y + 16, 24, i * 2 - 1);
      ctx.lineTo(4, 11 + i);
      ctx.closePath();
      ctx.strokeStyle = '#232b59';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = (dusk ? ['#d29bff', '#9e62da', '#8f4ab7'] : ['#adfcff', '#54d4f1', '#378cde'])[Math.floor(i / 3)];
      ctx.stroke();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = gold ? '#ffe091' : '#eeffff';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - 9, y + 8, x - 23, y + 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Streams of air behind.
  if (player.flying)
    for (let i = 0; i < 9; i++) {
      const k = (t * 2.6 + i / 9) % 1,
        a = player.face + 3.14 + (hash2(i, 5) - 0.5) * 0.9,
        r = 20 + k * 90;
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.strokeStyle = i % 2 ? '#ffffff' : '#8fd6ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.9);
      ctx.lineTo(Math.cos(a) * (r + 26), Math.sin(a) * (r + 26) * 0.9);
      ctx.stroke();
    }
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
