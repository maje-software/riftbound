// What flies off and fades: particles, damage numbers, arcs of blood, footprints, and the shake of the view.
import { stepFX } from './contact.js';
import { bloodArcFx, damageNumbers, particles, state, worldPaused } from '../core/state.js';
import { frontSettings } from '../save/settings.js';
import { cam } from './canvas.js';
import { updateWeather } from './weather.js';

export let shake = 0;
let impactAge = 0;
// Every scene begins with this and ends with g.restore(): in between, g paints in the coordinates of the world, moved by the
// knock of the last blow.
export function openView(g) {
  g.save();
  if (shake > 0) cameraImpact(g);
  g.translate(-cam.x, -cam.y);
}
// A single damped knock shared by every scene. Advance in seconds, even if rendering at 144 Hz.
function cameraImpact(ctx) {
  const u = impactAge * 48;
  const strength = Math.min(18, shake);
  ctx.translate(strength * 0.31 * Math.sin(u), -strength * 0.48 * Math.cos(1.36 * u));
}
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
      spin: a,
      color,
      r: 2 + Math.random() * 3,
    });
  }
}
// Visual-only effects that used to run inside update().
export function updateEffects(dt) {
  updateWeather(dt);
  if (shake > 0) {
    impactAge += dt;
    shake = Math.max(0, shake - dt * (28 + shake * 2.1));
  }
  if (!state.started || worldPaused()) return;
  stepFX();
  for (let i = damageNumbers.length - 1; i >= 0; i--) {
    const n = damageNumbers[i];
    n.life -= dt;
    n.y += n.vy * dt;
    n.x += (n.drift || 0) * dt;
    n.vy *= Math.pow(n.weapon ? 0.98 : 0.94, 60 * dt);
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
    p.spin += dt * 3;
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
}
export function setShakeValue(v) {
  if (!frontSettings.shake) v = 0;
  if (v > shake || !v) impactAge = 0;
  return (shake = v);
}
