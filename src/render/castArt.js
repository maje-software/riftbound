// Visual-only timing curves and class silhouettes for attacks, impacts and ultimates.
import { weaponLight } from './weaponEffects.js';
import { kestrelWing } from './kestrelArms.js';
import { moonKnife } from './shadowArts.js';
import { shots } from '../items/loadout.js';
const tau = Math.PI * 2;
const ice = '#edffff';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => t * t * (3 - 2 * t);
function fleck(g, x, y, r, c, angle = 0) {
  const dx = r * Math.cos(angle),
    dy = r * Math.sin(angle);
  g.beginPath();
  g.moveTo(x - dx, y - dy);
  g.lineTo(x - dy * 0.24, y + dx * 0.24);
  g.lineTo(x + dx, y + dy);
  g.lineTo(x + dy * 0.24, y - dx * 0.24);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
function glimmer(g, x, y, r, c) {
  fleck(g, x, y, r, c);
  fleck(g, x, y, r * 0.86, c, Math.PI / 2);
  fleck(g, x, y, r * 0.6, ice);
}
function filament(g, colour, width, x, y, u, v, h, k) {
  g.lineCap = 'round';
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(u, v, h, k);
  g.stroke();
}
// The string is let go in the moment the arrow leaves. The grip and string are
// computed once for the bow, free hand, nock and both bending limbs.
export const LOOSE = shots.bow.wind;
export function bowFrame(age) {
  const fired = age >= LOOSE,
    elapsed = age - LOOSE;
  const pull = age < 0 ? 0 : fired ? Math.exp(-elapsed * 33) * Math.cos(elapsed * 80) : ease(clamp(age / LOOSE));
  const recoil = fired ? Math.sin(elapsed * 44) * Math.exp(-elapsed * 16) : 0;
  const grip = 24 + pull * 3.6 - recoil * 3.8;
  const draw = fired ? ease(clamp((elapsed - 0.026) / 0.144)) : 0;
  const string = -11 - 21 * pull;
  return {
    grip,
    pull,
    string,
    tip: -11 - pull * 6,
    span: 31 - pull * 4,
    hand: fired ? (-8 - 8 * recoil) * (1 - draw) + 13 * draw : grip + string,
    reload: fired ? ease(clamp((elapsed - 0.094) / 0.068)) : 1,
    hold: fired ? 1 - ease(clamp((elapsed - 0.064) / 0.106)) : ease(clamp(age / 0.043)),
    kick: recoil,
    burst: fired ? clamp(1 - elapsed / 0.13) : 0,
  };
}
function bowString(g, b, c) {
  if (!b.burst) return;
  g.save();
  g.globalAlpha *= b.burst;
  const reach = 21 + 14 * (1 - b.burst);
  for (const d of [-1, 1]) {
    filament(g, c, 1.9, 1, d * 23, reach * 0.7, d * 19, reach * 0.8, d * 3);
    fleck(g, reach - 5, d * (9 + 8 * (1 - b.burst)), 11, '#ecffc5', -d * 0.17);
  }
  glimmer(g, 11, 0, 12 * b.burst, '#ffffaa');
  g.restore();
}
// The tips share their exact nocking coordinates with bowFrame. The two
// laminates bend around a tapered riser, keeping the outside edge off the chest.
export function heldBow(g, b, v, w) {
  const { p, ramp, jewel, oval } = b;
  const frame = v.bow || bowFrame(1);
  const { grip, pull, span, tip, string, reload } = frame;
  const { base, shade, rim, light, gem, rank, variant } = w;
  const ink = '#170f21';
  const horn = rank ? rim : '#d6b583';
  const wood = rank
    ? ramp(-9, 0, 15, 2, shade, base, light, base)
    : ramp(-9, 0, 15, 2, '#69382b', '#aa6336', '#e5ad66', '#83462e');
  g.translate(v.bow ? grip : 15, 0);
  if (v.a.posedForPortrait) g.scale(0.8, 0.8);
  bowString(g, frame, v.c);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(1, d);
    // The inner and outer arcs meet at the same horn nock even at full draw.
    const bend = 1.8 * pull;
    g.beginPath();
    g.moveTo(-3, 2);
    g.bezierCurveTo(-2 - bend, 16, tip + 3, span - 8, tip, span);
    g.lineTo(tip + 3.5, span);
    g.bezierCurveTo(tip + 6, span - 7, 6 - bend, 18, 4, 1);
    g.closePath();
    g.fillStyle = wood;
    g.strokeStyle = ink;
    g.lineWidth = 1.5;
    g.fill();
    g.stroke();
    filament(g, horn, 1, 0, 6, 0.6 - bend, 14, tip + 2, span - 0.6);
    if (rank) {
      // The rail is cut away behind the feathers, leaving the face and forward arm readable.
      p(horn, [-3, 4, 5, 3, 4 - bend, 10, -1 - bend, 14], ink, 0.8);
      p(light, [0, 11, 6, 6, 4, 11, 8, 10, 0, 17], ink, 0.9);
      if (rank >= 2) jewel(2, 8, 2.2, gem);
      if (rank >= 3) {
        const sweep = 3 + variant;
        p(horn, [0, 15, sweep, 14, 1, 19, 2, 19, tip + 6, span - 5], ink, 0.7);
      }
      if (rank >= 4) {
        p(base, [4, 9, 9, 6, 8, 11, 12, 10, 7, 16, 1, 17], ink, 1);
        p(gem, [3, 15, 9, 11, 6, 15], null);
        if (rank === 5) {
          p(horn, [2, 10, 10, 1, 9, 7, 15, 4, 9, 13, 6, 10, 3, 16], ink, 1);
          p(gem, [6, 9, 9, 5, 8, 9, 12, 7, 9, 11], null);
          jewel(3, 11, 2.5, gem);
        }
      }
    } else {
      // Sinew lashings on the bent starter bow.
      p('#563729', [-3, 6, 4, 6, 3, 9, -4, 9], ink, 0.68);
      p('#c8945b', [-3, 7, 3, 6, -1, 8], null);
    }
    if (w.family === 'kestrel') kestrelWing(g, pull);
    p(horn, [tip, span, tip + 1, span - 4, tip + 5, span - 5, tip + 4, span + 3, tip + 1, span + 5], ink, 1);
    if (rank >= 3) {
      p(light, [tip + 2, span - 1, tip + 8, span - 7, tip + 5, span + 1, tip + 4, span + 4], ink, 0.7);
      if (rank === 5) jewel(tip + 4, span - 1, 2.5, gem);
    }
    g.beginPath();
    g.moveTo(tip, span);
    g.lineTo(string, 0);
    g.strokeStyle = '#30251d';
    g.lineWidth = 2.5;
    g.stroke();
    g.strokeStyle = '#fff8c9';
    g.lineWidth = 1.1;
    g.stroke();
    g.restore();
  }
  oval(0, 0, 4, 5, '#352825');
  if (reload > 0) {
    g.globalAlpha *= reload;
    g.translate(string, -14 * (1 - reload));
    g.rotate(-0.25 * (1 - reload));
    p('#e4b46b', [-2, -1, 41, -1, 41, 1, -2, 1], ink, 0.85);
    p('#f4fffd', [36, -4, 47, 0, 36, 4, 38, 0], ink, 0.9);
    p(weaponLight(w.signature) || (rank ? base : '#646877'), [38, 0, 45, 0, 37, 3], null);
    for (const s of [-1, 1]) {
      p(rank ? light : '#e9dfba', [0, 0, -5, 5 * s, 4, 4 * s, 9, 0], ink, 0.68);
      p(rank >= 3 ? gem : '#845541', [-1, 2 * s, 5, s, 2, 3 * s], null);
    }
  }
}
// A spell leaves a short rotating seal. Its centre remains attached to the
// staff head, so aiming up or across the body never detaches the effect.
export function staffSpark(g, v, x, y) {
  if (v.swing <= 0) return;
  const t = 1 - v.swing,
    rad = 9 + 18 * (1 - v.swing * v.swing);
  g.save();
  g.translate(x, y);
  g.globalAlpha *= Math.min(1, v.swing * 2.2);
  g.scale(0.67, 1);
  g.rotate(t * 2.5);
  const colour = v.hemo ? '#ff3758' : v.mage ? '#91edf9' : '#8ffdaf';
  const count = v.hemo ? 4 : v.mage ? 6 : 3;
  for (let j = 0; j < count; j++) {
    g.rotate(tau / count);
    g.beginPath();
    g.arc(0, 0, rad, 0.12, tau / count - 0.16);
    g.lineWidth = 2;
    g.strokeStyle = colour;
    g.stroke();
    if (v.necro && !v.hemo) filament(g, colour, 3, rad, 0, rad * 1.4, -rad * 0.8, 0, -rad * 0.47);
    else fleck(g, rad, 0, 5, ice, Math.PI / 2);
  }
  glimmer(g, 0, 0, 17 * v.swing, colour);
  g.restore();
}
// Impact sparks belong to the target. The game already sends hit timers
// for each enemy, so guest views never need to infer where the shot landed.
export function contact(g, e) {
  if (!(e.hit > 0 && e.hit <= 0.16)) return;
  const u = 1 - e.hit / 0.16,
    r = Math.min(42, e.r || 18);
  g.save();
  g.translate(e.x, e.y - r * 0.28);
  g.globalAlpha *= 1 - u * u;
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6 + (e.hx || e.x) * 0.123,
      dist = r * (0.4 + u) + 4;
    fleck(g, Math.cos(a) * dist, Math.sin(a) * dist, 3 + 6 * (1 - u), k % 2 ? ice : '#ffd174', a);
  }
  if (u < 0.55) glimmer(g, 0, 0, 14 * (1 - u), '#ffdf91');
  g.restore();
}
export function fallingStone(g, x, y, k, r) {
  g.save();
  // The impact circle stays unobstructed as the fireball accelerates.
  g.strokeStyle = '#ffdf83';
  g.lineWidth = 2;
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8 + k * 0.66;
    g.beginPath();
    g.arc(0, 0, r * 0.92, a, a + 0.4);
    g.stroke();
  }
  g.translate(x, y);
  for (let i = -2; i <= 2; i++) {
    const off = i * 8,
      dy = -170 + Math.abs(i) * 28 + 14 * Math.sin(k * 33 + i);
    filament(g, i % 2 ? '#fd7329ad' : '#ffc145b8', 14, off, 0, off - 28, -65, off + dy * 0.42, dy);
    glimmer(g, off + dy * 0.43, dy, 5, '#ffea9b');
  }
  g.rotate(k * 5);
  g.fillStyle = '#762c29';
  g.strokeStyle = '#ffbf63';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      d = i % 2 ? 26 : 21;
    g.lineTo(d * Math.cos(a), d * Math.sin(a));
  }
  g.closePath();
  g.fill();
  g.stroke();
  for (let j = 0; j < 4; j++) {
    g.rotate(1.61);
    filament(g, '#fa6630', 4, -12, 19, -8, 10, 1, 6);
    fleck(g, -13, 5, 9, '#e4472b', 0.4);
  }
  g.restore();
}
// The sign of each class's ultimate: g around (0, 0), u: how far it has got (0 to 1), rad: the field's radius now.
// These are short, sparse bursts, keeping hostile warning circles visible under the effects of a full party.
export const ultimateMarks = {
  warrior(g, u, rad, colour) {
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      g.beginPath();
      g.moveTo(rad * 0.17, 0);
      g.lineTo(rad * 0.34, 8);
      g.lineTo(rad * 0.59, -12);
      g.lineTo(rad * 0.76, 3);
      g.lineTo(rad * 0.98, 0);
      g.strokeStyle = '#321c25';
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = '#ffcd72';
      g.lineWidth = 2.5;
      g.stroke();
      fleck(g, rad * 0.68, -17 * Math.sin(u * Math.PI), 10, colour, 0.65 * i);
    }
  },
  ranger(g, u, rad) {
    for (let j = 0; j < 8; j++) {
      const x = (j % 2 ? -1 : 1) * (25 + Math.floor(j * 0.5) * 0.2 * rad),
        y = -135 * (1 - u) + j * 9;
      const spread = (1 - u) * 26 * (j % 2 ? -1 : 1);
      filament(g, '#d9ff9c', 1.9, x + spread, y - 46, x + spread * 0.5, y - 22, x, y);
      fleck(g, x, y, 10, ice, 1.57 + Math.atan2(spread, 50));
    }
  },
  mage(g, u, rad) {
    for (let j = 0; j < 3; j++) {
      g.rotate(tau / 3 + u * 0.3);
      g.strokeStyle = '#a8fcff';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, rad * 0.69, rad * 0.22, 0, 0, tau);
      g.stroke();
      const a = u * 9;
      glimmer(g, Math.cos(a) * rad * 0.69, Math.sin(a) * rad * 0.22, 14, ice);
    }
  },
  shadowstalker(g, u, rad, colour) {
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6 + u * 2.2;
      const x = rad * 0.57 * Math.cos(a),
        y = rad * 0.57 * Math.sin(a);
      g.save();
      g.rotate(a);
      const r = rad * 0.78;
      g.beginPath();
      g.arc(0, 0, r, -0.92, 0);
      g.arc(0, 0, r * 0.87, 0, -0.61, true);
      g.fillStyle = '#933bffbd';
      g.fill();
      g.beginPath();
      g.arc(0, 0, r, -0.69, 0);
      g.strokeStyle = '#ffedff';
      g.lineWidth = 1.8;
      g.stroke();
      g.translate(r, 0);
      g.rotate(1.85);
      moonKnife(1.26);
      g.restore();
      glimmer(g, x, y, 7, colour);
    }
  },
  hemomancer: (g, u, rad, colour) =>
    nine(u, rad, (x, y) => {
      filament(g, colour, 3, x, y, x - 21, y - 51 * u, x, y - 90 * u);
      glimmer(g, x, y - 90 * u, 10, '#ffb7b1');
    }),
  necromancer: (g, u, rad, colour) =>
    nine(u, rad, (x, y) => {
      const v = 50 * Math.sin(u * Math.PI);
      for (let d = -1; d <= 1; d++)
        filament(g, d ? colour : '#e4ffd3', 3, x, y, x + d * 7, y - v * 0.75, x + d * 10, y - v + Math.abs(d) * 9);
    }),
};
// Nine places on a slowly turning ring.
function nine(u, rad, paint) {
  for (let j = 0; j < 9; j++) {
    const a = (tau * j) / 9 + u * 0.4;
    paint(rad * 0.62 * Math.cos(a), rad * 0.59 * Math.sin(a));
  }
}
