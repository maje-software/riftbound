// How the warning shapes on the ground look: they fill up, then flash. What they do: combat/shapes.js.
import { incomingShape } from '../combat/shapes.js';
import { player, state } from '../core/state.js';
import { beamAngle, shapes, waveRadius } from '../combat/shapes.js';
import { terrainZ } from '../world/elevation.js';
import { ctx } from './canvas.js';

function outline(s, grow = 1) {
  ctx.beginPath();
  if (s.kind === 'cone') {
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, s.r * grow, s.a - s.w, s.a + s.w);
    ctx.closePath();
  } else if (s.kind === 'donut') {
    // The safe middle is a circle of its own, which fill('evenodd') leaves open. Drawn in one go with the outer circle and
    // backwards from 0 to 6.283, it was a sliver of an arc: nothing was cut out, and a ring looked like a full disc.
    ctx.arc(0, 0, s.r0 + (s.r - s.r0) * grow, 0, 6.283);
    ctx.moveTo(s.r0, 0);
    ctx.arc(0, 0, s.r0, 0, 6.283);
  } else ctx.arc(0, 0, s.r * grow, 0, 6.283);
}
function strip(a, len, half) {
  const c = Math.cos(a),
    n = Math.sin(a);
  ctx.beginPath();
  ctx.moveTo(-n * half, c * half);
  ctx.lineTo(c * len - n * half, n * len + c * half);
  ctx.lineTo(c * len + n * half, n * len - c * half);
  ctx.lineTo(n * half, -c * half);
  ctx.closePath();
}
// Keep the outside edge fixed. The inner, pale line counts down to the hit.
function warningEdge(s, wait) {
  ctx.globalAlpha = 0.58 + 0.36 * wait;
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#230f28';
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = s.color;
  ctx.stroke();
}
function drawArea(s, wait, at) {
  if (at < 0) {
    ctx.globalAlpha = 0.16 + 0.1 * wait;
    outline(s);
    ctx.fill('evenodd');
    ctx.globalAlpha = 0.26;
    outline(s, wait);
    ctx.fill('evenodd');
    ctx.globalAlpha = 0.31 + 0.46 * wait;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffebcb';
    ctx.stroke();
    outline(s);
    warningEdge(s, wait);
    return;
  }
  ctx.globalAlpha = Math.max(0, 0.85 - at * 2.2);
  outline(s);
  ctx.fill('evenodd');
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.stroke();
}
function drawPool(s, wait, at) {
  const fade = at >= 0 ? Math.max(0, Math.min(1, (s.lasts - at) * 2)) : 0;
  ctx.globalAlpha = at >= 0 ? 0.34 * fade : 0.14 + wait * 0.12;
  outline(s);
  ctx.fill();
  ctx.globalAlpha = at >= 0 ? 0.8 * fade : 0.5;
  ctx.stroke();
  if (at < 0) return;
  for (let i = 0; i < 6; i++) {
    const k = (state.time * 0.9 + i / 6) % 1,
      a = i * 2.4 + s.x;
    ctx.globalAlpha = fade * (1 - k) * 0.8;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * s.r * 0.62, Math.sin(a) * s.r * 0.55 - k * 26, 4.5 * (1 - k) + 1, 0, 6.283);
    ctx.fill();
  }
}
function drawLine(s, wait, at) {
  ctx.globalAlpha = at >= 0 ? Math.max(0, 0.9 - at * 2.4) : 0.18 + 0.1 * wait;
  strip(s.a, s.len, s.half);
  ctx.fill();
  ctx.globalAlpha = at >= 0 ? Math.max(0, 0.9 - at * 2) : 0.4 + 0.5 * wait;
  ctx.stroke();
  if (at >= 0) return;
  warningEdge(s, wait);
  ctx.globalAlpha = 0.3;
  strip(s.a, s.len * wait, s.half * 0.55);
  ctx.fill();
  ctx.rotate(s.a);
  ctx.globalAlpha = 0.5 + 0.4 * wait;
  ctx.strokeStyle = '#ffe8b8';
  ctx.lineWidth = 2;
  const h = Math.min(10, s.half * 0.54);
  for (let x = 12 + ((wait * 110) % 55); x < s.len; x += 55) {
    ctx.beginPath();
    ctx.moveTo(x - h, -h);
    ctx.lineTo(x, 0);
    ctx.lineTo(x - h, h);
    ctx.stroke();
  }
}
function drawBeam(s, wait, at) {
  const a = beamAngle(s);
  if (at < 0) {
    ctx.globalAlpha = 0.25 + 0.5 * wait;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * s.len, Math.sin(a) * s.len);
    ctx.stroke();
    // Which way it will turn.
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, s.len * 0.5, a, a + Math.sign(s.spin) * 0.5 * wait, s.spin < 0);
    ctx.fill();
    return;
  }
  const thin = Math.min(1, Math.max(0, s.lasts - at + 0.3) * 3.3);
  for (const [w, alpha, color] of [
    [1.7, 0.22, s.color],
    [1, 0.7, s.color],
    [0.45, 1, '#fffdf0'],
  ]) {
    ctx.globalAlpha = alpha * thin;
    ctx.fillStyle = color;
    strip(a, s.len, s.half * w * (0.94 + 0.08 * Math.sin(state.time * 40)));
    ctx.fill();
  }
}
function drawWave(s, wait, at) {
  if (at < 0) {
    ctx.globalAlpha = 0.25 + 0.4 * wait;
    ctx.beginPath();
    ctx.arc(0, 0, (s.from || 0) + 26 + 10 * Math.sin(state.time * 9), 0, 6.283);
    ctx.stroke();
    return;
  }
  const r = waveRadius(s);
  if (r > s.until) return;
  const gaps = (s.gaps || []).map((g) => ((g % 6.283) + 6.283) % 6.283).sort((p, q) => p - q);
  for (const [w, alpha, color] of [
    [s.width, 0.42, s.color],
    [s.width * 0.42, 0.95, '#fffdf2'],
  ]) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    if (!gaps.length) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 6.283);
      ctx.stroke();
    }
    gaps.forEach((g, i) => {
      const next = i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + 6.283;
      ctx.beginPath();
      ctx.arc(0, 0, r, g + s.gap, Math.max(g + s.gap, next - s.gap));
      ctx.stroke();
    });
  }
}
const PAINT = {
  circle: drawArea,
  donut: drawArea,
  cone: drawArea,
  pool: drawPool,
  line: drawLine,
  beam: drawBeam,
  wave: drawWave,
};
// `light`: on bright floors the warnings need a dark edge.
export function drawShapes(inView, light = false, anchored = false) {
  for (const s of shapes) {
    if (!inView(s.x, s.y, (s.r || s.len || s.until || 100) + 60)) continue;
    ctx.save();
    ctx.translate(s.x, s.y - (anchored ? terrainZ(s.x,s.y) : 0));
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ctx.fillStyle = s.color;
    if (light) {
      ctx.shadowColor = '#3a1c08';
      ctx.shadowBlur = 6;
    }
    PAINT[s.kind](s, Math.min(1, s.age / s.delay), s.age - s.delay);
    ctx.restore();
  }
}

