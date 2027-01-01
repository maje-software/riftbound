// Greaves, feet and vambraces are attached to the same joints that solve for the terrain and weapon grip.
import { sleeveFold } from './roadKit.js';
import { descending } from '../world/descent.js';
import { guardPlate } from './goldwork.js';
import { legChain } from './kinematics.js';
const ink = '#160f20';
const sides = [-1, 1],
  reverse = [1, -1];
export function boots(g, b, v) {
  const { p, ramp, oval, jewel } = b,
    { a, turn, fem, rig, kit, race } = v;
  const greave = kit.legs,
    rank = greave?.rank || 0,
    hide = rank ? greave.base : '#584037',
    rim = rank ? greave.rim : '#88624b',
    shine = rank ? greave.light : '#a57d57',
    stone = race === 'stonekin',
    split = race === 'dreadborn',
    plate = greave?.material === 'plate';
  const size = (fem ? 0.87 : 1) * (stone ? 1.2 : race === 'sylvan' ? 0.88 : 1);
  for (const s of rig.dy * rig.step > 0 ? sides : reverse) {
    if (rig.ride && !rig.ride.vertical && s !== rig.dir * rig.ride.dir) continue;
    const { hip, kneeX, kneeY, dx, dy, ground, swing, roll } = legChain(v, s);
    if (!a.alt && !a.mount && !a.portraitStill && !a.fallT && !descending(a) && !a.jumpT)
      oval(dx + 1, ground, 8 - swing * 3, 1.9, '#0e0b2350');
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(hip, rig.y - 2);
    g.lineTo(kneeX, kneeY);
    g.lineTo(dx, dy - 3);
    g.strokeStyle = ink;
    g.lineWidth = 10 * size + 2.2;
    g.stroke();
    g.strokeStyle = rank ? greave.shade : '#403139';
    g.lineWidth = 10 * size;
    g.stroke();
    p('#fff0d637', [hip, rig.y - 1, kneeX + 3, kneeY, kneeX - 1, kneeY + 2], null);
    // Rotate the boot around its planted sole. Knee plates keep their own pivot.
    g.save();
    g.translate(dx, dy);
    g.rotate(roll);
    g.scale((s < 0 && (rig.ride || turn < 0.65) ? -1 : 1) * size, fem ? 1.07 : stone ? 0.92 : 1);
    const boot = ramp(-6, -12, 12, 7, ink, hide, shine, hide, ink);
    p(
      boot,
      split
        ? [-5, -9, 4, -9, 5, -5, 9, -2, 8, 1, -5, 1, -6, -3]
        : fem
          ? [-4.4, -12, 4.8, -12, 4, -6, 10, -2, 8, 1, -5, 1, -6, -3]
          : [-5.8, -11, 5, -10, 5, -6, 10, -4, 10, 0, 8, 1, -6, 1, -7, -2],
    );
    p('#221628', [-6, -1, 9, -1, 8, 1.4, -5, 1.4], null);
    if (split) p('#201727', [5, -5, 4, 0, 7, 0], null);
    if (plate) {
      p(boot, [-3, -6, 6, -6, 10, -4, 10, -1, -1, -1], ink, 0.86);
      p(shine, [0, -5, 6, -5, 8, -3, 3, -4], null);
    } else {
      p('#fbebb945', [-2, -5, 4, -6, 7, -4, 2, -4], null);
      p(rim, [-5, -8, 5, -7, 5, -5, -5, -6], ink, 0.6);
    }
    if (rank >= 3) {
      const edge = greave.family === 'unburnt' || greave.variant === 1;
      p(rim, edge ? [-5, -5, 1, -3, 11, -6, 9, -2, 3, 0, -5, -3] : [-6, -5, -1, -3, 8, -4, 10, -2, 2, -1, -6, -3], ink, 0.68);
      if (rank >= 4) {
        p(boot, [-3, -4, -9, -7, -6, -8, -10, -12, -3, -10, 0, -5], ink, 1);
        p(rim, [-4, -6, -8, -10, -3, -8, 0, -5], null);
        if (rank === 5) jewel(-3.5, -5, 1.6, greave.gem);
      }
    }
    if (rig.ride) {
      // Leather stirrup strap and brass tread wrap around the near boot.
      p('#512e2b', [-4, -21, 0, -21, 4, -6, 1, -5], ink, 1);
      p('#f6b95a', [-3, -18, -2, -18, 2, -7, 1, -7], null);
      p('#f6c65c', [2, -9, 6, -7, 8, 2, -3, 3, -4, 0, 5, 0, 4, -6, 1, -6], ink, 1);
      oval(2, -7, 1.4, 1.4, '#fff8c6');
    }
    g.restore();
    if (rig.curl && !rank) {
      oval(kneeX, kneeY, 6 * size, 6, ink);
      oval(kneeX, kneeY, 5 * size, 5, hide);
      oval(kneeX - 0.6, kneeY - 2.3, 3.4 * size, 1.6, shine);
    }
    if (rank) {
      g.save();
      g.translate(kneeX, kneeY);
      g.rotate(Math.atan2(kneeX - dx, Math.max(2, dy - kneeY)));
      g.scale(size * s, 1);
      guardPlate(g, greave);
      g.restore();
    }
  }
}

