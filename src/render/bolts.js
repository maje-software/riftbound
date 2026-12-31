// How the playable classes' shots look in flight: the mage's arcane comet, the necromancer's howling soul-skull, the
// warrior's sword wave, the shadowstalker's knives with afterimages, the ranger's arrows with wind lines
// and the hemomancer's blood orb. Trails follow from the velocity and the time, so a shot needs no history. Looks only.
import { hostileArrow } from './wildSteel.js';
import { enchantedShot, weaponLight } from './weaponEffects.js';
import { moonKnife } from './shadowArts.js';
import { state } from '../core/state.js';
import { shotHeight } from '../player/strike.js';
import { CLASS_DEFS } from '../player/classes.js';
import { project } from '../core/projection.js';
import { poly } from './battlePaint.js';
import { ctx, canvas, W, onSurface, stillCanvas } from './canvas.js';
import { shelf } from './pictures.js';
import { keep, linear, tinted } from './gradients.js';
import { glow as anyGlow } from './landscape.js';

// Sub-pixel sparks keep the same falloff without uploading a 96px halo at every point along the tail.
const stops = [
  [0, 'ff'],
  [0.34, '72'],
  [1, '00'],
];
function glow(x, y, r, c, alpha) {
  if (c.length !== 7 || c[0] !== '#') return anyGlow(x, y, r, c, alpha);
  const before = ctx.globalAlpha;
  ctx.globalAlpha *= alpha;
  tinted(ctx, x, y, r, c, stops);
  ctx.globalAlpha = before;
}

const dot = (x, y, r, c) => {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.283);
  ctx.fill();
};

// Only the material parts are shared. Streaks, glints, runes and afterimages still move independently.
// Keys include the fixed palette or weapon variant, never the shot, time, angle, position or velocity.
// Prefilter small stamps once for distant cameras. Sampling a two-pixel shaft directly from a 2x
// texture at raid zoom can turn it into a dotted line. A high-DPI close-up keeps the larger original.
const distant = shelf(),
  regular = shelf(),
  close = shelf();
function stamp(key, left, half, width, paint, value, r, kind) {
  const density = canvas.width / W;
  const size = density < 0.85 ? 1 : density > 2 ? 4 : 2;
  const arsenal = size === 1 ? distant : size === 2 ? regular : close;
  let tile = arsenal.find(key);
  if (!tile) {
    tile = arsenal.keep(key, () => {
      const scale = Math.max(2, size);
      const image = stillCanvas(width * scale, half * 2 * scale);
      const brush = image.getContext('2d');
      brush.setTransform(scale, 0, 0, scale, left * scale, half * scale);
      brush.lineJoin = 'round';
      onSurface(brush, () => paint(value, r, kind));
      if (size === scale) return image;
      const filtered = stillCanvas(width, half * 2);
      filtered.getContext('2d').drawImage(image, 0, 0, width, half * 2);
      return filtered;
    });
  }
  ctx.drawImage(tile, -left, -half, width, half * 2);
}

