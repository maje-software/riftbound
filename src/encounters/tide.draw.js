// Copper sails, tidal forests, and a crown built over a living sea.
import { projectLandscape } from '../render/hills.js';
import {drawVesperra} from '../render/vesperra.js';
import {townGround} from '../world/coast.js';
import {deepWater,mosaic,embellish,drawOath} from './oaths.draw.js';
import { gates } from '../render/veil.js';
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { oval as o, shape as p, line as l } from '../render/horses.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { drawShapes } from '../render/shapes.js';
import { glow, plaque, shade } from '../render/landscape.js';
import { player, state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { land, west, coast, port, dock, gate, rooms, shrines, sea, stairs } from '../world/tide.js';
import { outline, roads } from '../world/coast.js';
const ink = '#13192c',
  aqua = '#80ffe6',
  gold = '#ffcc76',
  tau = 2 * Math.PI;
const vis = (x, y, r = 100) => x + r > cam.x && y + r > cam.y && x - r < cam.x + W && y - r < cam.y + H;
function ring(x, y, r, c, w = 2) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.stroke();
}
export function ship(h = port) {
  if (h !== dock) gates();
  if (!h?.x) h = port;
  const { x, y } = h;
  if (!vis(x, y, 220)) return;
  g.save();
  g.translate(x, y);
  o(-52, 0, 144, 72, '#175969');
  o(-62, 4, 125, 59, '#143856');
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? '#996641' : '#c0905f';
    g.fillRect(10 + i * 10, -19, 9, 44);
  }
  g.translate(-60, Math.sin(state.time * 2) * 4);
  g.rotate(0.045 * Math.sin(state.time * 2));
  p(ink, [-83, -40], [86, -32], [52, 8], [-52, 8]);
  p('#a34d37', [-77, -33], [76, -28], [50, -4], [-50, -4]);
  l(gold, 4, [-82, -40], [0, -26], [84, -33]);
  l(ink, 7, [0, -29], [0, -138]);
  for (const d of [-1, 1]) {
    p(d === 1 ? '#ffd8a0' : '#ef734c', [d * 6, -127], [d * 56, -62], [d * 6, -50]);
    l(gold, 2, [d * 6, -127], [d * 56, -62]);
  }
  p('#ff7553', [0, -143], [41, -137 + 6 * Math.sin(state.time * 3)], [0, -127]);
  for (let i = -2; i <= 2; i++) o(i * 19, -14, 4, 4, gold);
  g.restore();
  plaque(h === port ? 'FERRY · VESPERRA' : 'FERRY · SALTWIND', x, y + 49, aqua);
}
function beacon(h, lit, label) {
  if (!vis(h.x, h.y, 170)) return;
  const { x, y } = h;
  shade(x, y, 52, 16);
  for (let j = 0; j < 4; j++) {
    const w = 40 - j * 5;
    g.fillStyle = j % 2 ? '#374259' : '#243046';
    g.fillRect(x - w, y - 23 * j - 23, w * 2, 23);
    l(gold, 3, [x - w, y - 23 * j], [x + w, y - 23 * j]);
  }
  const c = lit ? aqua : '#ff994c';
  glow(x, y - 105, 68, c, 0.7);
  for (let j = -2; j <= 2; j++) o(x + j * 7, y - 105, 8, 19 + 8 * Math.sin(j + state.time * 5), j % 2 ? c : '#fff4bc', j * 0.25);
  plaque(label, x, y + 35, c);
}
function world() {
  for (let j = 0; j < 96; j++) {
    const x = cam.x + ((j * 377 + state.time * 14) % W),
      y = cam.y + ((j * 817) % H);
    l('#96eae829', 2, [x, y], [x + 14, y - 2], [x + 37, y]);
  }
  for (const pass of [0, 1])
    for (const h of land) {
      if (!vis(h.x, h.y, 2100)) continue;
      outline(g, h);
      if (!pass) {
        g.strokeStyle = '#66cfc5';
        g.lineWidth = 41;
        g.stroke();
        g.strokeStyle = '#ffcd8c';
        g.lineWidth = 19;
        g.stroke();
      } else {
        g.fillStyle = h.color;
        g.fill();
        const d = g.createRadialGradient(h.x, h.y, 15, h.x, h.y, h.rx);
        d.addColorStop(0, '#15223112');
        d.addColorStop(1, '#10243280');
        g.fillStyle = d;
        g.fill();
      }
    }
  for (const [a, b] of roads) {
    l('#34203352', 79, [a.x, a.y], [b.x, b.y]);
    l('#bd9063', 66, [a.x, a.y], [b.x, b.y]);
    l('#edc98555', 42, [a.x, a.y], [b.x, b.y]);
  }
  for (let i = Math.floor(cam.x / 95) - 1; i < (cam.x + W) / 95 + 1; i++)
    for (let j = Math.floor(cam.y / 86) - 1; j < (cam.y + H) / 86 + 2; j++) {
      const v = Math.sin(i * 649 + j * 149) * 3298,
        f = v - Math.floor(v),
        x = i * 95 + f * 70,
        y = j * 86 + Math.cos(v) * 29,
        h = coast(x, y, 36);
      if (!h || townGround(x,y)) continue;
      o(x, y, 23 + f * 19, 13, '#12213426', f);
      if (f < 0.73) {
        for (let k = 0; k < 4; k++)
          l(f < 0.22 ? '#ffda8388' : '#a2ead660', 2, [x + k * 4, y], [x + k * 4 + Math.sin(v + state.time) * 4, y - 4 - k * 2]);
        continue;
      }
      if (
        roads.some(
          ([a, b]) => Math.abs((x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x)) < Math.hypot(b.x - a.x, b.y - a.y) * 60,
        )
      )
        continue;
      g.save();
      g.translate(x, y);
      g.scale(0.67 + f * 0.4, 0.7 + Math.cos(v) * 0.29);
      // Leeward shore. Reed clumps, abandoned crab pots and windswept
      // palms share a footprint so they never encroach on road clearance.
      if ((h === land[0] || h === land[1]) && f < 0.8) {
        shade(0, 1, 31, 8);
        for (const d of [-1, 1]) {
          l(ink, 4, [0, 0], [13 * d, -18], [20 * d, -21]);
          l('#e4b66a', 2, [0, 0], [13 * d, -18], [20 * d, -21]);
        }
        if (h === land[0]) {
          p(ink, [-27, 0], [-30, -21], [-12, -33], [15, -32], [29, -17], [25, 1]);
          p('#b97443', [-23, -4], [-25, -19], [-12, -28], [13, -28], [24, -17], [21, -3]);
          for (const v of [-17, -8, 2, 12, 19]) l('#743e2d', 3, [v, -4], [v * 0.7, -26]);
          l('#e0b567', 3, [-26, -16], [24, -15]);
          o(0, -23, 8, 4, ink);
          o(-20, -36, 6, 6, '#e97448');
          o(-22, -38, 3, 2, '#ffeebb');
        } else
          for (const d of [-2, 1, -1, 2, 0]) {
            l('#685032', 4, [0, 1], [d * 11, -31], [d * 13, -47]);
            o(d * 13, -47, 5, 15, '#ffce78', d * 0.14);
          }
        g.restore();
        continue;
      }
      if (h === land[0] && f > 0.9) {
        shade(-5, 1, 32, 10);
        const sway = Math.sin(v + state.time * 1.4) * 3;
        l(ink, 17, [2, 0], [-12, -34], [-9, -62], [10, -92]);
        l('#9f6740', 11, [2, 0], [-12, -34], [-9, -62], [10, -92]);
        l('#ffc979', 4, [-2, -10], [-14, -34], [-11, -60], [8, -90]);
        g.translate(10 + sway, -91);
        for (const d of [1, -1])
          for (const m of [1, 0]) {
            const y = m ? -28 : 0;
            p(ink, [0, 5], [d * 20, y - 12], [d * 44, y - 9], [d * 63, y + 18 + sway], [d * 25, y + 8]);
            p(m ? '#36b180' : '#20816f', [0, 1], [d * 22, y - 9], [d * 42, y - 7], [d * 56, y + 12 + sway], [d * 25, y + 4]);
            l('#a1e77c', 3, [0, 0], [d * 22, y - 6], [d * 40, y - 4]);
          }
        for (const d of [0, 1]) o(d * 12 - 8, 5 + d * 4, 7, 9, '#dda448');
        g.restore();
        continue;
      }
      if (h === land[0] || h === land[1]) {
        const amber = h === land[1];
        shade(0, 1, 39, 11);
        for (const d of [-1, 1]) {
          l('#352734', 10, [d * 20, 0], [0, -15], [d * 6, -39], [d * 21, -57]);
          l('#98634a', 4, [d * 20, 0], [0, -15], [d * 6, -39], [d * 21, -57]);
        }
        g.translate(2 * Math.sin(state.time + v), 0);
        for (const [a, b, r] of [
          [-22, -55, 23],
          [19, -57, 26],
          [1, -79, 29],
          [-8, -66, 21],
        ]) {
          o(a, b, r + 2, r * 0.87 + 2, ink);
          o(a, b, r, r * 0.87, amber ? '#89332a' : '#255460');
          o(a - 2, b - 5, r - 2, r * 0.68, amber ? '#cc672d' : '#3e9476');
          o(a - 6, b - 12, r * 0.6, r * 0.33, amber ? '#ffca54' : '#a6d573', -0.33);
        }
        g.restore();
        continue;
      }
      if (h === land[4] || h === land[5]) {
        for (const d of [-1, 1, 0]) {
          const a = d * 14,
            b = d ? -36 - d * 6 : -76;
          p('#452239', [0, 0], [a - 15, -26], [a * 1.7, b - 14], [a + 15, -28], [a + 14, 1]);
          p(h === land[4] ? '#e94948' : '#8357b7', [0, -5], [a - 11, -27], [a * 1.7, b - 10], [a + 5, -22]);
          l('#ffb574', 2, [a - 11, -26], [a * 1.7, b - 10]);
        }
        g.restore();
        continue;
      }
      l('#392636', 9, [0, 2], [0, -49]);
      for (let k = 0; k < 3; k++) {
        const w = 32 - k * 6,
          t = -17 - 19 * k;
        p(ink, [-w, t], [0, t - 48], [w, t], [0, t + 8]);
        p(h === land[1] || h === land[4] ? '#ce5944' : '#297672', [-w, t - 3], [0, t - 48], [w, t - 3], [0, t + 3]);
        p(h === land[1] ? '#ffd064' : '#72cc9d', [-w, t - 3], [0, t - 48], [-6, t - 10]);
      }
      g.restore();
    }
  ship(dock);
  shrines.forEach((h, i) => beacon(h, progress().bosses.includes('beacon' + i), h.name.toUpperCase()));
  for (const d of [-1, 1]) beacon({ x: gate.x + d * 90, y: gate.y }, true, '');
  ring(gate.x, gate.y, 64, gold, 5);
  glow(gate.x, gate.y, 78, aqua, 0.7);
  plaque('THE PEARL VAULT', gate.x, gate.y + 70, gold);
}
function raid() {
  for (const [i, h] of rooms.entries()) {
    const { x, y, r } = h;
    if (i && i <= sea.stage) {
      g.fillStyle = '#45394a';
      g.fillRect(x - 1850, y - 116, 1850, 232);
      for (let j = 0; j < 37; j++) l('#99735a', 3, [x - 50 * j, y - 116], [x - 50 * j, y + 116]);
      for (const d of [-1, 1]) l(gold, 5, [x - 1850, y + d * 116], [x, y + d * 116]);
    }
    if (!vis(x, y, 780)) continue;
    mosaic(i,h);
    for(let j=0;j<32;j++) {
      const a=j*tau/32,u=Math.cos(a),v=Math.sin(a);
      const x1=x+u*610,y1=y+v*610;
      if(j%4===0)glow(x1,y1,39,aqua,.37);
      o(x1,y1,7,7,j%4?gold:aqua);
    }
    if (i === 2 && (sea.mode === 'break' || sea.mode === 'clear' || (sea.mode === 'battle' && sea.breakTime < 0))) {
      const t = sea.mode === 'break' ? 1 - sea.breakTime / 3.8 : 1;
      for (let j = 0; j < 19; j++) {
        const a = (j * tau) / 19;
        g.save();
        g.translate(x, y);
        g.rotate(a);
        const path = [
          [0, 0],
          [171 * t, 21],
          [280 * t, -18],
          [(450 + (j % 4) * 60) * t, 18],
        ];
        l('#070718', 16, ...path);
        l('#fd669e', 3, ...path);
        const z = sea.mode === 'break' ? Math.sin(t * Math.PI) * 110 : 0;
        p('#8973a1', [260, 4 - z], [215, -34 - z], [214, 33 - z]);
        g.restore();
      }
      glow(x, y, 180 * t, '#dd1961', 0.86);
      o(x, y, 104 * t, 78 * t, '#110d24');
      if (sea.mode === 'clear') plaque('E · SHADOW WASTES', x, y + 40, aqua);
    }
    if (i < 2 && sea.stage === i) plaque('SEALED', x + 580, y, gold);
  }
  plaque('E · EXIT', stairs.x, stairs.y + 42, gold);
  ring(stairs.x, stairs.y, 40, aqua);
}
export function tideScene() {
  const raidHere = player.y > 10000;
  g.fillStyle = raidHere ? '#110f24' : '#194860';
  g.fillRect(0, 0, W, H);
  if (raidHere) deepWater();
  g.save();
  g.translate(-cam.x, -cam.y);
  if (raidHere) { raid(); drawOath(); }
  else {world();drawVesperra();}
  drawShapes(vis);
  projectLandscape();
  drawCombat(vis);
  drawParty();
  g.restore();
}
export function tideMob(e) {
  const i = e.index,
    t = state.time,
    c = [gold, aqua, '#ff7754', '#ff629e'][i] || (e.role ? aqua : gold);
  g.save();
  g.translate(e.x, e.y);
  shade(0, 0, e.r * 1.28, 12);
  g.scale(i < 0 ? 0.64 : i === 3 ? 1.45 : 1.13, i < 0 ? 0.64 : i === 3 ? 1.45 : 1.13);
  g.translate(0, -39 + 5 * Math.sin(t * 3 + e.y * 0.01));
  if (e.x < west && i < 0) {
    p('#32184c', [-39, 36], [0, -75], [39, 36]);
    for (const d of [-1, 1]) p('#b47bff', [d * 12, -49], [d * 36, -85], [d * 22, -22]);
    plaque(['Shadow Guard', 'Ash Cantor', 'Veil Wisp'][e.role], 0, -108, '#edcbff');
  }
  if (i < 0 && e.role) {
    if (e.role === 2) {
      for (const d of [-1, 1]) {
        const f = 20 * Math.sin(5 * t);
        p('#59307b', [d * 7, -25], [d * 72, -48 + f], [d * 52, -3 + f * 0.4], [d * 21, 4]);
        p('#e598ff', [d * 8, -27], [d * 72, -48 + f], [d * 36, -28]);
      }
      for (let k = 0; k < 3; k++) o(9 * Math.sin(4 * t + k), 7 + k * 12, 10 - k * 2, 12 - k * 2, '#b765ee');
      o(0, -18, 29, 29, ink);
      o(0, -18, 20, 13, '#ffa7db');
      o(0, -18, 7, 13, '#1a0d22');
      glow(0, -19, 57, '#9f59fa', 0.48);
    } else {
      p('#321f49', [-40, 44], [0, -57], [39, 44], [0, 30]);
      for (const d of [-1, 1]) {
        const x = d * 31,
          y = -8 - 12 * Math.sin(t * 4);
        l('#683d6f', 16, [d * 5, -19], [x, y]);
        o(x, y - 7, 9, 9, aqua);
        l(gold, 3, [0, -18], [d * 27, 30]);
      }
      o(0, -36, 25, 24, ink);
      p('#875995', [-34, -28], [0, -80], [34, -28], [0, -49]);
      l(aqua, 5, [-12, -32], [12, -32]);
      p('#914c40', [-25, -7], [0, 1], [25, -7], [25, 13], [0, 22], [-25, 13]);
      l(gold, 3, [-25, -8], [0, -1], [25, -8]);
    }
  } else {
    if (i === 1) {
      g.save();
      g.rotate(t);
      for (let k = 0; k < 6; k++) {
        g.rotate(tau / 6);
        p(aqua, [0, -92], [-11, -63], [11, -65]);
      }
      g.restore();
      ring(0, 0, 74, aqua);
    }
    for (const d of [-1, 1]) {
      if (i === 3)
        for (let k = 0; k < 4; k++) {
          let points = [
            [0, 10],
            [d * (54 + k * 9), 26 - k * 14],
            [d * (76 + k * 6), -16 - k * 12],
            [d * (68 + k * 9 + 18 * Math.sin(t * 3 + k)), -44 - k * 15],
          ];
          l('#572858', 13, ...points);
          l(c, 4, ...points);
        }
      if (i === 0 || i === 2) p(c, [d * 15, -21], [d * 68, -65], [d * 51, -6], [d * 27, 11]);
      const u = e.wind ? 24 : 0;
      l(ink, 17, [0, -8], [d * 40, 5 - u]);
      o(d * 39, 4 - u, 16, 17, c);
      if (d === 1 && i !== 3) {
        l(gold, 6, [42, 28 - u], [52, -68 - u]);
        p(c, [51, -90 - u], [37, -56 - u], [63, -61 - u]);
      }
    }
    p(ink, [0, -49], [-33, -14], [-29, 33], [0, 45], [29, 33], [33, -14]);
    p(e.hit > 0 ? '#fff' : i === 3 ? '#8b3264' : '#386380', [0, -34], [-28, -8], [0, 32], [28, -8]);
    p(c, [0, -23], [-11, -6], [0, 12], [11, -6]);
    o(0, -38, 23, 21, ink);
    l(c, 5, [-15, -39], [0, -34], [15, -39]);
    if (i === 2 || i === 0) p(gold, [-23, -47], [-30, -81], [-10, -60], [0, -93], [10, -60], [30, -81], [23, -47]);
    if (i === 3) {
      o(0, -25, 32, 21, c);
      o(0, -25, 7, 19, ink);
    }
  }
  if(i>=0){
    embellish(i,t,c,e.wind?22:0);
    if (sea.oath==='exposed') {ring(0,-12,88+3*Math.sin(t*5),aqua,3);glow(0,-15,115,aqua,.25)}
  }
  if (e.wind > 0) glow(0, -16, 56, c, 0.64);
  g.restore();
  l(ink, 7, [e.x - 28, e.y + 18], [e.x + 28, e.y + 18]);
  l(c, 4, [e.x - 28, e.y + 18], [e.x - 28 + (56 * e.hp) / e.max, e.y + 18]);
}
