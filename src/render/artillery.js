// Military landmarks are built over the exact solid footprints of the two battlefields.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import {
  at,
  art,
  blaze,
  box,
  bronze,
  circle,
  dusk,
  fade,
  line,
  lords,
  pearl,
  pennant,
  seal,
  shine,
  still,
  sunGold,
  tau,
} from './battlePaint.js';

const copper = '#935239',
  iron = '#42465e',
  silver = '#bdcfde';
function pole(x, y, h, side, scale = 1) {
  line(dusk, 7, x, y, x, y - h);
  line('#bf8650', 3, x - 1, y, x - 1, y - h);
  pennant(x, y - h, side, scale, side === 'moon');
  circle(x, y - h - 3, 3, 5, lords[side].edge);
}
function ashlar(colour, side) {
  const f = lords[side];
  circle(0, 1, 81, 36, '#130d27a5');
  art('M-76 -32L-52 -67H49L76 -32L61 9L0 26L-61 9Z', fade(-68, 0, 76, 0, colour, f.steel, '#372e44'), dusk, 3);
  art('M-75 -34L-48 -71H46L75 -35L57 -8L0 6L-60 -8Z', fade(0, -89, 0, -2, '#453743', colour), dusk, 3);
  art('M-68 -29L-56 -16L0 -2L57 -16L68 -31', null, pearl, 2);
  for (let i = -3; i <= 3; i++) line('#2f2436', 2.5, i * 17, 6 - Math.abs(i) * 4, i * 17, 25 - Math.abs(i) * 5);
}
export function refuge(side, isle) {
  const f = lords[side];
  still('refuge-' + side + isle, 260, 230, 189, () => {
    circle(10, 6, 98, 29, '#23162279');
    art('M-86 15L-44 -79L-3 -119L45 -85L91 15', null, dusk, 2);
    art(
      'M-67 -8L-48 -75L11 -106L62 -62L66 8L41 21L-27 23Z',
      fade(-61, 0, 65, 0, '#956356', '#f5cf9e', '#c6a878', '#7e554a'),
      dusk,
      3,
    );
    art('M-46 13L-3 -66L30 20L-20 26Z', '#251d2e', dusk, 3);
    art('M-6 -64Q-8 -2 -46 26L-59 11Q-30 -18 -28 -67ZM-5 -59Q-3 0 28 23L50 13Q22 -24 19 -61Z', f.cloth, f.edge, 3);
    art(
      isle
        ? 'M-88 -52Q-50 -74 -33 -104L2 -136Q44 -80 87 -51L53 -45L46 -30L7 -40L-30 -31L-59 -45Z'
        : 'M-90 -53L-40 -116L19 -135L85 -53L57 -38L25 -44L7 -35L-31 -46L-52 -36Z',
      fade(-81, -88, 71, -45, f.cloth, f.bright, f.cloth, f.shade),
      dusk,
      3,
    );
    art('M-56 -55Q-28 -79 -1 -122L28 -55L1 -44Z', '#fbf1cb', f.edge, 2);
    art('M-3 -101L4 -100L3 -83L14 -83L16 -74L4 -74L4 -56L-7 -54L-7 -73L-20 -74L-17 -82L-8 -83Z', '#348959');
    for (const x of [-62, 60]) {
      box(x - 14, -8, 28, 25, '#59313a');
      box(x - 12, -6, 24, 20, '#ab7240');
      box(x - 11, -6, 3, 20, pearl);
      box(x + 6, -6, 3, 20, bronze);
      line(dusk, 2, x - 10, -5, x + 6, 14);
      line('#ecc477', 3, x - 8, -5, x + 8, 12);
    }
    box(-7, 1, 13, 12, bronze);
    box(-6, 3, 11, 8, '#ffcb75');
  });
  pole(2, -126, 32, side, 0.84);
  shine(0, 6, 42, '#ffd873b9');
  for (let i = 0; i < 6; i++) {
    const t = (state.time * 0.6 + i / 6) % 1,
      x = Math.sin(i * 26 + t * 4) * 49,
      y = 17 - t * 53;
    g.save();
    g.globalAlpha *= Math.sin(t * Math.PI);
    line('#8bffe0', 2.4, x - 3, y, x + 3, y);
    line('#8bffe0', 2.4, x, y - 3, x, y + 3);
    g.restore();
  }
}
function axle(x, y, r, tilt, speed, gem) {
  g.save();
  g.translate(x, y);
  g.scale(1, tilt);
  g.rotate(state.time * speed);
  for (let i = 0; i < 12; i++) {
    g.rotate(tau / 12);
    if (!(i % 2)) {
      line(dusk, 8, 0, 0, 0, -r);
      line(copper, 5, 0, 0, 0, -r);
      line(sunGold, 2, -2, 0, -2, -r);
    }
    if (r > 28) {
      box(-5, -r - 8, 10, 12, iron);
      box(-5, -r - 8, 9, 5, sunGold);
    }
  }
  circle(0, 0, r, r, null, 0, dusk, 12);
  circle(0, 0, r, r, null, 0, copper, 8);
  circle(0, 0, r + 3, r + 3, null, 0, '#fbce85', 2);
  circle(0, 0, r * 0.33, r * 0.33, bronze, 0, dusk, 2);
  circle(0, 0, r * 0.17, r * 0.17, gem);
  g.restore();
}
export function battery(side, cool) {
  const f = lords[side],
    facing = side === 'sun' ? 1 : -1;
  pole(-45 * facing, -48, 82, side, 0.9);
  g.save();
  g.scale(facing, 1);
  still('gun' + side, 240, 179, 136, () => {
    ashlar(f.light, side);
    axle(6, -53, 22, 1, 0, iron);
    art('M-47 -51L-23 -50L29 -82L47 -62L10 -20L-65 -25Z', f.cloth, dusk, 4);
    line(f.edge, 4, -55, -33, 8, -27, 41, -59);
    g.save();
    g.translate(-45, -53);
    g.rotate(-0.285);
    art(
      'M-12 -1Q-8 -30 23 -28L124 -19L123 12L22 25Q-9 28 -12 -1Z',
      fade(0, -30, 0, 23, '#282632', '#85889c', '#58536c', '#1d1a2a', '#462e39'),
      dusk,
      3,
    );
    for (const [x, h] of [
      [4, 24],
      [32, 26],
      [102, 19],
      [122, 21],
    ]) {
      box(x, -h - 3, 9, h * 2 + 2, fade(0, -h, 0, h, sunGold, pearl, bronze, copper, '#512d33'));
      line(dusk, 2, x + 9, -h, x + 9, h - 1);
    }
    circle(131, -4, 8, 20, '#120f23', 0, bronze, 4);
    seal(side, 63, -4, 1);
    g.restore();
    axle(8, -29, 26, 1, 0, f.cloth);
    for (const [x, y] of [
      [-49, -16],
      [-32, -12],
      [-42, -28],
      [-64, -6],
    ]) {
      circle(x, y, 8, 8, iron, 0, dusk, 1.5);
      circle(x - 2, y - 3, 2, 2, silver);
    }
  });
  if (cool <= 0) shine(79, -94, 25, '#ffc762c3');
  g.restore();
}

