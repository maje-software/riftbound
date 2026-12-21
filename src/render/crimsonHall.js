// The undercroft of Blackwake. Red canals run under the bronze-lipped dais, below the suspended choir.
import { ctx as g, cam, W, H } from './canvas.js';
import { at, art, box, circle, fade, line, shine, still, tau, view, seeded, plate, blaze } from './battlePaint.js';
import { state, player } from '../core/state.js';
import { court, crown, throne, bridgeEnd, servants, audience } from '../world/bloodCourt.js';
import { turnstones } from './turnstones.js';

const { sin, cos, PI } = Math,
  dark = '#100e1d',
  gold = '#ca8954',
  bone = '#ffe2a8',
  rose = '#f55066';
function radial(x, y, r, ...colors) {
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((col, i) => fill.addColorStop(i / (colors.length - 1), col));
  return fill;
}
function jewel(x, y, s = 1) {
  at(x, y, s, 0, () => {
    art(
      'M0 -24C-5 -13 -13 -4 -13 4A13 13 0 0 0 13 4Q13 -2 0 -24Z',
      fade(-8, -9, 9, 12, '#ffdb97', '#ed2f4e', '#530e2d'),
      bone,
      2,
    );
    art('M-8 3L0 -13L-4 3L-2 11Z', '#ffedbf');
  });
}
function lancet() {
  still('court-lancet', 254, 589, 568, () => {
    const stone = fade(-110, 0, 93, 0, '#151522', '#504052', '#232033', '#110e20', '#755068', '#191827');
    art('M-120 0V-346Q-114 -458 0 -558Q114 -458 120 -346V0Z', stone, '#070916', 6);
    for (let j = 0; j < 3; j++)
      at(0, -92, 1 - j * 0.069, 0, () => {
        art(
          'M-97 39V-230Q-95 -343 0 -432Q95 -343 97 -230V39Z',
          j === 2 ? fade(0, -432, 0, 80, '#290f30', '#ba2040', '#ff7647', '#7f0824', '#301128') : dark,
          j === 1 ? bone : gold,
          2.4,
        );
      });
    for (let i = -2; i <= 2; i++)
      at(i * 31, -76, 1, 0, () => {
        box(-3, -244, 6, 249, '#351430');
        art('M-15 -224V-283Q-11 -299 0 -312Q11 -299 15 -283V-224', null, '#271127', 5);
        for (let j = 0; j < 3; j++) at(0, -35 - j * 86, 1, 0, () => art('M0 -43L15 0L0 43L-15 0Z', null, '#540d29', 2));
      });
    at(0, -403, 1, 0, () => {
      circle(0, 0, 54, 54, '#3e1129', 0, dark, 6);
      for (let i = 0; i < 8; i++) {
        g.rotate(PI / 4);
        art('M0 -51Q-23 -28 0 -13Q23 -28 0 -51Z', '#ed3548', gold, 2);
      }
      jewel(0, 0, 1.16);
    });
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art('M77 -21L90 -374L106 -442L119 -339L110 -39Z', stone, dark, 3);
      line(gold, 2, 92, -29, 101, -356, 106, -431);
      for (let k = 0; k < 4; k++) box(82, -62 - 78 * k, 38, 7, gold);
      g.restore();
    }
    art('M-121 -69H121L111 -46H-111Z', stone, gold);
    art('M-100 -46H100L70 -14L0 2L-70 -14Z', dark, '#513644', 3);
  });
}
function spire() {
  still('court-spire', 161, 415, 386, () => {
    const metal = fade(-60, 0, 61, 0, dark, '#494253', '#211f34', dark, '#654559', dark);
    art('M-69 0L-42 -89V-268L-59 -314L-34 -292L0 -380L34 -292L59 -314L42 -268V-89L69 0Z', metal, dark, 5);
    art('M-22 -300L0 -374L27 -286L2 -302Z', gold, dark, 3);
    art('M-20 -233L0 -282L19 -233V-77L0 -50L-20 -77Z', '#170d20', gold, 2);
    art('M0 -252L6 -220L0 -105L-6 -220Z', '#f15754');
    for (const y of [-274, -70, -32, -8]) {
      box(-50, y - 7, 100, 11, dark);
      box(-52, y - 9, 104, 3, gold);
    }
    jewel(0, -70);
  });
}
function hall() {
  const t = state.time;
  box(cam.x - 18, cam.y - 18, W + 36, H + 36, '#140b1c');
  g.save();
  g.translate(court.x, court.y);
  const x = cam.x - court.x,
    y = cam.y - court.y;
  box(x - 16, y - 16, W + 32, H + 32, radial(0, 30, 1550, '#440f20', '#9b142d', '#370f23', '#1a0f21', '#0b0b19'));
  for (let j = -12; j <= 12; j++) {
    const u = j * 244,
      v = -566 + Math.min(810, j * j * 39);
    if (!view(u + court.x, v + court.y - 240, 440)) continue;
    at(u, v, 1, 0, () => {
      lancet();
      shine(0, -207, 126, '#f941411e');
    });
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    for (let j = 0; j < 5; j++) {
      const u = 618 + j * 257;
      for (let k = 0; k < 3; k++) {
        const v = -193 + j * 80 + k * 556;
        if (!view(court.x + u * s, court.y + v, 540)) continue;
        at(u, v, 1, 0, () => {
          art('M-43 91L-38 -277L46 -273L54 99Z', fade(-44, 0, 51, 0, '#530d29', '#da143b', '#8b0b2b', '#ff5846', '#610b2f'));
          for (let i = 0; i < 14; i++) {
            const h = -236 + ((t * (165 + i * 4) + i * 351) % 314),
              w = sin(i * 34) * 35;
            line(i % 3 ? '#ff714d77' : '#ffdf9661', 1.5 + (i % 3), w, h - 38, w + 2 * sin(i + t * 2), h + 6);
          }
          for (let k = 0; k < 5; k++) {
            let a = (t * 0.58 + k * 0.2) % 1;
            circle(0, 87, 26 + a * 76, 9 + a * 30, null, 0, '#f9675669', 2 - a * 1.8);
          }
          shine(0, 79, 130, '#fe193ca9', 0.56);
          at(71, -28, 1, 0, spire);
        });
      }
    }
    g.restore();
  }
  for (let i = 0; i < 125; i++) {
    const a = i * 1.777,
      r = 580 + ((i * 1671) % 677);
    const u = cos(a) * r,
      v = sin(a) * r + ((i * 63 + t * 89) % 76) - 54;
    if (view(court.x + u, court.y + v, 50))
      circle(u, v, 1 + (i % 3), 2 + (i % 6), i % 4 ? '#f6454b88' : '#ffc18996', 0.26 * sin(a));
  }
  g.restore();
}
function dais() {
  still('court-dais', 1130, 1268, 560, () => {
    const r = court.r;
    circle(0, 125, r, r, '#160d1f', 0, dark, 5);
    for (let i = 0; i < 48; i++) {
      const a = (i * PI) / 48,
        u = cos(a) * r,
        v = sin(a) * r,
        x = cos(a + PI / 48) * r,
        y = sin(a + PI / 48) * r;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(x, y);
      g.lineTo(x, y + 110);
      g.lineTo((u + x) / 2, (v + y) / 2 + 120);
      g.lineTo(u, v + 110);
      g.closePath();
      g.fillStyle = fade(0, v, 0, v + 123, '#160e1b', '#302032', '#671630', '#220b22');
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = 3;
      g.stroke();
      if (i % 3 === 1) line('#bd5949', 2, u, v + 14, u, v + 97);
    }
    circle(0, 0, r, r, '#201420', 0, dark, 7);
    const rnd = seeded(73821);
    const tones = ['#2c2131', '#251d2e', '#2d2234', '#251c2b', '#302434', '#281f30'];
    for (let j = 0; j < 10; j++) {
      const n = 12 + 6 * j,
        inc = tau / n,
        inner = 58 + j * 45;
      for (let k = 0; k < n; k++) {
        const a = (k + (j % 2) / 2) * inc;
        g.beginPath();
        g.arc(0, 0, inner + 45, a, a + inc);
        g.arc(0, 0, inner, a + inc, a, true);
        g.closePath();
        g.fillStyle = tones[Math.floor(rnd() * tones.length)];
        g.strokeStyle = '#100f1ca6';
        g.lineWidth = 1.2;
        g.fill();
        g.stroke();
      }
    }
    circle(0, 0, 520, 520, radial(-30, -90, 615, '#8d344745', '#21142a05', '#0e0c2068'));
    for (let i = 0; i < 12; i++) {
      g.rotate(tau / 12);
      art('M0 -485L42 -355L15 -307L0 -137L-15 -307L-42 -355Z', '#160f2082', '#865d4e69', 2);
      art('M0 -442L15 -354L0 -371L-15 -354Z', '#d19d6f44');
      art('M-34 -510L0 -458L34 -510L0 -484Z', '#9c5344', dark, 1.5);
      art('M-21 -509L0 -467L21 -509L0 -489Z', '#f1c38c');
      at(0, -524, 0.86, PI, () => jewel(0, 0));
    }
    for (const [w, c] of [
      [548, '#ffc181'],
      [542, dark],
      [536, '#b26550'],
      [512, gold],
      [506, '#110e1e'],
      [139, '#a56e54'],
      [132, '#69463f'],
    ])
      circle(0, 0, w, w, null, 0, c, w > 519 ? 4 : 2);
    for (let j = 0; j < 60; j++) {
      g.rotate(tau / 60);
      if (j % 5) line('#a36e57', 2, 0, -535, 0, -518);
    }
    circle(0, 0, 60, 60, '#180f22', 0, gold, 2);
    jewel(0, 2, 2);
  });
}
function throneArt() {
  still('heartseat', 408, 399, 346, () => {
    for (let i = 2; i >= 0; i--) {
      const r = 116 + 29 * i;
      circle(0, i * 14, r, 24, '#1c1225', 0, dark, 5);
      circle(0, i * 14 - 6, r, 24, fade(0, -24, 0, 40, '#3a2432', '#5e2633', '#1e1626'), 0, gold, 2);
    }
    for (let i = -4; i <= 4; i++)
      at(0, -10, 1, i * 0.133, () => {
        const h = 318 - Math.abs(i) * 17;
        g.scale(1, h / 318);
        art(
          'M0 0L-13 -241L-20 -248L0 -318L20 -248L13 -241L9 0Z',
          fade(-16, 0, 16, 0, '#120e21', '#493348', '#151025'),
          gold,
          1.4,
        );
        art('M0 -314L4 -254L0 -264L-4 -254Z', bone);
      });
    art('M-94 -10L-79 -144L-102 -190L-58 -174L0 -247L58 -174L102 -190L79 -144L94 -10Z', '#312033', gold, 4);
    art('M-57 -32L-54 -146L0 -205L54 -146L57 -32Z', fade(-60, 0, 60, 0, '#58132a', '#aa2a42', '#4e0f29'), bone, 2);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      art('M60 -9V-84L109 -99L88 -72L94 -8Z', '#25192e', gold, 3);
      jewel(78, -54, 0.82);
      g.restore();
    }
    art('M-55 -45H55L71 -11H-71Z', '#7f142d', gold);
    jewel(0, -212, 1.77);
  });
}
export function drawHall(home) {
  hall();
  const { x, y } = court,
    t = state.time;
  const bridge = !audience() && crown.mode !== 'coronation';
  at(x, y, 1, 0, () => {
    dais();
    if (bridge) {
      circle(0, 907, 161, 161, '#261827', 0, gold, 5);
      box(-108, 484, 216, 455, '#392133');
      for (let j = 0; j < 17; j++) {
        const h = 486 + j * 26;
        line(dark, 3, -108, h, 108, h);
        line('#876458', 1, -108, h + 4, 108, h + 4);
      }
      box(-65, 468, 130, 466, '#671329');
      for (const i of [-1, 1]) {
        line(gold, 4, 59 * i, 468, 59 * i, 936);
        line(gold, 3, i * 103, 487, i * 103, 937);
      }
      circle(0, 946, 64, 64, '#1f1423', 0, gold, 3);
      jewel(0, 946, 1.42);
    }
    if (!bridge) {
      const f = 0.58 + 0.18 * sin(6 * t);
      g.globalAlpha = f;
      circle(0, 0, 547, 547, null, 0, '#ff4757', 6);
      g.globalAlpha = 1;
      for (let j = 0; j < 12; j++) {
        g.rotate(PI / 6);
        for (let i = 0; i < 6; i++) circle(14 * sin(j * 7 + i * 13), -558 - ((i * 17 + t * 39) % 52), 1.1, 3, '#ff8e71');
      }
    }
  });
  if (crown.ringAt != null) turnstones('hemon', court, 504, { at: crown.ringAt, phase: crown.phase, speed: 470 });
  at(throne.x, throne.y - 68, 1, 0, throneArt);
  for (const s of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const u = x + s * (211 + j * 213),
        v = y - 444 + 143 * j;
      at(u, v, 1, 0, () => {
        art('M-17 0L-9 -38L-27 -70L-18 -88H18L27 -70L9 -38L17 0Z', dark, gold, 2);
        blaze(0, -78, 1, j);
      });
    }
  if (bridge) {
    plate('BLACKWAKE HOLD', bridgeEnd.x, bridgeEnd.y + 85, bone);
    if (home) {
      plate('THRONE OF BLACKWAKE', throne.x, throne.y - 10, bone);
      servants.forEach((n, j) => attendant(n, j, t));
    } else
      at(x, y, 1, 0, () => {
        shine(0, -46, 113, '#ee244679');
        art(
          'M-22 0L-4 -11L-5 -33Q-27 -34 -32 -71L0 -62L32 -71Q27 -34 5 -33L4 -11L22 0Z',
          fade(-32, 0, 32, 0, gold, bone, '#5a363b', gold),
          dark,
          3,
        );
        circle(0, -65, 29, 8, '#da1846', 0, bone, 2);
        jewel(0, -95 + 4 * sin(t * 3));
        plate('THE KING’S CHALICE', 0, -138, bone);
      });
  }
}
function attendant(n, j, t) {
  at(n.x, n.y, 1, 0, () => {
    const bow = Math.max(0, 1 - Math.hypot(n.x - player.x, n.y - player.y) / 130);
    circle(0, 0, 29, 8, '#0c0b18ae');
    art('M-12 -43L-26 -4L-7 0L0 -9L8 0L26 -4L12 -43Z', fade(-25, 0, 24, 0, '#23152d', '#ac1b3b', '#32152d'), dark, 3);
    at(0, 6 * bow, 1, -0.17 * bow, () => {
      art('M-21 -40L-14 -63L0 -79L14 -63L21 -40L0 -29Z', j === 0 ? '#902640' : j === 1 ? '#2c3249' : '#542451', dark, 3);
      art('M-11 -57L0 -51L11 -57L8 -42L0 -34L-8 -42Z', '#171229', gold);
      for (const s of [-1, 1]) {
        circle(5 * s, -48, 2, 2, bone);
        line(gold, 2, s * 15, -39, s * 8, -22, s * 6, -12);
      }
      line(dark, 8, -18, -36, -9, -26, 11, -27, 19, -37);
      line(gold, 2, -16, -35, -9, -28, 9, -28, 17, -35);
      if (j === 0) jewel(0, -31, 0.54);
      if (j === 1) art('M-14 -37H8L12 -27L2 -22L-13 -24Z', gold, dark, 2);
      if (j === 2) {
        circle(0, -32, 10, 10, dark, 0, gold, 2);
        circle(0, -32, 5, 6, rose);
      }
    });
    plate(n.name.toUpperCase(), 0, -94 + 2 * sin(t + j), bone);
  });
}