function bolt() {
  const wake = linear(-60, 0, 6, 0, '#42eeff00', '#abf7ff');
  poly(
    [
      [-64, -7],
      [4, -2],
      [8, 0],
      [4, 2],
      [-64, 7],
      [-18, 0],
    ],
    wake,
  );
  poly(
    [
      [-27, -3],
      [-3, -3],
      [2, 0],
      [-3, 3],
      [-27, 3],
    ],
    '#677489',
    '#101626',
    1.5,
  );
  poly(
    [
      [-8, -7],
      [11, 0],
      [-8, 7],
      [-4, 0],
    ],
    '#d7ffff',
    '#131d32',
    1.5,
  );
  for (const d of [-1, 1])
    poly(
      [
        [-33, d * 6],
        [-22, d * 6],
        [-15, 0],
        [-26, 0],
      ],
      '#51cefb',
      '#0a344b',
    );
  ctx.fillStyle = '#e9ffff';
  ctx.fillRect(-24, -2, 26, 1.5);
}
function bullet() {
  const streak = linear(-106, 0, 4, 0, '#e9492b00', '#ff9d26');
  poly(
    [
      [-106, 0],
      [1, -4],
      [4, 0],
      [1, 4],
    ],
    streak,
  );
  glow(0, 0, 15, '#ff9d27', 0.85);
  poly(
    [
      [-9, -3],
      [3, -3],
      [8, 0],
      [3, 3],
      [-9, 3],
    ],
    '#ffcc69',
    '#58212b',
    1.2,
  );
  poly(
    [
      [-56, 0],
      [3, -1.6],
      [7, 0],
      [3, 1.6],
    ],
    '#ffffcf',
  );
}
// These three very small shapes are faster as reusable paths than as rotated textures.
// Keep the thin feathering and the glint at the final display resolution.
const wake = new Path2D('M-79 -1L8 -4L14 0L8 4Z');
const head = new Path2D('M10 -4.5L21 0L10 4.5L12 0Z');
const fins = new Path2D('M-17 -6L-10 -1L-10 1L-17 6L-13 0Z');
function halo() {
  return keep('arrow glint', () => {
    const glint = ctx.createRadialGradient(16, -1, 0, 16, -1, 6);
    glint.addColorStop(0, '#ffffff');
    glint.addColorStop(0.34, '#ffffff72');
    glint.addColorStop(1, '#ffffff00');
    return glint;
  });
}
let lastColor, lastWake;
function arrowTail(c) {
  if (lastColor !== c) {
    lastWake = linear(-74, 0, 13, 0, '#b4fb9600', c);
    lastColor = c;
  }
  ctx.globalAlpha = 0.74;
  ctx.fillStyle = lastWake;
  ctx.fill(wake);
}
function arrowShaft(c) {
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = c;
  ctx.fillRect(-40, -1, 26, 2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#191d28';
  ctx.fillRect(-14, -2, 26, 4);
  ctx.fillStyle = '#f2be6b';
  ctx.fillRect(-14, -1.2, 25, 2.4);
  ctx.fillStyle = '#e8f2ff';
  ctx.fill(head);
  ctx.strokeStyle = '#3b4152';
  ctx.lineWidth = 1;
  ctx.stroke(head);
  ctx.fillStyle = c;
  ctx.fill(fins);
  ctx.strokeStyle = '#22301a';
  ctx.lineWidth = 0.8;
  ctx.stroke(fins);
}
function blade(c) {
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
}
function heart() {
  glow(0, 0, 22, '#ff3559', 0.7);
  dot(0, 0, 8, '#8a0a24');
  dot(-1.5, -1.5, 5, '#ff4a6a');
  dot(-3, -3, 1.8, '#ffd0d8');
}
function runes(c) {
  ctx.strokeStyle = c;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, 6.283);
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    poly(
      [
        [12, -3],
        [16, 0],
        [12, 3],
        [10, 0],
      ],
      '#e8fbff',
    );
  }
}
function knife(k) {
  ctx.globalAlpha = k ? 0.41 / k : 1;
  ctx.beginPath();
  ctx.arc(0, 0, 16, -2.52, -0.38);
  ctx.strokeStyle = k ? '#763acd' : '#ebc4ff';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  moonKnife(1 - 0.1 * k);
}

