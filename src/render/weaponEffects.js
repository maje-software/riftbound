// The light on each grip, cutting edge and projectile uses the same forge colours.
// Everything follows the local weapon or velocity transform, with no particle lists.
import { disk, path, star, white, ink, ivory, gold } from './enamel.js';
import { linear } from './gradients.js';

const tones = {
  moon: ['#365fff', '#55faff', '#fff9c2'],
  star: ['#592bea', '#61bbff', '#ffe789'],
  fire: ['#ed2610', '#ff8325', '#fff286'],
  leaf: ['#138266', '#a9f63c', '#e5ffb5'],
  sun: ['#e67419', '#ffda55', '#fffcd2'],
  ice: ['#1f61d6', '#54eaff', '#ddffff'],
  shade: ['#5b19de', '#ce6bff', '#f1d4ff'],
  blood: ['#99002c', '#ff315b', '#ffd4bd'],
  soul: ['#077581', '#4affa2', '#e0ff97'],
  storm: ['#2352c7', '#51baff', '#d4ffff'],
  machine: ['#ae2452', '#52fcff', '#fff7c6'],
};
export function weaponLight(signature) {
  return tones[signature?.tone]?.[1];
}
function orbit(g, t, r, color, stars) {
  for (const s of [-1, 1]) {
    g.save();
    g.rotate(t + (s > 0 ? Math.PI : 0));
    g.strokeStyle = color;
    g.lineWidth = 1.25;
    g.beginPath();
    g.arc(0, 0, r, -1.18, 0);
    g.stroke();
    if (stars) star(g, r, 0, 3.5, ivory);
    g.restore();
  }
}
function sparks(g, t, n, light, r) {
  for (let i = 0; i < n; i++) {
    const f = (t * 1.41 + i / n) % 1;
    star(g, Math.sin(i * 8 + f * 2) * r, -r * f * 1.63, Math.sin(f * Math.PI) * 2.55, i % 2 ? light : white, f);
  }
}
function rune(g, x, y, t, colors, tier, flash) {
  const [dark, light, core] = colors;
  const beat = 0.5 + 0.5 * Math.sin(6 * t);
  g.save();
  g.translate(x, y);
  disk(g, 0, 0, 4 + beat * 2 + flash * 3, light + '3e');
  disk(g, 0, 0, 2.7, dark);
  disk(g, 0, 0, 2.1, light);
  star(g, 0, 0, 2.6 + beat + flash * 4, core, t * 0.7);
  if (tier >= 2) sparks(g, t, tier, light, 7);
  g.restore();
}
export function weaponGlow(g, v, form, secondary = false) {
  const w = secondary ? v.kit.offhand : v.kit.weapon,
    signature = w?.signature;
  if (!signature || v.rig.stored) return;
  const { tier, tone } = signature,
    colors = tones[tone];
  const [, light, core] = colors;
  const { rig, t } = v;
  const flash = secondary ? rig.offFlash : Math.max(rig.flash, rig.focus);
  const grip = v.bow?.grip ?? 15;
  g.save();
  if (form === 'bow') {
    const { span = 31, tip = -11, pull = 0 } = v.bow || {};
    for (const side of [-1, 1]) {
      g.save();
      g.translate(grip, 0);
      g.scale(1, side);
      if (tier >= 2) {
        g.strokeStyle = light;
        g.lineWidth = 1.25 + pull;
        g.beginPath();
        g.moveTo(1, 4);
        g.quadraticCurveTo(3 - 2 * pull, 16, tip + 3, span - 1);
        g.stroke();
      }
      rune(g, tip + 3, span - 1, t + 0.4 * side, colors, tier, pull);
      g.restore();
    }
  } else if (form === 'gun' || form === 'crossbow') {
    const gun = form === 'gun';
    g.translate(0, -4);
    if (tier >= 2) {
      path(g, 'M12 -1L19 -3L16 -1L41 -2L36 0L16 1Z', light);
      if (gun)
        for (let i = 0; i < 3; i++) {
          const f = (t * 1.7 + i / 3) % 1;
          star(g, 40 + f * 9, -6 * f, Math.sin(Math.PI * f) * 2, core);
        }
    }
    rune(g, gun ? 42 : 30, 0, t, colors, tier, v.bow?.kick || 0);
  } else if (form === 'staff' || form === 'skull') {
    g.translate(39, -8);
    if (tier === 3) orbit(g, t * 2.3, 16 + 2 * flash, light, true);
    if (tier >= 2) sparks(g, t, 4, light, 13);
    star(g, 0, -1, 3.1 + 2.3 * flash, core, t);
  } else if (form === 'chalice') {
    g.translate(15, 0);
    g.rotate(-rig.angle * 0.7 + 0.12 + rig.focus * 0.42 + Math.sin(t * 2) * 0.055);
    g.translate(0, -24.4 + Math.sin(t * 3) * 2);
    if (tier >= 2) orbit(g, t * 3, 9, light, tier === 3);
    star(g, 0, 0, 2 + flash * 4, core);
  } else if (form === 'knives') {
    if (!secondary) g.translate(15, 0);
    if (tier >= 2) path(g, 'M8 1Q23 -2 33 -14Q26 -3 14 2L19 -1Z', light);
    rune(g, 25, -6, t + (secondary ? 0.6 : 0), colors, tier, flash);
  } else if (!w.design?.motion) {
    const pole = form === 'axe' || form === 'hammer';
    if (!pole && tier >= 2) path(g, 'M24 -3L41 -11L38 -7L52 -13L32 -3L36 -7Z', light);
    rune(g, pole ? 37 : 43, pole ? 0 : -9, t, colors, tier, flash);
  }
  g.restore();
}

