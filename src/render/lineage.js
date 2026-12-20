// Local race features, cloth dyes and gait shared by the lit warden, huntsman and grave caller.
import { appearance } from '../player/appearance.js';
const { cos, sin, PI } = Math;
const sides = [-1, 1];
const tint = (c, k = 1, medium = '#') =>
  medium +
  [1, 3, 5]
    .map((i) =>
      Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const rarities = { Legendary: 'pf0b452', Epic: 'mab7fd6', Rare: 'm569ac9', Uncommon: 'm77a374' };
export function wardrobe(m, p) {
  if (!p.hero) return m;
  const a = appearance(p.hero);
  const { look, classId } = p.hero;
  const body = look?.chest?.rarity;
  const skin = tint(a.skin, 1, 's'),
    shadow = tint(a.skin, 0.74, 's'),
    hair = tint(a.hair, 1.12),
    lock = tint(a.hair, 1.45),
    highlight = tint(a.hair, 1.74),
    dye = tint(a.dye, 1, 'c'),
    eye = tint(a.eye, 1.24, '!');
  // Map fixed material names once per outfit. Surface callbacks keep their original strip boundaries.
  const samples =
    classId === 'warrior'
      ? {
          '#ea915d': skin,
          '#b14e35': shadow,
          '#e17a4c': shadow,
          '#822424': a.hair,
          '#c0401f': hair,
          '#fa6926': lock,
          '#dc441a': lock,
          '#ff9f3a': highlight,
          '#063e50': tint(a.eye, 0.65),
          '!5efffe': eye,
          '#0c91a4': dye,
          '#152438': 'm283945',
          '#0a2d50': 'c243746',
          '#a35a34': 'l875135',
          '#fae3b9': 'cbcac95',
          '#b58972': 'c846855',
          '#ffeacb': 'ce2c6a1',
          '#ffefcf': 'cd4bd9e',
          '#d9af88': 'ca28568',
          '*6283a0': 'm748591',
          '*ffe69d': 'pd8b57b',
          '*99532a': 'm87583a',
          '*e6faff': 'pddedf1',
          '#124d73': tint(a.dye, 0.74, 'c'),
          '#5f3227': 'l62392b',
          '#382538': 'l322337',
          '*ffb343': rarities[body] || 'mb8884f',
          '*a4c9e6': 'pabc9dc',
        }
      : classId === 'ranger'
        ? {
            '#dd976c': skin,
            '#b45556': shadow,
            '#90a7df': a.hair,
            '#d7e5ff': hair,
            '#88cdff': lock,
            '#f3f3ff': highlight,
            '#faac85': skin,
            '#165693': tint(a.eye),
            '#7941cf': dye,
            '#202056': 'c212453',
            '#362870': 'c342964',
            '*ffbe48': rarities[body] || 'mddaa58',
          }
        : {
            sd3b69f: skin,
            sb68e78: shadow,
            s855e52: tint(a.skin, 0.53, 's'),
            '#acaba2': lock,
            '#777575': hair,
            '#484745': a.hair,
            '!94edd2': eye,
            c557168: dye,
            caa8857: tint(a.dye, 1.16, 'c'),
            ma97843: rarities[body] || 'ma97843',
          };
  const mat = (c) => samples[c] ?? c;
  return {
    ...m,
    ball: (v, r, c, n, k) => m.ball(v, r, mat(c), n, k),
    rod: (v, w, r, s, c, n) => m.rod(v, w, r, s, mat(c), n),
    face: (v, c) => m.face(v, mat(c)),
    tri: (v, w, u, c) => m.tri(v, w, u, mat(c)),
    surface: (rows, c, closed) => m.surface(rows, typeof c === 'function' ? (i, j) => mat(c(i, j)) : mat(c), closed),
  };
}

// All attachment points are local to the turning head. Silhouette, colour and detail
// stay linked when the head dips independently from the shoulders.
export function lineage(m, H, p, r) {
  if (!p.hero) return;
  const { raceId: race, bodyId, look } = p.hero;
  const { cut, mark, dye, hair, skin, eye } = appearance(p.hero);
  const gold = rarities[look?.head?.rarity] || 'pc79a57',
    glow = tint(eye, 1.17, '!'),
    main = tint(skin, 0.93, 's'),
    dark = tint(skin, 0.58, 's');
  const { ball, rod, face } = m;
  const point = (x, y, z) => H(x * r, y * r, z * r);
  const w = p.run + 0.21 * sin(p.time * 3.3),
    wave = 0.18 * sin(p.time * 3.1) + 0.33 * (p.trailing || 0);
  for (const s of sides) {
    const at = (x, y, z) => point(x, s * y, z);
    const link = (a, b, l, h, c) => rod(at(...a), at(...b), l * r, h * r, c, 7);
    if (race === 'sylvan' || race === 'tidekin') {
      for (let i = 0; i < (race === 'tidekin' ? 3 : 1); i++) {
        const tip = [-0.61 - 0.15 * i, 2.18 - 0.17 * i, 0.71 - 0.46 * i];
        face([at(0.24, 0.68, 0.25), at(...tip), at(-0.37, 1.42, -0.13 - 0.19 * i), at(0.1, 0.77, -0.34)], main);
        link([0.09, 0.86, 0.23], tip, 0.145, 0.013, i ? dye : main);
        link([0.06, 1, 0.04], [-0.44, 1.84 - 0.12 * i, 0.51 - 0.42 * i], 0.075, 0.015, dark);
        if (race === 'tidekin') ball(at(...tip), 0.062 * r, glow, 6, 4);
      }
      link([-0.34, 1.45, 0.36], [-0.27, 1.31, -0.13], 0.049, 0.068, gold);
    }
    if (race === 'dreadborn') {
      const horn = [
        [0.13, 0.62, 0.37],
        [0.05, 1.05, 0.91],
        [-0.31, 1.34, 1.48],
        [-0.98, 1.5, 1.82],
        [-1.31, 1.38, 2.02],
      ];
      for (let i = 0; i < 4; i++) {
        link(horn[i], horn[i + 1], 0.33 - i * 0.078, 0.25 - i * 0.08, i === 1 ? 'l401f2a' : dark);
        if (i < 3) ball(at(...horn[i + 1]), 0.262 - i * 0.078, i === 1 ? gold : dark, 8, 5);
      }
    } else if (race === 'vulpin') {
      const ear = at(-0.12, 1.32, 1.91 + 0.12 * sin(p.time * 5 + s * 2.4));
      const left = at(0.45, 0.27, 0.73),
        right = at(0.21, 1.21, 0.17),
        back = at(-0.72, 0.81, 0.51);
      face([left, ear, right], main);
      face([back, ear, right], dark);
      face([back, left, ear], hair);
      face([at(0.53, 0.52, 0.83), at(0.081, 1.21, 1.64), at(0.38, 1.05, 0.47)], 'se6ab82');
      ball(at(0.98, 0.14, -0.23), [0.28 * r, 0.22 * r, 0.16 * r], 'sebdbbc', 8, 5);
      ball(at(1.21, 0, -0.17), 0.13 * r, 'l2c2529', 8, 4);
    } else if (race === 'stonekin') {
      for (let i = 0; i < 3; i++) {
        link(
          [-0.21 + i * 0.23, 0.73, 0.1 + i * 0.14],
          [0.12 + i * 0.25, 1.61 - i * 0.12, 0.85 + i * 0.21],
          0.32,
          0.042,
          i === 1 ? gold : 'g8c9baa',
        );
      }
    }
    if (bodyId === 'female' || cut === 1) {
      for (let j = 0; j < 6; j++) {
        const v = j / 6;
        const a = at(-0.36 - v * (0.38 + 0.75 * w), 0.91 + 0.095 * cos(j * 3.14) + v * wave * s, 0.22 - 2.2 * v);
        ball(a, [r * 0.226, r * 0.216, r * 0.35], j === 4 ? gold : j % 2 ? hair : tint(hair, 1.43), 7, 5);
      }
    }
    // Face paint and scars projected along the cheekbone.
    if (mark === 1 || mark === 4) {
      for (let i = 0; i < (mark === 1 ? 1 : 3); i++)
        link([0.92 - 0.069 * i, 0.39 + i * 0.13, -0.16], [0.81 - 0.075 * i, 0.54 + i * 0.09, -0.47], 0.064, 0.019, dye);
    }
    if (mark === 2)
      for (let j = 0; j < 4; j++) ball(at(0.94 - 0.055 * j, 0.32 + 0.12 * j, -0.21 - 0.079 * (j % 2)), r * 0.046, glow, 5, 3);
    if (mark === 3) link([1.15, 0.024, 0.46], [1.06, 0.145, 0.27], 0.074, 0.02, gold);
    if (cut === 4) link([-0.56, 0.83, 0.45], [-0.41 - 0.25 * w, 1.17, -0.91], 0.48, 0.17, hair);
    if (look?.head) {
      link([0.97, 0.01, 0.44], [0.66, 0.9, 0.54], 0.09, 0.13, gold);
      link([0.66, 0.9, 0.54], [-0.6, 1.04, 0.5], 0.13, 0.09, gold);
      link([1, 0.04, 0.36], [0.89, 0.09, 0.94], 0.158, 0.01, gold);
    }
  }
  if (cut === 2) {
    rod(point(-0.44, 0, 0.7), point(-0.77, wave, 1.73), 0.41 * r, 0.29 * r, gold, 10);
    ball(point(-0.86, wave, 1.82), [0.58 * r, 0.48 * r, 0.49 * r], hair, 12, 8);
  } else if (cut === 3) {
    for (let i = 0; i < 7; i++)
      rod(
        point(0.4 - 0.19 * i, 0, 0.7),
        point(0.15 - 0.26 * i, wave * 0.23, 1.62 + 0.41 * sin(i * 0.47)),
        0.34 * r,
        0.057 * r,
        hair,
        7,
      );
  }
}
export function tails(m, T, p) {
  const race = p.hero?.raceId;
  if (race !== 'vulpin' && race !== 'dreadborn') return;
  const fox = race === 'vulpin',
    a = appearance(p.hero);
  const sway = p.time * 3.7,
    step = p.run * sin(p.phase - 0.7);
  let last = T(-5, 0, 2),
    r = 1.9;
  for (let i = 1; i <= 10; i++) {
    const u = i * 0.1,
      curve = sin(PI * u),
      drift = sin(sway - u * 3.4);
    const at = T(-5 - u * 28, (drift * 9 + step * 5) * u + 5 * curve, -10 * curve + u * (7 + p.run * 6 + drift * 4));
    const rr = fox ? 0.1 + curve * 5.8 + 1 - u : 1.6 - u * 1.35;
    const c = fox && i >= 8 ? 'cfff0df' : a.skin;
    m.rod(last, at, r, rr, c, 8);
    if (i < 10) m.ball(at, rr, c, 7, 4);
    if (!fox && i === 10) m.face([last, [at[0] + 1, at[1] - 3, at[2] - 4], at, [at[0] + 1, at[1] + 3, at[2] - 4]], a.dye);
    last = at;
    r = rr;
  }
}

// Reorient the step about its hip while the shoulders keep aiming into the cast.
export function plant(foot, s, p, spread = 0) {
  const travel = sin(p.phase + (s < 0 ? PI : 0)) * p.run;
  const flail = (p.fall || 0) * sin(p.time * 16 + s * PI * 0.5);
  const dash = p.dash || 0;
  foot[0] += 7 * flail - dash * (s * 16 + 4);
  foot[2] += 5 * Math.max(0, flail) + (s > 0 ? 9 : 3) * dash;
  foot[0] += ((p.travelX ?? 1) - 1) * travel * 12 - (p.flight || 0) * (10 + s * 3) + (p.riding ? 4 : 0) - p.down * 12;
  foot[1] += (p.travelY || 0) * travel * 9 + s * ((p.riding ? 7 : 0) + p.down * 4 + spread);
  foot[2] += (p.flight || 0) * (6 + s * 3) + (p.riding ? 6 : 0);
  return foot;
}

// Item brooches and nested pauldrons are attached in chest space, not at a fixed screen offset.
export function pauldrons(m, T, p) {
  const item = p.hero?.look?.shoulders;
  if (!item) return;
  const kind = p.hero.classId;
  const heavy = kind === 'warrior',
    robe = kind === 'necromancer';
  const outer = heavy ? 18.7 : robe ? 12.3 : 10.8;
  const base = heavy ? 22 : robe ? 20 : 18;
  const metal = rarities[item.rarity] || 'm998474';
  const jewel = tint(appearance(p.hero).eye, 1.04, 'g');
  const raised = item.rarity === 'Epic' || item.rarity === 'Legendary';
  const w = heavy ? 1.26 : robe ? 0.87 : 0.89;
  for (const side of sides) {
    const P = (x, y, z) => T(x * w, side * (outer + y * w), base + z * w);
    for (let i = 0; i < (heavy ? 3 : 2); i++) {
      const d = i * 1.42;
      const row = (v) =>
        Array.from({ length: 9 }, (_, k) => {
          const a = (k - 4) * 0.362;
          return P(
            (6.4 + d * 0.34 + v * 0.54) * sin(a),
            (6.6 + d * 0.31 + v) * cos(a) - 2 + d,
            6.1 - d - 1.82 * v + 0.9 * cos(a),
          );
        });
      m.surface([row(0), row(0.87), row(1)], (j) => (j ? 'pb99556' : metal), false);
    }
    m.ball(P(4.93, 2.4, 4), [2.13 * w, 2.26 * w, 2.4 * w], metal, 8, 5);
    m.ball(P(6.03, 3.4, 4.3), [1.37 * w, 1.38 * w, 1.6 * w], jewel, 7, 5);
    if (raised) {
      const sway = sin(p.time * 2.3 + side) * 0.24;
      for (let j = 0; j < 3; j++) {
        const t = j * 2.4;
        m.rod(P(2 - t, 3.33, 5.61), P(-1 - t, 5 + t * 0.5, 9 + t + sway), 1.38 * w, 0.04, robe ? 'bd3c4a6' : metal, 6);
      }
    }
  }
}
