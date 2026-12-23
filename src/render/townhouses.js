// Hearthmere's grander buildings, painted into the city's baked picture (render/city.js): two-storey townhouses with
// balconies, round tower houses, the chapel with its bell tower, the granary, the manor with its wings and the windmill
// (whose sails turn: drawMillSails). Each paints at the middle of its front edge; w and h are its size on the map.
import { ctx } from './canvas.js';
import { state } from '../core/state.js';

export const GRAND = ['townhouse', 'towerhouse', 'chapel', 'granary', 'manor', 'windmill'];
const EDGE = '#2d1d1b';
function poly(g, fill, pts, edge = EDGE, width = 2) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
function windowLit(g, x, y, w, h, arch = false) {
  g.fillStyle = '#3e2a1e';
  g.beginPath();
  g.roundRect(x - w / 2 - 2, y - h - 2, w + 4, h + 4, arch ? [w / 2 + 2, w / 2 + 2, 0, 0] : 2);
  g.fill();
  g.fillStyle = '#ffd98a';
  g.beginPath();
  g.roundRect(x - w / 2, y - h, w, h, arch ? [w / 2, w / 2, 0, 0] : 1);
  g.fill();
  g.fillStyle = '#3e2a1e';
  g.fillRect(x - 1, y - h, 2, h);
}
function door(g, x, w = 24, h = 38) {
  g.fillStyle = '#3a2619';
  g.beginPath();
  g.roundRect(x - w / 2, -h, w, h, [w / 2, w / 2, 0, 0]);
  g.fill();
  g.fillStyle = '#8f6238';
  g.beginPath();
  g.roundRect(x - w / 2 + 3, -h + 3, w - 6, h - 3, [w / 2 - 3, w / 2 - 3, 0, 0]);
  g.fill();
}
function shingles(g, lit, shade, left, right, top, bottom, inset) {
  poly(g, lit, [
    [left - 3, bottom],
    [left + inset, top],
    [right - inset, top],
    [right + 3, bottom],
  ]);
  g.strokeStyle = shade;
  g.lineWidth = 1.4;
  for (let y = top + 8, row = 0; y < bottom - 1; y += 8, row++) {
    const half = (right - left) / 2 - inset + (inset * (y - top)) / (bottom - top),
      mid = (left + right) / 2;
    g.beginPath();
    g.moveTo(mid - half, y);
    g.lineTo(mid + half, y);
    for (let x = mid - half + 5 + (row % 2) * 6; x < mid + half; x += 12) {
      g.moveTo(x, y);
      g.lineTo(x, y - 7);
    }
    g.stroke();
  }
}

