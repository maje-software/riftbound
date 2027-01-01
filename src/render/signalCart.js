// Emberwatch's wrecked signal cart, the restored beacon and an answering flare from the north palisade.
import { drawHeirloom } from './heirlooms.js';
import { progress } from '../core/record.js';
import { state } from '../core/state.js';
import { towers } from '../world/emberwatch.js';
import { ctx } from './canvas.js';
import { light } from './gradients.js';
import { atelier } from './hamlets.js';
import { drawSprite, finishSprite, startSprite } from './sprites.js';

const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const brass = '#c98438',
  gold = '#ffcc64',
  glint = '#fff1a6';
const art = [];
function bakeCart(lit) {
  const g = startSprite('brush');
  const { tile, line, oval, block, ink } = atelier(g);
  g.scale(2, 2);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  function wheel(x, y, flat) {
    g.save();
    g.translate(x, y);
    if (flat) g.rotate(-0.26);
    g.scale(flat ? 1 : 0.76, flat ? 0.52 : 1);
    oval(0, 0, 15, 15, ink);
    oval(0, -0.6, 13, 13, '#b45a2e');
    oval(0, -2, 12, 11, '#eaa153');
    oval(0, 0, 10, 10, '#412633');
    for (let n = 0; n < 4; n++) {
      g.rotate(Math.PI / 4);
      line('#aa562c', 2.6, 0, -10, 0, 10);
      line('#f1ac5e', 1, -0.6, -10, -0.6, 10);
    }
    oval(0, 0, 5, 5, ink);
    oval(0, 0, 3.5, 3.5, brass);
    oval(-1, -1, 1.5, 1.5, glint);
    g.restore();
  }
  oval(0, -3, 40, 8, '#21122aa1');
  // The loose wheel and the canted bed share the broken axle.
  g.save();
  g.translate(0, lit ? -15 : -13);
  if (!lit) g.rotate(0.24);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    line(ink, 7, 19, -9, 10, 13);
    line('#ac5a33', 4, 19, -9, 10, 13);
    line('#f3b966', 2, 12, 8, 10, 13);
    g.restore();
  }
  tile('#603331', [-29, -6, -20, -21, 20, -21, 29, -6, 28, 3, -28, 3]);
  for (let i = 0; i < 3; i++) {
    const x = 20 + i * 2,
      y = -20 + i * 5;
    tile(i === 1 ? '#9c532f' : '#c2773b', [-x, y, x, y, x + 3, y + 5, -x - 3, y + 5], ink, 1);
  }
  block(-28, -7, 56, 10, lit ? '#c87b3b' : '#82402f');
  line(lit ? gold : '#cf8042', 2, -27, -6, 27, -6);
  for (const s of [-1, 1]) {
    block(s * 16 - 2.5, -7, 5, 10, '#536073');
    oval(s * 16, -3, 1.5, 1.5, gold);
  }
  if (lit) {
    for (const s of [-1, 1]) {
      line(ink, 6, s * 17, -11, s * 7, -24);
      line('#f2af54', 3, s * 17, -11, s * 7, -24);
    }
  } else {
    tile('#4b2932', [7, -7, 11, -3, 8, -2, 13, 4, 7, 3, 5, -2, 8, -3], null);
    tile('#c29054', [-20, -9, -26, -24, -21, -20, -20, -26, -15, -10]);
  }
  // Winged brass cup on a carved oak jack. The same cup lies tipped in the wreck.
  g.save();
  g.translate(lit ? 0 : -8, -14);
  if (!lit) g.rotate(0.89);
  tile(lit ? '#c8692e' : '#784137', [-11, 1, -6, -19, 6, -19, 11, 1, 0, 4]);
  line(lit ? '#ffbf66' : '#c57a3c', 2, -8, 0, -4, -17);
  line('#6e342b', 1.5, -2, 1, -1, -8);
  line('#9a482c', 1.5, 5, -2, 3, -10);
  block(-10, -17, 20, 6, brass);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    tile('#28596a', [5, -19, 25, -31, 21, -21, 16, -18, 21, -19, 16, -13, 6, -11]);
    line('#93d1c5', 1.5, 9, -21, 22, -28, 20, -23);
    line(brass, 2, 9, -17, 18, -21);
    g.restore();
  }
  tile('#5a3540', [-17, -29, 17, -29, 11, -16, 0, -12, -11, -16]);
  for (const x of [-10, 0, 10]) {
    tile(brass, [x - 3, -28, x + 3, -28, 0.7 * x + 2, -16, 0.7 * x - 2, -16], ink, 1.1);
    line(lit ? glint : gold, 1.5, x - 1, -25, 0.7 * x - 1, -18);
  }
  oval(0, -29, 18, 5, ink);
  oval(0, -30, 16, 3.5, lit ? gold : '#bc8244');
  oval(0, -30, 13, 2.5, lit ? '#f74a13' : '#3b2832');
  g.restore();
  // The patrol bears the same red and gold pennant as the tower that answers it.
  tile('#ac2335', [-10, -7, 10, -7, 8, 5, 0, 11, -8, 5]);
  tile(gold, [0, -5, 5, 1, 0, 7, -5, 1], null);
  tile(glint, [0, -2, 2, 1, 0, 4, -2, 1], null);
  g.restore();
  wheel(-27, -15, false);
  // Lark recognises this scarlet flight feather even before the cart is repaired.
  tile('#b91736', [-29, -20, -38, -23, -42, -30, -38, -29, -44, -34, -47, -53, -33, -44, -31, -37, -30, -40, -26, -33]);
  tile('#ff3e33', [-29, -23, -39, -32, -41, -37, -44, -49, -33, -43, -31, -33, -29, -36, -28, -32], null);
  tile('#ff953e', [-44, -49, -34, -42, -32, -37, -40, -42], null);
  line(ink, 4, -27, -16, -32, -26);
  line(gold, 2, -27, -16, -32, -26, -42, -44);
  line(glint, 2, -32, -19, -25, -22);
  oval(-27, -16, 2.5, glint);
  if (lit) wheel(27, -15, false);
  else {
    tile('#b27c4a', [2, 0, 14, -5, 17, -1, 5, 4]);
    wheel(29, -5, true);
  }
  return finishSprite();
}

