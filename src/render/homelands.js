// The homelands' looks: the land of the isles (Gullrest Isle, the Crooked Claw) with their beaches, and every camp's
// huts, fires, docks and plants, drawn in the depth-sorted pass (render/depth.js).
import { taken, worked } from '../world/earthworks.js';
import { clipOcean, drawSkerry } from './tidewater.js';
import { W, H, cam, ctx } from './canvas.js';
import { depthSource, liftOf } from './depth.js';
import { drawContinuousGround } from './ground.js';
import { still } from './battlePaint.js';
import { canopy, glow, shade } from './landscape.js';
import { isles } from '../world/relief.js';
import { camps, ferries, isleProps } from '../world/homelands.js';
import { hash2, insideOutline } from '../core/math.js';
import { state } from '../core/state.js';

// The outline of an isle: closed, so there is never an exposed end cap, as one path and cut into pieces with their boxes.
// It never changes. rim: the pieces near the view when it was last drawn, as one path.
const shores = new WeakMap(),
  PIECE = 12, // points to a piece
  REACH = 230; // the shallows reach this far to each side of it
function shoreOf(o) {
  let shore = shores.get(o);
  if (shore) return shore;
  const path = new Path2D(),
    ring = [...o.pts, o.pts[0]],
    pieces = [];
  for (const [x, y] of o.pts) path.lineTo(x, y);
  path.closePath();
  for (let i = 0; i < o.pts.length; i += PIECE) {
    const points = ring.slice(i, i + PIECE + 1), // ends where the next one begins
      xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    pieces.push({ points, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), near: false });
  }
  shores.set(o, (shore = { path, pieces, rim: null }));
  return shore;
}
// The part of its shore in or near the view, or null.
function rimInView(shore) {
  let any = false,
    same = !!shore.rim;
  for (const p of shore.pieces) {
    const near = p.x1 > cam.x - REACH && p.x0 < cam.x + W + REACH && p.y1 > cam.y - REACH && p.y0 < cam.y + H + REACH;
    if (near !== p.near) same = false;
    if (near) any = true;
    p.near = near;
  }
  if (!any) return (shore.rim = null);
  if (same) return shore.rim;
  shore.rim = new Path2D();
  for (const { near, points } of shore.pieces)
    if (near) points.forEach(([x, y], i) => (i ? shore.rim.lineTo(x, y) : shore.rim.moveTo(x, y)));
  return shore.rim;
}
function stroke(g, path, width, color) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke(path);
}
// Over the sea (render/wilds.js draws it first): the shallows, the land and the beach of every isle in view. The land is
// the world's own ground, drawn once more inside the isle's outline: where the Claw leaves Thornglade's coast the two
// grounds run into each other (render/terrain.js blends them) instead of meeting at the edge of a patch, and the roads on
// the isles show. map: painting the atlas sheet instead, with land(g) painting its land inside the clip.
export function drawIsleLand(g, map = null, group = isles) {
  const t = state.time;
  for (const o of group) {
    if (!map && (o.x1 + 400 < cam.x || o.x0 - 400 > cam.x + W || o.y1 + 400 < cam.y || o.y0 - 400 > cam.y + H)) continue;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (o.skerry) {
      drawSkerry(g, o, !!map);
      g.restore();
      continue;
    }
    const shore = shoreOf(o),
      { path } = shore;
    // The Claw's shallows end at the mainland's own shore, like the surf beside them.
    if (o.id === 'claw') clipOcean(g, !!map);
    if (map) {
      stroke(g, path, 436, '#1f596b');
      stroke(g, path, 262, '#3d9094');
      stroke(g, path, 140, '#c0a26b');
      g.save();
      g.clip(path);
      map(g);
      g.restore();
      stroke(g, path, 44, '#d9d3a2');
      g.restore();
      continue;
    }
    const rim = rimInView(shore);
    if (!rim) {
      // No shore in sight: all of the view is land, or none of it.
      if (insideOutline(o.pts, cam.x + W / 2, cam.y + H / 2)) drawContinuousGround();
      g.restore();
      continue;
    }
    stroke(g, rim, 420, '#1c4b6188');
    stroke(g, rim, 270, '#1a687c');
    stroke(g, rim, 170, '#258293');
    stroke(g, rim, 110, '#5eb3b1');
    // Surf that comes and goes: only its seaward fringe shows past the beach drawn over it.
    g.globalAlpha = 0.55 + 0.3 * Math.sin(t * 1.3);
    stroke(g, rim, 122 + 8 * Math.sin(t * 0.9), '#e8fff6');
    g.globalAlpha = 1;
    g.save();
    g.clip(path);
    drawContinuousGround();
    g.restore();
    stroke(g, rim, 96, '#c4a164');
    stroke(g, rim, 64, '#e5c78a');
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
  // Dreadborn: a tent of dark hides over crossed bone poles. drawHut() lights the ember in its mouth.
  tent(w) {
    const h = w * 0.78;
    poly('#3a1820', [-w * 0.5, 0, 0, -h, w * 0.5, 0]);
    poly('#5a2430', [0, -h, w * 0.5, 0, w * 0.12, 0], null);
    poly('#160a0e', [-w * 0.14, 0, 0, -h * 0.5, w * 0.14, 0]);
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
  // Foxholt: a log lodge under an orange shingle roof, a lantern by the door.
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
import { hutLife, hutTrade } from './hamlets.js';
function drawHut(o) {
  const { x, y, w, kind, seed } = o;
  shade(x, y, w * 0.55, w * 0.14);
  ctx.save();
  ctx.translate(x, y);
  still('hut ' + kind + w + ' ' + seed, w * 1.6 + 20, 176, 155, () => {
    ctx.lineCap = 'butt';
    HUT[kind](w, seed);
    hutTrade(ctx, o);
  });
  if (kind === 'tent') glow(0, -w * 0.094, 26, '#ff7a3a', 0.6 + 0.2 * Math.sin(state.time * 5 + seed * 9)); // the ember in its mouth
  hutLife(ctx, o, state.time);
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
// A wooden jetty out over the water, with the ferry boat rocking upright at its end.
function drawJetty(f) {
  const t = state.time,
    turn = f.angle + Math.PI / 2;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(turn);
  still('jetty', 80, 210, 204, () => {
    for (let i = 0; i < 9; i++)
      poly(i % 2 ? '#8a6238' : '#7a5530', [-26, -i * 22, 26, -i * 22, 26, -i * 22 - 20, -26, -i * 22 - 20], '#2a1a10', 1.5);
    for (const x of [-28, 28]) for (let i = 0; i < 4; i++) oval(x, -i * 60 - 10, 5, 5, '#4a3020');
  });
  ctx.translate(0, -230);
  ctx.rotate(Math.sin(t * 1.1) * 0.04 - turn);
  ctx.translate(0, Math.sin(t * 1.4) * 3);
  still('ferry boat', 80, 86, 68, () => {
    poly('#5a3a24', [-34, -10, 34, -10, 26, 14, -26, 14]);
    poly('#8a6238', [-30, -8, 30, -8, 24, 8, -24, 8], null);
    poly('#e9e2cf', [2, -12, 2, -62, 30, -16]);
  });
  ctx.restore();
}
// What grows and lies on the isles: pictures of one size, stretched to that of each piece. Only the palms sway.
function piece(o, name, w, h, foot, paint, turn = 0) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(turn);
  ctx.scale(o.scale, o.scale);
  still('isle ' + name, w, h, foot, paint);
  ctx.restore();
}
function palmTrunk(lean) {
  shade(0, 0, 34, 10);
  for (const [w, c] of [
    [11, '#2a1a10'],
    [8, '#9a7246'],
  ]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.2, -80, lean, -150);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6e4e2c';
  ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const u = i / 9,
      x = lean * u * u,
      y = -150 * u;
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + 4, y + 2);
    ctx.stroke();
  }
}
function palmCrown() {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.55,
      L = 62 + (i % 2) * 14,
      ex = Math.cos(a) * L,
      ey = Math.sin(a) * L * 0.6 + Math.abs(i - 3) * 9;
    ctx.fillStyle = i % 2 ? '#3f8a3a' : '#5fae48';
    ctx.strokeStyle = '#13240f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(ex * 0.5, ey * 0.5 - 22, ex, ey);
    ctx.quadraticCurveTo(ex * 0.5, ey * 0.5 - 6, 0, 0);
    ctx.fill();
    ctx.stroke();
  }
  for (const [x, y] of [
    [-5, 5],
    [5, 6],
    [0, 10],
  ])
    oval(x, y, 5, 5, '#6a4a22');
}
const PROP = {
  palm(o) {
    const t = state.time,
      bend = Math.round((o.seed - 0.5) * 6), // seven ways to lean
      lean = bend * 8;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(o.scale, o.scale);
    ctx.rotate(0.02 * Math.sin(t * 1.2 + o.seed * 9));
    still('isle palm ' + bend, 90, 186, 166, () => palmTrunk(lean));
    ctx.translate(lean, -150);
    ctx.rotate(0.05 * Math.sin(t * 1.6 + o.seed * 5));
    still('isle palm crown', 160, 100, 66, palmCrown);
    ctx.restore();
  },
  tree: (o) => canopy(o, o.scale * 0.95, 'forest', o.biome === 'claw' ? 7 : o.seed > 0.5 ? 3 : 4),
  bush(o) {
    const autumn = o.biome === 'claw';
    piece(o, autumn ? 'autumn bush' : 'bush', 76, 52, 38, () => {
      shade(0, 0, 24, 7);
      for (let i = 0; i < 5; i++)
        oval(
          (i - 2) * 9,
          -12 - (i % 2) * 7,
          13,
          11,
          (autumn ? ['#b4542a', '#d9822e', '#8a3a1e'] : ['#2f6a2a', '#4f8f3a', '#3f7a33'])[i % 3],
        );
      for (let i = 0; i < 4; i++) oval((i - 1.5) * 9, -14 - (i % 2) * 6, 2.4, 2.4, autumn ? '#ffd36a' : '#f05a6a');
    });
  },
  rock(o) {
    piece(o, 'rock', 60, 38, 26, () => {
      shade(0, 2, 22, 6);
      poly('#6e6a72', [-20, 0, -14, -16, 4, -20, 20, -6, 16, 2]);
      poly('#9a96a0', [-12, -14, 3, -18, 6, -10, -8, -8], null);
    });
  },
  // Four ways to lie on the beach.
  shells(o) {
    const lie = Math.floor(o.seed * 4);
    piece(o, 'shells ' + lie, 60, 40, 22, () => {
      for (let i = 0; i < 3; i++) {
        const x = (hash2(i, lie * 25 + 9) - 0.5) * 40,
          y = (hash2(lie * 25 + 9, i) - 0.5) * 20;
        poly(['#f3d9c4', '#f6b8a8', '#e9e2cf'][i], [x - 6, y + 3, x, y - 6, x + 6, y + 3], '#7a5a48', 1);
      }
    });
  },
  driftwood(o) {
    const paint = () => {
      poly('#cdbfa4', [-32, -4, 30, -6, 34, 3, -30, 5], '#5a4a38', 1.5);
      poly('#cdbfa4', [10, -4, 22, -16, 26, -14, 16, -2], '#5a4a38', 1.2);
    };
    piece(o, 'driftwood', 74, 30, 20, paint, o.seed * 3);
  },
  toadstool(o) {
    piece(o, 'toadstools', 56, 40, 34, () => {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 14,
          h = 14 + i * 5;
        poly('#efe6d2', [x - 3, 0, x - 2, -h, x + 2, -h, x + 3, 0], '#4a3a30', 1);
        ctx.fillStyle = '#c4302a';
        ctx.strokeStyle = '#3a1010';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(x, -h, 10, 7, 0, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        oval(x - 3, -h - 3, 1.6, 1.6, '#fff');
        oval(x + 4, -h - 2, 1.3, 1.3, '#fff');
      }
    });
  },
  log(o) {
    piece(o, 'log', 96, 44, 26, () => {
      shade(0, 3, 40, 8);
      poly('#5e3a1e', [-38, -14, 36, -16, 38, 0, -36, 2]);
      oval(37, -8, 7, 8, '#a0703e');
      oval(-10, -15, 16, 4, '#5e7a2e');
    });
  },
};
const drawProp = (o) => PROP[o.kind](o);
// Runs once at startup, called by main.js.
export function setupHomelandLooks() {
  depthSource((add) => {
    for (const c of camps) {
      if (!seen(c.x, c.y, 700)) continue;
      for (const h of c.huts) if (seen(h.x, h.y, 160)) add(h.y, drawHut, h, liftOf(h));
      if (seen(c.fire.x, c.fire.y, 120)) add(c.fire.y, drawFire, c.fire, liftOf(c.fire));
    }
    for (const f of ferries) if (seen(f.x, f.y, 320)) add(f.y - 300, drawJetty, f, liftOf(f, f.y - 300));
    for (let i = 0; i < isleProps.length; i++) {
      const o = isleProps[i];
      if (!o.hidden && seen(o.x, o.y, 220) && !taken(100000 + i) && !worked(o.x, o.y)) add(o.y, drawProp, o, liftOf(o));
    }
  });
}