export function sleeve(g, b, v, s, hand, elbowX, elbowY) {
  const { p, ramp } = b;
  const { fem, kit, race } = v;
  const stone = race === 'stonekin';
  const size = (fem ? 0.82 : 1) * (stone ? 1.11 : race === 'sylvan' ? 0.93 : 1);
  const width = 7.6 * size;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(elbowX, elbowY);
  g.lineTo(hand.x, hand.y);
  g.strokeStyle = ink;
  g.lineWidth = width + 2.7;
  g.stroke();
  g.strokeStyle = v.cloth;
  g.lineWidth = width;
  g.stroke();
  // Sleeves taper to the elbow, with rolled cuffs on the linen starter coat.
  const upper = kit.chest?.rank;
  g.save();
  g.rotate(Math.atan2(-elbowX, elbowY));
  g.scale(size, Math.min(1.23, Math.hypot(elbowX, elbowY) / 12));
  const cap = ramp(-5, 0, 10, 2, ink, v.cloth, kit.chest?.light || '#c5b39a', v.cloth, ink);
  p(cap, [-4, 0, -3, -3, 2, -4, 5, -1, 4.7, 9, 2, 11, -5, 9], ink, 1);
  p(upper ? v.uniform : '#d1ba92', [-5, 6, 5, 7, 5, 10, -5, 9], ink, 0.85);
  if (kit.chest && !upper && !kit.shoulders) sleeveFold(g, b, v, s);
  g.restore();
  g.translate(hand.x, hand.y);
  g.rotate(Math.atan2(elbowX - hand.x, hand.y - elbowY));
  g.scale(s * size, 1);
  gauntlet(g, b, v, s, Math.max(4, Math.min(15, Math.hypot(elbowX - hand.x, hand.y - elbowY))));
}

export function gauntlet(g, b, v, s, length) {
  const { p, ramp, oval, jewel } = b,
    { kit, race, fem } = v;
  const cuff = kit.hands,
    stone = race === 'stonekin',
    web = race === 'tidekin';
  const leather = cuff?.base || v.skin;
  if (!cuff) {
    g.strokeStyle = v.skin;
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(0, -length + 1);
    g.lineTo(0, 0);
    g.stroke();
    p('#825137', [-4, -6, 4, -5, 4, -2, -4, -3], ink, 0.88);
    p(v.dye, [-4, -6, 3, -5, 2, -4, -3, -5], null);
  } else {
    const metal = cuff.material === 'plate';
    g.save();
    g.scale(1, length / 12);
    const steel = ramp(-5, -9, 10, 6, cuff.shade, leather, cuff.light, leather, cuff.shade);
    p(steel, metal ? [-5, -3, -6, -12, 0, -10, 6, -14, 5, -3, 0, -1] : [-4, -2, -6, -10, 1, -9, 6, -12, 5, -2], ink, 1.14);
    g.translate(0, -7);
    g.scale(0.85, 0.89);
    guardPlate(g, cuff);
    g.restore();
  }
  if (web || race === 'sylvan') {
    p(web ? v.skin : v.hair, [3, -3, 8, -7, 6, -7, 9, -13, 3, -9], ink, 0.82);
    p('#faffcb8c', [4, -5, 5, -9, 8, -11], null);
  }
  const fist = ramp(-4, -5, 6, 9, cuff?.light || '#f6d6ac', leather, cuff?.shade || '#422134');
  g.scale(1, fem ? 0.92 : 1);
  p(fist, stone ? [-6, -4, 1, -6, 6, -3, 5, 4, 0, 6, -6, 3] : [-5, -3, -1, -5, 4, -4, 5, 2, 3, 5, -3, 5, -5, 2], ink, 1.25);
  p(leather, [-4, -3, -6, -2, -6, 1, -3, 2, -1, 0], ink, 0.85);
  p('#fff4d183', [-3, -3, 0, -4, 3, -3, 4, -1, 0.5, -2, -3, -1], null);
  for (const k of [0, 2.5]) oval(k, 2.8, 0.47, 1.5, ink);
  if (cuff?.rank >= 3) {
    p(cuff.rim, [-5, -3, 0, -1, 5, -3, 4, 0, 0, 1, -4, 0], ink, 0.74);
    if (cuff.rank >= 4) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 2.8;
        p(
          cuff.light,
          [x - 1.3, 1, x + 1, 0, x + 1, 4, x, cuff.family === 'death' || cuff.family === 'hollow' ? 8 : 5.4, x - 1, 4],
          ink,
          0.6,
        );
      }
    }
    if (cuff.rank === 5) jewel(0, -1, 1.5, cuff.gem);
  }
  const band = s < 0 ? kit.ring : kit.ring2;
  if (band) jewel(1.2, 0.6, 1.8, band.gem);
}
