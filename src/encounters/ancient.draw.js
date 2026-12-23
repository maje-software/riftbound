// The Ancient One: drawing of the Matriarch's death scene, the spirit bear and its attacks.
import { spectral } from '../render/regalia.js';
import {
  RIME_HALF,
  rimeRadius,
  CHAIN,
  FREEZE,
  HOWL,
  PHANTOM,
  SCENE,
  SHARD_R,
  SHARD_SPEED,
  ancient,
  runAlong,
} from './ancient.js';
import { MATRIARCH_DEN } from '../core/constants.js';
import { clamp, hash2 } from '../core/math.js';
import { slotById, state } from '../core/state.js';
import { LOOKS, drawBear, oval } from './matriarch.draw.js';
import { ctx, inView } from '../render/canvas.js';
import { dashedRing, dashes } from '../render/dashes.js';
import { light, linear } from '../render/gradients.js';

const den = MATRIARCH_DEN;
function halo(x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  light(ctx, x, y, r, color, 1, 0.1);
  ctx.restore();
}

// ---- The scene -------------------------------------------------------------------------------------------
export function drawAncientGround() {
  const { state: now, body, t } = ancient;
  if (now === 'quiet' || !body || !inView(den.x, den.y, den.r + 300)) return;
  const scene = now === 'farewell',
    age = scene ? t : SCENE.end,
    fall = clamp((age - SCENE.roar) / 0.6, 0, 1),
    glow = clamp((age - SCENE.glow) / 2, 0, 1);
  if (glow) halo(body.x, body.y, 190 + Math.sin(state.time * 2.2) * 14, '#3f9dff', glow * (scene ? 0.95 : 0.5));
  if (fall < 1) drawBear({ ...body, act: 'mourn', actT: age, anim: 0 }, 1 + (1 - fall) * 0.12, LOOKS.mother);
  else {
    // She lies still; snow begins to cover her.
    drawBear({ ...body, act: 'sleep', actT: 0, anim: 0.8 }, 0.97, LOOKS.mother);
    ctx.globalAlpha = clamp((age - SCENE.down) / 8, 0, 0.75);
    for (let i = 0; i < 16; i++)
      oval(ctx, body.x + (hash2(i, 5) - 0.5) * 150, body.y + (hash2(i, 6) - 0.5) * 84, 9 + hash2(i, 7) * 12, 6, '#ffffff');
    ctx.globalAlpha = 1;
  }
  for (const c of ancient.cubs) drawMourner(c, age);
  if (scene && age > SCENE.rise) {
    // The spirit climbs out of her.
    const k = clamp((age - SCENE.rise) / (SCENE.end - SCENE.rise), 0, 1);
    ctx.save();
    ctx.strokeStyle = '#4fb0ff';
    for (let i = 0; i < 4; i++) {
      const w = (state.time * 0.7 + i / 4) % 1;
      ctx.globalAlpha = (1 - w) * 0.6;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(body.x, body.y, 60 + w * 220, 36 + w * 140, 0, 0, 6.283);
      ctx.stroke();
    }
    ctx.restore();
    drawSpiritBear(
      { ...body, y: body.y - k * 46, act: k > 0.6 ? 'roar' : 'walk', actT: (k - 0.6) * 3, anim: 0 },
      0.8 + k * 0.45,
      k,
    );
  }
  drawWarnings();
}
function drawMourner(c, age) {
  if (c.gone) return;
  const fade = c.ghost ? clamp(age / 2, 0, 1) * clamp((SCENE.end + 2 - Math.max(age, ancient.t)) / 2, 0, 1) : 1;
  if (!fade) return;
  ctx.save();
  ctx.globalAlpha = fade * (c.ghost ? 0.6 : 1);
  const sob = c.crying ? Math.abs(Math.sin(state.time * 5 + (c.gift === 'fury' ? 1 : 0))) : 0;
  drawBear(
    { ...c, y: c.y - sob * 4, act: 'walk', actT: 0, anim: c.crying ? 0 : state.time * 6 },
    0.4,
    c.ghost ? LOOKS.spirit : { ...LOOKS[c.gift], mad: false },
  );
  if (c.crying) {
    // Tears, and a little cry now and then.
    for (let i = 0; i < 6; i++) {
      const k = (state.time * 1.3 + i / 6) % 1,
        side = i % 2 ? 1 : -1;
      ctx.globalAlpha = fade * (1 - k);
      oval(
        ctx,
        c.x + Math.cos(c.face) * 32 + side * (9 + k * 16),
        c.y + Math.sin(c.face) * 32 - 10 + k * k * 34,
        3,
        4.5,
        '#3f9dff',
      );
    }
    ctx.globalAlpha = fade * clamp(Math.sin(state.time * 1.7 + (c.gift === 'fury' ? 2 : 0)) * 2, 0, 1);
    ctx.fillStyle = '#23497e';
    ctx.font = 'italic bold 15px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(c.gift === 'fury' ? 'mama…' : 'awoo…', c.x, c.y - 42);
  }
  ctx.restore();
}

