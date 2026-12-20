// Mobile astrolabe, ceremonial grail and paired kukris. Weapon sockets are the actual solved wrists.
import { TAU, add, mix, sub, unit, cross, points, ease, strap, leather, oak, bronze, X, Y, Z } from './graveCraft.js';
const { sin, cos, abs, min, max, PI } = Math;
const sides = [-1, 1];
function basis(o, f, h) {
  const left = unit(cross(h, f));
  const up = cross(f, left);
  return (x, y, z) => add(add(add(o, f, x), left, y), up, z);
}
export function sleeve(u, v, s, shoulder, elbow, hand) {
  const { rogue, red, female, coat, cloth, metal, rim, trim, silk, gear, dark } = v;
  const { m, ball, rod, curl } = u;
  const w = female ? 0.925 : 1;
  const sec = (t, r) => [...mix(shoulder, elbow, t), w * r];
  const forearm = (t, r) => [...mix(elbow, hand, t), w * r];
  // Upper sleeve opens into either a loose bell or layered leather scales.
  curl(
    [
      sec(-0.05, 3.69),
      sec(0.13, 4.44),
      sec(0.31, 4.31),
      sec(0.68, 3.21),
      sec(0.83, 3.17),
      sec(0.92, 3.31),
      [...elbow, w * 3.26],
      forearm(0.19, rogue ? 3.18 : 4.17),
      forearm(0.29, rogue ? 3.18 : 4.94),
      forearm(0.36, rogue ? 3.05 : 5.27),
      forearm(0.39, 2.98),
    ],
    (i) => [coat, cloth, coat, dark, trim, cloth, cloth, red ? silk : cloth, metal, dark][i],
    12,
    1,
  );
  curl(
    [
      forearm(0.23, 2.85),
      forearm(0.41, 3.05),
      forearm(0.55, 2.88),
      forearm(0.77, 2.33),
      forearm(0.81, 2.54),
      forearm(0.87, 2.43),
      forearm(0.92, 1.91),
      forearm(1, 1.73),
    ],
    (i) => [dark, metal, rogue ? strap : leather, trim, rim, metal, strap][i],
    10,
    1,
  );
  if (gear) {
    const normal = unit(sub(elbow, shoulder)),
      side = [0, s, 0];
    const plate = add(shoulder, side, 1.13);
    ball(plate, [5.22, 5.48, 4.61], metal);
    ball(add(plate, Z, 1.23), [4.9, 5.32, 4.32], rogue ? 'm565573' : red ? 'm994449' : 'm367096');
    for (let i = 0; i < 2; i++) {
      const a = add(add(plate, normal, 1.9 + 2.25 * i), side, 0.86 + i * 0.32);
      rod(a, add(a, normal, 1.71), 5.92 - i * 0.41, metal, 5.42 - i * 0.3);
    }
    const gem = { Rare: 'g48b0e3', Epic: 'ga883fc', Legendary: 'gffc447' }[gear.rarity] || v.gem;
    ball(add(plate, side, 5.23), 1.73, gem);
    if (gear.rarity === 'Legendary' || gear.rarity === 'Epic') {
      // Fins on the pauldrons are bolted at both ends to the moving plate.
      for (let j = 0; j < 3; j++) {
        const root = add(plate, [2.5 - 2.5 * j, 3.98 * s, 2.1]);
        const tip = add(root, [-3 - j, 2.9 * s, 3.91 + j]);
        rod(root, tip, 1.52, rim, 0.17);
        ball(root, 0.91, gem);
      }
    }
  } else if (red) {
    const tip = add(shoulder, [1, s * 3.94, 0.43]);
    ball(tip, 1.35, metal);
  }
  if (m.fine || rogue) {
    rod(mix(elbow, hand, 0.54), mix(elbow, hand, 0.6), 2.95 * w, metal, 2.87 * w);
  }
}
function gauntlet(u, v, wrist, dir) {
  const { ball, rod, m } = u;
  const glove = v.rogue ? 'l43313f' : 'l604032';
  ball(wrist, [2.59, 2.45, 2.84], glove);
  const f = unit(cross(dir, Y)),
    h = cross(f, dir);
  const finger = (x, y, z) => add(add(add(wrist, f, x), h, y), dir, z);
  for (let j = 0; j < (m.fine ? 4 : 3); j++) {
    const z = 1.47 - j * (m.fine ? 1.02 : 1.45);
    rod(finger(1.17, -1.67, z), finger(2.29, -0.13, z), m.fine ? 0.65 : 0.86, glove);
    if (m.fine) rod(finger(2.26, -0.13, z), finger(1.19, 1.34, z), 0.65, j === 2 ? v.metal : glove, 0.5);
  }
  rod(finger(-0.64, 1.61, 2.06), finger(1.94, 1.21, 1.34), 0.89, glove, 0.68);
}

