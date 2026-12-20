// One articulated hero, from the ground contacts and hips up to the spine, hands, head and wing roots.
import { legChain, elbow } from './kinematics.js';
import { pinions } from './pinions.js';
import { gesture } from './gesture.js';
import { fang, focusStaff, bladeTrail, streamers, insignia, fingers, bloodMantle } from './classKit.js';
import { hashString } from '../rng.js';
import { appearance } from '../player/appearance.js';
import { faceArt, bodies } from './ancestry.js';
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
  if ((!item?.name && !item?.id) || item.id?.startsWith('gear_')) return fallback;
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
    { a, c, trim, t, necro, mage, stalker } = v;
  const blade = dye(a, 'mainhand', a.bloodWeapon ? '#ff355e' : c);
  const magic = a.bloodWeapon ? '#ff3652' : blade;
  if (!v.ranger && !mage && !necro) bladeTrail(g, v, magic);
  if (stalker) {
    g.translate(15, 0);
    g.globalAlpha *= 1 - v.rig.hide;
    fang(g, b, v, magic);
    return;
  }
  const form = v.ranger ? 'bow' : a.look?.mainhand?.weapon;
  if (form === 'chalice' || (v.hemo && !form)) {
    g.save();
    // Pivot about the stem. Let the levitating gem drift away from the face.
    g.translate(17, 3.5);
    g.rotate(-v.rig.angle * 0.66 + 0.31 + v.rig.focus * 0.5 + Math.sin(t * 2) * 0.055);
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
    p(ramp(-9, -4, 3, 8, '#ffb869', '#97472d', '#412236'), [-9, -3, 44, -6, 46, 1, -9, 3]);
    p(trim, [-9, -5, -4, -4, -3, 4, -9, 5, -13, 0], ink, 1);
    for (let x = -3; x <= 20; x += 4) p('#512538', [x, -2, x + 2, -2, x + 4, 2, x + 2, 2], null);
    p(trim, [1, -1, 42, -5, 42, -3, 1, 1], null);
    for (const d of [-1, 1]) {
      g.save();
      g.scale(1, d);
      p(
        ramp(32, 0, 13, 16, '#29263b', form === 'axe' ? '#b84a29' : '#367394', v.glint),
        form === 'axe' ? [25, -1, 40, -2, 53, 12, 40, 19, 23, 21, 30, 11] : [28, 0, 48, 0, 50, 15, 43, 18, 25, 15],
      );
      if (form === 'hammer') {
        p(trim, [28, 1, 32, 4, 34, 11, 40, 11, 44, 4, 47, 0, 47, 13, 26, 13], ink, 0.82);
        p('#ffffe5', [27, 12, 46, 12, 45, 13, 27, 13], null);
        p('#182340', [31, 2, 38, 4, 44, 2, 39, 10, 36, 10], null);
        p(magic, [34, 2, 41, 2, 38, 8], null);
      } else {
        p(trim, [27, 1, 37, 4, 45, 5, 39, 9, 30, 8], ink, 0.65);
        p('#e5f5ff', [45, 6, 49, 12, 36, 15], null);
      }
      p(silver, form === 'axe' ? [23, 21, 39, 15, 53, 12, 45, 18] : [25, 12, 50, 13, 50, 16, 40, 18, 25, 16], ink, 0.7);
      g.restore();
    }
    p(trim, [29, 0, 33, -4, 38, -7, 42, -4, 47, 0, 39, 6, 34, 4], ink, 1);
    jewel(38, 0, 4.25, magic);
    return;
  }
  if (form === 'bow') {
    const frame = v.bow || bowFrame(1);
    const { grip, pull, span, tip, string, reload } = frame;
    const lacquer = a.look?.mainhand?.rarity === 'Poor' ? '#a26035' : blade;
    g.translate(grip, 0);
    // Fit the recurved tips and full arrow on the creator's dais, anchored at the glove.
    if (a.posedForPortrait) g.scale(0.8, 0.8);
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
      p(trim, [-3, 6, 5, 4, 4, 10, 0, 13], ink, 0.7);
      p('#f7ffe4', [1, 10, 5, 8, 3, 11, 7, 11, 1, 17], ink, 0.8);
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
  if (mage || necro || form === 'staff' || form === 'skull') {
    staffSpark(g, v, 39, -8);
    focusStaff(g, b, v, magic);
  } else {
    p('#673323', [6, -3, 22, -6, 23, 0, 7, 4]);
    const bladeMetal = ramp(37, -15, 3, 14, silver, magic, '#363149');
    g.save();
    g.shadowColor = magic;
    g.shadowBlur = 6;
    // Keep the idle blade on the contact line used in player/combat.
    p(bladeMetal, [21, -9, 39, -12, 54, -14, 45, -4, 22, 2], silver, 0.85);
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
  const wave = Math.sin(3 * t - 0.7) + run * Math.sin(2 * v.rig.phase - 0.31),
    wind = v.rig.wind + v.rig.focus * 0.28,
    tail = -23 - wind * 14 + wave * 2.6,
    hem = 13 - wind * 10 + Math.sin(t * 4) + 1.4 * wave + v.rig.trailing * 6;
  if (v.fem) {
    const flutter = Math.sin(t * 3.7) * 1.52;
    p(ramp(-15, -19, 5, 32, light, cloth, '#241434'), [
      -13,
      -18,
      11,
      -19,
      14,
      hem - 1,
      10 + flutter,
      hem + 4,
      3,
      hem - 4,
      -1,
      hem - 1,
      -7,
      hem - 7,
      tail + 8,
      hem + 4,
      tail - 3,
      hem + 5,
      tail + 1,
      hem - 3,
      tail - 4,
      hem - 2,
    ]);
    p(trim, [tail - 1, hem + 2, tail + 8, hem + 1, -6, hem - 8, tail + 8, hem + 3, tail - 2, hem + 4], null);
    p(trim, [12, hem - 4, 10 + flutter, hem - 1, 4, hem - 6, 10 + flutter, hem + 2], null);
    p('#fffed533', [-13, -14, -10, -16, tail + 4, hem - 2], null);
    return;
  }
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
  const plate = dye(a, 'shoulders', steel);
  if (v.fem) {
    // Layered, swept-back scales sit outside the face even on the short Stonekin rig.
    const tone = ramp(-4, -10, 3, 18, glint, plate, ink);
    p(tone, [-4, -4, 7, -6, 16, -9, 12, 6, 4, 12, -4, 9]);
    p(trim, [-4, 6, 7, 4, 14, -1, 12, 5, 4, 10, -3, 8], ink, 0.92);
    p(tone, [-5, -6, 2, -10, 11, -6, 16, -10, 13, -1, 5, 5, -4, 3]);
    p('#ffffe8c4', [-4, -6, 2, -9, 8, -7, 1, -7], null);
    p(cloth, [-4, -3, 4, -6, 9, -3, 5, 1, 0, 1], null);
    jewel(3, -2, 2.55, c);
    g.restore();
    return;
  }
  p(ramp(-2, -10, 5, 19, glint, plate, ink), [-7, 4, -7, -5, 0, -10, 8, -7, 13, 3, 10, 7, 4, 10, -4, 9]);
  p(ramp(0, 0, 4, 12, trim, '#8c5931'), [-6, 2, 4, 5, 13, 1, 13, 5, 5, 9, -5, 6], ink, 0.8);
  p('#ffffffc9', [-6, -5, 0, -9, 8, -6, 0, -7], null);
  p(cloth, [-4, -2, 4, -5, 8, -2, 3, 3], null);
  jewel(3, -1, 2.6, c);
  g.restore();
}
// The two outfits share equipment tints. One uses a short travelling coat, braces and a
// square buckle. The other wraps across the waist with split tails, a sash and a brooch.
function outfit(g, b, v) {
  const { a, cloth, fem, dye: accent, steel, glint, light, trim, ranger, stalker, necro, mage, t, run } = v;
  const { p, ramp, oval, jewel } = b;
  const plain = a.look?.chest?.rarity === 'Poor' || !a.look?.chest;
  const vest = plain ? '#7c5238' : dye(a, 'chest', steel);
  const belt = plain ? '#543040' : '#291b33';
  const edge = plain ? '#efce85' : trim;
  const mail = ramp(-12, -12, 9, 19, plain ? '#c29865' : glint, plain && a.styleCode ? accent : vest, '#2a1830');
  const lining = ramp(-5, -7, 8, 20, accent, cloth, ink);
  const cape = ramp(-10, -14, 7, 14, light, cloth, ink);
  const robes = mage || necro;
  const wind = Math.sin(t * 3) * 1.35 - run * 7;
  const hem = robes ? 15 : stalker ? 9 : ranger ? 11 : 10;
  if (fem) {
    // Split coat opens over the leading knee. Tail tips swing independently of the torso.
    p(mail, [
      -15,
      -14,
      -8,
      -18,
      10,
      -18,
      14,
      -12,
      10,
      -6,
      11,
      1,
      17 + wind,
      hem - 2,
      11 + wind,
      hem + 1,
      4,
      5,
      -8,
      hem,
      -17 + wind,
      hem + 1,
      -10,
      -1,
    ]);
    p(
      lining,
      [-10, -7, 11, -10, 9, -1, 14 + wind, hem - 1, 5, hem + 1, 0, 4, -5, hem - 1, -15 + wind, hem + 3, -10, 1],
      ink,
      0.9,
    );
    p(edge, [-12 + wind, hem, -4, hem - 4, 0, 2, -3, hem, -15 + wind, hem + 3], ink, 0.5);
    p(edge, [1, 4, 6, hem - 1, 14 + wind, hem - 3, 14 + wind, hem - 1, 5, hem + 1], ink, 0.5);
    p(mail, [-12, -14, 10, -15, 12, -7, 9, 0, -10, 1, -13, -7], ink, 0.9);
    p(cape, [-13, -16, 1, -11, 13, -17, 11, -11, -6, -4, -13, -9], ink, 0.84);
    p(edge, [-12, -12, -6, -6, 11, -12, 9, -9, -6, -4, -12, -10], null);
    p(belt, [-10, -5, 11, -1, 10, 3, -11, 0], ink, 0.9);
    p(accent, [-12, 0, 10, -6, 11, -3, -10, 2], ink, 0.76);
    p(cape, [-11, -2, -14, 5, -20 + wind, 11, -16 + wind, 11, -17 + wind, 15, -8, 8, -7, 0], ink, 0.84);
    jewel(-6, -1, 2.7, edge);
    oval(6, -1, 1, 1, edge);
  } else {
    p(mail, [-18, -14, -9, -19, 9, -18, 17, -14, 13, -4, 16, 7, 9, 8, 0, 6, -12, 9, -16, 5, -13, -4]);
    p(lining, [-7, -14, 7, -13, 8, 3, robes ? 15 : 8, hem - 3, 1, hem + 2, robes ? -16 : -9, hem - 3], ink, 0.9);
    p(accent, [-5, 4, 5, 4, 6, hem - 4, 0, hem, -6, hem - 4], null);
    p(edge, [-6, hem - 6, 0, hem - 3, 6, hem - 6, 6, hem - 4, 0, hem, -6, hem - 4], null);
    p(cape, [-16, -18, 2, -13, 15, -17, 13, -10, 5, -6, -10, -8], ink, 1);
    p(belt, [-13, -16, -8, -17, 11, -1, 6, 2], ink, 1);
    p(edge, [-11, -12, 9, 1, 5, 1], null);
    p(belt, [-14, -3, 1, -2, 13, -4, 13, 1, 0, 3, -14, 2], ink, 1);
    p(edge, [-3, -3, 4, -3, 4, 3, -3, 3], ink, 0.8);
    p(ink, [-1.4, -1.3, 2.3, -1.3, 2.3, 1.3, -1.4, 1.3], null);
    p(edge, [0, -0.4, 4, -0.4, 4, 0.5, 0, 0.5], null);
    for (const s of [-1, 1]) oval(s * 7.8, -0.3, 1, 1, edge);
    p(vest, [-15, -3, -8, -2, -9, 5, -15, 5], ink, 0.9);
    p(edge, [-15, -2, -8, -1, -8, 0, -15, 0], null);
    oval(-11.5, 0.5, 0.9, 0.9, edge);
  }
}
function boots(g, b, v) {
  const { p, ramp, oval } = b,
    { a, turn, fem, run, glint, trim, rig } = v;
  const leather = dye(a, 'boots', dye(a, 'legs', '#62402f'));
  const cloth = dye(a, 'legs', '#322636');
  for (const s of rig.dy * rig.step > 0 ? [-1, 1] : [1, -1]) {
    const { hip, kneeX, kneeY, dx, dy, ground, swing, roll } = legChain(v, s);
    if (!a.alt && !a.mount && !a.portraitStill && !a.fallT) oval(dx + 1, ground, 8 - swing * 3, 1.9, '#0e0b2350');
    // Rounded joints keep the folded shin and the turning boot connected even at full speed.
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(hip, rig.y - 1);
    g.lineTo(kneeX, kneeY);
    g.lineTo(dx, dy - 4);
    g.strokeStyle = ink;
    g.lineWidth = fem ? 10.8 : 12.3;
    g.stroke();
    g.strokeStyle = cloth;
    g.lineWidth = fem ? 8.5 : 9.6;
    g.stroke();
    oval(kneeX, kneeY, 4, 3.1, '#a77c574a');
    p('#baa88893', [kneeX - 2, kneeY - 2, kneeX + 3, kneeY - 2, kneeX + 1, kneeY], null);
    p('#fff8ce4d', [hip + 1, rig.y, kneeX + 5, kneeY, kneeX, kneeY + 1], null);
    g.save();
    g.translate(dx, dy);
    g.rotate(roll);
    g.scale(s < 0 && turn < 0.65 ? -1 : 1, 1);
    const boot = ramp(-6, -12, 7, 13, glint, leather, ink);
    if (fem) {
      p(boot, [-4.3, -13, 5, -12, 4, -6, 9, -3, 8, 0, 3, 1, -4, 1, -5, -3]);
      p(v.dye, [-5, -14, 6, -12, 5, -9, -5, -10], ink, 0.86);
      p('#18111d', [-4.5, -1, 9, -1, 8, 1, -5, 1], null);
      p('#ffdf9955', [-3, -9, -1, -8, -2, -2], null);
      oval(3, -10.5, 0.95, 0.95, trim);
    } else {
      p(boot, [-6, -12, 5, -11, 5, -6, 9, -5, 10, -2, 9, 1, -6, 1, -7, -2]);
      p('#191321', [-6, -1, 10, -1.5, 9, 1, -6, 1], null);
      p(v.dye, [-7, -11.5, 5.5, -10.5, 6, -7, -7, -8], ink, 0.85);
      p('#ffeedb77', [1, -5, 6, -5, 8, -3, 3, -3.5], null);
      oval(2, -9, 0.92, 0.92, trim);
    }
    g.restore();
  }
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
export function paintHero(g, a, time, pose, dead = false, cue = null, award = 0, low = false) {
  const id = a.classId || 'warrior',
    [base, light, steel, glint, trim] = styles[id] || styles.warrior;
  const rig = gesture(a, time, pose, dead, cue);
  const { face, dir, run, step, swing, angle, drawing, breath, rest } = rig,
    turn = Math.abs(Math.cos(face)),
    back = Math.sin(face) < -0.55,
    t = time,
    strike = rig.focus,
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
    cloth: dye(a, 'chest', base),
    uniform: base,
    warrior: id === 'warrior', // plate, helm and a shield
    necro: id === 'necromancer' || id === 'hemomancer',
    mage: id === 'mage',
    stalker: id === 'shadowstalker',
    hemo: id === 'hemomancer',
    ranger: id === 'ranger',
    rig,
    bow: rig.bow,
    fem: a.bodyId === 'female',
    race: a.raceId || 'human',
    ...appearance(a),
  };
  if (a.look?.chest?.rarity === 'Poor' || !a.look?.chest) v.cloth = base;
  const b = brushes(g),
    { p, ramp, oval, jewel } = b;

  g.save();
  g.lineJoin = 'round';
  const [width, height] = bodies[v.race] || bodies.human;
  g.translate(0, 18 * (1 - height));
  g.scale(dir, height);
  v.height = height;
  v.breadth = width * (v.stalker ? 0.91 : 1) * (v.fem ? 0.9 : 1.04);
  if (award & 1 && !dead) pinions(g, v, award, low);
  const wristHeight =
      -4 - rig.saddle - 1.4 * run * Math.abs(Math.sin(a.walkCycle || 0)) + rig.lift + breath * 0.55 * (1 - strike),
    glide = rig.reach;
  function sword() {
    if (dead || a.portraitStill || a.fallT) return;
    g.save();
    g.translate(0, wristHeight);
    g.rotate(angle);
    if (glide) g.translate(glide, 0);
    if (dir < 0 && v.warrior) g.scale(1, -1);
    g.save();
    weapon(g, b, v);
    g.restore();
    fingers(g, b, v, dye(a, 'hands', a.look?.hands ? steel : '#70442f'));
    g.restore();
  }
  if (!dead) {
    if (v.warrior && a.look?.shoulders && !(award & 1))
      for (const s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        g.translate(15 + rig.x * s, -15 + rig.y);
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
          x = rig.x + (31 + 8 * strike) * Math.cos(u),
          y = -36 + rig.y + 8 * Math.sin(u) - strike * 6;
        if (v.mage) jewel(x, y, 4, '#9df8ff');
        else {
          oval(x, y, 5, 5, ink);
          oval(x, y - 1, 4, 4, '#b7ffb4');
          oval(x - 1.4, y, 1.2, 1.5, ink);
          oval(x + 1.4, y, 1.2, 1.5, ink);
        }
      }
    if (v.stalker || v.ranger) streamers(g, b, v);
  }
  if (v.hemo && !(award & 1)) bloodMantle(g, b, v);
  const behind = Math.sin(angle) < -0.73 || (back && a.posedForPortrait);
  if (behind) sword();
  if (!back) {
    g.save();
    g.translate(rig.x * 0.64, rig.y * 0.75);
    g.rotate(rig.lean * 0.74);
    if (v.ranger) quiver(g, b, v);
    tail(g, b, v);
    coat(g, b, v);
    g.restore();
  }
  boots(g, b, v);
  const breadth = v.breadth;
  g.save();
  const bodyX = rig.x + (v.fem ? -1.15 * rest : 0),
    bodyY = rig.y,
    lean = rig.lean + (v.fem ? -0.05 : 0.023) * rest;
  let guard;
  g.translate(bodyX, bodyY);
  g.rotate(lean);
  g.scale(breadth, 1);
  // Connect the neck and shoulder line before overlapping collars, pauldrons and the head.
  p(v.skin, [-6, -23, 7, -23, 9, -12, -8, -12]);
  outfit(g, b, v);
  insignia(g, b, v);

  const gripping = rig.twoHanded && !dead && !a.fallT;
  for (const s of [1, -1]) {
    g.save();
    const shoulder = s * (16 - rig.yaw * (drawing || gripping ? 5 : 2.6)) + rig.hip * 0.27;
    g.translate(shoulder, -10);
    // Inverse torso transform keeps both hands on the moving weapon even
    // for a short, broad hero strafing through a full draw.
    let hand;
    if (s > 0 || drawing || gripping) {
      const reach = v.bow ? (s > 0 ? v.bow.grip : v.bow.hand) : glide + (s > 0 ? 15 : -1),
        x = reach * Math.cos(angle) - bodyX,
        y = wristHeight + reach * Math.sin(angle) - bodyY;
      hand = {
        x: (x * Math.cos(lean) + y * Math.sin(lean)) / breadth - shoulder,
        y: y * Math.cos(lean) - x * Math.sin(lean) + 10,
      };
    }
    if (s < 0 && !gripping) {
      const hip = v.fem && !v.stalker && !a.look?.offhand && !(v.warrior && a.look?.shoulders) ? rest : 0;
      const idleX = rig.freeX - 1 + hip * 7,
        idleY = 12 + breath * 1.3 + rig.freeY - hip * 3.7;
      if (drawing) {
        // Reach for the nock, then lower the free arm in an arc after release.
        const hold = v.bow.hold;
        hand.x = idleX + (hand.x - idleX) * hold;
        hand.y = idleY + (hand.y - idleY) * hold - Math.sin(hold * Math.PI) * 4;
      } else hand = { x: idleX, y: idleY };
    }
    if (s < 0) guard = { x: hand.x + shoulder, y: hand.y - 10 };
    const { elbowX, elbowY } = elbow(hand, s, drawing, gripping);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(elbowX, elbowY);
    g.lineTo(hand.x, hand.y);
    g.strokeStyle = ink;
    g.lineWidth = v.fem ? 8.7 : 10.6;
    g.lineCap = 'round';
    g.stroke();
    g.strokeStyle = v.cloth;
    g.lineWidth = v.fem ? 6.1 : 7.9;
    g.stroke();
    g.strokeStyle = '#fff8d33b';
    g.lineWidth = 1.9;
    g.beginPath();
    g.moveTo(elbowX + 1, elbowY - 2);
    g.lineTo(hand.x, hand.y - 1);
    g.stroke();
    // Wrists turn with the forearm, even while the bow string is travelling.
    g.translate(hand.x, hand.y);
    g.rotate(Math.atan2(elbowX - hand.x, hand.y - elbowY));
    const glove = dye(a, 'hands', a.look?.hands ? steel : '#70442f');
    const cuff = ramp(-5, -7, 8, 7, glint, glove, ink);
    if (v.fem) {
      p(cuff, [-4, -3, -6, -8, 1, -6, 5, -9, 4, -2], ink, 1);
      p(trim, [-5, -6, 1, -4, 5, -7, 3, -4, 1, -3, -4, -4], null);
    } else {
      p(cuff, [-5, -2, -6, -7, 5, -7, 5, -2], ink, 1);
      p(trim, [-6, -7, 5, -7, 5, -6, -6, -6], null);
    }
    g.scale(s * (v.fem ? 0.83 : 1), v.fem ? 0.85 : 1);
    p(ramp(-4, -6, 5, 10, glint, glove, ink), [-5, -3, -2, -5, 4, -4, 5, 1, 3, 5, -3, 5, -5, 2], ink, 1.36);
    p(glove, [-4, -3, -6, -2, -6, 1, -3, 2, -1, 0], ink, 0.86);
    p('#fff0ba85', [-3, -3, -1, -4, 3, -3, 3, -2, 1, -2, 0, -3, -2, -2], null);
    p('#140f2566', [0, 1, 1, 4, 0, 4, 0, 1, 3, 1, 3, 4, 2, 4], null);
    g.restore();
    if (s > 0) pauldron(g, b, v, s);
  }
  // In rear view the coat covers the arms crossing the torso.
  if (back) {
    coat(g, b, v);
    if (v.ranger) quiver(g, b, v);
    tail(g, b, v);
  }
  g.save();
  g.translate(2 * turn + 0.94 * rig.look, -0.38 * breath + 1.45 * rig.hit);
  g.rotate(
    -step * 0.044 -
      0.47 * lean +
      0.09 * strike * Math.sin(face) +
      (v.fem ? 0.062 : -0.029) * rest +
      0.015 * breath +
      0.092 * rig.look -
      0.13 * rig.hit +
      0.08 * rig.trailing,
  );
  const skull = (1 + (width - 1) * 0.34) * (v.fem ? 0.954 : 1.02);
  g.scale(skull / breadth, 1 + (1 - height) * 0.42);

  faceArt(g, b, v, a.look?.head ? dye(a, 'head', v.warrior ? steel : v.cloth) : null);
  g.restore();
  pauldron(g, b, v, -1);
  if ((v.mage || v.necro) && a.look?.offhand) {
    g.save();
    g.translate(guard.x - 2, guard.y - 9 + Math.sin(t * 3) * 1.6);
    g.rotate(0.16 * Math.sin(t * 1.9) - 0.25 * strike);
    p(trim, [-7, -6, 3, -8, 7, -5, 7, 6, -5, 8, -7, 5]);
    p(dye(a, 'offhand', base), [-7, -6, 3, -8, 4, 4, -6, 6], ink, 0.92);
    p(silver, [-5, 6, 4, 4, 7, 4, 5, 6, -4, 7], null);
    jewel(-1, -1, 3.1, c);
    g.restore();
  } else if (v.warrior && !gripping && (a.look?.offhand || a.look?.shoulders)) {
    const face = dye(a, 'offhand', v.cloth);
    g.save();
    g.translate(guard.x, guard.y);
    g.rotate(-0.17 + step * 0.15);
    const rim = ramp(-8, -11, 12, 21, '#fff9b7', trim, '#9d5323');
    const edge = ramp(-6, -8, 10, 18, light, face, ink);
    if (v.fem) {
      p(rim, [-11, -10, -4, -8, 0, -13, 5, -8, 11, -10, 8, 4, 0, 14, -8, 4]);
      p(edge, [-8, -7, -3, -5, 0, -9, 4, -5, 8, -7, 5, 3, 0, 10, -5, 3]);
      p(trim, [-6, -4, 0, -1, 6, -4, 0, 5], null);
      jewel(0, -1, 3.2, c);
    } else {
      p(rim, [-10, -7, 0, -11, 10, -7, 8, 5, 0, 14, -8, 6]);
      p(edge, [-8, -5, 0, -8, 7, -5, 6, 4, 0, 10, -6, 5]);
      jewel(0, 0, 4, trim);
    }
    g.restore();
  } else if (v.stalker && !a.fallT && !dead) {
    g.save();
    g.translate(guard.x, guard.y);
    g.rotate(2.98 - 4.51 * rig.second + step * 0.18 - lean);
    g.scale(0.81, -0.8);
    if (rig.offFlash > 0.02) {
      g.save();
      g.globalAlpha *= rig.offFlash;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, 33, -1.86, -0.27);
      g.strokeStyle = '#cf90ff';
      g.stroke();
      g.lineWidth = 1.8;
      g.strokeStyle = '#fff1ff';
      g.stroke();
      g.restore();
    }
    fang(g, b, v, dye(a, 'offhand', c));
    g.restore();
  }
  g.restore();
  if (!behind) sword();
  g.restore();
}
