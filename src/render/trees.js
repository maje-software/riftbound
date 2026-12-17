// Trees, monuments and their cached sprites.
import { terrainHash, terrainSmooth } from '../core/math.js';
import { terrainSeed } from '../core/seed.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { drawSprite, finishSprite, spriteFrom, startSprite } from './sprites.js';
import { structures, trees } from '../world/map.js';

// Strange trees: cached hand-shaped procedural silhouettes, roots, bark, hanging tendrils.
const treePalettes = [
  ['#202e38', '#364b59', '#648698'],
  ['#2d203b', '#573450', '#a16c9b'],
  ['#34232c', '#633541', '#b66b70'],
  ['#172e2e', '#27594e', '#5d9b88'],
  ['#202940', '#3d4d79', '#768ac4'],
  ['#393026', '#675139', '#ae9360'],
];
function makeTreeSprite(shape, palette) {
  const g = startSprite(),
    cols = treePalettes[palette];
  let seed = shape * 19319 + 82411;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const height = 134 + rng() * 55,
    lean = (rng() - 0.5) * 48,
    spread = 28 + rng() * 21,
    form = shape % 4;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const branch = (x, y, x2, y2, w) => {
    const bx = (x + x2) / 2 + (rng() - 0.5) * 17,
      by = (y + y2) / 2;
    g.lineWidth = w;
    g.strokeStyle = '#10141c';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(bx, by, x2, y2);
    g.stroke();
    g.lineWidth = Math.max(1, w * 0.23);
    g.strokeStyle = cols[1];
    g.beginPath();
    g.moveTo(x - w * 0.17, y);
    g.quadraticCurveTo(bx - w * 0.16, by, x2, y2);
    g.stroke();
  };
  // exposed roots and tall sinuous trunks
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + rng() * 0.45;
    branch(0, 0, Math.cos(a) * (13 + rng() * 14), Math.sin(a) * (6 + rng() * 8), 3 + rng() * 3);
  }
  const bark = g.createLinearGradient(-13, 0, 14, 0);
  bark.addColorStop(0, '#0b1119');
  bark.addColorStop(0.43, cols[1]);
  bark.addColorStop(0.6, '#26303a');
  bark.addColorStop(1, '#0b1016');
  g.fillStyle = bark;
  g.beginPath();
  g.moveTo(-13, 6);
  g.bezierCurveTo(-6, -height * 0.23, lean * 0.27 - 14, -height * 0.56, lean - 3, -height);
  g.bezierCurveTo(lean + 7, -height * 0.55, lean * 0.27 + 8, -height * 0.22, 12, 6);
  g.closePath();
  g.fill();
  const tips = [];
  for (let k = 0; k < 7; k++) {
    const z = 0.28 + k * 0.093,
      side = k % 2 ? 1 : -1,
      bx = lean * z,
      by = -height * z,
      ex = bx + side * (spread * (0.72 + rng() * 0.35)) * (1 - z * 0.24),
      ey = by - 18 - rng() * 24;
    branch(bx, by, ex, ey, 6 - z * 3);
    const tx = ex + side * (5 + rng() * 13),
      ty = ey - 15 - rng() * 15;
    branch(ex, ey, tx, ty, 2.6);
    branch(ex, ey, ex - side * 12, ey - 19, 1.5);
    tips.push([tx, ty, 17 + rng() * 12]);
  }
  tips.push([lean, -height, 24 + rng() * 8]);
  // Jagged, asymmetric canopy clumps, not circular lollipop trees.
  for (let k = 0; k < tips.length; k++) {
    const [x, y, r] = tips[k];
    if (form === 1 && k % 3 !== 0) continue;
    const rr = r * (form === 2 ? 0.77 : 1);
    const outline = [];
    for (let j = 0; j < 23; j++) {
      const angle = (j * Math.PI * 2) / 23,
        rad = rr * (0.58 + rng() * 0.53);
      outline.push([x + Math.cos(angle) * rad, y + Math.sin(angle) * rad * (form === 3 ? 1.05 : 0.66)]);
    }
    const grad = g.createLinearGradient(x, y - rr, x, y + rr);
    grad.addColorStop(0, cols[1]);
    grad.addColorStop(0.4, cols[0]);
    grad.addColorStop(1, '#0c121b');
    g.fillStyle = grad;
    g.beginPath();
    outline.forEach(([xx, yy], j) => (j ? g.lineTo(xx, yy) : g.moveTo(xx, yy)));
    g.closePath();
    g.fill();
    for (let q = 0; q < 24; q++) {
      const a = rng() * 6.283,
        l = rng() * rr * 0.72,
        xx = x + Math.cos(a) * l,
        yy = y + Math.sin(a) * l * 0.55;
      g.strokeStyle = q % 4 === 0 ? cols[2] : cols[1];
      g.globalAlpha = q % 4 === 0 ? 0.4 : 0.5;
      g.lineWidth = 1 + rng();
      g.beginPath();
      g.moveTo(xx, yy);
      g.lineTo(xx + (rng() - 0.5) * 9, yy - 3 - rng() * 5);
      g.stroke();
    }
    g.globalAlpha = 1;
    // Hanging moss and spectral threads.
    for (let j = 0; j < 4; j++) {
      const xx = x + (rng() - 0.5) * rr * 1.4,
        yy = y + rr * 0.28,
        drop = 8 + rng() * 23;
      g.strokeStyle = j % 2 ? cols[0] : cols[1];
      g.lineWidth = 0.8 + rng();
      g.beginPath();
      g.moveTo(xx, yy);
      g.quadraticCurveTo(xx + 5, yy + drop * 0.6, xx - 3, yy + drop);
      g.stroke();
    }
  }
  // luminous bark fissures and sparse eerie nodes
  for (let k = 0; k < 5; k++) {
    const y = -height * (0.12 + rng() * 0.65),
      x = lean * (-y / height) * 0.72 + (rng() - 0.5) * 5;
    g.strokeStyle = cols[2];
    g.globalAlpha = 0.6;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x, y + 6);
    g.lineTo(x - 2, y);
    g.lineTo(x + 1, y - 5);
    g.stroke();
  }
  g.globalAlpha = 1;
  return finishSprite();
}
let treeSprites;
let bloodTreeSprites;
export let shadowSprite;
// A precomposited color-cycle atlas: one sprite draw per visible tree, not two.
// Each shape has its own palette sequence, while each tree keeps independent phase and speed.
const treeCycleSteps = 8;
let treeCycles;
export function drawWeirdTree(t) {
  const q = t.scale * 1.22,
    phase = t.huePhase + state.time * t.hueSpeed,
    frames = treeCycles[t.style],
    idx = Math.floor(phase * treeCycleSteps) % frames.length;
  const corruption = worldBloodAmount(),
    x = t.x + Math.sin(state.time * 0.75 + t.huePhase) * 1.4;
  if (corruption < 1) drawSprite(frames[idx], x, t.y, q);
  if (corruption > 0) {
    ctx.save();
    ctx.globalAlpha = corruption;
    drawSprite(bloodTreeSprites[t.style], x, t.y, q);
    ctx.restore();
  }
}
// Floating necropolis: detailed sprites with independent hovering motion.
function makeMonument(kind, variant) {
  const c = terrainCanvas(320, 320),
    g = c.getContext('2d');
  g.translate(160, 156);
  g.lineJoin = 'round';
  const poly = (pts, color, stroke) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = color;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = 1.5;
      g.stroke();
    }
  };
  const glow = g.createRadialGradient(0, 0, 15, 0, 0, 150);
  glow.addColorStop(0, variant ? '#c725573b' : '#5a7cff30');
  glow.addColorStop(1, '#0000');
  g.fillStyle = glow;
  g.fillRect(-160, -155, 320, 310);
  if (kind === 'skull') {
    const bone = g.createLinearGradient(-90, -100, 85, 95);
    bone.addColorStop(0, '#c7c7c1');
    bone.addColorStop(0.38, '#858792');
    bone.addColorStop(0.72, '#494353');
    bone.addColorStop(1, '#252533');
    g.beginPath();
    g.moveTo(-80, 12);
    g.bezierCurveTo(-124, -65, -80, -116, 0, -118);
    g.bezierCurveTo(80, -116, 124, -65, 80, 12);
    g.lineTo(64, 41);
    g.lineTo(45, 44);
    g.lineTo(40, 85);
    g.quadraticCurveTo(0, 108, -40, 85);
    g.lineTo(-45, 44);
    g.lineTo(-64, 41);
    g.closePath();
    g.fillStyle = bone;
    g.fill();
    g.strokeStyle = '#32313e';
    g.lineWidth = 3;
    g.stroke();
    poly(
      [
        [-78, -23],
        [-62, -50],
        [-25, -49],
        [-13, -22],
        [-27, 7],
        [-59, 10],
      ],
      '#151522',
    );
    poly(
      [
        [78, -23],
        [62, -50],
        [25, -49],
        [13, -22],
        [27, 7],
        [59, 10],
      ],
      '#151522',
    );
    for (const x of [-45, 45]) {
      const eye = g.createRadialGradient(x, -22, 1, x, -22, 30);
      eye.addColorStop(0, variant ? '#fff1dc' : '#d8f9ff');
      eye.addColorStop(0.15, variant ? '#ff455e' : '#6dc7ff');
      eye.addColorStop(0.6, variant ? '#d51d4355' : '#3d70d955');
      eye.addColorStop(1, '#0000');
      g.fillStyle = eye;
      g.fillRect(x - 30, -52, 60, 60);
    }
    poly(
      [
        [0, -4],
        [-12, 24],
        [-5, 30],
        [0, 25],
        [5, 30],
        [12, 24],
      ],
      '#151522',
    );
    g.fillStyle = '#151522';
    g.fillRect(-36, 47, 72, 25);
    for (let j = 0; j < 8; j++) {
      const x = -34 + j * 8.6;
      g.fillStyle = j % 2 ? '#8e8e95' : '#b3b1ac';
      g.fillRect(x, 43, 6.5, 13);
      g.fillRect(x, 65, 6.5, 10);
    }
    g.strokeStyle = '#373442';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-21, -115);
    g.lineTo(-12, -91);
    g.lineTo(-26, -71);
    g.lineTo(-18, -60);
    g.moveTo(72, -78);
    g.lineTo(52, -65);
    g.lineTo(57, -53);
    g.stroke();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.399;
      const x = Math.cos(a) * (104 + (i % 2) * 13),
        y = Math.sin(a) * 98 + 12;
      poly(
        [
          [x, y - 5],
          [x + 6, y],
          [x, y + 8],
          [x - 5, y],
        ],
        i % 2 ? '#595667' : '#353345',
      );
    }
  } else {
    // Inverted stone island, stepped obsidian temple and red/blue lit doorway.
    poly(
      [
        [-125, 59],
        [0, 21],
        [125, 59],
        [80, 100],
        [8, 147],
        [-65, 109],
      ],
      '#272433',
      '#615063',
    );
    poly(
      [
        [-125, 59],
        [0, 87],
        [8, 147],
        [-65, 109],
      ],
      '#403344',
    );
    poly(
      [
        [0, 87],
        [125, 59],
        [80, 100],
        [8, 147],
      ],
      '#1b1c2b',
    );
    for (let i = 0; i < 5; i++) {
      const w = 112 - i * 19,
        y = 48 - i * 24,
        h = 18;
      poly(
        [
          [-w, y],
          [0, y - 32],
          [w, y],
          [0, y + 32],
        ],
        i % 2 ? '#636477' : '#575362',
        '#77718a',
      );
      poly(
        [
          [-w, y],
          [0, y + 32],
          [0, y + 32 + h],
          [-w, y + h],
        ],
        '#393748',
      );
      poly(
        [
          [0, y + 32],
          [w, y],
          [w, y + h],
          [0, y + 32 + h],
        ],
        '#242638',
      );
      g.strokeStyle = '#88738a';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-w, y + 2);
      g.lineTo(0, y + 34);
      g.stroke();
    }
    poly(
      [
        [-23, -54],
        [0, -67],
        [23, -54],
        [23, -20],
        [0, -7],
        [-23, -20],
      ],
      '#777181',
      '#a69bad',
    );
    poly(
      [
        [0, -47],
        [15, -54],
        [15, -24],
        [0, -14],
      ],
      '#16151e',
    );
    g.strokeStyle = variant ? '#ff4765' : '#7ed5ff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -16);
    g.lineTo(0, -43);
    g.lineTo(15, -50);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const x = -(78 - i * 13),
        y = 59 - i * 24;
      g.fillStyle = variant ? '#dc4a66' : '#7bcce6';
      g.fillRect(x, y, 4, 3);
    }
  }
  return c;
}
let monumentSprites;
const bloodMonumentSprites = {};
export function drawFloatingMonument(b) {
  const x = b.x + b.w / 2,
    y = b.y + b.h / 2,
    q = b.type === 'keep' ? 1.15 : Math.max(0.66, b.w / 185),
    lift = 108 + Math.sin(b.skyPhase) * 22 + Math.sin(state.time * 0.8 + b.skyPhase) * 9;
  ctx.drawImage(shadowSprite, x - 100 * q, y - 31 * q, 200 * q, 76 * q);
  const red = worldBloodAmount();
  if (red < 1) ctx.drawImage(monumentSprites[b.skyKind][b.skyVariant], x - 160 * q, y - lift - 156 * q, 320 * q, 320 * q);
  if (red > 0) {
    ctx.save();
    ctx.globalAlpha = red;
    ctx.drawImage(bloodMonumentSprites[b.skyKind][b.skyVariant], x - 160 * q, y - lift - 156 * q, 320 * q, 320 * q);
    ctx.restore();
  }
}

