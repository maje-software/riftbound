// Animated projectile profiles. Heading, launch age and slope come from the simulation's actual shots.
import { comet, flight } from './spellwork.js';
import { trialEnabled } from '../ui/modelTrial.js';
import { moonKnife } from './shadowArts.js';
import { state } from '../core/state.js';
import { shotHeight } from '../player/strike.js';
import { CLASS_DEFS } from '../player/origins.js';
import { project } from '../core/projection.js';
import { ctx } from './canvas.js';
import { glow } from './landscape.js';

function poly(pts, fill, stroke, width = 1, g = ctx) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}
const dot = (x, y, r, c, g = ctx) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 6.283);
  g.fill();
};

// Twin strands twist behind a carved shard. Their separation falls to zero at
// the socket, so the silhouette holds together as the bolt turns toward prey.
export function soulbolt(g, t, seed, blood, reach) {
  const jade = blood ? '#d8425c' : '#329b83';
  const light = blood ? '#ffd1bc' : '#acf5d5';
  const wave = t * 17 + seed;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    const tail = g.createLinearGradient(-reach, 0, 0, 0);
    tail.addColorStop(0, 'transparent');
    tail.addColorStop(0.56, jade + 'ab');
    tail.addColorStop(1, light);
    g.strokeStyle = tail;
    g.lineWidth = side < 0 ? 2.4 : 1.5;
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      g.lineTo(-reach * f, side * Math.sin(wave + 6.4 * f) * f * 6.5);
    }
    g.stroke();
    for (let i = 0; i < 3; i++) {
      const f = (t * 1.83 + seed + i / 3 + side * 0.12 + 1) % 1;
      dot(-f * reach, side * f * (8 + Math.sin(wave - f * 3) * 3), 1.5 * (1 - f), light, g);
    }
  }
  const aura = g.createRadialGradient(0, 0, 1, 0, 0, 19);
  aura.addColorStop(0, jade + 'aa');
  aura.addColorStop(1, jade + '00');
  g.fillStyle = aura;
  g.fillRect(-19, -19, 38, 38);
  poly(
    [
      [-9, -1],
      [-5, -6],
      [2, -6],
      [10, 0],
      [2, 6],
      [-5, 6],
    ],
    '#97774d',
    '#132927',
    1.3,
    g,
  );
  poly(
    [
      [-9, 0],
      [-5, -5],
      [2, -5],
      [10, 0],
      [0, -1],
    ],
    '#efdbb4',
    null,
    1,
    g,
  );
  poly(
    [
      [-6, 0],
      [0, -4],
      [7, 0],
      [0, 4],
    ],
    '#133b37',
    '#d1b67f',
    1,
    g,
  );
  poly(
    [
      [-4, 0],
      [0, -2.7],
      [6, 0],
      [0, 2.7],
    ],
    jade,
    null,
    1,
    g,
  );
  poly(
    [
      [-2, 0],
      [0, -2],
      [5, 0],
      [0, 0.6],
    ],
    light,
    null,
    1,
    g,
  );
}

