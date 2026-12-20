// Shared animated render entry point for the campaign and the duelling ground.
import { carve, lerp } from './carve.js';
import { reliquary } from './reliquary.js';
import { wardrobe } from './lineage.js';
import { heroMesh, blade } from './forgedHeroes.js';
import { gloamWolf } from './gloamWolf.js';
import { tailFire, sparks } from './foxFire.js';
import { woodWolf } from './woodWolf.js';
const sat = (n) => Math.min(1, Math.max(0, n));
function light(g, x, y, size, c, alpha) {
  const color = g.createRadialGradient(x, y, 0, x, y, size);
  color.addColorStop(0, c);
  color.addColorStop(0.16, c + 'b5');
  color.addColorStop(1, c + '00');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.globalAlpha *= sat(alpha) * 0.47;
  g.fillStyle = color;
  g.fillRect(x - size, y - size, 2 * size, 2 * size);
  g.restore();
}
function ribbon(g, m, p) {
  const a = p.attack;
  if (a < 0.093 || a > 0.365 || p.guard > 0.6) return;
  const strength = sat((a - 0.093) * 14) * sat((0.365 - a) * 10);
  const path = [];
  for (let j = 0; j <= 18; j++) {
    const u = j / 18,
      age = Math.max(0.078, Math.min(0.268, a) - (1 - u) * (p.heavy ? 0.172 : 0.124));
    const { tip, hand } = blade({ ...p, attack: age, time: p.time + age - a });
    path.push({ a: m.project(tip), b: m.project(hand), u });
  }
  g.save();
  g.globalCompositeOperation = 'screen';
  for (const [thick, c, alpha] of [
    [0.82, '#174388', 0.36],
    [0.41, '#148fd7', 0.48],
    [0.09, '#a2e7ff', 0.87],
  ]) {
    g.beginPath();
    for (const { a } of path) g.lineTo(a[0], a[1]);
    for (let i = path.length - 1; i >= 0; i--) {
      const { a, b, u } = path[i],
        r = lerp(a, b, thick * u);
      g.lineTo(r[0], r[1]);
    }
    g.closePath();
    g.fillStyle = c;
    g.save();
    g.globalAlpha *= strength * alpha;
    g.fill();
    g.restore();
  }
  // Lightning breaks over the leading edge of the wave.
  g.strokeStyle = '#c7ffff';
  g.globalAlpha *= strength * 0.86;
  g.lineWidth = p.heavy ? 0.58 : 0.33;
  g.beginPath();
  for (const { a, b, u } of path) {
    const v = 0.17 * u + 0.11 * Math.sin(u * 51 + p.time * 45);
    const [x, y] = lerp(a, b, v);
    g.lineTo(x, y);
  }
  g.stroke();
  g.restore();
  const [x, y] = path[18].a;
  light(g, x, y, p.heavy ? 17 : 10, '#26daff', strength);
}
export function drawFighter(g, kind, pose = {}) {
  const p = {
    time: 0,
    face: 0,
    phase: 0,
    run: 0,
    attack: -1,
    heavy: false,
    guard: 0,
    hit: 0,
    wind: 0,
    snap: 0,
    down: 0,
    ...pose,
  };
  const m = p.hero ? wardrobe(reliquary(g, p), p) : carve(g, p.face, p.elev ?? 0.34, p.detail);
  const points = kind === 'wolf' ? gloamWolf(m, p) : kind === 'woodWolf' ? woodWolf(m, p) : heroMesh(m, kind, p);
  if (kind === 'warrior' && !['brace', 'rally', 'rush'].includes(p.cast)) {
    if (p.capture && p.attack > 0.09 && p.attack < 0.38) pose.baseFX = (pen) => ribbon(pen, m, p);
    else if (!p.capture) ribbon(g, m, p);
  }
  if (p.hero) {
    // Material lighting follows the bowstring at release, the edge at contact or the shield under guard.
    const archer = kind === 'ranger';
    const f =
      archer && !['whistle', 'brace'].includes(p.cast)
        ? p.attack * (p.cast === 'salvo' ? (p.slot === 7 ? 0.62 : 0.82) : 1)
        : p.attack;
    const force = Math.max(p.guard * 0.62, 1 - Math.abs((archer ? 0.12 : 0.17) - f) * 7.3);
    const focus = archer ? points.grip : p.guard > 0 ? [17, -7, 37] : points.hub;
    if (force > 0)
      p.light = [...m.project(focus), ...(archer ? [0.51 * force, 0.41, 0.96, 0.71] : [0.76 * force, 0.18, 0.57, 1])];
  }
  const hot = kind === 'wolf' && p.down < 0.98;
  if (hot) sparks(g, m, points, p);
  m.finish(p.hit, hot ? (buf, rect) => tailFire(buf, points, p, rect) : null, p.ground);
  if (kind === 'wolf' || kind === 'woodWolf' || p.capture) return;
  if (kind === 'ranger' && p.attack >= 0 && p.attack < 0.31) {
    const [x, y] = m.project(points.grip),
      v = 1 - Math.abs(0.12 - p.attack) * 6;
    light(g, x, y, 11, p.hero ? '#71d9ac' : '#a572fb', v * (p.hero ? 0.46 : 0.86));
    const spread = Math.max(0, p.attack - 0.12) * 130;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      light(g, x + Math.cos(a) * spread, y + Math.sin(a) * spread, 2.4, '#73eaff', v);
    }
  }
  if (kind === 'warrior' && p.guard > 0) {
    const [x, y] = m.project([19, -4, 39]);
    light(g, x, y, 12, '#65ecff', p.guard * 0.79);
  }
  return (
    points &&
    Object.fromEntries(
      Object.entries(points)
        .filter(([k, v]) => v)
        .map(([k, v]) => [k, m.project(v)]),
    )
  );
}