// Keep the shaft inside the fingers while the head pitches into a meteor call.
function astrolabe(u, v, hand) {
  const { t, step, run, wind, slam, reach, raise, block, wave, down, rim, metal, gem, jewel, flare, coat, pulse } = v;
  const { curve, turn, ball, rod, m } = u;
  const pitch =
      0.086 + 0.31 * run - 0.057 * step - 0.37 * wind + 1.03 * slam - 0.39 * raise + 0.22 * reach + 0.04 * sin(t * 2.45),
    bank = 0.18 - 0.28 * block + 0.27 * wave,
    axis = unit(mix([sin(pitch), sin(bank), cos(pitch) * cos(bank)], [0, 0.995, 0.11], down)),
    q = unit(cross(Y, axis)),
    r = cross(axis, q),
    B = (x, y, z) => add(add(add(hand, q, x), r, y), axis, z);
  gauntlet(u, v, hand, axis);
  const length = min(36.1, (hand[2] - 1.2) / max(0.1, axis[2]));
  rod(B(0, 0, -length), B(0, 0, 26.45), 1.12, oak, 1.48);
  rod(B(0, 0, -length), B(0, 0, -length + 4.64), 0.44, metal, 1.74);
  for (const j of [-6, 5, 16, 20]) rod(B(0, 0, j), B(0, 0, j + 1.39), 1.75, j > 0 ? metal : bronze, 1.86);
  // Inlaid griffins rise from the collar to either side of the stone.
  turn(
    B,
    [
      [21.23, 1.49, 1.49],
      [23.61, 2.75, 2.75],
      [24.32, 2.82, 2.82],
      [26.57, 3.94, 3.94],
      [27.11, 1.62, 1.62],
    ],
    (i) => [metal, rim, coat, metal][i],
  );
  const center = 36.94;
  for (const s of sides) {
    curve(
      B,
      [
        [0, 0, 23.35, 1.13],
        [1.1, s * 4.46, 26.68, 1.06],
        [0.12, s * 9.77, 30.17, 1.45],
        [-0.6, s * 10.42, 37.28, 1.09],
        [0.21, s * 12.59, 40.81, 0.04],
      ],
      metal,
      9,
    );
    rod(B(0.13, s * 10.56, 33.5), B(0.13, s * 10.46, 35.14), 1.51, rim);
  }
  const hot = slam > 0.29;
  const beacon = B(0, 0, center + 1.21 * sin(t * 2.59));
  const radius = 3.29 + 0.17 * sin(t * 3.47) + 0.83 * pulse;
  ball(beacon, radius, hot ? 'gdc5128' : jewel);
  ball(add(beacon, [0.93, 0.26, radius * 0.29]), radius * 0.84, hot ? '!ffc368' : flare);
  for (const s of sides) {
    const spin = t * s * 0.95 + 0.38 + v.thrust * 2.4,
      cs = cos(spin),
      sn = sin(spin),
      H = (a) => B((6.14 + s * 1.5) * cos(a) * cs, (6.14 + s * 1.5) * cos(a) * sn, center + (6.14 + s * 1.5) * sin(a)),
      N = m.fine ? 23 : 14;
    const ring = points(N + 1, (_, f) => [...H(f * TAU), s > 0 ? 0.44 : 0.61]);
    u.curl(ring, s > 0 ? rim : metal, 6, 1, X);
    ball(H(-spin), 1.23, s > 0 ? gem : rim);
  }
  // A free north star above the instrument, drawn only when the spell responds.
  if (pulse > 0.08) {
    rod(B(0, 0, 45), B(0, 0, 47), 0.04, flare, 1.43 * pulse);
    rod(B(0, 0, 47), B(0, 0, 48 + 3 * pulse), 1.43 * pulse, flare, 0.06);
  }
  if (v.ult && raise > 0.03) {
    // Astral Collapse unfolds a moving, three-pointed constellation from the staff.
    const spin = t * 4.4,
      spread = raise * 14.9;
    for (let j = 0; j < 3; j++) {
      const a = spin + (j * TAU) / 3;
      const orb = B(spread * cos(a), spread * sin(a), center + 3.7 * sin(a * 2));
      ball(orb, 1.54 * raise, flare);
      u.curl(
        points(6, (_, f) => {
          const phase = a - 1.58 * f,
            d = spread * (1 - 0.34 * f);
          return [...B(d * cos(phase), d * sin(phase), center + 3.7 * sin(phase * 2)), (0.43 - 0.4 * f) * raise];
        }),
        gem,
        5,
        1,
      );
    }
  }
  return beacon;
}