function repairMark(t) {
  const { tile, block } = atelier(ctx);
  ctx.save();
  ctx.translate(-8, -75 + (reduced?.matches ? 0 : 2.5 * Math.sin(t * 3)));
  light(ctx, 0, 0, 26, '#ffd4559a');
  tile('#452438', [0, -17, 16, 0, 0, 17, -16, 0]);
  tile('#1d2434', [0, -14, 13, 0, 0, 14, -13, 0], gold, 2);
  ctx.rotate(0.66);
  block(-1.7, -5, 3.4, 13, gold, null);
  tile(glint, [-7, -7, 4, -7, 8, -3, 4, -4, 3, -2, -7, -2], null);
  ctx.restore();
}

function fire(t) {
  const pulse = Math.sin(t * 9);
  light(ctx, 0, -6, 73, '#ffad394f', 0.42);
  light(ctx, 0, -66, 72 + pulse * 4, '#ffae258c');
  for (let i = 0; i < 3; i++) {
    const w = 13 - i * 3.4,
      h = 40 - i * 10 + 3 * Math.sin(7 * t + i),
      lean = Math.sin(t * 5 + i) * 4;
    ctx.fillStyle = i === 0 ? '#ea441c' : i === 1 ? '#ffa719' : '#fff7ae';
    ctx.beginPath();
    ctx.moveTo(-w, -59);
    ctx.bezierCurveTo(-w - 4, -69, -3 + lean, -67, lean - 3, -59 - h);
    ctx.quadraticCurveTo(w + lean, -74, w, -59);
    ctx.quadraticCurveTo(0, -52, -w, -59);
    ctx.fill();
  }
  if (reduced?.matches) return;
  ctx.fillStyle = glint;
  for (let i = 0; i < 7; i++) {
    const q = (t * 0.55 + i / 7) % 1;
    ctx.fillRect(12 * Math.cos(t * 2 + i * 5) + q * 7, -64 - 56 * q, 2 * (1 - q), 4 * (1 - q));
  }
}

// Only a repair witnessed in play starts the exchange. Returning to a lit cart keeps the steady fire.
let ready = false,
  ignition = -Infinity,
  reply;
