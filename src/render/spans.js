// Profiled masonry, stepped approaches and pierced natural arches. Both road levels use the simulation's support heights.
import { spans, spanAt, riseAt } from '../world/spans.js';
import { terrainZ } from '../world/elevation.js';
import { state, player } from '../core/state.js';
import { hash2 } from '../core/math.js';
import { ctx, W, H, cam } from './canvas.js';

const materials = {
  abbey: [`#282137`, `#564355`, `#907167`, `#c3a580`, `#ebcf97`, `#ffb638`],
  basalt: [`#231925`, `#412a37`, `#805054`, `#ae7664`, `#d09569`, `#ff5e1b`],
  root: [`#162733`, `#25393c`, `#515b43`, `#839458`, `#b7be75`, `#b3ef6a`],
  ice: [`#192840`, `#324c72`, `#6482a5`, `#8fc4d3`, `#d2edfa`, `#98ecff`],
};
function poly(c, ...pts) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (const p of pts) ctx.lineTo(...p);
  ctx.closePath();
  ctx.fill();
}
function line(c, w, ...pts) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (const p of pts) ctx.lineTo(...p);
  ctx.stroke();
}
function stone(x, y, r, c, w) {
  const d = hash2(x, y);
  poly(
    c,
    [x - r, y + 7],
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r, y - 3],
    [x + r * 0.38, y + r * 0.22],
  );
  poly(
    w,
    [x - r * 0.77, y - r * 0.66],
    [x - r * 0.44, y - r],
    [x + r * 0.46, y - r * 0.78],
    [x + r * 0.22, y - r * d * 0.59],
    [x - r * 0.33, y - r * 0.43],
  );
}
function lamp(x, y, c, seed) {
  const t = state.time,
    h = 7 * Math.sin(t * 4 + seed);
  poly(c[0], [x - 12, y + 1], [x - 4, y - 25], [x + 5, y - 25], [x + 11, y + 1]);
  ctx.fillStyle = c[4];
  ctx.fillRect(x - 11, y - 21, 22, 6);
  ctx.fillStyle = c[1];
  ctx.fillRect(x - 8, y - 33, 16, 12);
  poly(c[0], [x - 12, y - 33], [x, y - 51], [x + 12, y - 33]);
  ctx.fillStyle = c[5];
  ctx.fillRect(x - 5, y - 33, 10, 10);
  const blur = ctx.createRadialGradient(x, y - 29, 2, x, y - 29, 52 + h);
  blur.addColorStop(0, '#fffcdcdd');
  blur.addColorStop(0.27, c[5] + '9c');
  blur.addColorStop(1, c[5] + '00');
  ctx.fillStyle = blur;
  ctx.fillRect(x - 60, y - 89, 120, 120);
}
function flag(x, y, c, seed) {
  line(c[0], 6, [x, y], [x, y - 97]);
  line(c[4], 2, [x - 1, y], [x - 1, y - 96]);
  for (let i = 0; i < 9; i++) {
    const uv = (j, k) => [x + j * 7, y - 91 + Math.sin(j * 0.6 - state.time * 3 + seed) * j * 0.76 + k];
    poly(
      i === 1 || i === 6 ? c[4] : i % 6 < 3 ? '#a62d42' : '#841f34',
      uv(i, 0),
      uv(i + 1, 0),
      uv(i + 1, i === 8 ? 10 : 24),
      uv(i, 24),
    );
  }
  stone(x, y - 98, 6, c[5], c[4]);
}
function gemRune(x, y, c) {
  poly('#28162e', [x - 14, y], [x, y - 23], [x + 14, y], [x, y + 23]);
  poly(c, [x - 8, y], [x, y - 17], [x + 8, y], [x, y + 17]);
  line('#ffffff', 2, [x - 7, y], [x, y - 15], [x + 6, y]);
}
function vault(span) {
  let t = materials[span.style],
    n = span.style !== `abbey`,
    r = span.h / 2,
    i = (t, n) => terrainZ(span.cx + t, span.cy + n),
    a = (t, n, r = 0) => [t, n - i(t, n) - riseAt(span, span.cx + t) + r],
    o = (e, t) => [e, t - i(e, t)],
    s = 2 * Math.ceil(span.len / 35),
    c = (2 * span.len) / s;
  ctx.save();
  ctx.lineJoin = `round`;
  ctx.translate(span.cx, span.cy);
  let l = span.lane.map((e) => o(e.x, e.y));
  ctx.lineCap = `round`;
  for (let [e, t] of [
    [76, `12`],
    [66, `24`],
    [55, `36`],
    [46, `40`],
  ])
    line(`#ad9275` + t, e, ...l);
  for (let t of [-11, 11]) {
    let n = span.lane.map((e) => o(e.x - e.dy * t, e.y + e.dx * t));
    line(`#53403730`, 5, ...n);
    line(`#f2ddae21`, 1.5, ...n.map(([e, t]) => [e, t + 3]));
  }
  ctx.lineCap = `butt`;
  for (let t = 0; t < s; t++) {
    let n = -span.len + t * c,
      i = n + c;
    poly(`#10132958`, o(n, -r), o(i, -r), o(i, r + 19), o(n, r + 19));
  }
  let u = span.half - 14;
  for (let s of [-r + 8, r]) {
    for (let i of [-1, 1])
      for (let c = 0; c < 13; c++) {
        let l = (u + 26 + (c * (span.len - u - 26)) / 13) * i,
          d = (u + 26 + ((c + 1) * (span.len - u - 26)) / 13) * i;
        poly(s < r ? t[0] : t[1], a(l, s), a(d, s), o(d, s), o(l, s));
        if (s < r) continue;
        let f = Math.ceil((o(l, s)[1] - a(l, s)[1]) / 18);
        for (let e = 0; e < f; e++) {
          let [r, a] = o((l + d) / 2, s);
          if (n) stone(r + i * 3, a - 19 * e, 11 + hash2(e, c) * 7, hash2(c, e) < 0.6 ? t[1] : t[2], t[2]);
          else {
            let n = Math.min(l, d);
            ctx.fillStyle = t[(e + c) % 3 == 2 ? 1 : 2];
            ctx.fillRect(n, a - 18 * e - 17, Math.abs(l - d) - 1, 16);
            ctx.fillStyle = t[0] + `93`;
            ctx.fillRect(n, a - 18 * e - 3, Math.abs(l - d), 3);
          }
        }
      }
    let c = (t, n) => {
      let r = (Math.PI * t) / 22,
        a = Math.cos(r) * (u + n);
      return [a, s - i(a, s) - Math.sin(r) * (span.rise - 38 + n)];
    };
    for (let e = 0; e < 22; e++)
      (poly(t[0], c(e, 0), c(e + 1, 0), a(c(e + 1, 0)[0], s), a(c(e, 0)[0], s)),
        poly(t[1], c(e, 20), c(e + 1, 20), a(c(e + 1, 20)[0], s), a(c(e, 20)[0], s)));
    for (let e = 0; e < 22; e++) {
      let n = [c(e, 0), c(e, 27), c(e + 1, 27), c(e + 1, 0)];
      poly(t[e === 10 || e === 11 ? 4 : 2 + (e % 2)], ...n);
      line(t[0], 1.8, n[0], n[1], n[2]);
      line(t[4], 2, n[1], n[2]);
    }
  }
  for (let i = 0; i < s; i++) {
    let o = -span.len + i * c,
      s = o + c;
    poly(t[1], a(o, -r, -5), a(s, -r, -5), a(s, r, 15), a(o, r, 15));
    poly(t[2], a(o, -r), a(s, -r), a(s, r), a(o, r));
    for (let e = 0; e < 5; e++) {
      let c = -r + (e * 2 * r) / 5,
        l = c + (2 * r) / 5,
        u = hash2(e, i),
        d = e % 2 == 0 ? o : (o + s) / 2;
      poly(t[3] + (u < 0.32 ? `99` : `d6`), a(o, c + 1), a(s, c + 1), a(s, l), a(o, l));
      line(t[1] + `65`, 1.2, a(d, c), a(d, l));
      line(t[4] + `56`, 1.4, a(d + 1.6, c + 1), a(d + 1.6, l));
      if (!n && (e === 0 || e === 4)) {
        let n = e === 0 ? l - 6 : c + 5;
        line(t[4] + `c9`, 3, a(o, n), a(s, n));
      }
      n && u < 0.12 && line(t[1] + `70`, 1.3, a(d, c + 6), a(d + 8, l - 11), a(d + 5, l - 5));
    }
    for (let e of [-r, r])
      (poly(t[2], a(o, e, -7), a(s - 1, e, -7), a(s - 1, e, 9), a(o, e, 9)),
        line(t[4], 4, a(o, e, -7), a(s, e, -7)),
        n && hash2(i, e) > 0.45 && stone(...a(o, e), 5 + hash2(e, i) * 8, t[2], t[4]));
  }
  if (n)
    for (let n of [-r, r])
      for (let r = 0; r < s; r++) {
        let i = -span.len + r * c,
          [o, s] = a(i, n),
          l = (9 + hash2(r, 77) * 15) * (1 - (Math.abs(i) / span.len) ** 3);
        if (span.style === `root`) {
          for (let e = 0; e < 3; e++) {
            let t = l * (1 - e * 0.23);
            ctx.beginPath();
            ctx.fillStyle = [`#152c2d`, `#416442`, `#7b9842`][e];
            ctx.ellipse(o, s - e * 5, t * 1.23, t * 0.57, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          r % 3 == 0 && stone(o, s - 23, 7, `#ffb143`, `#ffde68`);
        } else (stone(o, s + l * 0.11, l, t[1], t[3]), stone(o + l * 0.4, s + 6, l * 0.78, t[2], t[4]));
      }
  for (let i of [-1, 1]) {
    if (span.style === `abbey`) {
      let [n, o] = a(i * (span.half + 65), -r);
      ctx.fillStyle = t[0];
      ctx.fillRect(n - 28, o - 105, 56, 105);
      for (let e = 0; e < 95; e += 15) ((ctx.fillStyle = e % 2 ? t[2] : t[3]), ctx.fillRect(n - 21, o - e - 13, 42, 13));
      ctx.fillStyle = t[4];
      ctx.fillRect(n - 32, o - 105 - 6, 64, 11);
      poly(`#26244c`, [n - 38, o - 105 - 4], [n, o - 105 - 74], [n + 38, o - 105 - 4]);
      poly(`#39728e`, [n - 34, o - 105 - 8], [n, o - 105 - 74], [n + 5, o - 105 - 8]);
      stone(n, o - 105 - 72, 8, `#d18e3b`, `#ffdc82`);
      ctx.fillStyle = `#39212d`;
      ctx.fillRect(n - 8, o - 105 + 22, 16, 38);
      ctx.fillStyle = `#ffcd6b`;
      ctx.fillRect(n - 4, o - 105 + 26, 8, 29);
    }
    for (let n of [-r, r]) for (let r of [i * span.half, i * (span.len - 38)]) lamp(...a(r, n), t, r);
    if (n)
      for (let t = 0; t < 15; t++) {
        let [n, o] = a(i * (span.half + 10 + (t * (span.len - span.half - 36)) / 14), r),
          s = (0.25 + hash2(t, span.cx) * 0.75) * Math.min(52, riseAt(span, span.cx + n));
        if (span.style === `ice`) poly(`#b7edffe6`, [n - 6, o], [n + 6, o], [n - 2, o + s]);
        else if (span.style === `basalt`) line(`#fb6129`, 3, [n, o + 9], [n + 3, o + s * 0.35], [n, o + s * 0.7]);
        else {
          let e = 3 * Math.sin(state.time * 1.4 + t);
          line(`#304530`, 3, [n, o], [n + e, o + s]);
          for (let t = 0; t < 4; t++) stone(n + 0.26 * t * e, o + t * 0.25 * s, 5, `#47713c`, `#90a34a`);
        }
      }
  }
  let [d, f] = a(0, r, 18);
  poly(t[0], [d - 14, f - 13], [d + 14, f - 13], [d + 11, f + 9], [d, f + 20], [d - 12, f + 9]);
  poly(t[5], [d, f - 9], [d + 6, f], [d, f + 13], [d - 6, f]);
  ctx.restore();
}
const above = [];
export function onSpan(add, paint, actor, heading, offset) {
  let { x: a, y: o } = actor,
    s = Math.abs(heading) > 0.85 && spanAt(a, o, 64);
  if (!s) return add(o, paint, actor);
  let c = Math.min(1, Math.max(0, (s.len + 64 - Math.abs(a - s.cx)) / 112)),
    l = o + (s.cy + offset - o) * c,
    u = o - l + terrainZ(a, l) + riseAt(s, a);
  above.push({ foot: l, paint: paint, actor: actor, lift: u });
}
export function drawSpans() {
  for (let e of spans)
    if (e.cx + e.len > cam.x - 180 && e.cx - e.len < cam.x + W + 180 && e.cy > cam.y - 120 && e.cy < cam.y + H + 530) {
      ctx.save();
      if (!player.alt && player.surfaceId !== e.id && Math.abs(player.x - e.cx) < e.len) {
        let t = player.y - e.cy,
          n = riseAt(e, player.x);
        ctx.globalAlpha = 1 - 0.58 * Math.max(0, Math.min(1, n / 45, (t + n + 105) / 56, (85 - t) / 42));
      }
      vault(e);
      ctx.restore();
    }
  above.sort((e, t) => e.foot - t.foot);
  for (let { paint: e, actor: t, lift: n } of above) (ctx.save(), ctx.translate(0, -n), e(t), ctx.restore());
  above.length = 0;
}
