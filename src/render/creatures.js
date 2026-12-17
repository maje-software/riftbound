// Cows, dogmonkeys and regular enemies.
import { clamp } from '../core/math.js';
import { state } from '../core/state.js';
import { drawArenaMob } from '../encounters/arena.draw.js';
import { drawBloodEntity } from '../encounters/blood.draw.js';
import { isBlood } from '../encounters/blood.js';
import { drawFrontierMob } from '../encounters/frontier.draw.js';
import { drawGateGuard } from '../encounters/gate.draw.js';
import { drawMatriarchMob } from '../encounters/matriarch.draw.js';
import { drawVoidEntity } from '../encounters/null.draw.js';
import { drawHorror } from '../encounters/ritual.draw.js';
import { ctx } from './canvas.js';
import { terrainCanvas } from './ground.js';
import { shadowSprite } from './trees.js';

export function drawCow(cow) {
  const sway = Math.sin(state.time * 0.85 + cow.phase) * 1.6;
  ctx.save();
  ctx.translate(cow.x + sway, cow.y + Math.sin(state.time * 0.65 + cow.phase) * 0.7);
  ctx.rotate((cow.facing || 0) * 0.1);
  ctx.fillStyle = '#34402a66';
  ctx.beginPath();
  ctx.ellipse(0, 13, 25, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#57483b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const gait = Math.sin((cow.walkPhase || 0) * 7);
  for (const [i, x] of [-14, -5, 8, 16].entries()) {
    const phase = gait * (i % 2 === 0 ? 1 : -1);
    ctx.beginPath();
    ctx.moveTo(x, 5);
    ctx.lineTo(x + phase * 2.6, 17 - Math.abs(phase) * 1.3);
    ctx.stroke();
  }
  ctx.fillStyle = cow.hit > 0 ? '#fff4c9' : '#eee8d7';
  ctx.beginPath();
  ctx.ellipse(-1, -1, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  if (cow.interactPulse > 0) {
    ctx.strokeStyle = `rgba(255,235,180,${cow.interactPulse / 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 30 + 8 * (1 - cow.interactPulse / 0.7), 19 + 5 * (1 - cow.interactPulse / 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#51483f';
  ctx.beginPath();
  ctx.ellipse(-10, -2, 8, 8, 0.35, 0, Math.PI * 2);
  ctx.ellipse(8, 3, 7, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9e2d2';
  ctx.beginPath();
  ctx.ellipse(19, -6, 8, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d5b6a8';
  ctx.beginPath();
  ctx.ellipse(25, -2, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#51483f';
  ctx.beginPath();
  ctx.ellipse(17, -13, 5, 3, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d8c8a4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, -14);
  ctx.lineTo(15, -19);
  ctx.moveTo(22, -14);
  ctx.lineTo(25, -18);
  ctx.stroke();
  ctx.fillStyle = '#332c28';
  ctx.beginPath();
  ctx.arc(26, -5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#51483f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -3);
  ctx.quadraticCurveTo(-31, -8, -30, -15);
  ctx.stroke();
  ctx.restore();
  // Compact health bar, matching the hostile mob presentation.
  const barW = 38,
    barY = cow.y - 28;
  ctx.fillStyle = '#241f1b';
  ctx.fillRect(cow.x - barW / 2, barY, barW, 4);
  ctx.fillStyle = '#8cc66b';
  ctx.fillRect(cow.x - barW / 2, barY, barW * clamp(cow.hp / cow.max, 0, 1), 4);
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
export function drawCreature(e, isBoss) {
  if (e.frontierMob) {
    drawFrontierMob(e);
    return;
  }
  if (e.matriarchMob) {
    drawMatriarchMob(e);
    return;
  }
  if (e.kind === 'voidEntity') {
    drawVoidEntity(e);
    return;
  }
  if (e.arenaMob) {
    drawArenaMob(e);
    return;
  }
  if (isBlood(e)) {
    drawBloodEntity(e);
    return;
  }
  if (e.kind === 'horrorGod') {
    drawHorror(e);
    return;
  }
  if (e.kind === 'dogmonkey') {
    drawDogmonkey(e);
    return;
  }
  if (e.kind === 'covenantGuard') {
    drawGateGuard(e);
    return;
  }
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.hit > 0) ctx.globalAlpha = 0.55;
  let r = e.r || 25;
  if (e.rare) {
    ctx.beginPath();
    ctx.arc(0, 0, r + 8 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd36d';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#ffc45c';
    ctx.stroke();
  }
  if (e.kind === 'demon' || e.kind === 'demonArcher') {
    const ranged = e.kind === 'demonArcher';
    ctx.fillStyle = ranged ? '#285b83' : '#8b2947';
    ctx.shadowBlur = 16;
    ctx.shadowColor = ranged ? '#39baff' : '#ff315b';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.05, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ranged ? '#4b91bd' : '#c44755';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.25);
    ctx.lineTo(-r * 1.45, -r * 1.05);
    ctx.lineTo(-r * 1.15, r * 0.35);
    ctx.lineTo(-r * 0.48, r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.45, -r * 0.25);
    ctx.lineTo(r * 1.45, -r * 1.05);
    ctx.lineTo(r * 1.15, r * 0.35);
    ctx.lineTo(r * 0.48, r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#25172a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.55);
    ctx.lineTo(-r * 0.7, -r * 1.35);
    ctx.lineTo(-r * 0.08, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.48, -r * 0.55);
    ctx.lineTo(r * 0.7, -r * 1.35);
    ctx.lineTo(r * 0.08, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff0c4';
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#ffdb75';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.12, 3.2, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.12, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'prairieProwler') {
    ctx.fillStyle = '#b88a4e';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.12, r * 0.62, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7ad6d';
    ctx.beginPath();
    ctx.ellipse(r * 0.62, -r * 0.25, r * 0.42, r * 0.38, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79563a';
    ctx.beginPath();
    ctx.moveTo(r * 0.38, -r * 0.42);
    ctx.lineTo(r * 0.34, -r * 0.95);
    ctx.lineTo(r * 0.67, -r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.45);
    ctx.lineTo(r * 0.9, -r * 0.88);
    ctx.lineTo(r * 0.98, -r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#725033';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.quadraticCurveTo(-r * 1.45, -r * 0.3, -r * 1.25, -r * 0.8);
    ctx.stroke();
    ctx.strokeStyle = '#755234';
    ctx.lineWidth = 3;
    for (const lx of [-r * 0.55, r * 0.15]) {
      ctx.beginPath();
      ctx.moveTo(lx, r * 0.35);
      ctx.lineTo(lx - 2, r * 0.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a211b';
    ctx.beginPath();
    ctx.arc(r * 0.82, -r * 0.3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = isBoss
      ? '#672e56'
      : e.kind === 'brute' || e.kind === 'boneguard'
        ? '#67405c'
        : e.kind === 'archer'
          ? '#526b55'
          : e.kind === 'skeletonArcher'
            ? '#c6c3ad'
            : e.rare
              ? '#80533e'
              : '#3e4c62';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (e.kind !== 'demon' && e.kind !== 'demonArcher') {
    ctx.shadowBlur = 0;
    ctx.fillStyle = isBoss
      ? '#672e56'
      : e.kind === 'brute' || e.kind === 'boneguard'
        ? '#67405c'
        : e.kind === 'archer'
          ? '#526b55'
          : e.kind === 'skeletonArcher'
            ? '#c6c3ad'
            : e.rare
              ? '#80533e'
              : '#3e4c62';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (e.kind === 'skeletonArcher' || e.kind === 'boneguard') {
    ctx.strokeStyle = '#eee6cf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.5);
    ctx.lineTo(r * 0.7, r * 0.55);
    ctx.moveTo(r * 0.7, -r * 0.5);
    ctx.lineTo(-r * 0.7, r * 0.55);
    ctx.stroke();
    ctx.fillStyle = '#fff4d8';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.12, 3, 0, Math.PI * 2);
    ctx.arc(r * 0.32, -r * 0.12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = isBoss ? '#ff8b9f' : e.rare ? '#ffe39a' : '#e6a3bd';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.35, -r * 0.15, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (e.range) {
    ctx.strokeStyle = e.kind === 'skeletonArcher' ? '#e8e2ce' : '#c6e7a5';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(r * 0.7, -r * 0.15, r * 0.7, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.4, -r * 0.85);
    ctx.lineTo(r * 0.4, r * 0.55);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#271b2b';
  ctx.fillRect(e.x - r, e.y - r - 12, r * 2, 4);
  ctx.fillStyle = isBoss ? '#ff6c91' : e.rare ? '#ffc45c' : '#df7f9e';
  ctx.fillRect(e.x - r, e.y - r - 12, r * 2 * clamp(e.hp / e.max, 0, 1), 4);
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
