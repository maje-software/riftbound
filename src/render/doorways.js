// Layer entrance art between passing characters and keep the interaction point clear.
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { H, W, cam, ctx } from './canvas.js';
import { still } from './battlePaint.js';
import { keep } from './gradients.js';
import { glow, plaque } from './landscape.js';
import { expeditions } from '../world/expeditions.js';

const gates = {
  green: [`delve`, 0, 0, 627, 618, 444, `#92ff96`],
  bell: [`delve`, 627, 0, 627, 620, 385, `#5fefed`],
  lamp: [`delve`, 0, 622, 627, 632, 341, `#ffb63f`],
  gear: [`delve`, 627, 624, 627, 630, 400, `#ff7e32`],
  crown: [`crown`, 0, 0, 627, 578, 525, `#d37aff`],
  pearl: [`crown`, 627, 0, 627, 578, 370, `#63fff0`],
  glass: [`crown`, 0, 595, 627, 588, 347, `#4ff0ac`],
  mirror: [`crown`, 627, 595, 627, 588, 373, `#71caff`],
  kiln: [`kiln`, 0, 0, 1536, 1024, 634, `#ff6626`],
};
const pictures = new Map();
function gateSheet(id) {
  let t = `gate-` + gates[id][0];
  if (!pictures.has(t)) {
    let e = new Image();
    e.decoding = `async`;
    e.src = globalThis.__riftArt?.[t] || `./assets/` + t + `.webp`;
    pictures.set(t, e);
  }
  let n = pictures.get(t);
  return n.complete && n.naturalWidth ? n : null;
}
function inView({ x: e, y: t }) {
  return e > cam.x - 410 && e < cam.x + W + 410 && t > cam.y - 325 && t < cam.y + H + 675;
}
const queued = new Map();
export function submitGate(id, point) {
  return inView(point) ? (gateSheet(id) ? (queued.set(id, point), true) : false) : true;
}
export function atGate(x, y) {
  return expeditions().some(({ id: n, at: r }) => {
    if (n === `maw`) return Math.abs(x - r.x) < 334 && Math.abs(y - r.y) < 174;
    let i = gates[n];
    if (!i) return false;
    let a = i[5];
    return ((x - r.x) / (0.53 * a)) ** 2 + ((y - r.y - 42) / (0.42 * a)) ** 2 < 1;
  });
}
const turn = Math.PI * 2;
// A flat stone: its side in the colour `base`, and its face, four higher, in `face`. The seed gives it its corners.
function slab(x, y, width, height, face, base, seed) {
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const angle = (i * turn) / 7,
      reach = 0.74 + 0.32 * hash2(seed, i);
    ctx.lineTo(x + width * reach * Math.cos(angle), y + height * reach * Math.sin(angle));
  }
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.translate(0, -4);
  ctx.beginPath();
  ctx.moveTo(x - width * 0.79, y);
  ctx.lineTo(x - width * 0.4, y - height * 0.6);
  ctx.lineTo(x + width * 0.58, y - height * 0.72);
  ctx.lineTo(x + width * 0.88, y);
  ctx.lineTo(x + width * 0.42, y + height * 0.56);
  ctx.lineTo(x - width * 0.55, y + height * 0.65);
  ctx.closePath();
  ctx.fillStyle = face;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = `#ffe3ae31`;
  ctx.stroke();
  ctx.restore();
}
// The ground before a gate: dark earth, scattered stones and a path of eight rows. The stones are pictures; what glows or
// spreads over the ground is drawn live, in the order it lies in.
export function forecourt(id, width, colour) {
  const time = state.time,
    hot = id === `kiln` || id === `gear`,
    wet = [`pearl`, `bell`, `glass`, `beacon`].includes(id),
    base = hot ? `#251524` : wet ? `#092832` : id === `crown` ? `#20112e` : `#101721`,
    face = hot ? `#5b3740` : wet ? `#305062` : id === `mirror` ? `#7496b1` : id === `crown` ? `#483969` : `#44463d`,
    s = width / 406,
    name = `forecourt ` + id + ` ` + width + ` `;
  ctx.save();
  ctx.scale(s, s * 0.55);
  ctx.fillStyle = keep(`forecourt ` + base, () => {
    const earth = ctx.createRadialGradient(0, -18, 20, 0, 0, 261);
    earth.addColorStop(0, base);
    earth.addColorStop(0.55, base + `cb`);
    earth.addColorStop(1, base + `00`);
    return earth;
  });
  ctx.fillRect(-280, -280, 560, 560);
  if (wet)
    for (let i = 0; i < 5; i++) {
      const age = (i * 0.2 + time * 0.14) % 1;
      ctx.strokeStyle = colour;
      ctx.globalAlpha = 0.42 * (1 - age);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -7, 68 + 188 * age, 0.35 + 2 * i, 2.82 + 2 * i);
      ctx.stroke();
    }
  ctx.restore();
  still(name + `stones`, 560 * s, 290 * s, 145 * s, () => {
    ctx.scale(s, s);
    for (let i = 0; i < 44; i++) {
      const far = hash2(i, width),
        angle = i * 2.399,
        reach = 130 + 111 * far,
        x = Math.cos(angle) * reach,
        y = Math.sin(angle) * reach * 0.44;
      if (y > 30 && Math.abs(x) < 64) continue; // the path
      ctx.globalAlpha = 1 - 0.73 * far;
      if (hot && i % 3 === 0) glow(x, y, 26, colour, 0.63);
      slab(x, y, 6 + 20 * hash2(width, i), 5 + 7 * far, face, base, i);
    }
  });
  for (let row = 0; row < 8; row++) {
    const y = 10 + row * 18,
      bend = Math.sin(row * 0.72) * 7,
      half = 26 + row * 1.6;
    ctx.save();
    ctx.translate(0, y * s);
    still(name + row, 210 * s, 44 * s, 24 * s, () => {
      ctx.scale(s, s);
      ctx.globalAlpha = 1 - 0.108 * row;
      for (const side of [-1, 1]) slab(bend + side * half, 0, 1.22 * half, 15, face, base, 55 + row * side);
    });
    if (hot || id === `crown`) {
      ctx.globalAlpha = 1 - 0.108 * row;
      for (const side of [-1, 1])
        glow((bend + side * half * 2) * s, -3 * s, 14 * s, colour, 0.36 + 0.25 * Math.sin(4 * time + row));
    }
    ctx.restore();
  }
}
// The four cracks beside the kiln's gate, as { path, heat }. They glow and fade, but never move.
let cracks;
function crack(n) {
  const path = new Path2D();
  let x = 178,
    y = 0;
  path.moveTo(x, y);
  for (let i = 0; i < 9; i++) {
    x += (n - 1.15) * 9 + (hash2(i, n) - 0.48) * 30;
    y += 7 + hash2(i, 22 + n) * 11;
    path.lineTo(x, y);
  }
  const heat = ctx.createLinearGradient(0, 0, 0, y);
  heat.addColorStop(0, `#ffce52`);
  heat.addColorStop(0.43, `#ff5b16`);
  heat.addColorStop(1, `#fa321200`);
  return { path, heat };
}
function lamps(id, width, colour, time) {
  ctx.save();
  ctx.lineCap = `round`;
  if (id === `kiln`) {
    cracks ??= [0, 1, 2, 3].map(crack);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      for (const [n, { path, heat }] of cracks.entries()) {
        ctx.strokeStyle = `#250e2683`;
        ctx.lineWidth = 6;
        ctx.stroke(path);
        ctx.strokeStyle = heat;
        ctx.lineWidth = 1.6 + Math.sin(time * 3 + n) * 0.7;
        ctx.stroke(path);
      }
      ctx.restore();
    }
  }
  else if (id === `crown` || id === `gear`)
    for (let i of [-1, 1]) {
      (ctx.save(), ctx.scale(i, 1));
      for (let i = 0; i < 15; i++) {
        let a = width * (0.29 + 0.022 * i),
          o = -1 + 5 * i + Math.sin(i * 0.48) * 6;
        ((ctx.globalAlpha = 1 - (i / 15) ** 4),
          ctx.beginPath(),
          ctx.ellipse(a, o, 9.8, i % 2 ? 2 : 5.2, 0.41, 0, turn),
          (ctx.lineWidth = 6),
          (ctx.strokeStyle = `#140d1c`),
          ctx.stroke(),
          (ctx.lineWidth = 3.2),
          (ctx.strokeStyle = id === `crown` ? `#967993` : `#ac6742`),
          ctx.stroke(),
          i % 4 == 0 && glow(a, o, 21, colour, 0.28 + 0.12 * Math.sin(time * 3 + i)));
      }
      ctx.restore();
    }
  else if (id === `lamp` || id === `green`)
    for (let i = 0; i < 24; i++) {
      let a = (i % 2 ? 1 : -1) * (58 + hash2(17, i) * width * 0.47),
        o = 4 + hash2(12, i) * 86,
        s = 5 + hash2(i, 5) * 9,
        c = id === `lamp`;
      ((ctx.lineWidth = c ? 4 : 1.4),
        (ctx.strokeStyle = c ? `#d8b073` : `#56764b`),
        ctx.beginPath(),
        ctx.moveTo(a, o),
        ctx.lineTo(a + 2, o - s * 1.52),
        ctx.stroke(),
        ctx.beginPath(),
        ctx.ellipse(a + 1, o - 1.59 * s, s, s * 0.74, Math.sin(i) * 0.3, Math.PI, 2 * Math.PI),
        (ctx.fillStyle = c ? `#ca6120` : `#87b664`),
        ctx.fill(),
        ctx.beginPath(),
        ctx.ellipse(a + 1, o - s * 1.6, s * 0.78, 2.5, 0.1, 0, turn),
        (ctx.fillStyle = c ? `#ffce75` : `#ddf799`),
        ctx.fill(),
        glow(a, o - s, 16, colour, 0.28 + 0.17 * Math.sin(time * 2 + i)));
    }
  else if (id === `mirror` || id === `glass`)
    for (let r = 0; r < 26; r++) {
      let i = (r % 2 ? 1 : -1) * (72 + hash2(r, 2) * width * 0.4),
        a = 12 + hash2(r, 55) * 61,
        o = 6 + hash2(17, r) * 33;
      ((ctx.fillStyle = id === `glass` ? `#155a56` : `#4272ae`),
        (ctx.strokeStyle = colour),
        (ctx.lineWidth = 1),
        ctx.beginPath(),
        ctx.moveTo(i - 6, a),
        ctx.lineTo(i - 9, a - o * 0.52),
        ctx.lineTo(i - 5 + o * Math.sin(r) * 0.5, a - o),
        ctx.lineTo(i + 6, a - o * 0.42),
        ctx.lineTo(i + 6, a - 1),
        ctx.fill(),
        ctx.stroke(),
        (ctx.fillStyle = colour),
        ctx.beginPath(),
        ctx.moveTo(i + 6, a),
        ctx.lineTo(i - 5 + o * Math.sin(r) * 0.5, a - o),
        ctx.lineTo(i + 7, a - o * 0.52),
        ctx.fill());
    }
  else if (id === `bell` || id === `pearl`)
    for (let e of [-1, 1]) {
      (ctx.save(), ctx.scale(e, 1));
      for (let e = 0; e < 13; e++) {
        let i = (time * 0.38 + e * 0.23) % 1;
        ((ctx.strokeStyle = colour),
          (ctx.lineWidth = 1.8),
          (ctx.globalAlpha = 0.75 * Math.sin(i * Math.PI)),
          ctx.beginPath(),
          ctx.ellipse(width * (0.26 + 0.2 * hash2(e, 4)), 8 + hash2(e, width) * 60, 3 + 34 * i, 2 + 8 * i, 0, 0, turn),
          ctx.stroke());
      }
      ctx.restore();
    }
  ctx.restore();
}
function threshold(id, width, height, colour) {
  let i = state.time;
  ctx.save();
  ctx.globalCompositeOperation = `lighter`;
  if (id === `kiln`)
    for (let e of [-1, 1])
      (glow(e * 29, -253, 25, `#ff5d13`, 0.53 + 0.34 * Math.sin(i * 3)),
        glow(e * 66, -47, 60, colour, 0.48 + 0.17 * Math.sin(i * 5 + e)),
        glow(e * 177, 2, 37, colour, 0.58 + 0.22 * Math.sin(i * 6)));
  (id === `green` || id === `pearl` || id === `crown`) &&
    glow(0, -height * (id === `crown` ? 0.49 : 0.64), width * 0.14, colour, 0.38 + 0.18 * Math.sin(i * 2.1));
  glow(0, -height * 0.17, width * 0.138, colour, 0.14 + 0.06 * Math.sin(3 * i));
  let a = id === `mirror`,
    o = id === `kiln` || id === `gear`,
    s = o ? 56 : 23;
  ctx.fillStyle = colour;
  for (let c = 0; c < s; c++) {
    let s = (hash2(width, c) + i * (0.2 + 0.38 * hash2(c, 19))) % 1,
      l = c % 2 ? 1 : -1,
      u = l * (0.09 + 0.37 * hash2(c, width)) * width + Math.sin(s * 7 + c * 5) * 14,
      d = -height * (a ? 1 - s : s * (0.24 + 0.55 * hash2(c, 11)));
    id === `gear` && ((u = l * width * 0.32 + Math.sin(c + s * 8) * 17), (d -= height * 0.78));
    ctx.globalAlpha = 0.85 * Math.sin(Math.PI * s);
    c % 5 == 0 && glow(u, d, 10, colour, 0.68);
    ctx.beginPath();
    ctx.ellipse(u, d, 0.65 + hash2(c, 41), o ? 3.4 : 1.55, 0.36, 0, turn);
    ctx.fill();
  }
  ctx.restore();
}
export function paintGate(id, point) {
  let n = gateSheet(id);
  if (!n) return false;
  let [, r, i, a, o, s, c] = gates[id],
    l = (o * s) / a,
    u = expeditions().find((t) => t.id === id);
  ctx.save();
  ctx.translate(point.x, point.y);
  forecourt(id, s, c);
  lamps(id, s, c, state.time);
  let d = player.x - point.x,
    f = player.y - point.y;
  if (f < 0 && f > -l && Math.abs(d) < s * 0.47) {
    let e = Math.min(-f, f + l, s * 0.47 - Math.abs(d));
    ctx.globalAlpha = 1 - 0.66 * Math.min(1, e / 64);
  }
  ctx.drawImage(n, r, i, a, o, -s / 2, -l + 24, s, l);
  threshold(id, s, l, c);
  ctx.restore();
  let p = point.y - l - cam.y > 112 || Math.abs(d) > s * 0.65,
    m = p ? point.y - l + 1 : point.y + 51,
    h = p ? point.x : point.x + s * 0.33;
  return (
    plaque(u.name.toUpperCase(), h, m, `#ffebbf`),
    (u.kind === `Raid` || u.kind === `Mythic`) && plaque(id === `kiln` ? `MYTHIC · DRAGON` : u.kind.toUpperCase(), h, m - 22, c),
    true
  );
}

export function drawQueuedGates(add) {
  for (const [id, gate] of queued) add(gate.y, () => paintGate(id, gate), gate);
  queued.clear();
}
