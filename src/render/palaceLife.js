// Carved court fittings, their moving light and the household around the monarch.
import { arms, sides } from './palaceCraft.js';
import { treasure, treasureRise, waterworks } from './palaceTreasures.js';
export { attendant } from './palaceRetinue.js';

// A turned piece of metal or stone. The upper elliptical lip catches the window light.
function turn(b, p, y, w, d, h, stone = false) {
  const { oval, bar } = b;
  const c = stone ? p.rock : p.metal,
    e = stone ? p.ecru : p.trim;
  oval(p.ink, 0, y + 2, w + 1, d);
  oval(c, 0, y, w, d);
  bar(-w, y - h, w * 2, h, p.crack, c, p.white, e, c, p.crack);
  oval(e, 0, y - h, w, d, p.ink, 1.1);
  oval(c, 0, y - h, w * 0.84, d * 0.77, p.glint, 1.1);
}
function marble(b, p) {
  const { bar, rect, shade, poly, facet, oval, shape, mirror, line, band } = b;
  turn(b, p, 0, 49, 25, 12, true);
  turn(b, p, -12, 45, 22, 11);
  turn(b, p, -21, 38, 20, 21, true);
  bar(-28, -213, 56, 177, p.crack, p.ecru, p.white, p.ecru, p.rock, p.crack);
  for (let i = -3; i <= 3; i++) {
    const u = Math.sin(i * 0.415) * 26;
    const dx = 8.5 * Math.cos(i * 0.383);
    bar(u - dx * 0.5, -193, dx, 148, p.crack + 'bc', p.rock + '69', p.white + '18', p.white + 'b1');
  }
  for (const y of [-37, -190, -199]) turn(b, p, y, 31, 14, 7);
  const gold = shade(-42, -234, 80, 38, p.metal, p.glint, p.trim, p.crack);
  mirror(() => {
    shape(gold, 'M4 -185L14 -198Q50 -235 56 -209C56 -194 37 -197 40 -207Q23 -185 4 -185Z', p.ink, 1.8);
    oval(p.trim, 48, -207, 8, 8, p.metal, 2);
    oval(p.metal, 48, -207, 4, 4, p.white);
    poly(gold, [0, -56, 6, -65, 21, -69, 26, -87, 30, -49, 0, -35], p.crack, 1.2);
    poly(p.crack, [4, -50, 18, -62, 22, -64, 15, -53]);
    line(p.white, 1.6, 10, -64, 22, -70, 25, -81);
  });
  facet(p.light, 0, -56, 9, 21, p.glint, 2);
  facet(p.dark, 0, -52, 6, 14);
  turn(b, p, -213, 51, 22, 9, true);
  band(-57, -245, 114, 26, p.glint, p.metal, p.shadow, p.rock, p.ecru, p.white, p.rock, p.crack);
  poly(p.ecru, [-57, -245, -27, -259, 28, -259, 57, -245], p.crack, 1.3);
  rect(p.white, -56, -245, 112, 2);
  const drape = shade(-29, -146, 58, 0, p.fold, p.cloth, p.light, p.cloth, p.fold);
  poly(drape, [-27, -179, 27, -179, 25, -125, 0, -102, -26, -125], p.trim, 2.3);
  line(p.trim, 1, -21, -150, -21, -128, 0, -109, 21, -128, 21, -150);
  arms(b, p, 0, -150, 0.49);
}
function spire(b, p) {
  const { bar, shade, facet, oval, shape, mirror, line, light } = b;
  turn(b, p, 0, 41, 23, 13);
  turn(b, p, -12, 35, 17, 9, true);
  bar(-19, -209, 38, 193, p.ink, p.cloth, p.light, p.rock, p.cloth, p.ink);
  const silver = shade(-42, -263, 73, 162, p.metal, p.white, p.rock, p.trim, p.glint);
  mirror(() => {
    shape(silver, 'M0 -16Q-3 -50 21 -92Q14 -50 26 -45L36 -77Q28 -40 35 -17L12 -6L1 -9Z', p.ink, 1.4);
    shape(p.cloth, 'M14 -15Q8 -40 18 -68Q14 -38 22 -19Z');
    shape(silver, 'M3 -85Q22 -158 4 -192Q51 -213 47 -255C79 -189 22 -206 22 -154C22 -129 10 -117 3 -85Z', p.ink, 2);
    shape(p.cloth, 'M28 -190L49 -229Q53 -202 28 -190Z');
    shape(silver, 'M9 -184Q37 -200 36 -268Q16 -249 13 -218L0 -211Z', p.ink, 2);
    line(p.trim, 1.4, 45, -193, 45, -155);
    facet(p.trim, 45, -155, 4, 9, p.white);
    oval(p.glint, 45, -169, 3, 3);
  });
  for (const y of [-15, -163, -182]) turn(b, p, y, 24, 12, 6);
  facet(p.ink, 0, -54, 11, 35, p.trim, 2);
  facet(p.wax, 0, -58, 6, 22, p.white, 2);
  facet(p.metal, 0, -182, 20, 42, p.trim, 2);
  facet(p.ink, 0, -182, 13, 27, p.white);
  facet(p.glass, 0, -182, 6, 16);
  light(0, -236, 87, p.glass + 'b2', 1.24);
  oval(p.rock, 0, -238, 23, 29, p.glint, 2.5);
  oval(p.light, 0, -241, 18, 26);
  oval(p.white, -6, -247, 11, 16);
  mirror(() => {
    shape(silver, 'M0 -206Q28 -225 23 -261L0 -293L11 -257Q21 -231 0 -206Z', p.ink, 1.4);
  });
  arms(b, p, 0, -213, 0.49);
}
function throne(b, p) {
  const { g, bar, shade, band, poly, facet, line, oval, shape, mirror, light, star } = b;
  const metal = shade(-66, -225, 130, 65, p.crack, p.trim, p.white, p.trim, p.metal, p.glint, p.trim);
  const velvet = shade(-45, -130, 90, 0, p.ink, p.cloth, p.light, p.cloth, p.fold);
  light(0, -177, 128, p.glass + '97', 0.87);
  for (let j = -6; j <= 6; j++) {
    g.save();
    g.translate(0, -77);
    g.rotate(j * (p.sun ? 0.096 : 0.123));
    const h = p.sun ? 136 + 31 * (1 - Math.abs(j) / 6) + (j % 2 ? 0 : 22) : 188 - Math.abs(j) * 5;
    if (p.sun) {
      poly(metal, [-8, -83, -8, -h + 30, 0, -h, 8, -h + 30, 8, -83], p.crack, 1.6);
      facet(p.crack, 0, -h + 45, 4, 28);
      line(p.glint, 1.4, 1, 18 - h, 1, 61 - h);
    } else {
      oval(p.ink, 0, -h + 60, 22, 61, p.trim, 2);
      oval(p.cloth, 0, -h + 60, 16, 51, p.rock);
      facet(p.light, 0, -h + 33, 11, 21, p.trim, 2);
      oval(p.ink, 0, -h + 34, 6, 9, p.white);
      oval(p.white, -2, -h + 37, 3, 5);
    }
    g.restore();
  }
  const thronePath = 'M-55 3L-62 -134Q-54 -161 -32 -159Q0 -226 32 -159Q55 -161 62 -134L55 3Z';
  shape(velvet, thronePath, p.ink, 16);
  shape(velvet, thronePath, p.trim, 12);
  shape(velvet, thronePath, p.metal, 6);
  shape(velvet, thronePath, p.glint, 2);
  for (let j = 0; j < 4; j++)
    for (let i = -2; i < 3; i++) {
      const x = i * 16 + (j % 2 ? 6 : 0),
        y = j * 18 - 101;
      facet(p.ink + '52', x, y, 5, 6);
      oval(p.glint, x - 1, y + 1, 2, 2);
    }
  if (p.sun) star(p.cloth, 0, -142, 56, 12, 0.82, p.trim, 3);
  else oval(p.ink, 0, -142, 46, 46, p.trim, 3);
  arms(b, p, 0, -143, 0.94);
  band(-66, -14, 132, 39, p.metal, p.shadow, p.metal, p.trim, p.shadow);
  poly(velvet, [-46, -49, 46, -49, 67, -6, 61, 5, -61, 5, -67, -6], p.trim, 3);
  line(p.glint, 2, -65, -7, 65, -7);
  facet(p.metal, 0, 11, 45, 14, p.trim, 2);
  facet(p.light, 0, 11, 12, 9, p.white, 1.4);
  mirror(() => {
    bar(45, -66, 29, 94, p.crack, p.white, p.trim, p.metal, p.crack);
    shape(metal, 'M46 -99Q60 -88 72 -118L76 -91Q72 -71 55 -74Q91 -52 72 -28L64 -26Q70 -49 47 -52Z', p.ink, 2);
    facet(p.fold, 60, -62, 9, 27, p.trim, 2);
    oval(p.trim, 61, -36, 23, 19, p.crack, 2);
    oval(p.metal, 63, -41, 19, 13, p.glint, 2);
    star(p.trim, 64, -41, 11, 6, 0.39);
    shape(metal, 'M47 13L74 13Q67 24 84 31C78 42 48 37 44 31Z', p.crack, 2);
    line(p.glint, 2, 51, -17, 51, 8);
  });
}
function banner(b, p, o) {
  const { g, bar, shade, poly, facet, star, line } = b;
  turn(b, p, 0, 29, 16, 12, true);
  bar(-5, -219, 10, 216, p.ink, p.white, p.trim, p.crack);
  facet(p.trim, 0, -231, 9, 24, p.shadow, 1.8);
  g.scale(o.variant, 1);
  poly(
    shade(-29, -196, 65, 2, p.fold, p.cloth, p.light, p.cloth, p.fold, p.cloth),
    [-34, -206, 36, -206, 31, -59, 6, -96, -3, -57, -35, -84],
    p.trim,
    2.5,
  );
  line(p.trim, 1.6, -28, -204, -29, -93, -7, -72);
  line(p.trim, 1, 31, -201, 26, -84, 12, -106);
  arms(b, p, 0, -155, 0.66);
  facet(p.trim, 1, -110, 5, 10);
  line(p.ink, 9, -44, -210, 44, -210);
  line(p.trim, 5, -44, -211, 44, -211);
  for (const i of sides) star(p.glint, 44 * i, -211, 10, 4, 0.45, p.metal);
}
function luminary(b, p, large) {
  const { bar, shade, poly, oval, facet, mirror, shape } = b;
  turn(b, p, 0, large ? 25 : 16, large ? 13 : 10, 9);
  bar(-6, -70, 12, 65, p.crack, p.white, p.trim, p.metal, p.shadow);
  turn(b, p, -27, 11, 7, 6);
  mirror(() => {
    shape(p.trim, 'M4 -14Q31 -63 2 -49Q13 -54 12 -33Z', p.metal);
  });
  if (large) {
    turn(b, p, -57, 18, 8, 6);
    poly(shade(-32, -65, 62, 0, p.crack, p.white, p.metal, p.crack), [-31, -79, -16, -56, 0, -53, 16, -56, 31, -79], p.ink, 2);
    turn(b, p, -71, 30, 13, 6);
    oval(p.fold, 0, -76, 26, 10);
    facet(p.trim, 0, -62, 6, 10, p.glint);
  } else {
    mirror(() => shape(null, 'M0 -48Q26 -42 19 -64', p.trim, 4));
    for (const i of [-1, 0, 1]) {
      const y = i ? -63 : -78;
      oval(p.trim, i * 19, y, 9, 5, p.ink, 1.3);
      bar(i * 19 - 4, y - 15, 8, 15, p.metal, p.glint, p.white, p.trim);
    }
  }
}
// How far each reaches above the ground it stands on: its picture is that high (palace.js).
const RISE = { column: 267, spire: 309, banner: 248, throne: 258, lamp: 165, brazier: 165 };
export const riseOf = (kind) => RISE[kind] ?? treasureRise(kind);
export function paintFitting(b, p, o) {
  switch (o.kind) {
    case 'column':
      return marble(b, p);
    case 'spire':
      return spire(b, p);
    case 'throne':
      return throne(b, p);
    case 'banner':
      return banner(b, p, o);
    case 'lamp':
    case 'brazier':
      return luminary(b, p, o.kind === 'brazier');
    default:
      return treasure(b, p, o);
  }
}
// One tongue of fire, standing on (x, y). w and h: how much of its 34 × 55 units.
function tongue({ g, shape }, p, phase, x, y, w, h) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.sin(phase) * 0.14);
  g.scale(w, h);
  shape(p.sun ? '#f37532' : '#4b9eee', 'M0 3C-22 2 -5 -19 -9 -31Q-3 -30 -3 -25Q-7 -37 3 -52Q3 -39 9 -29C19 -10 13 3 0 3Z');
  shape(p.wax, 'M0 3C-10 0 -5 -16 -1 -22L1 -36Q8 -21 6 -11L9 -19Q10 3 0 3Z');
  shape(p.white, 'M0 1Q-5 -5 0 -17Q7 -3 0 1Z');
  g.restore();
}
export function motion(b, p, o, t) {
  const { light, oval, star } = b;
  t += o.x * 0.01 + o.y * 0.024;
  if (o.kind === 'brazier') {
    light(0, -96, 101 + 9 * Math.cos(t * 6), p.glass + '85', 1.14);
    for (const i of [-1, 0, 1]) {
      const phase = t * 6 + 3.8 * i;
      tongue(b, p, phase, 12.6 * i, -75, 0.97, 1.05 * ((i ? 0.71 : 1) + 0.14 * Math.cos(phase * 1.37)));
    }
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.69 + i / 10) % 1;
      oval(p.glint, 18 * Math.sin(i * 7 + 1.89 * u), -85 - u * 59, 1.41 - u, 2.8 - u * 2.55);
    }
  } else if (o.kind === 'lamp') {
    light(0, -91, 65 + 6 * Math.sin(t * 9), p.sky + '7f');
    for (const i of [-1, 0, 1]) {
      const phase = (t + i) * 6;
      tongue(b, p, phase, 19 * i, i ? -78 : -93, 0.38, 0.26 + 0.036 * Math.cos(phase * 1.37));
    }
  } else if (o.kind === 'spire') {
    light(0, -241, 76 + 7 * Math.cos(t * 2.2), p.sky + '57');
    star(p.white, 0, -241, 17 + 4 * Math.cos(t * 1.44), 4, 0.18);
  } else if (o.kind === 'throne') {
    for (let i = 0; i < 10; i++) {
      const v = (t * 0.15 + i * 0.1) % 1;
      star(p.white, 103 * Math.sin(i * 6.7 + v * 0.32), -137 - v * 132, 4.7 * Math.sin(v * Math.PI), 4, 0.24);
    }
  } else waterworks(b, p, o, t);
}
