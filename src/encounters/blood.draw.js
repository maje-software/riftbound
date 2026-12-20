// Blood God Amathis: drawing, cinematic, moons.
import { drawSovereign } from '../render/sovereigns.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { bloodApse, votives } from '../render/winterSites.js';
import { reapers } from '../render/regalia.js';
import { seal } from '../render/landscape.js';
import { clamp, hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { beamSegments, blood, eclipseGap, eclipseRadius, worldBloodAmount } from './blood.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { paintAmathis } from './amathis.draw.js';
import { terrainCanvas } from '../render/ground.js';
import { shadowSprite } from '../render/trees.js';

export function drawBloodMechanics() {
  ctx.save();
  if (blood.beam) {
    const b = blood.beam,
      active = b.age >= 1.35,
      segments = beamSegments(b);
    ctx.lineCap = 'round';
    for (const [x, y, xx, yy] of segments) {
      const dx = xx - x,
        dy = yy - y,
        len = Math.hypot(dx, dy) || 1,
        nx = -dy / len,
        ny = dx / len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(xx, yy);
      if (active) {
        ctx.strokeStyle = 'rgba(58,0,10,.42)';
        ctx.lineWidth = 56;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(125,0,26,.72)';
        ctx.lineWidth = 34;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(238,22,65,.86)';
        ctx.lineWidth = 16;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,173,147,.95)';
        ctx.lineWidth = 4;
        ctx.stroke();
        for (let t = 0.14; t < 1; t += 0.14) {
          const px = x + dx * t,
            py = y + dy * t,
            slump = 10 + 8 * Math.sin(state.time * 9 + t * 8 + (b.jitter || 0));
          ctx.strokeStyle = 'rgba(164,0,34,.58)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(px + nx * 8, py + ny * 8);
          ctx.quadraticCurveTo(px + nx * 4, py + ny * 4 + slump * 0.55, px, py + slump);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,76,102,.82)';
          ctx.beginPath();
          ctx.ellipse(px, py + slump + 4, 3.4, 5.8, 0, 0, 6.283);
          ctx.fill();
        }
      } else {
        ctx.setLineDash([14, 12]);
        ctx.lineDashOffset = -state.time * 42;
        ctx.strokeStyle = 'rgba(255,84,110,.9)';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  if (blood.special) {
    const q = blood.special,
      active = q.age >= 2;
    ctx.translate(q.x, q.y);
    ctx.fillStyle = 'rgba(32,0,8,.52)';
    ctx.beginPath();
    ctx.arc(0, 0, 65, 0, 6.283);
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const r = eclipseRadius(q, k),
        a = eclipseGap(q, k);
      ctx.beginPath();
      ctx.arc(0, 0, r, a + 0.55, a + Math.PI - 0.55);
      ctx.moveTo(Math.cos(a + Math.PI + 0.55) * r, Math.sin(a + Math.PI + 0.55) * r);
      ctx.arc(0, 0, r, a + Math.PI + 0.55, a + Math.PI * 2 - 0.55);
      ctx.strokeStyle = active ? 'rgba(130,0,30,.58)' : 'rgba(255,94,122,.42)';
      ctx.lineWidth = active ? 48 : 12;
      ctx.stroke();
      ctx.strokeStyle = active ? '#ff486c' : '#ffc2cc';
      ctx.lineWidth = active ? 8 : 2.6;
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const aa = a + 0.75 + i * (Math.PI / 3),
          sx = Math.cos(aa) * r,
          sy = Math.sin(aa) * r,
          dr = active ? 16 : 9;
        ctx.strokeStyle = active ? 'rgba(155,0,33,.65)' : 'rgba(255,111,139,.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx * 1.02, sy + dr * 0.35, sx * 0.98, sy + dr);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#ff5f77';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 58 + Math.sin(state.time * 4) * 7, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = '#ffd5d8';
    ctx.font = 'bold 13px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(active ? 'BLOOD ECLIPSE' : 'BLOOD ECLIPSE · ' + Math.max(0, 2 - q.age).toFixed(1), 0, 5);
  }
  ctx.restore();
}
export function drawBloodGround() {
  const a = blood.altar;
  if (a && Math.abs(a.x - cam.x - W / 2) < W / 2 + 424 && Math.abs(a.y - cam.y - H / 2) < H / 2 + 424)
    bloodApse(ctx, a, state.time, worldBloodAmount());
  if (a && Math.abs(a.x - cam.x - W / 2) < W / 2 + 100 && Math.abs(a.y - cam.y - H / 2) < H / 2 + 100) {
    ctx.save();
    ctx.translate(a.x, a.y);
    if (!seal(blood.state === 'hidden')) {
      ctx.fillStyle = '#150a13';
      ctx.strokeStyle = '#643044';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 39, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = blood.state === 'hidden' ? '#a43e52' : '#f34d66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const p = (i * Math.PI * 3) / 4;
        const x = Math.cos(p) * 29,
          y = Math.sin(p) * 29;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const p = (i * Math.PI) / 4;
        ctx.fillStyle = '#512333';
        ctx.fillRect(Math.cos(p) * 43 - 4, Math.sin(p) * 43 - 4, 8, 8);
      }
      ctx.fillStyle = '#e06a78';
      ctx.beginPath();
      ctx.arc(0, 0, 4 + Math.sin(state.time * 2) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (blood.state === 'hidden') {
        ctx.strokeStyle = '#f55b6a99';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 35, 0, 6.283);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = 'bold 11px Georgia';
        ctx.fillStyle = '#ff9a9e';
        ctx.fillText('BLOOD ALTAR', 0, -53);
        ctx.font = '10px system-ui';
        ctx.fillStyle = '#d8a1aa';
        ctx.fillText('Step onto the seal', 0, 59);
      }
    }
    ctx.restore();
  }
  for (const m of blood.marks) {
    if (m.x + m.r < cam.x || m.x - m.r > cam.x + W || m.y + m.r < cam.y || m.y - m.r > cam.y + H) continue;
    const prog = clamp(1 - m.left / m.total, 0, 1);
    ctx.save();
    ctx.translate(m.x, m.y);
    const g = ctx.createRadialGradient(-m.r * 0.2, -m.r * 0.24, 4, 0, 0, m.r);
    g.addColorStop(0, m.hit ? '#ff9aab' : '#80142f');
    g.addColorStop(0.58, m.hit ? '#cf143f' : '#4b0618');
    g.addColorStop(1, 'rgba(20,0,6,.18)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = m.hit ? '#ffd3d8' : '#ff476b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(8, m.r * prog), 0, Math.PI * 2);
    ctx.strokeStyle = m.hit ? '#ffe7eb' : '#ff9fb0';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let d = 0; d < 4; d++) {
      const a = d * 1.57 + Math.sin(state.time * 2 + d + m.r) * 0.4,
        len = m.r * 0.26 + prog * 8 + (d % 2 ? 6 : 0),
        drop = 10 + prog * 16 + d * 3;
      ctx.strokeStyle = m.hit ? 'rgba(255,200,205,.55)' : 'rgba(180,12,46,.78)';
      ctx.lineWidth = 2.2 - d * 0.25;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len * 0.65);
      ctx.quadraticCurveTo(
        Math.cos(a) * len * 0.85,
        Math.sin(a) * len * 0.9 + drop * 0.45,
        Math.cos(a) * len * 0.72,
        Math.sin(a) * len + drop,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
}
let trueBloodSprite = null;
function getTrueBloodSprite() {
  if (trueBloodSprite) return trueBloodSprite;
  const c = terrainCanvas(560, 600),
    g = c.getContext('2d');
  g.translate(280, 285);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Fragmented wings and branching, hooked chitin surround an asymmetric heart.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996,
      ex = Math.cos(a) * 205,
      ey = Math.sin(a) * 205;
    g.beginPath();
    g.moveTo(Math.cos(a) * 37, Math.sin(a) * 40);
    g.bezierCurveTo(ex * 0.95 - ey * 0.35, ey * 0.65 + ex * 0.15, ex * 0.65, ey * 0.95, ex, ey);
    g.bezierCurveTo(ex * 0.62, ey * 0.62, ex * 0.44 + ey * 0.28, ey * 0.36 - ex * 0.22, Math.cos(a) * 30, Math.sin(a) * 35);
    g.closePath();
    const gr = g.createLinearGradient(0, 0, ex, ey);
    gr.addColorStop(0, '#5c152c');
    gr.addColorStop(0.58, '#200b20');
    gr.addColorStop(1, '#ae4359');
    g.fillStyle = gr;
    g.fill();
    g.strokeStyle = '#d47b885f';
    g.lineWidth = 2;
    g.stroke();
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.39996,
      ex = Math.cos(a) * (135 + (i % 4) * 23),
      ey = Math.sin(a) * (170 + (i % 3) * 20);
    g.beginPath();
    g.moveTo(Math.cos(a) * 40, Math.sin(a) * 50);
    g.bezierCurveTo(ex * 0.6 + ey * 0.6, ey * 0.45 - ex * 0.5, ex * 0.9 - ey * 0.25, ey * 0.9 + ex * 0.35, ex, ey);
    g.lineWidth = 8 + (i % 4) * 2;
    g.strokeStyle = '#210b1a';
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = '#913344';
    g.stroke();
  }
  const body = g.createRadialGradient(-24, -36, 6, 0, 5, 120);
  body.addColorStop(0, '#a65b59');
  body.addColorStop(0.32, '#631d34');
  body.addColorStop(0.72, '#2d1324');
  body.addColorStop(1, '#100916');
  g.fillStyle = body;
  g.strokeStyle = '#af5261';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-62, -95);
  g.bezierCurveTo(-114, -65, -112, 7, -64, 52);
  g.bezierCurveTo(-38, 101, 29, 125, 56, 65);
  g.bezierCurveTo(101, 18, 102, -68, 38, -92);
  g.bezierCurveTo(5, -122, -39, -117, -62, -95);
  g.closePath();
  g.fill();
  g.stroke();
  for (let i = 0; i < 64; i++) {
    const a = i * 2.39996,
      r = 24 + hash2(i, 9) * 57,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r * 1.2;
    g.strokeStyle = i % 3 ? '#d36c7955' : '#180913aa';
    g.lineWidth = 1 + hash2(i, 3) * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.sin(a) * 15, y + 12, x * 0.8, y + 25);
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996,
      r = 44 + hash2(i, 8) * 34,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r * 1.1;
    g.fillStyle = '#120713';
    g.beginPath();
    g.ellipse(x, y, 10, 6, a, 0, 6.283);
    g.fill();
    g.fillStyle = '#ff927b';
    g.beginPath();
    g.ellipse(x, y, 5.5, 2.4, a, 0, 6.283);
    g.fill();
  }
  const eye = g.createRadialGradient(0, -8, 3, 0, -8, 45);
  eye.addColorStop(0, '#fff6cc');
  eye.addColorStop(0.19, '#ffac72');
  eye.addColorStop(0.43, '#ff304f');
  eye.addColorStop(1, '#5c092d00');
  g.fillStyle = eye;
  g.fillRect(-45, -53, 90, 90);
  g.fillStyle = '#190511';
  g.beginPath();
  g.ellipse(0, -8, 7, 20, -0.25, 0, 6.283);
  g.fill();
  return (trueBloodSprite = c);
}
function drawTrueBlood(e) {
  const b = Math.sin(state.time * 1.8) * 9;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.drawImage(shadowSprite, -125, -43, 250, 90);
  ctx.translate(0, -90 - b);
  const q = 1.05 + Math.sin(state.time * 0.9) * 0.025;
  ctx.scale(q, q);
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996,
      ex = Math.cos(a + Math.sin(state.time * 0.8 + i) * 0.14) * (170 + (i % 3) * 29),
      ey = Math.sin(a) * (135 + (i % 4) * 23) + 55;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 50);
    ctx.bezierCurveTo(
      ex * 0.35 + Math.sin(state.time * 1.4 + i) * 55,
      ey * 0.2,
      ex * 0.7,
      ey * 0.8 + Math.cos(state.time + i) * 35,
      ex,
      ey,
    );
    ctx.strokeStyle = '#210b1edc';
    ctx.lineWidth = 12 - (i % 3) * 2;
    ctx.stroke();
    ctx.strokeStyle = '#a52f4b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.strokeStyle = '#ec355c91';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(
      0,
      -30,
      155 + i * 21,
      132 + i * 18,
      i * 0.5,
      state.time * (i % 2 ? -0.3 : 0.4) + i,
      state.time * (i % 2 ? -0.3 : 0.4) + i + 4.8,
    );
    ctx.stroke();
  }
  ctx.drawImage(getTrueBloodSprite(), -280, -285);
  ctx.fillStyle = '#fff0c7';
  ctx.globalAlpha = 0.6 + Math.sin(state.time * 4) * 0.25;
  ctx.beginPath();
  ctx.arc(0, -8, 5, 0, 6.283);
  ctx.fill();
  ctx.restore();
}
// A shared pair of wing cycles lets a full mirror pack keep its own movement and spawn fades.
function drawGod(e, mir, transformed) {
  if (!trialEnabled) return false;
  const phase = blood.phase || 1,
    t = state.time,
    a = (mir ? e.attackIn : blood.attackIn) ?? 1;
  const ray = !mir && blood.beam;
  const charge = ray && ray.age < 1.35 ? clamp(ray.age / 1.35, 0, 1) : 0;
  const cycle = mir ? 3.6 - phase * 0.28 + (e.seed || 0) * 0.12 : [0, 2.8, 2.4, 2.05, 1.65][phase];
  const wind = Math.max(charge, clamp(1 - a / 0.69, 0, 1)),
    strike = clamp(1 - (cycle - a) / 0.41, 0, 1);
  const unfold = transformed ? 1 - clamp((blood.transform || 0) / 3, 0, 1) : 0;
  const size = mir ? 1.03 : transformed ? 1.66 + 0.5 * unfold : 1.53 + phase * 0.067;
  const side = mir ? (e.orbitSlot || 0) % 2 : 0;
  const bob = Math.sin(t * 2.4 + (e.seed || 0)) * size * 2.8;
  const key = mir ? 'bloodMirror' : transformed ? 'redApotheosis' : 'amathis';
  ctx.save();
  ctx.translate(e.x, e.y);
  if (transformed) ctx.drawImage(shadowSprite, -125, -43, 250, 90);
  if (mir) ctx.globalAlpha *= e.grace > 0 ? 0.28 + 0.48 * (1 - e.grace / 2) : 0.86;
  if (!mir) votives(ctx, 0, -54 * size - bob, t, size, wind, phase);
  // Mirrors share pose work. Their per-entity charge sparks and hit flashes still track their own timers.
  const painted = drawSovereign(ctx, e, key, {
    owner: mir ? 'reflected.' + side : key,
    detail: mir ? 2 : undefined,
    t: t + side * 1.36,
    action: mir ? 'reflection' : ray ? 'ray' : 'volley',
    rayAngle: ray ? ray.angle : undefined,
    focus: ray ? clamp(Math.min(ray.age, 6.35 - ray.age) * 3, 0, 1) : 0,
    scale: size,
    phase,
    unfold,
    face: mir ? (side ? -0.23 : 0.23) : 0.115 * Math.sin(t * 1.3),
    elev: transformed ? 0.1 : 0.21,
    wind: mir ? 0 : wind,
    strike: mir ? 0 : strike,
    flinch: mir ? 0 : clamp((e.hit || 0) * 8, 0, 1),
    y: 2 - bob,
    key: 1.54,
  });
  if (mir && (wind > 0.12 || e.hit > 0)) {
    ctx.globalAlpha *= e.hit > 0 ? 0.88 : 0.38 + wind * 0.48;
    ctx.fillStyle = e.hit > 0 ? '#fff4ee' : '#ff5d62';
    ctx.beginPath();
    ctx.arc(0, -24 - bob, 3 + wind * 2, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
  return painted;
}
export function drawBloodEntity(e) {
  if (!trialEnabled && e.kind === 'amathis') reapers(e);
  if (e.kind === 'amathis' && blood.phase === 4) {
    if (!drawGod(e, false, true)) drawTrueBlood(e);
    return;
  }
  const mir = e.kind === 'bloodMirror',
    q = mir ? 0.62 : 1.1,
    bob = Math.sin(state.time * 2.4 + e.seed) * 7;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = '#050007a0';
  ctx.beginPath();
  ctx.ellipse(0, 6, (trialEnabled && mir ? 44 : 65) * q, (trialEnabled && mir ? 16 : 24) * q, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();
  if (!drawGod(e, mir, false)) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.translate(0, -50 * q - bob);
    ctx.scale(q, q);
    ctx.globalAlpha = e.hit > 0 ? 0.7 : mir ? (e.grace > 0 ? 0.28 + 0.48 * (1 - e.grace / 2) : 0.76) : 1;
    ctx.strokeStyle = mir ? '#b62a5d' : '#ff4b67';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -35, 110, 104, 0, state.time * 0.8 + e.seed, state.time * 0.8 + e.seed + 4.7);
    ctx.stroke();
    ctx.scale(0.82, 0.82);
    paintAmathis(state.time + e.seed, { pale: mir, rage: e.windup > 0 || blood.beam ? 1 : 0 });
    ctx.restore();
  }
  if (mir) {
    if (e.grace > 0) {
      ctx.save();
      ctx.strokeStyle = '#ffd7e0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 36, -Math.PI / 2, -Math.PI / 2 + (6.283 * e.grace) / 2);
      ctx.stroke();
      ctx.restore();
    }
    const top = e.y - (trialEnabled ? 71 : 110);
    ctx.fillStyle = '#170717';
    ctx.fillRect(e.x - 21, top - 1, 42, 6);
    ctx.fillStyle = '#f34d67';
    ctx.fillRect(e.x - 20, top, (40 * e.hp) / e.max, 4);
    ctx.fillStyle = '#ffd1b7';
    ctx.fillRect(e.x - 20, top, (40 * e.hp) / e.max, 1);
  }
}
const moonPale = new Image(),
  moonRed = new Image();
export function drawBloodScreen() {
  const s = blood.state;
  ctx.save();
  if (s === 'summoning') {
    const a = blood.age,
      z = clamp(a / 3.65, 0, 1),
      smooth = z * z * (3 - 2 * z),
      r = Math.min(W, H) * (0.055 + 0.39 * smooth),
      cx = W / 2,
      cy = H * 0.43;
    ctx.fillStyle = '#05040d';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 125; i++) {
      const x = hash2(i, 4) * W,
        y = hash2(i, 7) * H;
      ctx.globalAlpha = 0.3 + hash2(i, 3) * 0.6;
      ctx.fillStyle = '#c3ccde';
      ctx.fillRect(x, y, 1 + hash2(i, 12) * 1.6, 1 + hash2(i, 12) * 1.6);
    }
    ctx.globalAlpha = 1;
    const red = clamp((a - 1.1) / 2.2, 0, 1),
      halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.65);
    halo.addColorStop(0, '#0000');
    halo.addColorStop(0.54, `rgba(240,${Math.round(160 * (1 - red))},${Math.round(150 * (1 - red))},.25)`);
    halo.addColorStop(1, '#0000');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - r * 1.65, cy - r * 1.65, r * 3.3, r * 3.3);
    if (moonPale.complete && moonPale.naturalWidth) {
      ctx.drawImage(moonPale, cx - r, cy - r, r * 2, r * 2);
      if (moonRed.complete && moonRed.naturalWidth) {
        ctx.globalAlpha = red;
        ctx.drawImage(moonRed, cx - r, cy - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
      }
    }
    if (a > 3.45) {
      ctx.strokeStyle = '#ff485b99';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        let ang = i * 2.39996;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r * 0.99, cy + Math.sin(ang) * r * 0.99);
        for (let k = 1; k <= 5; k++) {
          const q = ang + Math.sin(i + k * 4) * 0.07;
          ctx.lineTo(cx + Math.cos(q) * r * (1 + k * 0.1), cy + Math.sin(q) * r * (1 + k * 0.1));
        }
        ctx.stroke();
      }
    }
    if (trialEnabled && a > 3.12) {
      // A distant silhouette crosses the moon and unfurls its wings on the descent.
      const arc = clamp((a - 3.12) / 3.08, 0, 1);
      const emerge = 1 - (1 - arc) ** 2;
      const scale = Math.min(r / 91, W / 203) * (0.13 + 0.83 * emerge + 0.2 * arc ** 8);
      ctx.save();
      ctx.translate(cx, cy + scale * (48 + Math.sin(a * 3.3) * 3) - r * 0.48 * (1 - emerge));
      ctx.globalAlpha = clamp(arc * 4, 0, 1);
      votives(ctx, 0, -54 * scale, a, scale, arc, 1);
      drawSovereign(ctx, null, 'amathis', {
        owner: 'overMoon',
        action: 'summon',
        t: a,
        scale,
        face: -0.59 * (1 - emerge),
        elev: 0.05,
        wind: clamp(arc * 2, 0, 1),
        strike: arc ** 12,
        key: 0.45 + 0.83 * emerge,
        phase: 1,
      });
      ctx.restore();
    }
    ctx.fillStyle = '#07040de8';
    ctx.fillRect(0, H * 0.81, W, H * 0.19);
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.min(43, W * 0.065)}px Georgia`;
    ctx.fillStyle = '#ffd5ce';
    ctx.fillText(a < 3.25 ? 'THE SKY HAS OPENED' : 'BLOOD GOD AMATHIS', W / 2, H * 0.87);
    ctx.font = 'bold 13px Georgia';
    ctx.fillStyle = '#ed788b';
    ctx.fillText(a < 3.25 ? 'THE ALTAR CALLS TO THE MOON' : 'THE FRACTURED SOVEREIGN', W / 2, H * 0.87 + 26);
    ctx.font = 'bold 11px system-ui';
    ctx.fillStyle = '#d6a1ac';
    ctx.fillText('SPACE · SKIP CINEMATIC', W / 2, Math.min(H - 9, H * 0.87 + 48));
  } else {
    const fight = s === 'fighting',
      after = s === 'defeated' && blood.after > 0;
    const r = 24,
      cx = W - 52,
      cy = Math.min(H * 0.36, 220);
    if (fight || after) {
      const red = worldBloodAmount();
      ctx.fillStyle = `rgba(136,0,23,${red * (0.12 + blood.phase * 0.023)})`;
      ctx.fillRect(0, 0, W, H);
    }
    // A red seal belongs to the active encounter. The ordinary moon is part of the sky and the minimap clock.
    if ((fight || after) && moonRed.complete && moonRed.naturalWidth) {
      ctx.globalAlpha = 0.95;
      ctx.drawImage(moonRed, cx - r, cy - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
    }
    if (fight && blood.transform > 0) {
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.min(34, W * 0.05)}px Georgia`;
      ctx.fillStyle = '#ffe0e2';
      ctx.fillText('THE TRUE FORM UNFOLDS', W / 2, H * 0.28);
    }
    if (after) {
      ctx.globalAlpha = Math.min(1, blood.after / 2);
      ctx.textAlign = 'center';
      ctx.font = 'italic 18px Georgia';
      ctx.fillStyle = '#fbc4d2';
      ctx.fillText('…the blood remembers…', W / 2, H * 0.32);
      ctx.globalAlpha = 1;
    }
  }
  if (blood.flash > 0) {
    ctx.fillStyle = `rgba(255,50,84,${blood.flash * 0.12})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (blood.voiceTime > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia';
    ctx.fillStyle = '#ffafbd';
    ctx.fillText(blood.voice, W / 2, H * 0.76);
  }
  ctx.restore();
}

// Runs once at startup, called by main.js.
export function setupBloodDraw() {
  moonPale.src = globalThis.__riftArt?.['moon-pale'] || 'assets/moon-pale.webp';
  moonRed.src = globalThis.__riftArt?.['moon-red'] || 'assets/moon-red.webp';
}
