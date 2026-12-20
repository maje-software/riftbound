// Flight silhouettes, wingtip wind and chasm falls track the current rider. Combat and the camera share liftOf.
import { liftOf, FALL_TIME } from '../world/air.js';
import { frontSettings } from '../ui/frontierPanel.js';
import { stageWeight } from '../core/camera.js';
import { pocketAt } from '../core/constants.js';
import { wreck } from '../world/tide.js';
import { input, player, state } from '../core/state.js';
import { ctx, setZoom, zoom } from './canvas.js';
import { layerOf } from '../world/layers.js';
import { trialEnabled } from '../ui/modelTrial.js';

const { sin, cos, PI, min, max } = Math;
const tau = 2 * PI;
const trails = {
  human: ['#ffe29b', 7.5],
  sylvan: ['#ceea81', 9],
  dreadborn: ['#fb6038', 6.9],
  stonekin: ['#7ad9f8', 5.85],
  tidekin: ['#7becdd', 6.6],
  vulpin: ['#ffb468', 8.2],
};
const air = new WeakMap();
function motion(now, alt) {
  const { x, y } = player;
  let a = air.get(player);
  if (!a || a.time > now || now - a.time > 0.36 || Math.hypot(a.x - x, a.y - y) > 180) {
    a = { x, y, alt, time: now, dx: 0, dy: 0, climb: 0 };
    air.set(player, a);
  }
  const dt = now - a.time;
  if (dt > 0) {
    const weight = 1 - Math.exp(-12 * dt);
    const inv = 1 / (dt * 380);
    a.dx += weight * (max(-1, min(1, (x - a.x) * inv)) - a.dx);
    a.dy += weight * (max(-1, min(1, (y - a.y) * inv)) - a.dy);
    a.climb += weight * (max(-1, min(1, (alt - a.alt) / dt)) - a.climb);
    a.x = x;
    a.y = y;
    a.time = now;
    a.alt = alt;
  }
  return a;
}
function airShadow(alt, beat, visible) {
  const { x, y } = player,
    falloff = 1 - alt * 0.44;
  ctx.save();
  ctx.translate(x + 22 * alt, y + 12 + 6 * alt);
  ctx.scale(falloff, 0.42 * falloff);
  ctx.fillStyle = '#070917';
  ctx.globalAlpha *= 0.48 * (1 - alt * 0.68);
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 18, 0, 0, tau);
  ctx.fill();
  if (visible) {
    ctx.globalAlpha *= 0.77;
    // The soft outer edge follows the moving wing roots and remains close at touchdown.
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      const reach = 35 + min(1, alt * 2.1) * (48 - 7 * beat);
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.quadraticCurveTo(24, -22, reach, -19 + 17 * beat);
      ctx.quadraticCurveTo(42, 14 + beat * 18, 15, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
function slipstream(alt, flight, t, beat, color) {
  const pace = min(1, Math.hypot(flight.dx, flight.dy) + Math.abs(flight.climb) * 0.46);
  if (pace < 0.12) return;
  ctx.save();
  ctx.globalAlpha *= min(1, alt * 2.4) * pace;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (const d of [-1, 1]) {
    const x = d * (76 - 7 * beat),
      y = 18 * beat - 36;
    const dx = -flight.dx * 54,
      dy = -flight.dy * 42 + flight.climb * 26;
    for (let i = 0; i < 3; i++) {
      const age = (t * 2.8 + i / 3) % 1;
      ctx.save();
      ctx.globalAlpha *= 0.56 * (1 - age);
      ctx.translate(x + age * dx, y + age * dy + 4 * sin(age * PI + i));
      ctx.lineWidth = 1.14 - i * 0.13;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * 0.26, dy * 0.22 + 3, dx * 0.45, dy * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
function sink(paint) {
  const phase = min(1, player.fallT / FALL_TIME),
    { x, y } = player;
  if (phase === 1) return;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y - 41, 82, 109, 0, 0, tau);
  ctx.clip();
  if (frontSettings.quality !== 'low') {
    const a = ctx.globalAlpha;
    for (let i = 0; i < 9; i++) {
      const u = (phase + i / 9) % 1,
        v = i * 2.4,
        d = 19 + 22 * u;
      ctx.globalAlpha = a * sin(u * PI) * min(1, phase * 6) * (1 - phase);
      ctx.fillStyle = i % 3 ? '#765951' : '#d6b58a';
      ctx.beginPath();
      ctx.ellipse(x + cos(v) * d, y + sin(v) * 12 + 60 * u * u, 2 * (1 - u) + 0.35, 3 * (1 - u), phase * 7 + v, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = a;
  }
  ctx.translate(x, y - liftOf(player));
  ctx.rotate(phase * 0.57 * sin(x));
  ctx.scale(1 - phase * 0.83, 1 - phase * 0.83);
  ctx.translate(-x, -y);
  ctx.globalAlpha *= min(1, 1.5 * (1 - phase));
  paint();
  ctx.restore();
}
export function drawInFlight(paint) {
  if (player.fallT) return sink(paint);
  const alt = player.alt || 0;
  if (!alt) {
    paint();
    return;
  }
  const { x, y } = player,
    t = state.time;
  const [color, rate] = trails[player.raceId] || trails.human;
  const a = motion(t, alt),
    beat = sin(t * rate);
  const detailed = trialEnabled && frontSettings.quality !== 'low' && frontSettings.wings;
  const lift = liftOf(player),
    size = 1 + alt * 0.22;
  ctx.save();
  airShadow(alt, beat, detailed);
  ctx.translate(x, y - lift);
  ctx.rotate((player.bank || 0) * 0.22 - 0.06 * a.dx * alt);
  ctx.scale(size, size);
  if (detailed) slipstream(alt, a, t, beat, color);
  ctx.translate(-x, -y);
  paint();
  ctx.restore();
}
// Called once per frame: the higher you fly, the more of the world you see.
export function updateZoom(dt) {
  const alt = player.alt || 0,
    layer = layerOf(player.y),
    base = Math.max(0.8, Math.min(1.7, Number(frontSettings.cameraZoom) || 1)),
    area = pocketAt(player.x, player.y),
    stance = area === 'maw' || area === 'verdant' ? 0.77 : area && (area !== 'tide' || wreck(player)) ? 0.83 : 1,
    normal = base * stance * (layer === 'sky' ? 0.72 : layer === 'deep' ? 1 - alt * 0.2 : 1 - alt * 0.3),
    // At high zoom a small screen can lose the crown of a tall enemy and hide its wind-up.
    // Keep the wheel responsive even in this range. Flying, normal zoom and death keep their own framing.
    height = area === 'maw' ? 620 : 524,
    weight = frontSettings.raidView && !alt && layer !== 'sky' && layer !== 'deep' ? stageWeight(player, area) : 0,
    limit = Math.max(0.65, innerHeight / height),
    want = state.dead ? 1 : normal - weight * 0.89 * Math.max(0, normal - limit),
    // Always toward the target: a step with dt < 0 would push the zoom away, through zero, and a zoom near zero shows
    // so much of the world that drawing it takes minutes (core/loop.js keeps dt from going below zero too).
    now = Math.abs(want - zoom) < 0.002 ? want : zoom + (want - zoom) * (1 - Math.exp(-Math.max(0, dt) * 5));
  if (now === zoom) return;
  // The mouse keeps pointing at the same place on the screen.
  input.aimX *= zoom / now;
  input.aimY *= zoom / now;
  setZoom(now);
}
