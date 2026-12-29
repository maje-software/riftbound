// ORISON's shoulder, wrist, wing and reactor drives. Each weapon has its own windup, strike and recovery.
import { state } from '../core/state.js';
import { systems } from '../world/orison.js';
import { ctx as g } from './canvas.js';
import { light } from './gradients.js';
import { sat } from './battlePaint.js';
import { current } from './orisonStorm.js';
import { at, pair, star, dot, ray, flare, arc, diamond, dial, white, ice, gold, pink, ink, metal, tau } from './helixForge.js';

const { sin, cos, PI } = Math;
const ease = (x) => {
  const v = sat(x);
  return v * v * (3 - 2 * v);
};
const idle = { age: -10, side: 1, pattern: 0, wind: 0, drive: 0, pulse: 0, recoil: 0, power: 0, snap: 0 };
export function motion(e, i, lag = 0) {
  const { key, wind: delay } = systems[i];
  const cmd = e[key];
  if (!cmd) return idle;
  const elapsed = state.time - cmd.at - lag;
  const age = elapsed - delay;
  if (elapsed < 0 || age > 0.75) return idle;
  const snap = ease((age + 0.157) / 0.193);
  const wind = ease(elapsed / (delay - 0.15)) * (1 - snap);
  const drive = snap * (1 - ease((age - 0.068) / 0.5));
  const recoil = sin(PI * sat(age / 0.46));
  const pulse = ease((age + 0.082) / 0.082) * (1 - ease(age / 0.36));
  return { age, side: cmd.side, pattern: cmd.pattern, snap, wind, drive, recoil, pulse, power: Math.max(wind, drive) };
}

// A curved ribbon follows the turning starblade, tangent to its actual tip.
export function swordWake(f, length, c, t) {
  const u = sat((f.age + 0.17) / 0.32);
  if (!u || u === 1) return;
  const alpha = sin(PI * u);
  const angle = 2.86 * alpha;
  g.save();
  const opacity = g.globalAlpha * alpha;
  for (let j = 0; j < 12; j++) {
    const a = PI * 0.5 - (angle * j) / 12,
      b = PI * 0.5 - (angle * (j + 1)) / 12;
    const r = length * (1 - 0.012 * j);
    g.globalAlpha = opacity * (1 - j / 12);
    arc(0, 0, r, b - 0.025, a, c + '60', 45 - j * 3);
    arc(0, 0, r, b - 0.03, a, c, 16 - j);
    arc(0, 0, r + 4, b - 0.03, a, white, 5);
    star(cos(b) * (r + 20), sin(b) * (r + 20), 8 - j * 0.5, white, b + t);
  }
  g.restore();
}

// Vented side rails extend in sequence. Each barrel ejects its own sabot.
export function chamber(f, t, c) {
  const { wind, pulse, drive, age } = f;
  if (!f.power) return;
  pair(() => {
    at(36 + 15 * wind, -61 - 36 * wind, 0.085 + drive * 0.29, f.power, 1, () => {
      ray(0, 15, 0, -68, ink, 16);
      ray(0, 14, 0, -65, metal, 10);
      ray(0, 12, 0, -61, c, 4);
      for (let j = 0; j < 4; j++) diamond(0, 10 - 18 * j, 5, 9, white);
    });
  });
  if (wind > 0.1) {
    current(t, -41, -117, 0, -168, c, 7, wind);
    current(t, 41, -117, 0, -168, c, 8, wind);
    for (let i = 0; i < 3; i++) dot(0, -140 - i * 16, 10 + wind * 27, 7, null, white, wind * 2);
  }
  if (pulse > 0) {
    flare(0, -140, 13 + 27 * pulse, c);
    star(0, -142, 62 * pulse, white, t);
    const z = sat(age / 0.32);
    dot(0, -149 - z * 162, 54 + 25 * z, 12, null, white, 5 * pulse);
    pair((s) => {
      at(43 + z * 96, -72 - z * 66 + 156 * z * z, z * PI * 3 * s, 1, 1, () => {
        ray(0, -16, 0, 16, ink, 14);
        ray(0, -15, 0, 15, gold, 10);
        ray(-2, -12, -2, 8, white, 2);
      });
    });
  }
}

// Critical exposes the reactor door. Three locking rings separate before the core discharges.
export function reactorVent(f, t) {
  const u = f.power;
  if (!u) return;
  at(0, 13, t * 0.4, 1, 1, () => {
    for (let i = 0; i < 3; i++) {
      const c = [ice, gold, pink][i];
      at(0, 0, (i * tau) / 3, 1, 1, () => {
        const r = 37 + u * 34 + f.drive * 55;
        arc(0, 0, r, -0.83, 0.83, ink, 11);
        arc(0, 0, r, -0.81, 0.81, c, 6);
        arc(0, 0, r + 2, -0.78, 0.78, white, 1.8);
        current(t, 0, 0, r, 0, c, 11 + i, u);
        diamond(r, 0, 17, 10, ink, c, 2);
        star(r, 0, 10, white, -t);
      });
    }
    flare(0, 0, 13 + u * 14, pink);
    if (f.pulse) {
      light(g, 0, 0, 216 * f.pulse, '#ff90dfcb');
      star(0, 0, 90 * f.pulse, white, t);
    }
  });
}

// Locking dogs peel away from the torso and snap back on the next frame.
export function shiftFrame(t, morph, split, c) {
  if (split < 0.01) return;
  const a = (1 - morph) * PI * 2;
  const r = 104 + split * 139;
  g.save();
  g.globalAlpha *= split;
  dial(r, a * 0.41, c, 'gear');
  for (let j = 0; j < 8; j++) {
    at(0, 0, a + (j * tau) / 8, 1, 1, () => {
      const x = r + (j % 2 ? 21 : -9);
      arc(0, 0, x, -0.29, 0.29, ink, 22);
      arc(0, 0, x, -0.28, 0.28, metal, 16);
      arc(0, 0, x - 5, -0.26, 0.26, c, 4);
      diamond(x, 0, 32, 12, ink, gold, 2);
      diamond(x, 0, 18, 6, white);
      current(t, x, 0, 69, 0, c, j, 0.92);
    });
  }
  g.restore();
}