const PAINT = {
  // Two storeys of stone and timber, a balcony with flower boxes, a steep slate roof with a dormer.
  townhouse(g, w, h, n) {
    const wall = ['#e3d4b4', '#d6c3a6', '#cfc2b0'][n % 3],
      top = -h * 0.62;
    poly(g, '#9a8f84', [
      [-w / 2, 0],
      [-w / 2, top * 0.45],
      [w / 2, top * 0.45],
      [w / 2, 0],
    ]);
    poly(g, wall, [
      [-w / 2, top * 0.45],
      [-w / 2, top],
      [w / 2, top],
      [w / 2, top * 0.45],
    ]);
    g.fillStyle = '#5b402c';
    for (const x of [-w / 2, -w / 6, w / 6 - 4, w / 2 - 5]) g.fillRect(x, top, 5, -top * 0.55);
    door(g, 0);
    for (const s of [-1, 1]) windowLit(g, s * w * 0.3, -14, 16, 20, true);
    for (const s of [-1, 0, 1]) windowLit(g, s * w * 0.3, top * 0.55, 14, 18);
    // The balcony.
    g.fillStyle = '#4a3325';
    g.fillRect(-w * 0.3, top * 0.45 - 4, w * 0.6, 6);
    g.strokeStyle = '#4a3325';
    g.lineWidth = 2;
    for (let x = -w * 0.3; x <= w * 0.3; x += 8) {
      g.beginPath();
      g.moveTo(x, top * 0.45 - 4);
      g.lineTo(x, top * 0.45 - 18);
      g.stroke();
    }
    g.fillRect(-w * 0.3, top * 0.45 - 20, w * 0.6, 3);
    for (let x = -w * 0.28, i = 0; x < w * 0.28; x += 9, i++) {
      g.fillStyle = i % 2 ? '#e0566a' : '#f3d36a';
      g.beginPath();
      g.arc(x + 4, top * 0.45 - 22, 3.4, 0, 6.283);
      g.fill();
    }
    shingles(g, '#55657a', '#3c4a5c', -w / 2 - 4, w / 2 + 4, -h, top + 6, 18);
    poly(g, wall, [
      [-12, -h * 0.86],
      [0, -h - 8],
      [12, -h * 0.86],
      [12, -h * 0.74],
      [-12, -h * 0.74],
    ]);
    windowLit(g, 0, -h * 0.76, 10, 12, true);
    g.fillStyle = '#6d625b';
    g.fillRect(w * 0.26, -h - 6, 14, 26);
  },
  // A round tower of grey stone with a pointed roof and a pennant.
  towerhouse(g, w, h, n) {
    const r = w * 0.36,
      top = -h * 0.66;
    g.fillStyle = '#8f8a86';
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.3, 0, 0, Math.PI);
    g.lineTo(-r, top);
    g.ellipse(0, top, r, r * 0.3, 0, Math.PI, 0, true);
    g.closePath();
    g.fill();
    g.strokeStyle = EDGE;
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#a8a39e';
    g.fillRect(-r * 0.7, top, r * 0.5, -top);
    g.strokeStyle = '#6b665f';
    g.lineWidth = 1;
    for (let y = -12; y > top; y -= 14) {
      g.beginPath();
      g.ellipse(0, y, r, r * 0.3, 0, 0.1, Math.PI - 0.1);
      g.stroke();
    }
    door(g, 0, 20, 34);
    windowLit(g, 0, top * 0.55, 11, 16, true);
    windowLit(g, -r * 0.55, top * 0.8, 8, 11, true);
    poly(g, ['#a5523d', '#6f4a78', '#5a7391'][n % 3], [
      [-r - 8, top + 4],
      [0, -h - 14],
      [r + 8, top + 4],
    ]);
    poly(
      g,
      '#00000022',
      [
        [0, -h - 14],
        [r + 8, top + 4],
        [r * 0.2, top + 4],
      ],
      null,
    );
    g.fillStyle = '#3b332c';
    g.fillRect(-1, -h - 34, 2, 22);
    poly(
      g,
      '#c9a24e',
      [
        [1, -h - 34],
        [20, -h - 29],
        [1, -h - 24],
      ],
      null,
    );
  },
  // The chapel: a nave with tall windows of coloured glass, a rose window, and a bell tower.
  chapel(g, w, h) {
    const nave = -h * 0.5;
    poly(g, '#e8dfcb', [
      [-w / 2, 0],
      [-w / 2, nave],
      [w * 0.15, nave],
      [w * 0.15, 0],
    ]);
    for (const [i, x] of [-w * 0.4, -w * 0.22, -w * 0.04].entries()) {
      g.fillStyle = '#3e2a1e';
      g.beginPath();
      g.roundRect(x - 7, nave * 0.85, 14, -nave * 0.6, [7, 7, 0, 0]);
      g.fill();
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ['#e0566a', '#6fb0ff', '#f3d36a', '#7fe09a'][(k + i) % 4];
        g.fillRect(x - 5, nave * 0.82 + k * 8, 10, 7);
      }
    }
    poly(g, '#8a4a3a', [
      [-w / 2 - 6, nave + 6],
      [-w / 2 + 10, -h * 0.82],
      [w * 0.15 - 4, -h * 0.82],
      [w * 0.15 + 6, nave + 6],
    ]);
    // The tower, with its bell.
    const tx = w * 0.32;
    poly(g, '#ded4bf', [
      [tx - 24, 0],
      [tx - 24, -h * 0.92],
      [tx + 24, -h * 0.92],
      [tx + 24, 0],
    ]);
    door(g, tx, 22, 40);
    g.fillStyle = '#2a1e18';
    g.beginPath();
    g.roundRect(tx - 12, -h * 0.86, 24, 28, [12, 12, 0, 0]);
    g.fill();
    g.fillStyle = '#d9a83a';
    g.beginPath();
    g.moveTo(tx - 8, -h * 0.62);
    g.quadraticCurveTo(tx - 8, -h * 0.8, tx, -h * 0.8);
    g.quadraticCurveTo(tx + 8, -h * 0.8, tx + 8, -h * 0.62);
    g.fill();
    poly(g, '#5a6a7a', [
      [tx - 30, -h * 0.9],
      [tx, -h - 30],
      [tx + 30, -h * 0.9],
    ]);
    g.fillStyle = '#f3d36a';
    g.fillRect(tx - 1.5, -h - 50, 3, 22);
    g.fillRect(tx - 8, -h - 43, 16, 3);
    // The rose window over the door.
    g.fillStyle = '#3e2a1e';
    g.beginPath();
    g.arc(-w * 0.17, nave * 0.4 + 4, 11, 0, 6.283);
    g.fill();
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#6fb0ff' : '#e0566a';
      g.beginPath();
      g.moveTo(-w * 0.17, nave * 0.4 + 4);
      g.arc(-w * 0.17, nave * 0.4 + 4, 9, (k * Math.PI) / 4, ((k + 1) * Math.PI) / 4);
      g.fill();
    }
  },
  // The granary: a barn of red planks with a hay loft, sacks and a cart by the door.
  granary(g, w, h) {
    const eave = -h * 0.48;
    poly(g, '#9c3f2e', [
      [-w / 2, 0],
      [-w / 2, eave],
      [w / 2, eave],
      [w / 2, 0],
    ]);
    g.strokeStyle = '#6e2a1e';
    g.lineWidth = 1.5;
    for (let x = -w / 2 + 8; x < w / 2; x += 9) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, eave);
      g.stroke();
    }
    g.fillStyle = '#f0e6d2';
    g.fillRect(-22, -48, 44, 48);
    g.fillStyle = '#5a2a1e';
    g.fillRect(-19, -45, 18, 45);
    g.fillRect(1, -45, 18, 45);
    g.strokeStyle = '#f0e6d2';
    g.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 19, -45);
      g.lineTo(s * 1, 0);
      g.stroke();
    }
    poly(g, '#5e4a36', [
      [-w / 2 - 8, eave + 6],
      [0, -h],
      [w / 2 + 8, eave + 6],
    ]);
    poly(g, '#3a2a1e', [
      [-14, eave - 8],
      [0, eave - 26],
      [14, eave - 8],
    ]);
    g.fillStyle = '#e8c86a';
    g.fillRect(-10, eave - 14, 20, 6);
    for (const [x, y] of [
      [w * 0.36, 0],
      [w * 0.3, -8],
      [w * 0.42, -6],
    ]) {
      g.fillStyle = '#c8b086';
      g.beginPath();
      g.ellipse(x, y - 8, 8, 10, 0, 0, 6.283);
      g.fill();
      g.strokeStyle = '#6e5a3e';
      g.lineWidth = 1;
      g.stroke();
    }
  },
  // The manor: a wide stone house with two wings, a portico on columns, and a banner over the door.
  manor(g, w, h) {
    const wing = w * 0.26,
      top = -h * 0.55;
    for (const s of [-1, 1]) {
      poly(g, '#d9cfbd', [
        [s * w * 0.5, 0],
        [s * w * 0.5, top * 0.8],
        [s * (w * 0.5 - wing), top * 0.8],
        [s * (w * 0.5 - wing), 0],
      ]);
      windowLit(g, s * (w * 0.5 - wing / 2), -12, 14, 22, true);
      poly(g, '#4a5d74', [
        [s * (w * 0.5 + 4), top * 0.8 + 4],
        [s * (w * 0.5 - wing / 2), -h * 0.78],
        [s * (w * 0.5 - wing - 4), top * 0.8 + 4],
      ]);
    }
    poly(g, '#e7ddca', [
      [-w * 0.24, 0],
      [-w * 0.24, top],
      [w * 0.24, top],
      [w * 0.24, 0],
    ]);
    for (const s of [-1, 1]) for (const k of [0.16, 0.06]) windowLit(g, s * w * k * 1.2, top * 0.55, 10, 16, true);
    door(g, 0, 26, 40);
    // Portico.
    poly(g, '#f3ecdc', [
      [-30, -46],
      [0, -62],
      [30, -46],
    ]);
    for (const x of [-26, -10, 10, 26]) {
      g.fillStyle = '#f3ecdc';
      g.fillRect(x - 3, -46, 6, 46);
      g.strokeStyle = '#8a7a60';
      g.lineWidth = 1;
      g.strokeRect(x - 3, -46, 6, 46);
    }
    shingles(g, '#4a5d74', '#36475a', -w * 0.28, w * 0.28, -h, top + 6, 22);
    g.fillStyle = '#7a2a3a';
    g.fillRect(-8, top + 2, 16, 26);
    g.fillStyle = '#f3d36a';
    g.beginPath();
    g.arc(0, top + 14, 4, 0, 6.283);
    g.fill();
  },
  // The windmill: a stone tower, wider at the foot, with a cap; its sails are drawn live (drawMillSails).
  windmill(g, w, h) {
    poly(g, '#d6ccb8', [
      [-w * 0.3, 0],
      [-w * 0.2, -h * 0.78],
      [w * 0.2, -h * 0.78],
      [w * 0.3, 0],
    ]);
    poly(
      g,
      '#00000018',
      [
        [w * 0.05, 0],
        [w * 0.08, -h * 0.78],
        [w * 0.2, -h * 0.78],
        [w * 0.3, 0],
      ],
      null,
    );
    door(g, 0, 20, 34);
    windowLit(g, 0, -h * 0.45, 10, 14, true);
    poly(g, '#6e4a2c', [
      [-w * 0.24, -h * 0.76],
      [0, -h * 0.98],
      [w * 0.24, -h * 0.76],
    ]);
  },
};
export function paintGrand(g, b, n) {
  g.save();
  g.translate(b.x, b.y);
  g.lineJoin = 'round';
  g.fillStyle = '#0005';
  g.beginPath();
  g.ellipse(8, 0, b.w * 0.56, 14, 0, 0, 6.283);
  g.fill();
  PAINT[b.kind](g, b.w, b.h, n);
  g.restore();
}
// The windmill's sails, turning in the wind (world coordinates).
export function drawMillSails(b) {
  const hub = { x: b.x, y: b.y - b.h * 0.84 },
    a = state.time * 0.6;
  ctx.save();
  ctx.translate(hub.x, hub.y);
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.rotate(a + (k * Math.PI) / 2);
    ctx.fillStyle = '#5b402c';
    ctx.fillRect(-2, 0, 4, b.h * 0.62);
    ctx.fillStyle = '#efe6d2';
    ctx.strokeStyle = '#5b402c';
    ctx.lineWidth = 1;
    ctx.fillRect(2, b.h * 0.12, 16, b.h * 0.48);
    ctx.strokeRect(2, b.h * 0.12, 16, b.h * 0.48);
    for (let y = b.h * 0.2; y < b.h * 0.6; y += 9) {
      ctx.beginPath();
      ctx.moveTo(2, y);
      ctx.lineTo(18, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#3a2619';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, 6.283);
  ctx.fill();
  ctx.restore();
}