function chalice(u, v, hand, p) {
  const { m, turn, rod, curve, ball } = u;
  const { t, run, breath, step, raise, metal, rim, gem, jewel, flare, cloth, down, pulse, reach } = v;
  const tilt = 0.09 + 0.12 * run + 0.055 * step + 0.026 * breath - 0.25 * raise + 0.11 * reach,
    axis = unit(mix([sin(tilt), 0.07, cos(tilt)], [0.86, 0.54, 0.11], down)),
    forward = unit(cross(Y, axis)),
    side = cross(axis, forward),
    C = (x, y, z) => add(add(add(hand, forward, x), side, y), axis, z);
  gauntlet(u, v, hand, axis);
  turn(
    C,
    [
      [-5.89, 0.05, 0.05],
      [-5.36, 4.63, 4.63],
      [-4.74, 4.53, 4.53],
      [-3.76, 2.55, 2.55],
      [-3.4, 1.12, 1.12],
      [3.42, 1.08, 1.08],
      [3.74, 2.44, 2.44],
      [4.83, 2.25, 2.25],
      [5.82, 3.52, 3.52],
      [8.62, 5.48, 5.48],
      [10.74, 5.99, 5.99],
      [11.39, 6.13, 6.13],
      [11.56, 5.43, 5.43],
      [10.46, 5.26, 5.26],
      [10.46, 0.09, 0.09],
    ],
    (i) => [bronze, rim, metal, metal, bronze, rim, gem, metal, cloth, metal, rim, metal, bronze, 'g8e1222'][i],
  );
  for (const s of sides) {
    curve(
      C,
      [
        [0, s * 2.53, 6, 0.67],
        [0, s * 7.03, 6.51, 0.67],
        [0, s * 7.93, 10.39, 0.56],
        [0, s * 6.24, 10.39, 0.37],
      ],
      rim,
      7,
    );
    ball(C(5.19 * s, 0, 9.08), [1.42, 1.53, 1.74], jewel);
  }
  const charge = (p.hero.bloodEnergy ?? p.bloodEnergy ?? 0) / 100;
  const height = 18.27 + sin(t * 3.43) * 1.21 + 3.48 * pulse;
  const drop = C(0.89 * cos(t * 2.5), 0.83 * sin(t * 2.52), height);
  const d = 2.71 + 0.67 * charge + 0.21 * sin(t * 5.1) + 0.54 * pulse;
  if (charge >= 0.995) {
    // A full chalice beats twice per cycle. The lifted lobes surface as one ruby heart.
    const beat = 1 + 0.13 * max(0, sin(t * 8.43)) ** 8 + 0.072 * max(0, sin(t * 8.43 - 1.71)) ** 10;
    const heart = (x, y, z) => add(add(add(drop, forward, beat * x), side, beat * y), axis, beat * z);
    const rows = points(m.fine ? 15 : 9, (_, f) => {
      const angle = (f - 0.5) * PI;
      const depth = sin(angle) * 3.14;
      const r = cos(angle);
      return points(m.fine ? 30 : 18, (j) => {
        const a = (TAU * j) / (m.fine ? 30 : 18);
        const y = sin(a) ** 3 * 6.33;
        const z = 0.38 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) + 1.25;
        return heart(depth, r * y, r * z);
      });
    });
    m.surface(rows, 'gb51037');
    for (const side of sides) {
      ball(heart(2.02, side * 2.54, 3.17), 0.67, flare);
      rod(heart(2.17, side * 2.37, 2.97), heart(2.71, side * 1.8, 2.29), 0.59, flare, 0.09);
    }
  } else {
    ball(drop, [d, d, d * 1.17], 'gda163d');
    ball(add(drop, [d * 0.42, 0, d * 0.59]), d * 0.52, flare);
    rod(add(drop, Z, d * 0.43), add(drop, Z, d * 1.68), d * 0.75, 'gdc1630', 0.05);
  }
  for (const s of sides) {
    const spin = t * 2.56 + (s === 1 ? 0 : PI);
    ball(C(4.64 * cos(spin), 4.64 * sin(spin), height - 1.34 + sin(t * 3.57)), 0.96, s === 1 ? jewel : flare);
  }
  if (m.fine)
    curve(
      C,
      [
        [1, 0, 11.18, 0.91],
        [0.11, 0.55, 13.53, 0.29],
        [-0.32, 0.47, height - 1.05, 0.13],
      ],
      'gcc1637',
      7,
    );
  if (v.ult && raise > 0.03) {
    // Streamers lift out of the cup before the eclipse opens.
    for (const s of sides) {
      u.curve(
        C,
        points(12, (_, f) => {
          const a = (s * PI) / 2 + t * 4.6 + f * 4.2,
            r = raise * (3 + 4 * f);
          return [r * cos(a), r * sin(a), 11 + f * 22 * raise, raise * (0.84 - 0.72 * f)];
        }),
        s === 1 ? flare : 'gdd253d',
        6,
        1,
      );
    }
  }
  return drop;
}
function spellPalm(u, v, elbow, hand) {
  const { m, ball, curl, rod } = u;
  const { reach, wind, raise, thrust, wave, t, down, flare, jewel, metal, pulse, slam } = v;
  const aim = unit(mix(unit(sub(hand, elbow)), [1, 0.02, 0.14 + raise], 0.25 + 0.56 * reach));
  const P = basis(hand, aim, abs(aim[2]) < 0.9 ? Z : X);
  const skin = 's' + v.skin.slice(1),
    open = (0.34 + thrust * 0.62 + 0.2 * wind) * (1 - down);
  ball(hand, [2.65, 2.59, 1.84], skin);
  for (let i = 0; i < 4; i++) {
    const y = i - 1.5,
      bend = (1 - open) * 1.43 - 0.24 * raise,
      curlAt = (d, k) => P(0.69 + d * cos(k * bend), y * (1.13 + open * 0.18 * d), d * sin(k * bend) - abs(y) * 0.27),
      end = 4.67 - 0.74 * abs(y);
    const A = curlAt(1.63, 0.05),
      B = curlAt(3.18, 0.59),
      D = curlAt(end, 0.77);
    curl(
      [
        [...P(0.09, y, 0.14), 0.73],
        [...A, 0.66],
        [...B, 0.53],
        [...D, 0.19],
      ],
      skin,
      7,
      1,
    );
    if (i === 1 && m.fine) rod(A, mix(A, B, 0.41), 0.73, metal);
  }
  rod(P(-0.74, 1.58, 0.11), P(1.7, 3.79, 1.47), 0.81, skin, 0.57);
  const stone = add(hand, [4.13 + 5.71 * reach, -0.51 - 1.2 * wave, 6.44 - 3.78 * reach + 3 * raise + 0.88 * sin(t * 3.13)]);
  const size = (0.91 + 0.32 * sin(t * 2.13) + 2.32 * pulse + 1.39 * wind) * (1 - down);
  if (size > 0.12) {
    ball(stone, size, slam > 0.4 ? '!f89b40' : flare);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + t * 3.32 + 3.7 * thrust,
        d = size + 1.58;
      const b = add(stone, [d * cos(a), d * sin(a), d * 0.67 * cos(a * 2 + t)]);
      ball(b, 0.34 + size * 0.16, i === 0 ? jewel : flare);
    }
  }
  return stone;
}

