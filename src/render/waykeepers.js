// Articulated expedition keepers. The captain rides his own wake and the Hart tucks its legs for a vault.
import { ctx as g } from './canvas.js';
import { art, at, box, circle, dusk, fade, line, shine, sat, tau } from './battlePaint.js';
const { sin, cos, PI } = Math;
const sun = '#ffe6a0',
  brass = '#bc7c45',
  foam = '#9cfff3',
  ink = '#142137';

function wheel(t, wind) {
  at(0, -66, 1 + wind * 0.14, t * 0.24 + wind * 0.91, () => {
    for (let i = 0; i < 10; i++) {
      g.rotate(tau * 0.1);
      line(ink, 9, 0, 18, 0, 67);
      line(brass, 5, 0, 18, 0, 67);
      line(sun, 1, -1, 48, -1, 63);
      circle(0, 64, 4, 6, '#bc7e4a', 0, ink, 1.5);
    }
    for (const [radius, col, w] of [
      [52, ink, 13],
      [52, brass, 9],
      [52, '#454260', 5],
      [49, sun, 1],
      [55, sun, 1],
    ])
      circle(0, 0, radius, radius, null, 0, col, w);
    for (let i = 0; i < 10; i++) {
      g.rotate(tau * 0.1);
      art('M-4 52 0 46 4 52 0 58Z', foam, ink);
    }
  });
}
function captain(t, wind, hot) {
  const glow = hot ? '#ffaf64' : foam;
  for (let i = 0; i < 10; i++)
    at((i - 4.5) * 5, 0, 1, sin(t * 3 + i) * 0.3, () => {
      g.globalAlpha = 0.74;
      art('M-7 -44Q-24 -8 5 1Q-6 -21 7 -38Z', fade(0, -40, 0, 4, '#335374', '#39c5b5', '#b6f8df00'));
    });
  at(0, -2 + 4 * sin(t * 3.3) - wind * 10, 1, 0.05 * cos(t * 2.7), () => {
    wheel(t, wind);
    art(
      'M-24 -79Q-48 -52 -46 -22L-54 -16L-31 -19L-36 -7L-7 -22L5 -57Z',
      fade(-45, -78, 0, -3, '#223458', '#262940', '#157479'),
      dusk,
      3,
    );
    art(
      'M-23 -90Q-22 -64 -16 -54L-34 -15L-3 -27L14 -18L25 -25L34 -12Q22 -52 27 -88Z',
      fade(-20, -80, 32, -56, '#4e95a0', '#204971', '#17274c', '#406081'),
      dusk,
      3,
    );
    art('M-21 -86L-4 -47L6 -59L24 -87L13 -56L-3 -42L-18 -63Z', brass, ink);
    art('M-14 -43L-4 -35L13 -47L15 -58L-5 -46Z', '#b03440', ink);
    for (let j = 0; j < 4; j++) circle(-9 + j * 3, -64 + j * 7, 2, 2, sun);
    for (const side of [-1, 1]) {
      at(side * 25, -80, 1, side === 1 ? wind * -0.75 : 0.22 + wind * 0.55, () => {
        g.scale(side, 1);
        art('M-7 0Q1 36 25 41L32 24L17 17L11 0Z', fade(0, 0, 19, 37, '#4f7e91', '#173960'), dusk, 3);
        art('M5 31L21 15L30 21L17 39Z', brass, dusk);
        circle(29, 30, 9, 8, '#66bfbf', 0, ink, 2.6);
        art('M-13 1Q-3 -19 17 -6L22 5L10 9H-8Z', fade(0, -12, 0, 9, sun, brass, '#704143'), ink, 2.6);
        for (let j = 0; j < 5; j++) line('#edb76a', 3, j * 4, 7, j * 4 + 3, 14 + (j % 3));
        at(31, 31, 1, side === 1 ? -0.14 + sin(t) * 0.08 + wind * 0.58 : 0.09 * sin(3 * t) - 0.3, () => {
          if (side === 1) {
            line(dusk, 8, 0, -66, 0, 50);
            line(brass, 4, 0, -66, 0, 50);
            art(
              'M-4 -54Q-26 -57 -22 -81L-13 -72L-13 -65L-5 -61L-6 -85L0 -99L6 -85L5 -61L13 -65L13 -72L22 -81Q26 -57 4 -54L0 -45Z',
              fade(-22, -73, 22, -61, '#9b713d', sun, '#cd8447'),
              ink,
              2.3,
            );
            art('M0 -90L3 -71L0 -62L-3 -71Z', glow);
            shine(0, -70, 33 + wind * 33, glow + '76');
          } else {
            line(dusk, 3, -9, 14, 0, 0, 9, 14);
            art('M-13 14L0 8L13 14L10 35L0 40L-10 35Z', brass, ink);
            art('M-8 16H8L6 32L0 35L-6 32Z', glow);
            line(ink, 2, 0, 16, 0, 34);
            shine(0, 23, 37, glow + '84');
          }
        });
      });
    }
    at(0, -88, 1, 0.1 * sin(t * 2) + wind * 0.14, () => {
      art(
        'M-17 -12L-20 10L-16 21L-13 14L-6 27L-3 18L4 26L7 15L14 19L20 -13Z',
        fade(0, -10, 0, 27, '#193548', '#217d84', glow),
        ink,
        2,
      );
      art('M-14 -12Q-14 9 3 8L11 15L16 4L16 -15Z', '#163043', ink);
      for (const x of [-5, 10]) {
        circle(x, 0, 4, 2, glow, x > 0 ? -0.18 : 0.18);
        shine(x, 0, 17, glow + '99');
      }
      art('M-12 -16Q-62 -46 -48 -61Q-36 -31 -17 -43L-20 -35L-11 -37L0 -23Z', '#ee6957', ink);
      art(
        'M-40 -25Q-18 -11 -16 -29Q-5 -51 19 -29Q23 -11 41 -26Q38 -6 24 -5Q4 -11 -24 -4Q-36 -6 -40 -25Z',
        fade(0, -36, 0, -6, '#495977', '#172840', '#32496b'),
        dusk,
        3.2,
      );
      art('M-37 -20Q-11 -2 -4 -21Q16 -3 38 -22L28 -9L1 -12L-29 -7Z', brass);
      art('M4 -33L12 -19L4 -10L-4 -19Z', glow, ink);
    });
  });
}
function branch(t, hot) {
  const moss = hot ? '#e59045' : '#8eaf53';
  const limbs = [
    [0, 0, -17, -19, -37, -22, -58, -43, -61, -55],
    [-35, -21, -41, -42, -36, -61],
    [-15, -18, -21, -46, -12, -74],
    [-21, -46, -35, -64, -32, -81],
    [-12, -72, -16, -85],
    [0, 0, 5, -21, 0, -39, 8, -62],
    [2, -40, 17, -46, 26, -64],
    [-51, -35, -67, -34, -76, -42],
  ];
  for (const [i, p] of limbs.entries()) {
    const width = i < 3 ? 6 : 3;
    line('#543431', width + 3, ...p);
    line('#d49a55', width, ...p);
    line('#fbe4a0', width * 0.42, ...p);
    const x = p.at(-2),
      y = p.at(-1);
    at(x, y, 1, sin(t * 2 + i) * 0.32, () => {
      art('M0 0 Q-19 -1 -14 -17Q0 -14 0 0Z', moss, dusk);
      art('M0 0 Q-4 -14 10 -17Q14 -4 0 0Z', hot ? '#ffcb73' : '#c7eb77', dusk);
      for (let j = 0; j < 5; j++) {
        g.rotate(tau / 5);
        circle(0, 5, 3, 4, hot ? '#f88b76' : '#e994ad');
      }
      circle(0, 0, 3, 3, sun);
    });
  }
}
function leg(x, front, dark, swing, lift) {
  at(x, -47, 1, swing * 0.37 + (front ? -1 : 1) * lift * 0.37, () => {
    const coat = dark ? '#80634b' : '#dfbb82';
    const knee = front ? 2 : -13;
    line(dusk, 14, 0, -6, knee, 20);
    line(coat, 10, 0, -6, knee, 20);
    at(knee, 19, 1, -swing * 0.36 + lift * (front ? 1.65 : -1.04), () => {
      line(dusk, 10, 0, 0, 5, 20);
      line(coat, 6, 0, 0, 5, 20);
      art('M0 18H9L15 25L2 26Z', '#57414a', dusk);
      line(sun, 2, 1, 16, 8, 14);
    });
  });
}
function hart(t, wind, hot, jump) {
  const gait = sin(7 * t),
    pulse = sin(3 * t);
  leg(-22, false, true, gait, jump);
  leg(32, true, true, -gait, jump);
  at(0, -54 + pulse * 1.6, 1, -jump * 0.18, () => {
    at(-39, -7, 1, 0.38 * sin(t * 4), () => {
      art(
        'M5 1Q-25 -34 -38 -16L-31 -15L-48 -7L-26 -3L-31 4Q-21 9 5 1Z',
        fade(0, 0, -45, 0, '#7e5739', '#fbce88', '#fff3de'),
        dusk,
        2.2,
      );
    });
    art(
      'M-45 7Q-51 -20 -25 -23L29 -22L48 -3Q43 30 13 17Q-6 11 -33 19Z',
      fade(0, -23, 0, 17, '#ffeab3', '#d89a5a', '#805441'),
      dusk,
      3,
    );
    art('M-39 -12Q-27 -25 -3 -17Q11 -16 25 -20L14 -10L-11 -7L-21 -13Z', '#fff5d2');
    for (let j = 0; j < 9; j++) circle(-31 + j * 5, -2 + sin(j * 2) * 5, 1.7, 1.8, '#f7e8a2');
    at(24, -6, 1, wind * 0.38 - jump * 0.29, () => {
      art(
        'M-16 -4Q11 -25 8 -55L32 -42Q28 -13 41 6L33 3L37 17L28 15L28 27L21 22L12 31L-4 6Z',
        fade(4, -26, 29, -8, '#a97449', '#f6deaa', '#fff7df'),
        dusk,
        2.6,
      );
      at(19, -48, 1, 0.065 * pulse + wind * 0.16, () => {
        at(8, -7, 0.78, 0.82, () => branch(t, hot));
        at(-7, -11, 0.9, -0.21, () => branch(t + 0.4, hot));
        for (const s of [-1, 1]) at(s * 7, -8, 1, s * 0.8, () => art('M0 0Q-12 -12 0 -29Q10 -18 0 0Z', '#f5c488', dusk));
        art(
          'M-17 -9Q-1 -25 17 -9L18 4L33 14L31 23L15 22L-4 14L-15 17Z',
          fade(0, -20, 0, 20, '#bc7f45', '#ffdf9c', '#fbf1d0'),
          dusk,
          2.4,
        );
        art('M-14 -11Q-6 4 5 8L-6 9L-14 16L-9 5Z', '#976445');
        art('M2 -8L10 -1L3 5L-6 -1Z', '#503632');
        circle(4, 0, 4, 2, hot ? '#ff7267' : '#a1ffcf', 0.15);
        circle(30, 16, 5, 4, dusk);
        art('M-6 -18L11 -16L6 -5L1 -10Z', sun, brass);
      });
      line('#61413a', 7, -8, -24, 11, -9, 28, -18);
      art('M-2 -7L10 -18L22 -7L10 13Z', brass, dusk);
      art('M3 -7L10 -13L17 -7L10 6Z', hot ? '#ff7756' : '#80fdbe');
      shine(10, -6, 19 + wind * 26, hot ? '#f8883cbb' : '#84ffbaa2');
    });
  });
  leg(-34, false, false, -gait, jump);
  leg(22, true, false, gait, jump);
}
export function refugeKeeper(e) {
  const t = e.anim,
    a = e.wind > 0 ? 1 - e.wind / e.windMax : 0;
  const loft = e.leap ? sat((a - 0.23) / 0.77) : 0;
  const x = e.x + (e.leap ? e.leap.x - e.x : 0) * loft,
    y = e.y + (e.leap ? e.leap.y - e.y : 0) * loft;
  const jump = sin(loft * PI),
    hot = e.hp < e.max * 0.46;
  at(x, y, 1, 0, () => {
    g.lineCap = g.lineJoin = 'round';
    circle(0, 0, 52 - jump * 12, 14, '#060e1cb3');
    g.scale(cos(e.face) < 0 ? -1 : 1, 1);
    g.translate(0, -jump * 118);
    if (e.site === 'beacon') captain(t, a, hot);
    else hart(t, a, hot, jump);
    if (e.hit > 0) shine(0, -62, 77, '#ffdda855');
  });
}
