// How the Cleansing Maw looks: its gate in the Shattered Meridian, the white halls, the cantors, the echoes, and Seraphel.
import { heightOf } from '../combat/altitude.js';
import { projectLandscape } from '../render/hills.js';
import { orrery } from '../render/regalia.js';
import { MAW_GATE, RAID_BOUNDS, pocketAt } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { player, slots, state } from '../core/state.js';
import { hiddenBehind, maw } from './maw.js';
import { drawCombat, drawParty } from '../render/actors.js';
import { H, W, cam, ctx } from '../render/canvas.js';
import { setShakeValue, shake } from '../render/effects.js';
import { terrainCanvas } from '../render/ground.js';
import { glowing, line, oval, shape } from '../render/horses.js';
import { drawShapes } from '../render/shapes.js';
import { label } from '../render/war.js';
import { MAW_ARENA, MAW_CHOIR, MAW_HALLS, MAW_START, mawDoor, raidWall } from '../world/sanctuary.js';

const X = MAW_ARENA.x;
// ---- The gate, outside ---------------------------------------------------------------------------------------------------------
export function drawMawGate() {
  const { x, y } = MAW_GATE;
  if (Math.abs(x - cam.x - W / 2) > W / 2 + 320 || Math.abs(y - cam.y - H / 2) > H / 2 + 420) return;
  const t = state.time,
    breath = 0.5 + 0.5 * Math.sin(t * 1.1);
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, -70, 20, 0, -70, 290 + breath * 40);
  g.addColorStop(0, '#fff4c8cc');
  g.addColorStop(0.4, '#ffd98a55');
  g.addColorStop(1, '#ffd98a00');
  ctx.fillStyle = g;
  ctx.fillRect(-340, -410, 680, 680);
  oval(0, 14, 190, 46, '#0004');
  for (let i = 0; i < 4; i++)
    shape(
      i % 2 ? '#f6ecd2' : '#d9cba6',
      [-150 + i * 14, 20 - i * 11],
      [150 - i * 14, 20 - i * 11],
      [146 - i * 14, 8 - i * 11],
      [-146 + i * 14, 8 - i * 11],
    );
  // Two pillars, an arch, and in it a mouth.
  for (const s of [-1, 1]) {
    shape('#efe4c6', [s * 84, -20], [s * 122, -20], [s * 116, -210], [s * 90, -210]);
    shape('#b8a67c', [s * 108, -20], [s * 122, -20], [s * 116, -210], [s * 108, -210]);
    shape('#fff8e0', [s * 78, -206], [s * 128, -206], [s * 124, -224], [s * 82, -224]);
    glowing('#ffe08a', 24, () => shape('#fff6d0', [s * 103, -224], [s * 92, -262], [s * 103, -290], [s * 114, -262]));
  }
  ctx.fillStyle = '#f3e8cb';
  ctx.beginPath();
  ctx.ellipse(0, -206, 124, 76, 0, Math.PI, 6.283);
  ctx.ellipse(0, -206, 82, 44, 0, 6.283, Math.PI, true);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-84, -20);
  ctx.lineTo(-84, -206);
  ctx.ellipse(0, -206, 84, 46, 0, Math.PI, 6.283);
  ctx.lineTo(84, -20);
  ctx.clip();
  ctx.fillStyle = '#fffdf2';
  ctx.fillRect(-90, -260, 180, 250);
  const open = 40 + breath * 46;
  oval(0, -128, 62, open + 10, '#f2b79a');
  oval(0, -128, 52, open, '#8c2f35');
  oval(0, -112, 34, open * 0.5, '#4a0f1c');
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + i * 0.3,
      px = Math.sin(a) * 50;
    shape(
      '#fffef4',
      [px - 6, -128 - open * Math.cos(a)],
      [px + 6, -128 - open * Math.cos(a)],
      [px, -128 - open * Math.cos(a) + 20],
    );
    shape(
      '#fffef4',
      [px - 6, -128 + open * Math.cos(a)],
      [px + 6, -128 + open * Math.cos(a)],
      [px, -128 + open * Math.cos(a) - 17],
    );
  }
  ctx.restore();
  for (let i = 0; i < 16; i++) {
    const k = (t * 0.16 * (breath > 0.5 ? 1 : 1) + i / 16) % 1,
      a = i * 2.4;
    ctx.globalAlpha = Math.sin(k * 3.14) * 0.8;
    oval(Math.cos(a) * 200 * (1 - k), -118 + Math.sin(a) * 100 * (1 - k), 3, 3, '#fff3b0');
  }
  ctx.globalAlpha = 1;
  label('THE CLEANSING MAW', 0, 62, '#fff0b0', 20);
  label('RAID · LEVEL 40 TO 75', 0, 82, '#e8d7a8', 11);
  ctx.restore();
}