// The tail lives in projected velocity space. Keep the crest at the hit centre.
function legendaryTrail(g, phase, wave, light, core, look) {
  if (look === 'bullet') {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1 + 0.17 * Math.cos(phase * 1.4 + side), side * (1 + 0.26 * Math.sin(phase + side)));
      path(g, 'M-6 0Q-23 16 -43 7L-35 5Q-53 8 -65 1Q-43 5 -27 0Z', light + 'a6');
      path(g, 'M-6 0Q-19 11 -32 7L-24 5L-42 3Z', core);
      g.restore();
    }
  } else if (look === 'bolt') {
    for (let i = 0; i < 3; i++) {
      const f = (phase / 8 + i / 3) % 1;
      g.save();
      g.translate(-23 - 50 * f, 0);
      g.scale(0.32, 1 - f * 0.55);
      g.globalAlpha *= Math.sin(f * Math.PI);
      g.strokeStyle = i % 2 ? core : light;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 12, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  } else if (look === 'hemomancer') {
    g.beginPath();
    g.moveTo(-73, 0);
    const x = -20 - 35 * ((phase / 7) % 1);
    for (const [dx, y] of [
      [-10, 0],
      [-6, 4],
      [-3, -10],
      [2, 10],
      [5, -4],
      [9, 0],
    ])
      g.lineTo(x + dx, y);
    g.lineTo(-6, 0);
    g.strokeStyle = core;
    g.lineWidth = 1.3;
    g.stroke();
  } else if (look === 'knife' || look === 'shadowstalker') {
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side);
      g.translate(-8, Math.sin(phase) * 4);
      path(g, 'M0 4Q-23 17 -63 12Q-27 13 -12 5Z', light + 'a8');
      path(g, 'M-12 3Q-32 13 -48 8Q-34 10 -12 3Z', core);
      g.restore();
    }
  } else if (look === 'necromancer') {
    for (let i = 0; i < 3; i++) {
      const f = (phase / 9 + i / 3) % 1;
      g.save();
      g.translate(-12 - 59 * f, Math.sin(phase * 0.54 + i * 2.1) * 8);
      g.scale(1 - f * 0.57, 1 - f * 0.6);
      g.globalAlpha *= 1 - f;
      path(g, 'M4 0Q3 7 -6 6L-15 2L-20 5Q-13 -2 -18 -7Q-12 -3 -9 -5Q2 -10 4 0Z', light + 'b0');
      path(g, 'M1 0L-5 -2L-2 2Z', ink);
      g.restore();
    }
  } else {
    for (const side of [-1, 1]) {
      g.strokeStyle = side === 1 ? core : light;
      g.lineWidth = 1.35;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-21, side * 32 * Math.sin(phase), -43, -side * 28 * Math.cos(phase), -75, wave);
      g.stroke();
    }
  }
}
function plume(g, t, s, length, colors, tier, look) {
  const [dark, light, core] = colors;
  const wave = Math.sin(t * 19 + s) * 6;
  g.save();
  g.scale(length / 80, 1);
  g.fillStyle = linear(-80, 0, 0, 0, dark + '00', dark + 'a0', light + 'ee');
  g.beginPath();
  g.moveTo(-80, wave);
  g.bezierCurveTo(-42, -wave - 3, -30, -10, -1, -6);
  g.lineTo(0, 6);
  g.bezierCurveTo(-28, 12, -41, -wave, -80, wave);
  g.fill();
  if (tier === 3) legendaryTrail(g, s + t * 13, wave, light, core, look);
  for (let j = 0; j < 2 * tier; j++) {
    const u = (t * 2.3 + s + j / (tier * 2)) % 1;
    star(g, -74 * u, (6 + 6 * u) * Math.sin(j * 8 + s + u * 3), Math.sin(u * Math.PI) * 2.5, j % 2 ? light : core, u);
  }
  g.restore();
}
function arrow(g, t, colors, bolt, legendary) {
  const [dark, light, core] = colors;
  path(g, 'M-37 -1.7L1 -2V2L-37 1.7Z', dark, 2);
  path(g, 'M-36 -1H1V0H-36Z', core);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    path(g, bolt ? 'M-13 1L-22 8L-17 2L-33 10L-25 1Z' : 'M-18 1L-39 8L-34 4L-43 4L-32 0Z', light, 1.8);
    path(g, 'M-19 1L-34 5L-28 1Z', core);
    if (legendary) {
      g.translate(-11, 0);
      g.scale(1, 0.74 + 0.27 * Math.sin(t * 18));
      path(g, bolt ? 'M1 1L-4 14L2 10L5 2Z' : 'M4 1Q-4 18 -18 10Q-7 12 0 0Z', gold, 1.5);
      path(g, bolt ? 'M1 2L-2 11L3 4Z' : 'M1 1Q-3 13 -16 11Q-7 11 0 1Z', core);
    }
    g.restore();
  }
  path(g, bolt ? 'M-12 -9L6 -4L11 0L6 4L-12 9L-6 0Z' : 'M-14 -7L13 0L-14 7L-6 0Z', light, 2.3);
  path(g, 'M-8 -4L11 0H-5Z', white);
  path(g, 'M-7 4L10 0H-5Z', dark);
  star(g, -1, 0, 3.8, core, t * 4);
}
function comet(g, t, colors) {
  const [dark, light, core] = colors;
  path(g, 'M-57 0L-17 -3L-24 -7L1 -3L6 0L1 3L-30 6L-17 2Z', light);
  path(g, 'M-10 -4L3 -4L9 0L3 4L-10 4L-15 0Z', dark, 2);
  path(g, 'M-9 -3L3 -3L8 0L-7 2L-11 0Z', core);
  path(g, 'M-42 0L3 -1L7 0L-11 1Z', white);
  g.save();
  g.scale(0.52, 1);
  orbit(g, t * 13, 10, light, true);
  g.restore();
}
function knives(g, t, colors) {
  const [dark, light, core] = colors;
  g.save();
  g.rotate(t * 15);
  for (let j = 0; j < 2; j++) {
    g.rotate(Math.PI);
    path(g, 'M21 4Q15 -17 -10 -13Q15 -22 21 4Z', light + 'bb');
    path(g, 'M-3 -3Q7 -9 15 -3L21 4Q12 -1 3 5Z', dark, 2);
    path(g, 'M1 -3Q13 -10 21 4Q13 -3 4 1Z', light);
    path(g, 'M8 -5L14 -3L20 3L13 -2Z', white);
  }
  path(g, 'M-6 0L0 -6L6 0L0 6Z', gold, 1.7);
  disk(g, 0, 0, 3, dark);
  star(g, 0, 0, 3, core);
  g.restore();
}
function orb(g, t, colors, look, legendary) {
  const [dark, light, core] = colors;
  if (look === 'necromancer') {
    // Spectral jaw stays aligned with the flight path.
    path(g, 'M-12 -3Q-9 -12 3 -10Q12 -9 11 0L8 3L9 7L0 9L-5 4L-12 7L-8 0Z', light, 2.6);
    path(g, 'M-9 -3Q0 -13 9 -6Q2 -9 -4 -3Z', core);
    path(g, 'M-3 -4L6 -1L3 3L-2 2ZM8 -1L10 -3L9 1ZM1 5H3V9H1ZM5 4H7V8H5Z', ink);
    path(g, 'M-11 -3L-17 -10L-8 -6L-3 -10L-7 -1L-3 4L-10 2Z', dark);
    path(g, 'M-10 -3L-14 -7L-8 -4L-6 -6L-8 0Z', core);
    path(g, 'M-2 -6Q3 -10 7 -6L5 -6L2 -4Z', white);
    disk(g, 1, 0, 1.4, core);
    if (legendary) {
      g.save();
      g.translate(3, 8 + Math.sin(t * 18) * 1.4);
      path(g, 'M-5 -3L-2 0L6 -1L4 2L-4 3Z', core, 1.5);
      g.restore();
    }
  } else if (look === 'hemomancer') {
    g.save();
    g.scale(1 + Math.sin(t * 18) * 0.08, 1);
    path(g, 'M0 -6Q12 -14 11 -3Q11 5 0 11Q-12 5 -11 -4Q-10 -13 0 -6Z', dark, 2);
    path(g, 'M0 -4Q9 -11 8 -2L0 8L-8 -2Q-9 -10 0 -4Z', light);
    path(g, 'M-10 0H-3L-1 -6L1 3L3 -1H10L3 1L0 6L-2 0Z', white);
    g.restore();
  } else if (look === 'warrior') {
    path(g, 'M-6 -19Q21 0 -6 19Q5 0 -6 -19Z', light, 2);
    path(g, 'M-3 -15Q16 0 -3 15Q10 0 -3 -15Z', core);
    star(g, 3, 0, 5, white);
  } else {
    g.save();
    g.rotate(t * 5);
    path(g, 'M-11 0L-7 -8L0 -11L9 -7L11 0L7 8L0 11L-9 7Z', dark, 2.2);
    path(g, 'M-11 0L0 -4L0 -11L4 -3L11 0L3 3L0 11L-4 4Z', light);
    path(g, 'M-10 -1L-6 -7L1 -10L-3 -4Z', core);
    star(g, 0, 0, 9, core);
    if (legendary) {
      g.scale(1.6, 0.68);
      orbit(g, t * 4, 12, gold, true);
      disk(g, 12 * Math.cos(t * 4), 12 * Math.sin(t * 4), 2, white);
    }
    g.restore();
  }
  if (legendary && look !== 'necromancer') orbit(g, t * 6, 14, light, true);
}
// Leave the hit centre, direction, height and poison indicator with the original shot.
export function enchantedShot(g, signature, look, t, s, speed) {
  const colors = tones[signature?.tone];
  if (!colors) return false;
  const phase = t + s * 0.13;
  const { tier } = signature;
  if (tier === 1) {
    sparks(g, phase, 3, colors[1], 12);
    return false;
  }
  plume(g, t, s, Math.min(90, speed * 0.118), colors, tier, look);
  const legendary = tier === 3;
  if (look === 'arrow' || look === 'ranger' || look === 'bolt') arrow(g, phase, colors, look === 'bolt', legendary);
  else if (look === 'bullet') comet(g, phase, colors);
  else if (look === 'knife' || look === 'shadowstalker') knives(g, phase, colors);
  else orb(g, phase, colors, look, legendary);
  return true;
}