export function sluice(side, north) {
  const f = lords[side];
  pole(-48, -45, 116, side, 0.83);
  still('sluice' + side, 224, 214, 170, () => {
    ashlar(f.light, side);
    art(
      'M-64 -27L-47 -133L-31 -147L-13 -131H37L60 -119L67 -27L42 -12L-40 -11Z',
      fade(-59, 0, 68, 0, '#8d8f88', '#535d72', '#3a354a'),
      dusk,
      4,
    );
    box(-49, -123, 94, 86, dusk);
    box(-41, -117, 78, 74, fade(0, -113, 0, -37, '#113557', '#278289', '#bce6cb'));
    line(sunGold, 2, -58, -36, -51, -128, 44, -128, 57, -30);
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        box(s * 54 - 8, -115 + k * 31, 19, 7, copper);
        box(s * 54 - 8, -116 + k * 31, 19, 3, sunGold);
      }
    art('M-60 -128L-26 -145L26 -147L56 -132Z', f.cloth, dusk, 3);
  });
  const t = state.time;
  for (let j = 0; j < 8; j++) {
    const x = j * 10 - 35,
      y = -97 + ((j * 31 + t * 86) % 48);
    line('#dcfbeaab', 2, x, y, x + 1, y + 12);
  }
  axle(0, -78, 43, 0.98, north ? 0.41 : -0.41, '#97fffb');
  axle(35, -33, 12, 1, north ? -1.46 : 1.46, pearl);
  shine(0, -77, 32, '#69ffd793');
}
export function landingMarker(x, y, isle, side) {
  const dir = side === 'sun' ? -1 : 1;
  at(x, y, 1, 0, () => {
    if (!isle) {
      still('viaduct' + side, 195, 192, 159, () => {
        const f = lords[side];
        circle(0, 0, 88, 24, '#31213572');
        art(
          'M-73 2L-61 -85Q-50 -131 0 -143Q55 -123 63 -85L77 3L44 0L36 -78Q0 -124 -35 -78L-43 0Z',
          fade(-73, -75, 75, -75, f.steel, f.bright, f.light, f.steel),
          dusk,
          4,
        );
        art('M-54 -87Q-46 -119 0 -131Q46 -118 54 -87L38 -70Q0 -122 -38 -70Z', f.cloth, dusk, 2);
        for (const i of [-1, 1])
          for (let k = 0; k < 4; k++) {
            box(i * (53 + 2 * k) - 15, -72 + k * 22, 29, 10, f.roof);
            box(i * (53 + 2 * k) - 15, -72 + k * 22, 29, 4, bronze);
          }
        seal(side, 0, -116, 1.2);
        art('M-37 -72Q0 -121 37 -72L44 0H-43Z', fade(0, -80, 0, 1, f.shade, f.cloth + 'bd', f.edge + '2e'));
      });
      shine(0, -23, 62, lords[side].edge + '73');
    } else {
      pole(dir * 48, -27, 111, side, 1.19);
      for (let k = 0; k < 2; k++) {
        const x = dir * (k * 22 + 37);
        box(x - 10, -36, 19, 19, copper);
        box(x - 8, -39, 16, 4, '#c99e5c');
        circle(x, -36, 11, 5, bronze, 0, dusk, 2);
        box(x - 9, -28, 18, 4, dusk);
      }
    }
  });
}

