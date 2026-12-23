// NULL and the Pale Exile: drawing.
import { front } from '../render/spellfront.js';
import { singularity } from '../render/singularity.js';
import { MATRIARCH_DEN, SOUTHLANDS, TRANSITION, sporeBorder, whiteBorder } from '../core/constants.js';
import { state } from '../core/state.js';
import { HOLE, RING, voidEncounter, voidFight, voidRingGap, voidRingRadius } from './null.js';
import { H, W, cam, ctx, stillCanvas } from '../render/canvas.js';
import { dashedRing } from '../render/dashes.js';
import { landClear } from '../world/city.js';

let voidHoleSprite;
export function drawVoidEntity(e) {
  singularity(e, voidEncounter);
}
let paleDecor, altarRings; // the dashes around the altar
export function drawPaleLand() {
  if (cam.x + W < whiteBorder - TRANSITION || cam.x > sporeBorder + TRANSITION) return;
  const v = voidEncounter;
  ctx.save();
  for (const o of paleDecor) {
    if (o.x < cam.x - 80 || o.x > cam.x + W + 80 || o.y < cam.y - 150 || o.y > cam.y + H + 80) continue;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.fillStyle = '#51536132';
    ctx.beginPath();
    ctx.ellipse(10, 8, o.r * 1.2, o.r * 0.4, 0.2, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#ece9e3';
    ctx.strokeStyle = '#a09ba6';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-o.r * 0.6, 0);
    ctx.lineTo(-o.r * 0.22, -o.r * 0.9);
    ctx.lineTo(Math.sin(o.a) * o.r * 0.4, -o.r * 2.8);
    ctx.lineTo(o.r * 0.48, -o.r * 0.5);
    ctx.lineTo(o.r * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (Math.abs(v.x - cam.x - W / 2) < W / 2 + 300 && Math.abs(v.y - cam.y - H / 2) < H / 2 + 300) {
    ctx.translate(v.x, v.y);
    ctx.fillStyle = '#39344235';
    ctx.beginPath();
    ctx.arc(0, 0, 240, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#60566c';
    ctx.lineWidth = 2;
    ctx.stroke((altarRings ??= dashedRing(0, 0, 235, 235, [5, 10], 0, 0, 6.283, dashedRing(0, 0, 105, 105, [5, 10]))));
    ctx.strokeStyle = '#383040';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 170, 0, 6.283);
    ctx.stroke();
    if (v.state === 'dormant' && Math.abs(v.orbit) > 0.01) {
      ctx.strokeStyle = '#9c51db';
      ctx.lineWidth = 7;
      const a = v.lastAngle ?? 0;
      ctx.beginPath();
      ctx.arc(0, 0, 170, a - v.orbit, a, v.orbit < 0);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * 6.283) / 12;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#29232e';
      ctx.fillRect(165, -5, 10, 10);
      ctx.restore();
    }
    ctx.fillStyle = '#0b0910';
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 42, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#23182d';
    ctx.strokeStyle = '#87718f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-45, 6);
    ctx.lineTo(-28, -35);
    ctx.lineTo(0, -62);
    ctx.lineTo(28, -35);
    ctx.lineTo(45, 6);
    ctx.lineTo(0, 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(voidHoleSprite, -32, -57, 64, 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#302538';
    ctx.font = 'bold 20px Georgia';
    ctx.fillText('THE BLACK ALTAR', 0, -255);
    ctx.font = 'bold 12px system-ui';
    ctx.fillText(
      v.state === 'recovering'
        ? 'NULL REFORMS · ' + Math.ceil(v.returnIn) + 's'
        : v.state === 'dormant'
          ? 'WALK ONE FULL CIRCLE AROUND THE ALTAR'
          : 'THE VOID IS OPEN',
      0,
      -235,
    );
  }
  ctx.restore();
}
// The dashed edge of a hole's pull. The holes come in a few sizes, and each keeps its own.
const pullRings = new Map();
function pullRing(r) {
  let ring = pullRings.get(r);
  if (!ring) {
    if (pullRings.size > 40) pullRings.clear();
    pullRings.set(r, (ring = dashedRing(0, 0, r, r, [8, 12])));
  }
  return ring;
}
export function drawVoidHazards() {
  const v = voidEncounter;
  ctx.save();
  for (const h of v.holes) {
    if (h.x + h.r * 2.4 < cam.x || h.x - h.r * 2.4 > cam.x + W || h.y + h.r * 2.4 < cam.y || h.y - h.r * 2.4 > cam.y + H)
      continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    const live = h.age >= HOLE.opens,
      collapse = h.age >= HOLE.shuts;
    ctx.strokeStyle = live ? '#3c2b5770' : '#684e83';
    ctx.lineWidth = 2;
    ctx.stroke(pullRing(h.r * HOLE.pull));
    if (!live) {
      ctx.fillStyle = '#160a2920';
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, 6.283);
      ctx.fill();
      ctx.strokeStyle = '#4d2b74';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, h.r, -Math.PI / 2, -Math.PI / 2 + (6.283 * h.age) / HOLE.opens);
      ctx.stroke();
    } else {
      const r = h.r * (collapse ? 1.35 : 1);
      ctx.globalAlpha = collapse ? Math.max(0, 1 - (h.age - HOLE.shuts) / (HOLE.gone - HOLE.shuts)) : 1;
      ctx.drawImage(voidHoleSprite, -r, -r, r * 2, r * 2);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 0 ? '#21172d' : '#8b65bc';
        ctx.lineWidth = i === 0 ? 6 : 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (0.72 + i * 0.13), r * (0.29 + i * 0.2), state.time * 4 * (i % 2 ? -1 : 1) + h.seed + i, 0, 5.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#050309';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * HOLE.core, 0, 6.283);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const q of v.rings) {
    if (q.age < 0) continue;
    const r = voidRingRadius(q),
      a = voidRingGap(q);
    ctx.save();
    ctx.translate(q.x, q.y);
    const live = q.age >= RING.waits,
      f = Math.min(1, q.age / RING.waits);
    for (const angle of [a, a + Math.PI]) {
      // The two portals turn with the wave. Keep them clear right down to the hit test.
      front('void', r, angle + RING.gap, angle + Math.PI - RING.gap, live ? RING.half : 5 + 16 * f, live, f, angle);
      if (!live) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 87 * (1 - f), angle + RING.gap, angle + Math.PI - RING.gap);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#492373';
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
export function drawVoidScreen() {
  const v = voidEncounter;
  if (!voidFight.busy() && v.flash <= 0) return;
  ctx.save();
  if (v.state === 'summoning') {
    ctx.fillStyle = `rgba(8,4,18,${0.24 + v.age * 0.15})`;
    ctx.fillRect(0, 0, W, H);
    const r = Math.min(W, H) * (0.12 + v.age * 0.08);
    ctx.drawImage(voidHoleSprite, W / 2 - r, H / 2 - r, r * 2, r * 2);
    ctx.fillStyle = '#f3eaff';
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.min(40, W * 0.06)}px Georgia`;
    ctx.fillText('N U L L', W / 2, H * 0.2);
    ctx.font = '13px system-ui';
    ctx.fillText('THE THING BETWEEN WORLDS', W / 2, H * 0.2 + 25);
  } else if (v.flash > 0) {
    ctx.fillStyle = `rgba(38,13,62,${v.flash * 0.24})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

// Runs once at startup, called by main.js.
export function setupNullDraw() {
  // Cached singularity art. Rotating accretion rings and animated tendrils are layered on top.
  voidHoleSprite = stillCanvas(192, 192);
  {
    const g = voidHoleSprite.getContext('2d'),
      gr = g.createRadialGradient(96, 96, 12, 96, 96, 95);
    gr.addColorStop(0, '#020106');
    gr.addColorStop(0.43, '#020106');
    gr.addColorStop(0.51, '#7654b6');
    gr.addColorStop(0.57, '#e4d8ff');
    gr.addColorStop(0.64, '#48316e');
    gr.addColorStop(0.81, '#22143380');
    gr.addColorStop(1, '#180d2900');
    g.fillStyle = gr;
    g.fillRect(0, 0, 192, 192);
  }
  paleDecor = Array.from({ length: 155 }, (_, i) => ({
    x: whiteBorder + 100 + ((i * 317) % (sporeBorder - whiteBorder - 200)),
    y: 80 + ((i * 587) % (SOUTHLANDS - 180)),
    r: 12 + (i % 8) * 4,
    a: i * 2.39996,
  })).filter(
    (o) =>
      landClear(o.x, o.y, 30) &&
      Math.hypot(o.x - voidEncounter.x, o.y - voidEncounter.y) > 300 &&
      Math.hypot(o.x - MATRIARCH_DEN.x, o.y - MATRIARCH_DEN.y) > MATRIARCH_DEN.r + 90,
  );
}
