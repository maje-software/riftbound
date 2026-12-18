// The dungeon entrance: overgrown plaza, stone arch with hanging vines, braziers, portal, and the guards.
import { DUNGEON_GATE } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { ctx } from '../render/canvas.js';
import { terrainCanvas } from '../render/ground.js';
import { originPoly } from '../render/players.js';

let plaza = null,
  arch = null;
// Baked once: worn paving, roots, moss and flowers on the ground.
function makePlaza() {
  const c = terrainCanvas(760, 800),
    g = c.getContext('2d');
  g.translate(380, 330);
  for (const [r, color] of [
    [270, '#16301f88'],
    [235, '#22402acc'],
    [205, '#4a5746'],
  ]) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.8, 0, 0, 6.283);
    g.fill();
  }
  // The path to the south.
  for (let i = 0; i < 34; i++) {
    g.fillStyle = ['#59624f', '#6b7159', '#4d5847'][i % 3];
    g.beginPath();
    g.ellipse((hash2(i, 3) - 0.5) * 118, 150 + i * 8.6, 19 + hash2(i, 5) * 13, 11 + hash2(i, 9) * 6, hash2(i, 4) * 2, 0, 6.283);
    g.fill();
  }
  // Three rings of paving stones, some missing.
  for (let ring = 0; ring < 3; ring++) {
    const r = 70 + ring * 52,
      n = 12 + ring * 7;
    for (let i = 0; i < n; i++) {
      if (hash2(i, ring + 20) < 0.14) continue;
      const a = (i * 6.283) / n + ring * 0.2,
        half = (3.1416 / n) * 0.88;
      g.fillStyle = ['#707763', '#646c5a', '#7d836c', '#59614f'][Math.floor(hash2(i, ring + 40) * 4)];
      g.strokeStyle = '#2c3a2c';
      g.lineWidth = 2;
      g.beginPath();
      for (const [q, s] of [
        [-half, -20],
        [half, -20],
        [half, 22],
        [-half, 22],
      ])
        g.lineTo(Math.cos(a + q) * (r + s), Math.sin(a + q) * (r + s) * 0.8);
      g.closePath();
      g.fill();
      g.stroke();
    }
  }
  g.strokeStyle = '#8fe0a455';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(0, 0, 47, 38, 0, 0, 6.283);
  g.stroke();
  // Roots creeping outwards.
  g.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const a = (i * 6.283) / 13 + 0.25;
    if (Math.abs(a - 1.57) < 0.3) continue;
    for (const [w, color] of [
      [13, '#241a12'],
      [8, '#4c3826'],
      [3, '#70553a'],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(Math.cos(a) * 85, Math.sin(a) * 60);
      g.quadraticCurveTo(Math.cos(a + 0.35) * 170, Math.sin(a + 0.35) * 135, Math.cos(a + 0.1) * 255, Math.sin(a + 0.1) * 205);
      g.stroke();
    }
  }
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996,
      r = 90 + hash2(i, 31) * 185,
      x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.8;
    if (Math.abs(x) < 62 && y > 60) continue;
    g.fillStyle = i % 9 === 0 ? '#f2c6e4' : i % 11 === 0 ? '#ffe9a0' : ['#3d6b3a', '#558a47', '#2c5330'][i % 3];
    g.beginPath();
    g.ellipse(x, y, i % 9 && i % 11 ? 7 : 3.4, i % 9 && i % 11 ? 3.5 : 3.4, a, 0, 6.283);
    g.fill();
  }
  return c;
}
// Baked once: the arch. Origin: middle of the threshold.
function makeArch() {
  const c = terrainCanvas(360, 320),
    g = c.getContext('2d');
  g.translate(180, 290);
  const stone = (x, y, w, h, i) => {
    g.fillStyle = ['#697164', '#5a6257', '#777e6d', '#4f574d'][i % 4];
    g.strokeStyle = '#232c26';
    g.lineWidth = 2.5;
    g.beginPath();
    g.roundRect(x, y, w, h, 5);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffffff14';
    g.fillRect(x + 4, y + 3, w - 8, 3);
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) stone(side * 92 - 27 + (i % 2) * 3, -30 * (i + 1), 54, 29, i + (side > 0 ? 1 : 0));
    stone(side * 92 - 35, -8, 70, 18, 2);
    stone(side * 92 - 33, -194, 66, 15, 1);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i + 0.5) * Math.PI) / 9;
    g.save();
    g.translate(Math.cos(a) * 92, -188 + Math.sin(a) * 66);
    g.rotate(a + Math.PI / 2);
    stone(-20, -24, 40, 46, i);
    g.restore();
  }
  // Keystone: a carved stag.
  g.fillStyle = '#8b9279';
  g.beginPath();
  g.arc(0, -254, 22, 0, 6.283);
  g.fill();
  g.strokeStyle = '#d9c98a';
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.moveTo(0, -242);
  g.lineTo(0, -256);
  for (const s of [-1, 1]) {
    g.moveTo(0, -254);
    g.quadraticCurveTo(s * 11, -257, s * 12, -270);
    g.moveTo(s * 8, -258);
    g.lineTo(s * 15, -262);
  }
  g.stroke();
  // Thick vines wound around the pillars, with leaves.
  const leaf = (x, y, a, s, i) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = ['#3f7a3b', '#5c9a4c', '#2f6234', '#79b35c'][i % 4];
    g.beginPath();
    g.ellipse(s * 0.7, 0, s, s * 0.45, 0, 0, 6.283);
    g.fill();
    g.restore();
  };
  for (const side of [-1, 1]) {
    for (const [w, color] of [
      [9, '#1f3a1f'],
      [5, '#4a7a3a'],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      for (let k = 0; k <= 40; k++) g.lineTo(side * 92 + Math.sin(k * 0.55) * 33, 8 - k * 5.4);
      g.stroke();
    }
    for (let i = 0; i < 46; i++)
      leaf(side * 92 + Math.sin(i * 0.48) * 33, 6 - i * 4.7, hash2(i, 50 + side) * 6.283, 7 + hash2(i, 53) * 6, i);
  }
  for (let i = 0; i < 60; i++) {
    const a = Math.PI + hash2(i, 61) * Math.PI,
      r = 96 + hash2(i, 67) * 20;
    leaf(Math.cos(a) * r, -188 + Math.sin(a) * r * 0.76, hash2(i, 71) * 6.283, 8 + hash2(i, 73) * 7, i);
    if (i % 10 === 0) {
      g.fillStyle = '#f5d0ea';
      g.beginPath();
      g.arc(Math.cos(a) * r, -188 + Math.sin(a) * r * 0.76, 5, 0, 6.283);
      g.fill();
    }
  }
  return c;
}
export function drawGate(x, y) {
  plaza ??= makePlaza();
  arch ??= makeArch();
  const t = state.time;
  ctx.save();
  ctx.translate(x, y);
  ctx.drawImage(plaza, -380, -330);
  // The portal: deep green light with slow swirls.
  const glow = ctx.createRadialGradient(0, -80, 6, 0, -80, 130);
  glow.addColorStop(0, '#d6ffc8');
  glow.addColorStop(0.35, '#4fd08a');
  glow.addColorStop(1, '#0a3022');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-66, 4);
  ctx.lineTo(-66, -188);
  ctx.ellipse(0, -188, 66, 48, 0, Math.PI, 0);
  ctx.lineTo(66, 4);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = glow;
  ctx.fillRect(-70, -250, 140, 260);
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = i % 2 ? '#e8ffd855' : '#0b3a2866';
    ctx.beginPath();
    ctx.ellipse(0, -95, 16 + i * 14, 26 + i * 19, t * 0.35 + i * 0.5, t * 0.6 + i, t * 0.6 + i + 3.6);
    ctx.stroke();
  }
  ctx.restore();
  ctx.drawImage(arch, -180, -290);
  // Vines hanging into the opening, swaying.
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const vx = -58 + i * 14.5,
      top = -228 + Math.abs(i - 4) * 7,
      length = 46 + hash2(i, 7) * 62,
      sway = Math.sin(t * 0.9 + i * 1.3) * 6;
    ctx.strokeStyle = '#2f5a2d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vx, top);
    ctx.quadraticCurveTo(vx + sway * 0.4, top + length * 0.5, vx + sway, top + length);
    ctx.stroke();
    for (let k = 1; k < 6; k++) {
      const q = k / 5.5;
      ctx.fillStyle = k % 2 ? '#5c9a4c' : '#3f7a3b';
      ctx.beginPath();
      ctx.ellipse(vx + sway * q * q + (k % 2 ? 5 : -5), top + length * q, 6, 3, k % 2 ? 0.5 : -0.5, 0, 6.283);
      ctx.fill();
    }
  }
  // Braziers with green fire.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#2b2a2c';
    ctx.fillRect(s * 158 - 4, -44, 8, 52);
    originPoly(
      [
        [s * 158 - 19, -58],
        [s * 158 + 19, -58],
        [s * 158 + 11, -42],
        [s * 158 - 11, -42],
      ],
      '#4a474b',
      '#8d8468',
      2,
    );
    for (let k = 0; k < 4; k++) {
      const h = 20 + Math.sin(t * 9 + k * 2 + s) * 7 - k * 3,
        fx = s * 158 + (k - 1.5) * 7;
      originPoly(
        [
          [fx - 7, -57],
          [fx + Math.sin(t * 7 + k) * 4, -57 - h],
          [fx + 7, -57],
        ],
        k % 2 ? '#c8ffb0cc' : '#54d98acc',
        null,
      );
    }
  }
  // Fireflies.
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.35 + 0.5 * Math.max(0, Math.sin(t * 1.8 + i * 2.1));
    ctx.fillStyle = '#dcffa0';
    ctx.beginPath();
    ctx.arc(Math.sin(t * 0.3 + i * 1.9) * (90 + i * 13), -60 + Math.cos(t * 0.4 + i * 2.7) * (50 + i * 9), 2, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px Georgia';
  ctx.strokeStyle = '#0b1a12';
  ctx.lineWidth = 4;
  ctx.strokeText('THE VERDANT COVENANT', 0, -308);
  ctx.fillStyle = '#d4f5b5';
  ctx.fillText('THE VERDANT COVENANT', 0, -308);
  ctx.font = 'bold 11px system-ui';
  ctx.strokeText('DUNGEON · RECOMMENDED 25–30', 0, -291);
  ctx.fillText('DUNGEON · RECOMMENDED 25–30', 0, -291);
  ctx.restore();
}
// Covenant Warden: bark armour and antlers, with a spear or a bow.
export function drawGateGuard(e) {
  const t = state.time + e.homeX,
    bob = Math.sin(t * 2.2) * 1.5,
    archer = !!e.range,
    flip = e.x < DUNGEON_GATE.x ? -1 : 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = e.hit > 0 ? 0.55 : 1;
  ctx.fillStyle = '#05100aaa';
  ctx.beginPath();
  ctx.ellipse(0, 12, 23, 9, 0, 0, 6.283);
  ctx.fill();
  ctx.save();
  ctx.scale(flip, 1);
  ctx.translate(0, bob);
  originPoly(
    [
      [-13, 12],
      [-9, -8],
      [9, -8],
      [13, 12],
      [4, 9],
      [0, 13],
      [-4, 9],
    ],
    '#2c4a2c',
    '#12210f',
    1.5,
  ); // cloak
  originPoly(
    [
      [-15, -10],
      [-12, -32],
      [0, -38],
      [12, -32],
      [15, -10],
      [0, -4],
    ],
    '#6b4e33',
    '#2a1c10',
    2,
  ); // breastplate
  originPoly(
    [
      [-21, -24],
      [-13, -36],
      [-8, -27],
    ],
    '#8a6742',
    '#2a1c10',
    1.5,
  );
  originPoly(
    [
      [21, -24],
      [13, -36],
      [8, -27],
    ],
    '#8a6742',
    '#2a1c10',
    1.5,
  );
  ctx.fillStyle = '#7fe39a';
  ctx.beginPath();
  ctx.arc(0, -21, 3.5, 0, 6.283);
  ctx.fill();
  originPoly(
    [
      [-9, -38],
      [-8, -53],
      [0, -58],
      [8, -53],
      [9, -38],
      [0, -33],
    ],
    '#7c5c3b',
    '#2a1c10',
    2,
  ); // helm
  ctx.fillStyle = '#b9ff9a';
  ctx.fillRect(-6, -47, 4, 3);
  ctx.fillRect(2, -47, 4, 3);
  ctx.strokeStyle = '#cbb98c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const s of [-1, 1]) {
    ctx.moveTo(s * 6, -55);
    ctx.quadraticCurveTo(s * 17, -60, s * 16, -75);
    ctx.moveTo(s * 13, -62);
    ctx.lineTo(s * 23, -68);
  }
  ctx.stroke();
  if (archer) {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#8a6742';
    ctx.beginPath();
    ctx.arc(14, -20, 22, -1.3, 1.3);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#e9f5d0';
    ctx.beginPath();
    ctx.moveTo(20, -41);
    ctx.lineTo(20, 1);
    ctx.stroke();
  } else {
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#5a4128';
    ctx.beginPath();
    ctx.moveTo(22, 14);
    ctx.lineTo(22, -66);
    ctx.stroke();
    originPoly(
      [
        [17, -64],
        [22, -86],
        [27, -64],
        [22, -58],
      ],
      '#cfe6c4',
      '#48654a',
      1.5,
    );
  }
  ctx.restore();
  if (e.hp < e.max || e.ai?.state === 'combat') {
    ctx.fillStyle = '#132119';
    ctx.fillRect(-24, -92, 48, 5);
    ctx.fillStyle = '#8fdc7e';
    ctx.fillRect(-24, -92, (48 * e.hp) / e.max, 5);
  }
  ctx.restore();
}
