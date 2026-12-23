// The blade hall, library and chapel use a single cached masonry layer. The braziers, relics and stairs live above it.
import { ctx as g, cam, W, H, stillCanvas, onSurface, inView } from './canvas.js';
import { at, art, box, circle, fade, line, shine, plate, blaze } from './battlePaint.js';
import { state } from '../core/state.js';
import { stairOpen, crown, ALERT_LINE } from '../world/bloodCourt.js';
import { prettyKey } from '../ui/bindings.js';
import { lancet } from './crimsonHall.js';
import { seeded } from '../core/math.js';
const ink = '#100e1b',
  brass = '#bf8054',
  wax = '#ffdb95',
  red = '#ed3356',
  sides = [-1, 1];
const { sin, PI } = Math;
const schemes = [
  { stone: ['#362532', '#46313f', '#3b2a38', '#402b39'], inlay: '#b27751', ground: '#802337', cloth: '#a9233c', glow: '#ff8637' },
  { stone: ['#26243a', '#312c46', '#282a41', '#2f2b3c'], inlay: '#b98b68', ground: '#472757', cloth: '#65295f', glow: '#ed8cff' },
  { stone: ['#452031', '#461c2b', '#451e29', '#382032'], inlay: '#d18559', ground: '#771331', cloth: '#b2173e', glow: '#ff3152' },
];
function diamond(x, y, s, col) {
  at(x, y, s, 0, () => {
    art('M0 -18L11 0L0 18L-11 0Z', ink, brass, 2);
    art('M0 -10L6 0L0 11L-5 0Z', col);
    art('M0 -10V1L-5 0Z', wax);
  });
}
function sword() {
  art('M0 108L-12 75L-10 -49H10L12 75Z', fade(-12, 0, 12, 0, '#342338', '#f6e5b4', '#897378', '#241c30'), ink, 3);
  line('#693f4e', 2, 0, 92, 0, -45);
  art('M-6 -48L-5 -99L6 -99L7 -48Z', '#472238', brass, 3);
  for (let j = 0; j < 4; j++) line('#d69c66', 2, -5, -91 + j * 10, 5, -87 + j * 10);
  art('M-49 -68L-14 -57L0 -64L14 -57L49 -68L32 -41L0 -38L-32 -41Z', brass, ink, 3);
  diamond(0, -49, 1.06, red);
  diamond(0, -103, 0.73, wax);
}
function codex() {
  for (const side of sides) {
    g.save();
    g.scale(side, 1);
    art('M0 -27Q25 -49 63 -36L75 45Q44 36 0 52Z', '#441333', brass, 4);
    art('M1 -24Q26 -43 57 -39L67 33Q36 26 2 44Z', fade(0, 0, 58, -6, '#86545a', '#ecc48c', '#ffedb9', '#c49367'), ink, 2);
    for (let i = 0; i < 7; i++)
      line(i ? '#854550' : '#a4162b', i ? 1.9 : 4, 10, i * 8 - 15, 29, i * 8 - 24, i % 3 ? 57 : 44, i * 8 - 25);
    g.restore();
  }
  art('M-4 -19L6 -20L6 70L0 60L-5 68Z', '#ac2034', brass);
  diamond(0, 7, 0.74, red);
}
function heart(pulse) {
  at(0, 0, 1 + pulse * 0.085, 0, () => {
    shine(0, 0, 129, '#fb1449a8');
    art('M-29 -21Q-30 -67 -5 -69V-95L13 -91L12 -64L25 -67L34 -95L49 -86L41 -49L61 -62L68 -44L39 -21Z', '#a81435', ink, 4);
    art(
      'M-44 10Q-71 -46 -28 -55Q-10 -56 3 -35Q41 -67 60 -28C72 7 40 42 18 72Q-21 59 -44 10Z',
      fade(-38, -59, 46, 45, '#ffb984', '#e62346', '#9c072e', '#530c29', '#d31840'),
      ink,
      4,
    );
    art('M-23 -56Q-5 -77 11 -54L39 -40Q-6 -41 -5 -16Q-14 -8 -25 -22L-47 -25L-48 -41Z', '#db1d42', '#741431', 3);
    art('M-9 -22Q25 -21 17 10T21 63M18 11Q39 0 54 -24M15 28L-13 11L-41 10M-10 13L-17 -7', null, '#ff8d77', 3);
    art('M-40 -10Q-37 11 -13 27Q-42 16 -43 -6Z', '#ffdb999c');
    line(brass, 4, -48, -1, -8, 17, 32, 14, 57, -3);
    diamond(3, 14, 0.93, red);
  });
}
function tileField(room, p) {
  const w = room.width,
    h = room.height,
    rnd = seeded(571 + room.index);
  box(-w, -h, 2 * w, 2 * h, ink);
  g.save();
  g.beginPath();
  g.rect(-w, -h, w * 2, h * 2);
  g.clip();
  if (room.index === 1) g.rotate(PI / 4);
  const tile = room.index === 0 ? 96 : room.index === 1 ? 80 : 116;
  for (let i = -14; i <= 14; i++)
    for (let j = -14; j <= 14; j++) {
      const x = i * tile,
        y = j * tile;
      box(x + 1, y + 1, tile - 2, tile - 2, p.stone[Math.floor(rnd() * 4)]);
      line('#ffdbba18', 2, x + 3, y + tile - 4, x + 3, y + 3, x + tile - 4, y + 3);
      if (i % 2 === 0 && j % 2 === 0) at(x, y, 0.65, 0, () => art('M0 -13L13 0L0 13L-13 0Z', '#281d32', '#886251', 2));
      if (rnd() < 0.2) line('#1a15284d', 2, x + 12, y, x + 20, y + 15, x + 19, y + 27, x + 36, y + 47);
    }
  g.restore();
  // Long carpets draw the eye from the arrival landing to the sealed choir stair.
  const rug = room.index === 1 ? 154 : 112;
  box(-rug, -h, rug * 2, h * 2, fade(-rug, 0, rug, 0, '#261425', p.ground, p.ground, '#291426'));
  for (const s of sides) {
    for (const x of [rug - 3, rug - 11, rug - 28, w - 17, w - 26, w - 90]) {
      line(x > rug ? '#86524b' : p.inlay, x === rug - 3 ? 4 : 1.7, s * x, -h, s * x, h);
    }
    for (let i = -6; i <= 6; i++) diamond((rug - 20) * s, 78 * i, 0.53, p.inlay);
    for (let i = -2; i <= 2; i++) {
      const x = (w - 58) * s,
        y = i * 194;
      at(x, y, 0.78, 0, () => art('M0 -100L23 -12L0 88L-23 -12Z', '#191224', brass, 1.5));
      diamond(x, y, 0.93, p.glow);
    }
    for (const y of [-h, h]) {
      line(brass, 4, 130 * s, y * 0.95, (w - 188) * s, y * 0.95, (w - 109) * s, y * 0.81, (w - 109) * s, y * 0.54);
      line(p.inlay, 2, 140 * s, y * 0.93, (w - 198) * s, y * 0.93, (w - 127) * s, y * 0.8, (w - 127) * s, y * 0.57);
    }
  }
  if (room.index === 0) {
    // Ruined sword mosaics in the flanking aisles.
    for (const s of sides)
      at(s * 455, 0, 1, 0, () => {
        g.globalAlpha *= 0.37;
        circle(0, 0, 150, 370, '#241928', 0, p.inlay, 3);
        circle(0, 0, 138, 359, null, 0, brass, 1.5);
        g.scale(1.58, 2.62);
        sword();
      });
  } else if (room.index === 1) {
    for (const s of sides)
      for (const v of sides)
        at(s * 508, v * 217, 1, PI / 4, () => {
          g.globalAlpha *= 0.5;
          for (let i = 0; i < 4; i++) {
            g.rotate(PI / 2);
            art(
              'M-68 -143L-42 -116L0 -136L42 -116L68 -143L146 -143L146 -69L110 -106L0 -70L-110 -106L-146 -69L-146 -143Z',
              '#30203e',
              '#95676d',
            );
          }
          circle(0, 0, 84, 84, null, 0, p.inlay, 3);
          for (let i = 0; i < 8; i++) {
            g.rotate(PI / 4);
            diamond(0, -83, 0.7, '#cc9ce8');
          }
          g.rotate(-PI / 4);
          codex();
        });
  } else {
    for (const s of sides) {
      g.save();
      g.scale(s, 1);
      const vein = 'M590 -520Q597 -333 399 -199Q293 -135 221 -45L232 57Q387 112 486 271Q587 390 534 521';
      for (const [w, col] of [
        [88, brass],
        [83, ink],
        [62, '#460926'],
        [50, '#8c1131'],
        [29, '#ad1136'],
        [8, '#e23445'],
      ])
        art(vein, null, col, w);
      for (let k = 0; k < 9; k++)
        at(527 - 262 * (1 - Math.abs(4 - k) / 4), k * 104 - 420, 1, k < 4 ? 0.7 : -0.7, () =>
          art('M-26 0L-10 12L26 0L-10 6Z', brass),
        );
      g.restore();
    }
  }
  at(0, 0, 1, 0, () => {
    g.globalAlpha = 0.71;
    const size = [223, 212, 243][room.index];
    circle(0, 0, size, size, '#251628', 0, p.inlay, 3);
    for (const r of [size - 8, size - 28, size - 40, size - 94]) circle(0, 0, r, r, null, 0, '#a16452', 2);
    for (let n = 0; n < 16; n++) {
      g.rotate(PI / 8);
      at(0, -size + 20, 0.6, 0, () => diamond(0, 0, 0.94, p.inlay));
      at(0, 0, (size - 34) / 179, 0, () => art('M-26 -160L0 -177L26 -160L0 -88Z', '#4e2536', '#805045', 1.8));
    }
    g.globalAlpha = 0.57;
    if (room.index === 0) for (const s of sides) at(0, 0, 1.05, s * 0.64, sword);
    if (room.index === 1) at(0, 0, 1.43, 0, codex);
    if (room.index === 2) at(0, 0, 1.15, 0, () => heart(0.2));
  });
  const top = fade(0, -h, 0, -h + 142, '#0d0719cb', '#130c2100');
  box(-w, -h, w * 2, 144, top);
}
// Cut stone, shelves of vellum and travelling chains occupy recessed bays beyond the playable wall.
function shelf(n) {
  const random = seeded(981 + n),
    colours = ['#833141', '#554373', '#985740', '#3b344d', '#416064', '#6c3234'];
  box(-116, -224, 232, 235, ink);
  for (let i = 0; i < 4; i++) {
    const y = -i * 53;
    for (let x = -100; x < 90;) {
      const w = 9 + Math.floor(random() * 9),
        h = 22 + random() * 21;
      box(x, y - h, w - 1, h, colours[Math.floor(random() * 6)]);
      for (const dy of [h - 4, h - 7, 6]) box(x + 2, y - dy, w - 4, 1, brass);
      if (random() < 0.45) box(x + 3, y - 17, w - 6, 5, '#d4a37a');
      x += w;
    }
    box(-113, y, 226, 11, fade(0, y, 0, y + 11, brass, '#612b32', ink));
  }
  for (const x of [-115, 104]) box(x, -224, 11, 236, fade(x, 0, x + 11, 0, ink, brass, '#532737'));
  art('M-124 -209V-231H-82L0 -276L82 -231H124V-209L0 -222Z', '#41243b', brass, 3);
  diamond(0, -238, 1.15, wax);
}
function banner(p) {
  art('M-63 -264H63V-48L0 18L-63 -48Z', fade(-66, 0, 66, 0, '#461633', p.cloth, '#401325', p.cloth, '#371129'), ink, 5);
  art('M-54 -263V-54L0 2L54 -54V-263', null, brass, 3);
  line(brass, 8, -83, -267, 83, -267);
  at(0, -128, 0.91, 0, sword);
}
function wall(room, p) {
  const w = room.width;
  box(-w - 82, -981, w * 2 + 164, 469, fade(0, -980, 0, -512, ink, '#302034', '#1d192a', '#553344'));
  const rnd = seeded(327);
  for (let j = 0; j < 12; j++)
    for (let i = -11; i <= 11; i++) {
      const u = i * 102 + (j % 2) * 51;
      if (Math.abs(u) < w + 10) box(u, -544 - j * 37, 100, 35, rnd() < 0.5 ? '#170f1f49' : '#69324c2c');
    }
  for (const s of sides) {
    const x = (w + 7) * s;
    for (let k = 0; k < 4; k++) line(k % 2 ? brass : ink, k % 2 ? 3 : 13, 133 * s, -520 - 12 * k, x, -520 - 12 * k);
    for (let j = 0; j < 3; j++) {
      const u = s * (266 + (j * (w - 328)) / 2.31);
      at(u, -534, 0.75, 0, () => {
        if (room.index === 1) shelf(j + 7 * s);
        else if (room.index === 2 || j === 1) lancet();
        else banner(p);
      });
    }
    g.save();
    g.scale(s, 1);
    g.translate(w, 0);
    box(0, -505, 153, 1057, fade(0, 0, 150, 0, '#392339', '#161324', '#34182a', '#100d1c'));
    for (let i = 0; i < 14; i++) {
      const y = -512 + i * 76;
      box(0, y, 37, 74, fade(0, 0, 38, 0, ink, '#765361', '#251a2d', '#160e20'));
      line('#926054', 2, 0, y, 33, y);
    }
    for (let j = -1; j <= 1; j++)
      at(77, j * 315 + 39, 1, 0, () => {
        if (room.index === 0) at(0, 67, 0.83, 0, () => banner(p));
        if (room.index === 1) at(52, 82, 0.89, 0, () => shelf(j + 15 * s));
        if (room.index === 2) at(61, 67, 0.91, 0, lancet);
      });
    for (const y of POSTS) {
      box(-12, y - 26, 141, 48, fade(0, y - 26, 0, y + 21, brass, '#6d4252', '#201227', ink));
      circle(26, y - 7, 24, 18, ink, 0, brass, 2);
    }
    g.restore();
  }
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    for (let x = 126; x < w + 60; x += 84) {
      box(x, 512, 83, 103, fade(0, 512, 0, 618, '#78525a', ink, '#291326', ink));
      line(brass, 2, x, 516, x + 83, 516);
      diamond(x + 41, 560, 1.2, red);
    }
    line(brass, 3, 132, 525, w + 17, 525);
    g.restore();
  }
  box(-125, 509, 250, 132, fade(0, 509, 0, 641, p.ground, '#100a1e00'));
}
function stairs(p) {
  // Top of the staircase is y=-649. The altar is deliberately clear of the stairs.
  at(0, -646, 1, 0, () => {
    art('M-143 0V-60Q-143 -158 0 -231Q143 -158 143 -60V0Z', fade(0, -175, 0, 0, ink, '#382039', ink), ink, 11);
    for (let j = 0; j < 4; j++)
      at(0, 0, 1 - j * 0.065, 0, () => art('M-143 0V-60Q-143 -158 0 -231Q143 -158 143 -60V0', null, j % 2 ? ink : brass, 6));
    for (let i = 0; i < 13; i++) {
      const y = i * 11;
      const w = 106 + i * 2;
      box(-w, y, 2 * w, 11, fade(0, y, 0, y + 11, '#987267', '#4e3745', '#23172b', ink));
      box(-57, y, 114, 11, fade(0, y, 0, y + 11, p.cloth, p.ground, '#36132b'));
      for (const s of sides) {
        box(s * 51, y, 3, 11, brass);
        box(s * (w - 5) - 4, y - 7, 10, 17, brass);
      }
    }
    diamond(0, -189, 1.2, p.glow);
  });
}
let layer;
function masonry(room, p) {
  if (layer?.room === room) return layer.img;
  const img = stillCanvas(2320, 1690);
  onSurface(img.getContext('2d'), () => {
    g.translate(1160, 1010);
    g.lineJoin = 'round';
    tileField(room, p);
    wall(room, p);
    stairs(p);
  });
  layer = { room, img };
  return img;
}
const POSTS = [-503, -178, 149, 490]; // how far below the middle of a room the four fires of a long wall stand
function brazier(x, y, k) {
  at(x, y, 1, 0, () => {
    art('M-35 -37H35L15 -8L25 9H-25L-15 -8Z', fade(-32, 0, 32, 0, ink, '#78424b', ink, '#b3764a'), ink, 3);
    line(brass, 4, -33, -33, 33, -33);
    blaze(0, -41, 1.12, k);
  });
}
function chainedHeart(x, y, t, s) {
  at(x, y, 0.91, 0, () => {
    for (const d of sides) {
      for (let i = 0; i < 10; i++) {
        at(d * (33 + i * 7), -27 - i * 16, 1, d * 0.43, () =>
          circle(0, 0, i % 2 ? 3 : 6, 13, null, 0, i % 2 ? '#7a4b47' : brass, 3.6),
        );
      }
    }
    heart(Math.pow((1 + sin(t * 6 + s * 0.61)) / 2, 5));
    for (let j = 0; j < 3; j++) {
      const u = (t * 0.6 + j * 0.333) % 1;
      circle(j * 5 + 3, 57 + u * u * 83, 2 + 3 * u, 6, '#ff274c');
      circle(6, 135, 7 + u * 26, 3 + u * 8, null, 0, '#ef37587a', 2 * (1 - u));
    }
  });
}
export function drawRoom(room) {
  const t = state.time,
    p = schemes[room.index],
    w = room.width,
    fire = (x, y, k) => inView(room.x + x, room.y + y - 60, 160) && brazier(x, y, k);
  box(cam.x - 40, cam.y - 40, W + 80, H + 80, '#100d1c');
  at(room.x, room.y, 1, 0, () => {
    g.drawImage(masonry(room, p), -1160, -1010);
    for (const s of sides) {
      for (const [k, y] of POSTS.entries()) {
        const x = (w + 25) * s;
        if (inView(room.x + x, room.y + y - 27, 220)) shine(x, y - 27, 220, p.glow + '4d');
        fire(x, y, k);
      }
      for (const x of [160, w - 130]) fire(x * s, -531, x);
      if (room.index === 1) {
        for (const j of [-1, 1])
          at((w + 82) * s, j * 285 - 21 + 9 * sin(t * 2 + s * j), 0.59, 0.15 * sin(t + s), () => {
            shine(0, 0, 134, '#d78bff99');
            codex();
          });
      } else if (room.index === 2) {
        chainedHeart(458 * s, -659, t, s);
        chainedHeart((w + 110) * s, 37, t, -s);
      }
      fire(s * 140, 551, s + 1);
    }
    const open = stairOpen(room);
    if (!open) {
      for (const s of sides) {
        line(ink, 12, 116 * s, -648, -113 * s, -520);
        for (let j = 0; j < 13; j++)
          at((111 - j * 18) * s, -644 + j * 10, 0.93, s * 1.06, () => circle(0, 0, 6, 14, null, 0, j % 2 ? brass : '#7c5251', 3));
      }
      shine(0, -572, 106, '#ff245986');
      diamond(0, -583, 2.41, red);
    } else {
      shine(0, -655, 188, '#67ffcf7e');
      for (let i = 0; i < 4; i++) {
        const k = (i * 0.25 + t * 0.52) % 1;
        at(0, -507 - k * 129, 0.85, 0, () => line('#bfffe6', 3, -26, 5, 0, -4, 26, 5));
      }
    }
    if (!crown.alert) {
      line('#ebbd6ac2', 2, -w + 16, ALERT_LINE, w - 16, ALERT_LINE);
      for (let j = -2; j <= 2; j++) diamond(176 * j, ALERT_LINE, 0.6, wax);
    }
    plate(open ? 'ASCEND · ' + prettyKey('e') : 'STAIR SEALED', 0, -696, open ? '#9bffdc' : wax);
    plate('BLACKWAKE HOLD', 0, 561, wax);
    for (let i = 0; i < 56; i++) {
      const x = sin(41.53 * i) * w + sin(t + i) * 9,
        y = 503 - ((i * 281 + t * (11 + (i % 16))) % 1058);
      circle(x, y, 1.2, 2.2, i % 3 ? '#ffd8ae56' : p.glow + '8e', -0.3);
    }
  });
}
