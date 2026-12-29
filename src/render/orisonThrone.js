// The suspended throne of ORISON. The hoist, solar crown, lion rests and footboard unlock in sequence.
import { ctx as g } from './canvas.js';
import { still } from './battlePaint.js';
import { light, linear } from './gradients.js';
import { current } from './orisonStorm.js';
import { hash2 } from '../core/math.js';
import {
  ink,
  metal,
  edge,
  gilt,
  gold,
  white,
  ice,
  at,
  pair,
  p,
  fill,
  line,
  ray,
  diamond,
  star,
  joint,
  dial,
  dot,
  arc,
  flare,
} from './helixForge.js';

const { sin, cos, PI } = Math;
const ruby = '#ff3858',
  dusk = '#16142a',
  bronze = '#885035',
  brass = '#e7a055';
const goldLeaf = () => linear(-36, -40, 32, 61, '#ffecab', '#cf7943', '#ffce76', '#955035');
const steel = () => linear(-31, -51, 40, 23, '#afb9d0', '#676585', '#30314f', '#403856');
function ramp(value, a, b) {
  const f = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
// The connectors travel down the same curves their braids follow, even as the loose ends lift clear.
function braid(points, t, c, w) {
  const [x, y, a, b, h, k, u, v] = points;
  const cable = new Path2D();
  cable.moveTo(x, y);
  cable.bezierCurveTo(a, b, h, k, u, v);
  const wire = (tone, width) => {
    g.strokeStyle = tone;
    g.lineWidth = width;
    g.stroke(cable);
  };
  wire(ink, w + 6);
  wire('#373455', w);
  wire(c + '8b', w * 0.31);
  const point = (f) => {
    const z = 1 - f;
    return [
      z * z * z * x + 3 * z * z * f * a + 3 * z * f * f * h + f * f * f * u,
      z * z * z * y + 3 * z * z * f * b + 3 * z * f * f * k + f * f * f * v,
    ];
  };
  for (let i = 1; i < 8; i++) {
    const f = i / 8,
      [l, m] = point(f - 0.008),
      [r, s] = point(f + 0.008);
    ray(l, m, r, s, ink, w + 3);
    ray(l, m, r, s, i % 3 ? edge : gilt, w - 2);
  }
  for (let j = 0; j < 2; j++) {
    const f = (t * 0.28 + j * 0.5) % 1;
    const [l, m] = point(f),
      [r, s] = point(Math.min(1, f + 0.032));
    ray(l, m, r, s, c, w * 0.46);
    light(g, r, s, 26, c + '87');
  }
}
function cables(t, release, side) {
  const beat = sin(t * 0.78 + side * 0.33),
    sway = beat * 24;
  const pull = ramp(release, 0.035, 0.38),
    drop = ramp(release, 0.11, 0.51);
  const y = -300 - 689 * pull,
    x = 241 + sway * pull;
  braid([346 + sway, -1180, 304, -667, 407 + sway, y - 145, x, y], t, ruby, 13);
  braid([259, -1180, 140 + sway, -610, 337 + sway, y - 113, x - 27, y - 36], t + 0.36, gold, 8);
  const lifted = drop * 760;
  braid([497, -1090, 342 + sway, -761, 471 + sway, -234 - lifted, 233 + drop * 74, -86 - lifted], t + 0.91, ice, 10);
  if (pull > 0) joint(x, y, 15, gold);
  if (drop > 0) joint(233 + drop * 74, -86 - lifted, 15, ice);
  const lag = ramp(release, 0.07, 0.58);
  // Two hanging loops carry charge from the shutter hubs to the footboard.
  at(0, -lag * 420, 0, 1, 1, () => {
    g.globalAlpha *= 1 - lag;
    braid([220, -311, 434 + sway, -391, 397 + sway, -14 + 10 * beat, 187, -71], t + 0.47, ruby, 12);
    braid([220, -278, 372 - sway, -245, 319 + sway, -31 - 10 * beat, 233, -107], t + 0.23, gold, 7);
  });
}

function backrest() {
  p(metal, 'M-156 -194L-206 -355 -114 -431 0 -466 114 -431 206 -355 156 -194 156 -71 -156 -71Z', ink, 7);
  p(
    linear(0, -448, 0, -93, '#82354d', '#3e1638', '#20152f', '#651d39'),
    'M-122 -149L-177 -352 -95 -420 0 -452 95 -420 177 -352 122 -149 123 -72 -123 -72Z',
    brass,
    6,
  );
  pair(() => {
    p('#42223c', 'M1 -423L112 -362 99 -105 0 -81Z', ink, 3);
    line('#b04d58', 3, 'M8 -413L101 -358 90 -118 13 -105');
    line('#7e3b57', 4, 'M126 -309L100 -355 3 -305M4 -206L91 -256 118 -228');
    p('#79283b', 'M81 -105L169 -162 187 -102 149 -64H10Z');
    line(gilt, 3, 'M12 -96L136 -107 166 -130');
  });
  p('#a73946', 'M-128 -116H128L155 -78 26 -63H-109L-154 -78Z', ink, 5);
  line('#ff8b72', 4, 'M-135 -90L0 -84 135 -90');
}
function sunSpear() {
  p(metal, 'M-26 10L-32 -28 -14 -66 0 -141 14 -66 32 -28 26 10 0 23Z', ink, 5);
  pair(() => {
    p(goldLeaf(), 'M0 -132L14 -58 28 -28 13 -5 2 -21Z', ink, 2);
    fill(gold, 'M3 -99L10 -58 22 -30 13 -37Z');
    p(steel(), 'M15 -19L36 -48 30 -9 4 12Z', ink, 2);
    line(white, 1.7, 'M19 -19L32 -38');
  });
  diamond(0, -47, 14, 44, dusk, ink, 2);
  diamond(0, -48, 8, 29, ruby);
  diamond(0, -52, 3, 17, white);
  joint(0, 0, 13, gold);
}
function corona(t, release) {
  const iris = ramp(release, 0.16, 0.68),
    charge = sin(PI * iris);
  at(0, -284 + 126 * iris, 0, 1 - 0.52 * iris, 1 - 0.64 * iris, () => {
    light(g, 0, 0, 290, '#fc3d693d');
    dot(0, 0, 152, 152, null, ink, 26);
    dot(0, 0, 152, 152, null, bronze, 19);
    dot(0, 0, 145, 145, null, gold, 3);
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.293 * (1 + 0.31 * iris);
      const r = 155 + charge * 29;
      const length = i === 0 ? 1 : i % 2 ? 0.65 : 0.84;
      at(r * sin(a), -r * cos(a), a + Math.sign(i) * 0.54 * iris, 1, length * (1 - 0.47 * iris), () => {
        still('throne spear', 85, 180, 149, sunSpear);
        light(g, 0, -48, 42 + charge * 25, ruby + 'ac');
        star(0, -47, 5 + charge * 7, white, t + i);
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = t * 0.18 + (PI * i) / 6 + iris;
      arc(0, 0, 125, a, a + 0.32, ink, 12);
      arc(0, 0, 125, a, a + 0.32, gilt, 6);
      arc(0, 0, 128, a, a + 0.24, gold, 2);
      diamond(126 * cos(a + 0.42), 126 * sin(a + 0.42), 4, 7, ruby);
    }
  });
}
function stanchion() {
  p(metal, 'M-65 15L-83 -112 -56 -139 -53 -227 8 -294 54 -326 37 -241 57 -183 45 -116 73 22Z', ink, 6);
  p(steel(), 'M7 -282L48 -316 29 -213 45 -181 11 -153 -35 -197Z', ink, 3);
  fill(edge, 'M9 -277L43 -309 24 -249 -16 -211Z');
  p(goldLeaf(), 'M-23 -178L6 -246 30 -282 23 -234 7 -185Z', ink, 3);
  fill(gold, 'M6 -230L25 -272 15 -233 0 -214Z');
  p('#4f233e', 'M-59 -157L-43 -215 -5 -168 29 -178 38 -101 -37 -83Z');
  line(brass, 5, 'M-47 -167L-18 -154 12 -158 19 -122');
  p(dusk, 'M-37 5L-54 -101 31 -141 43 -78 56 -12Z', ink, 4);
  line(edge, 6, 'M5 -114L22 -46 14 -8M14 -118L34 -41');
  line(ruby, 3, 'M27 -115L33 -73');
  joint(18, -222, 12, ruby);
}
function column(t, release, side) {
  const fold = ramp(release, 0.21, 0.72);
  at(179 + 102 * fold, -60 - 66 * fold, 0.43 * fold, 1, 1 - 0.45 * fold, () => {
    still('throne flank', 177, 366, 336, stanchion);
    at(29, -206, 0, 1, 1, () => {
      dot(0, 0, 47, 47, dusk, ink, 5);
      dial(52, side * t * 0.59 + 4 * fold, ruby, 'gear');
      dial(34, -side * t * 0.96, gold);
      joint(0, 0, 18, ruby);
      flare(0, 0, 8, ruby, 1 + 0.16 * sin(4 * t));
    });
    at(47, -133, 0, 1, 1, () => {
      dial(26, -side * t * 1.21 - 8 * fold, gold, 'gear');
      joint(0, 0, 9, ruby);
    });
    if (fold > 0 && fold < 1) current(t, 11, -207, -90, -174, ruby, side * 3, 0.82);
  });
}
function dais() {
  p(metal, 'M-258 -34L-184 -90H184L258 -34V11L199 49 0 74 -199 49 -258 11Z', ink, 6);
  p(steel(), 'M-254 -30L-175 -81H175L254 -30 191 8 0 24 -191 8Z', ink, 4);
  pair(() => {
    p('#2b223f', 'M0 25L193 8 253 -29 253 10 194 45 0 69Z');
    p(goldLeaf(), 'M0 24L190 5 255 -31 255 -16 192 21 0 45Z');
    line(gold, 3, 'M10 29L190 11 247 -21');
    line(ruby, 4, 'M24 51L155 34M195 30L235 7');
    line(edge, 2.2, 'M28 60L137 47');
    p(metal, 'M155 8L182 2 205 -8 199 40 172 63 148 39Z', ink, 4);
    diamond(176, 29, 14, 22, gilt, ink, 2);
    diamond(176, 28, 7, 14, ruby);
  });
  diamond(0, 39, 51, 40, bronze, ink, 4);
  diamond(0, 38, 38, 32, dusk, gold, 2);
  diamond(0, 37, 16, 23, ruby, ink, 2);
  diamond(0, 36, 7, 16, white);
}
function platform(t, release) {
  const collapse = ramp(release, 0.54, 0.94);
  at(0, 53 * collapse, 0, 1 - 0.83 * collapse, 1 - 0.79 * collapse, () => {
    still('throne keel', 536, 186, 98, dais);
    light(g, 0, 36, 73 + sin(t * 4) * 9, ruby + '92');
    pair(() => {
      const x = ((t * 0.48) % 1) * 128 + 26;
      flare(x, 51 - 0.129 * (x - 24), 4, ruby);
      light(g, 175, 40, 51, ruby + '76');
      for (let i = 0; i < 3; i++) {
        const f = (t * 0.67 + i / 3) % 1;
        g.save();
        g.globalAlpha *= 1 - f;
        diamond(176 + 6 * sin(f * 7), 51 + f * 54, 3, 7, gold);
        g.restore();
      }
    });
  });
}

// The pads remain behind the gauntlets. Their hinged fronts are drawn over the fingertips.
function rest(t, release, side, front) {
  const hinge = ramp(release, 0.08, 0.47),
    sink = ramp(release, 0.4, 0.74);
  at(166 + 117 * hinge, -79 + 32 * hinge + 51 * sink, hinge * 0.48, 1 - 0.35 * sink, 1 - 0.74 * sink, () => {
    if (!front) {
      still('throne elbow', 162, 174, 114, () => {
        p(steel(), 'M-58 -81L14 -104 48 -93 70 -19 47 36 -53 -7Z', ink, 4);
        p('#7d2a3d', 'M-49 -77L12 -92 42 -82 56 -27 13 9 -61 -7Z', ink, 4);
        line(brass, 4, 'M-44 -66L10 -84 34 -71 47 -26');
        line('#c04c47', 3, 'M-54 -16L8 -25 36 -62');
      });
      return;
    }
    still('throne lion', 164, 153, 56, () => {
      p(metal, 'M-61 -2L-32 -13 27 -18 68 -46 62 5 43 52 5 83 -48 66Z', ink, 5);
      p(goldLeaf(), 'M-52 0L-22 -9 22 -12 62 -38 38 10 3 25 -34 16Z');
      fill(gold, 'M-41 1L23 -10 55 -29 36 -9 4 0Z');
      p(steel(), 'M-55 13L-29 4 4 15 28 -4 56 -7 38 27 18 49 3 68 -21 52 -39 27Z', ink, 3);
      p(dusk, 'M-48 15L2 23 42 1 34 20 4 39 -27 32Z', ink, 2);
      line(ruby, 5, 'M-31 20L-7 27M13 24L33 12');
      line(white, 1.8, 'M-26 20L-10 25M14 24L31 13');
      p(gilt, 'M-28 35L0 44 28 29 20 55 5 73 -18 55Z');
      line(gold, 3, 'M-20 42L1 50 17 40');
      diamond(1, 32, 12, 24, ink);
      diamond(1, 31, 7, 16, gold);
      diamond(2, 32, 3, 7, white);
      joint(46, 27, 12, ruby);
    });
    light(g, 0, 21, 56, ruby + '77', 0.38);
    if (hinge > 0 && hinge < 1) current(t, 46, 27, -55, -4, ice, side * 7, 0.74);
  });
}
function fragments(t, release) {
  const drift = ramp(release, 0.28, 1);
  if (!drift) return;
  g.save();
  g.globalAlpha *= sin(PI * drift);
  for (let i = 0; i < 55; i++) {
    const side = i % 2 ? 1 : -1;
    const x = (146 + hash2(i, 3) * 149 + sin(t * 3 + i) * 19 + drift * 99) * side;
    const y = 52 - 412 * hash2(i, 7) - 235 * drift;
    const r = 3 + hash2(i, 4) * 6;
    at(x, y, t * 1.5 + i, r, r, () => diamond(0, 0, 0.5, 1.33, i % 3 ? gold : ruby));
    if (i % 8 === 0) star(x, y, 11, white, t);
  }
  g.restore();
}

export function drawThrone(x, y, t, release = 0) {
  if (release >= 1) return;
  at(x, y, 0, 1, 1, () => {
    g.lineCap = g.lineJoin = 'round';
    if (release < 0.58) {
      g.save();
      g.globalAlpha *= 1 - ramp(release, 0.32, 0.58);
      pair((s) => cables(t, release, s));
      g.restore();
    }
    if (release < 0.82) {
      const fold = ramp(release, 0.21, 0.74);
      g.save();
      g.globalAlpha *= 1 - ramp(release, 0.52, 0.82);
      light(g, 0, -280, 346, '#fa345436');
      at(0, -38 * fold, 0, 1 - 0.73 * fold, 1 - 0.79 * fold, () => still('throne back', 441, 421, 476, backrest));
      corona(t, release);
      pair((s) => column(t, release, s));
      g.restore();
    }
    g.save();
    g.globalAlpha *= 1 - ramp(release, 0.69, 0.98);
    platform(t, release);
    pair((s) => rest(t, release, s, false));
    g.restore();
    fragments(t, release);
  });
}
export function drawArms(x, y, t, release = 0) {
  if (release >= 0.75) return;
  at(x, y, 0, 1, 1, () => {
    g.lineCap = g.lineJoin = 'round';
    g.globalAlpha *= 1 - ramp(release, 0.52, 0.75);
    pair((s) => rest(t, release, s, true));
  });
}
