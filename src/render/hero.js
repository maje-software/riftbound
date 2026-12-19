// Articulated hero rig. Feet, coat, upper body, head and weapon each follow a separate motion curve.
import { hashString } from '../rng.js';
import { appearance } from '../player/appearance.js';
import { unmasked, bodies } from './ancestry.js';
import { bowFrame, bowString, staffSpark } from './castArt.js';
import { CLASS_DEFS } from '../player/origins.js';

const ink = '#100e1b',
  gold = '#ffd47a',
  silver = '#e4f5ff';
const styles = {
  warrior: ['#9a1930', '#ff5842', '#425679', '#dceaf2', gold],
  mage: ['#213fa3', '#3d9df2', '#24429e', '#77befc', gold],
  necromancer: ['#093b39', '#238e6e', '#302c41', '#847c96', '#efe0b9'],
  shadowstalker: ['#3d1e63', '#9451d8', '#292341', '#7e73a9', '#d8d2f7'],
  hemomancer: ['#390d29', '#e5254b', '#331932', '#eb8c85', '#ffbb87'],
  ranger: ['#2f4a24', '#7fbf4f', '#5a4630', '#c4b48a', '#e7c98b'],
};
function dye(a, slot, fallback) {
  const item = a.look?.[slot];
  if (!item || item.id?.startsWith('gear_')) return fallback;
  const h = hashString(item.name || item.id) % 360;
  const hue = { Legendary: 40, Epic: 275, Rare: 198 }[item.rarity] ?? h;
  return 'hsl(' + ((hue + (h % 19)) % 360) + ' 62% ' + (item.enchant ? 60 : 42) + '%)';
}
function brushes(g) {
  function p(fill, pts, edge = ink, width = 1.35) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function oval(x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  function ramp(x, y, w, h, ...colors) {
    const f = g.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  function jewel(x, y, r, c) {
    p(c, [x, y - r * 1.32, x + r, y, x, y + r * 1.32, x - r, y], ink, 1);
    p('#fffc', [x - r * 0.7, y, x, y - r, x + 0.2 * r, y], null);
    p('#0b09285c', [x - r * 0.7, y, x, y + r, x + r * 0.75, y], null);
  }
  return { p, oval, ramp, jewel };
}
function head(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { a, back, stalker, warrior, ranger, necro, mage, steel, trim, glint, cloth, light, c, turn, t, run } = v;
  const skin = v.skin,
    helm = dye(a, 'head', warrior ? steel : cloth),
    { fem, race, hair } = v;
  if (!a.look?.head) return unmasked(g, b, v);
  // Long hair falls behind the head (a ponytail under the helm), and swings as the hero runs.
  if (fem && !back) {
    const sway = Math.sin(t * 3.2) * 2 - run * 5;
    // prettier-ignore
    p(ramp(-18, -30, 6, 34, hair, hair, ink), [-9, -34, -17, -28, -22 + sway, -14, -22 + sway * 1.4, 2, -16 + sway, 9, -11, 0, -11, 0, -7, -24]);
    p('#ffffff22', [-12, -29, -18 + sway, -14, -17 + sway, 0, -14, -14], null);
  }
  if (race === 'vulpin' || race === 'tidekin') raceEars(g, b, v, skin, false);
  // The ranger's hood carries a long feather that sways as they walk.
  if (ranger) {
    const sway = Math.sin(t * 3) * 1.5 - run * 3;
    p(ramp(-20, -54, 14, 18, '#f4f0d8', '#b0402c', '#4b1f19'), [6, -40, 14, -52 + sway, 20, -60 + sway, 15, -48, 9, -38]);
  }
  // The plume flexes at the root and trails motion at the tip.
  if (warrior) {
    const tail = -36 + Math.sin(t * 5) * 2 - run * 5;
    p(ramp(0, -55, 0, 16, '#ffab45', '#f52421', '#7a0d23'), [
      2,
      -39,
      0,
      -50,
      -8,
      -54,
      -18,
      -53,
      -27,
      tail - 2,
      -20,
      tail - 5,
      -26,
      tail + 6,
      -13,
      tail,
      -8,
      -44,
      -4,
      -39,
    ]);
    p('#ffbe6d', [-2, -49, -10, -52, -18, -50, -9, -51], null);
  }
  if (mage) {
    p(
      ramp(-11, -42, 15, 24, '#fff', '#c4d6ed', '#475271'),
      [
        -11, -13, -17, -19, -13, -20, -18, -32, -11, -33, -13, -43, -8, -40, -4, -48, 1, -44, 9, -46, 8, -43, 14, -40, 11, -34,
        16, -23, 11, -17,
      ],
    );
  } else {
    p(ramp(-8, -45, 15, 24, glint, helm, ink), [
      -15,
      -17,
      -14,
      -34,
      -10,
      -41,
      0,
      warrior ? -45 : -48,
      10,
      -42,
      15,
      -33,
      15,
      -16,
      6,
      -12,
      -7,
      -12,
    ]);
  }
  if (a.raceId === 'dreadborn' || (necro && !v.hemo)) {
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      p(ramp(13, -47, 0, 18, '#fff8da', '#b8a273', '#422431'), [9, -33, 17, -39, 19, -49, 22, -39, 20, -32, 13, -26]);
      g.restore();
    }
  }
  if (a.raceId === 'sylvan') {
    for (const s of [-1, 1]) p(skin, [s * 10, -29, s * 24, -37, s * 17, -25, s * 11, -22]);
  }
  if (back) {
    p(ramp(-8, -42, 13, 28, glint, helm, ink), [-12, -21, -13, -34, -6, -41, 0, -43, 9, -39, 12, -32, 12, -20, 0, -14]);
    p(trim, [-12, -25, 0, -22, 12, -25, 12, -22, 0, -19, -12, -22], null);
    if (fem) {
      const sway = Math.sin(t * 3.2) * 2;
      p(ramp(-6, -22, 6, 26, hair, hair, ink), [-6, -22, 6, -22, 7 + sway, -6, 2 + sway, 4, -3 + sway, 4, -7 + sway, -6]);
    }
    raceCrown(g, b, v, skin);
    return;
  }
  g.save();
  g.translate(4.5 * turn, 0);
  g.scale(1 - turn * 0.13, 1);
  const bone = v.hemo ? '#f3d8dc' : necro ? '#e2d4ad' : skin;
  p(
    ramp(-4, -38, 6, 27, ink, bone, necro ? '#756049' : '#623b41'),
    [-11, -30, -7, -37, 7, -37, 11, -31, 10, -21, 5, -15, -3, -15, -10, -21],
  );
  if (warrior || !mage) {
    p(
      ramp(-9, -41, 15, 16, glint, helm, ink),
      [-14, -18, -14, -33, -9, -39, 0, -44, 10, -39, 14, -30, 12, -17, 8, -30, 0, -34, -9, -29, -9, -17],
    );
    p(trim, [-12, -29, 0, -36, 12, -30, 12, -28, 0, -33, -12, -26], null);
  } else {
    p(trim, [-12, -37, 0, -34, 12, -37, 11, -33, 0, -31, -12, -34], ink, 0.8);
  }
  if (necro || mage || stalker) jewel(0, -35, 3.5, c);
  if (v.hemo) {
    for (const s of [-1, 1]) {
      p('#220e24', [s * 6, -31, s * 11, -28, s * 13, -13, s * 8, -9 + 2 * Math.sin(t * 2 + s), s * 9, -22], ink, 0.65);
      p(trim, [s * 12, -30, s * 15, -35, s * 11, -40, 0, -45, 0, -43, s * 12, -35], ink, 0.65);
      jewel(s * 11, -18, 1.95, c);
    }
    p('#8d1445', [-3, -19, 0, -19.8, 3, -19, 0, -18], null);
  } else if (necro) {
    p(ink, [-2, -22, 0, -25, 2, -22], null);
    for (let i = -3; i <= 3; i += 2) ((g.fillStyle = ink), g.fillRect(i, -19, 0.9, 3));
  } else if (stalker) {
    p(ramp(-5, -24, 6, 12, light, cloth, ink), [-10, -24, 0, -26, 10, -24, 5, -14, -3, -12, -10, -18]);
  } else {
    const beard = mage ? ramp(-6, -25, 11, 18, '#fff', '#cfdae9', '#637aa2') : v.hair;
    if (fem) {
      p('#00000022', [-9, -21, 0, -16, 9, -21, 6, -16, 0, -14, -6, -16], null); // a softer jaw
      p('#b5485e', [-3, -19, 0, -18.2, 3, -19, 0, -17.4], null);
    } else if (race === 'tidekin' || race === 'vulpin' || race === 'sylvan') {
      p('#00000030', [-3, -18.5, 3, -18.5, 2, -17.5, -2, -17.5], null);
    } else
      p(
        beard,
        [-10, -25, -4, -21, 1, -22, 7, -21, 10, -25, 9, -16, 5, -17, 3, mage ? -4 : -12, -1, mage ? -8 : -13, -6, -13, -10, -18],
        ink,
        0.85,
      );
    if (!fem && !['tidekin', 'vulpin', 'sylvan'].includes(race))
      p(mage ? '#fff' : '#654234', [-9, -24, -1, -23, -6, -20, -10, -20], null);
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    p(ink, [1, -27, 10, -31, 8, -25, 3, -24], null);
    if (t % 4.7 > 0.09 || necro) {
      p(race === 'dreadborn' && !necro ? '#ffb347' : race === 'tidekin' ? '#7ff6ff' : c, [2, -27, 8, -29, 7, -26, 3, -25], null);
      oval(5.5, -27, 1.25, 0.95, '#fff');
    }
    if (fem)
      p(ink, [2, -29, 9, -32.5, 11, -32, 9.5, -31, 3, -28], null); // lashes
    else p(ink, [1, -31, 10, -33.5, 10.5, -32, 1.5, -29.6], null); // a heavier brow
    g.restore();
  }
  if (warrior) {
    p(ramp(-2, -41, 5, 14, '#fffbbd', gold, '#96511d'), [-3, -42, 0, -47, 3, -42, 2, -25, 0, -22, -2, -26], ink, 0.85);
    for (const s of [-1, 1]) p(trim, [s * 10, -32, s * 16, -37, s * 13, -27, s * 10, -24], ink, 0.8);
  }
  if (a.raceId === 'stonekin') {
    p('#3b3547', [-9, -29, -6, -23, -8, -21, -5, -18, -6, -22, -5, -24], null);
    // Cracks that glow faintly, like embers under the stone.
    g.strokeStyle = '#7fe0ff' + (Math.sin(t * 2) > 0 ? 'cc' : '88');
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(7, -22);
    g.lineTo(9, -19);
    g.lineTo(8, -16);
    g.stroke();
  }
  if (race === 'tidekin') for (const y of [-21, -18.5]) p('#2a6f78', [6, y, 10, y - 1, 10, y - 0.2, 6, y + 0.8], null); // gills
  if (fem && !necro && !stalker) {
    // Locks that frame the face and fall to the shoulders, out from under any helm or hood.
    const sway = Math.sin(t * 3.2) * 1.2;
    p(hair, [-13, -32, -16, -20, -15 + sway, -6, -11 + sway, -3, -10, -15, -9, -27], ink, 0.8);
    p(hair, [13, -32, 16, -20, 15 + sway, -7, 11.5 + sway, -4, 10.5, -15, 9, -27], ink, 0.8);
    p('#ffffff30', [-13, -28, -14, -14, -12, -14], null);
  }
  if (race === 'vulpin') p('#f3e6d4', [-7, -21, 0, -15, 7, -21, 4, -16, 0, -14, -4, -16], null); // a white muzzle
  g.restore();
  raceCrown(g, b, v, skin);
}
// What grows from the top of the head, drawn over the helm: fox ears, a crown of leaves, a stone crest.
function raceCrown(g, b, v, skin) {
  const { p } = b,
    { race, t } = v;
  if (race === 'vulpin')
    for (const s of [-1, 1]) {
      const twitch = s > 0 && t % 3.1 < 0.12 ? 2 : 0;
      p(skin, [s * 4, -40, s * (9 + twitch), -55, s * 15, -38]);
      p('#f3e6d4', [s * 6.5, -41, s * (9.4 + twitch), -51, s * 12.5, -40], null);
    }
  if (race === 'sylvan')
    for (let i = -2; i <= 2; i++) {
      const x = i * 5,
        y = -44 + Math.abs(i) * 2.5;
      g.save();
      g.translate(x, y);
      g.rotate(i * 0.35 + Math.sin(t * 2 + i) * 0.08);
      p(i % 2 ? '#7fbf4f' : '#b7d86a', [0, 2, -3, -3, 0, -8, 3, -3], ink, 0.6);
      g.restore();
    }
  if (race === 'stonekin')
    for (const [x, y, r] of [
      [-6, -45, 3],
      [1, -47, 3.6],
      [7, -44, 2.6],
    ])
      p('#8f8d99', [x - r, y + 1, x - r * 0.4, y - r, x + r * 0.6, y - r * 0.8, x + r, y + 1], ink, 0.7);
}
// Behind the head: the Tidekin's fan-shaped fins.
function raceEars(g, b, v) {
  const { p } = b,
    { race, t } = v;
  if (race !== 'tidekin') return;
  for (const s of [-1, 1]) {
    const flap = Math.sin(t * 2.4 + s) * 1.5;
    p('#3fa4ad', [s * 10, -32, s * 22, -40 + flap, s * 25, -31, s * 22, -22 - flap, s * 11, -22]);
    for (const y of [-35, -30, -25]) p('#bff3ef66', [s * 12, -28, s * 23, y, s * 23, y + 1.2], null);
  }
}
// A tail behind the body: the Vulpin's bushy brush with a white tip, the Dreadborn's spaded whip.
function tail(g, b, v) {
  const { p, ramp } = b,
    { race, t, run } = v;
  if (race !== 'vulpin' && race !== 'dreadborn') return;
  const sway = Math.sin(t * 2.6) * 4 + run * 6;
  if (race === 'vulpin') {
    p(ramp(-30, 0, 20, 10, '#f3e6d4', v.skin, v.hair), [
      -6,
      4,
      -18,
      2 + sway * 0.3,
      -31,
      -6 + sway,
      -36,
      2 + sway,
      -27,
      11 + sway * 0.6,
      -14,
      12,
      -5,
      9,
    ]);
    p('#f3e6d4', [-31, -6 + sway, -36, 2 + sway, -30, 6 + sway, -29, -1 + sway], null);
  } else {
    g.strokeStyle = v.skin;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-5, 6);
    g.quadraticCurveTo(-20, 14 + sway, -28, 2 + sway);
    g.stroke();
    p(v.skin, [-28, -4 + sway, -24, 2 + sway, -28, 7 + sway, -33, 2 + sway]);
  }
}
function weapon(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { a, c, trim, t, necro, mage, stalker, swing } = v;
  const blade = dye(a, 'mainhand', a.bloodWeapon ? '#ff355e' : c);
  const magic = a.bloodWeapon ? '#ff3652' : blade;
  if (swing > 0 && !v.ranger && !v.mage && !v.necro) {
    const dir = a.swingSide || 1;
    g.save();
    g.rotate(-0.23);
    for (let j = 0; j < 8; j++) {
      g.globalAlpha *= 0.88;
      g.beginPath();
      g.arc(0, 0, 49 - j * 0.6, -j * 0.18 * dir, -(j + 1) * 0.18 * dir, dir > 0);
      g.strokeStyle = j < 2 ? '#ffffdc' : magic;
      g.lineWidth = (13 - j) * Math.sin(swing * Math.PI);
      g.stroke();
    }
    // The leading edge flares, and sparks fly off the tip of the blade.
    const flare = Math.sin(swing * Math.PI);
    g.globalAlpha = flare;
    g.fillStyle = '#fffbe8';
    g.beginPath();
    g.ellipse(49, 0, 4, 9 * flare + 1, 0, 0, 6.283);
    g.fill();
    for (let k = 0; k < 4; k++) {
      const u = 1 - swing,
        a = (k - 1.5) * 0.35 - 0.2 * dir,
        r = 50 + u * (18 + k * 6);
      g.fillStyle = k % 2 ? magic : '#fff3c4';
      g.fillRect(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 2.4, 2.4);
    }
    g.restore();
  }
  const form = v.ranger ? 'bow' : a.look?.mainhand?.weapon;
  if (form === 'chalice' || (v.hemo && !form)) {
    g.save();
    g.translate(20, 7);
    g.rotate(-0.25 + Math.sin(t * 2) * 0.09);
    p(
      ramp(-5, -12, 10, 9, '#ffdf9c', '#902a4a', '#341835'),
      [-7, 5, -2, 1, -2, -6, -8, -9, -11, -18, 11, -18, 8, -9, 2, -6, 2, 1, 7, 5],
    );
    p(trim, [-12, -19, 12, -19, 11, -16, -11, -16], ink, 0.8);
    jewel(0, -12, 4, c);
    staffSpark(g, v, 0, -27);
    g.shadowColor = '#ff154b';
    g.shadowBlur = 9;
    jewel(0, -27 + Math.sin(t * 3) * 2, 5.8, c);
    g.restore();
    return;
  }
  if (form === 'axe' || form === 'hammer') {
    p('#895332', [-8, -2, 44, -6, 46, 1, -8, 3]);
    p(trim, [1, -1, 42, -5, 42, -3, 1, 1], null);
    for (const d of [-1, 1]) {
      g.save();
      g.scale(1, d);
      p(
        form === 'axe' ? '#c65320' : '#3088a2',
        form === 'axe' ? [25, -1, 40, -2, 53, 12, 40, 19, 23, 21, 30, 11] : [28, 0, 48, 0, 50, 15, 43, 18, 25, 15],
      );
      p(silver, form === 'axe' ? [23, 21, 39, 15, 53, 12, 45, 18] : [25, 12, 50, 13, 50, 16, 40, 18, 25, 16], ink, 0.7);
      g.restore();
    }
    oval(37, 0, 5, 5, trim);
    oval(37, 0, 3, 3, magic);
    return;
  }
  if (form === 'bow') {
    const frame = v.bow || bowFrame(1);
    const { grip, pull, span, tip, string, reload } = frame;
    const lacquer = a.look?.mainhand?.rarity === 'Poor' ? '#a26035' : blade;
    g.translate(grip, 0);
    bowString(g, frame, c);
    for (const d of [-1, 1]) {
      g.save();
      g.scale(1, d);
      // Flexible laminated limbs under tension, with silver recurve tips.
      g.beginPath();
      g.moveTo(-4, 2);
      g.quadraticCurveTo(-3, 21, tip, span);
      g.lineTo(tip + 5, span);
      g.quadraticCurveTo(6 - pull * 2, 16, 4, 1);
      g.closePath();
      g.fillStyle = lacquer;
      g.strokeStyle = ink;
      g.lineWidth = 1.7;
      g.fill();
      g.stroke();
      g.strokeStyle = trim;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 6);
      g.quadraticCurveTo(2 - pull * 2, 17, tip + 2, span);
      g.stroke();
      p(silver, [tip, span, tip - 3, span + 5, tip + 7, span - 6], ink, 0.9);
      g.beginPath();
      g.moveTo(tip, span);
      g.lineTo(string, 0);
      g.strokeStyle = '#30251d';
      g.lineWidth = 2.7;
      g.stroke();
      g.strokeStyle = '#fff8c9';
      g.lineWidth = 1.3;
      g.stroke();
      g.restore();
    }
    oval(0, 0, 5, 5, '#352825');
    jewel(1, 0, 3, '#a9f385');
    if (reload > 0) {
      g.globalAlpha *= reload;
      g.translate(string, -14 * (1 - reload));
      g.rotate(-0.25 * (1 - reload));
      p('#fdd986', [-2, -1, 41, -1, 41, 1, -2, 1], ink, 0.8);
      p('#f2ffff', [37, -4, 47, 0, 37, 4, 39, 0], ink, 0.8);
      for (const d of [-1, 1]) p('#a4f96f', [0, 0, -5, 5 * d, 4, 4 * d, 9, 0], ink, 0.6);
    }
    return;
  }
  if (form === 'knives') {
    for (const d of [-1, 1]) p('#d6b6ff', [1, 0, 18, 1 * d, 36, 11 * d, 15, 9 * d, 5, 5 * d]);
    return;
  }
  if (mage || necro || form === 'staff') {
    p('#724028', [-6, 2, 35, -9, 36, -4, -5, 6]);
    p(trim, [-4, 3, 34, -8, 34, -7, -5, 5], null);
    for (const s of [-1, 1]) p(trim, [26, -6, 34, -6 + s * 10, 42, -6 + s * 12, 36, -6 + s * 6, 35, -6]);
    g.save();
    g.translate(39, -8);
    staffSpark(g, v, 0, 0);
    g.rotate(t * 1.6);
    g.shadowColor = c;
    g.shadowBlur = 9;
    jewel(0, 0, 6.5 + Math.sin(t * 3.5), c);
    for (let i = 0; i < 3; i++) {
      g.rotate(2.094);
      oval(0, -13, 1.3, 1.9, '#faffff');
    }
    g.restore();
  } else {
    p('#673323', [6, -3, 22, -6, 23, 0, 7, 4]);
    const bladeMetal = ramp(37, -15, 3, 14, silver, magic, '#363149');
    g.save();
    g.shadowColor = magic;
    g.shadowBlur = 6;
    // Ends match the two contact-test points in player/combat.
    p(bladeMetal, [21, -9, stalker ? 42 : 39, -12, 54, -14, 45, -4, 22, 2], silver, 0.85);
    p(silver, [23, -4, 53, -13, 41, -7, 23, -2], null);
    g.restore();
    p(ramp(17, -12, 6, 18, '#fff4ae', trim, '#b46e2b'), [17, -12, 24, -16, 22, -9, 25, -4, 24, 2, 29, 7, 21, 6, 18, -3]);
    jewel(21, -4, 3.4, magic);
    for (let i = 0; i < 3; i++) {
      const f = (t * 1.5 + i / 3) % 1;
      oval(27 + i * 8 + f * 2, -8 - i * 2 - f * 10, 1.5 * (1 - f), 1.5 * (1 - f), magic);
    }
  }
}
function coat(g, b, v) {
  const { p, ramp } = b,
    { run, t, cloth, light, trim } = v;
  const tail = -23 - run * 16 + Math.sin(3 * t) * 3,
    hem = 13 - run * 10 + Math.sin(t * 4);
  p(ramp(-16, -19, 9, 32, light, cloth, '#271329'), [
    -13,
    -18,
    10,
    -18,
    13,
    hem - 2,
    6,
    hem + 1,
    1,
    hem - 4,
    -8,
    hem + 3,
    -11,
    hem - 2,
    tail,
    hem + 1,
    tail + 4,
    hem - 6,
    tail - 5,
    hem - 6,
  ]);
  p(cloth, [-10, -14, tail - 3, hem - 7, tail + 7, hem - 8], null);
  p(trim, [tail + 4, hem - 4, -10, -8, tail + 6, hem - 4], null);
}
function pauldron(g, b, v, s) {
  if (!v.a.look?.shoulders) return;
  const { p, ramp, jewel } = b,
    { a, necro, warrior, stalker, steel, glint, trim, c, cloth } = v;
  g.save();
  const narrow = v.fem ? 0.86 : 1.05;
  g.translate(s * (warrior ? 16 : 14) * (v.fem ? 0.88 : 1.04), -14);
  g.scale(s * (stalker ? 0.82 : 1) * narrow, (stalker ? 0.84 : 1) * narrow);
  if (necro || stalker) p(trim, [-4, -4, 4, -15, 4, -5, 11, -9, 9, -1]);
  const plate = dye(a, 'hands', steel);
  p(ramp(-2, -10, 5, 19, glint, plate, ink), [-7, 4, -7, -5, 0, -10, 8, -7, 13, 3, 10, 7, 4, 10, -4, 9]);
  p(ramp(0, 0, 4, 12, trim, '#8c5931'), [-6, 2, 4, 5, 13, 1, 13, 5, 5, 9, -5, 6], ink, 0.8);
  p('#ffffffc9', [-6, -5, 0, -9, 8, -6, 0, -7], null);
  p(cloth, [-4, -2, 4, -5, 8, -2, 3, 3], null);
  jewel(3, -1, 2.6, c);
  g.restore();
}
// A quiver of fletched arrows across the ranger's back.
function quiver(g, b, v) {
  const { p, ramp } = b;
  g.save();
  g.translate(-6, -14);
  g.rotate(-0.42);
  for (let i = 0; i < 4; i++)
    p(i % 2 ? '#e9e0c2' : '#b0402c', [-4 + i * 2.6, -18, -2 + i * 2.6, -26, 0 + i * 2.6, -18], ink, 0.6);
  p(ramp(-5, -18, 10, 26, '#a07a4c', '#6a4628', ink), [-6, -18, 6, -18, 5, 9, -5, 9]);
  p(v.trim, [-6, -15, 6, -15, 6, -12, -6, -12], null);
  g.restore();
}
// The preview and the game use exactly the same model, including equipped colours and race features.
export function paintHero(g, a, time, pose, dead = false) {
  const id = a.classId || 'warrior',
    [base, light, steel, glint, trim] = styles[id] || styles.warrior;
  const drawAge = time - (a.bowAt ?? -10),
    drawing = id === 'ranger' && drawAge >= 0 && drawAge < 0.29;
  if (id === 'ranger' && !a.posedForPortrait) pose = drawing ? (a.bowAim ?? a.face ?? 0) : a.face || 0;
  const casting = id === 'mage' || id === 'necromancer' || id === 'hemomancer';
  if (casting && a.swordSwing > 0) {
    const f = Math.min(1, a.swordSwing / 0.24);
    // Point at the target on launch, then ease the wrist back to rest.
    pose = (a.swordAim ?? a.face ?? 0) + 0.18 * Math.sin(f * Math.PI) - 0.48 * (1 - f) ** 2;
  }
  const face = drawing ? pose : a.face || 0,
    dir = Math.cos(face) < 0 ? -1 : 1,
    turn = Math.abs(Math.cos(face)),
    back = Math.sin(face) < -0.55,
    run = a.mount || dead ? 0 : Math.min(a.walkBlend || 0, 1),
    t = time,
    phase = (a.walkCycle || 0) * 0.52,
    step = run * Math.sin(phase),
    bob = Math.abs(step) * 3,
    swing = dead ? 0 : Math.min(1, (a.swordSwing || 0) / 0.24),
    strike = id === 'ranger' ? 0 : Math.sin(swing * Math.PI),
    c = CLASS_DEFS[id]?.color || gold;
  const v = {
    a,
    turn,
    back,
    run,
    t,
    steel,
    glint,
    trim,
    c,
    swing,
    light,
    cloth: a.look?.chest?.rarity === 'Poor' ? '#856648' : dye(a, 'chest', base),
    warrior: id === 'warrior', // plate, helm and a shield
    necro: id === 'necromancer' || id === 'hemomancer',
    mage: id === 'mage',
    stalker: id === 'shadowstalker',
    hemo: id === 'hemomancer',
    ranger: id === 'ranger',
    bow: id === 'ranger' ? bowFrame(drawAge) : null,
    fem: a.bodyId === 'female',
    race: a.raceId || 'human',
    ...appearance(a),
  };
  if (a.look?.chest?.rarity === 'Poor' || !a.look?.chest) v.cloth = v.dye;
  const b = brushes(g),
    { p, ramp, oval, jewel } = b;
  const angle = dir === 1 ? pose : Math.PI - pose;
  g.save();
  g.lineJoin = 'round';
  const [width, height] = bodies[v.race] || bodies.human;
  g.translate(0, 18 * (1 - height));
  g.scale(dir, height);
  const wristHeight = -4 - 1.4 * Math.abs(Math.sin(a.walkCycle || 0)) * run;
  const glide = casting ? Math.sin(swing * Math.PI) * 4 : 0;
  function sword() {
    if (dead) return;
    g.save();
    g.translate(0, wristHeight);
    g.rotate(angle);
    if (glide) g.translate(glide, 0);
    if (dir < 0) g.scale(1, -1);
    weapon(g, b, v);
    g.restore();
  }
  if (!dead) {
    if (v.warrior && a.look?.shoulders)
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        g.translate(15, -15);
        g.rotate(0.1 * Math.sin(t * 3) - strike * 0.24);
        for (let i = 0; i < 3; i++) {
          g.rotate(0.28);
          const length = 23 - i * 4 + run * 4;
          p(steel, [-7, 0, 1, -length, 7, -6, 4, 5]);
          p(glint, [-5, -2, 1, 3 - length, 1, -5], null);
        }
        g.restore();
      }
    if ((v.mage || v.necro) && id !== 'hemomancer')
      for (let i = 0; i < 3; i++) {
        const u = t * 1.7 + 2.094 * i,
          x = 31 * Math.cos(u),
          y = -36 + 8 * Math.sin(u);
        if (v.mage) jewel(x, y, 4, '#9df8ff');
        else {
          oval(x, y, 5, 5, ink);
          oval(x, y - 1, 4, 4, '#b7ffb4');
          oval(x - 1.4, y, 1.2, 1.5, ink);
          oval(x + 1.4, y, 1.2, 1.5, ink);
        }
      }
    if (v.stalker || v.ranger) {
      for (let i = 0; i < 2; i++) {
        const length = 35 + i * 8 + run * 16,
          y = -14 + i * 6 + 5 * Math.sin(t * 4 + i);
        p(i ? base : light, [-7, -23, -23, y - 10, -length, y + 3, -length + 5, y + 3, -length + 1, y + 10, -23, y, -7, -13]);
      }
    }
  }
  if (id === 'hemomancer')
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      g.translate(10, -9);
      g.rotate(0.1 * Math.sin(t * 2));
      p('#460821', [-9, 3, 4, -4, 22, -32, 16, 6, 23, 28, 3, 19, -3, 10]);
      p('#a9223f', [4, 0, 22, -32, 12, 2, 21, 25, 9, 13], gold, 0.85);
      jewel(10, -8, 4, '#ff1b44');
      g.restore();
    }
  if (Math.sin(pose) < -0.73) sword();
  if (v.ranger && !back) quiver(g, b, v);
  if (!back) tail(g, b, v);
  if (!back) coat(g, b, v);
  for (const s of [1, -1]) {
    const stride = step * s,
      dx = s * (8 - turn * 2) + turn * stride * 9,
      dy = 18 - Math.max(0, s * Math.cos(phase)) * run * 7 + Math.sin(face) * stride * 3;
    const leather = dye(a, 'boots', dye(a, 'legs', '#543548'));
    p('#251f30', [s * 7 - 6, -3, s * 7 + 6, -3, dx + 5, dy - 4, dx - 5, dy - 4]);
    g.save();
    g.translate(dx, dy);
    g.rotate(-stride * 0.25);
    // Cuffed boots with a rounded toe turned out in the direction of the stride.
    g.scale(s < 0 && turn < 0.65 ? -1 : 1, 1);
    p(ramp(-5, -11, 10, 12, glint, leather, ink), [-5.8, -11, 5, -11, 5, -6, 8, -5, 9, -2, 8, 1, -5, 1, -6, -2]);
    p('#16111d', [-5.5, -1, 9, -1.5, 8, 1, -5, 1], null);
    p(ramp(-5, -11, 11, 0, leather, v.dye, leather), [-6, -11.5, 5, -10.5, 5.7, -7.7, -6, -8.5], ink, 0.7);
    p('#fff6da5c', [2, -5.5, 6, -4.8, 7, -3.4, 4, -4], null);
    oval(3, -9, 0.8, 0.8, trim);
    g.restore();
  }
  // Female heroes are narrower in the shoulders with a waist; male heroes a little broader.
  const breadth = width * (v.stalker ? 0.91 : 1) * (v.fem ? 0.9 : 1.04);
  g.save();
  const brace = v.bow ? v.bow.pull * 0.12 - v.bow.kick * 0.24 : 0;
  const bodyX = strike * 4 + run * 1.5 + brace * 9,
    bodyY = -bob + 1.1 * Math.sin(t * 3.1),
    lean = run * 0.095 + strike * 0.13 + step * 0.045 + brace;
  g.translate(bodyX, bodyY);
  g.rotate(lean);
  g.scale(breadth, 1);
  // Cuirass, split tabard and a heavy belt.
  const plate = a.look?.chest?.rarity === 'Poor' || !a.look?.chest ? '#745443' : dye(a, 'chest', steel);
  p(
    ramp(-8, -24, 14, 25, glint, plate, ink),
    v.fem
      ? [-13, -16, 0, -22, 13, -16, 9, -4, 15, 7, 0, 9, -15, 7, -9, -4]
      : [-14, -16, 0, -23, 14, -16, 11, 0, 16, 7, 0, 9, -16, 7, -11, 0],
  );
  p(
    ramp(-7, -6, 12, 19, light, v.dye, ink),
    [-6, -7, 6, -7, v.mage || v.necro ? 15 : 6, 10, 1, v.mage || v.necro ? 16 : 13, v.mage || v.necro ? -16 : -6, 10],
    ink,
    0.8,
  );
  p(v.dye, [-4, 8, 0, 10, 4, 8, 4, 9, 0, 11.3, -4, 9], null);
  p(trim, [-13, -12, 1, -6, 13, -12, 12, -9, 1, -3, -13, -9], null);
  p('#432633', [-11, -2, 11, -2, 11, 3, -11, 3]);
  jewel(1, 0, 3, trim);
  p(ramp(-11, -23, 8, 10, light, v.cloth), [-14, -21, 14, -21, 11, -16, 0, -10, -13, -15]);
  if (back) coat(g, b, v);
  if (v.ranger && back) quiver(g, b, v);
  if (back) tail(g, b, v);
  for (const s of [1, -1]) {
    g.save();
    g.translate(s * 17, -10);
    // Inverse torso transform keeps both hands on the moving weapon even
    // for a short, broad hero strafing through a full draw.
    let hand;
    if (s > 0 || drawing) {
      const reach = v.bow ? (s > 0 ? v.bow.grip : v.bow.hand) : glide + 15,
        x = reach * Math.cos(angle) - bodyX,
        y = wristHeight + reach * Math.sin(angle) - bodyY;
      hand = {
        x: (x * Math.cos(lean) + y * Math.sin(lean)) / breadth - s * 17,
        y: y * Math.cos(lean) - x * Math.sin(lean) + 10,
      };
    }
    if (s < 0) {
      const idleX = step * 5 - 1,
        idleY = 12 + Math.sin(t * 3) * 1.3 - (casting ? strike * 18 : 0);
      if (drawing) {
        // Reach for the nock, then lower the free arm in an arc after release.
        const hold = v.bow.hold;
        hand.x = idleX + (hand.x - idleX) * hold;
        hand.y = idleY + (hand.y - idleY) * hold - Math.sin(hold * Math.PI) * 4;
      } else hand = { x: idleX, y: idleY };
    }
    const elbowX = hand.x * 0.46 + 4 * s;
    const elbowY = hand.y * 0.44 + (drawing && s < 0 ? 2 : 5);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(elbowX, elbowY, hand.x, hand.y);
    g.strokeStyle = ink;
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.stroke();
    g.strokeStyle = v.cloth;
    g.lineWidth = 6;
    g.stroke();
    oval(hand.x, hand.y, 6, 6, ink);
    oval(hand.x, hand.y - 1, 5, 4.5, ramp(hand.x, hand.y - 6, 1, 9, glint, steel, ink));
    g.restore();
    if (s > 0) pauldron(g, b, v, s);
  }
  g.save();
  g.translate(2 * turn, -0.8 * Math.sin(t * 3));
  g.rotate(-step * 0.042);
  head(g, b, v);
  g.restore();
  pauldron(g, b, v, -1);
  if (!v.ranger && (a.look?.offhand || (v.warrior && a.look?.shoulders))) {
    const face = dye(a, 'offhand', v.cloth);
    g.save();
    g.translate(-19 + step * 3, 4);
    g.rotate(-0.17 + step * 0.15);
    p(ramp(-8, -11, 12, 21, '#fff9b7', trim, '#9d5323'), [-10, -7, 0, -11, 10, -7, 8, 5, 0, 14, -8, 6]);
    p(ramp(-6, -8, 10, 18, light, face, ink), [-8, -5, 0, -8, 7, -5, 6, 4, 0, 10, -6, 5]);
    jewel(0, 0, 4, trim);
    g.restore();
  } else if (v.stalker) {
    p(silver, [-16, 0, -35, -14, -27, -3, -17, 4], c);
  }
  g.restore();
  if (Math.sin(pose) >= -0.73) sword();
  g.restore();
}
