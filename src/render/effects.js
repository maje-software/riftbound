// Visual-only effects: particles, shake, lightning, damage numbers, storm.
import { playSfx } from '../audio/audio.js';
import { bloodArcFx, damageNumbers, particles, state } from '../core/state.js';
import { CLASS_DEFS } from '../player/origins.js';
import { ctx } from './canvas.js';
import { setToastTimer, toastTimer } from '../ui/hud.js';

export let shake = 0;
export let lightningFlash = 0,
  lightningTimer = 2.8 + Math.random() * 3.5,
  lightningForkSeed = Math.random() * 9999;
export function spawnBurst(x, y, color, n = 8) {
  n = Math.min(n, Math.max(0, 180 - particles.length));
  for (let i = 0; i < n; i++) {
    let a = Math.random() * Math.PI * 2,
      v = 35 + Math.random() * 180;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.35 + Math.random() * 0.45,
      max: 0.8,
      color,
      r: 2 + Math.random() * 3,
    });
  }
}
export function drawStorm(storm) {
  if (storm.style === 'mage') {
    const t = storm.age;
    ctx.save();
    ctx.translate(storm.x, storm.y);
    ctx.strokeStyle = '#e99c5f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, storm.radius, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39996,
        r = storm.radius * 0.8 * (0.4 + 0.5 * Math.sin(i + 4)),
        f = (t * 0.9 + i * 0.16) % 1,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      ctx.strokeStyle = '#f18f42aa';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x - 72 * (1 - f), y - 180 * (1 - f));
      ctx.lineTo(x - 24 * (1 - f), y - 70 * (1 - f));
      ctx.stroke();
      ctx.fillStyle = '#ffcb73';
      ctx.beginPath();
      ctx.arc(x - 24 * (1 - f), y - 70 * (1 - f), 5 + f * 7, 0, 6.283);
      ctx.fill();
      if (f > 0.8) {
        ctx.strokeStyle = '#ffdc8caa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, (f - 0.8) * 90, 0, 6.283);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  if (storm.style && storm.style !== 'mage') {
    const c = CLASS_DEFS[storm.style]?.color || '#b7d9ff';
    ctx.save();
    ctx.translate(storm.x, storm.y);
    ctx.strokeStyle = c;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, storm.radius, 0, 6.283);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + storm.age * 2;
      const r = storm.radius * (0.55 + 0.3 * Math.sin(storm.age * 3 + i));
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * r,
        Math.sin(a) * r,
        storm.style === 'necromancer' ? 7 : 13,
        storm.style === 'necromancer' ? 12 : 5,
        a,
        0,
        6.283,
      );
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const t = storm.age,
    fade = Math.min(1, (storm.duration - storm.age) * 2.5),
    r = storm.radius;
  ctx.save();
  ctx.translate(storm.x, storm.y);
  ctx.globalAlpha = fade;
  // Grounded storm footprint: a dark rain-shadow with a clear, readable boundary.
  ctx.fillStyle = 'rgba(12,24,43,.30)';
  ctx.beginPath();
  ctx.ellipse(0, 12, r * 0.98, r * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(112,190,235,.72)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([18, 9]);
  ctx.lineDashOffset = -t * 22;
  ctx.beginPath();
  ctx.ellipse(0, 12, r * 0.96, r * 0.64, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // A single broad, layered thunderhead instead of many separate orbiting puffs.
  const drift = Math.sin(t * 1.7) * 7;
  ctx.fillStyle = '#18283d';
  ctx.strokeStyle = '#526f8d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.76, -r * 0.1);
  ctx.bezierCurveTo(-r * 0.82, -r * 0.34, -r * 0.55, -r * 0.51, -r * 0.34, -r * 0.39);
  ctx.bezierCurveTo(-r * 0.24, -r * 0.72, r * 0.1, -r * 0.72, r * 0.2, -r * 0.43);
  ctx.bezierCurveTo(r * 0.48, -r * 0.59, r * 0.78, -r * 0.38, r * 0.72, -r * 0.12);
  ctx.bezierCurveTo(r * 0.91, r * 0.02, r * 0.77, r * 0.18, r * 0.56, r * 0.16);
  ctx.lineTo(-r * 0.58, r * 0.16);
  ctx.bezierCurveTo(-r * 0.82, r * 0.16, -r * 0.91, r * 0.01, -r * 0.76, -r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Subtle cool highlight along the underside of the cloud.
  ctx.strokeStyle = 'rgba(139,205,245,.58)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, -r * 0.08);
  ctx.quadraticCurveTo(-r * 0.12, r * 0.05, r * 0.42, -r * 0.04);
  ctx.stroke();
  // Rain is clipped to the storm footprint and uses a modest fixed number of streaks.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 12, r * 0.94, r * 0.62, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(159,211,245,.72)';
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = fade * 0.58;
  const rainOffset = Math.floor(t * 175);
  for (let n = 0; n < 34; n++) {
    const x = ((n * 83 + rainOffset) % (r * 1.9)) - r * 0.95;
    const y = ((n * 127 + Math.floor(t * 310)) % (r * 1.22)) - r * 0.61;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 18);
    ctx.stroke();
  }
  ctx.restore();
  // Lightning forks from the cloud to different points inside the marked area.
  const seed = Math.floor(storm.boltSeed),
    rand = (n) => {
      const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
  if (storm.boltPulse > 0.035) {
    ctx.globalAlpha = fade * Math.min(1, storm.boltPulse * 4.5);
    ctx.strokeStyle = '#e8f8ff';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 9;
    ctx.shadowColor = '#69caff';
    for (let b = 0; b < 2; b++) {
      let x = (rand(b * 11) - 0.5) * r * 0.9,
        y = -r * 0.35;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (rand(b * 30 + k + 2) - 0.5) * 31;
        y += 23 + rand(b * 30 + k + 9) * 19;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (b === 0) {
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - r * 0.08, y - r * 0.25);
        ctx.lineTo(x - r * 0.17, y - r * 0.12);
        ctx.lineTo(x - r * 0.11, y - r * 0.02);
        ctx.stroke();
        ctx.lineWidth = 3;
      }
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
// Visual-only effects that used to run inside update().
export function updateEffects(dt) {
  if (state.talentsPaused) return;
  if (!state.dead) {
    lightningFlash = Math.max(0, lightningFlash - dt * 2.2);
    lightningTimer -= dt;
    if (state.started && lightningTimer <= 0) {
      lightningFlash = 0.95;
      lightningForkSeed = Math.random() * 9999;
      lightningTimer = 2.8 + Math.random() * 5.2;
      playSfx('thunder');
    }
    if (toastTimer > 0) {
      setToastTimer(toastTimer - dt);
      if (toastTimer <= 0) document.getElementById('toast').classList.remove('show');
    }
  }
  if (!state.started || state.dead || state.won) return;
  for (let i = damageNumbers.length - 1; i >= 0; i--) {
    const n = damageNumbers[i];
    n.life -= dt;
    n.y += n.vy * dt;
    n.vy *= 0.94;
    n.flash = Math.max(0, n.flash - dt);
    if (n.life <= 0) damageNumbers.splice(i, 1);
  }
  for (let i = bloodArcFx.length - 1; i >= 0; i--) {
    bloodArcFx[i].life -= dt;
    if (bloodArcFx[i].life <= 0) bloodArcFx.splice(i, 1);
  }
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.08, dt);
    p.vy *= Math.pow(0.08, dt);
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
}
export function setShakeValue(v) {
  return (shake = v);
}
