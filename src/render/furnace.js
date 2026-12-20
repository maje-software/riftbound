// Vaelrath. Painted in articulated sections, from planted feet and coiling tail to flexible pinions and opening jaws.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { aerie } from '../world/aerie.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math,
  tau = PI * 2,
  pair = [-1, 1];
const ink = '#100e1a',
  dark = '#241831',
  steel = '#55455e',
  silver = '#b29aa4',
  horn = '#f3ce8c',
  gold = '#bf673d';
const palettes = [
  ['#662436', '#963033', '#ea6536', '#ffb341', '#fff4a6', '#661735', '#cc3832'],
  ['#752134', '#a8232a', '#ee471c', '#ff9b3e', '#fff99a', '#8c1432', '#ea4a2c'],
  ['#4e1f63', '#8c1c55', '#ed354d', '#ffc35f', '#fffab9', '#641363', '#d51e5f'],
];
function dye(a, b, ...cols) {
  const p = g.createLinearGradient(...a, ...b);
  cols.forEach((c, i) => p.addColorStop(i / (cols.length - 1), c));
  return p;
}
function paint(fill, stroke = ink, width = 1.6) {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = width;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function path(fill, border, width, ...pts) {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 2) g.lineTo(...p);
    else if (p.length === 4) g.quadraticCurveTo(...p);
    else g.bezierCurveTo(...p);
  }
  if (fill) g.closePath();
  paint(fill, border, width);
}
function oval(x, y, r, h, fill, border, width = 1.2, a = 0) {
  g.beginPath();
  g.ellipse(x, y, r, h, a, 0, tau);
  paint(fill, border, width);
}
function coal(x, y, r, c, alpha = 1) {
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, c);
  light.addColorStop(0.36, c + '7d');
  light.addColorStop(1, c + '00');
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = light;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}
function spur(x, y, tx, ty, r, arc = 0, c = horn) {
  const l = hypot(tx - x, ty - y) || 1,
    dx = (tx - x) / l,
    dy = (ty - y) / l;
  const pt = (t, w) => [x + t * l * dx + w * dy, y + t * l * dy - w * dx];
  const a = pt(0, r),
    b = pt(0, -r),
    top = pt(1, 0),
    k = pt(0.58, arc);
  path(
    dye(a, b, c, '#c48957', '#623447'),
    ink,
    min(1.6, r * 0.33),
    a,
    [...pt(0.46, arc + r * 0.94), ...top],
    [...pt(0.59, arc - r * 0.6), ...b],
  );
  path(c, null, 0, pt(0.11, r * 0.52), [...k, ...pt(0.94, arc * 0.12)], [...pt(0.5, arc), ...pt(0.14, r * 0.13)]);
}
// Each scale has a single bevel. It can follow the direction of a limb instead of being a copied sprite.
function scale(x, y, r, h, a, c, b, edge = ink) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  path(c, edge, min(1.8, r * 0.21), [-r, 0], [-r, -h * 0.58, 0, -h * 0.56], [r, -h * 0.58, r, 0], [r * 0.58, h * 0.53, 0, h]);
  path(
    b,
    null,
    0,
    [-r * 0.91, -0.3],
    [-r * 0.92, -h * 0.4, 0, -h * 0.49],
    [r * 0.34, -h * 0.4],
    [0, -h * 0.2],
    [-r * 0.55, h * 0.06],
    [0, h * 0.87],
  );
  g.restore();
}
function pinion(s, p, t, open, beat, bend, root, over) {
  g.save();
  g.translate(...root);
  g.scale(s * (0.57 + 0.43 * open), 0.47 + 0.53 * open);
  const [, blood, flame, fire, tip, low, high] = p;
  const wrist = [96 + 12 * open, -81 - 62 * beat + 13 * bend],
    elbow = [52, -12 - 20 * beat];
  const ends = [
    [247 - 20 * beat, -93 - 83 * beat],
    [235, -12 - 75 * beat],
    [198, 37 - 49 * beat],
    [145, 64 - 29 * beat],
    [90, 79 - 18 * beat],
    [43, 54],
    [14, 28],
  ];
  const seams = ends.map(([x, y], i) => [x + 8 * sin(t * 3 + i * 0.76), y + 13 * sin(t * 4 - i * 0.81) + 18 * bend]);
  const mid = (u, v, k = 0.5) => [u[0] * (1 - k) + v[0] * k, u[1] * (1 - k) + v[1] * k];
  const vein = (u, v, k, a) => {
    const q = mid(u, v, k);
    return [q[0] + a, q[1] - a];
  };
  for (let i = seams.length - 2; i >= 0; i--) {
    const a = seams[i],
      b = seams[i + 1],
      inner = mid(wrist, mid(a, b), 0.56);
    const gutter = mid(wrist, mid(a, b), 0.71 - 0.08 * sin(t * 2 + i));
    const l = vein(wrist, a, 0.55, 15),
      r = vein(wrist, b, 0.55, 12);
    const v = mid(a, gutter, 0.43);
    const tint = dye(wrist, mid(a, b), ink, low, high, flame, low);
    path(
      tint,
      ink,
      2.4,
      wrist,
      [...l, ...a],
      [...v, ...gutter],
      mid(gutter, b, 0.26),
      mid(gutter, b, 0.23).map((x, i) => x + (i ? -7 : 3)),
      [...mid(gutter, b, 0.78), ...b],
      [...r, ...wrist],
    );
    path(null, flame + 'ab', 1.4, mid(a, wrist, 0.06), [...inner, ...mid(b, wrist, 0.09)]);
    path(null, fire + '7f', 1.15, mid(a, wrist, 0.095), [...mid(gutter, wrist, 0.7), ...mid(a, wrist, 0.85)]);
    for (let k = 1; k <= 4; k++) {
      const u = mid(a, b, k / 5),
        q = mid(wrist, u, 0.69 - 0.05 * sin(k));
      path(null, '#300c3169', 1.7, mid(wrist, q, 0.18), [...mid(inner, q, 0.3), ...q]);
    }
    path(null, ink, 6, wrist, [...l, ...a]);
    path(null, blood, 3.4, wrist, [...l, ...a]);
    path(null, fire, 1.1, [wrist[0] + 2, wrist[1] - 1], [l[0] + 2, l[1] - 1, ...a]);
    spur(...mid(a, l, 0.14), a[0] + 5, a[1] + 9, 2.8, 3);
  }
  const ridge = seams[0];
  path(
    dye([48, 6], wrist, ink, blood, dark),
    ink,
    3,
    [4, 14],
    elbow,
    [54, -44 - 26 * beat, wrist[0] - 14, wrist[1] - 1],
    [...wrist, ridge[0], ridge[1] - 13],
    ridge,
    [181, ridge[1] + 5, wrist[0] + 12, wrist[1] + 19],
    [78, -38 - 42 * beat, 61, 9],
    [13, 35],
  );
  path(null, gold, 3, [7, 15], elbow, [64, -79 - 37 * beat, wrist[0] - 5, wrist[1] + 2], [165, wrist[1] - 15, ...ridge]);
  for (let i = 0; i < 5; i++) {
    const [x, y] = mid(wrist, ridge, i / 6 + 0.08);
    spur(x, y - 7, x + 18, y - 28 + i * 2, 6 - i * 0.68, 5, i % 2 ? gold : horn);
  }
  spur(wrist[0] - 9, wrist[1] + 7, wrist[0] + 10, wrist[1] - 42, 12, 11);
  spur(wrist[0], wrist[1] + 1, wrist[0] + 35, wrist[1] - 27, 7, 4);
  scale(...wrist, 15, 24, -0.32, dark, gold);
  scale(wrist[0] + 1, wrist[1] + 4, 7, 11, -0.32, fire, tip);
  for (let i = 0; i < 4; i++) {
    const a = mid(elbow, wrist, 0.17 + i * 0.19);
    scale(...a, 12, 19, 0.39, i % 2 ? dark : steel, gold);
  }
  if (over) coal(wrist[0], wrist[1], 30, flame, 0.5);
  g.restore();
}
function tail(p, t, h, u, a, curl) {
  const nodes = [];
  for (let j = 0; j <= 24; j++) {
    const k = j / 24,
      angle = a + 2.5 * k + sin(t * 3 - k * 4) * 0.51;
    const x = k * (164 + 45 * sin(t * 2.1 - k)) * sin(angle) + u * 6;
    const y = -h * (1 - k) + k * 110 * cos(angle) - 23 * k * k * (1 + sin(t * 3 - k * 6));
    nodes.push([x * (1 - 0.22 * curl), y]);
  }
  const last = nodes.at(-1);
  const f = atan2(last[1] - nodes[23][1], last[0] - nodes[23][0]);
  for (const i of [-1, 0, 1])
    spur(...last, last[0] + (i ? 22 : 37) * cos(f + i * 0.78), last[1] + (i ? 22 : 37) * sin(f + i * 0.78), 6.1, 2, p[3]);
  for (let i = 24; i > 0; i--) {
    const pt = nodes[i],
      q = nodes[i - 1],
      r = 4 + 17 * (1 - i / 24);
    const dir = atan2(pt[1] - q[1], pt[0] - q[0]);
    // Tendons bridge the plates even on the outside of the tightest bend.
    path(null, ink, r * 1.86, q, pt);
    path(null, i % 2 ? p[0] : dark, r * 1.36, q, pt);
    if (i % 2) spur(q[0], q[1] - 2, q[0] - 8 * cos(dir + 0.9), q[1] - r * 1.94, 4.8, 3, p[3]);
    oval(...q, r, r * 0.97, ink, null);
    scale(q[0], q[1] - r * 0.42, r * 0.91, r * 1.13, dir - PI / 2, i % 2 ? p[0] : dark, i % 3 ? p[2] : gold);
  }
}
function limb(p, s, front, root, foot, claw, bend) {
  const knee = [root[0] + s * (26 + 21 * bend), root[1] + (front ? 18 : 8)];
  const end = [foot[0], foot[1] - claw];
  const forearm = dye(knee, end, ink, p[0], steel, dark);
  for (const [a, b, r, c] of [
    [root, knee, front ? 29 : 35, p[0]],
    [knee, end, 19, forearm],
  ]) {
    path(null, ink, r * 2 + 4, a, b);
    path(null, c, r * 2, a, b);
  }
  spur(knee[0], knee[1] - 3, knee[0] + s * 38, knee[1] - 22, 10, -s * 3);
  for (let i = 0; i < 3; i++) {
    const k = i / 3;
    scale(
      knee[0] * (1 - k) + end[0] * k,
      knee[1] * (1 - k) + end[1] * k - 8,
      21 - 3 * i,
      21,
      -s * 0.22,
      dark,
      i === 1 ? p[2] : gold,
    );
  }
  oval(end[0], end[1] - 3, 23, 11, p[0], ink);
  for (let i = -1; i <= 1; i++) {
    const x = end[0] + i * 13,
      y = end[1] + (i ? 2 : 6);
    oval(x, y - 6, 8, 7, steel, ink);
    spur(x, y - 5, x + s * 4 + i * 4, y + 11 + claw * 0.26, 5, s * 3);
  }
}
// Skull features stay in perspective as the neck curls towards the aim point.
function skull(p, t, u, v, open, hot, nod) {
  const [wine, blood, flame, fire, tip] = p;
  g.save();
  g.rotate(-u * 0.29 + nod);
  for (const s of pair) {
    g.save();
    g.scale(s, 1);
    const outer = s * u < 0;
    for (let j = 0; j < 4; j++) {
      const y = -19 + j * 11,
        dx = (outer ? 58 : 49) - j * 2;
      path(
        dye([17, y + 12], [dx, y - 19], dark, wine, flame),
        ink,
        2.2,
        [15, y],
        [dx, y - 33 + j * 6],
        [dx - 7, y - 9 + j * 4, 24, y + 16],
      );
      path(null, gold, 1, [25, y + 9], [dx - 3, y - 24 + j * 6]);
    }
    path(
      dye([24, 0], [60, -68], dark, gold, horn, '#fff4bd'),
      ink,
      2.8,
      [9, -18],
      [18, -47, 45, -39, 54, -86],
      [67, -44, 37, -36, 31, -3],
    );
    path(
      dye([32, -20], [61, -66], ink, '#793941', gold),
      null,
      0,
      [24, -13],
      [29, -43, 48, -45, 54, -84],
      [55, -45, 42, -48, 31, -9],
    );
    for (let j = 0; j < 3; j++)
      path(null, dark, 1.85, [18 + j * 6, -24 - j * 7], [23 + j * 7, -15 - j * 8, 35 + j * 5, -16 - j * 9]);
    spur(33, -8, 66, -36, 7, 4, gold);
    g.restore();
  }
  const jaw = open * 24;
  const muzzleX = u * 19;
  path(
    dye([0, 22], [0, 63 + jaw], wine, ink, flame),
    ink,
    3,
    [-27, 5],
    [-22 + muzzleX, 37 + jaw],
    [muzzleX, 51 + jaw],
    [muzzleX + 24, 37 + jaw],
    [27, 5],
  );
  for (const s of pair) {
    spur(muzzleX + s * 19, 31 + jaw, muzzleX + s * 20, 8 + jaw, 4.9, 1);
    spur(muzzleX + s * 12, 35 + jaw, muzzleX + s * 13, 21 + jaw, 3.8, -2);
  }
  path(
    wine,
    ink,
    1.7,
    [muzzleX - 23, 33 + jaw],
    [muzzleX, 41 + jaw],
    [muzzleX + 23, 33 + jaw],
    [muzzleX + 17, 45 + jaw],
    [muzzleX, 50 + jaw],
    [muzzleX - 16, 45 + jaw],
  );
  if (hot > 0) {
    coal(muzzleX, 31 + jaw * 0.36, 38, flame, hot);
    coal(muzzleX, 31 + jaw * 0.36, 19, fire, hot);
  }
  path(
    dye([-36, 0], [35, 0], dark, blood, wine, dark),
    ink,
    3,
    [-34, -12],
    [-19, -34],
    [15, -37],
    [35, -16],
    [24, 11],
    [muzzleX + 15, 25],
    [muzzleX - 15, 25],
    [-24, 10],
  );
  for (const s of pair) {
    g.save();
    g.scale(s, 1);
    const eye = 11 + u * s * 5;
    path(ink, ink, 2, [eye - 7, -3], [eye + 17, -11], [eye + 12, 2], [eye + 3, 5]);
    path(tip, null, 0, [eye - 4, -3], [eye + 13, -8], [eye + 7, 0], [eye + 1, 1]);
    path(null, ink, 1.6, [eye + 4, -5], [eye + 3, 0]);
    path(dye([0, -21], [38, -22], fire, flame, blood), ink, 1.3, [2, -14], [22, -27], [43, -27], [25, -13], [6, -5]);
    path(steel, ink, 1.6, [19, 5], [42, -7], [28, 15], [15, 20]);
    path(blood, null, 0, [18, 4], [35, -3], [25, 8]);
    spur(14, 12, 28, 30, 5, -2);
    if (hot > 0.1) coal(eye + 4, -3, 15, fire, 0.9 * hot);
    g.restore();
  }
  for (let i = 0; i < 3; i++) scale(u * (3 + i), -29 + 10 * i, 15 - i * 3, 13, 0, i === 2 ? gold : dark, i === 2 ? tip : fire);
  spur(0, -31, -4, -60, 8, 1, gold);
  // The nose and four upper fangs cross the lower jaw.
  g.translate(muzzleX, 0);
  for (const s of pair)
    for (let i = 0; i < 2; i++) spur((14 - i * 7) * s, 27, (15 - i * 8) * s, 40 - 6 * i + open * 5, 3.9, s * 2);
  path(
    dye([-19, 6], [12, 34], blood, flame, wine),
    ink,
    2,
    [-20, 18],
    [-14, 7],
    [-5, 9],
    [0, 2],
    [6, 9],
    [16, 7],
    [21, 18],
    [20, 29],
    [0, 34],
    [-19, 28],
  );
  for (const s of pair) {
    oval(10 * s, 18, 4.9, 6.4, ink, null, 0, s * -0.6);
    oval(11 * s, 19, 1.76, 3.2, fire, null);
  }
  path(null, horn, 1.35, [-17, 14], [-9, 9], [-5, 10]);
  g.restore();
}
export function vaelrath(e, dead = 0, sleep = false) {
  const t = state.time;
  const phase = max(0, aerie.phase - 1),
    p = palettes[phase] || palettes[0];
  const wf = e.wind > 0 ? 1 - e.wind / e.pace : 0,
    release = (e.recoil || 0) / 0.56;
  const plunge = e.cast === 'plunge' ? sin(wf * PI) ** 2 : 0;
  const stretch = e.cast === 'sanctum' ? wf : 0;
  const inhaling = e.cast === 'breath' && aerie.marks.find((h) => h.type === 'fan' && h.age < h.wait);
  const breath = e.cast === 'breath' ? max(wf, release, inhaling ? 1 - min(1, (inhaling.wait - inhaling.age) / 0.5) : 0) : 0;
  const shout = e.cast === 'wake' ? sin(wf * PI) : 0;
  const coil = e.cast === 'tail' ? wf : 0;
  const hit = min(1, (e.hit || 0) * 9);
  const u = cos(e.face),
    v = sin(e.face);
  const fold = sleep ? 0.16 : dead ? 1 - 0.93 * dead : 1 + 0.04 * sin(t * 2);
  const flap = 0.43 + 0.31 * sin(t * 3.72) + 0.38 * sin(t * 12) * plunge + shout * 0.49 + stretch * 0.41;
  const h = 74 + 6 * sin(t * 3) + 14 * wf + 17 * stretch + 18 * shout - 21 * release - 48 * dead - 33 * Number(sleep);
  const move = abs(sin(t * 7)) * (e.clock < 0.55 ? 1 : 0.1);
  const air = plunge * 164;
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  oval(0, 7, 112 - 42 * plunge, 32, '#09051182', null);
  oval(0, 9, 74 - 26 * plunge, 21, '#0f041582', null);
  g.translate(0, -air);
  if (dead) g.globalAlpha *= min(1, 2 - 2 * dead);
  const hot = min(1, 0.14 + phase * 0.16 + stretch + shout + breath + hit * 0.41);
  if (hot > 0.4) coal(0, -h, 143, p[2], hot * 0.36);
  const sweep = e.cast === 'tail' && release ? tau * (1 - release) : 0;
  tail(p, t, h * 0.8, -u, PI - u * 1.61 - 1.01 + sweep + coil * 0.6, sleep);
  for (const s of pair)
    limb(p, s, false, [s * 26 - 14 * u, -h + 10], [s * 53 - 34 * u, 1 - v * 18], air * 0.12 + move * (s === 1 ? 4 : 1), 0.16);
  for (const s of pair)
    pinion(s, p, t, fold, flap + u * s * 0.12, coil * 0.85 + release + s * u * 0.33, [s * 19, -h - 17], phase > 0);
  oval(0, -h + 5, 59, 60, dye([-56, -h + 15], [22, -h - 32], ink, p[0], p[1], steel), ink, 3);
  for (let i = 0; i < 6; i++) {
    const shape = i < 3 ? i : 6 - i;
    scale(u * 7, -h + 33 - i * 14, 26 + shape * 6, 24, -u * 0.23, i % 2 ? dark : '#352139', i % 2 ? p[2] : gold);
  }
  for (const s of pair) {
    const q = [s * 41 + u * 3, -h + 6];
    const step = s * sin(t * 7);
    limb(
      p,
      s,
      true,
      q,
      [s * 71 + u * 32, 11 + max(0, v * 26) + s * 8 * u],
      17 * move * max(0, step) + air * 0.24 + shout * 25 + wf * 5,
      shout + 0.3 * coil,
    );
    for (let j = 0; j < 3; j++) {
      const x = s * (49 - j * 9),
        y = -h - 7 - j * 11;
      spur(x, y, x + s * 29, y - 42 + j * 4, 9, s * 8, p[3]);
      scale(x, y, 15, 23, -s * 0.34, dark, gold);
    }
  }
  const lunge = e.cast === 'breath' ? release * 26 : 0;
  const hx = u * (53 + lunge) + 6 * sin(t * 2.3),
    hy = -h + v * (23 + lunge) - 11 - 28 * (shout + stretch) - 18 * breath + hit * 6;
  for (let i = 0; i < 5; i++) {
    const k = i * 0.2,
      x = hx * k,
      y = -h + (hy + h) * k - sin(k * PI) * 32;
    oval(x, y, 25 - k * 3, 24 - k * 4, p[0], ink);
    scale(x, y + 4, 24 - k * 4, 22, 0, dark, gold);
  }
  skull(
    p,
    t,
    u,
    v,
    sleep ? 0 : max(0.05 + 0.05 * sin(t * 4), hit * 0.33, shout, breath, stretch, release),
    hot,
    dead * 0.78 + hit * 0.12,
  );
  if (hot > 0.23 && !sleep) {
    for (let i = 0; i < 14; i++) {
      const a = (t * 0.8 + i * 0.311) % 1;
      oval(hx + 24 * sin(9 * i + a * 2) + 25 * a * u, hy + 24 - 79 * a, 1.25 * (1 - a), 3 * (1 - a), i % 3 ? p[3] : p[4], null);
    }
  }
  if (phase === 2 && !dead) {
    for (let i = 0; i < 13; i++) {
      const x = sin(i * 32.57) * 60,
        y = -h - 88 + cos(i * 16) * 21;
      const height = 32 + sin(t * 9 + i * 0.53) * 12;
      path(
        dye([x, y], [x, y - height], p[4], p[2] + '77', p[1] + '00'),
        null,
        0,
        [x - 7, y],
        [x + 8, y],
        [x - 9, y - height * 0.36, x + 8 * sin(t * 7 + i), y - height],
      );
    }
  }
  g.restore();
}
