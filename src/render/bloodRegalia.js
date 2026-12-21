// Hemon, the Marshal and the Heart Abbess. Articulated weapons, mantles and blood suspended in orbit.
import { ctx as g } from './canvas.js';
import { at, art, circle, fade, line, shine, tau, sat, still } from './battlePaint.js';
import { state, player } from '../core/state.js';
const ink = '#100e20',
  shadow = '#341631',
  gold = '#df9c59',
  ivory = '#fff0c5',
  scarlet = '#ed1742';
const { sin, cos, PI } = Math;
const steel = (s = 1) => fade(-38 * s, -48, 43 * s, 36, '#16152b', '#695674', '#28223b', '#121323', '#503547');
const red = () => fade(-44, -58, 40, 80, '#4b1230', '#d91b46', '#7b0a30', '#341123');
function mirror(fn) {
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    fn(s);
    g.restore();
  }
}
function heart(x, y, scale, t) {
  at(x, y, scale, 0, () => {
    shine(0, 0, 38, '#ff082baf');
    art('M0 -26L16 -1L12 10L0 24L-13 9L-16 -1Z', red(), gold, 2.7);
    art('M0 -22L0 17L-10 5L-12 -1Z', '#ff6361');
    art('M0 -16L7 -2L0 9L-6 -2Z', ivory);
    shine(0, 0, 13 + 4 * cos(6 * t), '#ff682f80');
  });
}
function face(t, phase) {
  art('M-42 -62L0 -79L42 -62L32 -7L0 23L-33 -7Z', ink, gold, 3);
  for (const i of [-1, 1]) {
    g.save();
    g.scale(i, 1);
    art('M0 -9L29 -29L38 -20L29 6L12 18L3 31L3 8Z', steel(), gold, 2);
    art('M9 -20L31 -33L24 -20L12 -15Z', ivory, scarlet, 2);
    shine(17, -22, 17, '#ff002fce');
    art('M7 0L15 3L10 17Z', ivory);
    art('M2 -35L42 -56L61 -74L41 -40L15 -30L0 -13Z', gold, ink, 2.3);
    art('M11 -37L38 -50L51 -60L37 -44Z', ivory);
    g.restore();
  }
  at(0, -54 - 3 * sin(t * 3), 1, 0, () => {
    art(
      'M-35 10L-71 -63L-31 -33L-37 -82L-10 -43L0 -106L13 -44L40 -83L33 -34L72 -65L34 12L0 25Z',
      fade(-42, -60, 54, 2, '#e3a352', '#662d36', '#ffde8b', '#a05233', '#ffda8b'),
      ink,
      4,
    );
    art('M-40 -19L-24 -8L-20 -34L-10 -12L0 -66L13 -13L24 -39L24 -9L44 -19L29 5L0 17L-31 5Z', shadow, ink, 2);
    for (let i = 1; i < phase; i++) for (let j of [-1, 1]) heart(j * 24 * i, -17 * i, 0.36, t);
    heart(0, 1, 1, t);
  });
}
function pauldron(s, t) {
  art('M-22 16L-12 -26L12 -55L26 -41L58 -70L47 -39L77 -53L61 -15L68 15L40 32L14 17Z', steel(), ink, 5);
  art('M-17 10L-11 -20L12 -47L27 -34L52 -61L33 -17L0 -4L23 -28L10 -30Z', gold, ink, 2);
  art('M-4 9L35 -16L58 -12L35 -5L20 11L44 20L64 8L41 29Z', gold, ink, 2);
  art('M48 -26L70 -47L55 -18Z', ivory);
  heart(30, -5, 0.49, t);
}
function sword() {
  still('royal-cleaver', 142, 323, 68, () => {
    line(ink, 16, 0, -54, 0, 31);
    line(gold, 9, 0, -55, 0, 29);
    art('M-29 35L0 15L29 35L20 80L29 104L10 203L0 245L-17 202L-28 103L-18 80Z', steel(), ink, 4);
    art('M-26 37L-12 79L-21 104L0 240L-2 153L1 56Z', '#c2b0bc', gold);
    art('M0 42L9 85L0 186L-7 100Z', '#eb103e', '#60122c', 2);
    for (let i = 0; i < 3; i++) line(ivory, 2, -5, 79 + i * 22, 3, 87 + i * 22, 1, 91 + i * 22);
    art('M-61 4L-30 26L0 10L28 26L61 4L50 40L23 53L0 44L-26 53L-51 42Z', gold, ink, 3);
    heart(0, 35, 0.86, 0);
  });
}
function monarch(e, t, k) {
  const phase = e.phase;
  const flutter = sin(t * 2.6);
  for (let i = 0; i < phase; i++) {
    const a = t * 0.2 + i * PI * 0.69;
    at(0, -127, 1, a, () => {
      const r = 112 + 14 * i;
      for (let n = 0; n < 9; n++) {
        g.rotate(tau / 9);
        g.beginPath();
        g.arc(0, 0, r, 0.06, 0.55);
        g.strokeStyle = i ? '#df204c8e' : '#e7965e';
        g.lineWidth = 2.4;
        g.stroke();
        art('M102 0L113 -6L127 0L113 6Z', ink, gold);
      }
    });
  }
  mirror((s) => {
    at(0, -135, 1, -0.08 * flutter * s - k * 0.17, () => {
      art('M14 -17C92 -34 127 16 124 74Q142 132 192 124L167 152L128 139L148 177Q76 159 42 126L11 142Z', red(), ink, 5);
      art('M54 2Q112 9 111 82L134 133L90 99L117 148Q77 128 71 72Z', '#670d2a');
      art('M104 16Q129 114 181 127L144 124L123 101L104 48Z', scarlet);
      line(gold, 2, 53, 119, 122, 161, 105, 123, 164, 142);
    });
  });
  at(0, -67, 1, 0, () => {
    art('M-54 -38H50L72 53L29 44L0 74L-29 41L-69 54Z', steel(), ink, 4);
    art('M-31 -31H32L15 40L0 62L-17 40Z', red(), gold, 2.8);
    mirror((s) => {
      for (let i = 0; i < 3; i++)
        at(30 + i * 3, 2 + i * 13, 0.83, 0, () => art('M-8 -12L25 -15L43 8L17 4L-9 13Z', steel(), gold, 2));
    });
    heart(0, -5, 0.59, t);
  });
  at(0, -133, 1, 0, () => {
    art('M-73 -39L0 -70L76 -38L46 8L30 54L0 73L-32 54L-48 8Z', steel(), ink, 4);
    mirror((s) => {
      for (let j = 0; j < 3; j++) at(0, j * 18, 0.98 - 0.1 * j, 0, () => art('M0 -13L57 -42L44 -25L0 1L15 -13Z', gold, ink, 2.4));
      at(63, 0, 1, -0.46 * k, () => {
        art('M-4 -4L32 -7L45 47L27 77L-2 65L13 35Z', steel(), gold, 3);
        at(25, 55, 0.96, 0, () => art('M-18 -10L1 -48L23 -54L21 -31L35 -26L23 4L0 14Z', steel(), ink, 4));
        at(0, -12 + 3 * flutter, 1, 0, () => pauldron(s, t));
        if (s === -1) at(44, 55, 0.87, 0.95 + 1.73 * k + 0.09 * sin(t * 2), sword);
        else
          at(48, 44 - k * 31, 1, 0, () => {
            const power = 1 + 1.2 * k;
            shine(0, -33, 59 * power, '#f10e427a');
            circle(0, -32, 19 * power, 19 * power, red(), 0, scarlet, 2);
            for (let j = 0; j < 11; j++) {
              const a = t * 2 + j * 2.4;
              circle(28 * power * cos(a), -31 + 24 * power * sin(a), 3, 6, j % 3 ? scarlet : ivory, a);
            }
            heart(0, -32, power * 0.61, t);
          });
        at(37, 58, 1, 0, () => {
          for (let j = 0; j < 4; j++) at(j * 7, 0, 1, 0.18, () => art('M-4 -10L4 -13L5 8L0 14L-5 9Z', steel(), gold, 1.5));
        });
      });
    });
    heart(0, 20, 1.15 + 0.14 * sin(t * 5), t);
    at(8 * cos(e.face), -44 + flutter * 3, 1, 0, () => face(t, phase));
  });
}
function marshal(t, k) {
  const iron = steel(2);
  mirror((s) => {
    at(37, -33, 1, 0, () => {
      art('M-23 -21L15 -18L35 22L-7 26L-23 15Z', iron, ink, 4);
      line(gold, 3, -15, 8, 26, 5);
      line(gold, 2, 4, -15, 9, 5);
    });
    at(55, -104, 1, 0.19 - 0.96 * k, () => {
      art('M-23 -48L12 -72L66 -42L74 45L36 82L-17 66Z', iron, ink, 5);
      art('M-7 -35L26 -64L57 -26L63 -10L26 -47Z', gold);
      art('M0 -42L4 -99L21 -67L47 -89L46 -60L80 -73L63 -35L26 -44Z', iron, gold, 2.5);
      for (let j = 0; j < 4; j++) at(-5 + 19 * j, 36, 1, 0, () => art('M-10 0L0 -21L12 0L7 34L-2 43L-10 34Z', iron, gold, 2));
    });
  });
  art('M-71 -127L-45 -165L40 -165L69 -128L40 -37L0 -19L-47 -37Z', iron, ink, 4);
  for (let i = 0; i < 3; i++)
    at(0, -111 + i * 24, 1 - i * 0.11, 0, () => art('M-58 -13L0 6L58 -13L51 5L0 30L-50 5Z', steel(), gold, 3));
  art('M-40 -141L-33 -180L0 -201L32 -181L43 -137L0 -100Z', iron, ink, 4);
  art('M-31 -155L0 -149L35 -155L13 -138L5 -115H-5L-14 -138Z', '#ff2746', gold, 2);
  heart(0, -66, 1, t);
}
function abbess(t, k) {
  mirror((s) => {
    at(10, -100, 1, -k * 0.28, () => {
      art('M0 0Q41 -31 106 -97Q96 -37 59 -21L89 -32Q63 18 22 49Z', fade(0, 0, 72, -90, '#540c2b', '#f36c76', '#ede3d3'), ink, 4);
      for (let j = 0; j < 4; j++) line('#951733', 2, 14, 7 + j * 6, 86 - j * 4, -66 + j * 16);
      heart(68, -51, 0.56, t);
    });
  });
  art('M-16 -134L20 -134L29 -68L57 -5L0 8L-54 -5L-26 -73Z', red(), gold, 3);
  art('M-37 -128L-24 -177L0 -215L26 -171L39 -122L0 -95Z', fade(0, -204, 0, -99, '#f1ce9d', '#a53640', '#2b152d'), ink, 3);
  art('M-24 -146L0 -177L23 -146L0 -107Z', ink, gold, 2);
  heart(0, -140, 0.67, t);
  circle(0, -62, 33, 33, '#1c1129', 0, ivory, 4);
  heart(0, -62, 1.04, t);
}
export function courtFigure(e, death = 0) {
  const t = state.time,
    k = e.cast === 'rise' ? 0 : sat((e.wind || 0) / (e.pace || 1));
  const pose = k ? sin((1 - k) * PI * 0.79) : 0;
  const alpha = Math.hypot(player.x - e.x, player.y - e.y) < 127 && player.y < e.y ? 0.62 : 1;
  at(e.x, e.y, 1, 0, () => {
    g.globalAlpha *= alpha * (1 - death);
    circle(0, 1, e.r + 20, 18, '#14071a99');
    circle(0, 0, e.r, e.r * 0.43, null, 0, e.hit > 0 ? ivory : scarlet, 2);
    const u = e.cast === 'rise' ? sat((e.anim || 0) / 1.08) : 1;
    at(0, -13 + 4 * sin(t * 3) + 40 * (1 - u) + 22 * death, 0.58 + 0.32 * u - 0.3 * death, death * 0.58, () => {
      if (e.kind === 'hemon') monarch(e, t, pose);
      else if (e.kind === 'redMarshal') marshal(t, pose);
      else abbess(t, pose);
    });
    if (e.kind !== 'hemon') {
      g.fillStyle = ink;
      g.fillRect(-55, 19, 110, 8);
      g.fillStyle = '#ff5664';
      g.fillRect(-54, 20, 108 * sat(e.hp / e.max), 6);
    }
  });
}
