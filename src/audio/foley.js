// Instrument recipes for weapon contacts, casting, footsteps and breaking scenery. One cached PCM source per cue.
import { dispatchSound } from './dispatch.js';
import { kestrelSound } from './kestrel.js';
import { cue, spells, volume } from './foleyKeys.js';
import { bossCues, bossSound } from './encounterCues.js';
import { kilnSound } from './kiln.js';
import { bowDraw, bowRelease, bowImpact } from './bow.js';
import { makeStep, stepLevel, caveReturn } from './steps.js';
import { figCues, figSound } from './fig.js';
import { searchSound } from './search.js';
import { isChime, postCues, postSound } from './post.js';
const rate = 24000;
const tau = Math.PI * 2;
// A wavetable keeps the initial synthesis of layered spell chords off the hot path for Math.sin.
const wave = new Float32Array(32768);
for (let i = 0; i < wave.length; i++) wave[i] = Math.sin((i * tau) / wave.length);
// Bake the transients, material resonances and brief reflections together. The simulation RNG is never touched.
function sample(ac, key) {
  const [name, type] = key.split('.');
  const large = key === 'kestrel.bell' || name === 'ultimate' || name === 'fell' || name === 'art';
  const out = new Float32Array(rate * (large ? 3 : 2));
  let end = 0,
    seed = 123;
  for (const c of key) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) | 0;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }
  // A struck mode, with a quick pitch drop for drums or slow beating for metal and glass.
  function mode(at, len, hz, target, level, attack = 0.002, decay = 6) {
    const n = Math.round(len * rate),
      start = Math.round(at * rate);
    const tilt = Math.exp(-5 / n),
      base = (target * wave.length) / rate,
      fade = Math.exp(-decay / n);
    let phase = 0,
      bend = ((hz - target) * wave.length) / rate,
      gain = level;
    for (let i = 0; i < n; i++) {
      phase += base + bend;
      bend *= tilt;
      out[start + i] += wave[phase & (wave.length - 1)] * gain * Math.min(1, i / (rate * attack), (n - i) / 120);
      gain *= fade;
    }
    end = Math.max(end, start + n);
  }
  // A swept, constant-peak bandpass. Update the two poles once per millisecond.
  function air(at, len, hz, target, level, attack = 0.004, q = 0.85) {
    const n = Math.round(len * rate),
      start = Math.round(at * rate);
    const tilt = Math.pow(target / hz, 24 / n),
      fade = Math.exp(-5 / Math.max(n * 0.45, n - attack * rate));
    let a = 0,
      b = 0,
      u = 0,
      v = 0,
      old = 0,
      prev = 0,
      amp = level,
      f = hz;
    for (let i = 0; i < n; i++) {
      if (i % 24 === 0) {
        const w = Math.min(2.65, (f * tau) / rate),
          alpha = Math.sin(w) / (2 * q);
        a = (2 * Math.cos(w)) / (1 + alpha);
        b = (alpha - 1) / (1 + alpha);
        f *= tilt;
      }
      const x = random() * 2 - 1;
      const y = (x - old) * (1 + b) * 0.5 + u * a + v * b;
      old = prev;
      prev = x;
      v = u;
      u = y;
      out[start + i] += y * amp * Math.min(1, i / (attack * rate), (n - i) / 80);
      if (i > attack * rate) amp *= fade;
    }
    end = Math.max(end, start + n);
  }
  function thud(t = 0, p = 1, g = 1) {
    mode(t, 0.19, 181 * p, 49 * p, 0.66 * g);
    mode(t + 0.003, 0.12, 294 * p, 113 * p, 0.22 * g);
    air(t, 0.12, 1250 * p, 190 * p, 1.1 * g);
    air(t + 0.012, 0.28, 210 * p, 83 * p, 1.5 * g, 0.006, 1.2);
  }
  function wood(t = 0, p = 1, g = 1) {
    air(t, 0.045, 3500 * p, 660 * p, 0.95 * g, 0.0006);
    mode(t, 0.083, 358 * p, 312 * p, 0.48 * g, 0.0008);
    mode(t, 0.093, 740 * p, 700 * p, 0.16 * g);
    mode(t, 0.043, 1320 * p, 1230 * p, 0.13 * g, 0.0007);
    air(t + 0.009, 0.093, 714 * p, 241 * p, 0.9 * g, 0.003, 1.9);
  }
  function ring(t, hz, len = 0.6, g = 1) {
    for (const [ratio, gain] of [
      [1, 0.28],
      [1.015, 0.11],
      [1.53, 0.22],
      [2.42, 0.089],
      [3.8, 0.067],
      [5.41, 0.032],
    ]) {
      const f = hz * ratio;
      if (f < 9100) mode(t, len / Math.sqrt(ratio), f * 1.013, f, g * gain, 0.0015, 5.1);
    }
    air(t, 0.055, hz * 2, hz, 0.5 * g, 0.001);
  }
  function swoosh(t = 0, p = 1, g = 1, l = 0.24) {
    air(t, l, 1270 * p, 112 * p, 1.75 * g, l * 0.23, 1.35);
    air(t + l * 0.06, l * 0.78, 3570 * p, 610 * p, 0.48 * g, l * 0.24);
    air(t + l * 0.11, l * 0.72, 465 * p, 130 * p, 1.45 * g, l * 0.19, 2.4);
  }
  function looseArrow(t, p = 1, g = 1) {
    bowRelease({ air, mode, random }, t, p, g);
  }
  // Dry splinters, bouncing crockery and gravel all use uneven clusters of impacts.
  function debris(t, n, p, g, span, glass = false) {
    for (let i = 0; i < n; i++) {
      const k = (i + random() * 0.45) / n,
        f = p * (0.65 + random() * 0.88);
      const a = t + span * k * k,
        v = g * (1 - k * 0.74);
      if (glass) ring(a, 1560 * f, 0.22, v);
      else wood(a, f, v);
    }
  }
  function sparks(t, span, g = 1, n = 18) {
    for (let i = 0; i < n; i++) {
      const k = random(),
        at = t + span * k;
      air(at, 0.01 + random() * 0.046, 1800 + random() * 4400, 800, (0.32 + random() * 0.58) * g * (1 - 0.63 * k), 0.0004, 1.2);
    }
  }
  function swell(t, f = 147, g = 1, len = 1) {
    air(t, len, 220, 2010, 1.35 * g, 0.09, 1.8);
    for (const [ratio, delay, amp] of [
      [1, 0, 0.45],
      [1.501, 0.032, 0.26],
      [2.01, 0.042, 0.13],
      [2.99, 0.082, 0.1],
      [4.013, 0.1, 0.068],
    ]) {
      const note = f * ratio;
      mode(t + delay, len, note * 0.92, note, amp * g, 0.11, 3.9);
      mode(t + delay, len * 0.86, note * 0.91, note * 1.008, amp * 0.6 * g, 0.18, 4.2);
    }
  }
  function drops(t, g = 1, n = 7, len = 0.22) {
    air(t, len + 0.18, 1650, 260, 0.68 * g, 0.022, 1.7);
    for (let i = 0; i < n; i++) {
      const f = 245 + random() * 600;
      mode(t + random() * len, 0.044 + random() * 0.052, f, f * (1.5 + random()), 0.32 * g, 0.0012);
    }
  }
  function heart(t, g = 1) {
    thud(t, 0.82, 0.92 * g);
    thud(t + 0.135, 1.1, 0.62 * g);
    drops(t + 0.043, 0.53 * g);
  }
  function roar(t, p = 1, g = 1, len = 1) {
    air(t, len, 410 * p, 146 * p, 3 * g, 0.067, 1.2);
    air(t, len * 0.7, 1860 * p, 512 * p, 0.52 * g, 0.14, 1.3);
    // Uneven pulses excite two low formants, avoiding a sustained oscillator buzz.
    for (let at = 0; at < len * 0.87; at += 0.018 + random() * 0.013) {
      const amount = 1 - at / len,
        f = p * (0.78 + amount * 0.57 + random() * 0.18);
      mode(t + at, 0.088, 133 * f, 75 * f, amount * g * 0.59);
      air(t + at, 0.105, 640 * f, 233 * f, amount * g * 2.1, 0.003, 2.3);
    }
  }
  function ice(t = 0, g = 1) {
    air(t, 0.56, 4000, 1380, 1.15 * g, 0.03);
    debris(t + 0.018, 7, 1, 0.64 * g, 0.38, true);
    sparks(t, 0.39, 0.8 * g);
    thud(t, 0.85, 0.7 * g);
  }
  function magic(t, w, g) {
    if (w === 'staff') {
      ring(t, 695, 0.46, 0.65 * g);
      swell(t, 223, 0.83 * g, 0.42);
      swoosh(t, 1.5, 0.8 * g, 0.28);
    } else if (w === 'skull') {
      debris(t, 4, 1.7, 0.37 * g, 0.097);
      air(t, 0.52, 690, 130, 2 * g, 0.063, 2);
      mode(t, 0.44, 237, 76, 0.35 * g);
      mode(t + 0.033, 0.38, 311, 117, 0.2 * g);
    } else {
      drops(t, g, 8, 0.133);
      thud(t, 0.89, 0.6 * g);
      air(t, 0.29, 430, 1750, 1.18 * g, 0.032, 1.6);
    }
  }
  function swing(t, w, g = 1) {
    switch (w) {
      case 'axe':
        swoosh(t, 0.7, 1.2 * g, 0.36);
        wood(t + 0.04, 0.57, 0.55 * g);
        ring(t + 0.075, 380, 0.29, 0.36 * g);
        break;
      case 'hammer':
        swoosh(t, 0.48, 1.23 * g, 0.38);
        thud(t + 0.086, 0.72, 0.81 * g);
        ring(t + 0.084, 217, 0.47, 0.52 * g);
        break;
      case 'gun':
        air(t, 0.18, 8200, 190, 0.95 * g, 0.0005);
        mode(t, 0.26, 250, 45, 0.87 * g, 0.001);
        air(t + 0.018, 0.32, 1250, 135, 0.47 * g, 0.005);
        ring(t + 0.106, 1840, 0.09, 0.24 * g);
        break;
      case 'crossbow':
        wood(t, 1.5, 0.9 * g);
        mode(t, 0.09, 815, 218, 0.35 * g);
        air(t + 0.009, 0.16, 5700, 640, 0.75 * g, 0.004);
        ring(t + 0.025, 1340, 0.16, 0.33 * g);
        break;
      case 'bow':
        looseArrow(t, 1, g);
        break;
      case 'knives':
        swoosh(t, 1.88, 0.74 * g, 0.14);
        ring(t + 0.02, 1420, 0.119, 0.3 * g);
        swoosh(t + 0.068, 2.22, 0.76 * g, 0.17);
        ring(t + 0.085, 1790, 0.18, 0.3 * g);
        break;
      case 'staff':
      case 'skull':
      case 'chalice':
        magic(t, w, g);
        break;
      default:
        swoosh(t, 1.06, g, 0.233);
        ring(t + 0.039, 832, 0.38, 0.41 * g);
        air(t + 0.018, 0.17, 5800, 1120, 0.55 * g, 0.018);
    }
  }
  function hit(t, w) {
    const heavy = w === 'axe' || w === 'hammer';
    if (w !== 'bow') thud(t, heavy ? 0.74 : w === 'knives' ? 1.68 : 1, 1);
    switch (w) {
      case 'gun':
        debris(t, 3, 1.5, 0.4, 0.08);
        break;
      case 'crossbow':
      case 'bow':
        bowImpact({ air, mode }, t);
        break;
      case 'axe':
        wood(t, 0.68, 0.83);
        debris(t + 0.025, 4, 1.64, 0.42, 0.103);
        break;
      case 'hammer':
        ring(t, 175, 0.66, 0.83);
        ring(t + 0.015, 514, 0.26, 0.44);
        break;
      case 'knives':
        air(t, 0.104, 4200, 1580, 0.93);
        ring(t + 0.012, 1610, 0.2, 0.59);
        break;
      case 'skull':
        debris(t, 5, 1.4, 0.48, 0.165);
        air(t, 0.25, 330, 702, 1.45);
        break;
      case 'staff':
        ring(t, 625, 0.39, 0.92);
        sparks(t, 0.16, 0.74, 8);
        break;
      case 'chalice':
        drops(t, 0.82, 8, 0.145);
        break;
      default:
        ring(t, 735, 0.46, 0.76);
        ring(t + 0.007, 1623, 0.14, 0.45);
        air(t, 0.072, 4200, 1320, 0.74);
    }
  }
  function fracture() {
    const p = type === 'cask' ? 0.71 : type === 'tree' ? 0.56 : 1;
    wood(0, p);
    thud(0.007, p);
    if (type === 'urn') {
      debris(0.015, name === 'chop' ? 3 : 11, 0.69, 0.78, 0.39, true);
      ring(0, 692, 0.44, 0.68);
      return;
    }
    if (type === 'cask') {
      ring(0.012, 299, 0.55, 0.65);
      drops(0.041, 0.45, 8, 0.31);
    }
    const fall = name === 'fell';
    debris(0.011, name === 'chop' ? 4 : 11, 1.45, 0.46, fall ? 0.37 : 0.17);
    if (name === 'chop') return;
    if (fall) {
      air(0.031, 0.72, 1050, 208, 1.55, 0.2, 2);
      air(0.12, 0.62, 3200, 660, 0.76, 0.32);
      for (let i = 0; i < 6; i++) wood(0.09 + i * 0.044, 1.5 - i * 0.127, 0.4);
    }
    const down = fall ? 0.56 : 0.084;
    thud(down, 0.61, 1.3);
    sparks(down, 0.4, 0.66);
    debris(down + 0.017, 11, 0.85, 0.54, 0.49);
    air(down, 0.81, 330, 70, 2.4, 0.028);
  }
  function art(w) {
    swing(0, w);
    if (w === 'hammer') {
      thud(0.12, 0.54);
      ring(0.13, 129, 2.25, 1.25);
      ring(0.147, 327, 1.46, 0.66);
      air(0.15, 1.6, 750, 150, 0.84, 0.19);
    }
    if (w === 'axe') {
      swoosh(0.125, 0.58, 1, 0.48);
      thud(0.21, 0.72);
      sparks(0.25, 0.69);
      air(0.14, 0.92, 1760, 146, 1.2, 0.077);
    }
    if (w === 'gun') {
      for (let j = 1; j <= 3; j++) swing(0.041 * j, w, 0.76 - j * 0.12);
      thud(0.02, 0.61, 1.12);
      air(0.09, 0.57, 770, 85, 0.86, 0.033);
      debris(0.18, 5, 1.86, 0.36, 0.29, true);
    }
    if (w === 'crossbow') {
      swing(0.062, w, 0.8);
      swing(0.119, w, 0.65);
      ring(0.145, 1300, 0.41, 0.36);
      debris(0.19, 7, 1.7, 0.48, 0.25);
    }
    if (w === 'bow') {
      for (let j = 0; j < 4; j++) looseArrow(0.04 + j * 0.043, 0.81 + 0.123 * j, 0.62);
      air(0.055, 0.58, 2700, 380, 1, 0.146);
    }
    if (w === 'knives') {
      debris(0.028, 7, 1.85, 0.61, 0.28, true);
      air(0.06, 0.55, 6300, 1200, 1, 0.126);
    }
    if (w === 'staff') {
      for (let j = 0; j < 3; j++) {
        ring(0.06 + j * 0.15, 584 + j * 150, 0.78, 0.8);
        swell(0.07 + j * 0.15, 147 + j * 26, 0.56, 0.76);
      }
    }
    if (w === 'chalice') {
      heart(0.04);
      drops(0.2, 1, 12, 0.43);
      swell(0.17, 186, 0.86, 1.1);
    }
    if (w === 'skull') {
      roar(0.07, 0.81, 0.89, 0.87);
      swell(0.078, 109, 0.73, 0.97);
      debris(0.073, 9, 1.39, 0.55, 0.49);
    }
    if (w === 'sword') {
      ring(0.05, 477, 1, 0.91);
      swoosh(0.14, 1.28, 1, 0.5);
      thud(0.275, 0.78);
      swell(0.18, 165, 0.73, 0.7);
    }
  }
  function anthem() {
    const ult = name === 'ultimate',
      n = ult ? 3 : 1;
    if (ult) {
      swell(0, type === 'eclipse' ? 98 : 83, 0.86, 1.9);
      air(0.11, 1.33, 338, 97, 1.5, 0.14);
    }
    for (let j = 0; j < n; j++) {
      const t = j * 0.265;
      switch (type) {
        case 'iron':
          thud(t, 0.92 - j * 0.17);
          ring(t + 0.01, 257 - j * 36, 0.84, 0.66);
          debris(t + 0.033, 7, 0.87, 0.52, 0.34);
          break;
        case 'flight':
          looseArrow(t, 0.96 + j * 0.1);
          swoosh(t + 0.04, 1, 0.84, 0.37);
          sparks(t + 0.078, 0.36);
          break;
        case 'stars':
          ring(t, 442 * [1, 1.5, 2][j], 1, 0.84);
          thud(t + 0.053, 0.72);
          swell(t + 0.04, 220, 0.52, 0.76);
          break;
        case 'midnight':
          swing(t, 'knives');
          swoosh(t + 0.115, 0.62, 0.87, 0.36);
          air(t + 0.063, 0.44, 1210, 132, 1.8, 0.04, 2.2);
          break;
        case 'eclipse':
          heart(t * 1.7);
          drops(t + 0.14, 0.6, 10, 0.6);
          swell(t, 147, 0.7, 0.84);
          break;
        case 'crypt':
          debris(t, 6, 1.2, 0.46, 0.32);
          roar(t, 0.68, 0.64, 0.52);
          swell(t, 88, 0.74, 0.78);
          break;
      }
    }
  }
  switch (name) {
    case 'dispatch':
      dispatchSound(type, { air, mode, wood, thud, ring });
      break;
    case 'kestrel':
      kestrelSound(type, { air, mode, wood, thud, ring });
      break;
    case 'post':
      postSound(type, { air, mode, wood, thud, ring, roar, random, wave }, out, rate);
      break;
    case 'fig':
      figSound(type, { air, mode, thud, random }, out, rate);
      break;
    case 'step':
    case 'hoof':
      makeStep(type, name === 'hoof', { air, mode, wood, random, drops });
      break;
    case 'quarry':
      // Short steel bite, then the separated gravel tail of a broken seam.
      thud(0.012, 1.45, 0.59);
      ring(0, 1289, 0.17, 0.56);
      ring(0.003, 2134, 0.085, 0.24);
      debris(0.022, 7, 0.67, 0.71, 0.27, true);
      break;
    case 'hew':
      wood(0, 1.1, 0.77);
      thud(0.016, 0.82, 0.61);
      wood(0.074, 1.83, 0.27);
      break;
    case 'townBell':
      // A wooden clapper and the uneven overtones of a cast bronze bell.
      wood(0, 1.35, 0.32);
      mode(0.012, 1.9, 242, 241, 0.35, 0.005, 4);
      mode(0.01, 1.85, 480, 479, 0.53, 0.003, 4);
      mode(0.01, 1.72, 483, 482, 0.27, 0.004, 4);
      ring(0.008, 573, 1.12, 0.32);
      ring(0.005, 1266, 0.64, 0.2);
      break;
    case 'latch':
      wood(0, 0.64);
      air(0.018, 0.14, 1700, 355, 0.28);
      ring(0.09, 910, 0.17, 0.26);
      wood(0.117, 1.42, 0.7);
      break;
    case 'shovel':
      air(0, 0.16, 3300, 327, 0.5);
      thud(0.025, 0.7, 0.73);
      debris(0.028, 6, 0.45, 0.34, 0.19);
      break;
    case 'rivet':
      thud(0, 1.52, 0.81);
      ring(0.008, 973, 0.46, 0.66);
      ring(0.117, 1370, 0.78, 0.4);
      sparks(0.049, 0.33, 0.29, 9);
      break;
    case 'chop':
    case 'fell':
    case 'shatter':
      fracture();
      break;
    case 'ignite':
      swoosh(0, 0.67, 1, 0.37);
      sparks(0.058, 0.61);
      air(0.084, 0.74, 880, 195, 1.95, 0.065);
      break;
    case 'crackle':
      air(0, 0.66, 473, 660, 0.65, 0.067);
      sparks(0.01, 0.578, 0.77, 12);
      break;
    case 'cock':
      wood(0, 1.9, 0.38);
      ring(0.019, 1690, 0.045, 0.18);
      break;
    case 'draw':
      bowDraw(air);
      break;
    case 'swing':
      swing(0, type);
      break;
    case 'finish':
      swing(0, type);
      swoosh(0.013, 0.44, 1.34, 0.32);
      thud(0.087, 0.67);
      ring(0.103, 296, 0.62, 0.45);
      break;
    case 'hit':
    case 'crit':
      hit(0, type);
      if (name === 'crit') {
        ring(0.023, 1079, 0.52, 0.95);
        thud(0.052, 0.72);
        sparks(0.036, 0.19, 0.72, 7);
      }
      break;
    case 'art':
      art(type);
      break;
    case 'signature':
    case 'ultimate':
      anthem();
      break;
    case 'lostTrail':
      searchSound(type, { air, mode, wood, thud, debris, ring });
      break;
    case 'windup':
      // Short warnings only. Interrupting a technique must never leave a scheduled impact.
      if (type === 'crush') {
        debris(0, 6, 0.52, 0.75, 0.28);
        mode(0.02, 0.62, 54, 149, 0.27, 0.12, 3.6);
        air(0.13, 0.51, 188, 1260, 1.2, 0.16);
      } else if (type === 'lance') {
        debris(0, 4, 1.72, 0.63, 0.13);
        ring(0.08, 806, 0.32, 0.67);
        ring(0.18, 995, 0.24, 0.42);
      } else if (type === 'scythe') {
        ring(0.01, 342, 0.53, 0.6);
        mode(0.03, 0.53, 162, 78, 0.23, 0.053);
        air(0.02, 0.51, 2800, 340, 0.98, 0.11);
      } else {
        roar(0, 1.47, 0.61, 0.29);
        swoosh(0.14, 1.28, 0.67, 0.23);
      }
      break;
    case 'enemyAttack':
    case 'enemyHit':
      if (name === 'enemyAttack') swoosh(0, 0.68, 1, 0.299);
      else thud(0, 0.83);
      if (type === 'beast') roar(0.012, 1, 0.65, 0.31);
      if (type === 'bone') debris(0.015, 5, 1.56, 0.73, 0.21);
      if (type === 'iron') ring(0.033, 417, 0.45, 0.67);
      break;
    case 'instinct':
      heart(0, 0.64);
      sparks(0.036, 0.39, 0.63, 10);
      swell(0.027, 248, 0.71, 0.68);
      break;
    case 'wind':
    case 'mend':
      swell(0.003, 196, 1, 0.82);
      air(0.033, 0.63, 440, 2160, 1.11, 0.12);
      break;
    case 'banner':
      thud(0, 0.73);
      air(0.04, 0.62, 240, 955, 1.6, 0.15);
      ring(0.1, 319, 0.71, 0.64);
      break;
    case 'quake':
    case 'smash':
      thud(0, 0.6);
      air(0.021, 0.48, 520, 110, 1.7);
      debris(0.029, 8, 0.82, 0.49, 0.27);
      break;
    case 'rush':
      // Boots plant, the brass shield growls, then a slipstream rises behind the rim.
      thud(0, 0.94, 0.51);
      ring(0.012, 367, 0.21, 0.41);
      air(0.026, 0.34, 155, 1460, 1.34, 0.1, 1.56);
      mode(0.026, 0.25, 93, 196, 0.28, 0.068, 3.6);
      swoosh(0.077, 0.89, 0.67, 0.27);
      sparks(0.065, 0.19, 0.3, 8);
      break;
    case 'ram':
      // Fire and bronze arrive on the actual impact tick even for a point-blank rush.
      thud(0, 0.79, 1.15);
      air(0.002, 0.12, 4600, 303, 0.86, 0.001, 0.98);
      mode(0.009, 0.45, 127, 38, 0.66, 0.003, 5.8);
      ring(0.011, 244, 0.57, 0.77);
      ring(0.022, 688, 0.34, 0.28);
      debris(0.024, 7, 1.31, 0.34, 0.24);
      sparks(0.04, 0.27, 0.38, 13);
      break;
    case 'rain':
      looseArrow(0);
      swoosh(0.08, 1, 0.72, 0.52);
      debris(0.26, 11, 1.04, 0.64, 0.52);
      break;
    case 'wolf':
      air(0, 0.62, 1220, 463, 1.14, 0.076);
      mode(0, 0.79, 198, 411, 0.26, 0.099, 3);
      mode(0.12, 0.78, 420, 248, 0.3, 0.088, 3);
      roar(0.027, 1.4, 0.5, 0.39);
      break;
    case 'briars':
      swoosh(0, 1.57);
      debris(0.02, 7, 1.38, 0.54, 0.27);
      sparks(0.017, 0.21);
      break;
    case 'smoke':
      thud(0, 0.84);
      air(0, 0.45, 760, 2530, 1.67, 0.011);
      sparks(0.052, 0.28, 0.74, 7);
      break;
    case 'fan':
      swing(0, 'knives');
      debris(0.022, 5, 1.51, 0.49, 0.171, true);
      break;
    case 'pulse':
      heart(0);
      air(0.045, 0.49, 436, 1803, 1.64, 0.127);
      break;
    case 'mark':
      air(0, 0.38, 148, 681, 1.93, 0.043, 2.8);
      ring(0.086, 560, 0.67, 0.7);
      break;
    case 'graves':
      debris(0, 10, 1.45, 0.72, 0.26);
      thud(0.084, 0.71);
      air(0.04, 0.53, 220, 1420, 1.45, 0.07);
      break;
    case 'raise':
      debris(0.022, 10, 1.13, 0.47, 0.56);
      swell(0, 98, 1, 0.96);
      roar(0.06, 0.9, 0.5, 0.63);
      break;
    case 'drain':
      air(0, 0.57, 147, 1200, 2, 0.17, 2.1);
      mode(0.08, 0.49, 124, 266, 0.63, 0.127);
      drops(0.17, 0.69);
      break;
    case 'pact':
      swell(0, 110, 0.97, 0.84);
      ring(0.094, 324, 0.51, 0.73);
      debris(0.12, 4, 1.11, 0.73, 0.134);
      break;
    case 'frost':
      ice();
      break;
    case 'freeze':
      ice();
      ice(0.16, 0.5);
      air(0.04, 0.86, 320, 87, 1.98, 0.074);
      break;
    case 'spike':
      ice(0, 0.67);
      ring(0.027, 1746, 0.36, 0.7);
      break;
    case 'fall':
      air(0, 0.84, 3250, 124, 1.66, 0.34);
      mode(0.015, 0.77, 382, 85, 0.27, 0.16, 3);
      sparks(0.087, 0.55, 0.64);
      break;
    case 'ward':
      swell(0, 165, 0.76, 0.8);
      ring(0.024, 665, 0.62, 0.67);
      break;
    case 'blink':
      swoosh(0, 1.7);
      air(0.035, 0.39, 240, 1450, 1.85, 0.06, 1.9);
      mode(0.016, 0.32, 260, 55, 0.33);
      break;
    case 'stream':
      drops(0, 0.91, 15, 0.44);
      air(0, 0.69, 328, 951, 2, 0.09, 1.5);
      swell(0.05, 165, 0.44, 0.54);
      break;
    case 'shell':
      heart(0);
      ring(0.066, 389, 0.5, 0.79);
      break;
    case 'bond':
      drops(0);
      ring(0.048, 318, 0.52, 0.7);
      ring(0.162, 477, 0.63, 0.78);
      break;
    case 'reservoir':
      heart(0, 0.84);
      swell(0.06, 131, 0.93, 0.71);
      drops(0.17, 0.68, 8, 0.33);
      break;
    case 'dash':
      swoosh(0, 0.78);
      air(0.023, 0.19, 2650, 133, 0.76, 0.019);
      break;
    case 'hurt':
      thud(0, 0.68);
      air(0, 0.16, 842, 247, 1.38);
      break;
    case 'kill':
      thud(0, 0.61);
      air(0.012, 0.29, 1084, 86, 2, 0.041);
      break;
    case 'storm':
    case 'meteor':
      thud(0, 0.68);
      air(0, 0.91, 447, 75, 2.5, 0.07);
      sparks(0, 0.55, 0.64);
      thud(0.11, 0.5, 0.68);
      break;
    case 'loot':
      ring(0, 1132, 0.23, 0.69);
      ring(0.052, 1681, 0.31, 0.52);
      break;
    case 'chain':
      for (let j = 0; j < 5; j++) ring(j * 0.053, 887 + random() * 826, 0.169, 0.74);
      break;
    case 'wyrmRoar':
      // A pair of staggered throats against pitched stone reflections.
      thud(0, 0.57, 0.6);
      roar(0.04, 0.62, 1.08, 1.52);
      roar(0.19, 1.23, 0.48, 1.28);
      ring(0.29, 179, 1.43, 0.37);
      break;
    case 'wyrmFire':
      air(0, 0.71, 139, 1920, 1.89, 0.05, 1.27);
      roar(0.036, 0.75, 0.82, 0.48);
      sparks(0.08, 0.68, 0.87);
      break;
    case 'encounter':
      bossSound(type, { air, mode, ring, thud, sparks, roar, swell, swoosh, heart, wood, debris, drops });
      break;
    case 'kilnBreak':
    case 'rockBreak':
    case 'lash':
    case 'threeThroats':
      kilnSound(key, { debris, thud, air, mode, roar, sparks });
      break;
    case 'wyrmDeath':
      roar(0, 0.73, 1.07, 1.05);
      mode(0.16, 1.31, 169, 43, 0.63, 0.12, 1.4);
      debris(0.61, 16, 0.64, 0.65, 0.49, true);
      thud(1.01, 0.54, 1);
      break;
    case 'roar':
    case 'bear':
    case 'spirit':
      roar(0, name === 'bear' ? 0.74 : 1, 1, 1.17);
      if (name === 'spirit') swell(0.01, 144, 0.8, 1.48);
      break;
  }
  // Remove subsonic drift, soften the largest transients and match perceived levels between materials.
  const n = Math.min(out.length, end + 1);
  let power = 0,
    peak = 0,
    prev = 0;
  for (let i = 0; i < n; i++) {
    prev += 0.009 * (out[i] - prev);
    const v = (out[i] = (out[i] - prev) * Math.min(1, (n - i) / 145));
    power += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const buffer = ac.createBuffer(1, n, rate),
    data = buffer.getChannelData(0);
  const gain = Math.min(0.132 / Math.sqrt(power / n || 1), 1.72 / (peak || 1));
  for (let i = 0; i < n; i++) {
    const v = out[i] * gain;
    data[i] = v / Math.sqrt(1 + v * v);
  }
  return buffer;
}
// One shared pair of short, dark reflections. The soft ceiling is before the existing FX volume and master mute.
function rack(ac, fx) {
  const input = ac.createGain(),
    ceiling = ac.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1;
    return x / Math.sqrt(1 + 1.2 * x * x);
  });
  input.connect(ceiling);
  for (const [time, level, pan] of [
    [0.029, 0.145, -0.78],
    [0.053, 0.095, 0.74],
  ]) {
    const tap = ac.createDelay(0.1),
      tone = ac.createBiquadFilter(),
      gain = ac.createGain();
    tap.delayTime.value = time;
    tone.frequency.value = 3700;
    gain.gain.value = level;
    input.connect(tap).connect(tone).connect(gain);
    if (ac.createStereoPanner) {
      const node = ac.createStereoPanner();
      node.pan.value = pan;
      gain.connect(node).connect(ceiling);
    } else gain.connect(ceiling);
  }
  ceiling.connect(fx);
  return { input, clips: new Map(), last: new Map(), active: 0 };
}
const interval = {
  ...Object.fromEntries(Object.keys(postCues).map((name) => [name, isChime(name) ? 0.085 : 0.32])),
  ...Object.fromEntries(Object.keys(bossCues).map((name) => [name, 0.15])),
  ...Object.fromEntries(Object.keys(figCues).map((name) => [name, 0.36])),
  footstep: 0.074,
  impact: 0.059,
  hit: 0.079,
  lostTrail: 0.65,
  windup: 0.12,
  enemyAttack: 0.091,
  enemyHit: 0.09,
  kill: 0.12,
  hurt: 0.096,
  loot: 0.085,
  crackle: 0.16,
  ignite: 0.11,
  chop: 0.069,
  shatter: 0.06,
  fell: 0.13,
};
function delta(a, b) {
  return Number.isFinite(a) && Number.isFinite(b) ? a - b : 0;
}
function clip(ac, mix, key) {
  const buffer = mix.clips.get(key) || sample(ac, key);
  // The one that has not been used for longest stands first, and goes when there are too many.
  mix.clips.delete(key);
  if (mix.clips.size >= 88) mix.clips.delete(mix.clips.keys().next().value);
  mix.clips.set(key, buffer);
  return buffer;
}
// During idle frames prepare the local hero's common actions and the costliest layered cues.
// Even on browsers without idle callbacks, every clip remains available on first use.
export function prepareFoley(audio, classId) {
  if (!globalThis.requestIdleCallback || !Object.hasOwn(spells, classId)) return;
  const { ac, fx } = audio;
  const weapon = spells[classId][0];
  const keys = [
    'swing.' + weapon,
    'hit.' + weapon,
    'step.grass',
    'step.grass.left',
    'crit.' + weapon,
    'fell.tree',
    'shatter.crate',
    'enemyAttack.beast',
  ];
  if (weapon === 'bow') keys.unshift('draw', 'swing.bow.1', 'swing.bow.2');
  if (weapon === 'bow') keys.push('cock', 'swing.crossbow', 'swing.gun', 'hit.crossbow', 'hit.gun');
  if (weapon === 'sword') keys.push('finish.sword', 'ram');
  for (let slot = 1; slot <= 7; slot++) keys.push(cue('cast', { classId, slot }));
  keys.push(figCues.figTrail, figCues.figBray);
  let brief = 0; // idle moments in a row that were too short. At 144 Hz they all are: then one clip every few seconds.
  function prepare(deadline) {
    if (!keys.length || ac.state === 'closed') return;
    if (fx.gain.value && (deadline.timeRemaining() >= 6 || ++brief > 12)) {
      brief = 0;
      clip(ac, (audio.foley ??= rack(ac, fx)), keys.shift());
      requestIdleCallback(prepare);
    } else setTimeout(() => requestIdleCallback(prepare), fx.gain.value ? 250 : 3000);
  }
  requestIdleCallback(prepare);
}