// The shot is drawn pointing along +x (the canvas is turned to its heading before).
const LOOKS = {
  mage(c, t, s, reach) {
    comet(ctx, t, s, reach, c === '#ff466e');
  },
  // Soul-skull: a green ghost face with hollow eyes, its jaw open, tendrils of soul streaming behind.
  necromancer(c, t, s) {
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = `rgba(131,233,161,${0.5 - k * 0.1})`;
      ctx.lineWidth = 5 - k;
      ctx.beginPath();
      ctx.moveTo(-4, (k - 1.5) * 4);
      for (let x = -8; x > -44; x -= 6) ctx.lineTo(x, (k - 1.5) * 4 + Math.sin(x * 0.25 + t * 14 + k + s) * (3 + -x * 0.12));
      ctx.stroke();
    }
    glow(0, 0, 24, c, 0.7);
    const jaw = 2 + Math.abs(Math.sin(t * 12 + s)) * 3;
    poly(
      [
        [-8, -7],
        [3, -9],
        [9, -4],
        [10, 2],
        [4, 4 + jaw],
        [-2, 4 + jaw],
        [-7, 3],
      ],
      '#d8ffe4',
      '#2a5a3a',
      1.2,
    );
    dot(1, -3, 2.4, '#123a24');
    dot(6, -1.5, 2, '#123a24');
    glow(1, -3, 5, '#9affc0', 0.9);
    glow(6, -1.5, 4, '#9affc0', 0.9);
    ctx.strokeStyle = '#2a5a3a';
    ctx.lineWidth = 1;
    for (const x of [0, 3, 6]) {
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x, 4 + jaw);
      ctx.stroke();
    }
  },
  // Sword wave: two crescents, the inner one bright, with speed streaks behind and a glint running along the edge.
  warrior(c, t, s) {
    for (let k = -2; k <= 2; k++) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = k % 2 ? '#fff0d8' : c;
      ctx.fillRect(-34 - Math.abs(k) * 6, k * 7 - 1, 22, 2);
    }
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-24, -20);
    ctx.quadraticCurveTo(26, -15, 24, 0);
    ctx.quadraticCurveTo(26, 15, -24, 20);
    ctx.quadraticCurveTo(6, 0, -24, -20);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(-14, -15);
    ctx.quadraticCurveTo(24, -10, 22, 0);
    ctx.quadraticCurveTo(24, 10, -14, 15);
    ctx.quadraticCurveTo(10, 0, -14, -15);
    ctx.fill();
    ctx.strokeStyle = '#fff6ea';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.quadraticCurveTo(30, 0, -12, 14);
    ctx.stroke();
    const g = (t * 3 + s) % 1;
    glow(18 - Math.abs(g - 0.5) * 20, (g - 0.5) * 26, 9, '#ffffff', 0.9);
  },
  // A single steel edge and two diminishing streaks, even during a sixteen-blade fan.
  knife(c, t, s, reach) {
    const phase = t * 19 + s;
    for (const j of [-1, 1]) {
      const off = j * Math.sin(phase) * 9;
      ctx.fillStyle = j < 0 ? '#45266e9c' : c + '9a';
      ctx.beginPath();
      ctx.moveTo(-reach, off);
      ctx.quadraticCurveTo(-reach * 0.56, -off + j * 8, -2, j * 3);
      ctx.quadraticCurveTo(-reach * 0.5, -off, -reach, off);
      ctx.fill();
    }
    ctx.rotate(phase);
    ctx.beginPath();
    ctx.arc(0, 0, 15.7, -2.42, -0.38);
    ctx.strokeStyle = '#f0ccffc2';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    moonKnife(1.02, c === '#ff466e');
  },
  arrow(c, t, s, reach) {
    flight(ctx, c, t, s, reach);
  },
  // Judgement: a spinning star of light in a halo, with rays that flicker.
  holy(c, t) {
    glow(0, 0, 30, '#fff1b0', 0.7);
    ctx.save();
    ctx.rotate(-t * 3);
    ctx.strokeStyle = 'rgba(255,240,170,0.6)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 12; k++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(19 + 6 * Math.abs(Math.sin(t * 8 + k)), 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.rotate(t * 6);
    const star = [];
    for (let i = 0; i < 8; i++)
      star.push([Math.cos((i * Math.PI) / 4) * (i % 2 ? 5 : 13), Math.sin((i * Math.PI) / 4) * (i % 2 ? 5 : 13)]);
    poly(star, '#fffbe0', '#e0a63a', 1.4);
  },
  // Blood orb: a dark red sphere with a bright heart, droplets circling it and a trail of drops falling away.
  hemomancer(c, t, s) {
    for (let k = 1; k <= 5; k++) {
      const u = (t * 2.5 + k / 5 + s) % 1;
      dot(-u * 36, Math.sin(k * 2.1) * 6 + u * u * 8, 2.6 * (1 - u) + 0.6, `rgba(200,20,50,${1 - u})`);
    }
    glow(0, 0, 22, '#ff3559', 0.7);
    dot(0, 0, 8, '#8a0a24');
    dot(-1.5, -1.5, 5, '#ff4a6a');
    dot(-3, -3, 1.8, '#ffd0d8');
    for (let k = 0; k < 3; k++) {
      const a = t * 9 + (k * 6.283) / 3;
      dot(Math.cos(a) * 13, Math.sin(a) * 8, 2.4, '#ff6a81');
    }
  },
};
LOOKS.shadowstalker = LOOKS.knife;
LOOKS.ranger = LOOKS.arrow;

// Project the collision trajectory once so culling and drawing agree.
export function shotView(p) {
  if (!p.z && !p.slope) return p;
  let vz = 0;
  if (p.slope) {
    const { rise, run, life } = p.slope;
    const speed = Math.hypot(p.vx, p.vy);
    if ((life - p.life) * speed < run) vz = (speed * rise) / run;
  }
  return { ...project(p.x, p.y, shotHeight(p)), vz };
}

