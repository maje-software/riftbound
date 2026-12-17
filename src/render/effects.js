// Visual-only effects: particles, shake, lightning, damage numbers, storm.
import { bloodArcFx, damageNumbers, particles, state } from '../core/state.js';
import { updateWeather } from './weather.js';
import { setToastTimer, toastTimer } from '../ui/hud.js';

export let shake = 0;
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
// Visual-only effects that used to run inside update().
export function updateEffects(dt) {
  updateWeather(dt);
  if (state.talentsPaused) return;
  if (!state.dead) {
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
