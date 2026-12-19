// The homelands' looks: the land of the isles (Gullrest Isle, the Crooked Claw) with their beaches, and every camp's
// huts, fires, docks and plants, drawn in the depth-sorted pass (render/depth.js).
import { W, H, cam, ctx } from './canvas.js';
import { depthSource } from './depth.js';
import { canopy, glow, shade } from './landscape.js';
import { isles, mainSea } from '../world/relief.js';
import { camps, ferries, isleProps } from '../world/homelands.js';
import { hash2 } from '../core/math.js';
import { state } from '../core/state.js';

// The ground of each isle, a tile that repeats across it (anchored to the map, so it never slides).
const GROUND = {
  isle: { base: '#5d8a3b', blots: ['#6d9a45', '#4f7a33', '#86a85a', '#c9b47a'], dots: ['#f6f1d8', '#f39bb5', '#ffe27a'] },
  claw: { base: '#8a6733', blots: ['#a07a3b', '#71512a', '#b3843f', '#5e6b2e'], dots: ['#e8572e', '#f2a33a', '#ffd36a'] },
};
const tiles = {};
function tile(kind) {
  if (tiles[kind]) return tiles[kind];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'),
    o = GROUND[kind];
  g.fillStyle = o.base;
  g.fillRect(0, 0, 256, 256);
  // Blots wrap around the edges, so the tile repeats without a seam.
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 3) * 256,
      y = hash2(i, 7) * 256,
      r = 6 + hash2(i, 11) * 22;
    g.fillStyle = o.blots[i % o.blots.length] + (i % 4 === 3 ? '55' : '88');
    for (const dx of [-256, 0, 256])
      for (const dy of [-256, 0, 256]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, r, r * 0.6, hash2(i, 13) * 3, 0, 6.283);
        g.fill();
      }
  }
  g.lineWidth = 1.4;
  for (let i = 0; i < 160; i++) {
    const x = hash2(i, 17) * 256,
      y = hash2(i, 19) * 256;
    g.strokeStyle = o.blots[(i + 1) % 3];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (hash2(i, 23) - 0.5) * 6, y - 5 - hash2(i, 29) * 5);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = o.dots[i % o.dots.length];
    g.beginPath();
    g.arc(hash2(i, 31) * 250 + 3, hash2(i, 37) * 250 + 3, 1.6 + hash2(i, 41) * 1.4, 0, 6.283);
    g.fill();
  }
  return (tiles[kind] = c);
}
const patterns = new WeakMap(); // context -> { kind: pattern }
function pattern(g, kind) {
  let own = patterns.get(g);
  if (!own) patterns.set(g, (own = {}));
  return (own[kind] ??= g.createPattern(tile(kind), 'repeat'));
}
function trace(g, pts) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
}
// The stretches of shore that face the open sea (where the Claw joins the coast there is no beach).
function shoreRuns(o) {
  if (o.runs) return o.runs;
  const runs = [];
  let run = null;
  const n = o.pts.length;
  for (let i = 0; i <= n; i++) {
    const a = o.pts[i % n],
      b = o.pts[(i + 1) % n],
      wet = mainSea((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 40);
    if (wet) {
      if (!run) runs.push((run = [a]));
      run.push(b);
    } else run = null;
  }
  return (o.runs = runs);
}
function strokeRuns(g, o, width, color) {
  g.strokeStyle = color;
  g.lineWidth = width;
  for (const run of shoreRuns(o)) {
    g.beginPath();
    for (const [x, y] of run) g.lineTo(x, y);
    g.stroke();
  }
}
// Over the sea (render/wilds.js draws it first): the shallows, the land and the beach of every isle in view.
// map: painting the atlas sheet instead of the world.
export function drawIsleLand(g, map = false) {
  const t = state.time;
  for (const o of isles) {
    if (!map && (o.x1 + 400 < cam.x || o.x0 - 400 > cam.x + W || o.y1 + 400 < cam.y || o.y0 - 400 > cam.y + H)) continue;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (map) {
      strokeRuns(g, o, 140, '#caaa76');
      trace(g, o.pts);
      g.fillStyle = GROUND[o.ground].base;
      g.fill();
      strokeRuns(g, o, 44, '#d9d3a2');
      g.restore();
      continue;
    }
    for (const [w, c] of [
      [420, '#1c4b6188'],
      [270, '#1a687c'],
      [170, '#258293'],
      [110, '#5eb3b1'],
    ])
      strokeRuns(g, o, w, c);
    // Surf that comes and goes: only its seaward fringe shows past the beach drawn over it.
    g.save();
    g.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.3);
    g.setLineDash([30, 14]);
    g.lineDashOffset = -t * 14;
    strokeRuns(g, o, 122 + 8 * Math.sin(t * 0.9), '#e8fff6');
    g.restore();
    trace(g, o.pts);
    g.fillStyle = pattern(g, o.ground);
    g.fill();
    for (const [w, c] of [
      [96, '#c4a164'],
      [64, '#e5c78a'],
    ])
      strokeRuns(g, o, w, c);
    g.restore();
  }
}