export function drawClassShot(p, at = shotView(p)) {
  const t = state.time,
    s = ((Math.abs(p.vx * 7.3 + p.vy * 3.1) % 1000) / 1000) * 6.283, // a phase of its own, so shots don't move in step
    id = p.origin || 'warrior',
    c = p.bloodBlade
      ? '#ff466e'
      : id === 'warrior'
        ? '#c48aff'
        : trialEnabled && id === 'ranger' && p.arrow
          ? '#71d9ac'
          : CLASS_DEFS[id]?.color || '#c48aff';
  ctx.save();
  if (trialEnabled && id === 'necromancer' && p.skill === 0 && !p.knife && !p.arrow && !p.holy) {
    // Homing resets slope.life each time it steers, so use the original spawn
    // clock to ease from the raised palm to chest height exactly once.
    const speed = Math.hypot(p.vx, p.vy) || 1;
    const age = Math.max(0, t - (p.born ?? t - 1));
    const distance = age * speed;
    const lift = Math.max(0, 1 - distance / 165);
    ctx.translate(at.x, at.y - 11 - (28 + (11 * p.vy) / speed) * lift * lift);
    ctx.rotate(Math.atan2(p.vy - (at.vz || 0), p.vx));
    soulbolt(ctx, t, s, p.bloodBlade, Math.min(55, 10 + distance));
    ctx.restore();
    return;
  }
  // A throw begins at the lifted hand and settles towards chest height. The
  // original spawn timestamp survives homing changes and co-op resimulation.
  const speed = Math.hypot(p.vx, p.vy) || 1;
  const travelled = speed * Math.max(0, t - (p.born ?? t - 1));
  // Lift the first stretch to the Ranger's cheek. The simulation launches 18px ahead
  // and the drawn broadhead adds 17px, so the tip lines up with the nocked mesh.
  const rangerShot = p.arrow && id === 'ranger';
  const high = rangerShot ? 30 : p.arrow ? 17 : p.knife ? 12 : id === 'mage' ? 28 : 0;
  if (trialEnabled && high) {
    const muzzle = Math.max(0, 1 - travelled / (rangerShot ? 240 : 175));
    ctx.translate(at.x, at.y - 11 - (high + ((rangerShot ? 3 : 12) * p.vy) / speed) * muzzle * muzzle);
  } else ctx.translate(at.x, at.y);
  ctx.rotate(Math.atan2(p.vy - (at.vz || 0), p.vx));
  ctx.lineJoin = 'round';
  const look = p.knife ? 'knife' : p.arrow ? 'arrow' : p.holy ? 'holy' : LOOKS[id] ? id : 'warrior';
  if (p.poison) {
    ctx.strokeStyle = '#97db6788';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, Math.sin(t * 29 + s) * 7, -39, 0);
    ctx.stroke();
    dot(-9, 0, 2.2, '#c2f881');
  }
  // Draw the taper in projected velocity space. Stop short for slow shots.
  if (look === 'warrior' || look === 'holy' || look === 'hemomancer' || look === 'necromancer') {
    const length = Math.min(74, 0.12 * Math.hypot(p.vx, p.vy - (at.vz || 0)));
    const tail = ctx.createLinearGradient(-length, 0, 0, 0);
    tail.addColorStop(0, 'transparent');
    tail.addColorStop(1, c);
    ctx.globalAlpha = 0.67;
    ctx.beginPath();
    const wave = Math.sin(t * 18 + s) * 7;
    ctx.moveTo(-length, wave);
    ctx.quadraticCurveTo(-length * 0.48, -wave - 4, 1, -9);
    ctx.lineTo(1, 9);
    ctx.quadraticCurveTo(-length * 0.48, -wave + 4, -length, wave);
    ctx.fillStyle = tail;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  LOOKS[look](c, t, s, Math.min(73, travelled + 13));
  ctx.restore();
}

// The solid head marks the collision centre. Dark edging keeps the shot legible
// against both snow and fire. No shadowBlur passes in crowded bullet waves.
export function drawHostileShot(p) {
  const c = p.glow || (p.arenaShot ? '#b17dff' : p.blood ? '#fc204b' : p.damage > 10 ? '#8ddfff' : '#ff657a');
  const r = p.r,
    t = state.time;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.vy - (p.vz || 0), p.vx));
  const length = Math.min(6 * r, Math.hypot(p.vx, p.vy - (p.vz || 0)) * 0.1);
  ctx.globalAlpha = 0.6;
  poly(
    [
      [-length, 0],
      [-length * 0.45, -0.37 * r],
      [-length * 0.68, -r],
      [0, -r * 0.72],
      [0, r * 0.72],
      [-length * 0.82, r],
      [-length * 0.48, 0.28 * r],
    ],
    c,
  );
  ctx.globalAlpha = 1;
  dot(0, 0, r + 1.5, '#32112e');
  dot(0, 0, r, c);
  if (p.arenaShot) {
    ctx.rotate(t * 5);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      poly(
        [
          [r * 0.51, -r * 0.44],
          [r * 1.53, 0],
          [r * 0.47, r * 0.38],
        ],
        '#f3d7ff',
      );
    }
  } else if (p.blood) {
    dot(0, 1, r * 0.71, '#8b0f35');
    dot(r * 0.27, -r * 0.29, r * 0.32, '#ffe5da');
  } else {
    poly(
      [
        [-r * 0.91, 0],
        [0, -r * 0.67],
        [r * 1.26, 0],
        [0, r * 0.67],
      ],
      '#fffdf2',
    );
    dot(0, 0, r * 0.4, '#ffffff');
  }
  ctx.restore();
}