// ---- The spirit ------------------------------------------------------------------------------------------
export function drawAncientMob(e) {
  drawSpiritBear({ ...e, act: e.act === 'howl' || e.act === 'freeze' ? 'roar' : e.act }, 1.25, 1);
}
function drawSpiritBear(e, scale, alpha) {
  const t = state.time,
    float = Math.sin(t * 2) * 5 - 8;
  halo(e.x, e.y, 200 * scale, '#2f8dff', 0.55 * alpha);
  spectral(e, scale, alpha);
  // Wisps trail behind it.
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.8 + i / 14) % 1,
      a = e.face + 3.14 + (hash2(i, 3) - 0.5) * 1.5,
      r = (60 + k * 130) * scale;
    ctx.globalAlpha = alpha * (1 - k) * 0.6;
    ctx.strokeStyle = i % 2 ? '#8fd6ff' : '#3f86ee';
    ctx.lineWidth = (12 - k * 9) * scale;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r + float);
    ctx.lineTo(e.x + Math.cos(a) * (r + 24) + Math.sin(t * 4 + i) * 8, e.y + Math.sin(a) * (r + 24) + float - 10);
    ctx.stroke();
  }
  // Its own light, close around the body. (A shadow would be blurred anew for each of the bear's sixty shapes.)
  halo(e.x, e.y + float, 135 * scale, '#4fb0ff', 0.7 * alpha);
  ctx.globalAlpha = alpha * 0.9;
  drawBear({ ...e, y: e.y + float, anim: t * 0.8 }, scale, LOOKS.spirit);
  // Old runes burn along its back.
  ctx.translate(e.x, e.y + float);
  ctx.rotate(e.face);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = alpha * (0.45 + 0.45 * Math.sin(t * 3 + i));
    const x = -66 + i * 22;
    ctx.beginPath();
    ctx.moveTo(x, -15);
    ctx.lineTo(x + 9, -3);
    ctx.lineTo(x, 4);
    ctx.lineTo(x + 9, 16);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- Attacks ---------------------------------------------------------------------------------------------
