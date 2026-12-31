// Echo the rims of nearby floor attacks over tall enemies and spell effects. The original floor art is still visible.
// Build paths in cast space, then ink them in player space for a soft falloff independent of cast direction.
import { bladeAt, gateAt } from '../combat/encirclement.js';
import { AFTERGLOW, beamAngle, shapeLife, shapes, sweepExtent, waveRadius } from '../combat/shapes.js';
import { player } from '../core/state.js';
import { ctx as g, zoom, liveCanvas, onSurface } from './canvas.js';
import { keep } from './gradients.js';

const tau = 2 * Math.PI;
const range = 270;

// The complement of the union of all openings, including overlapping openings across angle zero.
export function waveSpans(s, draw) {
  if (!s.gaps?.length) return draw(0, tau);
  const gaps = s.gaps.map((a) => ((a % tau) + tau) % tau).sort((a, b) => a - b);
  for (let i = 0; i < gaps.length; i++) {
    const a = gaps[i] + s.gap,
      b = (gaps[i + 1] ?? gaps[0] + tau) - s.gap;
    if (a < b) draw(a, b);
  }
}

function circle(x, y, r) {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, tau);
}

function track(s, dx, dy) {
  const r = s.r;
  switch (s.kind) {
    case 'circle':
    case 'pool':
    case 'donut': {
      // Allow room for the widest outline and the personal warning teeth at 2x.
      const d = Math.hypot(dx, dy);
      if (Math.abs(d - r) > range + 26 && !(s.kind === 'donut' && Math.abs(d - s.r0) <= range + 26)) return false;
      circle(0, 0, r);
      if (s.kind === 'donut') circle(0, 0, s.r0);
      break;
    }
    case 'cone':
      g.moveTo(0, 0);
      g.arc(0, 0, r, s.a - s.w, s.a + s.w);
      g.closePath();
      break;
    case 'line':
    case 'beam': {
      const a = s.kind === 'line' ? s.a : beamAngle(s);
      const cos = Math.cos(a),
        sin = Math.sin(a);
      const along = -cos * dx - sin * dy;
      if (along < -range - 12 || along > s.len + range + 12) return false;
      if (Math.abs(cos * dy - sin * dx) > range + s.half) return false;
      g.rotate(a);
      g.rect(0, -s.half, s.len, s.half * 2);
      break;
    }
    case 'gate': {
      const { x, y } = gateAt(s, s.age);
      g.rotate(s.a);
      const top = Math.min(s.span, y - s.gap),
        bottom = Math.max(-s.span, y + s.gap);
      if (top > -s.span) g.rect(x - s.half, -s.span, s.half * 2, s.span + top);
      if (bottom < s.span) g.rect(x - s.half, bottom, s.half * 2, s.span - bottom);
      break;
    }
    case 'blades': {
      let any = false;
      for (let i = 0; i < s.count; i++) {
        const p = bladeAt(s, i, s.age);
        if ((p.x + dx) ** 2 + (p.y + dy) ** 2 > (range + s.radius) ** 2) continue;
        circle(p.x, p.y, s.radius);
        any = true;
      }
      return any;
    }
    case 'wave': {
      const radius = s.age < s.delay ? (s.from || 0) + 22 : waveRadius(s);
      if (radius > s.until || Math.abs(Math.hypot(dx, dy) - radius) > range + s.width / 2) return false;
      const inside = Math.max(0, radius - s.width / 2),
        outside = radius + s.width / 2;
      waveSpans(s, (a, b) => {
        g.moveTo(Math.cos(a) * outside, Math.sin(a) * outside);
        g.arc(0, 0, outside, a, b);
        if (b - a >= tau) g.moveTo(inside, 0);
        g.arc(0, 0, inside, b, a, true);
        if (b - a < tau) g.closePath();
      });
      break;
    }
    default:
      return false;
  }
  return true;
}

function stroke(c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}

// Tiny inward teeth distinguish the dangerous side of a disc from the empty centre of a donut.
// Only the personal warning gets this second rhythm, so overlapping rings never turn into a solid hatched field.
function teeth(s, dx, dy, scale) {
  if (s.kind !== 'donut' && s.kind !== 'circle' && s.kind !== 'pool') return;
  g.beginPath();
  for (const r of s.kind === 'donut' ? [s.r0, s.r] : [s.r]) {
    const count = Math.max(8, Math.round((r * tau) / (28 * scale)));
    const sign = r === s.r ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        u = Math.cos(a) * scale * sign,
        v = Math.sin(a) * scale * sign;
      const x = dx + r * Math.cos(a),
        y = dy + r * Math.sin(a);
      if (x * x + y * y > range * range) continue;
      g.moveTo(x + 3 * u - 3 * v, y + 3 * v + 3 * u);
      g.lineTo(x + 9 * u, y + 9 * v);
      g.lineTo(x + 3 * u + 3 * v, y + 3 * v - 3 * u);
      g.closePath();
    }
  }
  stroke('#190922', 2 * scale);
  g.fillStyle = '#fff6c4';
  g.fill();
}

