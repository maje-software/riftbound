// A player in the air: shadow on the ground, and the camera that zooms out with the height.
import { unravel } from './unmaking.js';
import { helix, throneHeight } from '../world/helix.js';
import { audience } from '../world/bloodCourt.js';
import { easeFraming, titanWeight } from '../core/camera.js';
import { keepWeight } from '../world/citadel.js';
import { liftOf, dropDepth, SHAFT_DEPTH, FALL_TIME, LAND_TIME, flipTime } from '../world/air.js';
import { braid } from './spiritRope.js';
import { chasmOutline } from './chasms.js';
import { inChasm } from '../world/chasms.js';
// Draws the current player with paint(), lifted to its height.
import { pocketAt } from '../core/constants.js';
import { wreck } from '../world/tide.js';
import { input, player, state, curSlot, localSlot } from '../core/state.js';
import { keep, light } from './gradients.js';
import { ctx, W, H, setZoom, zoom } from './canvas.js';
import { layerOf } from '../world/layers.js';
import { frontSettings, ZOOM, withinZoom } from '../save/settings.js';

const {sin, cos, PI, min, max} = Math;
const tau = PI * 2;
function dust(x, y, progress, count, falling) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const q = min(1, progress * (1.05 + 0.29 * cos(i * 31)));
    const d = 9 + q * (16 + 13 * sin(i * 8));
    const u = d * cos(a), v = d * 0.35 * sin(a) - sin(PI * q) * (5 + 4 * cos(i)) + (falling ? 115 * q * q : 0);
    const r = (1 - q) * ((falling ? 4.2 : 2.1) + sin(a));
    ctx.globalAlpha = (1 - q) * (falling ? 0.92 : 0.63);
    ctx.fillStyle = i % 3 ? '#b09778' : '#f0d3a1';
    ctx.beginPath();
    ctx.moveTo(u - r, v);
    ctx.lineTo(u + r * sin(i + q * 9), v - r * 1.35);
    ctx.lineTo(u + r, v + r * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
function fallingBody(paint) {
  const { x, y, fallT, z } = player;
  const q = min(1, fallT / FALL_TIME);
  if (q >= 1) return;
  const tilt = sin(x + y) < 0 ? -1 : 1;
  // A moment of suspension at the edge, then angular momentum builds as the silhouette disappears.
  const drop = q * q, fall = -liftOf(player) - 7 * sin(PI * min(1, q * 2.4));
  const outline = chasmOutline(x, y);
  ctx.save();
  if (outline && q > 0.41) {
    ctx.translate(0, z || 0);
    ctx.clip(outline);
    ctx.translate(0, -(z || 0));
  }
  ctx.translate(x + tilt * 9 * sin(PI * q), y - 12 + fall);
  ctx.rotate(tilt * (drop * 4.25 + 0.29 * sin(8 * q)));
  const k = 1 - 0.94 * (0.33 * q + 0.67 * drop);
  ctx.scale(k, k);
  ctx.translate(-x, 12 - y);
  ctx.globalAlpha *= min(1, 2.63 * (1 - q));
  paint();
  ctx.restore();
  dust(x, y + 6, q, 15, true);
  if (q > 0.26 && q < 0.94) {
    ctx.save();
    ctx.translate(x, y + fall - 12);
    ctx.globalAlpha *= sin((q - 0.26) * PI / 0.68);
    ctx.strokeStyle = '#d5edf085';
    ctx.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, u = cos(a) * (40 - 24 * q), v = sin(a) * 12 - (q * 95 + i * 7) % 31;
      ctx.lineWidth = 0.67 + (i % 3) * 0.38;
      ctx.beginPath();
      ctx.moveTo(u, v);
      ctx.lineTo(u * 1.19, v - q * (20 + 14 * cos(i)));
      ctx.stroke();
    }
    ctx.restore();
  }
}
function springBody(paint) {
  const { x, y, jumpT, flipAt } = player;
  const h = liftOf(player), air = min(1, h / 41);
  const f = flipAt ? min(1, max(0, (jumpT - flipAt) / (flipTime(player) - flipAt))) : 0;
  const turn = f * f * (3 - 2 * f);
  const sign = player.flipDir === -1 ? -1 : 1;
  ctx.save();
  if (!inChasm(x, y)) {
    ctx.fillStyle = '#080415';
    ctx.globalAlpha *= 0.42 - air * 0.15;
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 25 - air * 8, 9 - air * 3, 0, 0, tau);
    ctx.fill();
    if (jumpT < 0.19) dust(x, y + 7, jumpT / 0.19, 9, false);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(x, y - h - 10);
  ctx.rotate(sign * turn * tau);
  if (f > 0 && f < 1) {
    ctx.save();
    ctx.globalAlpha *= 0.73 * sin(PI * f);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i === 1 ? '#fff4be' : '#a2efff';
      ctx.lineWidth = i === 1 ? 2.2 : 0.85;
      ctx.arc(0, 0, 30 + i * 3.1, -PI * 0.8 + i * 0.69, 0.12 + i * 0.33);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.translate(-x, 10 - y);
  paint();
  ctx.restore();
}

// Keep the hero in frame as the rock closes above them and the lower hall opens below.
// A party member watching from either floor sees the body recede or emerge, never the tunnel overlay.
function shaftBody(paint) {
  const { x, y } = player;
  const depth = dropDepth(player.fallT || 0) / SHAFT_DEPTH;
  const cover = sin(PI * depth);
  if (player.dive) {
    const arc = player.diveT;
    if (arc < 0.35) {
      ctx.save();
      dust(x, y + 7, arc / 0.35, 10, false);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y - liftOf(player) - 15);
    if (player.dive.stand) {
      ctx.fillStyle = '#08052199';
      ctx.beginPath();
      ctx.ellipse(0, 32, 24, 6, 0, 0, tau);
      ctx.fill();
    } else ctx.rotate(0.14 * sin(PI * arc) - 0.13 * cover);
    if (curSlot !== localSlot) ctx.globalAlpha *= 1 - cover * 0.36;
    if (cover > 0 && !player.dive.stand) {
      ctx.save();
      ctx.globalAlpha *= cover * 0.74;
      light(ctx, 0, 0, 75, '#66ffe746');
      for (let i = 0; i < 14; i++) {
        const u = (i % 2 ? -1 : 1) * (36 + ((i * 23) % 68));
        const v = 92 - ((i * 97 + depth * 300) % 195);
        ctx.fillStyle = i % 3 ? '#83ece4a6' : '#fff3bb';
        ctx.fillRect(u, v, 1.4, 3 + (i % 4) * 3);
      }
      ctx.restore();
    }
    ctx.translate(-x, 15 - y);
    paint();
    ctx.restore();
    return;
  }
  if (player.rising?.lift) {
    ctx.save();
    ctx.translate(0, -liftOf(player));
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 ? '#855441' : '#ac7652';
      ctx.fillRect(x - 39, y + 13 + i * 5, 78, 5);
    }
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#dfb272';
      ctx.fillRect(x + s * 37, y - 260, 3, 278);
    }
    paint();
    ctx.restore();
    return;
  }
  if (player.ropeRide) {
    const t = state.time;
    const foot = y - liftOf(player);
    const sway = sin(depth * PI) * sin(t * 3) * 6;
    ctx.save();
    if (curSlot === localSlot) braid(ctx, x, foot - depth * SHAFT_DEPTH, t, sway);
    else ctx.globalAlpha *= 1 - cover * 0.34;
    ctx.translate(sway, foot - y);
    light(ctx, x + 18, y - 19, 79, '#46f9d757');
    paint();
    for (let i = 0; i < 12; i++) {
      const f = (i / 12 + t * 0.93) % 1;
      ctx.fillStyle = i % 3 ? '#aafff0' : '#ffe68c';
      ctx.globalAlpha = cover * (1 - f);
      ctx.fillRect(x + 16 + sin(i * 112 + t) * f * 29, y - 25 - f * 68, 2, 3 + f * 3);
    }
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y - liftOf(player) - 16);
  if (curSlot === localSlot) {
    ctx.save();
    ctx.globalAlpha *= cover * 0.67;
    const width = 90 + (1 - cover) * W;
    ctx.scale(width, width * 0.84);
    ctx.fillStyle = keep('shaft walls', () => {
      const wall = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      wall.addColorStop(0, '#14253dd9');
      wall.addColorStop(0.58, '#101129fa');
      wall.addColorStop(1, '#070615');
      return wall;
    });
    ctx.fillRect(-W / width, (-2 * H) / width, (2 * W) / width, (4 * H) / width);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= cover * 0.65;
    for (let i = 0; i < 32; i++) {
      const dx = (i % 2 ? -1 : 1) * (42 + ((i * 73) % 253));
      const dy = ((i * 119 + 450 * (1 - depth)) % 450) - 225;
      ctx.fillStyle = i % 3 ? '#8284b47a' : '#9bf6ff';
      ctx.fillRect(dx, dy, 1.6, 6 + (i % 5) * 5);
    }
    ctx.restore();
  } else {
    ctx.globalAlpha *= 1 - cover;
  }
  ctx.rotate(0.12 * cover);
  ctx.translate(-x, 16 - y);
  paint();
  ctx.restore();
}
export function drawInFlight(paint) {
  if (player.unravelAt) return unravel(paint);
  if (player.shaftUntil) return shaftBody(paint);
  if (player.fallT) return fallingBody(paint);
  if (player.jumpT) return springBody(paint);
  if (player.landT) dust(player.x, player.y + 11, max(0, 1 - player.landT / LAND_TIME), 12, false);
  const alt = player.alt || 0;
  if (!alt) {
    paint();
    return;
  }
  const lift = liftOf(player),
    size = 1 + alt * 0.22,
    { x, y } = player;
  // The shadow stays below and fades.
  const alpha = ctx.globalAlpha;
  ctx.save();
  ctx.globalAlpha = alpha * 0.42 * (1 - alt * 0.6);
  ctx.fillStyle = '#05070d';
  ctx.beginPath();
  ctx.ellipse(x + 23 * alt, y + 11 + alt * 8, 19 * (1 - alt * 0.35), 8 * (1 - alt * 0.35), 0, 0, 6.283);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y - lift);
  ctx.rotate((player.bank||0)*0.22);
  ctx.scale(size, size);
  ctx.translate(-x, -y);
  paint();
  ctx.restore();
}
// Called once per frame: the higher you fly, the more of the world you see.
export function updateZoom(dt) {
  easeFraming(dt);
  const alt = player.alt || 0,
    layer = layerOf(player.y),
    base = withinZoom(frontSettings.cameraZoom),
    // The user's selected zoom returns automatically when the titan moves away.
    framed = base - titanWeight(player) * Math.max(0, base - Math.max(ZOOM.least, (H * zoom) / 630)),
    area = pocketAt(player.x, player.y),
    stance = player.voyage
      ? player.voyage.swim
        ? 0.97 - 0.28 * Math.min(1, (player.voyage.metres || 0) / 158)
        : 0.72
      : area === 'helix' && helix.mode === 'throne'
        ? Math.max(0.29, Math.min(1.03, (H * zoom) / (1160 + 0.8 * throneHeight(helix.timer)), (W * zoom) / 925)) / framed
        : area === 'helix' && helix.mode === 'battle'
          ? Math.min(0.83, Math.max(0.48, (H * zoom) / (helix.step === 20 ? 1470 : 1190)) / framed)
          : area === 'helix' && (helix.mode === 'trial' || helix.mode === 'ready')
            ? Math.min(0.83, Math.max(0.56, Math.min((W * zoom) / 2090, (H * zoom) / 1210)) / framed)
            : area === 'hemon' && audience()
              ? Math.min(0.83, Math.max(0.52, (H * zoom) / 1410) / framed)
              : layer === 'deep'
                ? 1 - keepWeight(player) * 0.26
                : area === 'maw' || area === 'verdant'
                  ? 0.77
                  : area && (area !== 'tide' || wreck(player))
                    ? 0.83
                    : 1,
    want = state.dead ? 1 : framed * stance * (layer === 'sky' ? 0.72 : layer === 'deep' ? 1 - alt * 0.2 : 1 - alt * 0.3),
    // Always toward the target: a step with dt < 0 would push the zoom away, through zero, and a zoom near zero shows
    // so much of the world that drawing it takes minutes (core/loop.js keeps dt from going below zero too).
    now = Math.abs(want - zoom) < 0.002 ? want : zoom + (want - zoom) * (1 - Math.exp(-Math.max(0, dt) * 5));
  if (now === zoom) return;
  // The mouse keeps pointing at the same place on the screen.
  input.aimX *= zoom / now;
  input.aimY *= zoom / now;
  setZoom(now);
}
