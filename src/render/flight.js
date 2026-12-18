// A player in the air: shadow on the ground, wings of blue wind, and the camera that zooms out with the height.
import { frontSettings } from '../ui/frontierPanel.js';
// Draws the current player with paint(), lifted to its height.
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
  ctx.translate(x, y - lift);
  ctx.scale(size, size);
  ctx.shadowColor = '#4fb0ff';
  ctx.shadowBlur = 14;
  ctx.lineCap = 'round';
  // Wings: four feathers of wind on each side.
  const beat = Math.sin(t * (player.flying ? 11 : 5)),
    back = player.flying ? Math.cos(player.face) : 0;
  for (const side of [-1, 1])
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = ['#eafaff', '#a9e2ff', '#6cbcff', '#3f86ee'][k];
      ctx.globalAlpha = 0.9 - k * 0.15;
      ctx.lineWidth = 7 - k;
      ctx.beginPath();
      ctx.moveTo(side * 8, -8 + k * 3);
      ctx.quadraticCurveTo(
        side * (30 + k * 2) - back * 10,
        -30 + beat * 12 + k * 8,
        side * (48 - k * 5) - back * 26,
        -10 + beat * 20 + k * 11,
      );
      ctx.stroke();
    }
  ctx.shadowBlur = 0;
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
    want = state.dead ? 1 : base * (layer === 'sky' ? 0.72 : layer === 'deep' ? 1 - alt * 0.2 : 1 - alt * 0.3),
    now = Math.abs(want - zoom) < 0.002 ? want : zoom + (want - zoom) * (1 - Math.exp(-dt * 5));
  if (now === zoom) return;
  // The mouse keeps pointing at the same place on the screen.
  input.aimX *= zoom / now;
  input.aimY *= zoom / now;
  setZoom(now);
}
