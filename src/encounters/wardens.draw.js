// Articulated Covenant creatures. Hinged carapace, folding glass wings and the Elderheart's three antler crowns.
import { ctx as g } from '../render/canvas.js';
import { oval } from '../render/horses.js';
import { label } from '../render/war.js';
import { state } from '../core/state.js';
import { ink, tau, place, pair, shape, plate, trace, rim, lens, light } from './ornament.draw.js';
import { drawSovereign } from '../render/sovereigns.js';
import { monsterPose } from '../render/colossi.js';
import { countdown } from '../render/choreography.js';
import { nearestAlive } from '../core/party.js';
import { dungeonRooms } from './dungeon.js';

const bark = '#64372d',
  rust = '#b2602f',
  warm = '#ffcf76',
  teal = '#a4ffe3',
  pale = '#fff4c1';
function thorn(e, t, charge, flash, m) {
  const sap = e.phase === 3 ? '#ff875b' : '#baff73';
  // Kelp fingers move independently of the bark forelegs.
  for (let j = 0; j < 7; j++) {
    const a = (j - 3) * 0.39 + Math.sin(t * 2.3 + j) * 0.044;
    place(0, -62, a, 1, 0.88 + Math.cos(j * 3) * 0.09 + charge * 0.12);
    plate('#264633', -13, -43, -28, -83, -11, -137, 6, -116, 23, -72, 12, -44);
    shape('#73a742', -19, -86, -11, -132, 4, -116, 12, -88, 3, -69);
    trace('#d2ef61', 2, -10, -118, -4, -93, -5, -64);
    g.restore();
  }
  pair((s) => {
    for (let k = 0; k < 2; k++) {
      const q = (k ? -1 : 1) * s * m.step,
        u = 67 + k * 14,
        v = -31 - k * 27;
      place(u + q * 8, v - 11 * Math.max(0, s * (k ? -1 : 1) * m.lift), q * 0.18);
      plate('#4d2c29', -40, 8, 2, -24, 33, -11, 43, 13, 38, 30, 53, 55, 8, 47, 7, 19);
      shape('#b56939', 4, -19, 27, -10, 37, 15, 18, 9, 5, 16);
      plate('#96aa43', -21, -11, -9, -30, 22, -17, 41, 1, 4, -3);
      trace(warm, 2, -5, -24, 13, -18, 25, -10);
      for (let j = 0; j < 3; j++) plate('#daae73', 13 + j * 10, 41, 23 + j * 10, 44, 17 + j * 10, 58 + q * 3);
      g.restore();
    }
    place(53, -56, -0.28 - charge * 0.4 + m.strike * 0.95 + Math.sin(t * 2 + s) * 0.14);
    trace(ink, 22, 0, 0, 38, -55, 78, -54);
    trace(rust, 15, 0, 0, 38, -55, 78, -54);
    plate('#45713b', 37, -48, 45, -78, 113, -97, 90, -68, 68, -41);
    plate('#942f2d', 66, -52, 111, -73, 90, -39, 74, -40);
    plate(warm, 88, -68, 98, -71, 85, -57);
    plate(warm, 76, -61, 85, -63, 75, -52);
    g.restore();
  });
  oval(0, -73, 82, 65, ink);
  oval(0, -72, 78, 61, '#5f3a28');
  const gap = 8 + charge * 19 - m.strike * 4 + Math.sin(t * 3) * 3;
  oval(0, -53, 62, 31 + gap, '#320e1b');
  oval(0, -41, 48, 18 + gap * 0.4, '#9e312c');
  for (const d of [-1, 1]) {
    place(0, -54 + d * gap, 0, 1, d);
    plate(flash || bark, -66, 2, -24, 18, 17, 14, 62, 0, 54, 29, 13, 42, -27, 40, -65, 24);
    trace(rust, 6, -50, 19, -25, 32, 7, 31, 45, 23);
    for (let j = -3; j <= 3; j++) {
      const u = j * 15,
        v = 13 - Math.abs(j) * 3;
      plate(pale, u - 6, v, u + 7, v + 1, u + 2, v - 12 - (j % 2 ? 12 : 0));
    }
    g.restore();
  }
  pair(() => {
    plate('#567932', 0, -89, 41, -127, 70, -115, 66, -83, 24, -74);
    shape('#94bf43', 40, -124, 68, -114, 24, -87, 12, -90);
    plate(ink, 13, -81, 57, -99, 48, -79, 32, -71);
    trace(sap, 6, 19, -81, 48, -92, 39, -81);
    light(35, -86, 24, sap, 0.6);
  });
  lens(0, -112, 17, 24, sap);
  light(0, -112, 64, sap, 0.24 + charge * 0.58);
}
function tempest(e, t, charge, flash, m) {
  const c = e.phase === 3 ? '#d1a1ff' : '#6bfcff',
    lightning = e.phase === 1 ? 3 : 5;
  place(0, -84 + Math.sin(t * 3) * 9 - charge * 11);
  for (let n = 0; n < 2; n++) {
    const a = t * (n ? 1 : -1) * 0.86;
    rim('#9dece37a', 2, 0, 13, 126 - n * 27, 77 - n * 12, 0.24 + n * 0.6, a, a + 4.5);
    const z = 126 - n * 27;
    lens(z * Math.cos(a), 13 + (77 - n * 12) * Math.sin(a), 5, 9, c);
  }
  pair((s) => {
    const beat = Math.sin(t * 5 + s * 0.1);
    for (let j = 0; j < 3; j++) {
      place(0, -7, 0.51 * j - 0.75 + beat * (0.14 + j * 0.021) - charge * 0.3 + m.strike * (0.78 - j * 0.13));
      const h = 165 - j * 34;
      plate('#20294e', 12, -3, h * 0.46, -34, h, -23, h - 39, 9, 64, 21);
      shape('#3579ad', 24, -6, h * 0.46, -29, h - 5, -22, h - 43, 2, 68, 12);
      trace('#9ff4f2', 3, 35, -9, h * 0.45, -24, h - 12, -21);
      plate('#2493ad', 28, -3, 68, 13, h - 37, 4, h - 63, 31, 53, 29);
      lens(h * 0.63, -11, 14, 8, c);
      if (charge > 0.35 || j === 0) {
        trace(c, 2, h - 17, -21, h - 32, -45 + beat * 14, h - 45, -32, h * 0.43, -40);
      }
      g.restore();
    }
    place(13, 4, Math.sin(t * 3 + s) * 0.1);
    trace('#1c2541', 12, 0, 0, 37, 34, 51, 19, 63, 5);
    trace('#73ddeb', 5, 0, 0, 37, 34, 51, 19, 63, 5);
    lens(63, 3, 7, 14, pale);
    g.restore();
  });
  for (let j = 4; j >= 0; j--) lens(14 * Math.sin(t * 3 - j * 0.88), 16 + j * 17, 17 - j * 2, 17, j % 2 ? '#4662a1' : c);
  plate(flash || '#26416c', -39, -37, 0, -81, 39, -37, 21, 9, 0, 33, -21, 9);
  pair(() => {
    plate('#608dd7', 3, -46, 29, -69, 63, -88, 44, -48, 21, -27, 1, -12);
    trace('#dbeffb', 3, 10, -44, 28, -63, 51, -79);
    plate(ink, 3, -35, 31, -49, 20, -24, 6, -23);
    trace(pale, 4, 8, -32, 23, -40, 18, -31);
  });
  lens(0, -4, 14, 24, c);
  light(0, -4, 68, c, 0.4 + charge * 0.5);
  for (let j = 0; j < lightning; j++) {
    place(0, 0, (j * tau) / lightning + t * 0.8);
    lens(0, -100 - charge * 28, 6, 16, c);
    g.restore();
  }
  g.restore();
}
function hart(e, t, charge, flash, m) {
  const c = ['', '#baff99', '#84eeff', '#ffac61'][e.phase] || teal;
  // The rack unfurls a little farther on each change of season.
  place(0, -91 + Math.sin(t * 2.4) * 4 - charge * 8);
  rim('#473133', 13, 0, -31, 86);
  rim(warm, 3, 0, -31, 89);
  rim('#e49e53', 2, 0, -31, 81);
  for (let j = 0; j < 19; j++) {
    place(0, -31, (j * tau) / 19 + t * 0.18);
    lens(0, -90, 4, 9, c);
    g.restore();
  }
  pair((s) => {
    const foot = -13 * Math.max(0, s * m.lift) - 5 * charge + 4 * m.strike;
    plate('#422738', 4, -19, 40, -37, 59, 13, 73, 53 + foot, 38, 75, 11, 28);
    trace('#cb8340', 6, 48, 10, 59, 40 + foot, 43, 61);
    plate(bark, 12, 24, 53, 21, 36, 51 + foot, 27, 83 + foot, 7, 84 + foot, 9, 54);
    plate('#222138', 7, 75 + foot, 29, 70 + foot, 36, 94 + foot, 12, 93 + foot);
    trace(warm, 4, 11, 74 + foot, 24, 69 + foot);
    // A pair of scythe-blades sweeping outward at casting time.
    place(45, -6, -0.18 + Math.sin(t * 3 + s) * 0.09 - charge * 0.9 + m.strike * 0.64);
    trace(ink, 25, 0, -1, 25, 28, 51, 14);
    trace(bark, 17, 0, -1, 25, 28, 51, 14);
    plate('#417454', -28, -21, 7, -37, 45, -26, 30, -2, 3, 11, -19, 0);
    plate('#809840', -13, -28, 36, -56, 13, -25, 0, -14);
    lens(16, -12, 8, 13, c);
    plate('#fff2bc', 42, 21, 51, 0, 79, -20, 93, -69, 98, -29, 89, 8, 73, 25);
    shape('#df9c3e', 53, 19, 84, 0, 94, -32, 87, 8, 70, 23);
    lens(51, 14, 8, 17, c);
    g.restore();
  });
  plate(flash || '#9b5735', -35, -40, 35, -40, 40, 12, 0, 50, -40, 12);
  pair(() => {
    plate('#274d42', 1, -7, 42, -28, 39, 4, 3, 34);
    trace(warm, 4, 0, 29, 31, 3, 36, -19);
    place(18, -58, charge * 0.13 - m.strike * 0.17);
    for (const [w, col] of [
      [14, ink],
      [10, '#c18245'],
      [4, pale],
    ]) {
      trace(col, w, 0, 0, 39, -1, 84, -38, 87, -81, 105, -100);
      trace(col, w * 0.64, 53, -13, 57, -65, 39, -90, 39, -111);
      trace(col, w * 0.58, 79, -35, 106, -35, 129, -64);
      trace(col, w * 0.48, 87, -57, 64, -89, 72, -130);
    }
    for (let j = 0; j < 3; j++) {
      const u = [72, 104, 129][j],
        v = [-129, -98, -65][j];
      lens(u, v, 6, 12, c);
      light(u, v, 19, c, 0.64);
    }
    g.restore();
  });
  plate('#dfb273', -43, -67, -26, -91, 26, -91, 42, -64, 17, -35, 6, -7, -6, -7, -17, -35);
  pair(() => {
    shape('#fff4c7', 1, -82, 25, -82, 10, -62, 2, -27);
    plate(ink, 8, -48, 29, -65, 27, -49, 11, -39);
    trace(c, 4, 13, -48, 23, -54);
  });
  lens(0, -85, 10, 23, warm);
  lens(0, 19, 14, 19, c);
  light(0, 19, 54, c, 0.5 + charge * 0.47);
  g.restore();
}
function guardian(e, t, c, m) {
  const q = m.step;
  const wash = e.hit > 0 ? '#ffffff' : c;
  if (e.variant === 1) {
    place(0, -29 + Math.sin(t * 4) * 5 - 9 * m.wind + 5 * m.strike);
    pair(() => {
      place(0, 0, Math.sin(t * 9) * (0.34 - m.wind * 0.19) - m.wind * 0.66 + m.strike * 0.9);
      plate('#426ca1', 5, -7, 36, -29, 46, -15, 31, 2, 8, 8);
      trace(c, 3, 13, -6, 34, -20);
      plate('#345475', 3, 0, 25, 7, 28, 25, 8, 15);
      g.restore();
    });
    lens(0, 0, 13, 23, wash);
    oval(0, -3, 7, 4, ink);
    light(0, -2, 24, c, m.wind * 0.9);
    oval(0, -3, 2 + 3 * m.wind, 2, pale);
    g.restore();
  } else if (e.variant === 2) {
    pair((s) => {
      const foot = [8 + s * q * 5, 3 - 6 * Math.max(0, m.lift * s)];
      trace(ink, 8, 8, -18, 13, -10, ...foot);
      trace('#af7546', 4, 8, -18, 13, -10, ...foot);
      lens(foot[0], foot[1], 4, 3, c);
    });
    oval(0, -22, 16, 19, '#433040');
    for (let j = -1; j <= 1; j++) {
      place(0, -26, j * (0.83 - 0.48 * m.wind + 0.65 * m.strike) + Math.sin(t * 2) * 0.15);
      plate('#966444', -15, -3, -17, -22, 0, -34, 16, -22, 13, -3);
      lens(0, -20, 4, 9, wash);
      light(0, -20, 18, c, m.wind * 0.8);
      g.restore();
    }
    pair(() => trace(wash, 3, 5, -14, 10, -18));
  } else {
    pair((s) => {
      trace(ink, 11, 6, -13, 11 + q * s * 8, 4 - 8 * Math.max(0, m.lift * s));
      place(7, -21, q * s * 0.32 - 0.72 * m.wind + 0.93 * m.strike);
      g.translate(-7, 21);
      plate('#426033', 6, -25, 21, -38, 31, -16, 26, -2, 8, -12);
      trace('#9aba4e', 2, 12, -24, 20, -20, 24, -10);
      g.restore();
    });
    plate('#6d4530', -17, -31, -22, -55, -6, -39, 3, -47, 13, -38, 20, -50, 18, -23, 0, -9);
    pair(() => trace(wash, 4, 3, -24, 11, -29));
  }
}
export function drawNatureMob(e) {
  const t = state.time + e.seed,
    room = dungeonRooms[e.wing],
    c = room.color;
  const hero = nearestAlive(e).avatar;
  const distance = Math.hypot(hero.x - e.x, hero.y - e.y);
  const left = countdown(e, 'attackIn');
  const canCast = e.dungeonBoss || distance < (e.variant === 1 ? 550 : e.variant === 2 ? 260 : 0);
  const m = monsterPose(e, canCast && left < 0.87 ? Math.max(0.001, left) : 0, 0.87);
  if (!e.dungeonBoss && !e.variant && distance < e.r + hero.r + 11) {
    m.wind = Math.max(0, 1 - hero.inv / 0.25);
    m.strike = Math.min(1, Math.max(0, (hero.inv - 0.4) / 0.25));
  }
  const bias = (hero.x - e.x) / Math.max(80, distance);
  const arrival = Math.min(1, 1 - (e.arrival || 0) / 1.2);
  place(e.x, e.y);
  oval(0, 8, e.r * 1.31, e.r * 0.48, '#08131e88');
  g.globalAlpha *= 0.42 + arrival * 0.58;
  g.translate(bias * (m.strike * 9 - m.wind * 4 - m.flinch * 3), -(1 - arrival) * 53 + 4 * m.strike - 2 * Math.abs(m.step));
  g.rotate(bias * (0.07 * m.strike - 0.04 * m.wind) + 0.025 * m.step - 0.045 * m.flinch);
  const id = e.dungeonBoss ? ['thornmaw', 'veyra', 'auralon'][e.wing] : ['sapwarden', 'stormseed', 'amberpod'][e.variant || 0];
  const scale = e.dungeonBoss ? [1.98, 2.09, 2.48][e.wing] : 1;
  const art = drawSovereign(g, e, id, {
    ...m,
    t,
    scale,
    phase: e.phase || 1,
    key: 1.23,
    face: -bias * 0.23 + Math.sin(t * 2) * 0.045,
    elev: e.dungeonBoss ? 0.285 : 0.34,
    ground: e.dungeonBoss ? 0.29 : 0.22,
  });
  if (!art) {
    if (e.dungeonBoss) [thorn, tempest, hart][e.wing](e, t, m.wind, e.hit > 0 ? '#fff' : null, m);
    else guardian(e, t, c, m);
  } else if (e.dungeonBoss) {
    const z = [90, 122, 115][e.wing];
    for (let i = 0; i < 9; i++) {
      const a = t + (tau * i) / 9,
        rad = e.r + 6 + 18 * m.wind,
        d = Math.sin(1.4 * t + i);
      g.globalAlpha = arrival * (0.4 + 0.4 * d);
      oval(rad * Math.cos(a), -z - 41 * d, 2, 3, c);
    }
    g.globalAlpha = arrival;
    if (m.wind > 0.12) light(0, -z, 53, c, m.wind * 0.28);
  }
  g.restore();
  const y = e.y - (e.dungeonBoss ? [225, 232, 303][e.wing] : 69);
  if (e.dungeonBoss) label(room.boss.toUpperCase(), e.x, y - 7, pale, 13);
  g.fillStyle = ink;
  g.fillRect(e.x - e.r, y, e.r * 2, 6);
  g.fillStyle = c;
  g.fillRect(e.x - e.r + 1, y + 1, (e.r * 2 - 2) * Math.max(0, e.hp / e.max), 4);
}