// High-contrast countdown over party spell effects. Leave the actual safe areas visible.
export function drawDanger() {
  if (!shapes.length) return;
  const warning = incomingShape();
  if(!warning) return;
  const {left,shape:s} = warning;
  ctx.save();
  ctx.translate(player.x,player.y-(player.z||0));
  ctx.lineJoin='round';
  const r=24+left*13;
  for(const [colour,width] of [['#180f18',7],['#ff6435',4],['#fff1c3',1.6]]){
    ctx.lineWidth=width;ctx.strokeStyle=colour;
    for(let i=0;i<4;i++){
      const start=Math.PI*i/2;
      ctx.beginPath();
      ctx.ellipse(0,3,r,r*.68,0,start+.12,start+1.45);
      ctx.stroke();
    }
  }
  const message=({donut:'RING',beam:'BEAM',pool:'POOL',wave:'WAVE',line:'LINE',cone:'CONE',circle:'BLAST'}[s.kind]||'MOVE')+'  '+Math.max(.1,left).toFixed(1)+'s';
  ctx.font='bold 13px Georgia';ctx.textAlign='center';
  ctx.fillStyle='#2e0c19f0';ctx.fillRect(-52,-99,104,23);
  ctx.strokeStyle='#ff9254';ctx.lineWidth=1.5;ctx.strokeRect(-52,-99,104,23);
  ctx.fillStyle='#fff2cf';ctx.fillText(message,0,-83);
  ctx.restore();
}