// The shot is drawn pointing along +x (the canvas is turned to its heading before).
const LOOKS = {
  bolt() {
    stamp('bolt', 68, 10, 84, bolt);
  },
  bullet() {
    stamp('bullet', 108, 17, 126, bullet);
  },
  // Arcane comet: a bright core in a turning ring of runes, a tail of fading orbs and sparks peeling off.
  mage(c, t, s) {
    for (let k = 1; k <= 7; k++) {
      const f = k / 7;
      glow(-k * 8, Math.sin(t * 20 + k * 1.3 + s) * 3 * f, 15 * (1 - f) + 4, c, 0.55 * (1 - f));
    }
    for (let k = 0; k < 4; k++) {
      const u = (t * 3 + k / 4 + s) % 1;
      dot(-u * 46, Math.sin(k * 2.4 + s) * 14 * u, 1.8 * (1 - u) + 0.4, '#e8fbff');
    }
    // Interlaced tails follow the actual projectile heading.
    for (const n of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) ctx.lineTo(-i * 5, Math.sin(t * 28 + s + i * 0.67) * n * (10 - i * 0.8));
      ctx.strokeStyle = n < 0 ? '#c586ff' : '#beffff';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    glow(0, 0, 26, c, 0.85);
    ctx.save();
    ctx.rotate(t * 7);
    stamp('runes' + c, 18, 18, 36, runes, c);
    ctx.restore();
    dot(0, 0, 6.5, '#f4fdff');
    dot(1.5, -1.5, 2.6, '#ffffff');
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
    stamp('wave' + c, 50, 23, 80, blade, c);
    const g = (t * 3 + s) % 1;
    glow(18 - Math.abs(g - 0.5) * 20, (g - 0.5) * 26, 9, '#ffffff', 0.9);
  },
  // Thrown knife: spinning, with three fading afterimages and a wisp of dark smoke.
  knife(c, t, s) {
    const spin = t * 22 + s;
    glow(0, 0, 26, '#8b47fc', 0.65);
    for (let k = 2; k >= 0; k--) {
      ctx.save();
      ctx.translate(-k * 11, 0);
      ctx.rotate(spin - k * 0.55);
      stamp('knife' + k, 20, 19, 40, knife, k);
      ctx.restore();
    }
  },
  // Arrow: shaft, steel head with a glint, fletching, and wind lines peeling away behind it.
  arrow(c, t, s) {
    // A compressed bow wave behind the arrowhead and feathered gradient tail.
    arrowTail(c);
    const arc = 7 + 2 * Math.sin(t * 24 + s);
    ctx.beginPath();
    for (const d of [-1, 1]) {
      const bend = d * arc;
      ctx.moveTo(-35, bend);
      ctx.quadraticCurveTo(2, bend * 1.66, 18, 0);
    }
    ctx.strokeStyle = '#dcffc8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235,245,255,0.45)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const u = (t * 4 + k / 3 + s) % 1,
        y = (k - 1) * 6 * (0.4 + u);
      ctx.globalAlpha = 0.6 * (1 - u);
      ctx.beginPath();
      ctx.moveTo(-18 - u * 30, y);
      ctx.lineTo(-30 - u * 40, y * 1.4);
      ctx.stroke();
    }
    arrowShaft(c);
    const sparkle = (1 + Math.sin(t * 27 + s * 10)) * 0.5;
    ctx.globalAlpha = 0.35 + 0.56 * sparkle;
    ctx.fillStyle = halo();
    ctx.fillRect(10, -7, 12, 12);
    ctx.globalAlpha = 1;
    const h = sparkle * 8;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(16, -h);
    ctx.lineTo(17, -1);
    ctx.lineTo(22, 0);
    ctx.lineTo(17, 1);
    ctx.lineTo(16, h);
    ctx.lineTo(15, 1);
    ctx.lineTo(10, 0);
    ctx.lineTo(15, -1);
    ctx.fill();
  },
  // Blood orb: a dark red sphere with a bright heart, droplets circling it and a trail of drops falling away.
  hemomancer(c, t, s) {
    for (let k = 1; k <= 5; k++) {
      const u = (t * 2.5 + k / 5 + s) % 1;
      dot(-u * 36, Math.sin(k * 2.1) * 6 + u * u * 8, 2.6 * (1 - u) + 0.6, `rgba(200,20,50,${1 - u})`);
    }
    stamp('heart', 24, 24, 48, heart);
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
  if (!p.z && !p.slope && !p.saddleLife) return p;
  let vz = 0;
  if (p.slope) {
    const { rise, run, life } = p.slope;
    const speed = Math.hypot(p.vx, p.vy);
    if ((life - p.life) * speed < run) vz = (speed * rise) / run;
  }
  // Ease down from the rider's grip into the regular trajectory. Keep hit tests
  // at the usual height so the saddle never grants a shot through cover.
  const blend = p.saddleLife ? Math.max(0, 1 - (p.saddleLife - p.life) / 0.18) : 0;
  return { ...project(p.x, p.y, shotHeight(p) + 32 * blend ** 2), vz: vz - (64 / 0.18) * blend };
}