function ruinedTower(tall) {
  const h = tall ? 103 : 45;
  circle(12, 0, 89, 39, '#27182d85');
  for (let i = 0; i < Math.ceil(h / 21); i++) {
    const y = -i * 21;
    for (let j = 0; j < 6; j++) {
      const x = (j - 3) * 22 + 1;
      const v = y + 17 - Math.pow(j - 2.5, 2) * 3;
      const brick = tall ? '#ac8c7a' : '#846361';
      box(x, v - 21, 22, 24, dusk);
      box(x + 1, v - 20, 20, 20, j < 2 ? '#c4967e' : j < 4 ? brick : '#63464c');
      box(x + 2, v - 21, 19, 3, '#fbc79b8c');
      if ((i * 2 + j) % 5 === 0) line('#61414c', 2, x + 9, v - 17, x + 5, v - 11, x + 14, v - 6);
    }
  }
  g.save();
  g.translate(0, -h);
  circle(0, 0, 69, 29, '#d0a686', 0, dusk, 3.5);
  if (tall) circle(0, 0, 51, 19, '#311e2b', 0, '#744b4d', 4);
  else {
    // Only the lower drums have a solid landing. Lay boards across their open parapets.
    circle(0, 0, 56, 22, '#634138', 0, dusk, 2);
    g.save();
    g.beginPath();
    g.ellipse(0, 0, 54, 20, 0, 0, Math.PI * 2);
    g.clip();
    for (let row = -3; row <= 2; row++) {
      const y = row * 7;
      box(-57, y, 114, 6, row % 2 ? '#995d43' : '#b57450');
      box(-57, y, 114, 1, '#edb678');
      const seam = row % 2 ? -22 : 18;
      box(seam, y, 2, 7, '#4e3237');
      for (const x of [seam - 3, seam + 4]) circle(x, y + 3, 1.15, 0.8, dusk);
    }
    for (const x of [-38, 38]) {
      box(x - 2, -20, 4, 40, '#403142');
      box(x - 2, -20, 1, 40, bronze);
      for (const y of [-9, 0, 9]) circle(x, y, 1.2, 0.75, '#ffcc82');
    }
    g.restore();
  }
  for (let j = 0; j < 10; j++) {
    if (j === 3 || j === 6 || (!tall && j % 3 === 1)) continue;
    const theta = j * 0.628,
      x = Math.cos(theta) * 61 - 10,
      y = Math.sin(theta) * 25 - 28;
    box(x - 1, y - 2, 24, 30, dusk);
    box(x, y, 21, 26, j < 6 ? '#a87561' : '#714244');
    box(x, y, 6, 23, '#d69b78');
    box(x + 1, y - 2, 20, 5, '#fbc69b');
  }
  g.restore();
  if (tall)
    for (const s of [-1, 0, 1]) {
      const v = -63 - 8 * s * s;
      box(s * 34 - 4, v, 9, 25, dusk);
      box(s * 34 - 1, v + 4, 3, 17, bronze);
    }
  for (const x of [-59, -37, 27, 54])
    at(x, 12 + Math.sin(x * 4) * 9, 1, x * 0.018, () => {
      art('M-11 5L-14 -5L-7 -12L8 -8L11 6Z', '#8e685d', dusk, 2);
      line('#efbc84', 2, -13, -5, -7, -10, 8, -7);
    });
}
function pillar(tall) {
  ashlar('#7cb8bc', 'neutral');
  art('M-46 -34L-30 -147H31L47 -34L0 -22Z', fade(-43, 0, 46, 0, '#425065', '#c4a688', '#85595c', '#34324c'), dusk, 4);
  art('M-36 -126L0 -166L36 -126L24 -67L0 -45L-24 -67Z', '#142942', bronze, 4);
  art(
    'M-30 -124L0 -155L30 -124L15 -71L0 -56L-15 -71Z',
    fade(-29, -124, 28, -65, '#339aaf', '#d9ffef', '#6ccebe', '#0f5774'),
    dusk,
    3,
  );
  art('M0 -152L-16 -124L0 -60L-26 -122Z', '#eaffee');
  for (const y of [-68, -132]) {
    line(dusk, 12, -39, y, 0, y + 15, 39, y);
    line(copper, 9, -39, y, 0, y + 15, 39, y);
    line(sunGold, 2, -39, y - 4, 0, y + 11, 39, y - 4);
  }
  if (!tall) {
    art('M-35 -126V-152Q0 -195 35 -152V-126L0 -109Z', fade(-34, 0, 34, 0, iron, silver, iron), dusk, 4);
    art('M-42 -154L-23 -164L-2 -192L13 -172L41 -153L0 -141Z', '#284f6b', dusk, 3);
    line(sunGold, 3, -40, -153, 0, -141, 41, -153);
    circle(0, -154, 6, 7, '#abfbff', 0, dusk, 2);
    return;
  }
  art(
    'M-36 -133L-53 -187L-26 -161L0 -203L26 -161L53 -187L36 -133L0 -125Z',
    fade(-39, -175, 45, -139, '#273446', '#496678', '#4b3053'),
    dusk,
    4,
  );
  line(sunGold, 3, -52, -185, -26, -154, 0, -198, 27, -154, 52, -185);
  art('M-9 -157L0 -176L9 -157L0 -143Z', '#7fe9f2', dusk, 2);
}
export function bastion(isle, tall, east) {
  if (isle) {
    if (east) g.scale(-1, 1);
    still('tower-' + tall, 215, 240, 196, () => ruinedTower(tall));
    if (tall !== east) {
      blaze(tall ? -9 : -46, tall ? -101 : -60, tall ? 1.35 : 0.72, east ? 0 : 2);
      blaze(tall ? 31 : 51, tall ? -98 : -60, tall ? 0.91 : 0.57, 3);
      blaze(-46, 0, 0.71, 4);
    } else {
      at(tall ? -18 : -38, tall ? -89 : -61, 1, -0.28, () => {
        art('M-4 1L-3 -87H3L5 -1Z', copper, dusk, 2);
        art('M0 -86H46L31 -73H42L23 -56L29 -67H13L17 -56H0Z', '#726055', dusk, 2);
        seal('neutral', 10, -74, 0.6);
      });
    }
  } else {
    still('aqueduct' + tall, 192, 266, 220, () => pillar(tall));
    axle(0, -37, 25, 0.96, east ? 0.86 : -0.86, '#c9fffd');
    shine(0, -104, 68, '#4bdded71');
    for (let i = 0; i < 6; i++) {
      const h = (state.time * 0.43 + i * 0.53) % 1;
      circle(Math.sin(i * 7 + h * 5) * 14, -72 - h * 57, (1 - h) * 4, (1 - h) * 4, '#e8ffffb5');
    }
    const p = (state.time * 0.9 + (east ? 0.55 : 0) + (tall ? 0.25 : 0)) % 1;
    shine(0, -156, 30 + 13 * p, '#98ffff7a');
  }
}
// Both objectives stand at the far lip of a flat inlay. The capture point stays visible under melee.
export function command(isle, side, planted) {
  const f = lords[side];
  g.scale(0.8, 0.8);
  circle(4, 0, 60, 16, '#23162e82');
  if (isle) {
    at(0, -68, 1, Math.sin(state.time * (planted ? 5.8 : 1.4)) * (planted ? 0.35 : 0.096), () => {
      circle(0, 48, 7, 9, copper, 0, dusk, 2);
      art(
        'M-33 46Q-16 30 -20 20Q-20 -3 0 -4Q20 -3 20 20Q18 37 33 46Z',
        fade(-32, 0, 29, 0, '#724532', pearl, '#de913c', '#af5d36', '#532e39'),
        dusk,
        4,
      );
      line('#644031', 3, -21, 34, 21, 34);
      line(pearl, 3, -24, 38, 24, 38);
      seal('neutral', 0, 18, 0.87, '#683744');
    });
    for (const x of [-43, 43]) {
      line(dusk, 14, x, 0, x, -91);
      line(copper, 9, x - 1, 0, x - 1, -91);
      line(bronze, 3, x - 3, -3, x - 3, -91);
      box(x - 10, -12, 21, 14, iron);
    }
    art('M-67 -68L0 -103L67 -68L34 -61H-34Z', f.roof, dusk, 4);
    line(f.edge, 4, -63, -68, 0, -103, 63, -68);
  } else {
    art(
      'M-43 0L-52 -58L-38 -87L-7 -99L28 -87L52 -58L43 0Z',
      fade(-33, -79, 45, -22, '#364155', '#656b77', '#3a293e'),
      dusk,
      4,
    );
    axle(0, -49, 39, 0.94, 0.64, '#91fcf5');
    shine(0, -51, 31, '#86ffff8d');
  }
  pole(0, -96, 42, side, 0.88);
  if (planted) shine(0, -45, 72, f.edge + '78');
}
