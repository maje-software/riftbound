// Cows, dogmonkeys and regular enemies.
import { drawWildling } from './wildlings.js';
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { fightOf } from '../encounters/fights.js';
import { drawGateGuard } from '../encounters/gate.draw.js';
import { ctx } from './canvas.js';
import { encounterArt } from './encounterArt.js';
import { terrainCanvas } from './ground.js';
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
  const t = state.time + cow.phase,
    moving = cow.lastX !== undefined && Math.hypot(cow.x - cow.lastX, cow.y - cow.lastY) > 0.05;
  cow.lastX = cow.x;
  cow.lastY = cow.y;
  cow.gait = (cow.gait || 0) + ((moving ? 1 : 0) - (cow.gait || 0)) * 0.12;
  const gait = cow.gait,
    stride = (cow.walkPhase || 0) * 7,
    dir = Math.cos(cow.facing || 0) < 0 ? -1 : 1,
    graze = (1 - gait) * (cow.ai?.state === 'neutral' ? Math.max(0, Math.sin(t * 0.4)) : 0),
    rear = cow.windup > 0 ? Math.sin(Math.min(1, 1 - cow.windup / 0.45) * Math.PI * 0.5) : 0,
    flash = cow.hit > 0,
    hide = flash ? '#fffbea' : '#f3ecdc',
    spot = flash ? '#c9b9a6' : '#3f342c',
    shade = flash ? '#efe3cf' : '#cfc3ab';
  ctx.drawImage(shadowSprite, cow.x - 30, cow.y + 3, 60, 22);
  ctx.save();
  ctx.translate(cow.x, cow.y + 2);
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
    const swing = Math.sin(stride + phase) * 5 * gait,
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
  const ring = Math.sin(stride * 0.5) * 3 * gait + Math.sin(t * 1.3) * 0.8;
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
    barY = cow.y - 34;
  ctx.fillStyle = '#190e1c';
  ctx.fillRect(cow.x - barW / 2 - 1, barY - 1, barW + 2, 5);
  ctx.fillStyle = cow.ai?.state === 'combat' ? '#e44c55' : '#8cc66b';
  ctx.fillRect(cow.x - barW / 2, barY, barW * clamp(cow.hp / cow.max, 0, 1), 3);
}
let dogmonkeySprites;
function drawDogmonkey(e) {
  const bob = 4 + Math.sin(state.time * 10 + e.phase) * 3,
    frame = Math.floor((state.time * 18 + e.phase) * 1) % 8;
  ctx.drawImage(shadowSprite, e.x - 25, e.y - 9, 50, 24);
  if (e.arrival > 0 || e.windup > 0) {
    ctx.strokeStyle = e.arrival > 0 ? '#c74e80' : '#ff435f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 24 + (e.arrival > 0 ? e.arrival * 12 : 0), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(e.x, e.y - bob);
  ctx.rotate(e.face);
  ctx.globalAlpha = e.arrival > 0 ? 1 - e.arrival * 0.6 : e.hit > 0 ? 0.65 : 1;
  ctx.drawImage(dogmonkeySprites[frame], -54, -48);
  ctx.restore();
  ctx.fillStyle = '#251821';
  ctx.fillRect(e.x - 20, e.y - 33, 40, 4);
  ctx.fillStyle = '#ff5279';
  ctx.fillRect(e.x - 20, e.y - 33, 40 * clamp(e.hp / e.max, 0, 1), 4);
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
  dogmonkeySprites = Array.from({ length: 8 }, (_, frame) => {
    const c = terrainCanvas(112, 100),
      g = c.getContext('2d');
    g.translate(54, 48);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    const flap = Math.sin((frame * Math.PI) / 4),
      tip = 29 + flap * 13;
    // bat wings, blood-red membranes, clawed tips
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(1, sign);
      g.fillStyle = '#3b182b';
      g.strokeStyle = '#130e20';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-7, 4);
      g.quadraticCurveTo(-24, 17, -32, tip);
      g.lineTo(-13, tip - 7);
      g.quadraticCurveTo(-9, tip - 17, 0, tip - 5);
      g.quadraticCurveTo(0, 16, 9, 8);
      g.closePath();
      g.fill();
      g.stroke();
      g.strokeStyle = '#a04358';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(-8, 5);
      g.lineTo(-32, tip);
      g.moveTo(-8, 5);
      g.lineTo(-13, tip - 7);
      g.moveTo(-8, 5);
      g.lineTo(0, tip - 5);
      g.stroke();
      g.restore();
    }
    // long curled monkey tail, wiry limbs and fur
    g.strokeStyle = '#211723';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-14, 0);
    g.bezierCurveTo(-45, 11, -44, -27, -26, -24);
    g.quadraticCurveTo(-16, -23, -22, -14);
    g.stroke();
    g.strokeStyle = '#8b5266';
    g.lineWidth = 1;
    g.stroke();
    for (const sign of [-1, 1]) {
      g.strokeStyle = '#59404b';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-11, sign * 6);
      g.lineTo(-19, sign * 16);
      g.lineTo(-10, sign * 20);
      g.moveTo(8, sign * 7);
      g.lineTo(18, sign * 15);
      g.lineTo(24, sign * 13);
      g.stroke();
      g.strokeStyle = '#c2adac';
      g.lineWidth = 1.3;
      for (let n = 0; n < 3; n++) {
        g.beginPath();
        g.moveTo(23, sign * (12 + n * 2));
        g.lineTo(27, sign * (12 + n * 2));
        g.stroke();
      }
    }
    g.fillStyle = '#302735';
    g.beginPath();
    g.ellipse(-3, 0, 20, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#6b4857';
    g.beginPath();
    g.ellipse(-2, -3, 13, 6, 0, 0, Math.PI * 2);
    g.fill();
    // dog head, pointed ears, monkey cheek ruff and glowing red eyes
    g.fillStyle = '#291c2b';
    g.beginPath();
    g.moveTo(8, -8);
    g.lineTo(3, -20);
    g.lineTo(19, -12);
    g.lineTo(25, -8);
    g.lineTo(35, -4);
    g.lineTo(36, 5);
    g.lineTo(20, 10);
    g.lineTo(5, 15);
    g.lineTo(9, 7);
    g.closePath();
    g.fill();
    g.fillStyle = '#8b6570';
    g.beginPath();
    g.ellipse(26, 0, 12, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#110d17';
    g.fillRect(33, -3, 5, 6);
    g.fillStyle = '#ff365d';
    g.beginPath();
    g.arc(18, -6, 3, 0, Math.PI * 2);
    g.arc(18, 6, 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff0d8';
    g.beginPath();
    g.moveTo(25, 5);
    g.lineTo(28, 11);
    g.lineTo(31, 5);
    g.fill();
    return c;
  });
}
