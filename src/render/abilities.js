// Looks of class abilities: ground zones, minions, flashes, and the marks of stun and poison.
import { shadeArts } from './shadowArts.js';
import { contact, fallingStone, ultimateMark } from './castArt.js';
import { hash2 } from '../core/math.js';
import { project, supportAt, supportHeight } from '../core/projection.js';
import { frostNovaFx, minions, state, stormZones } from '../core/state.js';
import { glow } from './landscape.js';
import { ctx } from './canvas.js';
import { originPoly } from './players.js';
import { drawCompanionWolf } from './wildlings.js';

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
function perimeter(z, r, color, fill, width = 2, marks = true) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48,
      x = Math.cos(a) * r;
    ctx.lineTo(x, floorY(z, x, Math.sin(a) * r));
  }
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
      const a = (tau * i) / 8 + z.age * 0.28,
        x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r);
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
function spire(x, y, h, skew, ice = false) {
  const dark = ice ? '#3455a6' : '#301b28',
    middle = ice ? '#55c6f5' : '#a94324',
    rim = ice ? '#d8ffff' : '#ffbe5c';
  const half = Math.min(11, h * 0.44),
    tip = [x + skew, y - h],
    foot = [x + half, y + 3];
  originPoly([[x - half, y + 3], [x - half * 0.7, y - h * 0.62], tip, [x + half * 0.9, y - h * 0.51], foot], dark, rim, 1.5);
  originPoly([[x - half, y + 2], [x - half * 0.7, y - h * 0.62], tip, [x + 2, y - 5]], middle, null);
  originPoly([[x - half * 0.7, y - h * 0.62], tip, [x + 2, y - h * 0.4]], rim, null);
}
function slam(f, k) {
  const r = f.radius * (1 - (1 - k) ** 5),
    surge = Math.sin(k * Math.PI);
  glow(0, 0, r * 1.24, '#ff952a', 0.8 * (1 - k));
  perimeter(f, r, '#ff6720', '#ff952a29', 17 * (1 - k) + 1, false);
  perimeter(f, r, '#fff7c2', null, 6 * (1 - k) + 1, false);
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13 + (f.face || 0),
      dx = Math.cos(a),
      dy = Math.sin(a);
    const px = dx * r * 0.79,
      py = floorY(f, px, dy * r * 0.79);
    ctx.beginPath();
    for (let j = 1; j <= 5; j++) {
      const offset = j % 2 === 0 ? Math.sin(i + j * 6) * 12 : 0,
        x = (j * px) / 5 - dy * offset;
      ctx.lineTo(x, floorY(f, x, (j * dy * r * 0.79) / 5 + dx * offset));
    }
    ctx.strokeStyle = '#47182d';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#ffd679';
    ctx.lineWidth = 2;
    ctx.stroke();
    spire(px, py, (18 + hash2(i, 4) * 38) * surge, dx * surge * 14);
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
        spire(px, y + (hash2(k, n) * 24 - 12) * rise, h, (hash2(k, n) - 0.5) * 21 * rise);
      }
    }
  },
  banner(z) {
    const t = state.time,
      fade = Math.min(1, (z.duration - z.age) * 2);
    ctx.globalAlpha = fade;
    perimeter(z, z.radius, '#ffbe7a', '#ff9c4a22', 2.5);
    perimeter(z, z.radius * ((t * 0.7) % 1), '#ffbe7a66', null, 2, false);
    ctx.fillStyle = '#4d3524';
    ctx.fillRect(-3, -92, 6, 98);
    const wave = (k) => Math.sin(t * 4 + k) * 4;
    originPoly(
      [
        [3, -90],
        [48, -84 + wave(0)],
        [38, -66 + wave(1)],
        [50, -48 + wave(2)],
        [3, -44],
      ],
      '#b1282f',
      '#ffd28c',
      2,
    );
    originPoly(
      [
        [-6, -92],
        [0, -109],
        [6, -92],
        [0, -85],
      ],
      '#ffc360',
      '#603323',
      2,
    );
    ctx.translate(21, -65 + wave(1) * 0.5);
    originPoly(
      [
        [-14, -11],
        [-5, -6],
        [0, -15],
        [5, -6],
        [14, -11],
        [8, 4],
        [0, 13],
        [-8, 4],
      ],
      '#ffc65d',
      '#71201f',
      2,
    );
    originPoly(
      [
        [-6, -4],
        [0, 1],
        [6, -4],
        [0, 8],
      ],
      '#9c2930',
      null,
    );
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
      glow(x, y - 12, 32, '#2bfb9b', 0.5);
      circle(x, y, 13, '#69feac9a', 1.5, 0.38);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(i % 2 ? 1 : -1, up * (0.72 + 0.42 * hash2(4, i)));
      ctx.rotate(sway * 0.052);
      ctx.lineJoin = ctx.lineCap = 'round';
      const bone = '#ebedd3',
        ink = '#12342d';
      originPoly(
        [
          [-5, 1],
          [-2, -16],
          [-5, -19],
          [4, -18],
          [2, -15],
          [4, 1],
        ],
        bone,
        ink,
        1.8,
      );
      originPoly(
        [
          [-3, -17],
          [-7, -25],
          [-5, -29],
          [7, -28],
          [5, -18],
        ],
        '#c3d9bb',
        ink,
        1.5,
      );
      ctx.beginPath();
      ctx.moveTo(-5, -21);
      ctx.lineTo(-11, -26);
      ctx.lineTo(-10, -31);
      for (let j = 0; j < 4; j++) {
        const x = j * 4 - 5;
        const y = -35 + Math.abs(j - 1) * 2 + sway * 0.4;
        ctx.moveTo(x, -25);
        ctx.lineTo(x * 1.47, y);
        ctx.lineTo(x * 1.37 + 2, y - 4);
        ctx.lineTo(x * 1.37 + 4, y - 2 + sway * 0.46);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = bone;
      ctx.stroke();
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
    perimeter(z, z.radius, '#d8f29acc', '#a0e04c20');
    ctx.lineCap = 'round';
    for (let i = 0; i < 28; i++) {
      const flightTime = t * 2.2 - hash2(i, 1);
      if (flightTime < 0) continue;
      const cycle = flightTime % 1,
        a = hash2(i, Math.floor(flightTime)) * 6.283,
        r = Math.sqrt(hash2(i, 5)) * z.radius * 0.92,
        x = Math.cos(a) * r,
        y = floorY(z, x, Math.sin(a) * r);
      if (cycle < 0.35) {
        // falling
        const h = (1 - (cycle / 0.35) ** 1.55) * 160;
        const px = x - h * 0.25,
          py = y - h;
        originPoly(
          [
            [px - 2, py],
            [px - 17, py - 74],
            [px + 2, py],
          ],
          '#cbff828c',
          null,
        );
        glow(px, py, 14, '#d6ff6d', 0.65);
        ctx.strokeStyle = '#252232';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 7, py - 30);
        ctx.stroke();
        originPoly(
          [
            [px + 2, py + 3],
            [px - 7, py - 5],
            [px + 2, py - 7],
          ],
          '#fffbe3',
          '#292525',
          1,
        );
        ctx.strokeStyle = '#fff8e0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - h * 0.25 - 7, y - h - 30);
        ctx.lineTo(x - h * 0.25, y - h);
        ctx.stroke();
      } else {
        const settle = Math.max(0, 1 - (cycle - 0.35) * 4);
        if (settle) circle(x, y, 13 * (1 - settle) + 2, '#eff9bd', 2 * settle, 0.45);
        // stuck in the ground
        ctx.strokeStyle = '#3a2614';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 7, y - 22);
        ctx.stroke();
        ctx.strokeStyle = '#c08a4c';
        ctx.lineWidth = 2;
        ctx.stroke();
        originPoly(
          [
            [x - 6, y - 19],
            [x - 13, y - 28],
            [x - 4, y - 25],
          ],
          '#e04a30',
          '#3a1410',
          1,
        );
        originPoly(
          [
            [x - 6, y - 19],
            [x - 2, y - 30],
            [x - 9, y - 24],
          ],
          '#f0e6c8',
          '#3a1410',
          1,
        );
      }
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
    perimeter(z, z.radius * 0.75, '#ff7543ad', '#2a0f0c99', 2, false);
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
      const dx = Math.sin(state.time * 7 + i) * 8,
        h = 15 + f * 23;
      glow(x, y - 6, 22, '#ff620b', 0.66);
      for (const scale of [1, 0.53]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.bezierCurveTo(-14, -12, dx + 4, -18, dx, -h);
        ctx.quadraticCurveTo(9, -16, 9, 0);
        ctx.quadraticCurveTo(1, 8, -8, 0);
        ctx.fillStyle = scale === 1 ? '#f7612c' : '#ffe680';
        ctx.fill();
        ctx.restore();
      }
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
    if (!visible(at.x, at.y, (zone.reach || zone.radius) + 60)) continue;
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
    if (!visible(at.x, at.y, 40)) continue;
    if (m.kind === 'wolf') {
      if (m.hunt > 0) {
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
      drawCompanionWolf(z ? { ...m, ...at } : m, Math.cos(m.face) < 0 ? -1 : 1);
      continue;
    }
    const t = state.time + m.id,
      wraith = m.kind === 'wraith',
      bob = wraith ? Math.sin(t * 4) * 4 - 6 : -Math.abs(Math.sin(m.walk)) * 3,
      flip = Math.cos(m.face) < 0 ? -1 : 1;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.globalAlpha = Math.min(1, m.life * 1.2);
    ctx.fillStyle = '#04090799';
    ctx.beginPath();
    ctx.ellipse(0, 9, 12, 5, 0, 0, 6.283);
    ctx.fill();
    ctx.scale(flip, 1);
    ctx.translate(0, bob);
    if (wraith) {
      ctx.globalAlpha *= 0.75;
      originPoly(
        [
          [-11, -20],
          [0, -32],
          [11, -20],
          [13, 2],
          [6, -3],
          [2, 9],
          [-4, -2],
          [-12, 8],
        ],
        '#58d6a0',
        '#c9ffe4',
        1.5,
      );
      ctx.fillStyle = '#0b2a20';
      ctx.fillRect(-5, -21, 3, 4);
      ctx.fillRect(3, -21, 3, 4);
    } else {
      ctx.strokeStyle = '#e4e8d4';
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      const stride = Math.sin(m.walk) * 5;
      ctx.beginPath();
      ctx.moveTo(0, -5); // legs, spine, shoulders
      ctx.lineTo(-4 + stride, 9);
      ctx.moveTo(0, -5);
      ctx.lineTo(4 - stride, 9);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, -19);
      ctx.moveTo(-8, -17);
      ctx.lineTo(8, -17);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        ctx.moveTo(-5, -14 + k * 3);
        ctx.lineTo(5, -14 + k * 3);
      }
      ctx.stroke();
      ctx.fillStyle = '#eef1e2';
      ctx.beginPath();
      ctx.arc(1, -26, 6.5, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#4dffa0';
      ctx.fillRect(-1, -28, 3, 3);
      ctx.fillRect(4, -28, 3, 3);
      ctx.translate(8, -16);
      ctx.rotate(m.swing > 0 ? -1.5 + (0.22 - m.swing) * 12 : -0.5);
      originPoly(
        [
          [-1, 2],
          [20, -2],
          [24, -5],
          [20, 3],
        ],
        '#a9b7b0',
        '#e8fff3',
        1,
      );
    }
    ctx.restore();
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
      const shadow = f.color === '#cd76ff' || f.color === '#cd8bff';
      if (shadow) {
        const x = f.dx,
          y = dy;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(x * 0.5 - y * 0.14, y * 0.5 + x * 0.14, x, y);
        ctx.quadraticCurveTo(x * 0.5 - y * 0.06, y * 0.5 + x * 0.06, 0, 0);
        ctx.fillStyle = '#7827c8ad';
        ctx.fill();
        glow(x, y, 34, '#ab57fe', 0.8);
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 1; i < 11; i++) {
        const z = shadow ? 0 : Math.sin(i * 37 + k * 12) * 10;
        ctx.lineTo((f.dx * i) / 11 + z, (dy * i) / 11 - z);
      }
      ctx.lineTo(f.dx, dy);
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 7 * (1 - k);
      ctx.stroke();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    } else if (f.style === 'crest') {
      const rad = r * (1 - Math.pow(1 - k, 4));
      const unique = (f.arms === 16 || f.arms === 12) && ultimateMark(ctx, f, k, rad);
      circle(0, 0, rad, f.color, 4);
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
        for (let i=0; i<4; i++) {
          ctx.rotate(Math.PI/2);
          const span = f.radius * (0.78 + 0.38*k);
          originPoly([[0,0],[span*0.53,-10],[span,0],[span*0.53,10]],'#ffeaa4','#fffadb',2);
          originPoly([[0,0],[span*0.53,10],[span,0]],'#ff9d27',null);
        }
        ctx.restore();
      }
    } else if (f.style === 'cleave') {
      ctx.rotate(f.face);
      const from = -1.2 * f.side,
        to = from + 2.4 * f.side * Math.min(1, k * 1.8);
      ctx.beginPath();
      ctx.arc(0, 0, r, from, to, f.side < 0);
      ctx.arc(0, 0, r * 0.5, to, from, f.side > 0);
      ctx.closePath();
      const heat = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
      heat.addColorStop(0, '#e93f1200');
      heat.addColorStop(0.74, '#ff723499');
      heat.addColorStop(1, '#ffe4a9');
      ctx.fillStyle = heat;
      ctx.fill();
      ctx.strokeStyle = '#fff0d8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, from, to, f.side < 0);
      ctx.stroke();
      const reach = r * 0.94,
        x = Math.cos(to) * reach,
        y = Math.sin(to) * reach;
      glow(x, y, 29, '#ffd363', 0.84);
      for (let j = 0; j < 7; j++) {
        const a = to + (j - 3) * 0.23,
          d = k * (14 + j * 2.3);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
        ctx.lineTo(x + Math.cos(a) * (d + 12), y + Math.sin(a) * (d + 12));
        ctx.lineWidth = 2;
        ctx.strokeStyle = j % 2 ? '#ffd36f' : '#fff1bc';
        ctx.stroke();
      }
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
      ctx.strokeStyle = '#7dffb4';
      ctx.lineWidth = 4 * (1 - k) + 1;
      for (const [x, ty, tz] of f.to) {
        const y = ty + (f.z || 0) - (tz ?? supportAt(x, ty, f));
        ctx.beginPath();
        ctx.moveTo(x - f.x, y - f.y);
        ctx.quadraticCurveTo((x - f.x) * 0.5 + 24, (y - f.y) * 0.5 - 40, 0, -12);
        ctx.stroke();
        const px = (1 - k) * (x - f.x + 48 * k),
          py = (1 - k) * (y - f.y - 80 * k) - 12 * k * k;
        ctx.beginPath();
        glow(px, py, 19, '#78ffa7', 0.85);
        ctx.arc(px, py, 5, 0, 6.284);
        ctx.fillStyle = '#f0ffe9';
        ctx.fill();
      }
      circle(0, 0, r * (1 - k), '#83e9a1', 2);
    } else if (f.style === 'frost') {
      const reach = r * (0.25 + 0.75 * Math.sqrt(k));
      perimeter(f, reach, '#d9f7ff', '#8cccff37', 4, false);
      for (let j = 0; j < 22; j++) {
        const a = (tau * j) / 22,
          x = Math.cos(a) * reach * 0.85,
          y = floorY(f, x, Math.sin(a) * reach * 0.85);
        const lift = Math.sin(Math.PI * Math.sqrt(k));
        spire(x, y, (18 + hash2(j, 3) * 44) * lift, Math.cos(a) * lift * 22, true);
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
