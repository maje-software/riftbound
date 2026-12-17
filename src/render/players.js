// Player models, teammate overlays, rings.
import { DEATH_DURATION, DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME } from '../core/constants.js';
import { clamp } from '../core/math.js';
import { localSlot, player, state } from '../core/state.js';
import { bladePose } from '../player/combat.js';
import { CLASS_DEFS, classOf, raceOf } from '../player/origins.js';
import { ctx } from './canvas.js';
import { hashString } from '../rng.js';

function originColor(slot, fallback) {
  const it = player.look?.[slot];
  if (!it || it.id?.startsWith('gear_')) return fallback;
  const h = hashString(it.name || it.id) % 360,
    rar = it.rarity === 'Legendary' ? 42 : it.rarity === 'Epic' ? 280 : it.rarity === 'Rare' ? 195 : h;
  return `hsl(${(rar + (h % 24)) % 360} ${it.rarity === 'Common' ? 28 : 63}% ${it.enchant ? 55 : 39}%)`;
}
export function originPoly(pts, fill, stroke = '#130e1a', width = 1.3) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
export function drawOrigin() {
  const a = player,
    d = classOf(),
    race = raceOf(),
    id = a.classId || 'warrior',
    t = state.time,
    death = state.downed ? 0.55 : state.deathSequence ? clamp(state.deathAge / DEATH_DURATION, 0, 1) : 0,
    fall = clamp((death - 0.08) / 0.35, 0, 1),
    walk = a.walkBlend || 0,
    step = Math.sin(a.walkCycle || 0) * 3.5 * walk,
    bob = Math.abs(step) * 0.5,
    armor = originColor(
      'chest',
      id === 'warrior'
        ? '#9e2838'
        : id === 'necro'
          ? '#274d3f'
          : id === 'necromancer'
            ? '#284d3d'
            : id === 'mage'
              ? '#314e82'
              : '#332448',
    ),
    helm = originColor('head', armor),
    boots = originColor('legs', '#242436'),
    glove = originColor('hands', armor),
    wcolor = a.bloodWeapon ? '#ff466e' : originColor('mainhand', id === 'warrior' ? '#c48aff' : d.color);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.fillStyle = '#05070db0';
  ctx.beginPath();
  if (!a.alt) ctx.ellipse(0, 10, 19, 8, 0, 0, 6.283);
  ctx.fill();
  if (a.guardUntil > t) {
    ctx.strokeStyle = '#e8cc8d88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -3, 26, 23, 0, 0, 6.283);
    ctx.stroke();
  }
  if (a.barrier > 0 && a.barrierUntil > t) {
    ctx.fillStyle = '#7fd4ff22';
    ctx.strokeStyle = '#a8e6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -12, 32, 37, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
  }
  if (a.bannerUntil > t) {
    ctx.strokeStyle = '#ffb36b';
    ctx.beginPath();
    ctx.ellipse(0, 10, 25, 11, 0, 0, 6.283);
    ctx.stroke();
  }
  if (a.emberRegenBuff > 0) {
    ctx.strokeStyle = '#8effad';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22 + Math.sin(t * 5) * 2, 9, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, -bob - state.rockHop + fall * 8);
  ctx.rotate(fall * 1.45);
  ctx.globalAlpha =
    (1 - clamp((death - 0.65) / 0.35, 0, 1)) *
    (a.inv > 0 && !state.dead && Math.floor(t * 18) % 2 === 0 ? 0.52 : 1) *
    (a.stealthUntil > t ? 0.35 : 1);
  ctx.scale(Math.cos(a.face) < 0 ? -1 : 1, 1);
  // Cloth, boots and distinct plate silhouettes.
  originPoly(
    [
      [-10, -5],
      [-17, 18],
      [-4, 13],
      [0, 20],
      [13, 16],
      [15, -4],
    ],
    armor,
  );
  originPoly(
    [
      [-10, 7],
      [-2, 7],
      [-3, 18 + step],
      [-12, 19 + step],
    ],
    boots,
  );
  originPoly(
    [
      [2, 7],
      [9, 7],
      [13, 19 - step],
      [3, 18 - step],
    ],
    boots,
  );
  const broad = (id === 'warrior' ? 19 : id === 'shadowstalker' ? 12 : 15) + (a.raceId === 'stonekin' ? 3 : 0);
  originPoly(
    [
      [-broad, -13],
      [-10, -18],
      [10, -18],
      [broad, -13],
      [11, 7],
      [0, 12],
      [-11, 7],
    ],
    armor,
  );
  originPoly(
    [
      [-9, -10],
      [9, -10],
      [7, 4],
      [0, 8],
      [-7, 4],
    ],
    '#161e2d',
    d.color,
    0.8,
  );
  for (let s of [-1, 1]) {
    originPoly(
      [
        [s * 9, -16],
        [s * broad, -20],
        [s * (broad + 3), -10],
        [s * 13, -5],
      ],
      glove,
      d.color,
      1,
    );
    originPoly(
      [
        [s * 12, -8],
        [s * 17, -7],
        [s * 18, 5],
        [s * 13, 8],
      ],
      glove,
    );
  }
  if (id === 'warrior') {
    for (let i = 0; i < 3; i++)
      originPoly(
        [
          [-9, -5 + i * 4],
          [9, -5 + i * 4],
          [7, -2 + i * 4],
          [-7, -2 + i * 4],
        ],
        armor,
        d.color,
        0.5,
      );
  }
  // Faces and race features stay visible beneath class-specific helmets.
  ctx.fillStyle = race.skin;
  ctx.beginPath();
  ctx.ellipse(0, -23, 10, 11, 0, 0, 6.283);
  ctx.fill();
  if (a.raceId === 'sylvan')
    for (const s of [-1, 1])
      originPoly(
        [
          [s * 8, -23],
          [s * 18, -31],
          [s * 12, -17],
        ],
        race.skin,
      );
  if (a.raceId === 'dreadborn')
    for (const s of [-1, 1])
      originPoly(
        [
          [s * 8, -29],
          [s * 17, -41],
          [s * 15, -22],
        ],
        '#c5a2a3',
      );
  if (a.raceId === 'stonekin') {
    ctx.strokeStyle = '#5e5868';
    ctx.beginPath();
    ctx.moveTo(-5, -33);
    ctx.lineTo(-2, -24);
    ctx.lineTo(-7, -17);
    ctx.stroke();
  }
  if (id === 'mage')
    originPoly(
      [
        [-15, -26],
        [-5, -38],
        [2, -46],
        [9, -30],
        [15, -25],
      ],
      helm,
      d.color,
    );
  else if (id === 'necromancer')
    originPoly(
      [
        [-13, -18],
        [-14, -32],
        [0, -39],
        [14, -32],
        [13, -18],
        [8, -28],
        [-8, -28],
      ],
      helm,
      d.color,
    );
  else if (id === 'warrior')
    originPoly(
      [
        [-13, -22],
        [-10, -34],
        [0, -37],
        [10, -34],
        [13, -22],
        [7, -20],
        [-7, -20],
      ],
      helm,
      d.color,
    );
  else
    originPoly(
      [
        [-12, -22],
        [-9, -33],
        [0, -35],
        [11, -31],
        [13, -19],
        [7, -15],
        [-7, -15],
      ],
      helm,
    );
  ctx.fillStyle = d.color;
  ctx.fillRect(-6, -24, 4, 2);
  ctx.fillRect(2, -24, 4, 2);
  if (a.look?.offhand) {
    ctx.fillStyle = originColor('offhand', d.color);
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.lineTo(-29, -1);
    ctx.lineTo(-25, 13);
    ctx.lineTo(-14, 7);
    ctx.lineTo(-13, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (a.look?.chest?.rarity === 'Legendary') {
    ctx.strokeStyle = '#f4d18c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -15);
    ctx.lineTo(0, -6);
    ctx.lineTo(11, -15);
    ctx.stroke();
  }
  ctx.restore();
  // The attack animation follows the same blade pose used by the hit test.
  if (!state.dead) {
    const angle = bladePose().angle;
    ctx.save();
    ctx.translate(0, -bob - state.rockHop - 4);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    if (id === 'mage' || id === 'necromancer') {
      ctx.strokeStyle = '#211c24';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(8, 1);
      ctx.lineTo(35, -7);
      ctx.stroke();
      ctx.strokeStyle = wcolor;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = wcolor;
      ctx.beginPath();
      ctx.arc(38, -8, 6 + Math.sin(t * 6) * 1.5, 0, 6.283);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const b = t * 4 + i * 2.094;
        ctx.strokeStyle = wcolor;
        ctx.beginPath();
        ctx.ellipse(38, -8, 12, 5, b, 0, 4);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#161421';
      ctx.fillRect(9, -3, 13, 6);
      originPoly(
        [
          [19, -7],
          [24, -7],
          [24, 7],
          [19, 7],
        ],
        wcolor,
      );
      originPoly(
        [
          [23, -5],
          [53, -13],
          [44, 1],
          [23, 4],
        ],
        wcolor,
        '#f9d9ff',
        1.2,
      );
      for (let i = 0; i < 5; i++) {
        const x = 25 + i * 5,
          y = -i * 1.7,
          f = 5 + Math.sin(t * 12 + i * 2) * 4;
        originPoly(
          [
            [x - 3, y],
            [x + 2, y - f - 5],
            [x + 5, y],
          ],
          id === 'warrior' ? '#ac4cffaa' : wcolor,
          null,
        );
      }
    }
    if (a.swordSwing > 0) {
      ctx.strokeStyle = wcolor;
      ctx.globalAlpha = (a.swordSwing / 0.24) * 0.55;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 46, -0.8, 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (death > 0) {
    ctx.globalAlpha = 1 - death;
    ctx.strokeStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, 7, 15 + death * 45, 7 + death * 20, 0, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const q = i * 2.4;
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.cos(q) * death * 55, Math.sin(q) * death * 38 - death * 24, 3, 3);
    }
  }
  ctx.restore();
}
export function drawClassShot(p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  const id = p.origin || 'warrior',
    c = p.bloodBlade ? '#ff466e' : id === 'warrior' ? '#c48aff' : CLASS_DEFS[id]?.color || '#c48aff';
  ctx.fillStyle = c;
  ctx.strokeStyle = c;
  ctx.lineWidth = 2;
  if (p.knife) {
    ctx.rotate(state.time * 22);
    originPoly(
      [
        [-11, 0],
        [0, -3],
        [12, 0],
        [0, 3],
      ],
      '#e9defa',
      c,
      1.5,
    );
  } else if (id === 'mage' || id === 'necromancer') {
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.ellipse(-10, 0, 23, 10, 0, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 7, 0, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#edf8e8';
    ctx.beginPath();
    ctx.arc(3, 0, 3.5, 0, 6.283);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-20, -17);
    ctx.quadraticCurveTo(25, -12, 23, 0);
    ctx.quadraticCurveTo(25, 12, -20, 17);
    ctx.quadraticCurveTo(7, 0, -20, -17);
    ctx.fill();
    ctx.strokeStyle = '#ffeafa';
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.quadraticCurveTo(32, 0, -16, 15);
    ctx.stroke();
  }
  ctx.restore();
}
export function drawSamurai() {
  if (player.classId) {
    drawOrigin();
    return;
  }
  const d = state.downed ? 0.55 : state.deathSequence ? clamp(state.deathAge / DEATH_DURATION, 0, 1) : 0,
    fall = clamp((d - 0.08) / 0.35, 0, 1),
    fade = 1 - clamp((d - 0.6) / 0.4, 0, 1),
    walking = state.dead ? 0 : player.walkBlend,
    step = Math.sin(player.walkCycle) * 3.4 * walking,
    bob = Math.abs(Math.sin(player.walkCycle)) * 1.4 * walking;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = '#02040bb0';
  ctx.beginPath();
  if (!player.alt) ctx.ellipse(1, 10, 19 + fall * 12, 8, 0, 0, 6.283);
  ctx.fill();
  if (player.emberRegenBuff > 0 && !state.dead) {
    ctx.strokeStyle = '#80e8aa99';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 7, 19 + Math.sin(state.time * 5) * 2, 10, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, -state.rockHop - bob + fall * 8);
  ctx.rotate(fall * 1.45);
  ctx.globalAlpha = fade * (!state.dead && player.inv > 0 && Math.floor(state.time * 18) % 2 === 0 ? 0.45 : 1);
  const flip = Math.cos(player.face) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  function poly(points, fill, stroke = '#19060b', width = 1.15) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  // ragged split coat, greaves and layered red lacquer armour
  poly(
    [
      [-10, -4],
      [-17, 18],
      [-7, 14],
      [0, 20],
      [8, 13],
      [15, 17],
      [11, -5],
    ],
    '#3b0b19',
  );
  poly(
    [
      [-9, 6],
      [-2, 8],
      [-3, 17 + step],
      [-10, 19 + step],
      [-12, 15 + step],
    ],
    '#241d27',
  );
  poly(
    [
      [2, 8],
      [9, 6],
      [12, 15 - step],
      [8, 19 - step],
      [1, 17 - step],
    ],
    '#241d27',
  );
  poly(
    [
      [-12, -13],
      [-17, -7],
      [-14, 6],
      [-5, 9],
      [5, 9],
      [14, 6],
      [17, -7],
      [10, -13],
    ],
    '#a61e2e',
  );
  poly(
    [
      [-8, -11],
      [8, -11],
      [11, 3],
      [0, 8],
      [-11, 3],
    ],
    '#721321',
    '#ed4b47',
  );
  for (let i = 0; i < 3; i++) {
    const y = -5 + i * 4;
    poly(
      [
        [-9, y],
        [9, y],
        [7, y + 3],
        [-7, y + 3],
      ],
      i % 2 ? '#b82e36' : '#8d1828',
      '#340b15',
      0.8,
    );
  }
  // pointed shoulder pauldrons
  for (const side of [-1, 1]) {
    poly(
      [
        [side * 8, -13],
        [side * 16, -17],
        [side * 21, -11],
        [side * 16, -3],
        [side * 9, -6],
      ],
      '#bc2838',
      '#400914',
    );
    poly(
      [
        [side * 12, -12],
        [side * 19, -10],
        [side * 15, -7],
        [side * 10, -8],
      ],
      '#ed5c4b',
      null,
    );
  }
  // kabuto helmet and horned oni mask
  poly(
    [
      [-12, -20],
      [-9, -29],
      [0, -32],
      [9, -29],
      [12, -20],
      [9, -11],
      [-9, -11],
    ],
    '#8f1526',
    '#23070e',
  );
  poly(
    [
      [-9, -25],
      [-17, -32],
      [-15, -19],
      [-8, -18],
    ],
    '#c24942',
    '#350b13',
  );
  poly(
    [
      [9, -25],
      [17, -32],
      [15, -19],
      [8, -18],
    ],
    '#c24942',
    '#350b13',
  );
  poly(
    [
      [-13, -21],
      [0, -24],
      [13, -21],
      [9, -17],
      [-9, -17],
    ],
    '#d94240',
    '#450a15',
  );
  poly(
    [
      [-8, -18],
      [8, -18],
      [9, -13],
      [4, -9],
      [-4, -9],
      [-9, -13],
    ],
    '#1d111d',
    '#8b2030',
  );
  poly(
    [
      [-7, -16],
      [-2, -15],
      [-3, -13],
      [-7, -14],
    ],
    '#ffb479',
    null,
  );
  poly(
    [
      [7, -16],
      [2, -15],
      [3, -13],
      [7, -14],
    ],
    '#ffb479',
    null,
  );
  poly(
    [
      [-3, -11],
      [-1, -15],
      [1, -15],
      [3, -11],
      [0, -9],
    ],
    '#aa3337',
    null,
  );
  ctx.restore();
  // Azure Hellfrost: a curved ice katana, sweeping through the cast direction.
  if (!state.dead || d < 0.45) {
    ctx.save();
    ctx.translate(0, -state.rockHop - bob - 4 + fall * 9);
    const swing = player.swordSwing / 0.24,
      progress = 1 - swing,
      angle = state.dead ? player.face + fall * 0.7 : bladePose().angle;
    ctx.rotate(angle);
    ctx.globalAlpha = fade;
    if (swing > 0 && !state.dead) {
      ctx.strokeStyle = 'rgba(174,68,255,' + swing * 0.6 + ')';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 43, -player.swingSide * 0.85, player.swingSide * 0.4, player.swingSide < 0);
      ctx.stroke();
    }
    poly(
      [
        [7, -3],
        [20, -3],
        [20, 3],
        [7, 3],
      ],
      '#101825',
      '#47718c',
    );
    for (let k = 9; k < 19; k += 3) {
      ctx.strokeStyle = '#6c9db8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(k, -2);
      ctx.lineTo(k + 2, 2);
      ctx.stroke();
    }
    poly(
      [
        [19, -8],
        [23, -6],
        [23, 6],
        [19, 8],
      ],
      '#231336',
      '#d19aff',
    );
    // Layered purple aura and flowing flame ribbons, continuously animated even at rest.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color] of [
      [23, '#6a21be22'],
      [15, '#a52aff44'],
      [8, '#b155ff88'],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(23, -1);
      ctx.quadraticCurveTo(41, -5, 53, -13);
      ctx.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const x = 23 + k * 4.4,
        y = -2 - (x - 23) * 0.28,
        phase = state.time * 11 + k * 1.73,
        flame = 8 + 5 * Math.sin(phase) + 2 * Math.sin(phase * 1.7),
        bend = 4 * Math.sin(phase * 0.7);
      ctx.fillStyle = k % 2 ? '#a33dffb0' : '#6c25e4c0';
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.bezierCurveTo(x - 8 + bend, y - flame * 0.45, x + 3 + bend, y - flame * 0.85, x - 3 + bend, y - flame - 5);
      ctx.bezierCurveTo(x + 11, y - flame * 0.65, x + 4, y - 3, x + 7, y + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#df9bffba';
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.quadraticCurveTo(x + 4, y - flame * 0.55, x + bend, y - flame * 0.75);
      ctx.quadraticCurveTo(x + 8, y - flame * 0.3, x + 4, y);
      ctx.fill();
    }
    for (let k = 0; k < 4; k++) {
      const x = 28 + k * 6,
        y = -1 - (x - 23) * 0.2,
        phase = (state.time * 2.2 + k * 0.31) % 1;
      ctx.fillStyle = `rgba(210,135,255,${(1 - phase) * 0.8})`;
      ctx.beginPath();
      ctx.ellipse(x - 6 * phase, y - 6 - 17 * phase, 1.5, 2.3, 0, 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = '#5a21a1';
    ctx.beginPath();
    ctx.moveTo(22, -5);
    ctx.quadraticCurveTo(39, -12, 53, -13);
    ctx.quadraticCurveTo(48, -4, 40, 2);
    ctx.lineTo(22, 4);
    ctx.fill();
    ctx.fillStyle = '#c99aff';
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.quadraticCurveTo(41, -4, 53, -13);
    ctx.quadraticCurveTo(47, -2, 39, 1);
    ctx.lineTo(23, 4);
    ctx.fill();
    ctx.strokeStyle = '#f5dfff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(23, 1);
    ctx.quadraticCurveTo(43, -4, 53, -13);
    ctx.stroke();
    if (player.bladeDrill > 0 && !state.dead) {
      const phase = (state.time * 95) % 7;
      ctx.save();
      ctx.strokeStyle = player.bloodWeapon ? '#ff6689' : '#f3c5ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const x = 24 + k * 6 + phase * 0.6,
          y = -5 - (x - 24) * 0.24;
        ctx.moveTo(x - 2, y + 2);
        ctx.lineTo(x + 1, y - 5);
        ctx.lineTo(x + 4, y + 1);
      }
      ctx.stroke();
      ctx.strokeStyle = player.bloodWeapon ? '#e82e59aa' : '#c150ffcc';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(34 + k * 7, -5 - k * 2, 3, 8, 0, state.time * 26 + k, state.time * 26 + k + 3.8);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  if (state.dead && d > 0) {
    const q = clamp((d - 0.25) / 0.75, 0, 1);
    ctx.globalAlpha = (1 - q) * 0.8;
    ctx.strokeStyle = '#a32138';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 8, 10 + q * 48, 5 + q * 21, 0, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996,
        rr = 7 + q * (18 + ((i * 13) % 47));
      ctx.fillStyle = i % 3 ? '#a7273e' : '#f6a16c';
      ctx.fillRect(Math.cos(a) * rr, 6 + Math.sin(a) * rr * 0.48 - q * (12 + ((i * 7) % 36)), 2 + (i % 3), 2 + (i % 3));
    }
  }
  ctx.restore();
}
// ---- Co-op presentation: teammates' name tags, revive rings, party frames ---------------------------------
// Runs as the given player (asPlayer), in world coordinates.
export function drawPlayerOverlay(s) {
  const a = s.avatar;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px system-ui';
  if (s !== localSlot) {
    ctx.fillStyle = '#000a';
    ctx.fillText(s.name, a.x + 1, a.y - 49);
    ctx.fillStyle = s.color;
    ctx.fillText(s.name, a.x, a.y - 50);
  }
  if (s.sim.downed) {
    const left = Math.max(0, DOWNED_DURATION - s.sim.downedAge),
      p = clamp(s.sim.reviveProgress / REVIVE_TIME, 0, 1);
    ctx.strokeStyle = '#ffffff33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(a.x, a.y, REVIVE_RANGE * 0.55, 0, 6.283);
    ctx.stroke();
    if (p > 0) {
      ctx.strokeStyle = '#8bffbd';
      ctx.beginPath();
      ctx.arc(a.x, a.y, REVIVE_RANGE * 0.55, -Math.PI / 2, -Math.PI / 2 + p * 6.283);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd0d8';
    ctx.font = 'bold 10px system-ui';
    ctx.fillText(
      s === localSlot ? `DOWN · ${Math.ceil(left)}s · WAIT FOR A TEAMMATE` : `DOWN · ${Math.ceil(left)}s · STAND HERE TO REVIVE`,
      a.x,
      a.y + 34,
    );
  }
  ctx.restore();
}
export function drawPlayerRing(s) {
  const a = s.avatar;
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(a.x, a.y + 9, 21, 8, 0, 0, 6.283);
  ctx.stroke();
  ctx.restore();
}
