// How the warning shapes on the ground look: they fill up, then flash. What they do: combat/shapes.js.
import { drawBlades, drawGate, drawSeal } from './reckoning.js';
import { beam, front } from './spellfront.js';
import { AFTERGLOW, FLASH, incomingShape, beamAngle, shapes, waveRadius, sweepExtent } from '../combat/shapes.js';
import { player, state } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { ctx, zoom } from './canvas.js';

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
// Along the current path: the colour of the shape on a dark line, so that it shows on any ground.
function edge(colour) {
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#230f28';
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = colour;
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
    // The outside edge stays where it is; the inner, pale line counts down to the hit.
    outline(s);
    ctx.globalAlpha = 0.58 + 0.36 * wait;
    edge(s.color);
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
  edge(s.color);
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
  ctx.rotate(s.a);
  beam(s.school, 0, s.len, s.half, wait, at >= 0, 1 - Math.max(0, at - FLASH) / AFTERGLOW);
}
function drawBeam(s, wait, at) {
  ctx.rotate(beamAngle(s));
  if(at<0 && s.spin) {
    // Forecast the rotation without filling the safe side of the lane.
    ctx.save();
    ctx.globalAlpha=.34;
    ctx.beginPath();
    ctx.arc(0,0,s.len*.46,0,Math.sign(s.spin)*.5*wait,s.spin<0);
    ctx.stroke();
    ctx.restore();
  }
  beam(s.school, 0, s.len, s.half, wait, at >= 0, 1 - Math.max(0, at - s.lasts) / AFTERGLOW);
}
function drawWave(s, wait, at) {
  const r=at<0 ? (s.from||0)+22 : waveRadius(s);
  if(r>s.until)return;
  const tau=Math.PI*2;
  const gaps=(s.gaps||[]).map(x=>(x%tau+tau)%tau).sort((a,b)=>a-b);
  const arc = (a, b) => front(s.school, r, a, b, s.width * 0.5, at >= 0, wait);
  if(!gaps.length)arc(0,tau);
  gaps.forEach((a,i)=>arc(a+s.gap,(gaps[i+1]??gaps[0]+tau)-s.gap));
}
const PAINT = {
  blades: drawBlades,
  gate: drawGate,
  circle: drawArea,
  donut: drawArea,
  cone: drawArea,
  pool: drawPool,
  line: drawLine,
  beam: drawBeam,
  wave: drawWave,
};
// anchored: the floor is painted flat and laid on the hills afterwards, so the shapes start at its height.
export function drawShapes(inView, anchored = false, bosses = false) {
  for (const s of shapes) {
    if (!!s.reckoning !== bosses || (bosses && s.age < 0)) continue;
    const reach = s.kind === 'gate' || s.kind === 'blades' ? sweepExtent(s) : s.reach || s.r || s.len || s.until || 100;
    if (!inView(s.x, s.y, reach + 60)) continue;
    ctx.save();
    ctx.translate(s.x, s.y - (bosses ? s.z || 0 : anchored ? terrainZ(s.x, s.y) : 0));
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ctx.fillStyle = s.color;
    if (bosses && (s.kind === 'circle' || s.kind === 'donut')) drawSeal(s);
    PAINT[s.kind](s, Math.min(1, s.age / s.delay), s.age - s.delay);
    ctx.restore();
  }
}

// High-contrast countdown round the player at this screen, over party spell effects: drawParty() ends with it.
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
  // ORISON keeps the danger ring at the feet and the cast names on the boss bar.
  if (s.emitter != null) {
    ctx.restore();
    return;
  }
  if (s.reckoning) {
    bossCountdown(s, left);
    ctx.restore();
    return;
  }
  const message=({donut:'RING',beam:'BEAM',pool:'POOL',wave:'WAVE',line:'LINE',cone:'CONE',circle:'BLAST'}[s.kind]||'MOVE')+'  '+Math.max(.1,left).toFixed(1)+'s';
  ctx.font='bold 13px Georgia';ctx.textAlign='center';
  ctx.fillStyle='#2e0c19f0';ctx.fillRect(-52,-99,104,23);
  ctx.strokeStyle='#ff9254';ctx.lineWidth=1.5;ctx.strokeRect(-52,-99,104,23);
  ctx.fillStyle='#fff2cf';ctx.fillText(message,0,-83);
  ctx.restore();
}

// Tapered cast plate with an explicit escape cue. Keep it readable when the camera pulls back.
const escapeCue = { circle: 'OUT', donut: 'IN', gate: 'GAP', blades: 'DODGE', beam: 'TURN', line: 'DODGE', pool: 'OUT' };
function bossCountdown(s, left) {
  ctx.translate(0, -89);
  const scale = Math.min(1.65, Math.max(1, 1 / zoom));
  ctx.scale(scale, scale);
  const urgent = left < 0.34;
  const col = urgent ? '#ff673f' : s.color;
  ctx.font = 'bold 13px Georgia';
  const title = s.label.toUpperCase();
  const w = Math.ceil(ctx.measureText(title).width / 2) + 55;
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.lineTo(-w + 11, -13);
  ctx.lineTo(w - 11, -13);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 11, 13);
  ctx.lineTo(-w + 11, 13);
  ctx.closePath();
  ctx.fillStyle = '#140e1cf7';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1a0918';
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = col;
  ctx.stroke();
  const span = (w - 11) * (1 - left / 0.85);
  ctx.fillStyle = col;
  ctx.fillRect(-span, 10, 2 * span, 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6d3';
  ctx.fillText(title, 5, 4);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = col;
  ctx.fillText(escapeCue[s.kind], 31 - w, 4, 39);
  ctx.fillStyle = urgent ? '#ffb092' : '#fff6d3';
  ctx.fillText(Math.max(0.1, left).toFixed(1) + 's', w - 25, 4);
}
