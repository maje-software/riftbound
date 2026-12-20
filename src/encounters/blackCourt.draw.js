// Six independently posed fighters for the Black Court. Each rig uses its own stance, silhouette and cast animation.
import { drawSovereign } from '../render/sovereigns.js';
import { ctx as g } from '../render/canvas.js';
import { glow, shade } from '../render/landscape.js';
import { state } from '../core/state.js';
import { arenaTypes, KNIGHT } from './nightTrial.js';

const ink = '#100f21',
  coal = '#2d273d',
  steel = '#54516d',
  glint = '#afc3d1',
  ivory = '#ffebbe',
  bone = '#b5876a',
  gold = '#ffba4f';

function draw(c, w, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  if (!w) {
    g.fillStyle = c;
    g.fill();
  } else {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
}
const p = (c, ...pts) => draw(c, 0, ...pts);
const l = draw;
function dot(c, x, y, r, h = r, angle = 0) {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, h, angle, 0, Math.PI * 2);
  g.fill();
}
function pose(x, y, rot, flip, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip, 1);
  fn();
  g.restore();
}

function jackal({ cycle, lean, blow, walk, shade, light }) {
  const jump = blow * 0.85,
    h = lean * 6 - jump * 10 - Math.abs(cycle) * 3;
  l(ink, 7, -12, -15 + h, -28, -22 + h, -35, -19 + cycle * 4, -42, -27 + cycle * 6);
  l('#72dfbd', 2, -22, -20 + h, -34, -19 + cycle * 4, -44, -31 + cycle * 6);
  for (const s of [-1, 1])
    for (const hock of [-1, 1]) {
      const x = hock * 12,
        a = cycle * s * hock,
        stride = walk * a * 9 + hock * jump * 9;
      const step = -1 - Math.max(0, a) * walk * 5 - jump * 7;
      const knee = x + (hock < 0 ? 5 : -2) + stride * 0.35;
      l(ink, 8, x, -17 + h, knee, -9 + h * 0.5, x + stride, step, x + stride + 4, step);
      l(s < 0 ? '#498477' : '#98dfb7', 3, knee, -10 + h * 0.5, x + stride, step, x + stride + 3, step);
    }
  pose(0, h, lean * 0.09, 1, () => {
    p(ink, -22, -16, -17, -25, -4, -22, 9, -33, 23, -30, 19, -9, 8, -7, -4, -13, -17, -8);
    p(shade, -20, -16, -16, -23, -3, -20, 13, -30, 19, -21, 12, -11, -6, -15);
    for (let i = 0; i < 4; i++) {
      const x = 8 - i * 6,
        y = -25 + i * 2;
      p(ink, x + 5, y, x - 7, y - 13, x - 3, y + 1);
      p(light, x + 2, y, x - 5, y - 10, x - 1, y);
      l(i ? ivory : bone, 2.6, x - 1, y, x - 3, y + 6, x, y + 10);
    }
    pose(17, -24, 0.12 + lean * 0.32 - blow * 0.48, 1, () => {
      p(ink, -2, -4, -6, -19, 4, -12, 8, -6, 18, -1, 17, 6, 8, 8, 1, 7, -6, 1);
      p(ivory, -4, -2, -4, -14, 2, -7, 7, -5, 15, 0, 13, 4, 5, 4, 1, 7);
      p(bone, 0, 0, 6, -3, 12, 0, 7, 4, 2, 3);
      p(ink, 0, -4, 8, -1, 2, 1);
      l(light, 2, 2, -2, 7, -1);
      p(ivory, 8, 3, 11, 3, 8, 10 + blow * 3);
      l(ink, 3, 1, 6, 11, 7 + blow * 5, 15, 6 + blow * 6);
      dot(ink, 16, 0, 3, 2);
    });
  });
}
function widow({ t, walk, lean, blow, light, shade }) {
  const y = -25 + Math.sin(t * 3) * 2 - lean * 10 + blow * 6;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const v = t * 10 + i * 2 + s,
        foot = s * (11 + 7 * i + Math.cos(v) * walk * 6),
        toe = -i * 2 + 2 - Math.max(0, Math.sin(v)) * 6 * walk;
      const knee = foot * 0.8 + s * (5 + lean * 4),
        k = y - 14 + i * 6;
      l(ink, 5, s * 8, y, knee, k, foot, toe - 7, foot - s * 4, toe);
      l(i % 2 ? bone : steel, 2, s * 9, y, knee, k, foot, toe - 7);
      dot(gold, knee, k, 2.3);
    }
  pose(0, y, Math.sin(t * 4) * (0.07 + lean * 0.39), 1, () => {
    dot(ink, 0, -19, 7, 7);
    dot(gold, 0, -19, 5, 6);
    dot(coal, 0, -19, 3, 4);
    p(ink, -5, -19, 6, -19, 13, -12, 16, 2, 23, 9, -22, 9, -15, 1, -13, -12);
    p('#83494d', -6, -16, 6, -16, 11, -11, 13, 2, 18, 5, -18, 5, -13, 0, -10, -11);
    p(gold, -6, -16, 3, -16, -4, -10, -7, 0, -13, 3, -11, -8);
    l(ivory, 1.7, -7, -14, -10, -9, -12, -3);
    l(gold, 3, -19, 6, 18, 6);
    p(ink, -4, -8, 3, -12, 9, -5, 3, 3);
    p(light, -1, -7, 3, -9, 6, -5, 3, 0);
    dot(ink, 0, 11, 13, 8);
    dot(shade, 0, 10, 10, 6);
    for (let i = -1; i <= 1; i++) dot(light, i * 6, 11 - Math.abs(i) * 2, 2.4, 2.3);
    for (const s of [-1, 1]) p(ivory, 4 * s, 14, 9 * s, 12, 7 * s, 21, 3 * s, 19, 6 * s, 18);
    glow(3, -5, 13 + lean * 22, light, 0.29 + lean * 0.52);
  });
}
function reaper({ t, lean, blow, light, shade }) {
  const sweep = Math.sin(Math.PI * Math.min(1, blow * 1.51));
  pose(0, -3 + Math.sin(t * 3) * 3, lean * -0.17 + blow * 0.21, 1, () => {
    for (let i = 0; i < 6; i++) {
      const x = i * 6 - 17;
      p(ink, x - 2, -25, x + 8, -28, x - 6 + Math.sin(t * 5 + i) * 5, -6 + Math.cos(t * 3 + i) * 6);
    }
    p(ink, -13, -42, 14, -46, 21, -24, 24, -11, 8, -20, -6, -8, -26, -10, -18, -24);
    p(shade, -12, -41, 1, -32, -10, -19, -21, -13, -15, -26);
    p('#77243b', 1, -33, 13, -39, 16, -24, 5, -26, -5, -14);
    l(bone, 2, -16, -32, 0, -22, 15, -34);
    dot(gold, -1, -24, 3.6);
    p(ink, -15, -41, -13, -52, -4, -58, 7, -56, 17, -43, 7, -32, -3, -28);
    p('#9d3642', -13, -45, -6, -55, 4, -54, 13, -45, -1, -49, -10, -38);
    p(ivory, -5, -43, 1, -47, 9, -44, 11, -38, 6, -36, 5, -31, 0, -32, 0, -37, -4, -37);
    dot(ink, 2, -40, 3, 2);
    dot(ink, 8, -41, 1.6, 2);
    dot(light, 3, -40, 1.6, 1.5);
    for (let i = 0; i < 3; i++) {
      p(light, -9 + i * 5, -52, -10 + i * 5 + Math.sin(t * 8 + i) * 6, -63 - lean * 10, -4 + i * 5, -53);
    }
    pose(6, -24, -0.41 - lean * 0.86 + blow * 1.74, 1, () => {
      l(ink, 7, -19, 25, 20, -33);
      l('#a76540', 3.5, -19, 25, 20, -33);
      p(ink, 13, -35, 29, -31, 38, -18, 40, 2, 26, 14, 30, -6, 24, -15, 10, -24);
      p(ivory, 16, -32, 28, -29, 36, -17, 38, 0, 30, 8, 33, -5, 27, -16, 13, -24);
      p(light, 15, -30, 28, -25, 35, -10, 29, -16, 12, -24);
      dot(ink, 2, -3, 6);
      dot(bone, 2, -4, 4);
      dot(ink, -10, 12, 6);
      dot(bone, -11, 11, 4);
      if (sweep > 0) glow(31, -10, 35, light, 0.5 * sweep);
    });
  });
}
function gaoler({ walk, cycle, lean, blow, shade, light, t }) {
  const h = Math.abs(cycle) * walk * 3,
    heat = '#ffda58';
  for (const s of [-1, 1]) {
    const x = s * 13 + cycle * walk * 8 * s;
    l(ink, 18, s * 12, -22, x, -4);
    l(steel, 11, s * 12, -22, x, -4);
    dot(ink, x + 2, -3, 13, 6);
    dot('#87484a', x + 3, -6, 10, 4);
  }
  pose(0, -h + blow * 9, 0, 1, () => {
    p(ink, -26, -50, -19, -63, 17, -63, 30, -49, 21, -17, 1, -11, -23, -20);
    p(shade, -23, -47, -16, -58, 12, -58, 24, -46, 17, -20, -13, -17, -20, -24);
    dot(ink, 1, -35, 19, 17);
    dot('#d23e22', 2, -34, 16, 14);
    for (let i = 0; i < 4; i++) {
      const x = i * 6 - 8;
      p(heat, x - 4, -24, x + Math.cos(t * 9 + i) * 4, -44 - (i % 2) * 5, x + 5, -23);
      l(ink, 3.6, x + 1, -49, x + 2, -21);
    }
    l('#ad6b4a', 4, -19, -47, 0, -51, 20, -46);
    glow(0, -34, 31 + 8 * lean, '#ff6315', 0.42 + lean * 0.24);
    p(ink, -15, -54, -13, -71, -4, -77, 10, -76, 18, -65, 13, -51, 2, -48);
    p(steel, -12, -63, -6, -74, 10, -73, 14, -65, 3, -67);
    l(heat, 3, -8, -61, 0, -59, 11, -61);
    for (const s of [-1, 1]) {
      const y = -31 - lean * 33 + blow * 24,
        x = s * (33 + lean * 8);
      l(ink, 18, s * 17, -51, s * 32, -45, x, y);
      l('#7c4350', 12, s * 17, -51, s * 32, -45, x, y);
      for (let k = 0; k < 3; k++) dot(gold, 25 * s - k * 3 * s, -51 + k * 7, 3, 5, 0.48);
      pose(x, y, lean * s * 0.38, s, () => {
        p(ink, -15, -9, -10, -16, 10, -16, 17, -6, 17, 13, -11, 13);
        p('#7e4241', -12, -8, -7, -13, 9, -13, 13, -5, 13, 9, -8, 9);
        p('#d78855', -12, -7, -7, -13, 9, -13, 12, -8, 1, -5);
        l(light, 2, -8, -3, -5, 3, 1, -3, 7, 2, 13, -5);
        for (let i = 0; i < 3; i++) l(ink, 2, i * 7 - 5, 6, i * 7 - 5, 12);
      });
    }
  });
}
function arbalist({ t, cycle, walk, lean, blow, light, shade }) {
  for (const s of [-1, 1]) {
    const x = s * (8 + walk * cycle * 6);
    l(ink, 9, s * 5, -21, x, -2, x + 3, -2);
    l('#af6b42', 4, s * 5, -20, x, -4);
  }
  pose(-blow * 5, Math.abs(cycle) * walk * -2 + lean * 4, blow * -0.13, 1, () => {
    p(ink, -11, -37, 10, -36, 13, -12, 0, -8, -17, -12);
    p(shade, -9, -32, 5, -30, 10, -16, -12, -13);
    l(gold, 2, -10, -26, 10, -16);
    l(gold, 2, -9, -15, 9, -29);
    const curl = Math.sin(t * 3) * 4;
    p(ink, -4, -45, -14, -59, -24, -54, -31, -41 + curl, -18, -47, -7, -43);
    p('#ff8147', -7, -47, -15, -56, -22, -52, -27, -45 + curl, -16, -50);
    dot(ink, 0, -41, 13, 13);
    dot(ivory, 1, -41, 10, 10);
    p(ink, -11, -42, 12, -45, 9, -37, -7, -35);
    l(light, 2, -1, -39, 9, -41);
    p('#775342', -13, -43, -7, -51, 4, -53, 12, -49, 17, -45);
    l(gold, 2, -13, -43, 16, -46);
    pose(10, -25, -0.22 + lean * 0.22 - blow * 0.3, 1, () => {
      l(ink, 8, -19, 2, 17, 0);
      l(bone, 4, -19, 2, 17, 0);
      l(ink, 6, 8, -18, 20, 0, 8, 18);
      l(ivory, 3, 8, -18, 20, 0, 8, 18);
      l(light, 1.5, 7, -17, 5 - lean * 19, 0, 7, 17);
      l(light, 2, 5 - lean * 19, 0, 29 - lean * 10, 0);
      p(ivory, 21 - lean * 10, -4, 33 - lean * 10, 0, 21 - lean * 10, 4);
      dot(ink, -8, 4, 5);
      dot(bone, -9, 3, 3);
    });
  });
}
function knight({ cycle, lean, blow, walk, shade, light, t, move, enraged }) {
  // The black guard's armour is hero-sized. Rune colours and crest change at half health.
  const slash = move === 'Twin sentence',
    magic = move === 'Winter court' || move === 'Red procession';
  const cape = enraged ? '#d63856' : '#36507f',
    rim = enraged ? '#ff9980' : '#6bb5cb';
  const flutter = Math.sin(t * 6) * 4 + walk * 8;
  p(ink, -11, -40, 5, -39, -9, -10, -27, -3, -41 - flutter, -7, -31, -20, -29, -35);
  p(cape, -14, -37, 1, -36, -9, -14, -25, -6, -37 - flutter, -8, -29, -21, -27, -33);
  p('#24182c', -16, -29, -13, -15, -31 - flutter, -8, -22, -22);
  l(rim, 1.6, -11, -14, -24, -7, -38 - flutter, -8);
  for (const s of [-1, 1]) {
    const x = s * (8 + walk * cycle * 7 + lean * 2),
      y = -3 - Math.max(0, -s * cycle) * walk * 7;
    l(ink, 12, s * 6, -20, x, y);
    l(steel, 6, s * 6, -18, x, y);
    p(ink, x - 6, y - 10, x + 5, y - 10, x + 9, y - 3, x + 10, y + 3, x - 6, y + 3);
    p('#415776', x - 4, y - 8, x + 4, y - 8, x + 6, y - 4, x + 8, y, x - 4, y);
    l(glint, 1.6, x - 4, y - 8, x + 3, y - 9, x + 5, y - 6);
  }
  pose(blow * 4, -Math.abs(cycle) * walk * 2 + lean * 3, -lean * 0.11 + blow * 0.24, 1, () => {
    p(ink, -15, -39, 11, -40, 16, -26, 12, -15, -10, -12, -16, -25);
    p(shade, -12, -33, 11, -34, 10, -18, -8, -16);
    for (let i = 0; i < 3; i++) {
      const y = -34 + i * 5;
      l(ink, 4, -10, y, 0, y + 4, 10, y - 1);
      l(i === 0 ? glint : steel, 2, -10, y, 0, y + 3, 10, y - 1);
    }
    p(ink, -3, -21, 0, -25, 5, -21, 1, -16);
    p(light, -1, -21, 1, -24, 3, -21, 1, -18);
    for (const s of [-1, 1]) {
      pose(s * 15, -33, lean * 0.13 * s, s, () => {
        p(ink, -6, -3, 1, -11, 7, -10, 16, -18, 13, -6, 17, 3, 8, 8, -1, 4);
        p(steel, -4, -2, 2, -9, 9, -7, 13, 2, 7, 5, 0, 2);
        p(glint, -3, -2, 2, -8, 8, -6, 3, -5);
        p(rim, 8, -9, 14, -14, 10, -6);
        l(light, 1.5, 0, 1, 6, 3, 11, 0);
      });
    }
    pose(1, -47, lean * 0.12, 1, () => {
      p(ink, -12, 2, -13, -9, -5, -15, 7, -15, 13, -8, 12, 4, 3, 11, -8, 8);
      p('#4e647c', -11, 0, -10, -8, -4, -13, 6, -13, 11, -7, 10, 3, 3, 8, -6, 6);
      for (const s of [-1, 1]) {
        p(ink, 7 * s, -9, 13 * s, -15, 16 * s, -22, 19 * s, -13, 13 * s, -3, 7 * s, -2);
        p(glint, 8 * s, -7, 15 * s, -15, 16 * s, -12, 12 * s, -6);
        p('#4d4768', 10 * s, -5, 16 * s, -12, 12 * s, -5);
      }
      p(ink, -10, -5, 2, -3, 12, -6, 10, 3, 2, 8, -7, 4);
      l(light, 2.5, -7, -2, 1, 0, 10, -3);
      p(glint, -1, -11, 3, -15, 6, -10, 3, 7);
      p(steel, 3, -12, 6, -10, 3, 5);
      l(rim, 1, -6, 1, -4, 4, -1, 5);
      glow(2, -1, 12, light, 0.35 + lean * 0.25);
    });
    const handY = -20 - (magic ? lean * 17 : 0);
    l(ink, 11, -17, -31, -20, handY + 2, -10, handY);
    dot(steel, -12, handY, 6, 5);
    if (magic && lean > 0) {
      glow(-14, handY - 10, 14 + lean * 28, light, 0.75);
      dot(light, -14, handY - 10, 6 * lean);
      dot('#ffffff', -15, handY - 12, 3 * lean);
    }
    const rot = -0.93 - lean * (slash ? 1.03 : 0.51) + blow * (slash ? 1.65 : 1.03);
    pose(15 + blow * 3, -21 - lean * 4, rot, 1, () => {
      l(ink, 7, -7, 0, 15, 0);
      l('#78413f', 3, -7, 0, 15, 0);
      p(ink, 9, -8, 37, -6, 55, 0, 37, 6, 9, 8);
      p(glint, 11, -6, 36, -4, 51, 0, 36, 4, 11, 6);
      p('#395578', 12, -4, 37, -3, 47, 0, 36, 2, 12, 4);
      l(light, 1.6, 12, 0, 45, 0);
      for (let i = 0; i < 3; i++) {
        const x = 20 + 7 * i;
        l(light, 1.2, x - 2, -1, x, -3, x + 2, 0, x, 3, x - 2, 1);
      }
      p(ink, 14, -1, 19, -14, 6, -8, 5, 0, 6, 8, 19, 14);
      l(rim, 2, 16, -11, 8, -6, 9, 6, 16, 11);
      dot(light, 10, 0, 3.4);
      dot(ink, 1, 0, 6);
      dot(steel, 1, -1, 4);
      glow(31, 0, 24, light, 0.17 + 0.5 * lean);
      if (blow > 0.1) {
        g.beginPath();
        g.arc(0, 0, 48, -blow * 1.5, 0);
        g.strokeStyle = light + '99';
        g.lineWidth = 5;
        g.stroke();
      }
    });
  });
}
const rigs = [jackal, widow, reaper, gaoler, arbalist, knight];

