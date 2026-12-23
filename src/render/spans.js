// Profiled masonry, stepped approaches and pierced natural arches. Both road levels use the simulation's support heights.
import { spans, spanAlong, riseAt } from '../world/spans.js';
import { terrainZ } from '../world/elevation.js';
import { state, player } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { still } from './battlePaint.js';
import { ctx, W, H, cam } from './canvas.js';
import { orb } from './gradients.js';
import { groundLift } from './depth.js';

// Six tones of each stone, and the light of its lamps from the flame out.
const material = (ink, shade, stone, face, edge, flame) => ({
  ink,
  shade,
  stone,
  face,
  edge,
  flame,
  glow: [
    [0.038, '#fffcdcdd'],
    [0.298, flame + '9c'],
    [1, flame + '00'],
  ],
});
const materials = {
  abbey: material('#282137', '#564355', '#907167', '#c3a580', '#ebcf97', '#ffb638'),
  basalt: material('#231925', '#412a37', '#805054', '#ae7664', '#d09569', '#ff5e1b'),
  root: material('#162733', '#25393c', '#515b43', '#839458', '#b7be75', '#b3ef6a'),
  ice: material('#192840', '#324c72', '#6482a5', '#8fc4d3', '#d2edfa', '#98ecff'),
};
function poly(color, ...points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}
function line(color, width, ...points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}
function box(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function stone(x, y, r, dark, light) {
  const d = hash2(x, y);
  poly(
    dark,
    [x - r, y + 7],
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r, y - 3],
    [x + r * 0.38, y + r * 0.22],
  );
  poly(
    light,
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r * 0.22, y - r * d * 0.59],
    [x - r * 0.33, y - r * 0.43],
  );
}
function lamp([x, y], tone) {
  poly(tone.ink, [x - 12, y + 1], [x - 4, y - 25], [x + 5, y - 25], [x + 11, y + 1]);
  box(tone.edge, x - 11, y - 21, 22, 6);
  box(tone.shade, x - 8, y - 33, 16, 12);
  poly(tone.ink, [x - 12, y - 33], [x, y - 51], [x + 12, y - 33]);
  box(tone.flame, x - 5, y - 33, 10, 10);
}
// Everything below is measured from the middle of the span: x along it, y across.
// A point on the ground, and one on the upper road (drop: so much below its surface), as they appear on the screen.
const ground = (span, x, y) => [x, y - terrainZ(span.cx + x, span.cy + y)];
const deck = (span, x, y, drop = 0) => {
  const [, foot] = ground(span, x, y);
  return [x, foot - riseAt(span, span.cx + x) + drop];
};

// The trodden road that passes below, and the shadow of the deck on it.
function lowerRoad(span) {
  const way = span.lane.map((p) => ground(span, p.x, p.y));
  ctx.lineCap = 'round';
  for (const [width, alpha] of [
    [76, '12'],
    [66, '24'],
    [55, '36'],
    [46, '40'],
  ])
    line('#ad9275' + alpha, width, ...way);
  for (const rut of [-11, 11]) {
    const track = span.lane.map((p) => ground(span, p.x - p.dy * rut, p.y + p.dx * rut));
    line('#53403730', 5, ...track);
    line('#f2ddae21', 1.5, ...track.map(([x, y]) => [x, y + 3]));
  }
  ctx.lineCap = 'butt';
}
// One face of the arch: thirteen bays of wall to either side, then the ring of 22 wedge stones. The far face lies in shade.
const BAYS = 13,
  WEDGES = 22;
