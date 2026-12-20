// Looks of class abilities: ground zones, minions, flashes, and the marks of stun and poison.
import { ultimates } from '../player/ultimates.js';
import {
  gravehand,
  wildfire,
  cleave,
  descent,
  rainArrow,
  shard as spire,
  tether,
  brambles,
  banner as warFlag,
} from './spellwork.js';
import { shadeArts } from './shadowArts.js';
import { contact, fallingStone, ultimateMark } from './castArt.js';
import { hash2 } from '../core/math.js';
import { project, supportAt, supportHeight } from '../core/projection.js';
import { frostNovaFx, minions, state, stormZones } from '../core/state.js';
import { glow } from './landscape.js';
import { ctx } from './canvas.js';
import { originPoly } from './players.js';
import { drawSummon } from './retinue.js';

function circle(x, y, r, stroke, width = 2, flat = 1) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * flat, 0, 0, 6.283);
  ctx.stroke();
}
// Only floor-bound elements conform to the slope. The tips of flames, blades
// and arrows move freely above their impact points.
const tau = Math.PI * 2;
function floorY(z, x, y) {
  const delta = (z.z || 0) - supportAt(z.x + x, z.y + y, z);
  // Keep an effect on the caster's level when its outline crosses a sheer drop.
  return y + (Math.abs(delta) > 12 + 0.46 * Math.hypot(x, y) ? 0 : delta);
}
// The ground beneath a persistent field is static. Keep only its latest outline
// and release the samples as soon as the corresponding network effect expires.
const soil = new WeakMap();
function perimeter(z, r, color, fill, width = 2, marks = true) {
  let cache = soil.get(z);
  if (!cache || cache.r !== r || cache.x !== z.x || cache.y !== z.y || cache.z !== z.z || cache.surfaceId !== z.surfaceId) {
    const points = cache?.points ?? new Float32Array(96);
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48;
      const x = Math.cos(a) * r;
      points[i * 2] = x;
      points[i * 2 + 1] = floorY(z, x, Math.sin(a) * r);
    }
    cache = { r, x: z.x, y: z.y, z: z.z, surfaceId: z.surfaceId, points };
    soil.set(z, cache);
  }
  const pts = cache.points;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 96; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  if (marks)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8 + z.age * 0.28;
      const f = (a / tau) * 48;
      const j = 2 * (Math.floor(f) % 48),
        k = (j + 2) % 96,
        u = f - Math.floor(f);
      const x = pts[j] + (pts[k] - pts[j]) * u;
      const y = pts[j + 1] + (pts[k + 1] - pts[j + 1]) * u;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      originPoly(
        [
          [-8, 0],
          [0, -4],
          [6, 0],
          [0, 4],
        ],
        '#24182d',
        color,
        1.6,
      );
      ctx.fillStyle = '#fff8d8';
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.restore();
    }
  ctx.restore();
}
function slam(f, k) {
  const r = f.radius * (1 - (1 - k) ** 5),
    surge = Math.sin(k * Math.PI);
  glow(0, 0, r * 1.12, '#ff952a', 0.32 * (1 - k));
  perimeter(f, r, '#e6752baf', '#ff952a1e', 10 * (1 - k) + 1, false);
  perimeter(f, r, '#ffe294', null, 3 * (1 - k) + 1, false);
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13 + (f.face || 0) + 0.13 * Math.sin(i * 3.4),
      dx = Math.cos(a),
      dy = Math.sin(a);
    const reach = r * (0.64 + 0.24 * hash2(i, 3));
    const px = dx * reach,
      py = floorY(f, px, dy * reach);
    ctx.beginPath();
    for (let j = 1; j <= 5; j++) {
      const offset = j === 5 ? 0 : hash2(i, j) * 19 - 9,
        x = (j * px) / 5 - dy * offset;
      ctx.lineTo(x, floorY(f, x, (j * dy * reach) / 5 + dx * offset));
    }
    ctx.strokeStyle = '#47182d';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = '#ffbc69';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    spire(ctx, px, py, (18 + hash2(i, 4) * 38) * surge, dx * surge * 14);
  }
}
const ZONE_ART = {
  quake(z) {
    for (let n = 1; n <= z.done; n++) {
      const x = z.dx * n * 64,
        y = floorY(z, x, z.dy * n * 64),
        age = Math.max(0, z.age - 0.06 - (n - 1) * 0.09),
        rise = Math.min(1, age * 9) * Math.max(0, 1 - age * 1.1);
      ctx.globalAlpha = Math.min(1, rise * 3, (z.duration - z.age) * 6);
      glow(x, y, z.radius, '#ff661b', 0.67);
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const h = z.radius * (0.47 + 0.43 * hash2(n, k)),
          a = (k * tau) / 12;
        ctx.lineTo(x + Math.cos(a) * h, y + Math.sin(a) * h * 0.48);
      }
      ctx.closePath();
      ctx.fillStyle = '#3c161ecc';
      ctx.fill();
      ctx.strokeStyle = '#d46631';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const px = x + (k - 2.5) * z.radius * 0.27,
          h = (24 + hash2(n, k) * 39) * rise;
        spire(ctx, px, y + (hash2(k, n) * 24 - 12) * rise, h, (hash2(k, n) - 0.5) * 21 * rise);
      }
    }
  },
  banner(z) {
    const t = state.time,
      fade = Math.min(1, (z.duration - z.age) * 2);
    ctx.globalAlpha = fade;
    perimeter(z, z.radius, '#ecb771', '#ff9c4a18', 1.85);
    warFlag(ctx, z, t);
  },
  graves(z) {
    const up = Math.min(1, z.age * 4) * Math.min(1, (z.duration - z.age) * 3);
    ctx.globalAlpha = up;
    perimeter(z, z.radius, '#83e9a1ad', '#0d1f1877');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996,
        r = z.radius * Math.sqrt((i + 0.5) / 11),
        x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r),
        sway = Math.sin(state.time * 6 + i) * 4;
      glow(x, y - 12, 28, '#2bfb9b', 0.26);
      circle(x, y, 13, '#69feac9a', 1.5, 0.38);
      ctx.save();
      ctx.translate(x, y);
      // The wrist breaks the surface first. Finger joints curl independently as each hand grabs.
      const emerge = Math.min(1, Math.max(0, (z.age - 0.17 * hash2(i, 12)) * 5));
      const grip = Math.pow(Math.max(0, Math.sin(state.time * 5.2 + i * 1.53)), 2);
      ctx.scale(i % 2 ? 1 : -1, (1 - (1 - emerge) ** 3) * Math.min(1, (z.duration - z.age) * 3) * (0.72 + 0.42 * hash2(4, i)));
      ctx.translate(0, 2 * grip);
      ctx.rotate(sway * 0.052);
      gravehand(ctx, state.time, i);
      ctx.restore();
    }
  },
  // Hallowed ground: a golden ring with runes that turn, light rising from the ground.
  consecrate(z) {
    const t = state.time,
      fade = Math.min(1, z.age * 4, (z.duration - z.age) * 2);
    ctx.globalAlpha = fade * 0.2;
    ctx.fillStyle = '#ffd86b';
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius, z.radius * 0.8, 0, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = fade;
    circle(0, 0, z.radius, '#ffe9a0', 3, 0.8);
    circle(0, 0, z.radius * 0.72, '#ffe9a088', 1.5, 0.8);
    for (let i = 0; i < 10; i++) {
      const a = t * 0.5 + (i * Math.PI) / 5;
      originPoly(
        [
          [Math.cos(a) * z.radius * 0.86 - 4, Math.sin(a) * z.radius * 0.69],
          [Math.cos(a) * z.radius * 0.86, Math.sin(a) * z.radius * 0.69 - 6],
          [Math.cos(a) * z.radius * 0.86 + 4, Math.sin(a) * z.radius * 0.69],
          [Math.cos(a) * z.radius * 0.86, Math.sin(a) * z.radius * 0.69 + 6],
        ],
        '#fff6c8',
        null,
      );
    }
    // Motes of light rising and fading.
    for (let i = 0; i < 14; i++) {
      const k = (t * 0.6 + hash2(i, 3)) % 1,
        a = hash2(i, 7) * 6.283,
        r = Math.sqrt(hash2(i, 9)) * z.radius * 0.9;
      ctx.globalAlpha = fade * (1 - k) * 0.8;
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(Math.cos(a) * r - 1.5, Math.sin(a) * r * 0.8 - k * 46, 3, 7);
    }
  },
  // Rain of Arrows: shafts streak down all over the circle and stick in the ground.
  arrows(z) {
    const t = z.age,
      fade = Math.min(1, (z.duration - z.age) * 3);
    ctx.globalAlpha = fade;
    perimeter(z, z.radius, '#cbf6dfbf', '#6bcae01a', 1.7);
    ctx.lineCap = 'round';
    for (let i = 0; i < 19; i++) {
      const flightTime = t * 2.2 - hash2(i, 1);
      if (flightTime < 0) continue;
      const cycle = flightTime % 1,
        a = hash2(i, Math.floor(flightTime)) * 6.283,
        r = Math.sqrt(hash2(i, 5)) * z.radius * 0.92,
        x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r);
      rainArrow(ctx, x, y, cycle, i);
    }
  },
  meteor(z) {
    if (!z.landed) {
      const k = Math.min(1, z.age / z.delay);
      ctx.fillStyle = '#ff7a2a2c';
      ctx.beginPath();
      ctx.arc(0, 0, z.radius * k, 0, 6.283);
      ctx.fill();
      perimeter(z, z.radius, '#ffb066', null, 3);
      const x = -260 * (1 - k * k),
        y = -560 * (1 - k * k);
      fallingStone(ctx, x, y, k, z.radius);
      return;
    }
    const heat = Math.min(1, z.duration - z.age);
    ctx.globalAlpha = heat;
    perimeter(z, z.radius * 0.75, '#ef744b97', '#2a0f0c66', 1.4, false);
    const blast = Math.max(0, (z.age - z.delay) * 3.2);
    if (blast < 1) {
      perimeter(z, z.radius * Math.sqrt(blast), '#fff6b4', null, 11 * (1 - blast) + 1, false);
      for (let j = 0; j < 15; j++) {
        const a = j * 2.4;
        const x = Math.cos(a) * z.radius * blast,
          y = Math.sin(a) * z.radius * blast - 60 * Math.sin(blast * Math.PI);
        originPoly(
          [
            [x - 6, y],
            [x, y - 8],
            [x + 7, y - 1],
            [x + 3, y + 5],
          ],
          '#903e2a',
          '#ffa542',
          1.6,
        );
      }
      ctx.globalAlpha = 0.58 * (1 - blast);
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(0, 0, z.radius * (0.35 + blast * 0.7), 0, 6.283);
      ctx.fill();
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996,
        r = z.radius * 0.7 * Math.sqrt((i + 0.5) / 16),
        f = 0.5 + 0.5 * Math.sin(state.time * 9 + i * 1.7),
        x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r);
      ctx.globalAlpha = heat;
      glow(x, y - 6, 26, '#f65813', 0.28 + 0.14 * f);
      wildfire(ctx, x, y, state.time, i, heat);
    }
  },
  smoke(z) {
    const fade = Math.min(1, z.age * 4) * Math.min(1, (z.duration - z.age) * 1.5);
    ctx.globalAlpha = fade;
    perimeter(z, z.radius, '#c181ffb9', '#1d0a398c');
    for (let i = 0; i < 15; i++) {
      const t = (z.age * 0.61 + i * 0.37) % 1,
        a = i * 2.4 + z.age * 0.39,
        r = z.radius * (0.27 + 0.62 * hash2(i, 2));
      const x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r);
      ctx.save();
      ctx.translate(x, y - 42 * t);
      ctx.globalAlpha = fade * Math.sin(t * Math.PI);
      const drift = Math.sin(t * 5 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(-31, 0);
      ctx.bezierCurveTo(12 + drift, 0, 2, -28, drift + 25, -32);
      ctx.bezierCurveTo(drift, -22, 34, 15, -31, 0);
      ctx.fillStyle = i % 3 ? '#45216a9c' : '#9a5cc6a2';
      ctx.fill();
      glow(drift + 20, -26, 13, '#cf66ff', 0.68);
      originPoly(
        [
          [drift + 22, -30],
          [drift + 20, -24],
          [drift + 18, -26],
        ],
        '#ffe8ff',
        null,
      );
      ctx.restore();
    }
  },
};
export function drawZones(visible) {
  for (const zone of stormZones) {
    const at = zone.z ? project(zone.x, zone.y, zone.z) : zone;
    // Include airborne parts even when the impact point lies below the screen.
    const lift = zone.style === 'arrows' ? 220 : zone.style === 'meteor' && !zone.landed ? 660 : 0;
    if (!visible(at.x, at.y - lift / 2, (zone.reach || zone.radius) + 60 + lift / 2)) continue;
    ctx.save();
    ctx.translate(at.x, at.y);
    ZONE_ART[zone.style]?.(zone);
    ctx.restore();
  }
}
// ---- Minions ----
export function drawMinions(visible) {
  for (const m of minions) {
    const z = supportHeight(m);
    const at = z ? project(m.x, m.y, z) : m;
    if (!visible(at.x, at.y, 55)) continue;
    if (m.kind === 'wolf' && m.hunt > 0) {
      ctx.save();
      ctx.translate(at.x, at.y + 6);
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 10);
      ctx.globalAlpha = Math.min(0.9, m.hunt);
      circle(0, 0, 22 + pulse * 3, '#cbff74', 1.6, 0.45);
      ctx.scale(Math.cos(m.face) < 0 ? -1 : 1, 1);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#eeffbf', '#b6ff77', '#7bd948'][i];
        ctx.fillRect(-27 - i * 4 + 6 * pulse, -6 - i * 5, 12 - i * 2, 1.6);
      }
      ctx.restore();
    }
    drawSummon(m, at);
  }
}
// ---- Flashes: frostNovaFx entries from flashFx() ----
export function drawAbilityFx(visible) {
  for (const f of frostNovaFx) {
    const at = f.z ? project(f.x, f.y, f.z) : f;
    if (!visible(at.x, at.y, f.radius + 60)) continue;
    const k = Math.min(1, f.age / f.duration),
      r = f.radius;
    ctx.save();
    ctx.translate(at.x, at.y);
    if (shadeArts[f.style]) {
      shadeArts[f.style](f, k);
      ctx.restore();
      continue;
    }
    ctx.globalAlpha = 1 - k;
    if (f.style === 'fork') {
      const dy = f.z || f.endZ ? project(f.x + f.dx, f.y + f.dy, f.endZ).y - at.y : f.dy;
      ctx.lineJoin = 'round';
      const key = f.color;
      if (key === ultimates.ranger[3] || key === ultimates.mage[3]) {
        descent(ctx, f.dx, dy, k, key === ultimates.ranger[3]);
      } else if (key === ultimates.necromancer[3]) {
        ctx.translate(0, -15);
        tether(ctx, f.dx, dy, k, '#56d79e', '#eaffdb', true, -0.17);
      } else if (key === ultimates.warrior[3]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let n = 1; n < 10; n++) {
          const split = (hash2(n, Math.floor(f.dx)) - 0.5) * 21;
          ctx.lineTo((f.dx * n) / 10 + split, (dy * n) / 10 - split);
        }
        ctx.lineTo(f.dx, dy);
        ctx.strokeStyle = '#311522';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = '#ffd47a';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        const blood = key === '#fc295b' || key === '#ff3669';
        const shadow = key === '#cd76ff' || key === ultimates.shadowstalker[3];
        ctx.translate(0, -20);
        tether(
          ctx,
          f.dx,
          dy + 8,
          k,
          shadow ? '#955bd4' : key,
          blood ? '#ffbd98' : '#e9fbff',
          false,
          shadow ? 0.135 : blood ? -0.09 : 0.028,
        );
      }
    } else if (f.style === 'crest') {
      const rad = r * (1 - Math.pow(1 - k, 4));
      const briar = f.color === '#dde98a' && f.arms === 13;
      if (briar) brambles(ctx, f, k, floorY);
      const unique = briar || ((f.arms === 16 || f.arms === 12) && ultimateMark(ctx, f, k, rad));
      if (unique) perimeter(f, rad, f.color, null, 1.2 + 1.5 * (1 - k), false);
      else circle(0, 0, rad, f.color, 3);
      // Multiple volleys can overlap. One clean perimeter keeps each one legible.
      if (unique) {
        ctx.restore();
        continue;
      }
      circle(0, 0, rad * 0.82, '#fff8cb', 2);
      ctx.rotate(k * 1.5);
      ctx.lineJoin = 'round';
      for (let i = 0; i < f.arms; i++) {
        ctx.rotate(6.283 / f.arms);
        ctx.beginPath();
        ctx.moveTo(-8, -rad * 0.84);
        ctx.lineTo(0, -rad - 16);
        ctx.lineTo(8, -rad * 0.84);
        ctx.lineTo(0, -rad * 0.6);
        ctx.closePath();
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.strokeStyle = '#fff8d1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else if (f.style === 'cleave' && f.finisher) {
      slam(f, k);
      if (f.riposte) {
        ctx.save();
        ctx.rotate(f.face - k * 0.44);
        ctx.globalAlpha *= 1 - k;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          const span = f.radius * (0.78 + 0.38 * k);
          originPoly(
            [
              [0, 0],
              [span * 0.53, -10],
              [span, 0],
              [span * 0.53, 10],
            ],
            '#ffeaa4',
            '#fffadb',
            2,
          );
          originPoly(
            [
              [0, 0],
              [span * 0.53, 10],
              [span, 0],
            ],
            '#ff9d27',
            null,
          );
        }
        ctx.restore();
      }
    } else if (f.style === 'cleave') {
      cleave(ctx, f, k);
    } else if (f.style === 'charge') {
      const dx = r * Math.cos(f.face),
        dy = floorY(f, dx, r * Math.sin(f.face));
      ctx.rotate(Math.atan2(dy, dx));
      const run = Math.hypot(dx, dy);
      for (let i = -2; i <= 2; i++) {
        const back = run * (k * 0.62 + 0.062 * Math.abs(i));
        originPoly(
          [
            [back, i * 14],
            [run, i * 6 - 4],
            [run, i * 6 + 4],
          ],
          i % 2 ? '#ff8a31bc' : '#ffeec1ac',
          null,
        );
      }
      ctx.translate(run, 0);
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-34, d * (26 + k * 44));
        ctx.quadraticCurveTo(36, d * 18, 12, 0);
        ctx.strokeStyle = '#fff4ce';
        ctx.lineWidth = 4 * (1 - k) + 1;
        ctx.stroke();
      }
    } else if (f.style === 'harvest') {
      ctx.save();
      ctx.translate(0, -19);
      for (const [x, ty, tz] of f.to) {
        const y = ty + (f.z || 0) - (tz ?? supportAt(x, ty, f));
        const side = x < f.x ? 1 : -1;
        tether(ctx, x - f.x, y - f.y + 9, k, '#59d5ae', '#e8ffcf', true, side * 0.21);
      }
      ctx.restore();
      circle(0, 0, r * (1 - k), '#83e9a1', 2);
    } else if (f.style === 'frost') {
      const reach = r * (0.25 + 0.75 * Math.sqrt(k));
      perimeter(f, reach, '#d9f7ff', '#8cccff37', 4, false);
      for (let j = 0; j < 22; j++) {
        const a = (tau * j) / 22,
          x = Math.cos(a) * reach * 0.85,
          y = floorY(f, x, Math.sin(a) * reach * 0.85);
        const lift = Math.sin(Math.PI * Math.sqrt(k));
        spire(ctx, x, y, (18 + hash2(j, 3) * 44) * lift, Math.cos(a) * lift * 22, true);
      }
    } else {
      const color = f.holy ? '#fff0a8' : { arcane: '#8fdcff', raise: '#83e9a1', shout: '#ffd08a' }[f.style] || '#ffffff';
      circle(0, 0, r * (0.3 + 0.7 * k), color, 5 * (1 - k) + 1);
      circle(0, 0, r * k * 0.7, color + '88', 2);
      if (['raise', 'arcane', 'shout'].includes(f.style)) {
        const arcane = f.style === 'arcane',
          shout = f.style === 'shout';
        const reach = r * (0.3 + 0.7 * k);
        for (let i = 0; i < 10; i++) {
          const angle = (tau * i) / 10 + (arcane ? k * 2 : 0);
          const x = Math.cos(angle) * reach,
            y = Math.sin(angle) * reach;
          ctx.save();
          ctx.translate(x, y);
          if (arcane) {
            ctx.rotate(angle + k * 4);
            glow(0, 0, 25, '#84e2ff', 0.7);
            originPoly(
              [
                [-10, 0],
                [0, -6],
                [10, 0],
                [0, 6],
              ],
              '#7073f2',
              '#e2ffff',
              2,
            );
          } else if (shout) {
            ctx.rotate(angle);
            originPoly(
              [
                [-12, -8],
                [4, 0],
                [-12, 8],
                [-4, 0],
              ],
              '#ffbe50',
              '#ffe4a8',
              1,
            );
          } else {
            const h = k * 72;
            glow(0, -h, 21, '#45ffba', 0.84);
            originPoly(
              [
                [-6, -h],
                [0, -h - 12],
                [6, -h],
                [0, 6],
              ],
              '#87ffb69c',
              '#dcfff2',
              1,
            );
          }
          ctx.restore();
        }
      }
      if (f.holy) {
        // Holy Light: a pillar of light and rays falling on the caster.
        ctx.globalAlpha = (1 - k) * 0.55;
        const beam = ctx.createLinearGradient(0, -220, 0, 0);
        beam.addColorStop(0, '#fff7d000');
        beam.addColorStop(1, '#fff7d0');
        ctx.fillStyle = beam;
        ctx.fillRect(-22 * (1 - k * 0.5), -220, 44 * (1 - k * 0.5), 220);
      }
    }
    ctx.restore();
  }
}
// Stars over stunned foes, green drops on poisoned ones.
export function drawAfflictions(e) {
  contact(ctx, e);
  const t = state.time,
    r = e.r || 18;
  if (e.stun > 0) {
    ctx.fillStyle = '#ffe48a';
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2.094;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * r * 0.8, e.y - r - 16 + Math.sin(a) * 4, 2.6, 0, 6.283);
      ctx.fill();
    }
  }
  if (e.poison) {
    ctx.fillStyle = '#8fe36a';
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.9 + i * 0.25) % 1;
      ctx.beginPath();
      ctx.arc(e.x + (i - 1.5) * r * 0.5, e.y - k * r * 1.6, 2.4 * (1 - k) + 0.6, 0, 6.283);
      ctx.fill();
    }
  }
}
