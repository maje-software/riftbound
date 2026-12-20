// Floor projection, articulated actors and the six rites. All particles are a function of combat time.
import { g, clamp, step, path, lerp, text } from './stage.js';
import { drawRelic } from './src/render/relic.js';
import { gap } from './ritual.js';
const { cos, sin, PI, min, max, abs } = Math,
  T = 2 * PI;
const ice = '#a0eed8',
  ash = '#f9d6a4',
  smoke = '#070c11',
  bone = '#eed7ae';
function noise(n) {
  const k = sin(n * 234.723 + 0.26) * 8362.113;
  return k - Math.floor(k);
}
function ellipse(x, y, w, h, color, alpha = 1, stroke = 0) {
  if (w <= 0 || h <= 0 || alpha <= 0) return;
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, T);
  if (stroke) {
    g.strokeStyle = color;
    g.lineWidth = stroke;
    g.stroke();
  } else {
    g.fillStyle = color;
    g.fill();
  }
  g.restore();
}
function stain(x, y, w, h, color, a) {
  if (w <= 0 || h <= 0 || a <= 0) return;
  const gradient = g.createRadialGradient(x, y, 0, x, y, w);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.48, color + '95');
  gradient.addColorStop(1, color + '00');
  g.save();
  g.translate(0, y);
  g.scale(1, h / w);
  g.translate(0, -y);
  g.globalAlpha *= clamp(a);
  g.fillStyle = gradient;
  g.fillRect(x - w, y - w, 2 * w, 2 * w);
  g.restore();
}
function floorShade(x, y, sz, power = 1) {
  stain(x, y + 2, sz, sz * 0.197, '#010408', 0.8 * power);
  stain(x, y, sz * 0.73, sz * 0.095, '#000107', 0.8 * power);
}
function ring(x, y, r, color, alpha = 1, weight = 1, start = 0, end = T) {
  if (r <= 1 || alpha <= 0) return;
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.strokeStyle = color;
  g.lineWidth = weight;
  g.beginPath();
  g.ellipse(x, y, r, r * 0.244, 0, start, end);
  g.stroke();
  g.restore();
}
function veil(alpha, color = smoke) {
  g.save();
  g.globalAlpha *= clamp(alpha);
  g.fillStyle = color;
  g.fillRect(0, 0, 1280, 720);
  g.restore();
}
import { imageOf } from './portraits.js';
function drawActor(kind, x, y, k, pose) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const out = imageOf(g, kind, pose) ?? drawRelic(g, kind, pose);
  g.restore();
  for (const key in out) out[key] = [x + k * out[key][0], y + k * out[key][1]];
  return out;
}
function sigil(x, y, r, time, c, a) {
  ring(x, y, r, c, a, 1.5);
  ring(x, y, r * 0.86, c, a * 0.63);
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.scale(1, 0.244);
  g.rotate(time);
  const pt = (t, k) => [cos(t) * r * k, sin(t) * r * k];
  for (let i = 0; i < 28; i++) {
    const t = (i * T) / 28;
    path(
      [pt(t - 0.022, 0.92), pt(t, i % 7 === 0 ? 1.24 : 0.99), pt(t + 0.022, 0.92), pt(t, i % 7 === 0 ? 0.6 : 0.87)],
      c,
    );
  }
  g.restore();
}
function scatter(x, y, w, h, u, n, c, fall = 0) {
  g.save();
  g.globalAlpha *= 1 - step(u, 0.24, 1);
  for (let i = 0; i < n; i++) {
    const a = noise(i) * T,
      k = 0.38 + 0.62 * noise(i + 0.5),
      q = 1 - (1 - u) ** 2;
    const dx = x + cos(a) * w * k * q,
      dy = y + sin(a) * h * k * q + fall * u * u;
    g.strokeStyle = i % 4 ? c : '#281d1a';
    g.lineWidth = 0.68 + noise(i + 24) * 2.3;
    g.beginPath();
    g.moveTo(dx, dy);
    g.lineTo(dx - cos(a) * k * 12 * (1 - u), dy - sin(a) * k * 12 * (1 - u));
    g.stroke();
  }
  g.restore();
}
function well(a, s, front) {
  const x = a.x,
    y = a.y,
    time = a.age,
    p = time / a.duration;
  if (p > 1) return;
  const r = 109 + 6 * s.phase,
    k = step(p, 0, 0.26),
    red = '#fbb47b';
  if (!front) {
    stain(x, y, 1.44 * r, 55, '#240e13', 0.96 * k);
    ellipse(x, y, r, r * 0.24, '#5e1410', 0.56 * k);
    ellipse(x, y, 0.83 * r * k, 0.176 * r * k, '#080609', 0.94);
    sigil(x, y, r, time * 0.4, red, k);
    ring(x, y, r * (1 - p), ash, 0.91, 2.3);
  } else {
    ring(x, y, r, red, k, 2.3, 0, PI);
    for (let i = 0; i < 47; i++) {
      const u = (noise(i) + time * (0.42 + noise(i + 3) * 0.69)) % 1,
        t = i * 2.4 + u * 4,
        rad = (1 - u) * r * 1.2;
      if (sin(t) < 0) continue;
      const px = x + cos(t) * rad,
        py = y + sin(t) * rad * 0.24 - (0.36 + noise(i + 2)) * sin(u * PI) * 63 * p;
      ellipse(px, py, 1.1 + 2 * noise(i), 1.9 + 2 * noise(i), i % 4 ? '#231610' : ash, sin(PI * u) * k);
    }
  }
}
function fracture(a, s, front) {
  const x = s.bx,
    y = s.by,
    r = a.r;
  if (!r) {
    if (!front) sigil(x, y, 180 * step(a.age, 0, a.duration), a.age * 0.6, ash, 0.75);
    return;
  }
  const angle = 0.34 + 0.0029 * (s.x - 275) + 0.0032 * (s.y - 536) + a.age * 1.53;
  const c = gap(s) ? ice : '#ffb98c';
  const begin = front ? 0 : PI,
    end = front ? PI : T;
  const alpha = step(r, 0, 90) * (1 - step(r, 906, 1070));
  g.save();
  g.globalAlpha *= alpha;
  for (let j = -3; j < 5; j++) {
    const t = angle + j * PI + 0.222,
      b = t + PI - 0.444;
    if (b < begin || t > end) continue;
    const l = max(t, begin),
      h = min(b, end);
    for (const [offset, color, width, a0] of [
      [-9, '#46151e', 16, 0.48],
      [-18, c, 1, 0.74],
      [0, c, 3, 0.98],
      [6, '#fff6d5', 0.9, 0.78],
    ]) {
      ring(x, y, r + offset, color, a0, width, l, h);
    }
  }
  for (let j = 0; j < 85; j++) {
    const t = (j * T) / 85;
    if (t < begin || t >= end || abs(sin(t - angle)) < 0.22) continue;
    const px = x + cos(t) * r,
      py = y + sin(t) * r * 0.244;
    const k = 5 + noise(j) * 17;
    path(
      [
        [px - 4, py],
        [px + 6 * cos(t), py - k],
        [px + 3, py],
      ],
      j % 2 ? '#381325' : c,
    );
  }
  g.restore();
}
function boneFan(e, u) {
  const { x, y } = e;
  stain(x, y, 218, 32, '#15130e', 0.9 * (1 - u));
  for (let i = -3; i <= 3; i++) {
    const k = step(u, 0.023 * abs(i), 0.22 + 0.027 * abs(i)) * (1 - step(u, 0.56, 1));
    if (k === 0) continue;
    const px = x + 37 * i,
      py = y + cos(i * 3) * 8;
    const h = k * (168 - 17 * abs(i) + noise(i) * 64),
      bx = px + i * h * 0.14,
      by = py - h;
    const ax = lerp(px, bx, 0.68) - i * 8,
      ay = py - 0.64 * h,
      r = 15 * k;
    path(
      [
        [px - r, py],
        [ax - r * 0.51, ay],
        [bx, by],
        [ax + r * 0.59, ay],
        [px + r, py],
      ],
      '#514032',
    );
    path(
      [
        [px - r, py],
        [ax - r * 0.51, ay],
        [bx, by],
        [ax, ay],
        [px, py],
      ],
      '#c9b998',
    );
    path(
      [
        [bx, by],
        [ax - r * 0.51, ay],
        [ax, ay],
      ],
      bone,
    );
    for (let j = 0; j < 3; j++)
      ellipse(px + i * j, py - 6 - j * 9 * k, r * 1.2, r * 0.32, j === 1 ? '#968768' : '#604934', 0.98, 2);
    if (u < 0.66) scatter(px, py - 28, 60, 73, u / 0.66, 13, '#b4a080', 46);
  }
}
function thread(x, y, tx, ty, u, v, factor = 1) {
  const a = sin(u * PI),
    b = (v - 1) * 14 * a;
  return [lerp(x, tx, u) + a * 4 * cos(u * 9 + v), lerp(y, ty, u) - a * (33 * factor + b) + a * 8 * sin(u * 9 + v)];
}
function arc(x, y, tx, ty, u, siphon) {
  g.save();
  g.lineCap = 'round';
  for (let j = 0; j < 4; j++) {
    const t = siphon ? u * 1.37 - j * 0.048 : u,
      base = max(0, t - (siphon ? 0.54 : 0.32));
    if (t < 0 || base > 1) continue;
    for (let i = 0; i < 13; i++) {
      const a = lerp(base, t, i / 13),
        b = lerp(base, t, (i + 1) / 13);
      if (a > 1) continue;
      const [x0, y0] = thread(x, y, tx, ty, a, j, siphon ? -1 : 1),
        [x1, y1] = thread(x, y, tx, ty, min(1, b), j, siphon ? -1 : 1);
      g.globalAlpha = ((i + 1) / 14) * (siphon ? 0.98 : 0.86);
      g.strokeStyle = j === 1 ? '#ddffe7' : j === 2 ? '#142722' : '#599484';
      g.lineWidth = (j === 2 ? 5 : j === 1 ? 3.8 : 2.5) * (0.25 + i / 13) * (siphon ? 1.35 : 1);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    if (t > 1) continue;
    const [px, py] = thread(x, y, tx, ty, t, j, siphon ? -1 : 1);
    if (j === 1 && !siphon) {
      stain(px, py, 36, 30, '#8ee0c7', 0.38);
      ellipse(px, py, 10, 9, '#102f2b', 1);
      ellipse(px, py, 7, 7, ice, 1, 2);
      ellipse(px - 2, py - 2, 3.5, 4, '#ddffdd');
    } else ellipse(px, py, 3, 3, ice);
  }
  g.restore();
}
function summoned(s, p) {
  const a = s.t - p.start;
  if (a < 0) return;
  const k =
    step(a, 0, 0.38) * (1 - step(a, p.lasting - 0.43, p.lasting)) * (1 - step(s.t - s.end, 0.05, 0.9) * !!s.end);
  if (k <= 0) return;
  const x = p.x,
    y = p.y;
  const wraith = p.kind === 'wraith',
    champion = p.kind === 'champion';
  const run = step(a, 0.28, 0.43) * (1 - step(a, 1.14, 1.28));
  g.save();
  g.globalAlpha = k * (wraith ? 0.78 : 1);
  floorShade(x, y, 70);
  if (a < 0.7) sigil(x, y, 69, a * 0.72, ice, k * (1 - step(a, 0.38, 0.7)));
  g.beginPath();
  g.rect(x - 152, y - 240, 304, 246);
  g.clip();
  drawActor('revenant', x, y + (1 - k) * 112, champion ? 2.18 : 1.95, {
    time: s.t - p.start,
    face: 0.45,
    phase: 13 * a,
    run,
    champion,
    wraith,
    attack: p.attack < 0 ? -1 : s.t - p.attack,
    detail: 2,
    elev: 0.15,
    ground: 0.42,
  });
  g.restore();
}
function foreFx(s, hero, boss) {
  for (const e of s.fx) {
    const { x, y, type } = e,
      u = (s.t - e.start) / e.len;
    if (type === 'bolt') arc(x, y, ...boss.core, u, false);
    if (type === 'siphon') arc(...boss.core, ...hero.palm, u, true);
    if (type === 'bone') boneFan(e, u);
    if (type === 'evaded' || type === 'heal')
      text(type === 'evaded' ? 'Evaded' : '+22', x, y - 32 * u, 20, ice, 'Body', 1.9);
    if (type === 'veil') sigil(s.x, s.y, 90, s.t, ice, sin(u * PI));
    if (type === 'dust') scatter(x, y - 30, 128, 47, u, 31, '#b3bcb3');
    if (type === 'cut') scatter(x, y, 43, 62, u, 17, ash);
    if (type === 'impact') scatter(...boss.core, 102, 103, u, 41, ash, 44);
    if (type === 'fall') {
      scatter(x, y, 289, 238, u, 121, '#b9a587', 225);
      for (let j = 0; j < 117; j++) {
        const f = clamp(1.68 * u - 0.41 * noise(j + 7)),
          a = noise(j) * T + f * f * 6;
        const r = (1 - f * f) * noise(j + 2) * 244;
        const px = x + r * cos(a),
          py = y + r * sin(a) + 56 * f;
        ellipse(px, py, 2 + noise(j + 1) * 5, 2.2, j % 4 ? '#18161a' : ash, sin(PI * f));
      }
    }
    if (type === 'implosion') {
      ring(x, y, 134 * (1 - u), ash, 1 - u, 3);
      scatter(x, y - 24, 119, 174, u, 110, '#b57244', 46);
    }
  }
}
export function scene(bg, s, clock, quality, film) {
  g.drawImage(bg, 0, 0, 1280, 720);
  const time = clock,
    death = s.end ? s.t - s.end : 0,
    fallen = s.bhp === 0 ? step(death, 0.01, 1.26) : 0;
  if (s.phase > 1) veil(0.05 * (s.phase - 1) * step(s.t - s.phaseTime, 0, 0.6) + 0.044, '#120d11');
  for (let j = 0; j < 133; j++) {
    const y = (noise(j + 5) * 540 + time * (14 + noise(j) * 20)) % 560,
      x = noise(j) * 1280 + 13 * sin(time * 0.7 + j) - y * 0.062;
    ellipse(
      x,
      y,
      noise(j + 2) * 1.45 + 0.35,
      noise(j + 2) * 1.44 + 0.38,
      '#fffaed',
      (0.15 + noise(j + 3) * 0.61) * sin((PI * y) / 560),
    );
  }
  for (const [x, y] of [
    [131, 510],
    [348, 437],
    [232, 455],
    [874, 442],
    [956, 459],
    [1111, 494],
  ])
    stain(x, y, 51, 38, '#ffb269', 0.12 + 0.048 * sin(x + time * 7.23));
  const a = s.attack,
    impact = s.bhit * 0.85,
    age = a?.age || 0,
    pc = a ? age / a.duration : 0;
  const grasp = a && !a.ring ? step(pc, 0, 0.36) * (1 - step(pc, 0.8, 1)) : 0;
  const hole = grasp * step(pc, 0.4, 0.92),
    charge = a?.ring ? step(pc, 0, 0.84) * (1 - step(pc, 0.9, 1.13)) : 0;
  const pulse = a?.ring ? step(pc, 0.84, 1) * (1 - step(pc, 1, 1.48)) : 0;
  const close = a && !a.ring ? step(pc, 0.89, 1) * (1 - step(pc, 1, 1.27)) : 0;
  const fracture = max(close, step(s.t - s.phaseTime, 0, 0.15) * (1 - step(s.t - s.phaseTime, 0.15, 1.17)));
  const hazard = a?.ring ? fractureWave : well;
  floorShade(s.bx, s.by, 213, 1 - fallen * 0.58);
  floorShade(s.x, s.y, 153);
  if (a) hazard(a, s, false);
  const bScale = 4.02,
    collapse = s.bhp === 0 ? 0.965 * step(death, 0.62, 1.28) : 0;
  g.save();
  g.globalAlpha = 1 - step(death, 1.04, 1.31) * !s.bhp;
  const boss = drawActor('null', s.bx, s.by + 38 * fallen - 185 * collapse, bScale * (1 - collapse), {
    time,
    grasp,
    hole,
    charge,
    pulse,
    close,
    fracture,
    phase: s.phase,
    down: fallen,
    hit: impact,
    detail: quality,
    face: 2.075 + 0.081 * sin(time * 0.65) - 0.12 * grasp,
    elev: 0.16,
    ground: 0.32,
  });
  g.restore();
  if (grasp + charge > 0)
    for (const [x, y] of [boss.left, boss.right]) {
      for (let k = 0; k < 20; k++) {
        const u = (noise(k) + time * 1.25) % 1,
          theta = 1.5 * k + u * 2.1;
        const r = (1 - u) * 72 + 9;
        ellipse(
          x + cos(theta) * r,
          y + sin(theta) * r,
          1 + noise(k) * 1.5,
          2.4,
          k % 3 ? ash : smoke,
          sin(PI * u) * (grasp + charge),
        );
      }
    }
  const summons = s.pets.slice().sort((a, b) => a.y - b.y);
  for (const p of summons) if (p.y < s.y) summoned(s, p);
  const ev = sin((PI * s.roll) / 0.43),
    attack = s.cast ? s.t - s.cast.start : -1;
  const hero = drawActor('necromancer', s.x, s.y, 5.02, {
    face: 0.872 + 0.048 * sin(time * 0.93) - s.run * 0.56,
    elev: 0.16,
    time,
    run: s.run,
    phase: s.stride,
    attack,
    slot: s.cast?.id || 0,
    hit: s.hit,
    guard: ev,
    down: s.hp === 0 ? step(death, 0, 0.95) : 0,
    detail: quality,
    ground: 0.41,
  });
  for (const p of summons) if (p.y >= s.y) summoned(s, p);
  if (attack > 0) {
    const u = attack / (s.cast.id ? 0.46 : 0.3),
      k = step(u, 0, 0.78) * (1 - step(u, 1, 1.42));
    for (const [x, y] of [hero.palm, s.cast.id === 0 ? null : hero.tip].filter(Boolean)) {
      stain(x, y, 38, 38, '#82ccb2', 0.21 * k);
      for (let j = 0; j < 17; j++) {
        const t = j * 3.42 + u * 5,
          r = (14 + noise(j) * 26) * (1 - 0.55 * step(u, 0.6, 1));
        ellipse(x + cos(t) * r, y + sin(t) * r * 0.86, 1.35, 1.63, j % 3 ? ice : smoke, k);
      }
    }
  }
  if (a) hazard(a, s, true);
  foreFx(s, hero, boss);
  if (s.hit) veil(0.095 * s.hit, '#891d19');
}
const fractureWave = fracture;
