// Small, layered weapon and cloth illustrations for the player rigs, in grip-local coordinates.
const ink = '#130e25';
const shapes = new Map();
function shape(g, path, colour, rim = ink, width = 1.3) {
  if (!shapes.has(path)) shapes.set(path, new Path2D(path));
  const outline = shapes.get(path);
  g.fillStyle = colour;
  g.fill(outline);
  if (rim) {
    g.strokeStyle = rim;
    g.lineWidth = width;
    g.stroke(outline);
  }
}
function shine(g, x, y, size, angle) {
  if (size < 0.5) return;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(size, size);
  shape(g, 'M-1 0Q0 0 0 -1.4Q0 0 1 0Q0 0 0 1.4Q0 0 -1 0', '#fffcec', null);
  g.restore();
}
// A hooked cutting edge, forward and reverse grip. The section near the hand
// deliberately stays dark so the silhouette survives bright ground spells.
export function fang(g, b, v, magic) {
  const { p, ramp, jewel } = b;
  const edge = ramp(10, -10, 3, 13, '#ffffff', '#cdd9ff', magic, '#41275d');
  p('#482144', [-8, -2, 6, -3, 9, 1, -8, 2]);
  jewel(-7, 0, 2.8, '#e8c1ff');
  shape(g, 'M4 -4Q22 -2 35 -16Q31 0 16 4L19 1L7 6Z', edge);
  shape(g, 'M8 0Q25 -3 33 -13Q28 -2 17 2L19 0L10 4Z', '#f1f4ff', null);
  p('#441876', [8, -2, 23, -5, 15, -1, 17, -3, 8, 1], null);
  p(v.trim, [1, -8, 10, -4, 8, 0, 12, 4, 5, 8, 4, 2, 2, -2], ink, 0.84);
  jewel(6, -1, 3.1, magic);
  shine(g, 28, -7, 1.8 + v.rig.flash * 4, -0.6);
}
export function focusStaff(g, b, v, magic) {
  const { ramp, oval, p, jewel } = b;
  const { necro, trim, rig, t } = v;
  const metal = ramp(32, -20, 6, 20, '#fffbda', trim, '#a45942', '#49243f');
  p(ramp(15, -5, 2, 9, '#f1b66c', '#70403b', ink), [-8, 3, 32, -9, 33, -4, -7, 7]);
  p(trim, [-5, 3, 34, -8, 34, -7, -5, 5], null);
  for (const i of [0, 1, 2]) p(metal, [18 + 3 * i, -5 - i, 20 + 3 * i, -6 - i, 22 + 3 * i, 1 - i, 20 + 3 * i, 2 - i], ink, 0.55);
  jewel(-7, 5, 3.4, magic);
  g.translate(39, -8);
  if (necro) {
    for (const s of [1, -1]) {
      g.save();
      g.scale(1, s);
      shape(g, 'M-10 0Q-17 -6 -10 -15L-9 -11L6 -17Q-5 -7 -4 1Z', metal);
      g.restore();
    }
    g.rotate(0.29 - rig.angle);
    shape(g, 'M-8 -3Q-7 -11 1 -10Q10 -9 9 -1L8 4L5 5L4 9L-4 9L-5 5L-9 3Z', ramp(1, -7, -5, 19, '#fffbbd', '#e8e1bd', '#7c5985'));
    for (const s of [1, -1]) {
      g.save();
      g.scale(s, 1);
      p(ink, [1, 0, 7, -4, 6, 2, 2, 3], null);
      oval(4, 0, 1.4, 1.55, '#65ff92');
      p(ink, [s * 0.4, 9, 1.8, 5, 2, 9], null);
      g.restore();
    }
    p(ink, [0, 2, 1.6, 5, -1.6, 5], null);
    for (const s of [-1, 1]) {
      const w = 11 + (1 + s) * 2 + 2 * Math.sin(t * 5 + s) + rig.focus * 6;
      p('#5effa8', [s * 3, -11, s * 6, -w - 8, s * 9, -w, s * 7, -10], null);
    }
  } else {
    shape(g, 'M-14 -4Q-7 -21 9 -14Q-7 -13 -8 -2Q-5 10 10 9Q-6 18 -14 1Z', metal);
    p('#fffbd4', [-13, -4, -6, -12, 6, -14, -6, -10], null);
    p(ink, [-10, -1, 0, -8, 9, -2, 2, 7], null);
    g.rotate(t * 0.9);
    jewel(0, -1, 6.3 + 0.52 * Math.sin(t * 5), '#3cdafa');
    for (let j = 0; j < 3; j++) {
      g.rotate((Math.PI * 2) / 3);
      jewel(0, 12 + 3 * rig.focus, 2.6, j === 1 ? magic : '#aedcff');
    }
    shine(g, 2, -4, 3 + 4 * rig.focus, t);
  }
}
// A tapered pair of ribbons with a delayed travelling wave. Stitching follows
// the same cubic, avoiding detached highlights at the extremes of the stride.
export function streamers(g, b, v) {
  const { rig, t, ranger, run, light } = v;
  const { ramp } = b;
  const wave = t * 4.8;
  for (const i of [1, 0]) {
    const wind = run + 0.62 * rig.focus,
      length = 24 + i * 8 + wind * 13,
      y = 5 + i * 8 + Math.sin(wave + i) * 5 - wind * 11,
      bend = -10 + Math.sin(wave + 2.8 + i) * 5,
      fold = 11 + Math.sin(wave + 1 + i) * 5,
      tip = ranger ? 6 : 9;
    g.save();
    g.translate(-10 + rig.x, -19 + rig.y);
    g.rotate(-Math.min(0.48, 0.19 * wind) + rig.lean * 0.35);
    g.beginPath();
    g.moveTo(4, -4);
    g.bezierCurveTo(-11, bend, -length + 12, fold, -length, y);
    g.lineTo(-length + 6, y + tip * 0.5);
    g.lineTo(-length + 1, y + tip);
    g.bezierCurveTo(-length + 15, fold + tip, -11, bend + tip, 2, 4);
    g.closePath();
    g.fillStyle = ramp(-length, y, length, -y, light, ranger ? '#314728' : '#301450', light);
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 1.3;
    g.stroke();
    g.beginPath();
    g.moveTo(4, -2);
    g.bezierCurveTo(-11, bend + 2, -length + 12, fold + 2, -length + 4, y + 2);
    g.strokeStyle = i ? '#08051c80' : v.trim;
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }
}
export function bladeTrail(g, v, magic) {
  const { rig, stalker, a } = v;
  if (rig.flash < 0.04) return;
  const direction = stalker ? 1 : rig.chop ? rig.dir : a.swingSide || 1;
  const radius = stalker ? 51 : 53;
  g.save();
  g.scale(1, direction);
  g.rotate(-0.24 * direction);
  g.globalAlpha *= rig.flash;
  for (let pass = 0; pass < 3; pass++) {
    const r = radius + (pass === 0 ? 2 : pass === 1 ? 0 : -10),
      length = (pass === 0 ? 1.88 : pass === 1 ? 1.32 : 0.91) * rig.flash,
      w = pass === 0 ? 15 : pass === 1 ? 4 : 2;
    g.beginPath();
    g.arc(0, 0, r, -length, 0);
    g.lineTo(r - w, 0);
    for (let j = 1; j <= 12; j++) {
      const f = j / 12;
      g.lineTo((r - w * (1 - f)) * Math.cos(f * length), -(r - w * (1 - f)) * Math.sin(f * length));
    }
    g.fillStyle = pass === 0 ? magic : '#fff8e2';
    g.fill();
  }
  shine(g, radius, -1, 8 * rig.flash, 0.2);
  g.restore();
}
// The starting clothes share rough leather, but each class binds its sash
// differently. The player's chosen dye stays visible under a new armour tint.
export function insignia(g, b, v) {
  const { p, ramp, jewel, oval } = b;
  const { dye, uniform, light, trim, rig, t, stalker, ranger, warrior, hemo, mage } = v;
  const edge = ramp(-12, -12, 16, 14, light, uniform, ink);
  const brass = ramp(-1, -9, 2, 13, '#fffbce', trim, '#824437');
  const fly = 2 * Math.sin(t * 3.6) + rig.step * 3 - rig.focus * 3;
  const tip = 13 + fly;
  if (stalker || ranger) {
    p(edge, [-17, -16, -10, -18, 1, -14, 14, -18, 13, -11, -6, -6, -13, -9]);
    p(light, [-16, -14, 0, -11, 11, -15, 0, -9, -10, -10], null);
    if (stalker) {
      p(uniform, [-15, 0, -8, -2, -14, 8, -23 + fly, 12, -20 + fly, 6, -24 + fly, 5], ink, 1);
      p(dye, [-13, -2, 13, 1, 8, 4, -9, 2], ink, 0.78);
      jewel(-8, 0, 2.2, trim);
    } else {
      p('#533121', [-13, -10, -10, -12, 9, 1, 4, 2], ink, 0.9);
      p(brass, [-12, -6, -8, -2, -3, -8, -7, -11], ink, 0.78);
      p(uniform, [-9, -6, -8, -4, -5, -7, -7, -8], null);
    }
  } else if (warrior) {
    p(edge, [-11, -2, -4, 0, -5, 8, -11 + fly, 12, -16 + fly, 8], ink, 0.95);
    p(trim, [-13 + fly, 6, -11 + fly, 9, -6, 6, -11 + fly, 11], null);
    p(edge, [-16, -15, -10, -18, -2, -11, 4, -8, -5, -5, -15, -10], ink, 1);
    oval(-10, -10, 3.5, 3.5, ink);
    oval(-10, -10, 2.7, 2.7, brass);
    oval(-10, -10, 1.4, 1.4, dye);
  } else {
    p(edge, [-12, 0, -3, 1, -5, 8, fly - 13, 13, fly - 16, 10], ink, 1);
    p(edge, [2, 1, 10, -1, tip, 10, 6 + fly, 14, 3, 7], ink, 1);
    p(trim, [7, 6, tip, 10, 6 + fly, 13, 4, 8, 6 + fly, 11, tip - 2, 10], null);
    p(edge, [-14, -16, -7, -17, 0, -12, 12, -18, 14, -10, 0, -2, -14, -10], ink, 1.1);
    p(dye, [-12, -11, 1, -7, 11, -12, 3, -4], null);
    if (mage || hemo) jewel(0, -6, 3.3, hemo ? '#ff3653' : '#62fcff');
    else {
      shape(g, 'M-4 -6Q-4 -12 0 -11Q5 -11 4 -6L2 -5L2 -3H-2L-2 -5Z', '#ffefca', ink, 0.83);
      for (const s of [-1, 1]) oval(1.6 * s, -7, 1, 1.36, ink);
    }
  }
}
// A jointed, three-feather fan, with the outer blades settling after the inner pair.
export function bloodMantle(g, b, v) {
  const { p, ramp, jewel } = b,
    { rig, t } = v;
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(12 + rig.x * side, -10 + rig.y);
    for (let i = 2; i >= 0; i--) {
      g.save();
      const f = i * 0.82;
      g.rotate(-0.58 + i * 0.82 + 0.09 * Math.sin(t * 2.7 - f) - rig.lean * 0.25 * side - 0.24 * rig.focus * Math.cos(f));
      g.translate(1, 2 * i);
      g.scale(1 - i * 0.115, 1 - i * 0.08);
      shape(
        g,
        'M-8 -1 Q6 3 17 -2L14 -5 Q27 -6 38 -16Q31 -2 25 3L27 4Q17 12 -2 9Z',
        ramp(8, -6, 2, 17, '#ed1946', '#70072f', '#31122e'),
      );
      p('#f64861', [5, 4, 23, -2, 35, -13, 24, 0], null);
      p('#ffb689', [4, 8, 22, 3, 28, -2, 23, 4, 9, 9], null);
      g.restore();
    }
    jewel(9, 0, 4.7, '#ff244f');
    g.restore();
  }
}
// The weapon shaft sits between the thumb and fingers, even at full draw.
export function fingers(g, b, v, colour) {
  const { p, ramp } = b;
  g.save();
  g.translate(v.bow ? v.bow.grip : 15, 0);
  g.scale(v.fem ? 0.87 : 1, v.fem ? 0.87 : 1);
  const hide = ramp(-1, -4, 2, 7, '#e7c18c', colour, ink);
  p(hide, [-4, -3, -1, -4, 2, -3, 3, 2, 0, 4, -4, 3], ink, 0.9);
  p('#160d316e', [-3, 1, 2, 0, 2, 1, -3, 2], null);
  p('#ffe8c997', [-3, -2, -1, -3, 1, -2, 0, -1], null);
  g.restore();
}
