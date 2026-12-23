// Layer entrance art between passing characters and keep the interaction point clear.
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { H, W, cam, ctx } from './canvas.js';
import { still, both, circle, line, trace } from './battlePaint.js';
import { keep } from './gradients.js';
import { glow, plaque } from './landscape.js';
import { GATE_WIDTH, expeditions } from '../world/expeditions.js';
import { groundLift } from './depth.js';

// Their painted sheets, and where each lies on one: x, y, w, h. colour: of its light.
const gates = {
  green: { sheet: 'delve', x: 0, y: 0, w: 627, h: 618, colour: '#92ff96' },
  bell: { sheet: 'delve', x: 627, y: 0, w: 627, h: 620, colour: '#5fefed' },
  lamp: { sheet: 'delve', x: 0, y: 622, w: 627, h: 632, colour: '#ffb63f' },
  gear: { sheet: 'delve', x: 627, y: 624, w: 627, h: 630, colour: '#ff7e32' },
  crown: { sheet: 'crown', x: 0, y: 0, w: 627, h: 578, colour: '#d37aff' },
  pearl: { sheet: 'crown', x: 627, y: 0, w: 627, h: 578, colour: '#63fff0' },
  glass: { sheet: 'crown', x: 0, y: 595, w: 627, h: 588, colour: '#4ff0ac' },
  mirror: { sheet: 'crown', x: 627, y: 595, w: 627, h: 588, colour: '#71caff' },
  kiln: { sheet: 'kiln', x: 0, y: 0, w: 1536, h: 1024, colour: '#ff6626' },
};
const pictures = new Map();
function sheetOf(id) {
  const name = 'gate-' + gates[id].sheet;
  let picture = pictures.get(name);
  if (!picture) {
    picture = new Image();
    picture.decoding = 'async';
    picture.src = globalThis.__riftArt?.[name] || './assets/' + name + '.webp';
    pictures.set(name, picture);
  }
  return picture;
}
function gateSheet(id) {
  const picture = sheetOf(id);
  return picture.complete && picture.naturalWidth ? picture : null;
}
const inSight = ({ x, y }) => x > cam.x - 410 && x < cam.x + W + 410 && y > cam.y - 325 && y < cam.y + H + 675;
const queued = new Map();
// Returns false when the sheet cannot be had: the caller then draws a gate of its own. While it is still on its way nothing is
// drawn, so that no gate is swapped for another before everyone's eyes.
export function submitGate(id, point) {
  if (!inSight(point)) return true;
  const picture = sheetOf(id);
  if (picture.complete && !picture.naturalWidth) return false;
  if (picture.complete) queued.set(id, point);
  return true;
}
const turn = Math.PI * 2;
// A flat stone: its side in the colour 'base', and its face, four higher, in 'face'. The seed gives it its corners.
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
  ctx.strokeStyle = '#ffe3ae31';
  ctx.stroke();
  ctx.restore();
}
// The ground before a gate: dark earth, scattered stones and a path of eight rows. The stones are pictures; what glows or
// spreads over the ground is drawn live, in the order it lies in.
export function forecourt(id, width, colour) {
  const time = state.time,
    hot = id === 'kiln' || id === 'gear',
    wet = ['pearl', 'bell', 'glass', 'beacon'].includes(id),
    base = hot ? '#251524' : wet ? '#092832' : id === 'crown' ? '#20112e' : '#101721',
    face = hot ? '#5b3740' : wet ? '#305062' : id === 'mirror' ? '#7496b1' : id === 'crown' ? '#483969' : '#44463d',
    s = width / 406,
    name = 'forecourt ' + id + ' ' + width + ' ';
  ctx.save();
  ctx.scale(s, s * 0.55);
  ctx.fillStyle = keep('forecourt ' + base, () => {
    const earth = ctx.createRadialGradient(0, -18, 20, 0, 0, 261);
    earth.addColorStop(0, base);
    earth.addColorStop(0.55, base + 'cb');
    earth.addColorStop(1, base + '00');
    return earth;
  });
  ctx.fillRect(-280, -280, 560, 560);
  ctx.restore();
  if (wet) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.6 * s;
    for (let i = 0; i < 5; i++) {
      const age = (i * 0.2 + time * 0.14) % 1,
        reach = (68 + 188 * age) * s;
      ctx.globalAlpha = 0.42 * (1 - age);
      ctx.beginPath();
      ctx.ellipse(0, -3.85 * s, reach, reach * 0.55, 0, 0.35 + 2 * i, 2.82 + 2 * i);
      ctx.stroke();
    }
    ctx.restore();
  }
  still(name + 'stones', 560 * s, 290 * s, 145 * s, () => {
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
    if (hot || id === 'crown') {
      ctx.globalAlpha = 1 - 0.108 * row;
      for (const side of [-1, 1])
        glow((bend + side * half * 2) * s, -3 * s, 14 * s, colour, 0.36 + 0.25 * Math.sin(4 * time + row));
    }
    ctx.restore();
  }
}
// What stands beside the path of a gate. All of it is a picture; only light, embers and rings on the water move.
const DRESSING = {
  kiln: cracks,
  crown: chains,
  gear: chains,
  lamp: mushrooms,
  green: mushrooms,
  mirror: crystals,
  glass: crystals,
  bell: puddles,
  pearl: puddles,
};
// Four cracks to each side of the kiln, each glowing at its own pace.
function cracks() {
  ctx.save();
  for (let n = 0; n < 4; n++) {
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(state.time * 3 + n);
    both(() => {
      ctx.translate(178, 0);
      still('kiln crack ' + n, 460, 190, 6, () => crack(n));
    });
  }
  ctx.restore();
}
function crack(n) {
  const path = new Path2D();
  let x = 0,
    y = 0;
  path.moveTo(x, y);
  for (let i = 0; i < 9; i++) {
    x += (n - 1.15) * 9 + (hash2(i, n) - 0.48) * 30;
    y += 7 + hash2(i, 22 + n) * 11;
    path.lineTo(x, y);
  }
  const heat = ctx.createLinearGradient(0, 0, 0, y);
  heat.addColorStop(0, '#ffce52');
  heat.addColorStop(0.43, '#ff5b16');
  heat.addColorStop(1, '#fa321200');
  trace(path, null, '#250e2683', 6);
  trace(path, null, heat, 2);
}
function chains(id, wide, colour) {
  const place = (i) => [wide * (0.29 + 0.022 * i), -1 + 5 * i + Math.sin(i * 0.48) * 6];
  still('gate chains ' + id, wide * 1.2 + 32, 106, 20, () =>
    both(() => {
      for (let i = 0; i < 15; i++) {
        const [x, y] = place(i);
        ctx.globalAlpha = 1 - (i / 15) ** 4;
        circle(x, y, 9.8, i % 2 ? 2 : 5.2, null, 0.41, '#140d1c', 6);
        circle(x, y, 9.8, i % 2 ? 2 : 5.2, null, 0.41, id === 'crown' ? '#967993' : '#ac6742', 3.2);
      }
    }),
  );
  both(() => {
    for (let i = 0; i < 15; i += 4) {
      ctx.globalAlpha = 1 - (i / 15) ** 4;
      glow(...place(i), 21, colour, 0.28 + 0.12 * Math.sin(state.time * 3 + i));
    }
  });
}
function mushrooms(id, wide, colour) {
  const lit = id === 'lamp',
    place = (i) => [(i % 2 ? 1 : -1) * (58 + hash2(17, i) * wide * 0.47), 4 + hash2(12, i) * 86, 5 + hash2(i, 5) * 9];
  still('gate mushrooms ' + id, wide * 0.94 + 150, 136, 38, () => {
    for (let i = 0; i < 24; i++) {
      const [x, y, size] = place(i);
      line(lit ? '#d8b073' : '#56764b', lit ? 4 : 1.4, x, y, x + 2, y - size * 1.52);
      ctx.beginPath();
      ctx.ellipse(x + 1, y - 1.59 * size, size, size * 0.74, Math.sin(i) * 0.3, Math.PI, 2 * Math.PI);
      ctx.fillStyle = lit ? '#ca6120' : '#87b664';
      ctx.fill();
      circle(x + 1, y - size * 1.6, size * 0.78, 2.5, lit ? '#ffce75' : '#ddf799', 0.1);
    }
  });
  for (let i = 0; i < 24; i++) {
    const [x, y, size] = place(i);
    glow(x, y - size, 16, colour, 0.28 + 0.17 * Math.sin(state.time * 2 + i));
  }
}
function crystals(id, wide, colour) {
  still('gate crystals ' + id, wide * 0.8 + 210, 120, 36, () => {
    for (let i = 0; i < 26; i++) {
      const x = (i % 2 ? 1 : -1) * (72 + hash2(i, 2) * wide * 0.4),
        y = 12 + hash2(i, 55) * 61,
        high = 6 + hash2(17, i) * 33,
        tip = [x - 5 + high * Math.sin(i) * 0.5, y - high];
      ctx.beginPath();
      for (const p of [[x - 6, y], [x - 9, y - high * 0.52], tip, [x + 6, y - high * 0.42], [x + 6, y - 1]]) ctx.lineTo(...p);
      ctx.fillStyle = id === 'glass' ? '#155a56' : '#4272ae';
      ctx.fill();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      for (const p of [[x + 6, y], tip, [x + 7, y - high * 0.52]]) ctx.lineTo(...p);
      ctx.fillStyle = colour;
      ctx.fill();
    }
  });
}
function puddles(id, wide, colour) {
  both(() => {
    for (let i = 0; i < 13; i++) {
      const age = (state.time * 0.38 + i * 0.23) % 1;
      ctx.globalAlpha = 0.75 * Math.sin(age * Math.PI);
      circle(wide * (0.26 + 0.2 * hash2(i, 4)), 8 + hash2(i, wide) * 60, 3 + 34 * age, 2 + 8 * age, null, 0, colour, 1.8);
    }
  });
}
// The light in the opening and the motes that drift there: they fall from the mirror and rise from all others.
function threshold(id, wide, high, colour) {
  const t = state.time,
    fiery = id === 'kiln' || id === 'gear';
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (id === 'kiln')
    for (const side of [-1, 1]) {
      glow(side * 29, -253, 25, '#ff5d13', 0.53 + 0.34 * Math.sin(t * 3));
      glow(side * 66, -47, 60, colour, 0.48 + 0.17 * Math.sin(t * 5 + side));
      glow(side * 177, 2, 37, colour, 0.58 + 0.22 * Math.sin(t * 6));
    }
  if (id === 'green' || id === 'pearl' || id === 'crown')
    glow(0, -high * (id === 'crown' ? 0.49 : 0.64), wide * 0.14, colour, 0.38 + 0.18 * Math.sin(t * 2.1));
  glow(0, -high * 0.17, wide * 0.138, colour, 0.14 + 0.06 * Math.sin(3 * t));
  ctx.fillStyle = colour;
  for (let i = 0; i < (fiery ? 56 : 23); i++) {
    const age = (hash2(wide, i) + t * (0.2 + 0.38 * hash2(i, 19))) % 1,
      side = i % 2 ? 1 : -1;
    let x = side * (0.09 + 0.37 * hash2(i, wide)) * wide + Math.sin(age * 7 + i * 5) * 14,
      y = -high * (id === 'mirror' ? 1 - age : age * (0.24 + 0.55 * hash2(i, 11)));
    if (id === 'gear') {
      x = side * wide * 0.32 + Math.sin(i + age * 8) * 17;
      y -= high * 0.78;
    }
    ctx.globalAlpha = 0.85 * Math.sin(Math.PI * age);
    if (i % 5 === 0) glow(x, y, 10, colour, 0.68);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.65 + hash2(i, 41), fiery ? 3.4 : 1.55, 0.36, 0, turn);
    ctx.fill();
  }
  ctx.restore();
}
// Returns false while the sheet is missing.
export function paintGate(id, point) {
  const sheet = gateSheet(id);
  if (!sheet) return false;
  const { x, y, w, h, colour } = gates[id],
    wide = GATE_WIDTH[id],
    high = (h * wide) / w,
    { name, kind } = expeditions().find((e) => e.id === id),
    dx = player.x - point.x,
    dy = player.y - point.y;
  ctx.save();
  ctx.translate(point.x, point.y);
  forecourt(id, wide, colour);
  DRESSING[id](id, wide, colour);
  // It fades for a player who walks behind it.
  if (dy < 0 && dy > -high && Math.abs(dx) < wide * 0.47) {
    const inside = Math.min(-dy, dy + high, wide * 0.47 - Math.abs(dx));
    ctx.globalAlpha = 1 - 0.66 * Math.min(1, inside / 64);
  }
  ctx.drawImage(sheet, x, y, w, h, -wide / 2, -high + 24, wide, high);
  threshold(id, wide, high, colour);
  ctx.restore();
  // Its name stands over it, or beside the path where there is no room above it.
  const above = point.y - high - cam.y > 112 || Math.abs(dx) > wide * 0.65,
    nameX = above ? point.x : point.x + wide * 0.33,
    nameY = above ? point.y - high + 1 : point.y + 51;
  plaque(name.toUpperCase(), nameX, nameY, '#ffebbf');
  if (kind === 'Raid' || kind === 'Mythic')
    plaque(id === 'kiln' ? 'MYTHIC · DRAGON' : kind.toUpperCase(), nameX, nameY - 22, colour);
  return true;
}

export function drawQueuedGates(add) {
  for (const [id, gate] of queued) add(gate.y, () => paintGate(id, gate), gate, groundLift(gate.x, gate.y));
  queued.clear();
}