function flare(x, y, age) {
  if (age < 0 || age >= 1.35) return;
  const q = age / 1.35;
  ctx.save();
  ctx.globalAlpha *= 1 - q;
  light(ctx, x, y, 120, '#ffcd6396', 1, 0.06);
  const sparks = reduced?.matches ? 0 : 20;
  for (let i = 0; i < sparks; i++) {
    const dx = Math.cos(i * 2.4) * q * (i % 2 ? 80 : 53);
    const rise = q * (177 + 60 * Math.sin(i * 7)) - 137 * q * q;
    ctx.fillStyle = i % 2 ? gold : glint;
    ctx.fillRect(x + dx, y - rise, 3, 5);
  }
  ctx.restore();
}
export function drawAnswer(tower) {
  if (tower === reply) flare(tower.x, tower.y - 121, state.time - ignition - 1.2);
}

// The tower can be offscreen. Three flights of sparks fan out, then fold into the feather.
// Draw in a frame whose origin is the red feather and whose X axis points to the answering light.
function returnFlight(cart, age) {
  if (age < 0 || age >= 2.2) return;
  const dx = reply ? reply.x - cart.x + 36 : 0,
    dy = reply ? reply.y - cart.y - 86 : -360;
  const distance = Math.hypot(dx, dy);
  ctx.save();
  ctx.translate(-36, -35);
  ctx.rotate(Math.atan2(dy, dx));
  if (!reduced?.matches) {
    for (let i = 0; i < 3; i++) {
      const t = age - i * 0.17;
      if (t < 0 || t > 1.58) continue;
      // A short section of the quadratic arc. Using the same curve for the head and
      // tail brings each ember in quickly from the wall and slows it as it lands.
      const h = Math.max(0, 1 - t / 1.18),
        b = Math.min(1, Math.max(0, 1.32 - t / 1.18)),
        bend = -300 + (i - 1) * 135,
        x = distance * h * h,
        y = bend * h * (1 - h),
        u = distance * b * b,
        v = bend * b * (1 - b),
        cx = distance * h * b,
        cy = bend * ((h + b) / 2 - h * b);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, t * 8, (1.58 - t) * 2.5);
      ctx.fillStyle = '#ff9628b8';
      ctx.beginPath();
      ctx.moveTo(u, v);
      ctx.quadraticCurveTo(cx - 6, cy - 10, x, y);
      ctx.quadraticCurveTo(cx + 6, cy + 10, u, v);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(cx, cy, u, v);
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = gold;
      ctx.stroke();
      light(ctx, x, y, 25, '#ffbb3ceb', 1, 0.08);
      const { tile } = atelier(ctx);
      ctx.translate(x, y);
      tile(glint, [-9, 0, -2, -2, 0, -6, 2, -2, 9, 0, 2, 2, 0, 6, -2, 2], null);
      ctx.restore();
    }
  }
  if (age > 1) {
    const glow = Math.sin(((age - 1) * Math.PI) / 1.2);
    ctx.globalAlpha *= glow;
    light(ctx, 0, 0, 55, '#ffb323b5');
    light(ctx, 0, 0, 16, '#fffab8f2');
    if (!reduced?.matches) {
      ctx.fillStyle = glint;
      for (let i = 0; i < 8; i++) {
        const r = (2.2 - age) * (i % 2 ? 29 : 43);
        ctx.fillRect(Math.sin(i * 2.4) * r, Math.cos(i * 2.4) * r, 2.6, 2.6);
      }
    }
  }
  ctx.restore();
}
export function drawSignalCart(cart) {
  const story = progress().story;
  const step = story?.on?.ember2?.step;
  const lit = step >= 2 || !!story?.done?.ember2;
  const t = state.time;
  if (ready && lit) {
    ignition = t;
    let nearest = Infinity;
    for (const tower of towers) {
      const d = Math.hypot(cart.x - tower.x, cart.y - tower.y);
      if (d < nearest) {
        nearest = d;
        reply = tower;
      }
    }
  }
  ready = step === 1;
  ctx.save();
  ctx.translate(cart.x, cart.y);
  drawSprite((art[+lit] ??= bakeCart(lit)), 0, 0, 0.5);
  if (lit) {
    fire(reduced?.matches ? 0 : t);
    flare(0, -76, t - ignition);
    returnFlight(cart, t - ignition - 1.2);
  } else if (ready) repairMark(t);
  const h = progress().hunts;
  if (h?.found.payroll && !h.paid && !ready) {
    ctx.translate(-37, -28 + (reduced?.matches ? 0 : Math.sin(t * 2) * 3));
    ctx.scale(0.68, 0.68);
    drawHeirloom(ctx, 'payroll', reduced?.matches ? 0 : t);
  }
  ctx.restore();
}