// A distal curve and narrow central fuller keep the knife readable from both sides.
// Local blade Y points across the cut, X towards the tip.
function knife(u, v, s, hand, p) {
  const { m, rod, ball } = u;
  const { step, run, wind, thrust, fan, cross, fold, down, metal, rim, flare, gem, jewel, move, slash, second, reap } = v;
  const left = s === -1,
    strike = move === 'cross' ? (left ? second : slash) : 0,
    flick = move === 'throw' && !left ? thrust : 0,
    // Reverse grip in the trailing hand, edge facing outward.
    base = left ? -0.49 : 2.37,
    restingBank =
      base +
      (0.52 - base + 1.04) * cross -
      strike * 2.27 +
      (0.15 - base) * flick +
      0.49 * fan +
      0.35 * wind -
      0.31 * reap +
      0.38 * step * (1 - thrust),
    bank = restingBank * (1 - v.whirl) + 1.48 * v.whirl,
    pitch = (left ? 0.29 : -0.41) + 0.23 * run + 0.34 * wind + 1.22 * fold + (left ? 0.46 : -0.34) * strike - 0.26 * flick,
    axis = unit(mix([cos(bank) * cos(pitch), s * sin(bank) * cos(pitch), sin(pitch)], [-0.51, s * 0.86, 0], down)),
    K = basis(hand, axis, Z);
  if (move === 'throw' && !left && p.attack > 0.046 && p.attack < 0.195) {
    // Open the casting hand as the projectile leaves. A new blade is drawn on recovery.
    ball(hand, [2.86, 2.25, 1.64], 'l43313f');
    const f = basis(hand, unit([1, 0.18, -0.23]), Z);
    for (let j = -1.5; j < 2; j++) rod(f(1, j, 0.51), f(5.06 - 0.45 * abs(j), j * 1.61, 0.91), 0.79, 'l43313f', 0.34);
    return f(5, 0, 0);
  }
  gauntlet(u, v, hand, axis);
  rod(K(-5.6, 0, 0), K(4.27, 0, 0), 1.07, strap);
  rod(K(-5.67, 0, 0), K(-4.09, 0, 0), 1.15, metal, 1.92);
  ball(K(-5.87, 0, 0), 1.32, jewel);
  for (const a of sides) {
    rod(K(3.38, 0, 0), K(4.52, a * 4.26, 0.73 * a), 1.26, metal, 0.67);
    rod(K(4.52, a * 4.26, 0.73 * a), K(7.12, a * 5.37, 0.98 * a), 0.72, rim, 0.07);
  }

  const keys = [
    [4.12, 0, 1.68],
    [6.1, -0.21, 2.45],
    [10.92, -0.66, 1.84],
    [16.2, -0.29, 2.11],
    [20.34, 0.89, 1.78],
    [24.84, 3.82, 0.02],
  ];
  const steel = { Legendary: 'mffc54a', Epic: 'mb899f6', Rare: 'm8ad4ec' }[v.equip.mainhand?.rarity] || 'mb2bacd';
  for (const flip of sides) {
    const rows = keys.map(([x, y, w]) =>
      [-1, -0.64, 0, 0.64, 1].map((f) => K(x, s * (y + f * w), w * (f * 0.41 + flip * (1 - abs(f)) * 0.49))),
    );
    m.surface(rows, (i, j) => (j === 0 || j === 3 ? rim : i < 2 ? metal : steel), false);
    rod(K(6.12, -0.21 * s, 1.21 * flip), K(14.88, -0.41 * s, 1 * flip), 0.26, flip === 1 ? jewel : gem, 0.09);
  }
  // A brief, directional glint travels to the tip as the wrist rolls.
  const glint = move === 'cross' ? sin(PI * ease((p.attack - (left ? 0.102 : 0.024)) / 0.17)) : fan;
  if (glint > 0.1) {
    const x = 7.51 + glint * 12;
    rod(K(x - 2, -0.04, 1.02), K(x + 2, 1, 0.96), 0.39 * glint, flare, 0.19);
  }
  return K(24.84, 3.82 * s, 0);
}
export function weapon(u, v, s, elbow, hand, p) {
  if (v.rogue) return knife(u, v, s, hand, p);
  if (s < 0) return spellPalm(u, v, elbow, hand);
  return v.red ? chalice(u, v, hand, p) : astrolabe(u, v, hand);
}