function face(span, y, near, rough, tone) {
  const inner = span.half - 14,
    wall = span.len - inner - 26;
  for (const side of [-1, 1])
    for (let bay = 0; bay < BAYS; bay++) {
      const x0 = (inner + 26 + (bay * wall) / BAYS) * side,
        x1 = (inner + 26 + ((bay + 1) * wall) / BAYS) * side;
      poly(near ? tone.shade : tone.ink, deck(span, x0, y), deck(span, x1, y), ground(span, x1, y), ground(span, x0, y));
      if (!near) continue;
      const courses = Math.ceil((ground(span, x0, y)[1] - deck(span, x0, y)[1]) / 18),
        [middle, foot] = ground(span, (x0 + x1) / 2, y);
      for (let k = 0; k < courses; k++) {
        if (rough) {
          const dark = hash2(bay, k) < 0.6 ? tone.shade : tone.stone;
          stone(middle + side * 3, foot - 19 * k, 11 + hash2(k, bay) * 7, dark, tone.stone);
          continue;
        }
        const left = Math.min(x0, x1),
          width = Math.abs(x0 - x1);
        box((k + bay) % 3 === 2 ? tone.shade : tone.stone, left, foot - 18 * k - 17, width - 1, 16);
        box(tone.ink + '93', left, foot - 18 * k - 3, width, 3);
      }
    }
  // k: which joint of the ring, from right to left; out: how far outside the opening.
  const ring = (k, out) => {
    const a = (Math.PI * k) / WEDGES,
      x = Math.cos(a) * (inner + out);
    return [x, ground(span, x, y)[1] - Math.sin(a) * (span.rise - 38 + out)];
  };
  const fill = (color, k, out) => {
    const right = ring(k, out),
      left = ring(k + 1, out);
    poly(color, right, left, deck(span, left[0], y), deck(span, right[0], y));
  };
  for (let k = 0; k < WEDGES; k++) {
    fill(tone.ink, k, 0);
    fill(tone.shade, k, 20);
  }
  for (let k = 0; k < WEDGES; k++) {
    const wedge = [ring(k, 0), ring(k, 27), ring(k + 1, 27), ring(k + 1, 0)],
      keystone = k === 10 || k === 11;
    poly(keystone ? tone.edge : k % 2 ? tone.face : tone.stone, ...wedge);
    line(tone.ink, 1.8, wedge[0], wedge[1], wedge[2]);
    line(tone.edge, 2, wedge[1], wedge[2]);
  }
}
// The upper road in steps of about 35, five planks or slabs across, with a kerb along both edges.
function roadway(span, steps, rough, tone) {
  const side = span.h / 2,
    step = (2 * span.len) / steps,
    breadth = span.h / 5,
    at = (x, y, drop) => deck(span, x, y, drop);
  for (let i = 0; i < steps; i++) {
    const x0 = -span.len + i * step,
      x1 = x0 + step;
    poly(tone.shade, at(x0, -side, -5), at(x1, -side, -5), at(x1, side, 15), at(x0, side, 15));
    poly(tone.stone, at(x0, -side), at(x1, -side), at(x1, side), at(x0, side));
    for (let k = 0; k < 5; k++) {
      const y0 = -side + k * breadth,
        y1 = y0 + breadth,
        wear = hash2(k, i),
        joint = k % 2 === 0 ? x0 : (x0 + x1) / 2;
      poly(tone.face + (wear < 0.32 ? '99' : 'd6'), at(x0, y0 + 1), at(x1, y0 + 1), at(x1, y1), at(x0, y1));
      line(tone.shade + '65', 1.2, at(joint, y0), at(joint, y1));
      line(tone.edge + '56', 1.4, at(joint + 1.6, y0 + 1), at(joint + 1.6, y1));
      if (!rough && (k === 0 || k === 4)) {
        const inlay = k === 0 ? y1 - 6 : y0 + 5;
        line(tone.edge + 'c9', 3, at(x0, inlay), at(x1, inlay));
      }
      if (rough && wear < 0.12) line(tone.shade + '70', 1.3, at(joint, y0 + 6), at(joint + 8, y1 - 11), at(joint + 5, y1 - 5));
    }
    for (const y of [-side, side]) {
      poly(tone.stone, at(x0, y, -7), at(x1 - 1, y, -7), at(x1 - 1, y, 9), at(x0, y, 9));
      line(tone.edge, 4, at(x0, y, -7), at(x1, y, -7));
      if (rough && hash2(i, y) > 0.45) stone(...at(x0, y), 5 + hash2(y, i) * 8, tone.stone, tone.edge);
    }
  }
}
// Boulders along a natural arch, or bushes with a few flowers along the bough. The fullest stand at its middle.
function verge(span, steps, tone) {
  for (const y of [-span.h / 2, span.h / 2])
    for (let i = 0; i < steps; i++) {
      const along = -span.len + (i * 2 * span.len) / steps,
        [x, foot] = deck(span, along, y),
        size = (9 + hash2(i, 77) * 15) * (1 - (Math.abs(along) / span.len) ** 3);
      if (span.style === 'root') {
        for (const [k, color] of ['#152c2d', '#416442', '#7b9842'].entries()) {
          const r = size * (1 - k * 0.23);
          ctx.beginPath();
          ctx.fillStyle = color;
          ctx.ellipse(x, foot - k * 5, r * 1.23, r * 0.57, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (i % 3 === 0) stone(x, foot - 23, 7, '#ffb143', '#ffde68');
      } else {
        stone(x, foot + size * 0.11, size, tone.shade, tone.face);
        stone(x + size * 0.4, foot + 6, size * 0.78, tone.stone, tone.edge);
      }
    }
}
function turret([x, y], tone) {
  const top = y - 105;
  box(tone.ink, x - 28, top, 56, 105);
  for (let e = 0; e < 95; e += 15) box(e % 2 ? tone.stone : tone.face, x - 21, y - e - 13, 42, 13);
  box(tone.edge, x - 32, top - 6, 64, 11);
  poly('#26244c', [x - 38, top - 4], [x, top - 74], [x + 38, top - 4]);
  poly('#39728e', [x - 34, top - 8], [x, top - 74], [x + 5, top - 8]);
  stone(x, top - 72, 8, '#d18e3b', '#ffdc82');
  box('#39212d', x - 8, top + 22, 16, 38);
  box('#ffcd6b', x - 4, top + 26, 8, 29);
}
// The places where something hangs from the near edge of a natural span: [x, y, length].
function hangings(span) {
  const list = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 15; i++) {
      const [x, y] = deck(span, side * (span.half + 10 + (i * (span.len - span.half - 36)) / 14), span.h / 2);
      list.push([x, y, (0.25 + hash2(i, span.cx) * 0.75) * Math.min(52, riseAt(span, span.cx + x)), i]);
    }
  return list;
}
// Everything that stands still.
function masonry(span, { lamps, hanging, rough, tone }) {
  const side = span.h / 2,
    steps = 2 * Math.ceil(span.len / 35),
    step = (2 * span.len) / steps;
  lowerRoad(span);
  for (let i = 0; i < steps; i++) {
    const x0 = -span.len + i * step,
      x1 = x0 + step;
    poly('#10132958', ground(span, x0, -side), ground(span, x1, -side), ground(span, x1, side + 19), ground(span, x0, side + 19));
  }
  face(span, -side + 8, false, rough, tone);
  face(span, side, true, rough, tone);
  roadway(span, steps, rough, tone);
  if (rough) verge(span, steps, tone);
  else for (const end of [-1, 1]) turret(deck(span, end * (span.half + 65), -side), tone);
  for (const at of lamps) lamp(at, tone);
  for (const [x, y, length] of hanging) {
    if (span.style === 'ice') poly('#b7edffe6', [x - 6, y], [x + 6, y], [x - 2, y + length]);
    if (span.style === 'basalt') line('#fb6129', 3, [x, y + 9], [x + 3, y + length * 0.35], [x, y + length * 0.7]);
  }
  // The keystone's jewel.
  const [x, y] = deck(span, 0, side, 18);
  poly(tone.ink, [x - 14, y - 13], [x + 14, y - 13], [x + 11, y + 9], [x, y + 20], [x - 12, y + 9]);
  poly(tone.flame, [x, y - 9], [x + 6, y], [x, y + 13], [x - 6, y]);
}
// What drawSpan() needs about a span, worked out once: the ground under it never changes.
const plans = new Map();
function planOf(span) {
  let plan = plans.get(span.id);
  if (plan) return plan;
  let high = -Infinity,
    low = Infinity;
  for (let x = -span.len - 150; x <= span.len + 40; x += 38)
    for (let y = -212; y <= 212; y += 53) {
      const z = terrainZ(span.cx + x, span.cy + y);
      high = Math.max(high, z);
      low = Math.min(low, z);
    }
  const lamps = [];
  for (const end of [-1, 1])
    for (const y of [-span.h / 2, span.h / 2])
      for (const x of [end * span.half, end * (span.len - 38)]) lamps.push([...deck(span, x, y), x]);
  const rough = span.style !== 'abbey',
    top = high + Math.max(220, span.h / 2 + span.rise + 195); // the lower road, or the roofs of the turrets
  plan = {
    tone: materials[span.style],
    rough,
    lamps, // [x, y, what sets its flicker apart]
    hanging: rough ? hangings(span) : [],
    width: 2 * (span.len + 155), // the lower road begins 150 beyond the end
    top,
    height: top + 220 - low,
  };
  plans.set(span.id, plan);
  return plan;
}
function drawSpan(span) {
  const plan = planOf(span),
    t = state.time;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.translate(span.cx, span.cy);
  still(span.id, plan.width, plan.height, plan.top, () => {
    ctx.lineCap = 'butt';
    masonry(span, plan);
  });
  for (const [x, y, seed] of plan.lamps) orb(ctx, x, y - 29, 52 + 7 * Math.sin(t * 4 + seed), plan.tone.glow);
  if (span.style === 'root')
    for (const [x, y, length, i] of plan.hanging) {
      const sway = 3 * Math.sin(t * 1.4 + i);
      line('#304530', 3, [x, y], [x + sway, y + length]);
      for (let k = 0; k < 4; k++) stone(x + 0.26 * k * sway, y + k * 0.25 * length, 5, '#47713c', '#90a34a');
    }
  ctx.restore();
}
const above = []; // who walks on a span this frame: drawn after it
// add(y, paint, thing): the depth queue. heading: how much the actor goes along the span; offset: beside its middle.
export function onSpan(add, paint, actor, heading, offset) {
  const { x, y } = actor,
    span = spanAlong(x, y, heading, 64);
  if (!span) return add(y, paint, actor, groundLift(x, y));
  const share = Math.min(1, Math.max(0, (span.len + 64 - Math.abs(x - span.cx)) / 112)),
    foot = y + (span.cy + offset - y) * share;
  above.push({ foot, paint, actor, lift: y - foot + terrainZ(x, foot) + riseAt(span, x) });
}
export function drawSpans() {
  for (const span of spans) {
    if (span.cx + span.len < cam.x - 180 || span.cx - span.len > cam.x + W + 180) continue;
    if (span.cy < cam.y - 120 || span.cy > cam.y + H + 530) continue;
    ctx.save();
    // A span fades for a player who passes below it.
    if (!player.alt && player.surfaceId !== span.id && Math.abs(player.x - span.cx) < span.len) {
      const dy = player.y - span.cy,
        rise = riseAt(span, player.x);
      ctx.globalAlpha = 1 - 0.58 * Math.max(0, Math.min(1, rise / 45, (dy + rise + 105) / 56, (85 - dy) / 42));
    }
    drawSpan(span);
    ctx.restore();
  }
  above.sort((a, b) => a.foot - b.foot);
  for (const { paint, actor, lift } of above) {
    ctx.save();
    ctx.translate(0, -lift);
    paint(actor);
    ctx.restore();
  }
  above.length = 0;
}
