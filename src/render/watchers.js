// Colossal silhouettes beyond the fight. Baked feathers, fins and bark stay still in their own joint spaces.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { at, art, circle, fade, line, shine, still, tau, view } from './battlePaint.js';

const { sin, cos } = Math;
const dark = '#111329',
  gold = '#cf9359',
  bone = '#ffe4aa';
function pair(draw) {
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    draw(d);
    g.restore();
  }
}
function iris(ink, edge, light, t) {
  const close = Math.max(0, Math.cos(t * 0.75) * 28 - 27);
  const open = 1 - 0.95 * close;
  at(0, 0, 1, 0, () => {
    g.scale(1, open);
    art('M-44 0Q-1 -39 44 0Q-2 38 -44 0Z', light, ink, 4);
    circle(0, 0, 18, 18, ink, 0, edge, 3);
    circle(4 * sin(t * 0.45), 0, 6, 15, light);
    circle(-7, -8, 3, 3, '#fff5b7');
  });
}

function featherFan() {
  g.translate(251, 0);
  still('judgement:pinion', 550, 414, 244, () => {
    g.translate(-251, 0);
    for (let i = 0; i < 8; i++) {
      const q = i / 7;
      at(88 + 42 * q, -50 - 44 * q, 1 - q * 0.25, 0.45 - q * 0.76, () => {
        art(
          'M-48 -1L121 -34Q254 -51 393 1Q261 25 163 22L144 9L143 24Q61 25 2 19Z',
          fade(32, -25, 273, 30, '#302545', '#674465', '#ba7964', '#ffe4af'),
          dark,
          4,
        );
        art('M-28 4L148 -14L358 2L155 -4Z', '#fad5a9a3');
        line(gold, 1.6, 165, 2, 341, 4);
      });
    }
    art(
      'M0 -2Q25 -137 169 -163L298 -192L240 -122L182 -105L213 -110Q178 -46 81 -31L98 -13Z',
      fade(76, 0, 210, -175, '#1b1838', '#443657', '#92666b'),
      dark,
      5,
    );
    line(gold, 5, 16, -26, 75, -115, 164, -153, 259, -175);
    for (let i = 0; i < 5; i++) {
      at(65 + 34 * i, -52 - 17 * i, 1 - i * 0.07, 0.65, () => {
        art('M0 -43Q29 2 0 33Q-27 2 0 -43Z', dark, gold, 3);
        circle(0, 0, 9, 19, bone);
        circle(0, 0, 4, 13, dark);
      });
    }
  });
}
function halo() {
  still('judgement:dial', 540, 540, 270, () => {
    for (const [r, w] of [
      [218, 7],
      [206, 1],
      [178, 3],
      [122, 2],
    ])
      circle(0, 0, r, r, null, 0, gold, w);
    for (let j = 0; j < 36; j++) {
      g.rotate(tau / 36);
      if (j % 3 === 0) {
        art('M0 -256L7 -233L3 -195L22 -167L0 -146L-22 -167L-3 -195L-7 -233Z', dark, gold, 3);
        art('M0 -182L8 -165L0 -155L-8 -165Z', bone);
      } else line(gold, 3, 0, -219, 0, -192);
    }
  });
}
function angel(t, rank, eclipse) {
  shine(0, 0, 440, '#e9715260');
  at(0, -18, 1, t * 0.092, halo);
  if (rank === 3) at(0, -18, 1.39, -t * 0.14, halo);
  pair(() => {
    for (let n = rank - 1; n >= 0; n--) {
      const fan = (n - (rank - 1) / 2) * 0.85;
      const beat = sin(t * 1.04 - n * 0.54) * (eclipse ? 0.26 : 0.17);
      at(16, 9, 0.72 + n * 0.1, fan + beat, featherFan);
    }
  });
  at(0, 12 * sin(t), 1, 0, () => {
    still('judgement:head', 264, 448, 200, () => {
      art('M0 -151L30 -77L65 -123L60 -36L112 -65L78 66L0 211L-78 66L-112 -65L-60 -36L-65 -123L-30 -77Z', dark, gold, 5);
      art('M0 -103L54 -36L49 42L0 117L-49 42L-54 -36Z', fade(-32, 0, 52, 8, '#c67155', '#ffe5a2', '#7e4d54'), dark, 4);
      art('M0 -80L46 -21L27 53L0 81L-29 53L-46 -21Z', dark);
      art('M-14 -116L0 -172L14 -116L0 -79Z', bone, gold, 3);
      pair(() => {
        line(gold, 3, 29, 69, 16, 105, 12, 134);
        line(gold, 2, 44, 61, 28, 119);
      });
    });
    iris(dark, '#dc8441', eclipse ? '#ff735c' : '#ffe197', t);
    shine(0, 0, 94, '#ffc54b66');
  });
}
export function heavens(x, phase) {
  const t = state.time;
  for (const [u, y, s, j] of [
    [-720, 10853, 0.95, 0],
    [678, 10929, 0.68, 1],
    [669, 8308, 0.68, 3],
    [-678, 8312, 0.79, 7],
    [-1340, 7040, 1.09, 3],
    [1370, 7020, 1.2, 5],
    [-1152, 9400, 0.76, 9],
    [1170, 9423, 0.87, 2],
  ]) {
    if (!view(x + u, y, 540 * s)) continue;
    at(x + u, y + 27 * sin(t * 0.5 + j), s, 0, () => {
      g.globalAlpha = 1;
      angel(t + j, s < 0.75 ? 2 : 3, phase >= 3);
      // The air darkens on the final verdict.
      shine(0, 16, 600, phase >= 3 ? '#49093155' : '#22104845');
    });
  }
}

