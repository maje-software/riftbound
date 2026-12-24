// Animated magic ropes at the rim and the exposed tops of basalt piers.
import { shelfArt } from './riftGardens.js';
import { rimMagic } from './spiritRope.js';
import { prettyKey } from '../ui/bindings.js';
import { terrainZ } from '../world/elevation.js';
import { gem, plane, spot, stroke, tint } from './travertine.js';
import { light } from './gradients.js';
import { player, state } from '../core/state.js';

const dark = '#171329',
  gold = '#efb868',
  mint = '#77fff0';
function island(g, p, i) {
  const y = p.y - terrainZ(p.x, p.y),
    r = p.r;
  g.save();
  g.translate(p.x, y);
  const tone = i % 2 ? '#807996' : '#9186a0';
  const ring = Array.from({ length: 9 }, (_, k) => {
    const a = (k * 2 * Math.PI) / 9 + i;
    return [Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04];
  });
  if (!p.shore) {
    const shade = tint(g, 0, 19, 0, 151, '#463352', '#240f32', '#0c0b2100');
    for (let k = 0; k < 9; k++) {
      const [a, b] = ring[k],
        [c, d] = ring[(k + 1) % 9];
      if (a < c) continue;
      plane(g, shade, a, b, c, d, c * 0.66, d + 119, a * 0.62, b + 126);
      plane(g, k % 2 ? '#150e2d8a' : '#8e739833', a, b, c, d, (a + c) * 0.33, d + 83);
      stroke(g, 2, '#110f29', a, b, a * 0.84, b + 53);
      if (k % 2) gem(g, a * 0.79, b + 24, 3, 11, mint);
    }
  } else spot(g, 0, 10, r + 12, r, '#18112a7a');
  plane(g, dark, ...ring.flat());
  plane(g, '#4c3859', ...ring.flatMap(([x, v]) => [x * 0.94, v * 0.94]));
  plane(g, tone, ...ring.flatMap(([x, v]) => [x * 0.92, v * 0.91 - 3]));
  for (let k = 0; k < 9; k++) {
    const [a, b] = ring[k],
      [c, d] = ring[(k + 1) % 9];
    stroke(g, 2.4, b < 8 ? '#fce2b4' : '#41304d', a * 0.94, b * 0.94 - 2, c * 0.94, d * 0.94 - 2);
    if (k % 3 === 0) plane(g, '#4d415d', a * 0.93, b * 0.92, a * 0.57, b * 0.47, c * 0.82, d * 0.94);
  }
  for (let j = 0; j < 3; j++) gem(g, 0, -2, 20 - 7 * j, 27 - 9 * j, [dark, gold, '#224049'][j]);
  gem(g, 0, -2, 7, 11, mint);
  for (const s of [-1, 1]) stroke(g, 3, mint, -7, s * 29, 0, s * 35, 7, s * 29);
  g.restore();
}
export function paintPlatforms(g, c) {
  shelfArt(g, c);
  if (c.steps) c.steps.forEach((p, i) => island(g, p, i));
}
export function launchLights(g, c) {
  const m = c.launch,
    t = state.time;
  if (!m) return;
  const x = m.x,
    y = m.y - terrainZ(x, m.y),
    top = m.target.y - terrainZ(x, m.target.y);
  const active = player.ropeRide === m.name;
  rimMagic(g, m, y, top, t, active);
  if (active) return;
  g.textAlign = 'center';
  g.font = 'bold 14px Georgia';
  g.strokeStyle = '#150d25';
  g.fillStyle = '#fff2bb';
  g.lineWidth = 4;
  const near = Math.abs(player.x - m.x) < 51 && Math.abs(player.y - m.y) < 60;
  const label = near ? prettyKey(' ').toUpperCase() + '  ·  MAGIC ROPE' : '↓  UNDERROADS';
  if (!player.jumpT) {
    g.strokeText(label, x, y + 56);
    g.fillText(label, x, y + 56);
  }
  if (c.steps)
    for (const [i, p] of c.steps.entries()) light(g, p.x, p.y - terrainZ(p.x, p.y), 34 + 10 * Math.sin(t * 3 + i), '#54ffef77');
}
