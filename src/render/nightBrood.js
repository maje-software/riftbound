// Air currents, cave packs and the tide pools. Hinged membranes, fishing lures and crab claws all follow the same windup clock.
import { move as V } from './packBeasts.js';
const { sin, cos, PI, abs, max } = Math;
const both = [-1, 1],
  tau = 2 * PI,
  dark = 'g192036',
  gold = 'mc39050',
  bone = 'bfff1ce',
  verdigris = 'm457775',
  azure = '!8ff6f5',
  hot = '!ffd366';
const plates = {
  nightglass: ['c54428c', 'c25356b', azure],
  glim: ['c287e7a', 'c145367', '!8df99a'],
  glassmoth: ['c898cd8', 'c42668c', '!abfcec'],
  swarm: ['gffbe41', 'g543039', hot],
  matronHornet: ['mc55a25', 'g652931', hot],
  dogmonkey: ['s99445f', 'c692240', '!ff7867'],
  skate: ['m6595c0', 'm273957', azure],
};
function flutter(m, a) {
  const { kind, t, step, wind: w, strike: k, flinch: f } = a;
  const [wing, rib, gem] = plates[kind],
    royal = kind === 'matronHornet',
    bee = royal || kind === 'swarm',
    bat = kind === 'dogmonkey',
    ray = kind === 'skate',
    moon = kind === 'nightglass';
  const beat = sin(t * (bee ? 4 : 2)),
    hang = cos(t * (bee ? 4 : 2));
  const H = (x, y, z) => [x + 6 * k - 4 * f - 3 * w, y, z + (bee || ray ? 35 : 41) + 4 * w - 6 * k + 1.9 * beat];
  if (bat || ray) {
    let q = H(-10, 0, 0);
    for (let i = 1; i <= 13; i++) {
      const u = i / 13;
      const v = H(-11 - 35 * u, 9 * sin(t * 2 - 5 * u), 2 * sin(6 * u) - 6 * u + 6 * k * u);
      m.rod(q, v, 2.4 - 1.9 * u, 2.15 - 1.8 * u, rib, 6);
      q = v;
    }
  }
  if (bee) {
    for (let i = 0; i < 5; i++)
      m.rod(H(-4 - i * 3, 0, -1 - i), H(-8 - i * 3, 0, -2 - i), 7.8 - i * 0.73, 7.1 - i * 0.73, i % 2 ? wing : dark, 9);
    m.rod(H(-16, 0, -4), H(-30, 0, -11), 4, 0.1, gold, 6);
  }
  m.ball(H(0, 0, 0), ray ? [17, 14, 6] : [14, 7.5, 8.5], rib, 10, 6);
  m.ball(H(10, 0, 3), [7, 7, 7.75], bat ? rib : wing, 9, 6);
  for (const s of both) {
    const tip = H(15, 4 * s, 4.46);
    m.ball(tip, 2.7, dark, 7, 5);
    m.ball(V(tip, 1.5, s * 0.8, 0.2), 1.54, gem, 6, 4);
    if (!ray) {
      const ear = H(9, 5 * s, 7),
        a = V(ear, 3, 5 * s, 6),
        b = V(a, -5, 4 * s, 5 + 2 * beat);
      m.rod(ear, a, bat ? 4 : 1.5, bat ? 2.28 : 1, gold, 6);
      m.rod(a, b, bat ? 2.28 : 1, 0, bat ? rib : gem, 6);
      for (let j = 0; j < (bee ? 3 : 2); j++) {
        const p = H(3 - 6 * j, 5 * s, -1),
          q = V(p, -2, 5 * s, -6 + 2 * sin(t * 2 + s + j)),
          r = V(q, 5 + 7 * k, 2 * s, -5 - 3 * w);
        m.rod(p, q, bat ? 3 : 1.31, bat ? 2.51 : 1, dark, 5);
        m.rod(q, r, bat ? 2.54 : 1.25, 0.61, bat ? wing : gold, 5);
        if (bat) m.rod(r, V(r, 4, 0, 4), 1.53, 0.12, bone, 5);
      }
    }
    const root = H(3, 4 * s, 2),
      elbow = V(root, 3, (14 + 4 * w) * s, (bee ? 7 : 10) + (ray ? 3 : 6) * beat + 8 * w);
    const width = bee ? 10 : moon ? 33 : 22;
    let last;
    for (let i = 0; i <= 9; i++) {
      const u = i / 9,
        wave = sin(t * (bee ? 4 : 2) - u * 0.75 - 0.63);
      const tip = V(
        elbow,
        10 - 44 * u - 7 * u * u + 3 * hang,
        (width * (1 - u * 0.78) + 4 * sin(u * PI * 2) + 5 * w) * s,
        (ray ? -8 : 11) - (bee ? 10 : 25) * u + (ray ? 6 : 13) * wave - 14 * k + (i % 2 ? 0 : 3.6),
      );
      if (last) {
        m.tri(elbow, last, tip, i % 2 ? wing : rib);
        m.tri(root, last, tip, rib);
        m.rod(last, tip, i % 2 ? 0.55 : 1.1, 0.62, bee ? wing : gold, 5);
      }
      if (i % 2 === 0) m.rod(elbow, tip, 1.26, 0.26, i % 4 === 0 ? gem : gold, 5);
      if (!bee && !bat && !ray && i % 2 === 1) {
        const dot = V(tip, 0, -3 * s, 1);
        m.ball(dot, [2.1, 2.55, 2.75], gold, 7, 4);
        m.ball(V(dot, 1.25, s, 1), 1.45, gem, 6, 4);
        if (moon && i === 1) {
          m.ball(tip, [7, 5.5, 7.5], dark, 10, 6);
          m.ball(V(tip, 2, 3 * s, 2), 4.8, azure);
          m.ball(V(tip, 4, 5 * s, 3), [2.23, 1.32, 3.6], dark, 7, 5);
        }
      }
      last = tip;
    }
    m.rod(root, elbow, 2.6, 1.95, wing, 6);
    m.rod(last, root, 1.3, 2.1, rib, 6);
    m.tri(root, elbow, last, wing);
    if (royal) m.rod(H(7, s * 2, 8), H(6, s * 7, 19), 3, 0.15, gold, 5);
  }
  if (moon || kind === 'glim') {
    for (const s of both) {
      let p = H(-6, 5 * s, -4);
      for (let i = 1; i <= 6; i++) {
        const q = H(
          -6 - 2 * i + 2 * sin(t * 2 - i * 0.6),
          s * (6 + 2 * i) + 3 * sin(t * 2 - 0.44 * i),
          -4 - 4 * i + 1.8 * sin(2 * t + i),
        );
        m.rod(p, q, 1, 1, gold, 5);
        p = q;
      }
      m.ball(p, [3.43, 3.45, 5.8], gem, 8, 5);
      m.rod(V(p, 0, 0, 3), V(p, 0, 0, 5), 3.38, 2.15, gold, 7);
    }
  }
  if (bat) {
    m.rod(H(12, 0, 1), H(21, 0, -1), 5.65, 3.68, 'sb87975');
    m.ball(H(21, 0, -1), 2.65, dark);
    m.rod(H(10, 0, -3), H(19, 0, -4 - 7 * w), 4, 2.75, 'sb26463');
    for (const s of both) m.rod(H(18, 2 * s, -2), H(18, 2 * s, -8), 1.35, 0.16, bone, 6);
  } else if (!bee && !ray) {
    m.ball(H(1, 0, -9), [5.16, 5.16, 6.1], gem);
    m.rod(H(1, 0, -3), H(1, 0, -4), 6, 5.85, gold);
    m.rod(H(1, 0, -14), H(-2, 0, -22), 4, 0.11, gold, 6);
  }
}
function crawler(m, a) {
  const { kind, t, step, lift, wind: w, strike: k } = a;
  const cave = kind === 'caveCrawler',
    prism = kind === 'shardling',
    crab = kind === 'scuttler' || kind === 'millcrab',
    heavy = kind === 'millcrab',
    spike = kind === 'urchin';
  const carapace = prism ? 'm68629b' : cave ? 'g49435e' : crab ? 'mc85936' : spike ? 'm7b5051' : verdigris;
  const accent = prism ? azure : cave ? '!de95ff' : hot;
  const H = (x, y, z) => [x + 3 * k, step + y, z + 14 + sin(t * 2) + abs(step) * 2 + 5 * w - k * 3];
  m.ball(H(-6, 0, 1), [13.8, 14, 10], dark, 10, 6);
  m.ball(H(3, 0, 3), [12, 16, 9], carapace, 10, 6);
  m.rod(H(0, 0, 6), H(-1, 0, 9), 13.54, 12.52, gold, 12);
  for (const s of both) {
    for (let i = 0; i < 4; i++) {
      const d = i % 2 ? -s : s,
        x = 11 - 7 * i;
      const p = H(x, 7 * s, 0),
        knee = V(p, (x - 1) * 0.54 + d * step * 4, 12 * s, 3 + 3 * max(0, d * lift));
      const toe = [x * 1.61 + d * step * 8, s * (25 + 4 * cos(i)), 1 + 6 * max(0, d * lift)];
      m.rod(p, knee, 3.3, 2.7, carapace, 5);
      m.ball(knee, 2.9, gold, 6, 4);
      m.rod(knee, toe, 2.66, 0.2, cave ? dark : carapace, 6);
    }
    for (let i = 0; i < 3; i++) {
      const p = H(8, 4 * s, 1),
        q = V(p, 5 - i, s * (2 + 3.5 * i), 2 + i);
      m.rod(p, q, 2.1, 2, dark, 6);
      m.ball(q, i === 0 ? 2.36 : 1.51, accent, 6, 4);
    }
    const claw = H(16 + 11 * k - 4 * w, (crab ? 19 : 7) * s, 1 + 12 * w - 3 * k);
    m.rod(H(6, 9 * s, 0), claw, 4.26, 3.8, carapace, 7);
    if (crab) {
      const r = heavy && s > 0 ? 11 : 7;
      m.ball(claw, [r, r * 0.8, r], carapace, 9, 5);
      for (const d of both)
        m.rod(
          V(claw, 3, 0, d * r * 0.52),
          V(claw, 2 * r, -4 * s, (0.17 + w) * r * d),
          r * 0.48,
          0.42,
          d === 1 ? carapace : bone,
          7,
        );
    } else m.rod(claw, V(claw, 3, -5 * s, -6), 2.9, 0.15, bone, 6);
  }
  if (kind === 'ironLimpet') {
    for (let i = 0; i < 4; i++)
      m.rod(H(-5, 0, 6 * i), H(-5, 0, 6 * i + 4.8), 18 - i * 3.3, 14 - i * 3.3, i % 2 ? gold : verdigris, 10);
    m.ball(H(-5, 0, 25), 3.46, azure, 6, 4);
  }
  const count = crab ? 5 : spike ? 24 : 12;
  for (let i = 0; i < count; i++) {
    const ang = (i * tau) / count,
      d = spike ? 12 : 8,
      r = crab ? 4 : spike ? 13 + (i % 2) * 6 : 8 + (i % 3) * 4;
    const p = H(-1 + d * cos(ang), d * sin(ang), 10);
    const q = V(p, spike ? r * cos(ang) : -6, (spike ? r : 6) * sin(ang), r + 5 * w);
    m.rod(p, q, spike ? 2.85 : 4, 0.13, crab ? bone : i % 2 ? carapace : gold, 5);
    if (!crab) m.rod(p, q, 4.12, 0.01, i % 3 === 1 ? accent : carapace, 4);
  }
}
const robes = {
  galeWraith: ['c9dbdd1', 'c38476c', azure],
  gloomSeer: ['c795086', 'c2b233b', '!f3a2ff'],
  squall: ['c6c9f9a', 'c37475b', azure],
  ashprophet: ['c97442c', 'c432035', '!ff8035'],
  lightborn: ['cddd2af', 'c805b35', hot],
  moththief: ['c524377', 'c2b224e', '!b7e8ff'],
  bellThief: ['c35777e', 'c252c38', '!7be3ba'],
  lenskeeper: ['c7773aa', 'c2d365f', azure],
  bogmother: ['c5c7947', 'c1e4745', '!c9ee82'],
  falsefire: ['c52648a', 'c203b58', azure],
  wakeflame: ['c308c86', 'c173643', '!81ffe9'],
};
function spectre(m, a) {
  const { kind, t, step, wind: w, strike: k } = a;
  const [cloth, fold, gem] = robes[kind];
  const H = (x, y, z) => [x + 5 * k, step + y, z + 37 + 2.7 * sin(t * 2) + 5 * w - 4 * k];
  const lantern = kind === 'falsefire' || kind === 'wakeflame';
  const rays = kind === 'lenskeeper' || kind === 'lightborn' || kind === 'moththief';
  const drape = [0, 0.2, 0.48, 0.82, 0.92, 1].map((u) =>
    Array.from({ length: 20 }, (_, j) => {
      const angle = (j * tau) / 20,
        d = 8 + 6 * u + 2.7 * (j % 2);
      return H(
        cos(angle) * d - 19 * u * u,
        sin(angle) * d + 4 * u * sin(t * 2 + u * 4),
        10 - 36 * u + u * u * (5 * cos(j * 2) + 5 * cos(t * 2 + j)),
      );
    }),
  );
  m.surface(drape, (i, j) => (i === 3 ? gold : j % 2 ? fold : cloth));
  m.ball(H(0, 0, 8), [8.7, 11.9, 8], fold, 9, 6);
  if (lantern) {
    m.ball(H(5, 0, 16), [8, 8, 11], gem, 10, 7);
    for (let i = 0; i < 8; i++) {
      const q = (z) => H(5 + 9 * cos((i * PI) / 4), 9 * sin((i * PI) / 4), z);
      m.rod(q(5), q(26), 1.4, 1.4, gold, 5);
    }
    m.rod(H(5, 0, 25), H(5, 0, 32), 12, 1.6, verdigris, 8);
  } else {
    m.ball(H(0, 0, 16), [10, 10, 12], cloth, 9, 6);
    m.ball(H(4, 0, 15), [8.5, 8.4, 10.45], dark, 9, 6);
    for (const s of both) m.rod(H(12.65, s * 1.52, 15), H(9.72, s * 6, 17), 1.21, 1.1, gem, 5);
  }
  for (const s of both) {
    const p = H(0, 10 * s, 8),
      j = V(p, 1, 8 * s, -9 + w * 7),
      h = V(j, 9 + 8 * k, (6 + 5 * w - 9 * k) * s, 1 + 12 * w + 2 * sin(t * 2 + s));
    m.rod(p, j, 5.5, 4.1, cloth);
    m.rod(j, h, 4.42, 3.56, fold);
    m.ball(h, 3.76, dark, 6, 4);
    for (let i = -1; i <= 1; i++) m.rod(V(h, 1, i * 2), V(h, 6, i * 3, 3), 1.45, 0.1, bone, 5);
    const light = V(h, 3, 0, 7 + 2 * sin(t * 2 + s));
    m.ball(light, 2.3 + 2 * w, gem, 6, 4);
    if (kind === 'bellThief') {
      const tip = V(h, 3 * sin(t + s), 0, -10);
      m.rod(h, tip, 0.65, 0.65, gold, 5);
      m.rod(tip, V(tip, 0, 0, -6), 2.4, 5.6, gold, 7);
      m.ball(V(tip, 0, 0, -6), 2.35, gem);
    }
    if (kind === 'bogmother' || kind === 'ashprophet') {
      m.rod(H(0, 6 * s, 21), H(-6, 13 * s, 33), 3.62, 0.08, kind === 'bogmother' ? bone : gold, 6);
      m.rod(p, V(p, -3, 9 * s, 14), 3.6, 0.2, cloth, 5);
    }
  }
  if (kind === 'galeWraith' || kind === 'squall' || kind === 'falsefire') {
    const storms = kind === 'squall',
      vortex = kind === 'falsefire';
    for (let i = 0; i < 3; i++) {
      const stream = (u) =>
        H(
          19 * cos(u * 2.9 + t * 2 + i * 2.09) - 12 * (1 - u),
          18 * sin(u * 2.9 + t * 2 + i * 2.09),
          -29 + u * (vortex ? 46 : 35),
        );
      for (let j = 0; j < 7; j++)
        m.rod(
          stream(j / 7),
          stream((j + 1) / 7),
          0.45 + j * 0.22,
          0.76 + j * 0.22,
          storms ? cloth : vortex ? gold : 'cbbdae2',
          5,
        );
      m.ball(stream(1), 1.54, gem, 6, 4);
    }
  } else if (kind === 'gloomSeer') {
    const eye = H(8, 0, 31 + sin(2 * t));
    m.ball(eye, [4.4, 7.5, 6.2], gold, 8, 5);
    m.ball(V(eye, 2, 0, 0), [3.91, 5.67, 4.67], gem, 7, 5);
    m.ball(V(eye, 5.1, 0, 0), [1.37, 1.73, 3.56], dark, 6, 4);
  }
  if (rays) {
    const n = 18;
    for (let j = 0; j < n; j++) {
      const v = (j * tau) / n + t;
      const arc = (r, u = 0) => H(-5, r * cos(v + u), 15 + r * sin(v + u));
      m.rod(arc(17), arc(17, tau / n), 1.19, 1.19, gold, 5);
      if (kind === 'lenskeeper' || j % 2) m.rod(arc(17), arc(21 + (j % 3) * 2), 1.48, 0.18, j % 2 ? gem : gold, 5);
    }
  }
}
const rigs = (lookup, fn) => Object.fromEntries(Object.keys(lookup).map((kind) => [kind, fn]));
export const brood = {
  ...rigs(plates, flutter),
  ...rigs(robes, spectre),
  caveCrawler: crawler,
  shardling: crawler,
  scuttler: crawler,
  millcrab: crawler,
  ironLimpet: crawler,
  urchin: crawler,
};
