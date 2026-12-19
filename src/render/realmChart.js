// Atlas silhouettes use the same tunnel widths and island contours as movement.
import { halls, hallEdge, chasms, tunnels, belfries, LAKE, noteColors } from '../world/caves.js';
import { islands, islandEdge, sailCourse, launchPad } from '../world/sky.js';
import { player } from '../core/state.js';
import { progress } from '../player/progress.js';
import { picked } from '../world/resonance.js';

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
    for (let j = 0; j < 30; j++) {
      const a = (j * Math.PI) / 15,
        d = s * (deep ? hallEdge(q, a) : islandEdge(q, a));
      g.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
    }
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
        -15,
      );
  }
  if (deep) {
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
