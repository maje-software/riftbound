// Warnings laid into the terrain. Hooks, ink springs and the rolling spool also rise above the field.
import { ctx as g, inView } from '../render/canvas.js';
import { art, circle, line, sat, still, tau } from '../render/battlePaint.js';
import { dashedRing, dashes } from '../render/dashes.js';
import { light } from '../render/gradients.js';
import { state } from '../core/state.js';
import { dispatchSites } from '../world/dispatchSites.js';
import { terrainZ } from '../world/elevation.js';
import { dispatch, fieldRadius } from './dispatch.js';
import { roadMarks, near, lightTurn, rollerAt, strokeOf, third } from './dispatchMarks.js';
import { spoolWheel } from './dispatch.draw.js';
const dark = '#171126',
  safe = '#7bffde',
  glare = '#ff794e',
  paper = '#fff0bf',
  ice = '#b4f6ff',
  pink = '#ff85d4';
function stroke(c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function fill(c) {
  g.fillStyle = c;
  g.fill();
}
function rim(c, w = 3) {
  stroke(dark, w + 3);
  stroke(c, w);
}
function arc(x, y, r, a = 0, b = tau) {
  g.beginPath();
  g.arc(x, y, r, a, b);
}
function wedge(h, a, half, min) {
  g.beginPath();
  g.arc(h.x, h.y, h.r, a - half, a + half);
  if (min) g.arc(h.x, h.y, min, a + half, a - half, true);
  else g.lineTo(h.x, h.y);
  g.closePath();
}
function signals(h, hot) {
  const a = lightTurn(h);
  const flash = h.kind === 'flash';
  const turn = Math.sign(h.turn);
  // The dark bays rotate during wind-up, then hold still to give time for a final sidestep.
  for (let i = 0; i < 3; i++) {
    const centre = a + third * i;
    if (flash) {
      wedge(h, centre + third / 2, third / 2 - h.arc, h.hub);
      fill(hot ? '#fffaccab' : '#ff6f5740');
    }
    wedge(h, centre, h.arc, h.hub);
    fill(flash ? '#132b51a6' : hot ? '#ffea998c' : '#ff694d65');
    rim(flash ? safe : hot ? paper : glare, 2.7);
    for (let j = 0; j < 2; j++) {
      const r = 145 + 145 * j;
      const angle = centre + (flash ? h.arc : 0) * turn;
      g.save();
      g.translate(h.x + Math.cos(angle) * r, h.y + Math.sin(angle) * r);
      g.rotate(angle + (turn * Math.PI) / 2);
      if (flash && h.wait - h.age < 0.64) {
        circle(0, 0, 9, 9, dark, 0, safe, 2);
        line(safe, 2.4, -5, 0, -1, 4, 5, -4);
      } else {
        art('M-9 -9L10 0L-9 9L-4 0Z', flash ? safe : paper, dark, 2.2);
      }
      g.restore();
    }
  }
  arc(h.x, h.y, h.hub);
  fill(flash ? '#ff904f54' : '#21425484');
  rim(flash ? glare : safe);
  if (!hot) {
    arc(h.x, h.y, h.hub + 7, -Math.PI / 2, -Math.PI / 2 + (tau * h.age) / h.wait);
    rim(paper);
  }
}
function wax(r, hot) {
  const foot = r + 6;
  still('dispatch-seal-' + r + '-' + hot, foot * 2, foot * 2, foot, () => {
    arc(0, 0, r);
    fill(hot ? '#ff5971c9' : '#460d4a80');
    rim(hot ? paper : pink, 2.4);
    circle(0, 0, 23, 23, '#842949', 0, dark, 2);
    circle(0, 0, 18, 18, '#bb3858', 0, pink, 1.6);
    art('M-12 -3L0 -10L12 -3L0 12Z', dark, pink, 2);
    line(paper, 2, 0, -7, 0, 9);
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6);
      line(pink, 2, r - 12, -5, r - 18, 0, r - 12, 5);
    }
  });
}
function pool(h, hot) {
  g.translate(h.x, h.y);
  if (h.kind === 'seal') wax(h.r, hot);
  else {
    arc(0, 0, h.r);
    fill(hot ? '#fffffacc' : '#cc3c3466');
    rim(hot ? paper : glare, 2.4);
    g.save();
    const y = hot ? -64 : -35 + (25 * h.age) / h.wait;
    g.translate(0, y);
    art('M0 -20L10 -4L0 16L-10 -4Z', ice, dark, 2.2);
    art('M0 -20L0 16L-8 -4Z', '#736fc8');
    g.restore();
  }
  if (!hot) {
    arc(0, 0, Math.max(0.1, h.r * (1 - h.age / h.wait)));
    stroke(paper, 2);
  }
}
function wash(path, r, hot) {
  g.beginPath();
  for (const p of path) g.lineTo(p.x, p.y);
  g.lineJoin = g.lineCap = 'round';
  stroke('#260f32a1', r * 2 + 7);
  stroke(hot ? '#fa72e2' : '#ed666eb5', r * 2 + 3);
  stroke(hot ? '#242041' : '#803f72', r * 2 - 3);
}
// Cache only the three standard lengths. A custom long cast still uses the exact simulated curve.
function pigment(h, path, hot) {
  if (h.length !== 420 && h.length !== 510 && h.length !== 750) return wash(path, h.r, hot);
  const foot = h.r + Math.abs(h.bend) + 5;
  const w = h.length + 2 * (h.r + 5);
  g.save();
  g.translate(h.x, h.y);
  g.rotate(h.a);
  g.scale(1, Math.sign(h.bend));
  g.translate(h.length / 2, 0);
  still(['dispatch-ink', h.length, h.r, Math.abs(h.bend), hot].join('-'), w, foot * 2, foot, () => {
    wash(strokeOf({ x: -h.length / 2, y: 0, a: 0, bend: Math.abs(h.bend), length: h.length }), h.r, hot);
  });
  g.restore();
}
const lines = new WeakMap();
function fieldPaint(h) {
  const hot = h.age >= h.wait;
  if (h.kind === 'hook' || h.kind === 'reel') {
    g.beginPath();
    g.moveTo(h.x, h.y);
    g.lineTo(h.x2, h.y2);
    g.lineCap = 'round';
    stroke(dark + 'ae', h.r * 2 + 4);
    stroke(hot ? '#ffae385a' : '#db401c68', h.r * 2);
    if (!hot) {
      g.strokeStyle = glare;
      g.lineWidth = 3;
      g.stroke(
        dashes(
          [
            [h.x, h.y],
            [h.x2, h.y2],
          ],
          [14, 7],
        ),
      );
      g.beginPath();
      g.moveTo(h.x, h.y);
      const f = h.age / h.wait;
      g.lineTo(h.x + (h.x2 - h.x) * f, h.y + (h.y2 - h.y) * f);
    }
    rim(hot ? paper : '#ffc261', hot ? 7 : 4);
  } else if (h.kind === 'bite') {
    wedge(h, h.a, h.arc);
    fill(hot ? '#ffb53ab9' : '#eb312363');
    rim(glare);
    arc(h.x, h.y, Math.min(1, h.age / h.wait) * h.r, h.a - h.arc, h.a + h.arc);
    stroke(paper, 3);
    for (let i = -4; i <= 4; i++) {
      g.save();
      g.translate(h.x, h.y);
      g.rotate(h.a + (h.arc * i) / 5);
      g.translate(h.r, 0);
      art('M0 -8L-22 0L0 8Z', paper, dark, 2);
      g.restore();
    }
  } else if (h.kind === 'flash' || h.kind === 'beam') signals(h, hot);
  else if (h.kind === 'ink') {
    const path = strokeOf(h);
    pigment(h, path, hot);
    if (!lines.has(h))
      lines.set(
        h,
        path.map((p) => [p.x, p.y]),
      );
    g.lineCap = 'round';
    g.strokeStyle = hot ? '#a468e5' : paper;
    g.lineWidth = 2.2;
    g.stroke(dashes(lines.get(h), [6, 14], -h.age * 80));
    if (!hot) {
      const n = Math.floor((h.age / h.wait) * (path.length - 1));
      const p = path[n];
      circle(p.x, p.y, 7, 7, paper);
    }
  } else if (h.kind === 'seal' || h.kind === 'shard') pool(h, hot);
}
// A circular clip forces software rasterisation on some browsers. Most marks live wholly inside the field.
const oRings = {};
function crosses(o, h) {
  if (h.kind === 'spring') return false;
  if (h.kind === 'ink') return strokeOf(h).some((p) => near(o, p) + h.r + 4 > fieldRadius);
  if ((h.kind === 'hook' || h.kind === 'reel') && Math.hypot(o.x - h.x2, o.y - h.y2) + h.r + 4 > fieldRadius) return true;
  return near(o, h) + h.r + 4 > fieldRadius;
}
export function drawDispatchWarnings() {
  if (!dispatch.id) return;
  const o = dispatchSites[dispatch.id];
  if (!inView(o.x, o.y, 820)) return;
  g.save();
  g.lineJoin = 'round';
  arc(o.x, o.y, fieldRadius);
  stroke('#a27f5182', 2);
  oRings[o.id] ??= dashedRing(o.x, o.y, fieldRadius, fieldRadius, [4, 20]);
  g.strokeStyle = '#fff2b1ba';
  g.lineWidth = 4;
  g.stroke(oRings[o.id]);
  for (const h of roadMarks) {
    g.save();
    if (crosses(o, h)) {
      arc(o.x, o.y, fieldRadius);
      g.clip();
    }
    fieldPaint(h);
    g.restore();
  }
  g.restore();
}