function trace(s, urgent, scale) {
  // Do not brighten a delayed spawn, harmless flourish or dissipating afterimage.
  if (s.age < 0 || !(s.damage || s.share) || s.age > shapeLife(s) - AFTERGLOW) return;
  const dx = s.x - player.x,
    dy = s.y - (s.z || 0) - player.y + (player.z || 0);
  const reach = s.r || s.until || sweepExtent(s);
  if (dx * dx + dy * dy > (reach + range) ** 2) return;
  g.save();
  g.translate(dx, dy);
  g.beginPath();
  const visible = track(s, dx, dy);
  g.restore();
  if (!visible) return;
  const left = s.delay - s.age,
    live = left <= 0;
  const charge = Math.max(0, Math.min(1, 1 - left / 0.7));
  const strength = urgent ? 1 : live ? 0.9 : 0.64 + 0.23 * charge;
  g.globalAlpha = strength * (urgent ? 1 : 0.78);
  const width = (urgent ? 3.9 : live ? 2.7 : 1.5 + 0.7 * charge) * scale;
  stroke('#170c23', width + 2.7 * scale);
  g.globalAlpha = strength;
  stroke(s.color || '#ff8b57', width);
  if (urgent || live) {
    g.globalAlpha *= urgent ? 1 : 0.78;
    stroke('#fff8db', (urgent ? 1.45 : 0.96) * scale);
    if (urgent) teeth(s, dx, dy, scale);
  }
  return true;
}

function draw(warning) {
  g.lineJoin = 'round';
  const scale = Math.min(2, Math.max(1, 0.94 / zoom));
  const first = warning?.shape;
  let painted = false;
  for (const s of shapes) {
    if (s !== first && (s.helix || s.reckoning || s.warns) && trace(s, false, scale)) painted = true;
  }
  if (first && trace(first, true, scale)) painted = true;
  return painted;
}

// Stroke solid lines on a small native-resolution layer. One radial mask fades all of them together.
// This avoids gradient strokes, which force software rendering in Firefox. Match the display pixel grid
// even with a fractional camera offset. The layer is never larger than the region visible on screen.
let layer;
export function threatEdges(warning) {
  if (!shapes.length || player.hp <= 0 || player.voyage || player.fallT) return;
  const m = g.getTransform();
  const x = m.e + m.a * player.x,
    y = m.f + m.d * (player.y - (player.z || 0));
  const size = Math.ceil(range * m.a) + 1;
  const w = Math.min(g.canvas.width, 2 * size),
    h = Math.min(g.canvas.height, 2 * size);
  const left = Math.max(0, Math.min(g.canvas.width - w, Math.floor(x) - size));
  const top = Math.max(0, Math.min(g.canvas.height - h, Math.floor(y) - size));
  // Allocate in blocks as a flying player zooms back in. Resizing a canvas
  // discards its backing store, even when assigning the same dimension.
  if (!layer) layer = liveCanvas(w, h);
  if (w > layer.width) layer.width = Math.min(g.canvas.width, Math.ceil(w / 128) * 128);
  if (h > layer.height) layer.height = Math.min(g.canvas.height, Math.ceil(h / 128) * 128);
  const brush = layer.getContext('2d');
  brush.resetTransform();
  brush.clearRect(0, 0, w, h);
  brush.save();
  brush.setTransform(m.a, 0, 0, m.d, x - left, y - top);
  let painted = false;
  onSurface(brush, () => {
    painted = draw(warning);
    if (!painted) return;
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = keep('threat mask', () => {
      const fade = g.createRadialGradient(0, 0, 80, 0, 0, range);
      fade.addColorStop(0, '#fff');
      fade.addColorStop(1, '#fff0');
      return fade;
    });
    g.fillRect(-range, -range, 2 * range, 2 * range);
  });
  brush.restore();
  if (!painted) return;
  g.save();
  g.resetTransform();
  g.drawImage(layer, 0, 0, w, h, left, top, w, h);
  g.restore();
}
