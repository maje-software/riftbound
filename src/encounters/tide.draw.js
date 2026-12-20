// Copper sails, tidal forests, and a crown built over a living sea.
import { drawSovereign } from '../render/sovereigns.js';
import { floorOfTides, unseal, tideLantern, rising } from '../render/thalassa.js';
import { shapes, beamAngle } from '../combat/shapes.js';
import { townLife } from '../render/townsfolk.js';
import { drawPeople } from '../render/quests.js';
import { lightsForView, lightLandscape } from '../render/sunlight.js';
import { monsterPose } from '../render/colossi.js';
import { projectLandscape } from '../render/hills.js';
import { drawVesperra } from '../render/vesperra.js';
import { breakwater, gyre, regent } from '../render/regents.js';
import { cathedral, outerCourt, inlay } from '../render/saltCourt.js';
import { drawLineHouse } from '../render/pilots.js';
import { wreckSea } from '../render/mercy.js';
import { drawHarbour } from '../render/harbours.js';
import { drawCoast } from '../render/coastPaint.js';
import { deepWater, causeways, mosaic, embellish, drawOath } from './oaths.draw.js';
import { ctx as g, cam, W, H } from '../render/canvas.js';
import { oval as o, shape as p, line as l } from '../render/horses.js';
import { drawParty, drawCombat } from '../render/actors.js';
import { drawShapes } from '../render/shapes.js';
import { glow, plaque, shade } from '../render/landscape.js';
import { player, state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { pocketAt } from '../core/constants.js';
import { wreck, west, gate, rooms, shrines, sea, stairs } from '../world/tide.js';
import { terrainZ } from '../world/elevation.js';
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
function beacon(h, lit, label) {
  if (!vis(h.x, h.y, 170)) return;
  const { x, y } = h;
  shade(x, y, 52, 16);
  if (tideLantern(x, y, 165, lit)) {
    if (label) plaque(label, x, y + 35, lit ? aqua : '#ff994c');
    return;
  }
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
function stand(h, draw) {
  g.save();
  g.translate(0, -terrainZ(h.x, h.y));
  draw();
  g.restore();
}
function world() {
  drawCoast();
  drawHarbour(true);
  drawLineHouse();
  shrines.forEach((h, i) => stand(h, () => beacon(h, progress().bosses.includes('beacon' + i), h.name.toUpperCase())));
  stand(gate, () => {
    for (const d of [-1, 1]) beacon({ x: gate.x + d * 90, y: gate.y }, true, '');
    ring(gate.x, gate.y, 64, gold, 5);
    glow(gate.x, gate.y, 78, aqua, 0.7);
    plaque('THE PEARL VAULT', gate.x, gate.y + 70, gold);
  });
}
function raid() {
  // Both decks must sit underneath both ends, including the hall the party has just cleared.
  cathedral();
  outerCourt();
  causeways();
  for (const [i, h] of rooms.entries()) {
    const { x, y } = h;
    if (!vis(x, y, h.r + 260)) continue;
    if (!floorOfTides(i, h)) {
      mosaic(i, h);
      inlay(i, h);
    }
    if (i === 2) unseal(h);
    if (i < 2 && sea.stage === i) plaque('SEALED', x + h.r - 86, y, gold);
  }
  if (vis(stairs.x, stairs.y, 194)) for (const sign of [-1, 1]) tideLantern(stairs.x + sign * 71, stairs.y - 29, 112);
  plaque('E · EXIT', stairs.x, stairs.y + 42, gold);
  ring(stairs.x, stairs.y, 40, aqua);
}
export function tideScene() {
  const raidHere = pocketAt(player.x, player.y) === 'rift';
  g.fillStyle = raidHere ? '#110f24' : '#194860';
  g.fillRect(0, 0, W, H);
  if (raidHere) deepWater();
  g.save();
  g.translate(-cam.x, -cam.y);
  if (raidHere) {
    raid();
    drawOath();
  } else {
    lightsForView(true);
    if (wreck(player)) wreckSea();
    else world();
    drawVesperra();
    lightLandscape(true);
    if (!wreck(player)) townLife();
    if (!wreck(player)) drawPeople(true);
  }
  drawShapes(vis, false, !raidHere);
  projectLandscape();
  drawCombat(vis);
  drawParty();
  g.restore();
}
// Each regent carries a different relic. The shoulders pull back through the actual cast, then follow through.
function tideRaiment(i, t, c, m) {
  const { step, lift, wind, strike, flinch } = m,
    deep = i === 3,
    coral = i === 2,
    masked = i === 1;
  const plate = deep ? '#7e2756' : coral ? '#914443' : '#245475',
    edge = deep ? '#ffb99c' : coral ? '#ffd391' : '#b1ffed';
  const rise = wind * 23 - strike * 11;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    if (deep) {
      for (let k = 0; k < 4; k++) {
        const u = t * 3.7 + k * 1.6 + side,
          reach = 74 + k * 8 + Math.cos(u) * 11 + strike * 19,
          h = -18 - k * 17 - rise;
        const bend = 23 * Math.sin(u * 0.8);
        const chain = [
          [3, 9],
          [43, 20 - 9 * k],
          [reach + 6, h + 36],
          [reach + bend, h + 12],
          [reach + bend * 0.67, h],
        ];
        l(ink, 17, ...chain);
        l('#843963', 12, ...chain);
        l(c, 3, ...chain);
        for (const [x, y] of chain.slice(1, 4)) {
          o(x, y, 6, 6, ink);
          o(x, y, 4, 4, c);
          o(x, y, 2, 2, edge);
        }
        p(ink, [reach + bend * 0.67 - 8, h], [reach + bend * 0.67 + 4, h - 19], [reach + bend * 0.67 + 7, h]);
        p(edge, [reach + bend * 0.67 - 5, h], [reach + bend * 0.67 + 4, h - 17], [reach + bend * 0.67 + 1, h]);
      }
    } else {
      const foot = 15 + step * 6,
        base = 36 - Math.max(0, lift * side) * 8;
      l(ink, 17, [11, 9], [foot, base]);
      p(plate, [foot - 7, base - 15], [foot + 7, base - 19], [foot + 11, base], [foot - 6, base]);
      l(c, 2, [foot - 7, base - 14], [foot + 7, base - 18], [foot + 9, base - 10]);
      for (let k = 0; k < 3; k++) {
        const x = 65 - k * 4 + Math.sin(t * 2 + k) * 4,
          y = -75 + 16 * k - rise * 0.5;
        p(ink, [8, -22], [x + 6, y], [x - 2, y + 23], [24, 10]);
        p(plate, [10, -19], [x + 2, y + 6], [x - 5, y + 21], [24, 6]);
        p(c, [12, -18], [x + 2, y + 6], [x - 12, y + 23]);
        l(edge, 1.7, [23, -14], [x - 5, y + 14]);
      }
    }
    const x = 42 + strike * 10,
      y = 3 - rise + step * side * 3;
    l(ink, 20, [15, -17], [30, y + 3], [x, y]);
    l(plate, 12, [15, -17], [30, y + 3], [x, y]);
    p(ink, [10, -23], [32, -36], [48, -25], [44, -6], [23, -9]);
    p(plate, [12, -23], [32, -32], [45, -23], [41, -9], [24, -12]);
    p(c, [12, -23], [32, -32], [45, -23], [33, -25], [22, -19]);
    l(edge, 2, [22, -17], [33, -22], [44, -20]);
    if (!deep && side === 1) {
      g.save();
      g.translate(x, y);
      g.rotate(0.12 - wind * 0.43 + strike * 0.91);
      l(ink, 9, [0, 31], [0, -63]);
      l(gold, 4, [0, 30], [0, -62]);
      for (const d of [-1, 1]) {
        p(ink, [0, -42], [d * 16, -56], [d * 19, -78], [d * 7, -59], [0, -57]);
        p(c, [0, -45], [d * 14, -56], [d * 17, -73], [d * 7, -55]);
      }
      p(ink, [0, -95], [-10, -64], [0, -54], [10, -64]);
      p(c, [0, -91], [-7, -64], [0, -57], [7, -64]);
      p(edge, [0, -91], [-7, -64], [0, -57]);
      if (wind) glow(0, -66, 44, c, wind * 0.55);
      g.restore();
    }
    o(x, y, 13, 12, ink);
    for (let k = -1; k <= 1; k++) {
      o(x + k * 7, y, 4, 8, plate);
      o(x + k * 7, y - 4, 3, 3, c);
    }
    g.restore();
  }
  g.save();
  g.translate(-flinch * 4, Math.sin(t * 2.75) * 2 + strike * 6);
  p(ink, [0, -48], [-33, -17], [-29, 21], [0, 39], [29, 21], [33, -17]);
  for (const d of [-1, 1]) {
    p(plate, [0, -32], [d * 28, -16], [d * 22, 17], [0, 31]);
    for (let k = 0; k < 3; k++) {
      const y = k * 10 - 12,
        x = (28 - 3 * k) * d;
      p(ink, [0, y + 12], [x, y - 4], [x, y + 6], [0, y + 21]);
      p(plate, [0, y + 12], [x, y - 4], [x * 0.87, y + 5], [0, y + 17]);
      l(c, 2, [0, y + 13], [x, y - 4]);
    }
  }
  o(0, 3, 14, 17, ink);
  p(c, [0, -12], [-10, 3], [0, 18], [10, 3]);
  p(edge, [0, -10], [-8, 3], [0, 13]);
  if (!masked && !deep) {
    g.translate(0, -36 - wind * 3);
    p(ink, [-23, -14], [0, -29], [23, -14], [19, 10], [0, 25], [-19, 10]);
    for (const d of [-1, 1]) {
      p(plate, [0, -24], [d * 20, -13], [d * 16, 9], [0, 21]);
      p(ink, [0, 0], [d * 19, -8], [d * 13, 4], [0, 12]);
      l(c, 4, [d * 3, 3], [d * 12, -1]);
      p(ink, [0, -8], [d * 16, 0], [d * 29, -43], [d * 12, -26], [0, -60]);
      p(gold, [0, -11], [d * 15, -4], [d * 26, -38], [d * 11, -21], [0, -55]);
      p('#ad6334', [0, -15], [d * 14, -9], [d * 20, -25], [d * 10, -17], [0, -46]);
      l(edge, 2, [0, -10], [d * 15, -4], [d * 19, -16]);
    }
    p(c, [0, -34], [-6, -20], [0, -11], [6, -20]);
  }
  g.restore();
}

const captains = ['varric', 'gyreSister', 'coralRegent', 'nhal'];
const infantry = ['reefGuard', 'reefHarpooner', 'veilWisp'];
const castKeys = [
  [1, 0.52, 0.18],
  [0.21, 0.96, 1],
  [1, 0.42, 0.22],
  [1, 0.16, 0.38],
];
function armoured(e, i, t, c) {
  const boss = i >= 0,
    kind = boss ? captains[i] : infantry[e.role || 0],
    wastes = e.x < west;
  const charge =
    boss &&
    shapes.find(
      (h) =>
        h.tide === 'rift' &&
        (i === 0
          ? h.kind === 'line'
          : i === 1
            ? h.kind === 'beam'
            : i === 2
              ? h.kind === 'donut' || (h.kind === 'circle' && h.r === 252)
              : h.kind === 'wave') &&
        h.age <= h.delay + (h.lasts || 0),
    );
  const duration = i === 1 ? 2.8 : i === 2 ? (e.turn % 2 === 1 ? 3.4 : 2.5) : 0.84;
  // Staggered spears and the two rotating beams retain their actual server-facing directions.
  const warning = charge ? Math.max(0, charge.delay - charge.age) : e.wind;
  const motion = monsterPose(e, warning, charge?.delay || duration);
  const action = charge?.kind === 'beam' ? Number(charge.spin < 0) : Number(e.turn % 2 === 0);
  const active = i === 1 && charge && charge.age >= charge.delay;
  const wind = active ? 0.67 : motion.wind;
  const power = 0.25 + wind + motion.strike * 0.73;
  const scale = boss ? [1.43, 1.46, 1.61, 1.69][i] : e.role === 2 ? 0.78 : 0.91;
  const visit = !boss && wastes ? 1 : 0;
  const light = castKeys[i] || [0.42, 0.84, 1];
  const yaw = -0.42 * Math.cos(e.face || 0) + 0.08 * sin(t * 2 + e.x * 0.01);
  const turn = i === 3 ? 0.4 : i === 2 ? 0.68 : 1;
  // Nhal pushes through the throne in the final beat of its shattering animation.
  const rise = i === 3 ? rising(t) : 1;
  const posed = drawSovereign(g, e, kind, {
    ...motion,
    wind,
    t,
    scale: scale * (1 - 0.54 * (1 - rise) ** 3),
    y: rise === 1 ? 0 : -27 * sin(Math.PI * rise),
    action,
    phase: visit,
    rage: e.hp < e.max * 0.35 ? 1 : 0,
    ground: boss ? 0.32 : 0.26,
    face: yaw * turn,
    light: [0, -62, 49, power * 5, ...light],
  });
  if (!posed) return false;
  if (rise < 1) {
    g.save();
    g.globalAlpha = sin(Math.PI * rise);
    for (let k = 0; k < 40; k++) {
      const a = k * 2.39,
        r = rise * (71 + ((k * 41) % 96));
      const u = r * Math.cos(a),
        v = r * sin(a) * 0.43 - sin(Math.PI * rise) * (11 + ((k * 17) % 71));
      o(u, v, 1.6, 3 + (k % 5), '#ffe6cc', a * 0.28);
    }
    g.restore();
  }
  if (!boss && wastes) plaque(['Shadow Guard', 'Ash Cantor', 'Veil Wisp'][e.role], 0, -97, '#edcbff');
  if (boss) {
    if (i === 1) {
      const angle = charge ? beamAngle(charge) : t * 0.59;
      for (const sign of [-1, 1]) {
        const x = sign * 109 * Math.cos(angle),
          y = sign * 76 * Math.sin(angle) - 44;
        glow(x, y, 29, '#42dcd4', 0.26 + 0.26 * wind);
        g.save();
        g.translate(x, y);
        g.rotate(0.37 * sin(t * 2 + sign));
        p('#b28a57', [-7, -7], [0, -21], [7, -7], [7, 5], [0, 15], [-7, 5]);
        p('#11344a', [-5, -6], [0, -13], [5, -6], [5, 5], [0, 12], [-5, 5]);
        o(0, 0, 3.8, 7, '#bafff6');
        g.restore();
      }
    }
    if (sea.oath === 'exposed') {
      g.save();
      g.scale(1, 0.47);
      ring(0, 0, 88 + 3 * sin(t * 5), aqua, 3);
      g.restore();
      glow(0, -63, 130, aqua, 0.16);
    }
    if (wind > 0.03 || motion.strike > 0.05) {
      const energy = wind * 0.66 + motion.strike;
      g.save();
      g.globalAlpha = Math.min(1, energy);
      for (let j = 0; j < 11; j++) {
        const a = t * 1.8 + j * 2.39,
          q = (t * 1.26 + j * 0.38) % 1;
        const x = (94 - 70 * q) * Math.cos(a),
          y = -6 - 77 * q + 19 * sin(a);
        glow(x, y, 10, c, 0.36);
        o(x, y, 1.7, 2.1, c);
      }
      g.restore();
    }
  } else if (e.wind > 0) glow(0, -31, 36, c, 0.2 + 0.16 * wind);
  return true;
}
const { sin } = Math;
export function tideMob(e) {
  const i = e.index,
    t = state.time,
    c = [gold, aqua, '#ff7754', '#ff629e'][i] || (e.role ? aqua : gold);
  g.save();
  g.translate(e.x, e.y);
  shade(0, 0, e.r * 1.28, 12);
  if (!armoured(e, i, t, c)) {
    g.scale(i < 0 ? 0.64 : i === 3 ? 1.45 : 1.13, i < 0 ? 0.64 : i === 3 ? 1.45 : 1.13);
    g.translate(0, -39 + 5 * Math.sin(t * 3 + e.y * 0.01));
    if (e.x < west && i < 0) {
      p('#32184c', [-39, 36], [0, -75], [39, 36]);
      for (const d of [-1, 1]) p('#b47bff', [d * 12, -49], [d * 36, -85], [d * 22, -22]);
      plaque(['Shadow Guard', 'Ash Cantor', 'Veil Wisp'][e.role], 0, -108, '#edcbff');
    }
    const motion = monsterPose(e, e.wind, 0.84);
    if (i >= 0) {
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
      if (i === 0) breakwater(t, motion);
      else if (i === 1) gyre(t, motion);
      else if (i === 2) regent(t, motion);
      else tideRaiment(i, t, c, motion);
    } else if (e.role) {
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
      tideRaiment(-1, t, c, motion);
    }
    if (i >= 0) {
      embellish(i, t, c, motion.wind * 22 - motion.strike * 10);
      if (sea.oath === 'exposed') {
        ring(0, -12, 88 + 3 * Math.sin(t * 5), aqua, 3);
        glow(0, -15, 115, aqua, 0.25);
      }
    }
    if (e.wind > 0) glow(0, -16, 56, c, 0.64);
  }
  g.restore();
  l(ink, 7, [e.x - 28, e.y + 18], [e.x + 28, e.y + 18]);
  l(c, 4, [e.x - 28, e.y + 18], [e.x - 28 + (56 * e.hp) / e.max, e.y + 18]);
}