// ---- Camps, jetties and plants (drawn by their foot in the depth pass) ------------------------------------------------------
const seen = (x, y, pad) => x > cam.x - pad && x < cam.x + W + pad && y > cam.y - pad && y < cam.y + H + pad * 1.6;
function poly(fill, pts, edge = '#120d16', width = 2) {
  const g = ctx;
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
function oval(x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 6.283);
  ctx.fill();
}
const HUT = {
  // Sylvan: a woven hut under a dome of layered leaves.
  leaf(w, s) {
    const h = w * 0.72;
    poly('#6b4a2c', [-w * 0.42, 0, -w * 0.42, -h * 0.45, w * 0.42, -h * 0.45, w * 0.42, 0]);
    for (let i = 0; i < 6; i++)
      poly(
        '#8a6238',
        [
          -w * 0.42 + i * w * 0.14,
          -h * 0.45,
          -w * 0.42 + i * w * 0.14 + 4,
          0,
          -w * 0.42 + i * w * 0.14 + 7,
          0,
          -w * 0.42 + i * w * 0.14 + 3,
          -h * 0.45,
        ],
        null,
      );
    poly('#1b120e', [-w * 0.1, 0, -w * 0.1, -h * 0.3, 0, -h * 0.38, w * 0.1, -h * 0.3, w * 0.1, 0]);
    for (let k = 0; k < 4; k++) {
      const y = -h * 0.42 - k * h * 0.16,
        rx = w * (0.56 - k * 0.11);
      ctx.fillStyle = ['#2f5a2a', '#3f7a33', '#5d9a3c', '#86bf4f'][k];
      ctx.strokeStyle = '#122014';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, y, rx, h * 0.2, 0, Math.PI, 0);
      for (let j = 0; j <= 8; j++) ctx.lineTo(rx - (j * rx * 2) / 8, y + (j % 2 ? 6 : 0));
      ctx.fill();
      ctx.stroke();
    }
    oval(w * 0.2, -h * 0.98, 4, 4, s > 0.5 ? '#f39bb5' : '#fff1a8');
  },
  // Stonekin: a round house of stacked stones with a conical slate roof.
  stone(w, s) {
    const h = w * 0.62;
    poly('#7b7884', [-w * 0.44, 0, -w * 0.46, -h * 0.5, w * 0.46, -h * 0.5, w * 0.44, 0]);
    ctx.fillStyle = '#a7a4b0';
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 5; c++) {
        ctx.beginPath();
        ctx.ellipse(-w * 0.36 + c * w * 0.18 + (r % 2) * 9, -h * 0.1 - r * h * 0.15, w * 0.07, h * 0.055, 0, 0, 6.283);
        ctx.fill();
      }
    poly('#221c22', [-w * 0.1, 0, -w * 0.1, -h * 0.32, w * 0.1, -h * 0.32, w * 0.1, 0]);
    poly('#44475a', [-w * 0.56, -h * 0.46, 0, -h * 1.45, w * 0.56, -h * 0.46]);
    poly('#5d6178', [0, -h * 1.45, w * 0.56, -h * 0.46, w * 0.2, -h * 0.5], null);
    poly('#8f8d99', [-w * 0.08, -h * 1.3, 0, -h * 1.55, w * 0.08, -h * 1.3]);
  },
  // Dreadborn: a tent of dark hides over crossed bone poles, an ember glowing in its mouth.
  tent(w, s) {
    const h = w * 0.78;
    poly('#3a1820', [-w * 0.5, 0, 0, -h, w * 0.5, 0]);
    poly('#5a2430', [0, -h, w * 0.5, 0, w * 0.12, 0], null);
    poly('#160a0e', [-w * 0.14, 0, 0, -h * 0.5, w * 0.14, 0]);
    glow(0, -h * 0.12, 26, '#ff7a3a', 0.6 + 0.2 * Math.sin(state.time * 5 + s * 9));
    for (const d of [-1, 1]) poly('#e8dcc4', [d * 2, -h + 4, d * 16, -h - 22, d * 19, -h - 20, d * 5, -h + 6], '#3a2a2a', 1.4);
    for (let i = 0; i < 3; i++)
      poly('#a8413a', [-w * 0.36 + i * 10, -h * 0.22, -w * 0.3 + i * 10, -h * 0.4, -w * 0.25 + i * 10, -h * 0.22], null);
  },
  // Tidekin: a hut on stilts with a palm-thatch roof and nets drying on the rail.
  stilt(w, s) {
    const h = w * 0.62;
    for (const x of [-0.36, -0.12, 0.12, 0.36])
      poly('#6b4a2c', [x * w - 3, 0, x * w - 3, -h * 0.4, x * w + 3, -h * 0.4, x * w + 3, 0], '#120d16', 1.5);
    poly('#3f8aa0', [-w * 0.42, -h * 0.38, -w * 0.42, -h * 0.85, w * 0.42, -h * 0.85, w * 0.42, -h * 0.38]);
    poly('#2a3a46', [-w * 0.08, -h * 0.38, -w * 0.08, -h * 0.7, w * 0.08, -h * 0.7, w * 0.08, -h * 0.38]);
    poly('#d8b866', [-w * 0.6, -h * 0.8, 0, -h * 1.4, w * 0.6, -h * 0.8]);
    for (let i = 0; i < 9; i++)
      poly(
        '#b89548',
        [-w * 0.6 + i * w * 0.15, -h * 0.8, -w * 0.55 + i * w * 0.15, -h * 0.7, -w * 0.5 + i * w * 0.15, -h * 0.8],
        null,
      );
    ctx.strokeStyle = '#dfe9e2aa';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.44, -h * 0.4 - i * 5);
      ctx.lineTo(w * 0.62, -h * 0.3 - i * 5);
      ctx.stroke();
    }
  },
  // Vulpin: a log lodge under an orange shingle roof, a lantern by the door.
  lodge(w, s) {
    const h = w * 0.6;
    poly('#6e4424', [-w * 0.45, 0, -w * 0.45, -h * 0.6, w * 0.45, -h * 0.6, w * 0.45, 0]);
    ctx.strokeStyle = '#3e2414';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -i * h * 0.12);
      ctx.lineTo(w * 0.45, -i * h * 0.12);
      ctx.stroke();
    }
    poly('#2a1a12', [-w * 0.1, 0, -w * 0.1, -h * 0.4, w * 0.1, -h * 0.4, w * 0.1, 0]);
    poly('#c4562a', [-w * 0.56, -h * 0.56, -w * 0.3, -h * 1.15, w * 0.3, -h * 1.15, w * 0.56, -h * 0.56]);
    poly('#e8823a', [-w * 0.3, -h * 1.15, w * 0.3, -h * 1.15, w * 0.4, -h * 0.9, -w * 0.4, -h * 0.9], null);
    glow(w * 0.2, -h * 0.35, 22, '#ffc46a', 0.7);
    oval(w * 0.2, -h * 0.35, 4, 5, '#ffe7a0');
  },
};
function drawHut(o) {
  shade(o.x, o.y, o.w * 0.55, o.w * 0.14);
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.lineJoin = 'round';
  HUT[o.kind](o.w, o.seed);
  ctx.restore();
}
function drawFire(o) {
  const t = state.time,
    { x, y } = o;
  shade(x, y + 4, 30, 9);
  for (const a of [-0.5, 0.5]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    poly('#5a3a24', [-24, -3, 24, -3, 24, 4, -24, 4], '#1a100c', 1.5);
    ctx.restore();
  }
  glow(x, y - 14, 70, '#ff9a3c', 0.55 + 0.1 * Math.sin(t * 7));
  for (let i = 0; i < 5; i++) {
    const f = Math.sin(t * 9 + i * 1.7),
      hgt = 22 + 10 * f + (i === 2 ? 12 : 0);
    poly(i % 2 ? '#ffb347' : '#ff6a2a', [x - 13 + i * 6, y, x - 9 + i * 6 + f * 2, y - hgt, x - 5 + i * 6, y], null);
  }
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.6 + i / 3) % 1;
    oval(x + Math.sin(t * 2 + i) * 8, y - 30 - k * 60, 1.6, 1.6, `rgba(255,190,90,${1 - k})`);
  }
}
// A wooden jetty out over the water, with the ferry boat rocking at its end.
function drawJetty(f) {
  const t = state.time;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle + Math.PI / 2);
  for (let i = 0; i < 9; i++)
    poly(i % 2 ? '#8a6238' : '#7a5530', [-26, -i * 22, 26, -i * 22, 26, -i * 22 - 20, -26, -i * 22 - 20], '#2a1a10', 1.5);
  for (const x of [-28, 28]) for (let i = 0; i < 4; i++) oval(x, -i * 60 - 10, 5, 5, '#4a3020');
  ctx.translate(0, -230 + Math.sin(t * 1.4) * 3);
  ctx.rotate(Math.sin(t * 1.1) * 0.04);
  poly('#5a3a24', [-34, -10, 34, -10, 26, 14, -26, 14]);
  poly('#8a6238', [-30, -8, 30, -8, 24, 8, -24, 8], null);
  poly('#e9e2cf', [2, -12, 2, -62, 30, -16]);
  ctx.restore();
}
const PROP = {
  palm(o) {
    const t = state.time,
      q = o.scale,
      lean = (o.seed - 0.5) * 50 * q + Math.sin(t * 1.2 + o.seed * 9) * 3;
    shade(o.x, o.y, 34 * q, 10 * q);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = 11 * q;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.2, -80 * q, lean, -150 * q);
    ctx.stroke();
    ctx.strokeStyle = '#9a7246';
    ctx.lineWidth = 8 * q;
    ctx.stroke();
    ctx.strokeStyle = '#6e4e2c';
    ctx.lineWidth = 2;
    for (let i = 1; i < 9; i++) {
      const u = i / 9,
        x = lean * u * u,
        y = -150 * q * u;
      ctx.beginPath();
      ctx.moveTo(x - 4 * q, y);
      ctx.lineTo(x + 4 * q, y + 2);
      ctx.stroke();
    }
    ctx.translate(lean, -150 * q);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.55 + Math.sin(t * 1.6 + i + o.seed * 5) * 0.06,
        L = (62 + (i % 2) * 14) * q,
        ex = Math.cos(a) * L,
        ey = Math.sin(a) * L * 0.6 + Math.abs(i - 3) * 9 * q;
      ctx.fillStyle = i % 2 ? '#3f8a3a' : '#5fae48';
      ctx.strokeStyle = '#13240f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(ex * 0.5, ey * 0.5 - 22 * q, ex, ey);
      ctx.quadraticCurveTo(ex * 0.5, ey * 0.5 - 6 * q, 0, 0);
      ctx.fill();
      ctx.stroke();
    }
    for (const [x, y] of [
      [-5, 5],
      [5, 6],
      [0, 10],
    ])
      oval(x * q, y * q, 5 * q, 5 * q, '#6a4a22');
    ctx.restore();
  },
  tree: (o) => canopy(o, o.scale * 0.95, 'forest', o.biome === 'claw' ? 7 : o.seed > 0.5 ? 3 : 4),
  bush(o) {
    const q = o.scale,
      autumn = o.biome === 'claw';
    shade(o.x, o.y, 24 * q, 7 * q);
    for (let i = 0; i < 5; i++)
      oval(
        o.x + (i - 2) * 9 * q,
        o.y - 12 * q - (i % 2) * 7 * q,
        13 * q,
        11 * q,
        autumn ? ['#b4542a', '#d9822e', '#8a3a1e'][i % 3] : ['#2f6a2a', '#4f8f3a', '#3f7a33'][i % 3],
      );
    for (let i = 0; i < 4; i++)
      oval(o.x + (i - 1.5) * 9 * q, o.y - 14 * q - (i % 2) * 6, 2.4, 2.4, autumn ? '#ffd36a' : '#f05a6a');
  },
  rock(o) {
    const q = o.scale;
    shade(o.x, o.y + 2, 22 * q, 6 * q);
    poly('#6e6a72', [
      o.x - 20 * q,
      o.y,
      o.x - 14 * q,
      o.y - 16 * q,
      o.x + 4 * q,
      o.y - 20 * q,
      o.x + 20 * q,
      o.y - 6 * q,
      o.x + 16 * q,
      o.y + 2,
    ]);
    poly(
      '#9a96a0',
      [o.x - 12 * q, o.y - 14 * q, o.x + 3 * q, o.y - 18 * q, o.x + 6 * q, o.y - 10 * q, o.x - 8 * q, o.y - 8 * q],
      null,
    );
  },
  shells(o) {
    for (let i = 0; i < 3; i++) {
      const x = o.x + (hash2(i, o.seed * 99) - 0.5) * 40,
        y = o.y + (hash2(o.seed * 99, i) - 0.5) * 20;
      poly(['#f3d9c4', '#f6b8a8', '#e9e2cf'][i], [x - 6, y + 3, x, y - 6, x + 6, y + 3], '#7a5a48', 1);
    }
  },
  driftwood(o) {
    const q = o.scale;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.seed * 3);
    poly('#cdbfa4', [-32 * q, -4, 30 * q, -6, 34 * q, 3, -30 * q, 5], '#5a4a38', 1.5);
    poly('#cdbfa4', [10 * q, -4, 22 * q, -16, 26 * q, -14, 16 * q, -2], '#5a4a38', 1.2);
    ctx.restore();
  },
  toadstool(o) {
    const q = o.scale;
    for (let i = 0; i < 3; i++) {
      const x = o.x + (i - 1) * 14 * q,
        h = (14 + i * 5) * q;
      poly('#efe6d2', [x - 3, o.y, x - 2, o.y - h, x + 2, o.y - h, x + 3, o.y], '#4a3a30', 1);
      ctx.fillStyle = '#c4302a';
      ctx.strokeStyle = '#3a1010';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(x, o.y - h, 10 * q, 7 * q, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      oval(x - 3 * q, o.y - h - 3 * q, 1.6, 1.6, '#fff');
      oval(x + 4 * q, o.y - h - 2 * q, 1.3, 1.3, '#fff');
    }
  },
  log(o) {
    const q = o.scale;
    shade(o.x, o.y + 3, 40 * q, 8 * q);
    poly('#5e3a1e', [-38 * q + o.x, o.y - 14 * q, 36 * q + o.x, o.y - 16 * q, 38 * q + o.x, o.y, -36 * q + o.x, o.y + 2]);
    oval(o.x + 37 * q, o.y - 8 * q, 7 * q, 8 * q, '#a0703e');
    oval(o.x - 10 * q, o.y - 15 * q, 16 * q, 4 * q, '#5e7a2e');
  },
};
const drawProp = (o) => PROP[o.kind](o);
// Runs once at startup, called by main.js.
export function setupHomelandLooks() {
  depthSource((add) => {
    for (const c of camps) {
      if (!seen(c.x, c.y, 700)) continue;
      for (const h of c.huts) if (seen(h.x, h.y, 160)) add(h.y, drawHut, h);
      if (seen(c.fire.x, c.fire.y, 120)) add(c.fire.y, drawFire, c.fire);
    }
    for (const f of ferries) if (seen(f.x, f.y, 320)) add(f.y - 300, drawJetty, f);
    for (const o of isleProps) if (seen(o.x, o.y, 220)) add(o.y, drawProp, o);
  });
}