// Runs once at startup, called by main.js.
export function setupTrees() {
  treeSprites = Array.from({ length: 12 }, (_, i) => treePalettes.map((_, j) => makeTreeSprite(i, j)));
  treePalettes.push(['#280912', '#75112b', '#e64b62']);
  bloodTreeSprites = Array.from({ length: 12 }, (_, i) => makeTreeSprite(i, 6));
  for (const t of trees) {
    const n = terrainHash(Math.floor(t.x), Math.floor(t.y), terrainSeed);
    t.style = Math.floor(n * 12);
    t.scale = 0.6 + t.r / 38;
    t.lean = (terrainHash(Math.floor(t.y), Math.floor(t.x), terrainSeed + 17) - 0.5) * 0.12;
    t.huePhase = n * 47;
    t.hueSpeed = 0.12 + terrainHash(Math.floor(t.x), Math.floor(t.y), terrainSeed + 22) * 0.13;
    t.colorOrder = Array.from({ length: 6 }, (_, i) => i).sort(
      (a, b) => terrainHash(a, Math.floor(t.x), terrainSeed) - terrainHash(b, Math.floor(t.x), terrainSeed),
    );
  }
  trees.sort((a, b) => a.y - b.y);
  shadowSprite = terrainCanvas(128, 128);
  {
    const g = shadowSprite.getContext('2d'),
      grad = g.createRadialGradient(64, 64, 3, 64, 64, 64);
    grad.addColorStop(0, 'rgba(2,5,9,.74)');
    grad.addColorStop(0.38, 'rgba(2,5,9,.4)');
    grad.addColorStop(1, 'rgba(2,5,9,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
}

// Runs once at startup, called by main.js.
export function setupTreeCycles() {
  treeCycles = treeSprites.map((sprites, style) => {
    const order = Array.from({ length: 6 }, (_, i) => i).sort(
      (a, b) => terrainHash(a, style, terrainSeed + 317) - terrainHash(b, style, terrainSeed + 317),
    );
    const frames = [];
    for (let i = 0; i < 6; i++)
      for (let f = 0; f < treeCycleSteps; f++) {
        if (f === 0) {
          frames.push(sprites[order[i]]);
          continue;
        }
        // The colours share one shape, so their sprites have the same size.
        const blend = (g, w, h) => {
          g.drawImage(sprites[order[i]], 0, 0, w, h);
          g.globalAlpha = terrainSmooth(0, 1, f / treeCycleSteps);
          g.drawImage(sprites[order[(i + 1) % 6]], 0, 0, w, h);
        };
        frames.push(spriteFrom(sprites[order[i]], blend, 2 / 3));
      }
    return frames;
  });
  monumentSprites = {
    skull: [makeMonument('skull', 0), makeMonument('skull', 1)],
    ziggurat: [makeMonument('ziggurat', 0), makeMonument('ziggurat', 1)],
  };
  for (const kind of Object.keys(monumentSprites)) {
    bloodMonumentSprites[kind] = monumentSprites[kind].map((src) => {
      const c = terrainCanvas(src.width, src.height),
        g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      const im = g.getImageData(0, 0, c.width, c.height),
        d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.3 * d[i] + 0.55 * d[i + 1] + 0.15 * d[i + 2];
        d[i] = Math.min(255, 29 + l * 1.28);
        d[i + 1] = l * 0.22;
        d[i + 2] = 12 + l * 0.34;
      }
      g.putImageData(im, 0, 0);
      return c;
    });
  }
  for (let i = 0; i < structures.length; i++) {
    const b = structures[i];
    b.skyKind = b.type === 'hall' || b.type === 'keep' || i % 3 === 1 ? 'ziggurat' : 'skull';
    b.skyPhase = i * 2.399;
    b.skyVariant = i % 2;
  }
}