// Warnings lie on the ground, below everyone.
function drawWarnings() {
  for (const h of ancient.hazards) {
    const k = clamp(h.age / h.wait, 0, 1),
      t = h.age - h.wait;
    ctx.save();
    if (h.kind === 'rime') {
      const r = Math.max(55, rimeRadius(h));
      ctx.translate(h.x, h.y);
      ctx.rotate(h.gap);
      ctx.globalAlpha = t < 0 ? Math.max(0.14, 1 + t * 0.75) : 1;
      const radius = t < 0 ? 95 + 45 * h.order : r;
      for (const [color, width] of [
        ['#291245', t < 0 ? 5 : 23],
        ['#9b70ee', t < 0 ? 3 : 17],
        ['#fff2fc', t < 0 ? 1 : 4],
      ]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(0, 0, radius, RIME_HALF, 6.283 - RIME_HALF);
        ctx.stroke();
      }
      ctx.strokeStyle = '#70ffbd';
      ctx.lineWidth = 4;
      for (const a of [-RIME_HALF, RIME_HALF]) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (radius - 23), Math.sin(a) * (radius - 23));
        ctx.lineTo(Math.cos(a) * (radius + 42), Math.sin(a) * (radius + 42));
        ctx.stroke();
      }
      ctx.translate(radius, 0);
      ctx.rotate(-h.gap);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#10392d';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, 6.284);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#aeffcc';
      ctx.font = '700 16px Barlow';
      ctx.fillText(h.order, 0, 5);
    } else if (h.kind === 'freeze') drawFrozenGround(h, k, t);
    else if (h.kind === 'phantom') drawTrail(h, k, t);
    else if (h.kind === 'howl' && t < 0) {
      ctx.translate(h.x, h.y);
      ctx.fillStyle = '#e0553f2e';
      ctx.strokeStyle = '#e0553f';
      ctx.lineWidth = 3;
      for (const r of [HOWL.reach, HOWL.reach * k]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, 6.283);
        ctx.fill();
        ctx.stroke();
      }
    } else if (h.kind === 'chain' && t < 0) {
      ctx.translate(h.x, h.y);
      ctx.strokeStyle = '#2f6fd0';
      ctx.fillStyle = '#2f6fd033';
      ctx.lineWidth = 3;
      const r = CHAIN.catches * (1.15 - k * 0.15);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 6.283);
      ctx.fill();
      ctx.stroke(dashedRing(0, 0, r, r, [14, 8], -state.time * 50));
    }
    ctx.restore();
  }
}
function drawFrozenGround(h, k, t) {
  ctx.beginPath();
  ctx.arc(den.x, den.y, FREEZE.reach, 0, 6.283);
  // Each safe place is a circle of its own, which fill('evenodd') leaves open. (Drawn backwards from 0 to 6.283 it was a
  // sliver of an arc, and the ice covered the safe places as well.)
  for (const s of h.safe) {
    ctx.moveTo(s.x + s.r, s.y);
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
  }
  ctx.fillStyle = t < 0 ? `rgba(24,72,160,${0.12 + k * 0.3})` : `rgba(190,235,255,${0.95 - t * 0.85})`;
  ctx.fill('evenodd');
  // Warm light marks the places that stay safe; its rim runs out like a clock.
  for (const s of h.safe) {
    const fade = t < 0 ? 1 : clamp(1 - t, 0, 1);
    halo(s.x, s.y, s.r * 1.5, '#ffc24a', 0.75 * fade);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.stroke();
    ctx.strokeStyle = '#d97a12';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, -1.571, -1.571 + (1 - k) * 6.283);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
// Where a spirit cub will run: a path of paw prints between two lines.
function drawTrail(h, k, t) {
  const fade = t < 0 ? 0.35 + k * 0.65 : clamp(1 - (t - 0.4) * 1.5, 0, 1),
    color = h.gift === 'fury' ? '#c23a5c' : '#2456c8';
  ctx.globalAlpha = fade;
  ctx.translate(h.x, h.y);
  ctx.rotate(h.angle);
  ctx.fillStyle = color + '30';
  ctx.fillRect(0, -PHANTOM.half, h.len, PHANTOM.half * 2);
  ctx.fillStyle = color + '55';
  ctx.fillRect(0, -PHANTOM.half, h.len * k, PHANTOM.half * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  const edges = new Path2D();
  for (const y of [-PHANTOM.half, PHANTOM.half])
    dashes(
      [
        [0, y],
        [h.len, y],
      ],
      [22, 12],
      -state.time * 120,
      edges,
    );
  ctx.stroke(edges);
  for (let x = 24, i = 0; x < h.len; x += 46, i++) {
    const y = i % 2 ? 10 : -10;
    oval(ctx, x, y, 8, 7, color);
    for (const q of [-1, 0, 1]) oval(ctx, x + 11, y + q * 6, 3, 2.6, color);
  }
}
// The outline of a bear seen from above, in the space of drawBear(): x, y, half length, half width of each part.
const OUTLINE = [
  [-84, 0, 14, 13],
  [-34, 0, 55, 48],
  [17, 0, 50, 46],
  [66, 0, 32, 30],
  [-52, -41, 25, 19],
  [-52, 41, 25, 19],
  [57, -40, 20, 18],
  [57, 40, 20, 18],
];
// What a running spirit cub leaves behind for a moment: its shape in one colour.
function drawEcho({ x, y }, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = LOOKS.spirit.fur;
  ctx.beginPath();
  for (const [px, py, rx, ry] of OUTLINE) {
    ctx.moveTo(px + rx, py);
    ctx.ellipse(px, py, rx, ry, 0, 0, 6.283);
  }
  ctx.fill();
  ctx.restore();
}
export function drawAncientHazards() {
  for (const h of ancient.hazards) {
    const t = h.age - h.wait;
    ctx.save();
    if (h.kind === 'shard') drawShard(h, t);
    else if (h.kind === 'freeze') drawFallingIce(h, t);
    else if (t >= 0 && h.kind === 'phantom') {
      if (t * PHANTOM.speed < h.len) {
        const at = runAlong(h, t);
        ctx.globalAlpha = 0.8;
        halo(at.x, at.y, 80, h.gift === 'fury' ? '#ff5a7c' : '#3f9dff', 0.7);
        for (const back of [0.06, 0.03]) {
          ctx.globalAlpha = 0.85 - back * 9;
          drawEcho(runAlong(h, Math.max(0, t - back)), h.angle);
        }
        ctx.globalAlpha = 0.85;
        drawBear({ x: at.x, y: at.y, face: h.angle, act: 'walk', actT: 0, anim: state.time * 9 }, 0.5, LOOKS.spirit);
      }
    } else if (t >= 0 && h.kind === 'howl') {
      ctx.translate(h.x, h.y);
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = clamp(1 - t * 2, 0, 1) * (1 - i * 0.2);
        ctx.strokeStyle = i % 2 ? '#ffffff' : '#3f9dff';
        ctx.lineWidth = 12 - i * 2;
        ctx.beginPath();
        ctx.arc(0, 0, clamp(60 + t * 900 - i * 34, 1, HOWL.reach), 0, 6.283);
        ctx.stroke();
      }
    } else if (t >= 0 && h.kind === 'chain' && h.holds) drawChain(h, t);
    ctx.restore();
  }
}
const AIM = 720; // how far ahead of a shard its line shows
function drawShard(h, t) {
  const fly = Math.max(0, t) * SHARD_SPEED,
    x = h.x + Math.cos(h.angle) * fly,
    y = h.y + Math.sin(h.angle) * fly,
    // It forms during the last half second.
    size = clamp(1 + t * 2, 0, 1) * (SHARD_R / 13);
  if (!size || !inView(x, y, t > 0 ? 130 : AIM + 40)) return;
  ctx.translate(x, y);
  ctx.rotate(h.angle);
  if (t > 0) {
    ctx.fillStyle = linear(-110, 0, 0, 0, '#3f9dff00', '#3f9dffaa');
    ctx.beginPath();
    ctx.moveTo(-110, 0);
    ctx.lineTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.fill();
  } else {
    // Where it is going to fly.
    ctx.strokeStyle = h.cub ? '#a54788c9' : '#20528adb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(AIM, 0);
    ctx.stroke();
  }
  ctx.scale(size, size);
  light(ctx, 4, 0, 46, '#2f8dffb0', 0.6, 0.3);
  ctx.fillStyle = '#dff6ff';
  ctx.strokeStyle = '#1f55b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(2, -11);
  ctx.lineTo(-24, 0);
  ctx.lineTo(2, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(-24, 0);
  ctx.stroke();
}
// The cold comes down as a sky full of ice; it lands exactly when the time is up. The places are always the same ones,
// and a cast spares those on its safe circles, so each cast works its list out once.
const icefalls = new WeakMap();
function iceOf(h) {
  let list = icefalls.get(h);
  if (!list) {
    list = [];
    for (let i = 0; i < 70; i++) {
      const a = hash2(i, 81) * 6.283,
        r = Math.sqrt(hash2(i, 82)) * den.r,
        x = den.x + Math.cos(a) * r,
        y = den.y + Math.sin(a) * r;
      if (!h.safe.some((s) => Math.hypot(x - s.x, y - s.y) < s.r + 14))
        list.push({ i, x, y, tall: 30 + hash2(i, 83) * 44, lean: (hash2(i, 84) - 0.5) * 20 });
    }
    icefalls.set(h, list);
  }
  return list;
}
function drawFallingIce(h, t) {
  const up = Math.max(0, -t) * 420,
    fade = t < 0 ? clamp(1 - up / 700, 0, 0.9) : clamp(1.1 - t, 0, 1);
  if (!fade) return;
  for (const { i, x, y, tall, lean } of iceOf(h)) {
    if (!inView(x, y, 60)) continue;
    ctx.globalAlpha = fade * 0.5;
    oval(ctx, x, y + 3, 12, 5, '#123a7c');
    ctx.globalAlpha = fade;
    ctx.fillStyle = i % 2 ? '#bfe8ff' : '#f2fbff';
    ctx.strokeStyle = '#2f6fc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (t < 0) {
      ctx.moveTo(x, y - up); // falling point first
      ctx.lineTo(x - 9, y - up - tall);
      ctx.lineTo(x + 9, y - up - tall);
    } else {
      ctx.moveTo(x - 12, y + 4);
      ctx.lineTo(x + lean, y - tall);
      ctx.lineTo(x + 12, y + 4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
function drawChain(h, t) {
  const a = slotById(h.pid)?.avatar;
  if (!a) return;
  const d = Math.hypot(a.x - h.x, a.y - h.y),
    strain = clamp(d / CHAIN.breaks, 0, 1),
    up = clamp(t * 5, 0, 1);
  // How far to run.
  ctx.strokeStyle = `rgba(47,111,208,${0.25 + strain * 0.45})`;
  ctx.lineWidth = 2;
  ctx.stroke(dashedRing(h.x, h.y, CHAIN.breaks, CHAIN.breaks, [6, 12]));
  oval(ctx, h.x, h.y, 34, 18, '#eef8ff');
  oval(ctx, h.x, h.y, 20, 10, '#2c5fae');
  for (const side of [-1, 0, 1]) {
    const sx = h.x + side * 26,
      sy = h.y + Math.abs(side) * 6,
      n = Math.max(5, Math.round(d / 17)),
      along = Math.atan2(a.y - sy, a.x - sx),
      shake = strain * 5 * Math.sin(state.time * 40 + side),
      bow = (34 * (1 - strain) + 6) * (side || 0.3);
    const linkX = (k) => sx + (a.x - sx) * k + shake * Math.sin(k * 3.14),
      linkY = (k) => sy + (a.y - sy) * k + bow * Math.sin(k * 3.14);
    // The glow: one soft band under the whole chain, not a blur for each of its links.
    ctx.strokeStyle = '#4fb0ff';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= n * up; i++) ctx.lineTo(linkX(i / n), linkY(i / n));
    for (const [width, strength] of [
      [28, 0.12],
      [18, 0.16],
    ]) {
      ctx.globalAlpha = strength;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3.5;
    for (let i = 0; i <= n * up; i++) {
      ctx.strokeStyle = strain > 0.75 ? '#ffffff' : i % 2 ? '#a9e2ff' : '#3f86ee';
      ctx.beginPath();
      ctx.ellipse(linkX(i / n), linkY(i / n), 9, i % 2 ? 3 : 6, along, 0, 6.283);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#dff6ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(a.x, a.y, 20, 11, 0, 0, 6.283);
  ctx.stroke();
}