// ---- The inside ---------------------------------------------------------------------------------------------------------------------
let floor = null;
const STEP = 3.2;
function bakeFloor() {
  const b = RAID_BOUNDS,
    c = terrainCanvas((b.right - b.left) / STEP, (b.bottom - b.top) / STEP),
    g = c.getContext('2d'),
    img = g.createImageData(c.width, c.height),
    d = img.data,
    open = mawDoor.open;
  mawDoor.open = true;
  for (let py = 0; py < c.height; py++)
    for (let px = 0; px < c.width; px++) {
      const x = b.left + px * STEP,
        y = b.top + py * STEP,
        i = (py * c.width + px) * 4;
      let r, gr, bl;
      if (raidWall(x, y, 0)) {
        // Cloud and light, darker far away.
        const n = Math.sin(x * 0.006 + Math.sin(y * 0.004) * 2) * Math.cos(y * 0.007) * 14 + hash2(px >> 1, py >> 1) * 8,
          edge = raidWall(x, y, -26) ? 0 : 46;
        [r, gr, bl] = [92 + n + edge, 74 + n + edge * 0.9, 66 + n + edge * 0.6];
      } else {
        // Marble, with veins and a pattern of rings.
        const rx = x - X,
          ry = y - (y > 8300 ? MAW_CHOIR.y : MAW_ARENA.y),
          rr = Math.hypot(rx, ry),
          a = Math.atan2(ry, rx),
          tile = (Math.floor(rr / 74) + Math.floor(((a + 3.1416) / 6.2832) * 24)) % 2,
          vein = Math.abs(Math.sin(x * 0.011 + Math.sin(y * 0.013) * 2.6 + hash2(px >> 4, py >> 4) * 0.5)) < 0.04 ? -20 : 0,
          ring = rr % 222 < 7 ? -44 : 0,
          base = 206 + tile * 13 + vein + hash2(px, py) * 6,
          shade = raidWall(x, y, 30) ? -42 : 0;
        [r, gr, bl] = [base + 14 + shade + ring * 0.3, base + 2 + shade + ring * 0.6, base - 28 + shade + ring];
      }
      d[i] = r;
      d[i + 1] = gr;
      d[i + 2] = bl;
      d[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  mawDoor.open = open;
  return c;
}
const inView = (x, y, pad = 90) => x + pad >= cam.x && x - pad <= cam.x + W && y + pad >= cam.y && y - pad <= cam.y + H;
function drawColumn(x, y, whole = true, up = 190) {
  oval(x + 8, y + 8, 50, 24, '#4a382066');
  oval(x, y + 2, 46, 26, '#b9a67e');
  oval(x, y - 6, 46, 26, '#f6edd4');
  if (!whole) {
    shape('#e9dcb8', [x - 30, y - 8], [x - 30, y - 44], [x - 8, y - 26], [x + 8, y - 52], [x + 30, y - 22], [x + 30, y - 8]);
    for (let i = 0; i < 6; i++)
      oval(x + Math.cos(i * 2.4) * 52, y + Math.sin(i * 2.4) * 24, 10, 7, i % 2 ? '#d8c99e' : '#f3e8c8');
    return;
  }
  const g = ctx.createLinearGradient(x - 32, 0, x + 32, 0);
  g.addColorStop(0, '#fffaf0');
  g.addColorStop(0.5, '#e6d8b4');
  g.addColorStop(1, '#a8936a');
  ctx.fillStyle = g;
  ctx.fillRect(x - 31, y - up, 62, up - 6);
  for (let i = -2; i < 3; i++) line('#a8936a66', 2, [x + i * 12, y - up], [x + i * 12, y - 10]);
  oval(x, y - up, 42, 18, '#fff6de');
  oval(x, y - up - 10, 48, 20, '#f6ebcb');
}
export function drawMawScene() {
  floor ??= bakeFloor();
  const t = state.time;
  ctx.fillStyle = '#5c4a42';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    setShakeValue(Math.max(0, shake - 0.6));
  }
  ctx.translate(-cam.x, -cam.y);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    floor,
    RAID_BOUNDS.left,
    RAID_BOUNDS.top,
    RAID_BOUNDS.right - RAID_BOUNDS.left,
    RAID_BOUNDS.bottom - RAID_BOUNDS.top,
  );
  // Windows of light along the halls.
  for (const [l, top, r, bottom] of MAW_HALLS)
    for (let y = top + 120; y < bottom; y += 230)
      for (const s of [l + 24, r - 24])
        if (inView(X + s, y, 200) && Math.abs(y - MAW_CHOIR.y) > MAW_CHOIR.r && Math.abs(y - MAW_ARENA.y) > MAW_ARENA.r)
          drawColumn(X + s, y, true, 150);
  if (inView(MAW_START.x, MAW_START.y, 160)) {
    const g = ctx.createRadialGradient(MAW_START.x, MAW_START.y, 6, MAW_START.x, MAW_START.y, 110);
    g.addColorStop(0, '#26405acc');
    g.addColorStop(1, '#26405a00');
    ctx.fillStyle = g;
    ctx.fillRect(MAW_START.x - 110, MAW_START.y - 110, 220, 220);
    label('THE WAY OUT', MAW_START.x, MAW_START.y + 54, '#dff2ff', 13);
  }
  drawArenaFloor(t);
  drawShapes(inView, true);
  // Pillars behind the players first; those in front of them are drawn later.
  const pillars = maw.pillars || [],
    me = player.y;
  projectLandscape();
  for (const p of pillars) if (p.y < me) drawColumn(p.x, p.y - heightOf(p), p.whole);
  drawCombat(inView);
  drawParty();
  for (const p of pillars)
    if (p.y >= me) {
      ctx.globalAlpha = Math.abs(p.x - player.x) < 60 && p.y - me < 190 ? 0.45 : 1;
      drawColumn(p.x, p.y - heightOf(p), p.whole);
      ctx.globalAlpha = 1;
    }
  drawBrand();
  if (maw.swallow > 0 && maw.boss && !player.hp <= 0) {
    const safe = hiddenBehind(player.x, player.y);
    label(safe ? 'SAFE' : 'HIDE!', player.x, player.y - heightOf(player) - 62, safe ? '#a4ffbc' : '#ff8a80', 20);
  }
  ctx.restore();
  // The breath: the whole picture leans towards white.
  if (maw.swallow > 0) {
    ctx.fillStyle = `rgba(255,252,236,${0.5 * (1 - maw.swallow / Math.max(0.1, maw.breath))})`;
    ctx.fillRect(0, 0, W, H);
  }
  const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  edge.addColorStop(0, '#fff0');
  edge.addColorStop(1, maw.phase >= 3 ? '#8c1c2066' : '#8a5a2055');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
}
function drawArenaFloor(t) {
  const { x, y, r } = MAW_ARENA;
  if (!inView(x, y, r + 100)) return;
  // The floor that the light has taken.
  if (maw.mode === 'fight' && maw.edge < r - 2) {
    ctx.fillStyle = `rgba(255,236,150,${0.62 + 0.12 * Math.sin(t * 4)})`;
    ctx.beginPath();
    ctx.arc(x, y, r + 30, 0, 6.283);
    ctx.arc(x, y, maw.edge, 0, 6.283, true);
    ctx.fill();
    ctx.strokeStyle = '#d8482c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, maw.edge, 0, 6.283);
    ctx.stroke();
  }
  if (!mawDoor.open || (maw.mode === 'fight' && maw.boss)) {
    for (let i = -3; i < 4; i++) {
      const px = x + i * 44,
        py = y + r - 8;
      glowing('#ffd76a', 18, () => line('#fff6d0', 9, [px, py], [px, py - 120]));
    }
  }
}
function drawBrand() {
  const s = maw.brand && slots.find((q) => q.id === maw.brand.id);
  if (!s || s.sim.dead) return;
  const x = s.avatar.x,
    y = s.avatar.y - heightOf(s.avatar),
    k = Math.max(0, maw.brand.left / 4);
  ctx.strokeStyle = '#e0304a';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(x, y, 96 + k * 134, state.time, state.time + 6.283);
  ctx.stroke();
  ctx.setLineDash([]);
  label('CHOSEN · ' + maw.brand.left.toFixed(1), x, y - 78, '#ff9aa8', 15);
}

