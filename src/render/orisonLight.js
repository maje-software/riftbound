// Seven locks in the suspension frame, and the light they feed into the reactor. No hit geometry.
import { orisonTime } from '../audio/orisonScore.js';
import { state } from '../core/state.js';
import { helix, knocking, addressEnd, annihilationLead } from '../world/helix.js';
import { frontSettings } from '../save/settings.js';
import { ctx as g } from './canvas.js';
import { at, tau, circle, line, box, shine, poly, sat } from './battlePaint.js';
import { current } from './orisonStorm.js';

const amber = '#ffbf62',
  ice = '#83ffff',
  red = '#ff335e',
  white = '#fff6df';
const beat = (t) => Math.pow(0.5 + 0.5 * Math.cos((t * tau * 48000) / 20000), 5);
const lessMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const dim = () => !frontSettings.shake || lessMotion?.matches;
const now = () => orisonTime(helix, state.time);
function arc(r, from, to, colour, width) {
  g.beginPath();
  g.arc(0, 0, r, from, to);
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke();
}

// The upper bearings spin up one by one. When the bedrock answers, the entire circuit loses power.
export function suspension(x, y) {
  const t = now();
  const reveal = sat((t - 20) / 24),
    warning = sat((t - 52) / 12.28);
  const voided = t > 46 && t < 52;
  const reduced = dim();
  let dip = 0;
  for (const hit of knocking) {
    const u = t - hit;
    if (u < 0 || u > 1.1) continue;
    dip = Math.max(dip, Math.exp(-5 * u));
    at(x, y, 1, 0, () => {
      g.globalAlpha *= sat((1.1 - u) * 3);
      for (let i = 0; i < 29; i++) {
        const age = Math.max(0, u - (i % 5) * 0.034);
        const dx = Math.sin(i * 676 + hit) * 488;
        const dy = -550 + ((i * 63) % 209) + age * age * (250 + ((i * 37) % 390));
        box(dx, dy, 2 + (i % 4), 3 + (i % 7), i % 3 ? '#baac9d90' : '#ffc98de0');
      }
    });
  }
  const pressure = voided ? 0.16 : (0.28 + 0.5 * reveal + warning * 0.22) * sat(t / 6);
  const pulse = beat(t - addressEnd) * reveal * (reduced ? 0.08 : 0.24);
  const colour = warning > 0.47 ? red : amber;
  const charge = sat((pressure + (voided ? 0 : pulse)) * (1 - dip * 0.8));
  at(x, y - 168, 1, 0, () => {
    g.globalAlpha *= sat(t / 2) * (1 - 0.55 * dip);
    shine(0, 0, 340 + 335 * charge, colour + '70');
    const z = t * 0.023 + warning ** 3 * 0.64;
    const r = 338 - 50 * warning;
    for (let j = 0; j < 7; j++) {
      const power = sat(t / 2.8 - j) * charge;
      at(0, 0, 1, z + (tau * j) / 7, () => {
        const q = (t * (0.48 + warning * 0.2) + j / 7) % 1;
        arc(r, -0.4, 0.4, '#0b1027df', 21);
        arc(r, -0.4, 0.4, '#826675', 2);
        arc(r + 18, -0.37, 0.37, '#f9c67e62', 2);
        const key = r + 17 + (1 - power) * 22;
        poly(
          [
            [key - 44, 0],
            [key, -23],
            [key + 52, 0],
            [key, 23],
          ],
          '#221931',
          '#e3b16e',
          3,
        );
        if (!power) return;
        g.globalAlpha *= power;
        const tone = j % 2 && !warning ? ice : colour;
        arc(r, -0.37, -0.37 + 0.74 * power, tone, 5);
        line(tone + '70', 3, key + 45, 0, 760, 0);
        line(white, 3, key + 46 + 300 * q, 0, key + 80 + 300 * q, 0);
        shine(key, 0, 57 + 23 * pulse, tone + 'c9');
        poly(
          [
            [key - 19, 0],
            [key, -10],
            [key + 19, 0],
            [key, 10],
          ],
          white,
        );
        if (!reduced && !voided && (warning > 0.4 || (reveal > 0.17 && q < 0.17)))
          current(t, key, 0, 139, 24 * Math.sin(j + t * 3), tone, 145 + j, 0.5 + warning);
      });
    }
  });
  return { charge, unfold: sat((t - 56) / 7.8) };
}

// Draw behind the mech. The visible floor and weapon telegraphs stay in their usual layers.
export let coreLight = 0;
export function dischargeLight(phase) {
  const final = phase === 3;
  const t = now() - (final ? annihilationLead : addressEnd);
  const reduced = dim();
  const power = beat(t),
    k = final ? red : amber;
  const impact = t >= 0 ? sat(1 - t / (final ? 1.32 : 1)) : 0;
  const charge = t < 0 && final ? sat(1 + t / annihilationLead) : 0;
  const surge = Math.max(impact, charge);
  at(0, 0, 1, 0, () => {
    g.globalAlpha *= reduced ? 0.36 : 0.85;
    shine(0, 0, 248 + 43 * power + 340 * surge, k + (surge ? 'b4' : '45'));
    if (charge) {
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + t * 1.1;
        const r = 258 + (1 - charge) * 180;
        const c = [red, ice, '#d585ff'][j];
        arc(r, a + 0.05, a + 2.03, c + 'a8', 5 + charge * 5);
        if (!reduced) current(t, r * Math.cos(a), r * Math.sin(a), 0, 0, c, 33 * j, 0.72 + charge);
      }
    }
    if (!impact) return;
    g.globalAlpha *= impact * impact;
    for (let i = 0; i < (final ? 3 : 2); i++) {
      const u = Math.max(0, 1 - impact - i * 0.09);
      const r = 108 + Math.sqrt(u) * (final ? 915 : 720);
      circle(0, 0, r, r * 0.84, null, 0, i % 2 ? k : white, 10 - i * 2);
    }
    if (!reduced)
      for (let i = 0; i < (final ? 32 : 16); i++) {
        at(0, 0, 1, (tau * i) / (final ? 32 : 16), () => {
          const r = 166 + (1 - impact) * (i % 2 ? 503 : 826);
          line(i % 2 ? k : white, 3, r, 0, r + 140 * impact, 0);
        });
      }
  });
  coreLight = sat(surge * 0.92 + power * (final ? 0.27 : 0.17));
}