export function drawArenaMob(e) {
  const type = e.arenaType,
    champion = type === KNIGHT,
    info = arenaTypes[type];
  const t = e.anim + e.seed,
    lean = e.windup ? 1 - e.windup / e.cast : 0;
  const blow = Math.min(1, e.recoil / 0.28),
    walk = e.walking ? 1 : 0;
  const light = e.enraged ? '#ff4965' : info.color;
  const arrival = Math.min(1, e.arrival / (champion ? 1.65 : 0.85));
  g.save();
  g.translate(e.x, e.y);
  g.lineCap = g.lineJoin = 'round';
  if (e.lunge > 0 || (e.landX !== null && e.recoil > 0 && e.trailX != null)) {
    const dx = e.trailX - e.x,
      dy = e.trailY - e.y;
    l(light + '77', e.r * 1.2 * blow, dx, dy - 20, 0, -20);
    l('#f2ffea99', 2, dx, dy - 20, 0, -20);
  }
  shade(0, 2, e.r * 1.2, e.r * 0.43);
  if (champion || arrival > 0) {
    const radius = e.r * (1.35 + arrival);
    glow(0, -14, radius * 2, light, champion ? 0.32 : 0.55);
    for (let i = 0; i < 8; i++) {
      const a = 0.9 * t + (i * Math.PI) / 4;
      const x = Math.cos(a) * radius,
        y = Math.sin(a) * radius * 0.46;
      l(light, 1.6, x - 3, y, x, y - 6 - 7 * arrival, x + 3, y);
      const z = (t * 21 + i * 8) % 56;
      dot(light + 'a8', x, y - z, 1, 2.3);
    }
  }
  const side = Math.cos(e.face) < 0 ? -1 : 1;
  g.save();
  g.translate(0, arrival * 13);
  g.scale(side * (1 - arrival * 0.35), 1 - arrival * 0.43);
  g.globalAlpha *= 1 - arrival * 0.65;
  const key = ['rivenHound', 'brassWidow', 'court_reaper', 'court_gaoler', 'court_arbalist', 'court_knight'][type];
  const swing = Math.sin(t * 10);
  const raised = drawSovereign(g, e, key, {
    t,
    step: swing * walk,
    lift: Math.cos(t * 10) * walk,
    wind: lean,
    strike: blow,
    action: e.move,
    rage: e.enraged ? 1 : 0,
    scale: [0.89, 0.92, 0.79, 0.97, 0.75, 0.96][type],
    face: type === 0 ? 0 : -0.21,
    ground: 0.32,
  });
  if (!raised)
    rigs[type]({
      cycle: Math.sin(t * 11),
      walk,
      lean,
      blow,
      t,
      light,
      shade: e.hit > 0 ? '#fffdeb' : steel,
      move: e.move,
      enraged: e.enraged,
    });
  if (e.hit > 0) {
    glow(1, -25, 34, '#ffdfa4', 0.54);
    l('#fff9e2', 2, -10, -36, 8, -18);
  }
  g.restore();
  const width = champion ? 76 : e.r * 2.2,
    y = -(raised ? [58, 67, 82, 99, 73, 97] : [50, 63, 76, 88, 67, 83])[type];
  g.fillStyle = ink;
  g.fillRect(-width / 2 - 2, y - 2, width + 4, 8);
  g.fillStyle = light;
  g.fillRect(-width / 2, y, width * Math.max(0, Math.min(1, e.hp / e.max)), 4);
  if (champion) {
    g.textAlign = 'center';
    g.font = 'bold 12px Georgia';
    g.lineWidth = 3.5;
    g.strokeStyle = ink;
    g.fillStyle = '#ffebbc';
    g.strokeText('SIR VEYR', 0, y - 6);
    g.fillText('SIR VEYR', 0, y - 6);
  }
  g.restore();
}
