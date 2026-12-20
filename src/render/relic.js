// Shared articulated models for the Black Altar and Pale Exile. Coordinates are local to each pair of feet.
import { reliquary } from './reliquary.js';
import { graveCaller } from './graveCaller.js';
import { nullSovereign } from './nullSovereign.js';
import { revenant } from './ossuary.js';
const rigs = { necromancer: graveCaller, null: nullSovereign, revenant };
export function drawRelic(g, kind, pose = {}) {
  const p = {
    time: 0,
    face: kind === 'null' ? 2.07 : 0.9,
    elev: 0.23,
    phase: kind === 'null' ? 1 : 0,
    run: 0,
    attack: -1,
    slot: 0,
    guard: 0,
    hit: 0,
    down: 0,
    grasp: 0,
    charge: 0,
    hole: 0,
    pulse: 0,
    close: 0,
    fracture: 0,
    ...pose,
  };
  const m = reliquary(g, p);
  const out = rigs[kind](m, p),
    points = {};
  for (const [k, a] of Object.entries(out || {})) if (a && a.length >= 3) points[k] = m.project(a);
  if (kind === 'null' && points.core) {
    const drive = Math.min(1, 0.18 + 0.45 * p.charge + 0.72 * p.fracture + 0.45 * p.hole);
    const phase = p.phase;
    p.light = [...points.core, drive, phase === 3 ? 0.98 : 0.29, 0.36, phase === 3 ? 0.15 : 1];
  } else if (points.palm && p.attack > 0) {
    const moment = p.slot ? 0.46 : 0.3;
    p.light = [...points.palm, Math.max(0, 1 - Math.abs(p.attack - moment) * 3.7), 0.27, 1, 0.71];
  }
  m.finish();
  if (kind === 'null' && points.core) singularity(g, points.core, p);
  return points;
}

// Light from the far side of the debris disc bends around the silhouette.
// The phase changes the hue and inclination. At campaign scale use four broad filaments.
function singularity(g, center, p) {
  const { phase, time: t, charge, pulse, fracture, down } = p;
  const r = 8.8 * (1 - 0.2 * charge + 0.14 * pulse + 0.12 * fracture + 0.04 * (phase - 1));
  const q = g.getTransform(),
    n = Math.hypot(q.a, q.b) > 2 ? 15 : 5;
  const hot = phase === 1 ? '#dde5cf' : phase === 2 ? '#ffdb98' : '#ffd2aa';
  const mid = phase === 1 ? '#669987' : phase === 2 ? '#c49153' : '#be4e29';
  g.save();
  g.translate(center[0], center[1]);
  g.rotate(-0.23 + 0.12 * Math.sin(t * 1.13) + down * 1.3);
  g.scale(r, r);
  const visibility = g.globalAlpha;
  const amp = 0.67 + Math.min(0.33, 0.4 * (charge + fracture + pulse + down));
  const fog = g.createRadialGradient(0, 0, 0.36, 0, 0, 1);
  fog.addColorStop(0, '#040509');
  fog.addColorStop(0.52, '#07090f');
  fog.addColorStop(0.91, mid + '66');
  fog.addColorStop(1, '#080a10');
  g.fillStyle = fog;
  g.beginPath();
  g.arc(0, 0, 0.987, 0, 2 * Math.PI);
  g.fill();
  const spin = t * (1.49 + phase * 0.36 + 3 * down);
  for (let i = 0; i < n; i++) {
    const a = i * 0.8 + spin,
      h = (i / n - 0.5) * 0.21 + 0.023 * Math.sin(a * 3);
    const w = 1.2 + 0.42 * Math.sin(i * 8.69) ** 2 + 0.12 * pulse;
    g.globalAlpha = visibility * amp * (0.22 + 0.2 * Math.sin(a + i * 4) + 0.12 * (i % 4 === 0));
    g.lineWidth = n === 5 ? 0.077 : 0.022 + 0.021 * (i % 2);
    g.strokeStyle = i % 4 === 0 ? hot : mid;
    g.beginPath();
    g.moveTo(-w, h);
    g.bezierCurveTo(-0.76, h + 0.02, -0.9, -0.72 + h, -0.19, -0.85 + h);
    g.bezierCurveTo(0.69, -1.01 + h, 0.74, h - 0.09, w, h - 0.04);
    g.bezierCurveTo(0.86, h + 0.32, -0.65, h + 0.34, -w, h);
    g.stroke();
    if (i % 2) {
      g.beginPath();
      g.ellipse(0, 0, 0.85 + 0.009 * i, 0.84 + 0.009 * i, 0, -a, -a + 0.8);
      g.stroke();
    }
  }
  g.restore();
}