// ---- Its creatures ---------------------------------------------------------------------------------------------------------------------
export function drawMawMob(e) {
  if (e.kind === 'maw') return drawSeraphel(e);
  const t = state.time + e.seed;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === 'mawEcho') {
    // Somebody whom you know, made of light.
    ctx.globalAlpha = 0.72;
    oval(0, 16, 15, 5, '#8a6a3a66');
    glowing('#ffe9a0', 18, () => {
      shape(e.hit > 0 ? '#fff' : '#fff6d8', [-11, 14], [-9, -10], [9, -10], [11, 14]);
      oval(0, -18, 8, 8.5, '#fffbe9');
    });
    oval(-3, -18, 1.6, 2.4, '#7a5a3a');
    oval(3, -18, 1.6, 2.4, '#7a5a3a');
    line('#fff6d8', 5, [-8, -4], [-4 + Math.cos(e.face) * 16, -6 + Math.sin(t * 3) * 3]);
    line('#fff6d8', 5, [8, -4], [4 + Math.cos(e.face) * 16, -6 - Math.sin(t * 3) * 3]);
    ctx.restore();
    bar(e, -40, 40, '#c98a2c');
    return;
  }
  // A cantor: a robe with six arms of light and no face.
  const c = e.low ? ['#f7d2d4', '#c9808c', '#ff9aa8'] : ['#fff1c9', '#cfa75a', '#ffd76a'];
  if (e.asleep > 0) ctx.globalAlpha = 0.35;
  oval(0, 34, 44, 15, '#6a4a2066');
  ctx.translate(0, Math.sin(t * 2) * 6 - 14);
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1,
      up = -0.9 + Math.floor(i / 2) * 0.62 + Math.sin(t * 2.4 + i) * 0.16;
    glowing(c[2], 14, () =>
      shape(
        c[0],
        [s * 12, -18],
        [s * (64 + i * 3) * Math.cos(up), -18 + 70 * Math.sin(up)],
        [s * 46 * Math.cos(up + 0.4), -14 + 52 * Math.sin(up + 0.4)],
        [s * 10, 4],
      ),
    );
  }
  shape(
    e.hit > 0 ? '#fff' : c[0],
    [-18, -34],
    [18, -34],
    [30, 36],
    [12, 26],
    [0, 42 + Math.sin(t * 4) * 4],
    [-12, 26],
    [-30, 36],
  );
  shape(c[1], [4, -34], [18, -34], [30, 36], [12, 26]);
  oval(0, -50, 17, 20, '#fffdf4');
  // Only a mouth, singing.
  oval(0, -44, 6, 5 + Math.abs(Math.sin(t * 5)) * 7, '#7a2030');
  glowing(c[2], 20, () => {
    ctx.strokeStyle = c[2];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -82, 28, 8, 0, 0, 6.283);
    ctx.stroke();
  });
  ctx.restore();
  label(e.asleep > 0 ? `SILENT · ${Math.ceil(e.asleep)}` : e.name.toUpperCase(), e.x, e.y - 122, '#ffe9b0', 12);
  if (!(e.asleep > 0)) bar(e, -116, 92, c[1]);
}
function bar(e, up, w, color) {
  ctx.fillStyle = '#3a2410cc';
  ctx.fillRect(e.x - w / 2, e.y + up, w, 6);
  ctx.fillStyle = color;
  ctx.fillRect(e.x - w / 2 + 1, e.y + up + 1, (w - 2) * Math.max(0, e.hp / e.max), 4);
}
// Wheels of eyes, wings of lances, a kind face; and from the second phase on, what is under the face.
function drawSeraphel(e) {
  const t = state.time,
    n = maw.phase || 1,
    waking = maw.mode === 'waking',
    rise = waking ? Math.min(1, 1 - maw.wake / 8.5) : 1,
    open = maw.swallow > 0 ? 1 : n >= 3 ? 0.55 + 0.15 * Math.sin(t * 6) : n === 2 ? 0.16 : 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  oval(0, 74, 120 * rise, 34 * rise, '#6a421866');
  ctx.globalAlpha = rise;
  const glow = ctx.createRadialGradient(0, -40, 30, 0, -40, 330);
  glow.addColorStop(0, '#fffdf0ee');
  glow.addColorStop(0.35, n >= 3 ? '#ff9a6a77' : '#ffe28a88');
  glow.addColorStop(1, '#ffe28a00');
  ctx.fillStyle = glow;
  ctx.fillRect(-330, -370, 660, 660);
  ctx.translate(0, -40 + Math.sin(t * 1.4) * 8);
  orrery(n, open);
  // Wings: three pairs.
  for (let k = 0; k < 3; k++)
    for (const s of [-1, 1]) {
      const beat = Math.sin(t * 1.8 + k) * 0.12,
        base = -0.85 + k * 0.72 + beat;
      for (let i = 0; i < 7; i++) {
        const a = base + i * 0.085,
          len = (210 - k * 26 - i * 12) * rise;
        ctx.globalAlpha = rise * (0.9 - i * 0.07);
        shape(
          i % 2 ? '#fff8e2' : n >= 3 ? '#ffd2b0' : '#ffe9b4',
          [s * 34, -10 + k * 14],
          [s * Math.cos(a) * len, Math.sin(a) * len - 12],
          [s * Math.cos(a + 0.07) * (len - 26), Math.sin(a + 0.07) * (len - 26)],
        );
      }
    }
  ctx.globalAlpha = rise;
  // Wheels within wheels, full of eyes.
  for (const [r, tilt, v] of [
    [124, 0.36, 0.5],
    [104, 0.8, -0.7],
  ]) {
    ctx.save();
    ctx.rotate(Math.sin(t * 0.4 + r) * 0.4);
    ctx.strokeStyle = '#e8b84a';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * tilt, 0, 0, 6.283);
    ctx.stroke();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = t * v + i * 0.628,
        ex = Math.cos(a) * r,
        ey = Math.sin(a) * r * tilt,
        shut = Math.sin(t * 1.3 + i * 4) > 0.94;
      oval(ex, ey, 9, shut ? 1.4 : 6.4, '#fffdf4');
      if (!shut) {
        oval(ex, ey, 3.6, 4.4, n >= 3 ? '#c8202c' : '#4a86b8');
        oval(ex, ey, 1.6, 2, '#101018');
      }
    }
    ctx.restore();
  }
  // The body: a robe that ends in light.
  shape(
    e.hit > 0 ? '#fff' : '#fff9ea',
    [-40, -56],
    [40, -56],
    [58, 84],
    [30, 62],
    [12, 100 + Math.sin(t * 3) * 8],
    [-12, 70],
    [-32, 96],
    [-58, 78],
  );
  shape('#e8cf98', [10, -56], [40, -56], [58, 84], [30, 62]);
  line('#e0a83c', 4, [-40, -56], [0, -20], [40, -56]);
  // Its face.
  oval(0, -88, 33, 39, '#fffdf6');
  if (open < 0.5) {
    for (const s of [-1, 1]) {
      line('#b08a4a', 3, [s * 7, -92], [s * 13, -95], [s * 20, -91]);
      glowing('#ffd76a', 8, () => oval(s * 13, -82, 2, 5 + Math.sin(t * 2) * 2, '#ffd76a'));
    }
    line('#c07a5a', 3, [-11, -70], [0, -65], [11, -70]);
  }
  if (open > 0.05) {
    // The face folds open, and all of it is mouth.
    const w = 12 + open * 40,
      h = 10 + open * 66;
    oval(0, -66 + open * 10, w + 6, h + 6, '#f0a890');
    oval(0, -66 + open * 10, w, h, '#8c1f2c');
    oval(0, -60 + open * 10, w * 0.62, h * 0.62, '#33060f');
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283 + t * 0.2,
        c = Math.cos(a),
        s = Math.sin(a);
      shape(
        '#fffef0',
        [c * w - s * 5, -66 + open * 10 + s * h + c * 5],
        [c * w + s * 5, -66 + open * 10 + s * h - c * 5],
        [c * w * 0.62, -66 + open * 10 + s * h * 0.62],
      );
    }
  }
  glowing('#ffe9a0', 26, () => {
    ctx.strokeStyle = n >= 3 ? '#ff8a5a' : '#ffe08a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, -142, 48, 13, 0, 0, 6.283);
    ctx.stroke();
  });
  ctx.restore();
  // What it draws in.
  if (maw.swallow > 0)
    for (let i = 0; i < 40; i++) {
      const k = (t * 0.9 + i / 40) % 1,
        a = i * 2.4;
      ctx.globalAlpha = k;
      line(
        '#fff6d0',
        3,
        [e.x + Math.cos(a) * 560 * (1 - k), e.y - 80 + Math.sin(a) * 560 * (1 - k)],
        [e.x + Math.cos(a) * 560 * (1 - k * 0.94 - 0.06), e.y - 80 + Math.sin(a) * 560 * (1 - k * 0.94 - 0.06)],
      );
    }
  ctx.globalAlpha = 1;
}
export const insideMaw = () => pocketAt(player.x, player.y) === 'maw';