function hook(t) {
  g.translate(0, -4 + 2 * Math.sin(t * 8));
  art('M-9 -21L2 -19L-2 5Q4 18 15 7L8 8L18 -5Q29 15 8 21Q-12 24 -11 5Z', '#e89b44', dark, 2.5);
  art('M-9 -21L-3 -17L-6 4Q-7 15 6 19Q-12 19 -11 1Z', paper);
  circle(-4, -21, 7, 7, dark, 0, safe, 3);
}
function drop(t) {
  g.translate(0, -6 + 3 * Math.cos(t * 4));
  art('M0 -25Q3 -16 12 -4Q28 20 0 25Q-28 20 -12 -4Z', safe, dark, 3);
  art('M-8 1Q-14 10 -5 15L-5 9Z', paper);
  art('M0 -11L8 3L0 16L-6 4Z', '#207698');
}
export function drawDispatchFront() {
  for (const h of roadMarks) {
    const reel = h.kind === 'reel',
      isHook = h.kind === 'hook';
    if (!reel && !isHook && h.kind !== 'spring') continue;
    if (reel && h.age < h.wait) continue;
    const p = reel ? rollerAt(h) : isHook ? { x: h.x2, y: h.y2 } : h;
    if (!inView(p.x, p.y, 260)) continue;
    g.save();
    g.translate(p.x, p.y - terrainZ(p.x, p.y));
    if (reel) {
      circle(0, 0, h.r, h.r, '#f1963061', 0, glare, 3);
      spoolWheel(h.age * 8);
    } else {
      const r = isHook ? 37 : h.r;
      light(g, 0, 0, 64, safe + '64');
      circle(0, 0, r, r, '#174c53b8', 0, dark, 6);
      circle(0, 0, r, r, null, 0, safe, 3);
      arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + tau * sat(h.age / (h.wait + (isHook ? 0 : h.lasts))));
      rim(paper, 2.2);
      if (isHook) hook(state.time);
      else drop(state.time);
    }
    g.restore();
  }
}