const salt = '#7ac4ba',
  sea = '#0a1a31';
function tailFin(t) {
  for (let s = 0; s < 3; s++)
    at(-12, -6, 1, 0.5 * sin(t - s * 0.7) - 0.38 * s, () => {
      art('M0 16Q-86 45 -190 -45Q-148 -128 -25 -87L61 -16Z', fade(-122, -88, -120, 28, '#34989a', '#19234b'), sea, 5);
      line('#5be8cf', 3, -14, -59, -47, -82, -114, -83);
    });
}
function leviathan(t) {
  const spine = (u) => 66 * sin(u * 8 - t * 0.87) + 12 * sin(3 * t - u * 5);
  const slope = (u) => Math.atan2(spine(u - 0.025) - spine(u + 0.025), 60);
  at(-1190, spine(1), 1.2, slope(1), () => tailFin(t));
  for (let i = 30; i >= 0; i--) {
    const u = i / 30,
      h = 1.28 - 0.9 * u;
    at(-u * 1180, spine(u), h, slope(u), () => {
      still('leviathan:scale', 210, 252, 155, () => {
        art('M-40 -17L-93 -112L-28 -100L13 -146L41 -40Z', fade(-19, -130, 4, -31, '#52bbb3', '#133253'), sea, 4);
        art('M49 -56Q-22 -100 -81 -43L-53 -2L-78 22Q-16 91 53 84Z', fade(0, -80, 0, 84, '#245d72', '#162547', '#4c8490'), sea, 4);
        art('M7 -55Q-31 -62 -58 -39L-38 -22Z', '#318192');
        line(salt, 2, -56, -37, -29, -57, -6, -59);
        circle(-38, 20, 8, 5, '#62c9bc', 0.38);
      });
    });
  }
  at(12, spine(0), 1.26, slope(0), () => {
    // Pectoral fin and hinged, tooth-lined lower jaw.
    at(-43, 30, 1, 0.16 * sin(1.82 * t), () => {
      art('M12 -18Q-59 182 -320 130Q-238 -8 -51 -15Z', fade(-86, -4, -95, 141, '#266080', '#143654', '#399395'), sea, 4);
      for (let i = 0; i < 6; i++) line('#47a0a3', 3, -47, 10, -144 - i * 26, 85 + i * 6);
    });
    at(33, 45, 1, 0.08 + 0.073 * sin(t * 1.72), () => {
      art('M-39 7Q-1 65 155 39L174 10L102 19L-3 -4Z', '#4a8797', sea, 6);
      for (let i = 0; i < 7; i++) at(66 + i * 14, 18, 1, 0, () => art('M0 0L8 -24L12 0Z', '#b4e8cc'));
    });
    still('leviathan:mask', 470, 304, 186, () => {
      art(
        'M-32 41Q-72 21 -80 -62L-190 -113L-67 -121L-124 -175Q-21 -156 80 -78L125 -21L196 -12L213 31Q131 61 57 24Z',
        fade(25, -115, 0, 32, '#4db8b3', '#205274', '#1a274a'),
        sea,
        6,
      );
      art('M-3 -79Q69 -100 117 -21L45 -38L-52 -29Z', '#387e91', sea, 4);
      art('M-95 -148L-48 -108L55 -80Z', salt);
      line('#92e5d0', 4, 2, -78, 47, -86, 93, -55);
      line(salt, 3, 117, -13, 192, -5, 205, 28);
      for (let i = 0; i < 8; i++) at(81 + 15 * i, 30 + 11 * sin(i * 0.33), 1, 0, () => art('M0 0L6 18L12 0Z', '#78afa8', sea, 1));
      for (let j = 0; j < 3; j++) {
        at(-85 + j * 28, -48 + j * 12, 1, 0.28, () => art('M35 0Q6 35 -61 55Q4 67 35 0Z', '#489ba1', sea, 3));
      }
    });
    at(54, -22, 0.83, 0.2, () => iris(sea, salt, '#ffdb74', t + 1.5));
    shine(60, -23, 87, '#fac14942');
    for (let j = 0; j < 4; j++) {
      const q = sin(t * 1.15 + j);
      g.beginPath();
      g.moveTo(152, 28 + j * 4);
      g.bezierCurveTo(265, 120 + q * 38, -74, 165 - 71 * q, -121, 137 + q * 54);
      g.strokeStyle = j % 2 ? salt : sea;
      g.lineWidth = j % 2 ? 2 : 5;
      g.stroke();
    }
  });
}
export function trenches(rooms) {
  const t = state.time;
  for (let k = 0; k <= 3; k++) {
    const side = k % 2 ? -1 : 1;
    const gap = k === 0 ? rooms[0].x - 1240 : k === 3 ? rooms[2].x + 1300 : (rooms[k].x + rooms[k - 1].x) / 2;
    const x = gap + side * (-111 + 116 * sin(0.33 * t + k)),
      y = rooms[0].y - 243 + 65 * sin(0.7 * t + k);
    if (!view(gap, y, 992)) continue;
    at(x, y, 1, 0, () => {
      g.scale(side, 1);
      leviathan(t + k * 2);
      shine(0, 0, 525, '#11385542');
      for (let i = 0; i < 24; i++) {
        const q = (t * 0.095 + i * 0.235) % 1;
        circle(180 - i * 22 + 24 * sin(i + q * 5), 80 - q * 494, 2 + (i % 6), 3 + (i % 6), '#48898552', 0, '#94d4de7c', 1.4);
      }
    });
  }
}
