// Looks of class abilities: ground zones, minions, flashes, and the marks of stun and poison.
import { contact, fallingStone, ultimateMark } from './castArt.js';
import { hash2 } from '../core/math.js';
import { ownerOf } from '../core/party.js';
import { project, supportAt } from '../core/projection.js';
import { frostNovaFx, minions, state, stormZones } from '../core/state.js';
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
const ZONE_ART = {
  quake(z) {
    for (let n = 1; n <= z.done; n++) {
      const x = z.dx * n * 64,
        y = z.dy * n * 64,
        age = Math.max(0, z.age - 0.06 - (n - 1) * 0.09),
        rise = Math.min(1, age * 9) * Math.max(0, 1 - age * 1.1);
      ctx.fillStyle = '#2a1b1399';
      ctx.beginPath();
      ctx.ellipse(x, y, z.radius * 0.8, z.radius * 0.4, 0, 0, 6.283);
      ctx.fill();
      for (let k = 0; k < 5; k++) {
        const px = x + (k - 2) * z.radius * 0.34,
          h = (26 + hash2(n, k) * 34) * rise;
        originPoly(
          [
            [px - 9, y + 6],
            [px + (hash2(k, n) - 0.5) * 12, y - h],
            [px + 9, y + 6],
          ],
          k % 2 ? '#a9794c' : '#7d5638',
          '#f0c388',
          1,
        );
      }
    }
  },
  banner(z) {
    const t = state.time,
      fade = Math.min(1, (z.duration - z.age) * 2);
    ctx.globalAlpha = fade * 0.14;
    ctx.fillStyle = '#ff9c4a';
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius, z.radius, 0, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = fade;
    ctx.setLineDash([16, 10]);
    ctx.lineDashOffset = -t * 20;
    circle(0, 0, z.radius, '#ffbe7a', 2.5);
    ctx.setLineDash([]);
    circle(0, 0, z.radius * ((t * 0.7) % 1), '#ffbe7a66', 2);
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
    ctx.fillStyle = '#ffd98f';
    ctx.font = 'bold 22px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('⚔', 22, -60 + wave(1) * 0.5);
  },
  graves(z) {
    const up = Math.min(1, z.age * 4) * Math.min(1, (z.duration - z.age) * 3);
    ctx.fillStyle = '#0d1f1877';
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius, z.radius * 0.8, 0, 0, 6.283);
    ctx.fill();
    circle(0, 0, z.radius, '#83e9a188', 2, 0.8);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996,
        r = z.radius * Math.sqrt((i + 0.5) / 11),
        x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.8,
        sway = Math.sin(state.time * 6 + i) * 4;
      ctx.strokeStyle = '#dfe8cf';
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x + sway, y - 22 * up);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let f = -1; f <= 1; f++) {
        ctx.beginPath();
        ctx.moveTo(x + sway, y - 22 * up);
        ctx.lineTo(x + sway + f * 5, y - 32 * up);
        ctx.stroke();
      }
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
    ctx.globalAlpha = fade * 0.15;
    ctx.fillStyle = '#c7e86b';
    ctx.beginPath();
    ctx.ellipse(0, 0, z.radius, z.radius * 0.8, 0, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = fade;
    circle(0, 0, z.radius, '#d8f29a99', 2, 0.8);
    ctx.lineCap = 'round';
    for (let i = 0; i < 28; i++) {
      const flightTime = t * 2.2 - hash2(i, 1);
      if (flightTime < 0) continue;
      const cycle = flightTime % 1,
        a = hash2(i, Math.floor(flightTime)) * 6.283,
        r = Math.sqrt(hash2(i, 5)) * z.radius * 0.92,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r * 0.8;
      if (cycle < 0.35) {
        // falling
        const h = (1 - (cycle / 0.35) ** 1.55) * 160;
        const px = x - h * 0.25,
          py = y - h;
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
      circle(0, 0, z.radius, '#ffb066', 3);
      const x = -260 * (1 - k * k),
        y = -560 * (1 - k * k);
      fallingStone(ctx, x, y, k, z.radius);
      return;
    }
    const heat = Math.min(1, z.duration - z.age);
    ctx.globalAlpha = heat;
    ctx.fillStyle = '#2a0f0c99';
    ctx.beginPath();
    ctx.arc(0, 0, z.radius * 0.75, 0, 6.283);
    ctx.fill();
    const blast = (z.age - z.delay) * 3.2;
    if (blast < 1) {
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
        y = Math.sin(a) * r;
      ctx.globalAlpha = heat * 0.9;
      originPoly(
        [
          [x - 7, y + 4],
          [x + Math.sin(state.time * 7 + i) * 4, y - 12 - f * 16],
          [x + 7, y + 4],
        ],
        i % 3 ? '#ff8a3c' : '#ffd166',
        null,
      );
    }
  },
  smoke(z) {
    const fade = Math.min(1, z.age * 4) * Math.min(1, (z.duration - z.age) * 1.5);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + state.time * 0.25,
        r = z.radius * 0.8 * Math.sqrt((i + 0.5) / 16);
      ctx.globalAlpha = fade * 0.34;
      ctx.fillStyle = i % 3 ? '#4b3d66' : '#7b659d';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.85, 34 + Math.sin(state.time * 1.5 + i) * 8, 0, 6.283);
      ctx.fill();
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
    const z = supportAt(m.x, m.y, ownerOf(m).avatar);
    const at = z ? project(m.x, m.y, z) : m;
    if (!visible(at.x, at.y, 40)) continue;
    if (m.kind === 'wolf') {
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
    ctx.globalAlpha = 1 - k;
    if (f.style === 'fork') {
      const dy = f.z || f.endZ ? project(f.x + f.dx, f.y + f.dy, f.endZ).y - at.y : f.dy;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 1; i < 11; i++) {
        const z = Math.sin(i * 37 + k * 12) * 10;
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
    } else if (f.style === 'cleave') {
      ctx.rotate(f.face);
      const from = -1.2 * f.side,
        to = from + 2.4 * f.side * Math.min(1, k * 1.8);
      ctx.beginPath();
      ctx.arc(0, 0, r, from, to, f.side < 0);
      ctx.arc(0, 0, r * 0.5, to, from, f.side > 0);
      ctx.closePath();
      ctx.fillStyle = '#ffce9b55';
      ctx.fill();
      ctx.strokeStyle = '#fff0d8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, from, to, f.side < 0);
      ctx.stroke();
      const reach = r * 0.94,
        x = Math.cos(to) * reach,
        y = Math.sin(to) * reach;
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
      ctx.rotate(f.face);
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 ? '#ffb36b88' : '#fff0d899';
        ctx.fillRect(r * k * 0.6, i * 9 - 2, r * (1 - k * 0.6), 3);
      }
    } else if (f.style === 'harvest') {
      ctx.strokeStyle = '#7dffb4';
      ctx.lineWidth = 4 * (1 - k) + 1;
      for (const [x, y] of f.to) {
        ctx.beginPath();
        ctx.moveTo(x - f.x, y - f.y);
        ctx.quadraticCurveTo((x - f.x) * 0.5 + 24, (y - f.y) * 0.5 - 40, 0, -12);
        ctx.stroke();
        const px = (1 - k) * (x - f.x + 48 * k),
          py = (1 - k) * (y - f.y - 80 * k) - 12 * k * k;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 6.284);
        ctx.fillStyle = '#f0ffe9';
        ctx.fill();
      }
      circle(0, 0, r * (1 - k), '#83e9a1', 2);
    } else if (f.style === 'frost') {
      const reach = r * (0.25 + 0.75 * Math.sqrt(k));
      ctx.fillStyle = '#bdefff30';
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, 6.283);
      ctx.fill();
      circle(0, 0, reach, '#d9f7ff', 4);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          x = Math.cos(a) * reach * 0.82,
          y = Math.sin(a) * reach * 0.82,
          s = 8 + 12 * (1 - k);
        originPoly(
          [
            [x - 5, y + 4],
            [x, y - s],
            [x + 5, y + 4],
          ],
          i % 2 ? '#8ce8ff' : '#f0fdff',
          null,
        );
      }
    } else {
      const color = f.holy ? '#fff0a8' : { arcane: '#8fdcff', raise: '#83e9a1', shout: '#ffd08a' }[f.style] || '#ffffff';
      circle(0, 0, r * (0.3 + 0.7 * k), color, 5 * (1 - k) + 1);
      circle(0, 0, r * k * 0.7, color + '88', 2);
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
