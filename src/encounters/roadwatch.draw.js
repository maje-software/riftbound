// The travelling market, the alarm bell and the Tollkeeper's processional banner.
import { traderAtCart } from '../render/wayfarers.js';
import { state } from '../core/state.js';
import { ctx } from '../render/canvas.js';
import { drawElite } from '../render/elites.js';
import { light } from '../render/gradients.js';
import { line, oval, shape } from '../render/horses.js';
import { terrainZ } from '../world/elevation.js';
import { road } from './roadwatch.js';

const ink = '#281e24',
  wood = '#894829',
  rim = '#f4c474';
function name(text, y, colour) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Georgia';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#130d16e8';
  ctx.strokeText(text, 0, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, 0, y);
}
function wheel(x, k) {
  oval(x, -4, 16, 17, ink);
  oval(x, -4, 13, 14, '#ba763e');
  oval(x, -4, 10, 11, '#41252a');
  for (let i = 0; i < 4; i++) {
    const a = k + (i * Math.PI) / 4,
      dx = 11 * Math.cos(a),
      dy = 11 * Math.sin(a);
    line('#d59554', 2, [x - dx, -4 - dy], [x + dx, -4 + dy]);
  }
  oval(x, -4, 4, 4, rim);
}
function lantern(x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.14 * Math.sin(t * 2.8));
  line(ink, 2, [0, -3], [0, 10]);
  shape(ink, [0, 5], [8, 10], [6, 22], [0, 25], [-6, 22], [-8, 10]);
  light(ctx, 0, 15, 21, '#ffa934b0');
  shape('#ffdf72', [-5, 11], [5, 11], [4, 20], [-4, 20]);
  line('#fffcbd', 2, [0, 11], [0, 19]);
  ctx.restore();
}
function market(t) {
  const night = road.vendor === 'nightcart';
  const arrival = Math.max(0, 1 - (t - road.started) / 1.4) ** 2;
  ctx.translate(-60 * arrival, -Math.abs(Math.sin(arrival * 7)) * 3);
  oval(0, 7, 65, 13, '#120b235c');
  shape(ink, [-53, -19], [-50, -60], [42, -56], [50, -12], [43, 2], [-42, 2]);
  shape('#5c3430', [-45, -18], [-43, -56], [38, -56], [44, -18]);
  for (const x of [-45, 40]) {
    line(wood, 7, [x, -16], [x, -63]);
    line(rim, 2, [x - 2, -16], [x - 2, -63]);
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 10 - 31,
      y = -29 + 2 * Math.sin(i * 2);
    const colour = ['#e47751', '#79bdb6', '#ffcd69', '#9988b8'][i % 4];
    oval(x, y, 6, 7, ink);
    oval(x, y, 5, 6, colour);
    oval(x - 2, y - 2, 1.6, 1.6, '#fff2cf');
    line(rim, 4, [x, y - 5], [x, y - 9]);
  }
  shape(wood, [-55, -24], [48, -24], [46, -8], [-51, -8]);
  line(rim, 3, [-55, -24], [48, -24]);
  line(ink, 3, [-51, -8], [46, -8]);
  for (const x of [-36, 32]) wheel(x, -4 * arrival);
  shape(ink, [-63, -43], [-43, -76], [27, -81], [60, -47], [59, -40], [-62, -37]);
  for (let i = 0; i < 9; i++) {
    const a = -41 + i * 7.7,
      b = -59 + i * 12.8,
      dy = Math.sin(t * 2 + i / 4) * 1.5;
    const colour = i % 2 === 0 ? (night ? '#604c99' : '#ad3830') : night ? '#b6d3d7' : '#ffe2a3';
    shape(colour, [a, -74 - i * 0.6], [a + 8, -75 - i * 0.6], [b + 13, -44 + dy], [b, -43 + dy]);
    oval(b + 6.4, -44 + dy, 6.5, 6, colour);
    line('#ffffff46', 1.5, [a, -74 - i * 0.6], [b, -44 + dy]);
  }
  line(rim, 3, [-42, -75], [28, -80]);
  oval(-6, -61, 14, 15, ink);
  oval(-6, -61, 12, 13, rim);
  oval(-6, -61, 9, 10, night ? '#4c355e' : '#75232c');
  shape('#ffe08b', [-6, -70], [-1, -61], [-6, -52], [-11, -61]);
  lantern(-49, -43, t);
  lantern(47, -43, t + 1.7);
  ctx.save();
  ctx.translate(35, 10);
  traderAtCart(road.cartX, road.cartY, night ? 'bram' : 'mending');
  ctx.restore();
  name(night ? 'Bram’s Night Market' : 'Ada’s Mending Cart', -92, '#ffde8c');
}
function bell(t) {
  const active = road.phase === 'live',
    won = road.phase === 'won';
  const tint = won ? '#6befad' : '#ffad4a';
  oval(0, 3, 47, 12, '#100d1f73');
  for (const x of [-30, 30]) {
    line(ink, 13, [x, 4], [x * 0.8, -76]);
    line(wood, 8, [x, 4], [x * 0.8, -76]);
    line('#d28f50', 2, [x - 2, 2], [x * 0.8 - 2, -76]);
    shape('#656173', [x - 11, 5], [x - 8, -13], [x + 7, -16], [x + 12, 6]);
    line('#c7b9a0', 2, [x - 8, -13], [x + 7, -16]);
  }
  shape(ink, [-44, -64], [-25, -84], [0, -94], [25, -84], [44, -64]);
  shape(won ? '#316755' : '#8b3541', [-37, -70], [-21, -81], [0, -90], [21, -81], [37, -70]);
  line(rim, 3, [-41, -67], [41, -67]);
  ctx.save();
  ctx.translate(0, -66);
  ctx.rotate(Math.sin(t * (active ? 7 : 1.9)) * (active ? 0.41 : 0.07));
  line(ink, 6, [0, 0], [0, 40]);
  oval(0, 43, 5, 6, tint);
  shape('#6a361c', [-19, 39], [-13, 30], [-10, 10], [0, 5], [10, 10], [13, 30], [19, 39]);
  shape('#d59035', [-16, 37], [-10, 29], [-8, 12], [0, 8], [8, 12], [9, 29], [16, 37]);
  line('#ffe49b', 3, [-8, 29], [-6, 14], [-2, 12]);
  line(rim, 3, [-17, 36], [17, 36]);
  ctx.restore();
  if (!won) {
    const y = -102 + 3 * Math.sin(t * 3);
    light(ctx, 0, y - 5, 22, tint + '90');
    name(active ? '◆' : '!', y, tint);
  }
  name(won ? 'Safe passage' : active ? 'Wave ' + road.wave + ' / 3' : 'Alarm bell', -128, won ? tint : '#ffde9e');
}
export function drawRoadStop(inView) {
  if (road.phase === 'waiting') return;
  function at(x, y, draw) {
    if (!inView(x, y, 170)) return;
    ctx.save();
    ctx.translate(x, y - terrainZ(x, y));
    ctx.lineJoin = 'round';
    draw(state.time);
    ctx.restore();
  }
  if (road.vendor) at(road.cartX, road.cartY, market);
  if (road.mode === 'defence') at(road.x, road.y, bell);
}
export function drawRoadFoe(e) {
  if (e.type === 'tollkeeper') {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (Math.cos(e.face) < 0) ctx.scale(-1, 1);
    const f = 6 * Math.sin(state.time * 4);
    line('#241b30', 6, [-24, -22], [-37, -128]);
    line('#cf9a57', 3, [-24, -22], [-37, -128]);
    shape('#671f38', [-36, -121], [-88, -107 + f], [-66, -98 + f], [-82, -80 + f], [-32, -86]);
    line('#edaf70', 2, [-36, -121], [-88, -107 + f], [-66, -98 + f], [-82, -80 + f], [-32, -86]);
    oval(-52, -102 + f * 0.4, 6, 7, '#efc887');
    oval(-52, -102 + f * 0.4, 3, 4, '#602334');
    lantern(-37, -132, state.time);
    ctx.restore();
  }
  drawElite(e);
}
