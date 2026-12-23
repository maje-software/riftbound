// Vorrakai. Each neck follows its own tell through recoil, lunge, impact and recovery.
import { hash2 } from '../core/math.js';
import { player, state } from '../core/state.js';
import { ctx, stillCanvas } from './canvas.js';
import { glow, shade } from './landscape.js';
import { beam } from './spellfront.js';
import { aerie } from '../world/aerie.js';

const { cos, sin, PI, min, max, hypot } = Math;
const tau = PI * 2;
const sides = [-1, 1];
const obsidian = `#150c1a`;
const gold = `#ffb447`;
const hot = `#fff19b`;
const deep = `#b52510`;
const unit = (e) => min(1, max(0, e));
function ease(value) {
  return (value = unit(value)) * value * (3 - 2 * value);
}
function path(colour, edge, ...coords) {
  ctx.beginPath();
  ctx.moveTo(coords[0], coords[1]);
  for (let e = 2; e < coords.length; e += 2) ctx.lineTo(coords[e], coords[e + 1]);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  edge && ((ctx.lineWidth = 1.75), (ctx.strokeStyle = edge), ctx.stroke());
}
function oval(x, y, rx, ry, colour, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, tau);
  ctx.fillStyle = colour;
  ctx.fill();
}
function rotate(x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  for (let e = 0; e < 8; e++) {
    let t = (e * 0.314 + time * 1.37) % 1,
      i = size * sin(e * 12.123 + t * 2) * 0.6,
      a = size * (1 - t);
    ctx.beginPath();
    ctx.moveTo(i - a, 0);
    ctx.quadraticCurveTo(i + a, -size * 0.94, i + sin(7 * t) * size * 0.52, -size * (0.8 + 2.12 * t));
    ctx.quadraticCurveTo(i + a * 0.5, -a * 1.4, i + a * 0.84, 0);
    ctx.fillStyle = e < 5 ? `#ff4805cb` : `#ffb815ce`;
    ctx.fill();
  }
  glow(0, -size, size * 2.3, `#ff6a03`, 0.68);
  ctx.restore();
}
function face(points, flipped = false) {
  let [n, r, i, a, o, s] = points;
  ctx.beginPath();
  ctx.moveTo(n, r);
  ctx.quadraticCurveTo(i, a, o, s);
  ctx.quadraticCurveTo(i + 6, a + 24, n + 24, r + 7);
  ctx.closePath();
  ctx.fillStyle = flipped ? `#ab692d` : `#2b1824`;
  ctx.strokeStyle = obsidian;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(n + 4, r);
  ctx.quadraticCurveTo(i, a, o, s);
  ctx.quadraticCurveTo(i + 5, a + 9, n + 13, r + 2);
  ctx.fillStyle = flipped ? `#ffde85` : `#a2543d`;
  ctx.fill();
}
function head(index, time, open, strike) {
  let i = index === 0,
    a = index === 2,
    o = i ? 49 : a ? 30 : 39,
    s = i ? `#544051` : a ? `#6e1c29` : `#883423`,
    c = i ? `#b08779` : a ? `#fd7035` : `#ffad41`;
  rotate(0, -32, 20 + strike * 12, time);
  for (let e of sides) {
    ctx.save();
    ctx.scale(e, 1);
    if (i) {
      (ctx.beginPath(),
        ctx.moveTo(25, -18),
        ctx.bezierCurveTo(133, -126, 105, 102, 46, 17),
        ctx.quadraticCurveTo(91, 28, 66, -24),
        ctx.quadraticCurveTo(57, -44, 46, 1),
        ctx.closePath(),
        (ctx.fillStyle = `#362432`),
        (ctx.strokeStyle = obsidian),
        (ctx.lineWidth = 4),
        ctx.fill(),
        ctx.stroke());
      for (let e = 0; e < 9; e++) {
        let t = e * 0.375 - 1.46,
          n = 66 + 19 * cos(t),
          r = -9 + 44 * sin(t);
        path(e % 3 == 1 ? gold : `#a56845`, null, n, r, n - 12 * cos(t), r - 15 * sin(t), n - 4 * sin(t), r + 4 * cos(t));
      }
      face([32, -25, 46, -38, 48, -75]);
    } else if (a) {
      path(`#391320`, obsidian, 8, -38, 43, -69, 76, -54, 63, 2, 28, 61, 18, 40);
      for (let e = 0; e < 5; e++) {
        let t = -52 + 19 * e;
        (path(e % 2 ? `#892029` : `#ba3623`, obsidian, 22, t, 68 - e * 7, t - 8, 25, t + 17),
          path(c, null, 26, t + 4, 64 - e * 7, t - 6, 32, t + 8));
      }
      face([9, -39, 23, -56, 47, -83], true);
    } else {
      for (let e = 0; e < 3; e++) face([6 + 14 * e, -35 + 12 * e, 14 + e * 39, -62 + e * 7, 16 + 39 * e, -113 + 35 * e], e === 1);
      path(`#fca62a`, obsidian, 3, -28, 14, -84, 20, -49, 32, -71, 34, -24);
    }
    ctx.restore();
  }
  let l = open * (a ? 39 : 28);
  oval(0, 17 + l * 0.36, o * 0.86, 25 + l * 0.73, obsidian);
  oval(0, 28 + l * 0.38, o * 0.68, 13 + l * 0.72, deep);
  oval(0, 31 + l * 0.47, o * 0.44, 9 + l * 0.52, `#ff971e`);
  for (let e of sides)
    (ctx.save(),
      ctx.scale(e, 1),
      path(s, obsidian, -2, 42 + l, o * 0.81, 26 + l * 0.75, o * 0.5, 51 + l, 0, 59 + l),
      path(`#ffd69a`, obsidian, o * 0.49, 42 + l, o * 0.78, 12 + l, o * 0.71, 41 + l),
      ctx.restore());
  let u = o / 41;
  ctx.save();
  ctx.scale(u, i ? 0.88 : 1);
  for (let e of sides) {
    ctx.save();
    ctx.scale(e, 1);
    path(s, obsidian, -2, -47, 29, -44, 50, -17, 45, 9, 29, 28, -2, 24);
    path(`#251323`, obsidian, 25, -16, 65, -33, 48, -4, 66, -8, 39, 26, 23, 17);
    path(c, null, 29, -15, 61, -29, 38, -9);
    path(`#fa541c`, null, 14, -17, 30, -30, 24, -14, 47, -5, 30, -9, 22, 11);
    path(`#150d18`, null, 5, -10, 41, -21, 25, 1, 9, 5);
    oval(20, -7, 13, 5 + strike * 2, hot, -0.45);
    oval(21, -8, 1.6, 5, obsidian);
    glow(20, -8, 17 + strike * 10, `#ff8400`, 0.74);
    path(s, obsidian, 1, -29, 21, -41, 44, -23, 32, -21, 10, -10);
    path(c, null, 10, -15, 21, -38, 36, -25, 23, -27);
    for (let e = 0; e < 3; e++) {
      let t = 8 + e * 9;
      path(e === 2 ? hot : `#d09156`, obsidian, t - 5, 19, t + 5, 13, t - 2, 36 + e * 3 + (e === 2 && a ? 28 : 0));
    }
    ctx.restore();
  }
  path(`#3b2029`, obsidian, -24, 14, -10, -8, 0, -30, 10, -8, 24, 14, 18, 28, 0, 35, -18, 28);
  path(c, null, 0, -26, 10, -4, 0, 11, -7, -4);
  path(`#190e1b`, obsidian, -22, 18, 0, 8, 22, 18, 16, 27, 0, 33, -16, 27);
  for (let e of sides) oval(11 * e, 20, 6, 2.5, strike > 0.5 ? hot : `#ef521c`, -0.5 * e);
  index === 1
    ? (path(obsidian, gold, 0, -63, 10, -44, 0, -28, -10, -44), oval(0, -44, 5, 10, hot), glow(0, -44, 24, `#ffa114`, 0.65))
    : i &&
      (path(`#593445`, obsidian, -26, -46, 0, -70, 26, -46, 0, -24), path(`#d48e64`, null, -23, -46, 0, -66, 3, -56, 0, -28));
  ctx.restore();
}
let texture;
function body() {
  if (texture) return texture;
  texture = stillCanvas(80, 768);
  let e = texture.getContext(`2d`),
    t = e.createImageData(80, 768),
    n = [
      [55, 13, 26],
      [130, 22, 18],
      [198, 41, 6],
      [255, 89, 6],
      [255, 157, 12],
      [255, 215, 59],
      [255, 245, 164],
    ];
  for (let e = 0; e < 384; e++) {
    let r = (tau * e) / 384;
    for (let i = 0; i < 80; i++) {
      let a = (i - 40) / 40,
        o = a + 0.16 * sin(r * 6 + a * 5) + 0.17 * sin(2 * r - a * 3),
        s = 0.16 * cos(o * 14 + sin(r * 6) * 3) + 0.07 * cos(o * 25 - r * 13) + 0.08 * sin(42 * a + sin(r * 24) * 1.6),
        c = unit(0.86 - 0.63 * Math.abs(a) + 0.135 * sin(r * 5 + a * 11) + s + 0.07 * hash2(i, e)) * 5.999,
        l = Math.floor(c),
        u = (e * 80 + i) * 4;
      for (let e = 0; e < 3; e++) t.data[u + e] = n[l][e] + (n[l + 1][e] - n[l][e]) * (c - l);
      t.data[u + 3] = 255;
    }
  }
  return (t.data.copyWithin(122880, 0, 122880), e.putImageData(t, 0, 0), texture);
}
function neck(index, x, y, time, pulse) {
  let a = index - 1,
    o = index === 0 ? 39 : index === 1 ? 43 : 30,
    s = hypot(x, y),
    c = min(31, 13 + Math.floor(s / 38)),
    l = a * 142 + sin(time * 2 + index) * 23,
    u = a * 108 + cos(time * 1.9 + index) * 24,
    d = [];
  for (let e = 0; e <= c; e++) {
    let r = e / c,
      i = 1 - r,
      o = sin(r * PI);
    d.push({ x: a * 18 * i + x * r + o * (l * i + u * r), y: -35 * i + y * r - 78 * o });
  }
  ctx.lineCap = `round`;
  ctx.lineJoin = `round`;
  ctx.beginPath();
  for (let e of d) ctx.lineTo(e.x, e.y);
  for (let [e, t] of [
    [obsidian, o * 2.16],
    [`#a02215`, o * 2],
    [`#fe590f`, o * 1.57],
    [gold, o * 0.88],
  ])
    ((ctx.strokeStyle = e), (ctx.lineWidth = t), ctx.stroke());
  let f = body(),
    p = (time * 126 + pulse * 52) % 384;
  for (let e = 1; e < d.length; e++) {
    let t = d[e],
      n = d[e - 1],
      a = hypot(t.x - n.x, t.y - n.y),
      s = Math.atan2(t.y - n.y, t.x - n.x) + PI / 2,
      c = o * (0.78 + 0.065 * sin(time * 8 - e * 0.83) + pulse * 0.06);
    p = (p + 384 - a) % 384;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(s);
    ctx.drawImage(f, 0, p, 80, a + 2, -c, -1, 2 * c, a + 2);
    ctx.restore();
  }
  for (let t = 0; t < 14; t++) {
    let n = ((t / 14 + time * 0.62) % 1) * c,
      i = Math.floor(n),
      a = n - i,
      s = d[i],
      l = d[i + 1];
    oval(s.x + (l.x - s.x) * a + o * 0.18 * cos(t * 21 + time * 4), s.y + (l.y - s.y) * a, 1 + 2 * hash2(index, t), 4, hot);
  }
  for (let t = 1; t < d.length; t++) {
    let n = d[t],
      a = d[t - 1],
      s = Math.atan2(n.y - a.y, n.x - a.x) + PI / 2,
      c = sin(t * 0.89 - time * 7 + index * 4),
      l = o * (1 + 0.1 * c + 0.16 * pulse);
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(s);
    let u = max(12, hypot(n.x - a.x, n.y - a.y));
    for (let e of sides) {
      ctx.save();
      ctx.scale(e, 1);
      let n = l * (0.39 + 0.115 * sin(t + time * 4 + e));
      path(
        t % 3 ? `#3d1926` : `#512634`,
        obsidian,
        n,
        0,
        l * 0.82,
        -u * 0.78,
        l * 1.09,
        -u * 0.25,
        l * 0.9,
        u * 0.55,
        l * 0.41,
        u * 0.73,
      );
      path(`#91412a`, null, n + 2, 0, l * 0.78, -u * 0.6, l * 0.88, -u * 0.3, l * 0.52, 2);
      path(c > 0.5 ? hot : `#ed4411`, null, n, u * 0.1, l * 0.65, u * 0.44, l * 0.49, u * 0.45);
      (t + e) % 3 == 0 && face([l * 0.6, -1, l * 1.1, 1, l * 1.46, -u - 7]);
      ctx.restore();
    }
    ctx.restore();
  }
}
function molten(time, pulse) {
  let n = 0.9 + 0.06 * sin(time * 6) + 0.055 * sin(time * 12);
  ctx.save();
  ctx.scale(1, n);
  oval(0, -12, 104, 82, obsidian);
  for (let t = 0; t < 28; t++) {
    let n = t * 2.399 + time * 0.38,
      r = 42 + 16 * sin(time * 3 + t);
    oval(cos(n) * r, sin(n) * r - 13, 39, 28, t % 3 ? `#f14207` : `#fda129`, n);
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -17, 69, 84, 0, 0, tau);
  ctx.clip();
  ctx.drawImage(body(), 0, (time * 124) % 384, 80, 158, -75, -108, 150, 183);
  ctx.restore();
  for (let e of sides) {
    ctx.save();
    ctx.scale(e, 1);
    for (let e = 0; e < 6; e++) {
      let t = 52 + sin(e * 0.71) * 51,
        n = -80 + e * 27;
      path(`#43232f`, obsidian, 23, n + 18, t, n - 28, t + 20, n, 27, n + 40);
      path(`#1c1322`, obsidian, 28, n + 26, t + 16, n - 10, t - 11, n + 21);
      path(`#b9572b`, null, 29, n + 15, t, n - 22, t - 15, n);
    }
    ctx.restore();
  }
  for (let t = 0; t < 16; t++) {
    let n = t * 2.4 + sin(time * 1.7 + t) * 0.21;
    oval(cos(n) * 47, sin(n) * 58 - 6, 2.3, 3.6, t % 3 == 1 ? hot : `#ff8c11`, n);
  }
  glow(0, 0, 111, `#ff4f04`, 0.59);
  path(`#94182a`, gold, 0, -62, 40, -11, 0, 43, -40, -11);
  path(pulse > 0 ? `#fff9ed` : gold, obsidian, 0, -51, 29, -11, 0, 34, -29, -11);
  path(`#fffed4`, null, 0, -41, 16, -10, 0, 16, -9, -9);
  ctx.restore();
}
export function vorrakai(boss, death = 0, idle = false) {
  let r = state.time,
    i = (idle ? 0.79 : ease(boss.anim / 0.93)) * (1 - ease(death));
  ctx.save();
  ctx.translate(boss.x, boss.y);
  shade(0, 2, 142, 62);
  glow(0, -18, 188, `#ff470f`, 0.58);
  i < 1 && rotate(0, -2, 58 * (1 - i), r);
  ctx.scale(0.48 + 0.52 * i, 0.12 + 0.88 * i);
  hypot(player.x - boss.x, player.y - boss.y) < 122 && (ctx.globalAlpha *= 0.76);
  let a = [];
  for (let t of [1, 0, 2]) {
    let i = aerie.marks.find((e) => !e.echo && e.head === t),
      o = i ? i.age - i.wait : -2,
      s = i ? ease(i.age / i.wait) * (1 - ease(o / 0.28)) : 0,
      c = ease((o + 0.131) / 0.131) * (1 - ease((o - 0.02) / 0.26)),
      l = idle ? 0 : 0.08 + ease((o + 0.54) / 0.32) * (1 - ease((o + 0.06) / 0.065)),
      u = t - 1,
      d = u * 182 + sin(1.87 * r + t * 4) * 23 + u * 18 * s,
      f = -176 + cos(r * 2.1 + t * 2) * 13 - (u ? 0 : 119) - 35 * s;
    if (i) {
      let t = i.type === `cleaver` ? min(1, o * 6) * 135 : 0;
      d += (i.x + t * cos(i.a) - boss.x - d) * c;
      f += (i.y + t * sin(i.a) - boss.y - f - 28) * c;
    }
    ctx.save();
    c > 0.1 && (ctx.globalAlpha *= 0.81);
    neck(t, d, f, r + t * 0.62, s);
    ctx.restore();
    a.push({ i: t, x: d, y: f, load: s, lunge: c, open: l, angle: u * 0.18 + sin(r * 2 + t) * 0.08 });
  }
  molten(r, boss.hit);
  for (let t of a)
    (ctx.save(),
      ctx.translate(t.x, t.y),
      hypot(boss.x + t.x - player.x, boss.y + t.y - player.y) < 100 && (ctx.globalAlpha *= 0.6),
      ctx.rotate(t.angle),
      ctx.scale(1 + t.lunge * 0.16, 1 + t.lunge * 0.16),
      head(t.i, r + t.i * 0.56, t.open, t.load),
      t.load > 0.5 && glow(0, 27, 51, `#fff49e`, 0.8 * t.load),
      ctx.restore());
  ctx.restore();
}
let broken; // the dashed ring of a mark, at radius 1
function echo(mark, edge) {
  let n = unit(mark.age / mark.wait),
    r = mark.age >= mark.wait,
    i = unit((mark.age - mark.wait) / mark.life);
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.globalAlpha = r ? 1 - i : 1;
  if (!edge) {
    if (r) {
      (glow(0, 0, mark.r * 1.45, `#ff581a`, 0.86), rotate(0, 3, mark.r * (0.69 - 0.37 * i), mark.age));
      for (let t = 0; t < 23; t++) {
        let n = t * 2.4,
          r = mark.r * (0.43 + hash2(t, 17) * 0.62) * i;
        oval(cos(n) * r, sin(n) * r - 67 * sin(i * PI), 2, 8, t % 3 ? hot : `#ee5612`, n);
      }
    } else {
      let t = mark.r * (0.22 + 0.78 * n);
      glow(0, 0, t * 1.13, `#ff611a`, 0.28 + 0.46 * n);
      for (let r = 0; r < 7; r++) {
        let i = (r * tau) / 7 + mark.a;
        (ctx.beginPath(),
          ctx.moveTo(0, 0),
          ctx.lineTo(cos(i) * t * 0.5, sin(i) * t * 0.5),
          ctx.lineTo(cos(i + 0.29) * t * 0.64, sin(i + 0.29) * t * 0.64),
          ctx.lineTo(cos(i) * t, sin(i) * t),
          (ctx.strokeStyle = `#ffab39`),
          (ctx.lineWidth = 1.2 + 1.7 * n),
          ctx.stroke());
      }
      for (let e = 0; e < 4; e++) {
        let n = e * 1.57 + 0.3;
        oval(cos(n) * t * 0.22, sin(n) * t * 0.22, 5, 4, `#ffc647`, n);
      }
    }
  }
  if (!r) {
    // Eighteen dashes round the mark (no setLineDash: render/dashes.js), then how much of the warning has passed.
    if (!broken) {
      broken = new Path2D();
      for (let i = 0; i < 18; i++) {
        const from = (i * tau) / 18;
        broken.moveTo(cos(from), sin(from));
        broken.arc(0, 0, 1, from, from + (tau / 18) * 0.71);
      }
    }
    ctx.lineCap = 'butt';
    ctx.save();
    ctx.scale(mark.r, mark.r);
    ctx.strokeStyle = '#240f17';
    ctx.lineWidth = 5 / mark.r;
    ctx.stroke(broken);
    ctx.lineWidth = 2.5 / mark.r;
    ctx.strokeStyle = n > 0.81 ? '#fff5af' : '#ffb54e';
    ctx.stroke(broken);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, mark.r - 6, -PI / 2, -PI / 2 + n * tau);
    ctx.strokeStyle = '#fff1a8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
export function throatMark(mark, edge) {
  if (mark.echo) return echo(mark, edge);
  let n = unit(mark.age / mark.wait),
    r = mark.age >= mark.wait,
    i = unit((mark.age - mark.wait) / mark.life),
    a = r ? `#fff2af` : [`#ff8b28`, `#ff5359`, `#ef59ef`][mark.head];
  ctx.save();
  ctx.translate(mark.x, mark.y);
  ctx.rotate(mark.a);
  ctx.globalAlpha = r ? 1 - i : 1;
  if (mark.type === `fissure` || mark.type === `cleaver`) {
    let i = mark.type === `fissure` ? 2 : 1;
    for (let o = 0; o < i; o++) {
      let i = mark.r;
      if (!edge) beam(mark.type === 'cleaver' ? 'magma' : 'kiln', -1400, 2800, i, n, r);
      ctx.fillStyle = a;
      for (let e of sides) ctx.fillRect(-1400, e * i - 1.6, 2800, 3.2);
      ctx.rotate(PI / 2);
    }
  } else
    (ctx.beginPath(),
      ctx.arc(0, 0, mark.r, 0, tau),
      mark.wide && (ctx.moveTo(mark.wide, 0), ctx.arc(0, 0, mark.wide, 0, tau)),
      edge || ((ctx.fillStyle = r ? `#ff9911cf` : a + `4e`), ctx.fill(`evenodd`)),
      (ctx.strokeStyle = a),
      (ctx.lineWidth = 4),
      ctx.stroke(),
      r ||
        (ctx.beginPath(),
        ctx.arc(0, 0, mark.r + 6, -PI / 2, -PI / 2 + tau * n),
        (ctx.lineWidth = 4),
        (ctx.strokeStyle = hot),
        ctx.stroke()));
  if (r)
    for (let e = 0; e < 26; e++) {
      let t = e * 2.4,
        n = 32 + hash2(e, 5) * 94;
      oval(cos(t) * n * i, sin(t) * n * i - 49 * sin(PI * i), 2, 5, e % 2 ? hot : `#fd6011`, t);
    }
  ctx.restore();
}
