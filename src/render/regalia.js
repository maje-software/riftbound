// Articulated gear, spirit crests and living ornaments for the encounter models. Drawn inside each creature's local transform.
import { ctx as g } from './canvas.js';
import { shape as p, oval as o, line as l } from './horses.js';
import { state } from '../core/state.js';
const ink = '#10162b',
  gold = '#eaa95b',
  sun = '#fff2b1',
  bone = '#e5faff',
  moon = '#58eafd',
  tau = Math.PI * 2;
function pair(draw) {
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    draw(s);
    g.restore();
  }
}
function gem(x, y, r, c, edge = gold) {
  g.save();
  g.translate(x, y);
  p(ink, [0, -r - 4], [r, 0], [0, r + 4], [-r, 0]);
  p(edge, [0, -r - 2], [r - 1, 0], [0, r + 2], [1 - r, 0]);
  p(c, [0, -r + 1], [r * 0.6, 0], [0, r - 1], [-r * 0.6, 0]);
  p('#fffc', [0, -r + 1], [0, 1], [-r * 0.6, 0]);
  p('#1b0f4855', [0, r - 1], [r * 0.6, 0], [-r * 0.6, 0]);
  g.restore();
}
// A tapered fang. Dark lower edge, opaque core, highlight split across the spine.
function shard(x, y, size, w, rot, c, light = bone) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  p(ink, [-w, 0], [-w * 0.85, -size * 0.47], [0, -size - 3], [w, -size * 0.28], [w * 0.88, 0], [0, w * 0.63]);
  p(c, [2 - w, -1], [2 - w * 0.85, -size * 0.47], [0, -size], [w - 2, -size * 0.28], [w * 0.88 - 2, -2], [0, w * 0.46]);
  p(light, [2 - w, -1], [2 - w * 0.85, -size * 0.47], [0, -size], [1, -size * 0.35]);
  p('#151f4b77', [1, -size * 0.35], [w - 2, -size * 0.28], [w * 0.88 - 2, -2], [0, w * 0.46]);
  g.restore();
}
export function rimeplate(e, look, fury, asleep) {
  const charge = e.act === 'shoulder' || e.act === 'slam' || e.act === 'roar',
    t = state.time,
    heat = look.mad || fury >= 2,
    color = heat ? '#ff541d' : look.glow ? '#459cff' : '#49c5f5',
    glow = heat ? '#ffdf75' : '#d9ffff';
  g.save();
  if (!look.armored && !look.glow) g.scale(0.91, 0.88);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    g.translate(0, charge ? Math.sin(t * 12) * 3 - 6 : Math.sin(t * 3) * 1.8);
    for (let i = 0; i < 4; i++) {
      const x = 22 - i * 23,
        y = -37 + Math.abs(i - 1) * 3;
      shard(x, y, (asleep ? 15 : 24) + (3 - i) * (charge ? 12 : 6), 11, -0.34 - i * 0.27, color, glow);
      p(ink, [x + 14, y - 3], [x + 7, y - 13], [x - 9, y - 10], [x - 20, y + 4], [x + 3, y + 21], [x + 17, y + 10]);
      p(
        look.glow ? '#3259bc' : '#344468',
        [x + 12, y - 3],
        [x + 6, y - 10],
        [x - 9, y - 8],
        [x - 17, y + 3],
        [x + 3, y + 17],
        [x + 14, y + 9],
      );
      l(look.armored ? gold : glow, 2.7, [x - 15, y + 3], [x + 3, y + 16], [x + 13, y + 9]);
      o(x, y, 3, 3, glow);
    }
    g.restore();
  }
  for (let i = 0; i < 4; i++) gem(10 - 21 * i, 0, 12 - i * 1.5, asleep ? '#36506b' : color, look.armored ? gold : glow);
  g.restore();
}
export function spectral(e, scale, alpha) {
  const t = state.time;
  g.save();
  g.translate(e.x, e.y - 8);
  g.rotate(e.face);
  g.scale(scale, scale);
  g.globalAlpha *= alpha * 0.8;
  for (let s of [-1, 1]) {
    g.save();
    g.scale(1, s);
    for (let i = 6; i >= 0; i--) {
      const q = Math.sin(t * 2.7 + i * 0.52),
        k = 1 - i * 0.105;
      g.save();
      g.translate(-i * 10, -28 - i * 3);
      g.rotate(-0.35 - 0.155 * i + 0.08 * q);
      const len = (e.act === 'roar' ? 131 : 93) * k + q * 9;
      p('#3467c7', [-17, 10], [-23, -len * 0.62], [-10, -len], [4, -len * 0.45], [8, 2]);
      p('#74e8ff', [-17, 8], [-20, -len * 0.64], [-10, -len], [-7, -len * 0.35]);
      l('#ebffff', 2, [-15, 4], [-10, -len + 4]);
      gem(-11, -len - 12, 5, moon, bone);
      g.restore();
    }
    g.restore();
  }
  g.restore();
}
function eye(x, y, r, t, c) {
  g.save();
  g.translate(x, y);
  o(0, 0, r + 5, r * 0.82, ink);
  o(0, 0, r + 3, r * 0.74, gold);
  const blink = Math.max(0.09, Math.min(1, 7 + Math.sin(t * 2) * 7));
  g.scale(1, blink);
  o(0, 0, r, r * 0.61, '#fff9de');
  const u = Math.cos(t) * r * 0.23;
  o(u, 0, r * 0.52, r * 0.6, c);
  o(u, 0, r * 0.17, r * 0.55, ink);
  o(u - 2, -3, 2, 2, bone);
  g.restore();
}
export function orrery(phase, open) {
  g.save();
  g.translate(0, -28);
  g.rotate(state.time * 0.12);
  for (const r of [154, 164, 187]) {
    g.lineWidth = r === 164 ? 5 : 1.8;
    g.strokeStyle = r === 164 ? '#a96433' : sun;
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    g.rotate(tau / 24);
    if (i % 3 !== 0) {
      shard(0, -166, 20, 6, 0, gold, sun);
      continue;
    }
    g.save();
    g.translate(0, -164);
    const z = state.time + i;
    shard(0, -6, 44 + open * 28, 13, 0, phase > 2 ? '#b51e38' : gold, sun);
    l(gold, 3, [-27, -21], [0, 7], [27, -21]);
    eye(0, 0, 18, z, phase >= 3 ? '#cc233a' : '#34a9bc');
    g.restore();
  }
  g.restore();
}
export function riftBlades(phase, charge, pulse) {
  g.save();
  g.rotate(-state.time * 0.24);
  for (let k = 0; k < 6; k++) {
    g.rotate(tau / 6);
    g.save();
    g.translate(0, -158 - 14 * Math.sin(state.time * 2 + k) + 36 * charge - 20 * pulse);
    g.rotate(0.35 + 0.14 * Math.sin(state.time * 3 + k) - charge * 0.7 + pulse * 0.44);
    p('#0b0821', [-30, 22], [-45, -20], [-26, -54], [10, -68], [63, -53], [12, -44], [-7, -20], [17, 8]);
    p('#6744bb', [-31, 11], [-41, -20], [-26, -49], [7, -63], [53, -54], [6, -49], [-15, -19], [12, 6]);
    p('#93ebff', [-40, -17], [-26, -49], [7, -63], [53, -54], [5, -56], [-21, -43]);
    gem(-19, -21, 11, phase >= 3 ? '#fc3d95' : '#83fafb', '#ccafff');
    g.restore();
  }
  g.restore();
}
export function censer(wind) {
  pair((s) => {
    const t = state.time;
    g.translate(13, -41);
    g.rotate(wind ? -0.42 : 0.09 * Math.sin(t * 3 + s));
    l(ink, 7, [0, 16], [17, -21], [32, -25], [49, -21]);
    l(gold, 3, [0, 16], [17, -21], [32, -25], [49, -21]);
    gem(26, -23, 7, moon);
    g.translate(47, -21);
    g.rotate((wind ? 0.93 : 0.37) * Math.sin(t * (wind ? 8 : 3) + s * 0.4));
    for (let k = 0; k < 6; k++) {
      o(0, k * 4, 2.6, 4, ink);
      o(0, k * 4, 1.4, 2.6, sun);
    }
    g.translate(0, 23);
    o(0, 21, 4, 5, wind ? sun : gold);
    p(ink, [-14, 20], [-10, 12], [-9, 3], [0, -3], [9, 3], [10, 12], [14, 20]);
    p(gold, [-11, 18], [-8, 12], [-7, 4], [0, 0], [7, 4], [8, 12], [11, 18]);
    p('#935432', [0, 0], [7, 4], [8, 12], [11, 18], [3, 18]);
    l(sun, 2, [-10, 15], [9, 15]);
    gem(0, 9, 4, moon, ink);
  });
}
export function grove(e) {
  const t = state.time,
    wing = e.wing,
    c = ['#f59143', '#9ad3ff', '#8bf379'][wing],
    scale = wing === 2 ? 1.3 : 1;
  pair((s) => {
    g.scale(scale, scale);
    g.translate(17, -32);
    g.rotate(Math.sin(t * 2 + s) * 0.06);
    const a = [
      [0, 0],
      [38, -6],
      [55, -32],
      [80, -46],
      [90, -79],
    ];
    l('#24192a', 15, ...a);
    l('#784536', 10, ...a);
    l('#cea361', 3, ...a);
    for (let j = 1; j < 5; j++) {
      const [x, y] = a[j],
        b = Math.sin(t * 2 + j);
      shard(x, y, 27 + b * 4, 8, -0.33, c, '#f5ffa1');
      shard(x + 4, y, 29, 7, 1.83 + b * 0.18, c, '#d8ffae');
      if (wing === 1 || j === 3) {
        l(gold, 1.8, [x, y], [x + b * 5, y + 22]);
        gem(x + b * 5, y + 24, 7, c);
      }
      if (wing === 0) o(x - 6, y + 6, 8, 7, '#ea5831');
    }
  });
}
export function reapers(e, horror = false) {
  const t = state.time,
    amount = horror ? 3 : 2,
    heat = horror && e.phase !== 3 ? '#ae77ef' : '#ff455f';
  g.save();
  g.translate(e.x, e.y - 39);
  pair((s) => {
    for (let i = 0; i < amount; i++) {
      g.save();
      g.rotate(-0.58 + i * 0.61 + 0.095 * Math.sin(t * 2 + s + i));
      const reach = 110 + 12 * Math.sin(3 * t + i) + (e.windup > 0 ? 35 : 0);
      l(ink, 15, [24, 3], [75, 12], [reach, -25]);
      l('#773260', 9, [24, 3], [75, 12], [reach, -25]);
      g.translate(reach, -24);
      g.rotate(0.17 * Math.sin(t * 3 + s + i));
      p(ink, [-18, 11], [-12, -32], [34, -63], [67, -71], [36, -47], [15, -19], [25, 12]);
      p(heat, [-15, 7], [-10, -30], [34, -59], [60, -68], [32, -48], [10, -20], [20, 10]);
      p('#ffe6ae', [-10, -30], [34, -59], [60, -68], [39, -54], [-6, -24]);
      if (horror) eye(0, 0, 13, t + i, heat);
      else gem(0, 0, 16, heat);
      g.restore();
    }
  });
  g.restore();
}
export function titan(attack) {
  pair((s) => {
    g.translate(20, -15);
    g.rotate(attack ? -0.3 : 0.1 * Math.sin(state.time * 2 + s));
    shard(11, -8, 42, 10, 0.5, '#8d4db4', '#ffb6fc');
    shard(18, 3, 34, 10, 1.14, '#774688', '#ff91f7');
    p(ink, [-8, -3], [5, -21], [28, -9], [25, 9], [11, 20], [-3, 12]);
    p('#643577', [-6, -3], [6, -18], [25, -8], [22, 8], [11, 16], [1, 10]);
    gem(12, -1, 10, '#fe3880');
  });
}
