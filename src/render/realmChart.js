// Atlas silhouettes use the same tunnel widths and island contours as movement.
import { chartGalleries } from './galleries.js';
import { camps } from '../world/underlands.js';
import { basinOutline, citadel, wards, watch, ways, lava, pylonX, ramp, rampWidth } from '../world/citadel.js';
import { halls, hallEdge, chasms, tunnels, belfries, LAKE, noteColors } from '../world/caves.js';
import { islands, islandEdge, sailCourse, launchPad } from '../world/sky.js';
import { player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { picked } from '../world/resonance.js';

// The outline of an island or a hall: thirty points x, y around its middle. The sky alone has over four hundred.
const outlines = new WeakMap();
function outlineOf(q, edge) {
  let points = outlines.get(q);
  if (!points) {
    points = new Float32Array(60);
    for (let j = 0; j < 30; j++) {
      const a = (j * Math.PI) / 15,
        d = edge(q, a);
      points[2 * j] = d * Math.cos(a);
      points[2 * j + 1] = d * Math.sin(a);
    }
    outlines.set(q, points);
  }
  return points;
}
export function realmChart(g, w, h, X, Y, s, layer, names) {
  const deep = layer === 'deep',
    labels = [];
  g.save();
  g.fillStyle = deep ? '#170f28' : '#203954';
  g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  function path(points, color, width) {
    g.beginPath();
    g.strokeStyle = color;
    g.lineWidth = width;
    for (const [x, y] of points) g.lineTo(X(x), Y(y));
    g.stroke();
  }
  function stone(x, y, r, b, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(X(x), Y(y), r * s, b * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  function note(q, text, color, dy = -13) {
    if (names) labels.push({ x: X(q.x), y: Y(q.y), text, color, dy });
  }
  if (deep) {
    chartGalleries(g, w, h, X, Y, s);
    for (const t of tunnels) {
      if (X(t.box[0]) > w || X(t.box[2]) < 0 || Y(t.box[1]) > h || Y(t.box[3]) < 0) continue;
      path(t.line, '#947299', Math.max(3, 2 * t.half * s + 2));
      path(t.line, '#534a67', Math.max(2, 2 * t.half * s));
    }
  } else if (player.sailUntil) {
    g.setLineDash([7, 5]);
    path(
      [launchPad, ...sailCourse].map((q) => [q.x, q.y]),
      '#ffe592',
      2,
    );
    g.setLineDash([]);
    sailCourse.forEach((q, i) => {
      stone(q.x, q.y, 100, 100, i === player.sailLeg ? '#fff482' : '#838dad');
      note(q, String(i + 1), '#ffe097');
    });
  }
  const colors = {
    sanctum: '#f1ac5c',
    storm: '#8574b5',
    crystal: '#4faaca',
    meadow: '#6cab86',
    ruin: '#c4784a',
    entrance: '#927459',
    grotto: '#766389',
    vault: '#966644',
    lake: '#476d85',
  };
  for (const q of deep ? halls : islands) {
    const x = X(q.x),
      y = Y(q.y),
      r = q.r * s + 50;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    g.fillStyle = q.style ? '#936071' : colors[q.kind];
    g.strokeStyle = '#d4cdb899';
    g.lineWidth = 1;
    g.beginPath();
    const edge = outlineOf(q, deep ? hallEdge : islandEdge);
    for (let j = 0; j < 60; j += 2) g.lineTo(x + s * edge[j], y + s * edge[j + 1]);
    g.closePath();
    g.fill();
    g.stroke();
    if (q.kind === 'lake') stone(q.x, q.y, q.r * LAKE, (q.r * LAKE) / 1.25, '#2a9ab5');
    if ((deep && (s > 0.055 || q.style)) || q.kind === 'sanctum' || (!deep && s > 0.115))
      note(
        q,
        q.name ||
          {
            sanctum: 'Sanctum · Sky Relay',
            storm: 'Storm',
            crystal: 'Crystal',
            meadow: picked(q) ? 'Meadow' : 'Star Lily',
            ruin: 'Ruins',
          }[q.kind],
        q.style ? '#ffda9a' : '#fff0da',
        q.kind === 'sanctum' ? -Math.max(18, 120 * s + 15) : -15,
      );
  }
  if (deep) {
    const cx = X(citadel.x),
      cy = Y(citadel.y),
      reach = s * 3430;
    if (cx > -reach && cy > -reach && cx < w + reach && cy < h + reach) {
      const plan = basinOutline().map(([dx, dy]) => [citadel.x + dx, citadel.y + dy]);
      path(plan, '#cb8371', 2.6);
      g.fillStyle = '#50313e';
      g.fill();
      for (const o of lava) {
        g.fillStyle = '#eb6648';
        g.beginPath();
        g.ellipse(cx + s * o.x, cy + s * o.y, s * o.w, s * o.h, o.a, 0, Math.PI * 2);
        g.fill();
      }
      for (const line of ways)
        path(
          line.map(([x, y]) => [x + citadel.x, y + citadel.y]),
          '#c6a882',
          Math.max(0.65, 50 * s),
        );
      if (s > 0.052) {
        g.beginPath();
        for (const side of [-1, 1]) {
          for (const y of side < 0 ? [ramp.head, ramp.foot] : [ramp.foot, ramp.head])
            g.lineTo(cx + side * rampWidth(y) * s, cy + y * s);
        }
        g.closePath();
        g.fillStyle = '#3a2b40';
        g.fill();
        g.strokeStyle = '#d6ac7a';
        g.lineWidth = 1;
        g.stroke();
        for (const y of ramp.pylons) for (const d of [-1, 1]) stone(citadel.x + d * pylonX(y), citadel.y + y, 42, 42, '#de5832');
      }
      if (s > 0.052) for (const [x, y] of watch) stone(x + citadel.x, y + citadel.y, 50, 50, '#191627');
      const size = Math.max(9, Math.min(60, s * 490));
      g.save();
      g.translate(cx, cy);
      g.scale(size, size);
      g.beginPath();
      g.moveTo(-1, 0.23);
      for (const [x, y] of [
        [-1, -0.65],
        [-0.66, -0.31],
        [-0.46, -0.94],
        [-0.32, -0.56],
        [0, -1.42],
        [0.32, -0.56],
        [0.46, -0.94],
        [0.66, -0.31],
        [1, -0.65],
        [1, 0.23],
      ])
        g.lineTo(x, y);
      g.closePath();
      g.fillStyle = '#161327';
      g.fill();
      g.strokeStyle = '#ffb065';
      g.lineWidth = 1.3 / size;
      g.stroke();
      g.fillStyle = progress().blackwake ? '#96faff' : '#ffb065';
      g.fillRect(-0.11, -0.21, 0.22, 0.43);
      g.restore();
      note(citadel, citadel.name, '#ffc979', -Math.round(1.4 * size) - 7);
      for (const q of wards) {
        const done = progress().brands & q.bit;
        stone(q.x, q.y, Math.max(3 / s, 91), Math.max(3 / s, 91), done ? '#443b52' : q.colour);
        if (s > 0.039) note(q, q.name + (done ? ' ✓' : ''), done ? '#beb5bf' : q.colour);
      }
    }
    for (const q of camps) {
      stone(q.x, q.y, Math.max(4 / s, 92), Math.max(4 / s, 92), '#ffc267');
      note(q, q.name, '#ffdc96');
    }
    for (const q of chasms) stone(q.x, q.y, q.r, q.r, '#060c1d');
    for (const q of belfries)
      if (!q.play) stone(q.x, q.y, 53, 53, progress().resonators?.includes(q.note) ? '#625479' : noteColors[q.note]);
  }
  g.restore();
  // Labels must appear wholly or not at all at the edge of the discovery mask.
  return (known) => {
    g.save();
    g.font = 'bold 13px Georgia';
    g.lineWidth = 4;
    g.textAlign = 'center';
    g.strokeStyle = '#130e22';
    const placed = [];
    for (const v of labels)
      if (known(v.x, v.y)) {
        // Alternate sides of nearby bells at continent zoom.
        const half = g.measureText(v.text).width / 2 + 4;
        const clear = (y) => placed.every((t) => Math.abs(t.y - y) > 17 || Math.abs(t.x - v.x) > half + t.half);
        if (!clear(v.y + v.dy)) v.dy = 22;
        if (!clear(v.y + v.dy)) continue;
        placed.push({ x: v.x, y: v.y + v.dy, half });
        g.fillStyle = v.color;
        g.strokeText(v.text, v.x, v.y + v.dy);
        g.fillText(v.text, v.x, v.y + v.dy);
      }
    g.restore();
  };
}
