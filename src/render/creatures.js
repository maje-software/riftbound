// Cows, dogmonkeys and regular enemies.
import { paintFieldActor } from './procession.js';
import { drawWildling } from './wildlings.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { fightOf } from '../encounters/fights.js';
import { drawGateGuard } from '../encounters/gate.draw.js';
import { ctx } from './canvas.js';
import { encounterArt } from './encounterArt.js';
import { piece, motion, ink, ivory } from './foeRig.js';
import { line, oval } from './horses.js';
import { drawRealmMob } from './realmMobs.js';
import { shadowSprite } from './trees.js';

// A cow: outlined like the other creatures, spotted by its own seed, grazing, walking, flicking ears and tail,
// rearing before it kicks (cow.windup) and flashing when hit.
const cowInk = '#1d1427';
function cowPath(points, fill, width = 1.6) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = cowInk;
  ctx.lineWidth = width;
  ctx.stroke();
}
function cowOval(x, y, rx, ry, fill, rot = 0, width = 1.6) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, 6.283);
  ctx.fillStyle = fill;
  ctx.fill();
  if (width) {
    ctx.strokeStyle = cowInk;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
export function drawCow(cow) {
  const pose = motion(cow, Math.cos(cow.facing || 0)),
    t = pose.tide,
    gait = pose.walk,
    stride = pose.phase,
    kick = Math.max(0, ((cow.kickCd || 0) - 1.28) / 0.22),
    dir = Math.cos(cow.facing || 0) < 0 ? -1 : 1,
    graze = (1 - gait) * (cow.ai?.state === 'neutral' ? Math.max(0, Math.sin(t * 0.4)) : 0),
    rear = cow.windup > 0 ? Math.sin(Math.min(1, 1 - cow.windup / 0.45) * Math.PI * 0.5) : kick * kick,
    flash = cow.hit > 0,
    hide = flash ? '#fffbea' : '#f3ecdc',
    spot = flash ? '#c9b9a6' : '#3f342c',
    shade = flash ? '#efe3cf' : '#cfc3ab';
  ctx.drawImage(shadowSprite, cow.x - 30, cow.y + 3, 60, 22);
  ctx.save();
  ctx.translate(cow.x, cow.y + 2);
  const lit = paintFieldActor(ctx, cow, 'cow', pose, cow.facing, 1, 12, rear, kick);
  if (!lit) {
    ctx.scale(dir * 0.92, 0.92);
    ctx.lineJoin = ctx.lineCap = 'round';
    // Rearing: the front lifts and the cow leans back on its hind legs.
    ctx.translate(-14, 14);
    ctx.rotate(-rear * 0.32);
    ctx.translate(14, -14);
    const bob = Math.abs(Math.sin(stride)) * 1.6 * gait;
    ctx.translate(0, -bob);
    // Legs: far pair first, darker; hooves; each leg bends at the knee as it swings.
    const leg = (x, phase, far) => {
      const swing = Math.sin(stride + phase) * 5 * gait + (x > 0 ? 12 * kick : 0),
        lift = Math.max(0, Math.cos(stride + phase)) * 3 * gait;
      const c = far ? shade : hide;
      cowPath(
        [
          [x - 3.6, 2],
          [x + 3.6, 2],
          [x + 3 + swing * 0.5, 10],
          [x + 2.8 + swing, 17 - lift],
          [x - 2.8 + swing, 17 - lift],
          [x - 3 + swing * 0.5, 10],
        ],
        c,
        1.4,
      );
      cowPath(
        [
          [x - 3 + swing, 16 - lift],
          [x + 3 + swing, 16 - lift],
          [x + 3.4 + swing, 20 - lift],
          [x - 3.4 + swing, 20 - lift],
        ],
        '#2b221c',
        1.2,
      );
    };
    leg(-15, Math.PI, true);
    leg(11, 0, true);
    // Tail with a tuft, swishing.
    const swish = Math.sin(t * 2.3) * 5 + Math.sin(t * 5.1) * 1.5;
    ctx.strokeStyle = cowInk;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.quadraticCurveTo(-32, -2 + swish * 0.3, -31 + swish * 0.4, 10);
    ctx.stroke();
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    cowOval(-31 + swish * 0.4, 12, 3, 4.4, spot, 0, 1.2);
    // Body: a barrel with a belly shadow, spots placed by the cow's own seed, an udder.
    cowPath(
      [
        [-25, -10],
        [-18, -17],
        [6, -18],
        [20, -14],
        [24, -4],
        [20, 6],
        [-4, 9],
        [-22, 6],
        [-27, -2],
      ],
      hide,
      2,
    );
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shade;
    ctx.fillRect(-30, 1, 60, 10);
    for (let i = 0; i < 4; i++) {
      const h = Math.sin(cow.phase * 91.7 + i * 12.9) * 0.5 + 0.5,
        k = Math.sin(cow.phase * 47.3 + i * 7.7) * 0.5 + 0.5;
      ctx.beginPath();
      ctx.ellipse(-20 + i * 12 + h * 5, -12 + k * 12, 5 + h * 4, 4 + k * 3, h * 2, 0, 6.283);
      ctx.fillStyle = spot;
      ctx.fill();
    }
    ctx.restore();
    cowOval(4, 8, 5, 3, '#f0b8b0', 0, 1.2);
    leg(-11, 0, false);
    leg(15, Math.PI, false);
    // Neck and head: lowered to graze, raised when walking or angry.
    const hx = 25,
      hy = -12 + graze * 14 - rear * 2;
    cowPath(
      [
        [14, -16],
        [hx - 2, hy - 6],
        [hx + 5, hy + 6],
        [18, 2],
      ],
      hide,
      1.8,
    );
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(graze * 0.55 - rear * 0.2);
    // Ears flick now and then.
    const flick = Math.max(0, Math.sin(t * 1.7)) ** 12 * 0.6;
    cowPath(
      [
        [-3, -6],
        [-13, -10 - flick * 6],
        [-6, -2],
      ],
      shade,
      1.3,
    );
    // Horns.
    cowPath(
      [
        [0, -8],
        [3, -15],
        [6, -16],
        [4, -8],
      ],
      '#efe3c2',
      1.2,
    );
    cowPath(
      [
        [-6, -8],
        [-6, -15],
        [-3, -16],
        [-2, -8],
      ],
      '#d9caa6',
      1.2,
    );
    // Head and pink muzzle.
    cowPath(
      [
        [-6, -9],
        [6, -10],
        [12, -2],
        [13, 6],
        [3, 9],
        [-5, 4],
      ],
      hide,
      1.8,
    );
    cowOval(-1, -6, 3.4, 2.4, spot, 0.4, 0);
    cowOval(9.5, 5, 5.4, 4.2, flash ? '#ffd8d0' : '#e9a9a0', 0, 1.3);
    cowOval(8, 4.6, 0.9, 1.2, '#5a2a26', 0, 0);
    cowOval(11.5, 4.6, 0.9, 1.2, '#5a2a26', 0, 0);
    // Eye: angry red while fighting, blinks otherwise.
    const angry = cow.ai?.state === 'combat',
      blink = !angry && t % 4.3 < 0.12;
    if (blink) {
      ctx.strokeStyle = cowInk;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(1.5, -3);
      ctx.lineTo(5.5, -3);
      ctx.stroke();
    } else {
      cowOval(3.6, -3, 2, 2.2, '#fff', 0, 0.9);
      cowOval(4.2, -2.8, 1.1, 1.3, angry ? '#c22a2a' : '#1c120c', 0, 0);
      if (angry) {
        ctx.strokeStyle = cowInk;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0.5, -6.5);
        ctx.lineTo(6.5, -4.6);
        ctx.stroke();
      }
    }
    ctx.restore();
    // A bell on a red collar, swinging as it walks.
    const ring = Math.sin(stride) * 3 * gait + Math.sin(t * 1.3) * 0.8;
    ctx.strokeStyle = '#a3322a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, -12);
    ctx.lineTo(20, 0);
    ctx.stroke();
    cowPath(
      [
        [20 + ring - 3, 1],
        [20 + ring + 3, 1],
        [20 + ring + 4.4, 7],
        [20 + ring - 4.4, 7],
      ],
      '#e0b24a',
      1.2,
    );
  }
  if (cow.interactPulse > 0) {
    ctx.strokeStyle = `rgba(255,235,180,${cow.interactPulse / 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32 + 8 * (1 - cow.interactPulse / 0.7), 20 + 5 * (1 - cow.interactPulse / 0.7), 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.restore();
  // A kick is coming: a red ring like every other foe's warning.
  if (cow.windup > 0) {
    ctx.strokeStyle = '#ff435f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cow.x, cow.y + 8, 34, 15, 0, 0, 6.283);
    ctx.stroke();
  }
  // Health bar like other creatures, red once it fights back.
  const barW = 38,
    barY = cow.y - (lit ? 42 : 34);
  ctx.fillStyle = '#190e1c';
  ctx.fillRect(cow.x - barW / 2 - 1, barY - 1, barW + 2, 5);
  ctx.fillStyle = cow.ai?.state === 'combat' ? '#e44c55' : '#8cc66b';
  ctx.fillRect(cow.x - barW / 2, barY, barW * clamp(cow.hp / cow.max, 0, 1), 3);
}

// A swooping bat-hound. The near wing folds over the shoulder while the far one stretches over the tail.
let sail, rib;
function drawDogmonkey(e) {
  const a = motion(e, Math.cos(e.face)),
    t = a.tide,
    flap = Math.sin(t * 10),
    call = Math.min(1, (e.arrival || 0) / 2);
  const draw = e.windup > 0 ? Math.max(0, 1 - e.windup / 0.32) : 0,
    dive = Math.max(0, ((e.attackIn || 0) - 1.02) / 0.23);
  ctx.drawImage(shadowSprite, e.x - 24, e.y - 5, 48, 22);
  if (e.arrival > 0 || e.windup > 0) {
    ctx.strokeStyle = e.arrival > 0 ? '#c74e80' : '#ff435f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 24 + 24 * call, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(e.x, e.y - 8 - 2 * flap - call * 10);
  ctx.globalAlpha *= 1 - call * 0.85;
  if (!paintFieldActor(ctx, e, 'dogmonkey', a, e.face, 1, 15, draw, dive)) {
    ctx.scale(a.facing, 1);
    ctx.translate(6 * dive - 5 * draw - 4 * a.hit, -4 * draw + 5 * dive);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.rotate(0.19 * dive - 0.2 * draw - 0.15 * a.hit);
    const wing = (near) => {
      ctx.save();
      ctx.translate(near ? -3 : 3, -4);
      ctx.scale(near ? 0.91 : -0.8, near ? 0.94 : 0.84);
      ctx.rotate(0.56 * flap + 0.15 * Math.cos(10 * t) + (near ? 0 : 0.22) + 0.29 * draw - 0.63 * dive);
      ctx.fillStyle = near ? '#b43256' : '#792749';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fill(sail);
      ctx.stroke(sail);
      ctx.fillStyle = near ? '#ff8567' : '#f45557';
      ctx.fill(rib);
      ctx.restore();
    };
    wing(false);
    ctx.save();
    ctx.translate(-10, 0);
    ctx.rotate(0.17 * Math.sin(5 * t));
    piece('M1 4C-22 19 -33 -5 -20 -7C-10 -10 -10 2 -18 0C-13 -4 -23 -6 -22 0Q-19 9 0 0Z', '#a0647b', 1.3);
    ctx.restore();
    for (const side of [-1, 1]) {
      const x = 3 * side + 6 * dive,
        y = side * 2 * Math.sin(t * 8);
      line(ink, 5.8, [-8 + x, -1], [-11 + x, 8 + y], [-5 + x, 11 + y]);
      line('#875177', 3, [-8 + x, -1], [-11 + x, 8 + y], [-5 + x, 11 + y]);
      line(ink, 6, [3, -1], [3 + x, 7], [11 + x, 9 + y]);
      line('#bb626d', 3, [3, -1], [3 + x, 7], [11 + x, 9 + y]);
      line(ivory, 1.8, [11 + x, 9 + y], [16 + x, 7 + y]);
    }
    piece('M-14 2Q-13 -11 -1 -9L9 -11L7 6Q-5 9 -14 2Z', '#542d50');
    wing(true);
    ctx.translate(10 + 3 * dive, -4);
    ctx.rotate(0.14 * a.breath);
    piece('M-6 0L-10 -16L1 -10L10 -14L11 -3L18 1L14 8L6 9L-1 6L-6 8L-5 3L-12 3Z', a.hit > 0.1 ? ivory : '#613550');
    piece('M-8 -13L-1 -9L-5 -5ZM1 -9L9 -12L9 -9Z', '#ff7758', 0);
    piece('M-7 -3L9 -4L10 -1L13 4L3 6Z', ink, 0);
    oval(3, -1, 3, 1.5, '#ff3153', 0.33);
    oval(4, -1, 1, 1, ivory);
    ctx.save();
    ctx.translate(6, 4);
    ctx.rotate(0.65 * draw + 0.17 * dive);
    piece('M-4 0L10 0L8 5L2 6Z', '#fd6754', 1.1);
    ctx.restore();
    piece('M-3 2Q6 1 12 -1L18 2L15 5L8 5L7 10L4 5Z', '#e89a84', 1.2);
    piece('M12 -1L18 0L17 4L14 3Z', ink, 0);
    piece('M4 4L8 4L7 10Z', ivory, 0.7);
  }
  ctx.restore();
  ctx.fillStyle = ink;
  const barY = e.y - 62 - call * 10;
  ctx.fillRect(e.x - 20, barY, 40, 5);
  ctx.fillStyle = '#ff5279';
  ctx.fillRect(e.x - 19, barY + 1, 38 * clamp(e.hp / e.max, 0, 1), 3);
}
export function drawCreature(e) {
  const art = encounterArt()[fightOf(e)?.id];
  if (art) {
    art.mob(e);
    return;
  }
  if (e.kind === 'dogmonkey') {
    drawDogmonkey(e);
    return;
  }
  if (drawRealmMob(e)) return;
  if (e.kind === 'covenantGuard') {
    drawGateGuard(e);
    return;
  }
  drawWildling(e);
}

// Runs once at startup, called by main.js.

export function setupCreatures() {
  sail = new Path2D('M0 1L-9 -17Q-15 -23 -31 -17Q-17 -17 -25 -4Q-15 -10 -14 2Q-10 -6 0 1Z');
  rib = new Path2D('M-2 0L-10 -16Q-14 -20 -25 -18L-15 -17L-21 -10L-12 -15L-14 -4L-9 -13Z');
}
