// Armoured crews. Shoulders, wrist, bowstring and weapon grips are solved in a shared moving chest frame.
import { move as V } from './packBeasts.js';
const { sin, cos, max, abs, PI } = Math;
const both = [-1, 1],
  steel = 'm89909b',
  edge = 'pbfc6c3',
  brass = 'mc49656',
  dark = 'm242733',
  leather = 'l633e32',
  char = 'l2e2229',
  wood = 'w82442b',
  ivory = 'beee3c5';
const crests = {
  sun: ['m8c766b', 'mffc363', 'cb22e23', '!ffce65'],
  moon: ['m495880', 'm9eb6d9', 'c3c4294', '!7ee5ff'],
  thorn: ['m4a5f4e', 'mc09959', 'c32613e', '!ddf78a'],
  guard: ['m4c647d', 'macc7c7', 'c2b5b71', '!afeae2'],
  fire: ['m623f3a', 'md68639', 'c8a1c22', '!ff8836'],
  rift: ['m392c50', 'ma18ace', 'c583476', '!ac7fff'],
  trial: ['m796562', 'me7cf99', 'cbcb29f', '!fffbc4'],
  mire: ['m534036', 'mba8355', 'c8b3c32', '!ffc459'],
};
const profiles = {
  briar: ['thorn', 'bow'],
  hill: ['mire', 'axe'],
  ironjaw: ['fire', 'axe', true],
  cityPatrol: ['guard', 'spear'],
  demon: ['fire', 'claw'],
  demonArcher: ['rift', 'orb'],
  twinflame: ['fire', 'claw', true],
  sunarcher: ['sun', 'bow'],
  moonarcher: ['moon', 'bow'],
  sunknight: ['sun', 'sword'],
  moonknight: ['moon', 'sword'],
  suncaptain: ['sun', 'spear', true],
  mooncaptain: ['moon', 'spear', true],
  sunguard: ['sun', 'spear'],
  moonguard: ['moon', 'spear'],
  sunmarshal: ['sun', 'sword', true],
  moonmarshal: ['moon', 'sword', true],
  hushKnight: ['moon', 'sword', true],
  deserter: ['mire', 'spear'],
  hollowjudge: ['trial', 'sword', true],
  cinderking: ['fire', 'axe', true],
  captainRoan: ['guard', 'sword', true],
  emptySuit: ['guard', 'claw', true],
};
function mantle(m, P, t, step, k, w, color, rim) {
  const rows = [0, 0.24, 0.53, 0.88, 0.95, 1].map((h) =>
    Array.from({ length: 15 }, (_, j) => {
      const f = j / 7 - 1;
      return P(
        -5 - 10 * h + 6 * f * f - 8 * h * h * (k + abs(step) * 0.72) + 1.15 * cos(j * 2.8),
        f * (12 + 5 * h) + 3 * h * sin(2 * t - 2 * h),
        20 - h * 38 + 2 * h * sin(t + f * 4) + h * h * (3 * cos(j * 2.7) + 6 * w),
      );
    }),
  );
  m.surface(rows, (i) => (i === 3 ? rim : color), false);
}
function wings(m, P, t, w, k, cloth, trim, gem) {
  for (const s of both) {
    const b = P(-5, 8 * s, 17),
      wave = sin(2 * t + s * 0.13);
    const j = V(b, -5, (12 + 6 * w) * s, 12 + 5 * wave + 8 * w);
    m.rod(b, j, 3.15, 2.2, trim, 6);
    m.rod(j, V(j, 1, 3 * s, 7), 2, 0.01, ivory, 5);
    let last;
    for (let i = 0; i <= 4; i++) {
      const u = i / 4,
        tip = V(j, -2 - 14 * u + 6 * k, (22 - 19 * u + 7 * w) * s, 3 - 36 * u + 8 * sin(2 * t - 0.55) - 10 * k);
      m.rod(j, tip, 2, 0.12, trim, 5);
      if (last) {
        const arc = V(last, -1, -2 * s, 1.3);
        m.tri(j, last, arc, cloth);
        m.tri(j, arc, tip, cloth);
      }
      last = tip;
    }
    m.ball(j, 1.9, gem, 6, 4);
  }
}
function blade(m, p, angle, axe, spear, rim, gem) {
  const h = (d, u = 0, v = 0) => V(p, d * sin(angle) + u * cos(angle), v, d * cos(angle) - u * sin(angle));
  m.rod(h(spear ? -18 : -7), h(axe ? 27 : spear ? 36 : 6), 1.5, 1.24, spear || axe ? wood : leather, 6);
  m.ball(h(spear ? -18 : -7), 2.1, rim);
  if (axe) {
    for (const s of both) {
      const a = h(17, 0, 0),
        b = h(14, 11 * s, 0),
        c = h(23, 13 * s, 0),
        d = h(28, 10 * s, 0),
        f = h(25, 0, 0);
      for (const side of both) {
        const v = h(21, 5 * s, 2.6 * side);
        m.tri(v, a, b, steel);
        m.tri(v, b, c, edge);
        m.tri(v, c, d, edge);
        m.tri(v, d, f, steel);
        m.tri(v, f, a, dark);
      }
    }
    m.rod(h(15), h(25), 3.1, 2.35, rim);
    m.ball(h(20, 0, 2), 1.6, gem);
  } else {
    const base = spear ? 32 : 5,
      top = spear ? 49 : 34;
    m.rod(h(base, 0, -6), h(base, 0, 6), 1.5, 1.5, rim, 6);
    for (const s of both) {
      m.rod(h(base, 0, s * 6), h(base + 4, 0, s * 8), 1.6, 0, rim, 5);
      for (const d of both) {
        const left = h(base, 0, s * 2.8),
          right = h(top - 8, 0, s * 3.5),
          front = h(base, 1.7 * d),
          back = h(top - 8, 1.1 * d);
        m.face([left, right, back, front], s * d > 0 ? edge : steel);
        m.tri(right, back, h(top), s * d > 0 ? steel : edge);
      }
    }
    m.rod(h(base, 1.78), h(top - 6, 1.08), 0.65, 0.06, gem, 5);
  }
}
function guard(m, p, ink, trim, gem, moon) {
  const h = (y, z, x = 0) => V(p, x + y * 0.47, y, z);
  const ring = moon
    ? Array.from({ length: 14 }, (_, j) => h(cos((j * PI) / 7) * 12, sin((j * PI) / 7) * 13))
    : [h(-10, 10), h(0, 14), h(10, 10), h(10, -5), h(0, -17), h(-10, -5)];
  for (let j = 0; j < ring.length; j++) {
    const a = ring[j],
      b = ring[(j + 1) % ring.length];
    m.tri(h(0, 0, 5), a, b, ink);
    m.tri(h(0, 0, -1.7), a, b, char);
    m.rod(a, b, 1.13, 1.13, trim, 5);
  }
  m.ball(h(0, 0, 5), 3.4, trim, 7, 4);
  m.ball(h(0, 0, 7), 2.1, gem, 6, 4);
  for (let j = 0; j < 6; j++) {
    const a = (j * PI) / 3;
    m.rod(h(0, 0, 5), h(8 * sin(a), 10 * cos(a), 2.2), 1.85, 0.02, trim, 5);
  }
}
function marksman(m, P, arm, t, w, k, trim, gem) {
  const grip = P(18 + 6 * w + 4 * k, 6, 10 + 9 * w + 3 * k),
    string = V(grip, -9 - 16 * w, -3, -0.5);
  arm(1, grip);
  arm(-1, string);
  for (const s of both) {
    const mid = V(grip, 3 - 2 * w, 3 * s, 13 * s),
      end = V(grip, -5 - w * 5, 5 * s, (25 - 2 * w) * s),
      tip = V(end, 4, s, 4 * s);
    m.rod(grip, mid, 1.8, 1.6, wood, 7);
    m.rod(mid, end, 1.64, 1, trim, 6);
    m.rod(end, tip, 1.25, 0.05, trim, 5);
    m.rod(end, string, 0.32, 0.32, ivory, 4);
    m.rod(mid, V(mid, 5, 0, 4 * s), 1.3, 0, gem, 5);
  }
  if (k < 0.18) {
    const tip = V(string, 39, 4, 0.7);
    m.rod(string, tip, 0.56, 0.52, ivory, 5);
    m.rod(tip, V(tip, 5), 2.16, 0.1, gem, 5);
    m.rod(string, V(string, 4), 1.6, 0.65, trim, 5);
  }
  const q = P(-9, 4, -1);
  m.rod(q, V(q, 0, 8, 23), 4.53, 4.85, leather);
  for (let i = 0; i < 4; i++) {
    const tip = V(q, 1.5 * (i - 1.5), 10 + 2 * sin(i), 30 + (i % 2) * 3);
    m.rod(V(q, 0, 7, 17), tip, 0.58, 0.58, wood, 5);
    m.rod(tip, V(tip, 0, 1.5, 4), 1.28, 0.51, i % 2 ? ivory : trim, 5);
  }
}
// Captains carry the field colours. The marshals instead wear a solar fan or two crescent blades.
function regalia(m, a, P, H, plate, rim, cloth, gem) {
  const { kind, t, wind: w, strike: k, step } = a;
  if (kind === 'sunmarshal' || kind === 'hollowjudge') {
    for (let j = -5; j <= 5; j++) {
      const point = (r) => H(-9, sin(j * 0.36) * r, cos(j * 0.36) * r - 1);
      m.rod(
        point(9),
        point(18 + (j % 2 ? 0 : 4) + 3 * w),
        2.68,
        0.02,
        j % 2 ? rim : kind === 'sunmarshal' ? 'mfacc56' : ivory,
        6,
      );
      m.ball(point(15), 1.24, gem, 5, 4);
    }
    m.rod(H(-10, 0, -15), H(-9, 0, 12), 2.36, 1.8, plate);
  } else if (kind === 'moonmarshal' || kind === 'hushKnight') {
    for (const s of both) {
      const arc = (u) => H(-11, s * (7 + sin(u * PI) * 13), -12 + 32 * u);
      for (let j = 0; j < 8; j++)
        m.rod(arc(j / 8), arc((j + 1) / 8), 4.5 - 0.54 * j, 4.5 - 0.54 * (j + 1), kind === 'moonmarshal' ? edge : plate, 6);
      m.ball(H(-11, s * 7, 15 + 2 * sin(2 * t)), 1.55, gem, 6, 4);
    }
  } else if (kind === 'suncaptain' || kind === 'mooncaptain') {
    const B = (u, v) =>
      P(
        -9 - 19 * u + 2 * u * sin(t * 2 + u * 5),
        7 + u * (4 * cos(2 * t + u * 4) - step * 6),
        46 - v * 16 - u * u * 5 + u * 4 * sin(t + u * 4 - v),
      );
    m.rod(P(-9, 7, -8), P(-9, 7, 49), 1.24, 1.12, wood, 5);
    m.ball(P(-9, 7, 49), 2.28, rim, 7, 4);
    m.surface(
      [0, 0.1, 0.5, 0.9, 1].map((v) => Array.from({ length: 8 }, (_, j) => B(j / 7, v))),
      (i, j) => (i === 0 || i === 3 || (i === 2 && j === 2) ? rim : cloth),
      false,
    );
  } else if (kind === 'twinflame') {
    for (const s of both) {
      const p = H(-4, s * 9, 9),
        q = V(p, -4, s * 5, 10 + sin(t * 2 + s) * 3);
      m.rod(p, q, 3.94, 0.12, s < 0 ? 'm7f89dc' : rim);
      m.rod(q, V(q, -3, s * 3, 8), 2.12, 0.08, s < 0 ? '!6ecffd' : gem, 5);
    }
  } else if (kind === 'cinderking') {
    for (let j = -3; j <= 3; j++) {
      const p = H(5 * cos(j * 0.72), 7 * sin(j * 0.72), 6);
      m.rod(p, V(p, 0, j * 0.82, 11 + 4 * cos(3 * t + j)), 2.35, 0.02, j % 2 ? rim : '!fb723a');
    }
  } else if (kind === 'emptySuit') {
    m.ball(H(0), [12.22, 12.2, 12.3], plate, 10, 8);
    m.ball(H(9), [5.35, 8.44, 8.45], 'g37726d');
    for (let j = -2; j <= 2; j++)
      m.rod(H(14 - 0.45 * abs(j), 2.7 * j, -7), H(14 - 0.45 * abs(j), 2.7 * j, 7), 0.61, 0.61, rim, 5);
    for (const s of both) {
      m.rod(P(-11, 6 * s, -2), P(-11, 6 * s, 26), 5.23, 5.2, rim, 9);
      m.rod(P(-11, 6 * s, 26), P(-4, 9 * s, 28), 2.14, 2.15, plate);
      m.ball(H(0, 11 * s, 0), [5, 3, 5], rim);
    }
  } else if (kind === 'captainRoan') {
    m.ball(H(-1, 0, 7), [12.45, 17, 4], char, 6, 4);
    m.ball(H(-1, 0, 10), [8.23, 9.1, 4.4], char);
    for (const s of both) m.rod(H(11, 0, 6), H(-3, 16.4 * s, 8.5), 1.12, 1.11, rim, 5);
    for (let i = 0; i < 5; i++)
      m.rod(H(-5, -7, 9), H(-15 - 2 * i, -9 + 2 * i, 20 + 2 * sin(2 * t + i) - i), 2.1, 0.11, i % 2 ? ivory : 'cb34235', 5);
  } else if (kind === 'deserter') {
    m.rod(H(-3, 0, -5), H(0, 0, -10), 8.8, 9.4, cloth);
    m.rod(H(-3, 0, -9), H(-21 + 6 * k, 8 * sin(2 * t), -15 + 6 * w), 4.4, 0.05, cloth, 6);
  }
}
function infantry(m, a) {
  const { kind, t, step, lift, wind: w, strike: k, flinch: hit } = a;
  const [flag, kit, crown] = profiles[kind],
    [plate, rim, cape, gem] = crests[flag],
    bow = kit === 'bow',
    fiend = ['demon', 'demonArcher', 'twinflame'].includes(kind),
    orc = ['hill', 'ironjaw', 'briar'].includes(kind),
    heavy = kit === 'axe',
    cloak = crown || bow;
  const skin = fiend ? (kit === 'orb' ? 's72519b' : 's983939') : bow ? 's849e59' : 'sb56b48';
  const width = heavy ? 15 : bow ? 9 : 12;
  const yaw = 0.16 * step - 0.45 * w + 0.52 * k;
  const base = [k * 5 - w * 3 - hit * 4, 1.3 * step, 26 + abs(step) * 2 - w * 3 - k * 1.5 + 0.7 * sin(t * 2)];
  const P = (x, y, z) => {
    const turn = yaw * Math.min(1, max(0, z * 0.045));
    return V(base, x * cos(turn) - y * sin(turn) + (0.16 * k - 0.14 * hit) * z, y * cos(turn) + x * sin(turn), z);
  };
  for (const s of both) {
    const knee = P(4 + step * s * 6, 6 * s, -11 + max(0, s * lift) * 4),
      toe = [10 * s * step + 3 * max(0, k * s), 6.5 * s, 3 + max(0, s * lift) * 6];
    m.rod(P(0, s * 5, 0), knee, 4.7, 3.6, legging(flag), 7);
    m.rod(knee, toe, 4.4, 2.76, bow ? leather : plate, 7);
    m.ball(knee, [4.87, 4.02, 4.7], bow ? leather : plate, 7, 5);
    m.rod(V(knee, 0, 0, -2), V(knee, 0, 0, -3), 4.1, 4.4, rim);
    m.ball(V(toe, 1.25), [5.81, 3.6, 3.39], char, 8, 4);
  }
  if (fiend) wings(m, P, t, w, k, cape, rim, gem);
  else if (cloak) mantle(m, P, t, step, k, w, cape, rim);
  m.rod(P(0, 0, -3), P(0, 0, 16), 8.8, width, dark, 10);
  m.ball(P(0, 0, 14), [10.3, width + 2, 9.9], orc || bow ? leather : plate, 10, 6);
  m.rod(P(0, 0, 1), P(0, 0, 4), 9.8, 10.2, leather);
  m.ball(P(10, 0, 3), [1.55, 3.1, 2.17], rim, 6, 4);
  for (const s of both) {
    m.rod(P(10, 0, 10), P(3, s * width, 21), 1.58, 2.15, rim, 6);
    m.rod(P(7, 0, 7), P(5, s * 8, 12), 1.05, 1.36, rim, 5);
  }
  m.ball(P(10.7, 0, 13), 2.36, gem, 6, 4);
  m.rod(P(0, 0, 19), P(1, 0, 27), 6, 5, cape);
  const head = P(2 + 2 * k, 0, 31 - w + sin(t * 2 + 0.3) * 0.33),
    H = (...v) => V(head, ...v);
  if (orc || fiend) {
    if (bow && !fiend) {
      m.ball(H(-2, 0, 1), [9.9, 10.15, 11.8], cape, 10, 7);
      m.ball(H(3, 0, -1), [7.1, 8.25, 8.31], char, 9, 6);
    }
    m.ball(H(4), [6.8, 7.25, 7.6], skin, 9, 6);
    m.ball(H(8, 0, -4.5 + k * 2), [4.4, 6.35, 4.47], skin, 8, 5);
    for (const s of both) {
      m.rod(H(11, 4 * s, -5), H(13, 5 * s, -1), 1.54, 0, ivory, 5);
      m.rod(H(9, 0, 1.8), H(5, 7 * s, 4.6), 1.73, 2.55, skin, 6);
      m.ball(H(9.42, s * 3.61, 0.23), [1.35, 1.53, 1.05], gem, 6, 4);
      m.rod(H(1, s * 6, 1), H(-4, s * 15, 6), 3, 0.12, skin, 6);
      if (fiend || crown) {
        const j = H(-1, s * 8, 9);
        m.rod(H(1, s * 5, 4), j, 3.1, 2.08, rim, 7);
        m.rod(j, H(-6, s * 9, 17), 2.46, 0.05, ivory, 6);
      }
    }
    if (!fiend) m.rod(H(0, 0, -3), H(-6, 0, -11), 8.54, 4, cape, 9);
  } else {
    m.ball(head, [8.24, 8.42, 9.1], plate, 10, 6);
    m.rod(H(0, 0, 1), H(0, 0, 3), 8.72, 8.54, rim, 11);
    m.rod(H(8, -5, 0), H(8, 5, 0), 1.78, 1.78, dark, 7);
    m.rod(H(9.6, -4, 0), H(9.6, 4, 0), 0.66, 0.66, gem, 6);
    m.rod(H(10, 0, -7), H(9, 0, 4), 0.62, 1.82, rim);
    for (const s of both) {
      m.rod(H(3, 6 * s, 2), H(5, 5 * s, -8), 3.85, 1.55, steel);
      if (crown) m.rod(H(2, 6 * s, 3), H(-4, 12 * s, 13), 3.2, 0.26, rim, 6);
    }
    if (kind !== 'captainRoan' && kind !== 'emptySuit') {
      m.rod(H(1, 0, 7), H(-2, 0, 12), 2.5, 2.35, rim, 7);
      m.rod(H(-2, 0, 12), H(-12, step * 3, 12), 4.2, 2.9, cape, 7);
      m.rod(H(-12, step * 3, 12), H(-19, sin(t) * 2 + step * 4, 5 + abs(step) * 4 + w * 2), 3.52, 0.1, cape, 6);
    }
  }
  if (crown || kind === 'deserter') regalia(m, a, P, H, plate, rim, cape, gem);
  function arm(s, hand) {
    const shoulder = P(-1, s * width, 18),
      joint = shoulder.map((v, i) => (v + hand[i]) * 0.5 + [-3, 3 * s, -4][i]);
    m.rod(shoulder, joint, 5, 3.38, orc || fiend ? skin : cape);
    m.rod(joint, hand, 4.2, 2.91, plate);
    m.ball(hand, 3.55, leather, 6, 4);
    m.ball(shoulder, [7.66, heavy ? 9.6 : 7, 7.4], plate, 8, 5);
    m.rod(V(shoulder, 0, 0, -2.5), V(shoulder, 0, 0, -1), 7.7, 8, rim, 9);
    if (crown || heavy)
      for (let j = 0; j < 3; j++)
        m.rod(
          V(shoulder, 4 - j * 3, s * 4, 4),
          V(shoulder, 6 - j * 6, s * (9 + j), 10 + 3 * (j % 2)),
          2.84,
          0.15,
          crown ? rim : ivory,
          6,
        );
  }
  if (bow) marksman(m, P, arm, t, w, k, rim, gem);
  else if (kit === 'claw' || kit === 'orb') {
    for (const s of both) {
      const hand = P(9 + 15 * k + 5 * step * s, s * (16 + 6 * w - 6 * k), 4 + 21 * w + 5 * k + sin(t + s));
      arm(s, hand);
      for (let i = -1; i <= 1; i++) m.rod(V(hand, 2, i * 2, 1), V(hand, 11, i * 4, -4 + 6 * k), 1.62, 0.08, ivory, 5);
      if (kit === 'orb' || crown) m.ball(V(hand, 6, 0, 6 + 2 * sin(2 * t + s)), 2 + w * 4, gem);
    }
  } else {
    const hand = P(10 + 12 * k - 4 * w - 4 * step, -width - 2 + 6 * k, 7 + 24 * w + 2 * k + 1.5 * step);
    arm(-1, hand);
    blade(m, hand, 0.55 - 1.25 * w + 1.14 * k + step * 0.12, heavy, kit === 'spear', rim, gem);
    const off = P(12 + 6 * w - 4 * k, width + step * 3, 10 + 3 * w);
    arm(1, off);
    if (!heavy) guard(m, off, cape, rim, gem, flag === 'moon');
  }
}
function legging(flag) {
  return flag === 'moon' ? 'c343452' : 'c462c31';
}
export const warbands = Object.fromEntries(Object.keys(profiles).map((k) => [k, infantry]));
