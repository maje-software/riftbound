// Trees, monuments and their cached sprites.
import { setupCampsites } from './campsites.js';
import { canopy } from './landscape.js';
import { easternTree } from './easternCourt.js';
import { state } from '../core/state.js';
import { worldBloodAmount } from '../encounters/blood.js';
import { ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { structures, trees } from '../world/map.js';

export let shadowSprite;
export function drawWeirdTree(t) {
  if (easternTree(t)) return;
  canopy(t, t.scale, undefined, t.crown, worldBloodAmount());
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
  // Keep the same collision radius and visual height without 84 unused sprite bakes
  // and a six-colour sort per tree. Species and style are resolved lazily on first sight.
  for (const t of trees) t.scale = 0.6 + t.r / 38;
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
  setupCampsites();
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