export function drawClassShot(p, at = shotView(p)) {
  const t = state.time,
    s = ((Math.abs(p.vx * 7.3 + p.vy * 3.1) % 1000) / 1000) * 6.283, // a phase of its own, so shots don't move in step
    id = p.origin || 'warrior',
    c = p.bloodBlade ? '#ff466e' : weaponLight(p.finish) || (id === 'warrior' ? '#c48aff' : CLASS_DEFS[id]?.color || '#c48aff');
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(Math.atan2(p.vy - (at.vz || 0), p.vx));
  ctx.lineJoin = 'round';
  const look = p.knife ? 'knife' : p.arrow ? p.ammo || 'arrow' : LOOKS[id] ? id : 'warrior';
  if (p.poison) {
    ctx.strokeStyle = '#97db6788';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, Math.sin(t * 29 + s) * 7, -39, 0);
    ctx.stroke();
    glow(0, 0, 13, '#ade375', 0.52);
  }
  if (p.finish && enchantedShot(ctx, p.finish, look, t, s, Math.hypot(p.vx, p.vy - (at.vz || 0)))) {
    ctx.restore();
    return;
  }
  // Draw the taper in projected velocity space. Stop short for slow shots.
  if (look !== 'ranger' && !p.arrow) {
    const length = Math.round(Math.min(74, 0.12 * Math.hypot(p.vx, p.vy - (at.vz || 0)))); // whole units: few gradients to keep
    ctx.globalAlpha = 0.67;
    ctx.beginPath();
    const wave = Math.sin(t * 18 + s) * 7;
    ctx.moveTo(-length, wave);
    ctx.quadraticCurveTo(-length * 0.48, -wave - 4, 1, -9);
    ctx.lineTo(1, 9);
    ctx.quadraticCurveTo(-length * 0.48, -wave + 4, -length, wave);
    ctx.fillStyle = linear(-length, 0, 0, 0, 'transparent', c);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  LOOKS[look](c, t, s);
  ctx.restore();
}

// The solid head marks the collision centre. Dark edging keeps the shot legible
// against both snow and fire. No shadowBlur passes and no lists of points in crowded bullet waves. lift: how high it flies.
const BARB = new Path2D('M.51 -.44L1.53 0L.47 .38Z'),
  SHARD = new Path2D('M-.91 0L0 -.67L1.26 0L0 .67Z');
export function drawHostileShot(p, lift = 0) {
  const c = p.glow || (p.arenaShot ? '#b17dff' : p.blood ? '#fc204b' : p.damage > 10 ? '#8ddfff' : '#ff657a');
  const r = p.r,
    t = state.time;
  ctx.save();
  ctx.translate(p.x, p.y - lift);
  ctx.rotate(Math.atan2(p.vy - (p.vz || 0), p.vx));
  if (p.fletching) {
    hostileArrow(p.fletching, r, t);
    ctx.restore();
    return;
  }
  const length = Math.min(6 * r, Math.hypot(p.vx, p.vy - (p.vz || 0)) * 0.1);
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-length, 0);
  ctx.lineTo(-length * 0.45, -0.37 * r);
  ctx.lineTo(-length * 0.68, -r);
  ctx.lineTo(0, -r * 0.72);
  ctx.lineTo(0, r * 0.72);
  ctx.lineTo(-length * 0.82, r);
  ctx.lineTo(-length * 0.48, 0.28 * r);
  ctx.fill();
  ctx.globalAlpha = 1;
  const kind = p.arenaShot ? 'star' : p.blood ? 'ichor' : 'shard';
  if (Number.isInteger(r) && r >= 2 && r <= 24) {
    const size = 2 * r + 3;
    stamp(kind + r + ':' + c, size, size, 2 * size, hostileCore, c, r, kind);
  } else hostileCore(c, r, kind);
  if (p.arenaShot) {
    ctx.rotate(t * 5);
    ctx.scale(r, r);
    ctx.fillStyle = '#f3d7ff';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fill(BARB);
    }
  }
  ctx.restore();
}

// Paired swept spurs at the back of each hostile core point along travel, even against matching spell colours.
const spurs = new Path2D('M-1.7 -1.28L-.44 -.98L.38 -.32L-.55 -.44Z M-1.7 1.28L-.44 .98L.38 .32L-.55 .44Z');
function hostileCore(c, r, kind) {
  ctx.save();
  ctx.scale(r, r);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.4 / r;
  ctx.strokeStyle = '#32112e';
  ctx.stroke(spurs);
  ctx.fillStyle = '#ffb487';
  ctx.fill(spurs);
  ctx.restore();
  dot(0, 0, r + 1.5, '#32112e');
  dot(0, 0, r, c);
  if (kind === 'ichor') {
    dot(0, 1, r * 0.71, '#8b0f35');
    dot(r * 0.27, -r * 0.29, r * 0.32, '#ffe5da');
  } else if (kind === 'shard') {
    ctx.scale(r, r);
    ctx.fillStyle = '#fffdf2';
    ctx.fill(SHARD);
    dot(0, 0, 0.4, '#ffffff');
  }
}