// True includes intentionally culled sounds. A false return leaves music, UI and scripted cues to audio.js.
export function playFoley(audio, name, e = {}, listener = {}, available = 40, remote = false) {
  const key = cue(name, e);
  if (!key) return false;
  const { ac, fx } = audio;
  if (available <= 0 || fx.gain.value <= 0) return true;
  const dx = delta(e.x, listener.x);
  const dist = Math.hypot(dx, delta(e.y, listener.y), delta(e.z, listener.z));
  if (dist >= 1050) return true;
  const mix = (audio.foley ??= rack(ac, fx));
  const now = ac.currentTime;
  // Another party member striking on the same tick must not suppress the local attack.
  const channel = remote && e.classId ? 'party.' + name : name;
  const budget = name === 'footstep' || name === 'crackle' || dist > 600 ? 8 : interval[name] ? 12 : remote ? 14 : 16;
  if (mix.active >= Math.min(available, budget) || now - (mix.last.get(channel) ?? -1) < (interval[name] || 0.025)) return true;
  mix.last.set(channel, now);
  // Cycle through three separately baked attacks. A new noise excitation per *clip*
  // keeps the release varied without allocating a new buffer on each shot.
  const bow = key === 'swing.bow';
  const take = bow ? mix.nextBow || 0 : 0;
  if (bow) mix.nextBow = (take + 1) % 3;
  const buffer = clip(ac, mix, take ? key + '.' + take : key);
  const src = ac.createBufferSource(),
    gain = ac.createGain();
  src.buffer = buffer;
  const step = name === 'footstep';
  const tune = step ? (e.side < 0 ? 0.977 : 1.023) : e.finisher ? 0.91 : 1;
  src.playbackRate.value = isChime(name) ? 1 : tune + (Math.random() - 0.5) * (step ? 0.09 : bow ? 0.047 : 0.117);
  const level = step ? stepLevel(e) : e.crit || e.finisher ? 0.93 : volume[name] || 0.79;
  const distanceGain = 1 - Math.max(0, dist - 90) / 960;
  gain.gain.value = level * distanceGain * distanceGain * (0.92 + Math.random() * 0.14);
  let node = src;
  if (dist > 260) {
    const filter = ac.createBiquadFilter();
    filter.frequency.value = 10000 - 8 * dist;
    node = node.connect(filter);
  }
  if (dx && ac.createStereoPanner) {
    const pan = ac.createStereoPanner();
    pan.pan.value = Math.max(-0.88, Math.min(0.88, dx / 560));
    node = node.connect(pan);
  }
  node.connect(gain).connect(mix.input);
  if (step && e.cave) gain.connect((mix.cave ??= caveReturn(ac, mix.input)));
  mix.active++;
  src.onended = () => {
    src.disconnect();
    gain.disconnect();
    mix.active--;
  };
  src.start();
  return true;
}
