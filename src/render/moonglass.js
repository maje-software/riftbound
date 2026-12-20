// The creatures, star dial and roadside lanterns of Moonglass Reach. Local drawing coordinates face east.
import { ctx as g, cam, W, H } from './canvas.js';
import { glowing, line, oval, shape } from './horses.js';
const night = '#201b39',
  teal = '#74ede2',
  brass = '#f3bb65',
  sky = '#d4ffff';
function gem(x, y, r, c) {
  shape(night, [x - r - 1, y], [x, y - r * 1.6 - 1], [x + r + 1, y], [x, y + r * 1.4]);
  shape(c, [x - r, y], [x, y - r * 1.6], [x + r, y], [x, y + r]);
  shape(sky, [x - r * 0.6, y], [x, y - r * 1.4], [x, y + r * 0.58]);
}
function wings(t, span, active) {
  for (const d of [-1, 1]) {
    g.save();
    g.rotate(d * 0.27 - 0.18);
    g.scale(d * span * (0.72 + 0.24 * Math.sin(t * (active ? 15 : 8))), span);
    shape(night, [0, 0], [9, -29], [31, -40], [40, -41], [31, -11], [24, -6], [30, 7], [22, 23], [8, 10]);
    shape('#8678cf', [2, 0], [11, -27], [36, -38], [28, -12], [18, -4], [26, 7], [22, 19], [9, 7]);
    shape(teal, [9, -11], [12, -25], [34, -36], [23, -24]);
    shape('#bbf7ec', [3, 0], [21, -5], [25, 6], [14, 2], [21, 15]);
    line(night, 1.8, [3, -2], [15, -17], [31, -31]);
    gem(22, -14, 4, brass);
    gem(18, 8, 2, night);
    g.restore();
  }
}
export function moth(_, t, hit, act) {
  g.translate(0, -10 + Math.sin(t * 3) * 4);
  wings(t, 0.92, !!act);
  oval(0, 0, 8, 19, night);
  oval(0, 0, 5, 15, hit ? '#fff' : '#af8cff');
  for (const d of [-1, 1]) line(brass, 1.4, [0, -14], [d * 9, -25], [d * 13, -24]);
  oval(1, -11, 10, 8, night);
  oval(6, -12, 4, 2, teal);
  glowing(teal, 10, () => gem(0, 7, 5, teal));
}
export function mirrorback(_, t, hit, act) {
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 12,
      y = 12 + Math.cos(t * 6 + i * 3) * 3;
    line(night, 5, [x, 0], [x * 1.6, y - 5], [x * 1.7, y]);
  }
  oval(0, -3, 25, 15, night);
  oval(-1, -7, 24, 14, hit ? sky : '#367679');
  for (let i = 0; i < 5; i++) {
    const x = i * 8 - 17;
    gem(x, -13 - Math.sin(i * 0.9) * 6, 6 + Math.cos(t * 3 + i), i % 2 ? '#b0c7fa' : teal);
  }
  oval(20, 0, 10, 9, night);
  oval(24, -2, 4, 2, act ? '#ff9073' : brass);
  line(sky, 3, [20, 4], [31, 6], [35, -2]);
}
export function orris(_, t, hit, act) {
  const light = act ? '#ff9752' : teal;
  g.translate(0, -13 + Math.cos(t * 3) * 3);
  for (const d of [-1, 1]) {
    g.save();
    g.rotate(t * d * 0.8);
    g.strokeStyle = d < 0 ? brass : '#7dded3';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, -1, 27, 19, 0, 0, 6.29);
    g.stroke();
    gem(27, 0, 4, light);
    gem(-27, 0, 3, brass);
    g.restore();
  }
  for (const d of [-1, 1]) {
    const y = Math.sin(t * 4 + d) * 3;
    shape(night, [d * 3, -3], [d * 18, -4], [d * 13, 14], [d * 21, 28 + y], [d * 2, 22]);
    shape('#734b8a', [d * 5, -2], [d * 16, 2], [d * 10, 13], [d * 17, 24 + y], [d * 6, 17]);
    shape(brass, [d * 8, -12], [d * 24, -18 + y], [d * 20, -3], [d * 12, 2]);
    gem(24 * d, 6 - y, 6, light);
  }
  oval(0, -12, 14, 16, night);
  oval(0, -13, 11, 12, brass);
  oval(0, -13, 9, 10, '#234755');
  glowing(light, 14, () => oval(1, -13, 8, 8, hit ? 'white' : light));
  oval(3, -13, 2.4, 7, night);
  shape(brass, [-10, -23], [-12, -35], [-5, -30], [0, -42], [6, -30], [13, -35], [10, -23]);
  gem(0, 5, 6, light);
}
export function exotic(kind, t, gait, hit, stride) {
  const lynx = kind === 'lynx',
    boar = kind === 'boar',
    color = hit ? sky : boar ? '#aa5232' : lynx ? '#6463a7' : '#407e8d';
  const f = stride ?? t * 10;
  const bob = (1 - Math.cos(f)) * (boar ? 1.25 : 1.82) * gait + Math.sin(t * 2.3) * (1 - gait) * 0.69;
  g.translate(0, -bob);
  if (!boar) line(night, 6, [-15, 1], [-28, -4], [-36, -16 + Math.sin(t * 4) * 6], [-46, -11 + Math.sin(t * 4) * 8]);
  if (kind === 'glasswing') {
    g.save();
    g.translate(-11, -3);
    g.rotate(-0.52);
    wings(t, 0.8, true);
    g.restore();
  }
  for (let i = 0; i < 4; i++) {
    const x = [-19, 11, -12, 17][i],
      a = f + [0.81, 3.46, 0, 2.57][i],
      dx = Math.sin(a) * gait * (boar ? 6 : 12),
      up = Math.max(0, Math.cos(a)) * gait,
      foot = 20 + bob - up * (boar ? 6 : 10) - (i < 2 ? 2 : 0);
    const knee = [x + 0.4 * dx + Math.sign(x) * (1.7 + 3.1 * up), 9 - 3 * up];
    const paw = [x + dx, foot];
    line(night, 7, [x, 0], knee, paw);
    line(i < 2 ? night : color, 4, [x, 0], knee, paw);
    oval(x + dx + 1, foot, 4, 2, brass);
  }
  oval(0, 0, 29, boar ? 17 : 13, night);
  oval(0, -1, 27, boar ? 15 : 11, color);
  if (boar) for (let i = -4; i <= 4; i++) shape('#592c38', [i * 5, -8], [i * 5 - 9, -19 - Math.cos(i) * 4], [i * 5 + 5, -9]);
  if (lynx) for (let i = -3; i <= 3; i++) oval(i * 6, 3, 2, 3, '#27224e', 0.5);
  g.save();
  g.translate(22, -7 + Math.cos(t * 3) * 1.5 + Math.sin(f - 0.5) * 2 * gait);
  g.rotate(-0.09 * Math.sin(f) * gait);
  for (const d of [-1, 1]) shape(night, [d * 11, 2], [d * 14, -19], [0, -6]);
  oval(1, 0, 14, 12, night);
  oval(2, 0, 12, 10, color);
  oval(9, 3, boar ? 10 : 7, 6, boar ? '#e1956d' : '#ccc6f8');
  if (boar) shape(sky, [5, 6], [17, 8], [23, -7], [15, 2]);
  oval(6, -4, 4, 2, boar ? brass : teal);
  gem(-4, -5, 4, brass);
  g.restore();
  line(night, 6, [-11, -9], [-9, 10], [5, 11], [11, -10]);
  line(brass, 2, [-11, -9], [-9, 10], [5, 11], [11, -10]);
  gem(0, 9, 4, teal);
  return bob;
}
export function observatory(t) {
  if (cam.x > 12500 || cam.x + W < 8900 || cam.y > 8050 || cam.y + H < 6610) return;
  g.save();
  g.translate(11830, 7520);
  g.scale(1, 0.63);
  for (const r of [186, 178, 125, 50]) {
    g.strokeStyle = r === 178 ? '#ffdc8eaa' : '#41335d99';
    g.lineWidth = r === 178 ? 2 : 9;
    g.beginPath();
    g.arc(0, 0, r, 0, 6.29);
    g.stroke();
  }
  for (let i = 0; i < 32; i++) {
    g.rotate(Math.PI / 16);
    line(brass, 2, [132, 0], [i % 4 ? 142 : 170, 0]);
    if (i % 4 === 0) gem(152, 0, 8, teal);
  }
  g.rotate(t * 0.16);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    shape('#a7fdf68a', [0, 17], [104, 0], [0, -17]);
  }
  g.restore();
  for (const x of [9240, 9480, 9820, 10260, 10680, 11100, 11510, 11960]) {
    const y = 7380 + Math.sin(x) * 68;
    g.save();
    g.translate(x, y);
    oval(0, 0, 25, 8, '#131a2f6e');
    shape(night, [-16, 0], [-9, -12], [-5, -48], [6, -48], [9, -12], [16, 0]);
    line(brass, 3, [-9, -12], [9, -12]);
    for (const d of [-1, 1]) line(brass, 3, [0, -36], [d * 14, -52], [d * 14, -69]);
    glowing(teal, 16, () => gem(0, -58 + Math.sin(t * 2 + x) * 4, 9, teal));
    g.restore();
  }
}
