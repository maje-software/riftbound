// Surface gunnery and the boarding view share the host's positions, shot clocks and deck geometry.
import { ctx as g, cam, W, H, zoom } from './canvas.js';
import { player, state, slots } from '../core/state.js';
import { chartPoint, range } from '../world/soundings.js';
import { fleet, prize, ready } from '../world/privateers.js';
import { clamp, hash2 } from '../core/math.js';
import { plane, spot, box, stroke, gem } from './travertine.js';
import { light, linear } from './gradients.js';
import { art, still } from './battlePaint.js';
import { ring } from './nacre.js';
import { packet } from './packet.js';
import { paintHero } from './hero.js';

const { cos, sin, PI } = Math,
  ink = '#100f24',
  cream = '#fff0ca',
  gold = '#ffcd67',
  red = '#ff5059',
  aqua = '#69ffe1';
function label(text, x, y, c = cream, size = 19) {
  g.textAlign = 'center';
  g.font = 'bold ' + size + 'px Georgia';
  g.lineWidth = 5;
  g.strokeStyle = ink;
  g.strokeText(text, x, y);
  g.fillStyle = c;
  g.fillText(text, x, y);
}
function bar(x, y, w, f, c) {
  box(g, x - w / 2 - 2, y - 2, w + 4, 12, ink);
  box(g, x - w / 2, y, w, 8, '#392732');
  box(g, x - w / 2, y, w * f, 8, c);
}
function warning(x, y, r, u) {
  spot(g, x, y, r, r, '#ff414144');
  ring(x, y, r, r, '#ff5b55', 3);
  ring(x, y, r * clamp(u, 0, 1), r * clamp(u, 0, 1), cream, 2);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    stroke(g, 4, red, x + r * cos(a) * 0.87, y + r * sin(a) * 0.87, x + r * cos(a) * 1.09, y + r * sin(a) * 1.09);
  }
}
function flash(x, y, u) {
  light(g, x, y, 129 * (0.45 + u), '#ff792eb3');
  for (let i = 0; i < 13; i++) {
    const a = 2.4 * i,
      k = hash2(i, 39),
      r = u * (36 + 58 * k);
    spot(
      g,
      x + cos(a) * r,
      y + sin(a) * r * 0.74 - 64 * u,
      (12 + 9 * k) * (1 - u * 0.4),
      12,
      i % 3 === 0 ? '#ffe5a2dd' : i % 2 ? '#ff761faf' : '#3d2b47ab',
    );
  }
}
function shot(s, t, hostile) {
  const k = clamp((t - s.start) / (s.at - s.start), 0, 1);
  if (hostile && k < 1) warning(s.ex, s.ey, 166, k);
  if (k === 1) {
    if (t - s.at < 0.44) flash(s.ex, s.ey, (t - s.at) / 0.44);
    return;
  }
  if (k < 0.23) flash(s.x, s.y - 43, k * 4);
  for (let j = -1; j <= 1; j++) {
    const u = clamp((k - 0.035 * (j + 1)) / 0.93, 0, 1),
      x = s.x + (s.ex - s.x) * u + j * 36,
      y = s.y + (s.ey - s.y) * u;
    spot(g, x, y, 12, 6, '#04152394');
    const h = y - 35 - 4 * u * (1 - u) * (hostile ? 175 : 98);
    light(g, x, h, 40, hostile ? '#ff853ea8' : '#ffe79bcd');
    spot(g, x, h, 10, 10, gold);
    spot(g, x, h, 8, 8, ink);
    spot(g, x - 2, h - 3, 3, 2, cream);
  }
}
function corsair(e, t, p) {
  const d = range(e, p),
    gone = e.sunk ? t - e.sunk : 0;
  if (gone > 1.8 || d > W + H) return;
  g.save();
  g.translate(e.x, e.y + 4 * sin(t * 2 + e.id) + gone * 95);
  if (gone) g.globalAlpha *= 1 - gone / 1.8;
  if (d < 278) g.globalAlpha *= 0.45 + (0.55 * d) / 278;
  const dir = cos(e.heading) > 0;
  spot(g, 0, 8, 180, 37, '#0415318c');
  if (e.hp) {
    for (let j = 0; j < 25; j++) {
      const u = (j / 25 + t * 0.69) % 1,
        l = u * 297;
      stroke(
        g,
        3,
        '#ccfff991',
        -cos(e.heading) * l + 36 * sin(j * 68),
        -sin(e.heading) * l + sin(j * 12) * 28,
        -cos(e.heading) * (l + 20) + 36 * sin(j * 68),
        -sin(e.heading) * (l + 20) + sin(j * 12) * 28,
      );
    }
  }
  g.save();
  g.rotate((e.hp ? 0.066 * sin(e.heading) : -0.16) - gone * 0.44);
  g.scale(0.68, 0.67);
  packet(dir, true, t, 1 + (7 << 3) + (1 << 6));
  g.restore();
  if (!e.hp || e.hp < e.max * 0.44) {
    for (let i = 0; i < 26; i++) {
      const f = (i * 0.37 + t * 0.81) % 1,
        x = sin(i * 154) * 102 + f * 22,
        y = -36 - f * 156;
      g.save();
      g.globalAlpha *= 1 - f;
      if (f < 0.4) flashEmber(x, y, f);
      else spot(g, x, y, 9 + f * 21, 11 + f * 23, '#403541da');
      g.restore();
    }
  }
  if (t - e.hit < 0.45) flash(0, -34, (t - e.hit) / 0.45);
  if (!gone) {
    const message = e.hp ? e.name : e.owner ? 'Being boarded' : d < 360 ? 'E · Board ' + e.name : 'Disabled · Close to board';
    label(message, 0, -243, e.hp ? '#ffd6cf' : gold, 21);
    if (e.hp) bar(0, -233, 179, e.hp / e.max, red);
  }
  g.restore();
}
function flashEmber(x, y, f) {
  light(g, x, y, 53, '#ff8233a2');
  plane(g, '#ff6a2e', x - 8, y + 7, x - 9, y - 5, x + 4, y - 25 - f * 29, x + 10, y + 3);
  gem(g, x, y, 6, 15, '#ffe785');
}
function deck() {
  art('M-371 -157 L-317 -189 H207 Q359 -170 421 0 Q359 170 207 189 H-317 L-371 157Z', '#301e2d', ink, 12);
  art('M-369 -124 V-150 L-317 -185 H207 Q348 -165 415 0 Q348 165 207 185 H-317 L-369 150Z', '#aa653d', gold, 3);
  const planks = new Path2D('M-345 -136 L-303 -165 H207 Q323 -145 391 0 Q323 145 207 165 H-303 L-345 136Z');
  g.save();
  g.clip(planks);
  for (let i = -10; i < 10; i++) {
    const y = i * 18;
    box(g, -358, y, 780, 17, ['#935532', '#ad673a', '#985734', '#a55f34'][(i + 10) % 4]);
    stroke(g, 1, '#e9ab69', -356, y + 2, 398, y + 2);
    for (let j = -3; j <= 3; j++) {
      const x = j * 136 + hash2(i, j) * 95;
      stroke(g, 2, '#563027', x, y, x, y + 17);
      spot(g, x + 5, y + 8, 2, 2, '#61372d');
      stroke(g, 1, '#52252675', x + 15, y + 9, x + 45, y + 7, x + 67, y + 8);
    }
  }
  box(g, -358, -170, 760, 340, linear(0, -170, 0, 170, '#32162e99', '#e489421f', '#230c2d92'));
  g.restore();
  ring(0, 0, 102, 102, '#583530', 3);
  ring(0, 0, 84, 84, '#583530', 1.5);
  for (let j = 0; j < 8; j++) {
    g.save();
    g.rotate((PI * j) / 4);
    plane(g, '#73402e', -17, 0, 0, j % 2 ? -68 : -100, 17, 0);
    plane(g, '#c07c4b', -17, 0, 0, j % 2 ? -68 : -100, 0, 0);
    g.restore();
  }
  for (const k of [-1, 1]) {
    g.save();
    g.scale(1, k);
    stroke(g, 8, ink, -338, 167, 227, 167, 326, 121, 396, 15);
    stroke(g, 3, gold, -338, 165, 227, 165, 326, 119, 396, 13);
    for (let i = -3; i <= 2; i++) {
      const x = i * 93 + 10;
      box(g, x - 20, 139, 40, 39, ink);
      box(g, x - 17, 142, 34, 30, '#914b2a');
      box(g, x - 12, 135, 24, 73, ink);
      box(g, x - 7, 137, 14, 64, '#4f5062');
      for (const y of [146, 179, 198]) box(g, x - 13, y, 26, 5, gold);
      gem(g, x + 39, 173, 5, 7, gold);
    }
    for (const x of [-325, 259]) {
      box(g, x - 12, 134, 24, 39, ink);
      box(g, x - 8, 141, 16, 22, gold);
      light(g, x, 150, 84, '#ffab3dbb');
      gem(g, x, 151, 6, 14, cream);
    }
    for (let i = 0; i < 4; i++) stroke(g, 2, '#472b2b', -331, 118 + i * 10, -237 + i * 19, 183);
    g.restore();
  }
}
function guard(o, b, t) {
  g.save();
  g.translate(o.x, o.y + sin(t * 4 + o.x) * 1.8);
  g.scale(b.x > o.x ? 1 : -1, 1);
  if (o.cap) g.scale(1.2, 1.2);
  spot(g, 0, 1, 28, 9, '#29142787');
  for (const k of [-1, 1]) stroke(g, 12, ink, k * 7, -16, k * 10, -1, k * 15, -2);
  art('M-20 -7L-14 -39 16 -41 21 -8 6 -13 0 -6Z', o.cap ? '#76233c' : '#303852', ink, 3);
  stroke(g, 6, '#d23e36', -16, -19, 18, -24);
  gem(g, 7, -22, 5, 6, gold);
  spot(g, 2, -51, 21, 20, ink);
  spot(g, 3, -50, 18, 17, '#cc8252');
  box(g, -12, -53, 28, 4, ink);
  spot(g, 14, -51, 3, 3, cream);
  art('M-17 -46L20 -47 12 -32 -12 -35 -23 -43 -40 -34 -30 -49Z', '#dd3242', ink, 2);
  if (o.cap) {
    art('M-31 -71Q-19 -61 -9 -80L12 -80Q26 -60 32 -71L24 -55H-24Z', ink, gold, 2);
    spot(g, 2, -68, 6, 6, cream);
    spot(g, 4, -68, 2, 2, ink);
  } else art('M-22 -55Q-17 -82 15 -67L24 -57Z', '#b42037', ink, 3);
  g.translate(17, -29);
  g.rotate(o.cut ? (t < o.cut.at ? -1.2 : 0.62) : -0.24);
  art('M5 -5L40 -6 54 -16Q48 7 8 4Z', '#cce4ee', ink, 2);
  stroke(g, 4, gold, 7, -10, 6, 9);
  spot(g, 0, 0, 7, 7, '#b9764e');
  g.restore();
  if (t - o.hit < 0.21) light(g, o.x, o.y - 37, 56, '#ffc064b5');
  bar(o.x, o.y - (o.cap ? 112 : 85), 54, o.hp / (o.cap ? 4 : 2), red);
}
function boarding(b, t) {
  box(g, 0, 0, W, H, '#06142cde');
  g.save();
  g.translate(W * 0.5, H * 0.495);
  const k = Math.min(W * 0.001, H * 0.00146);
  g.scale(k, k);
  light(g, 0, 0, 638, '#198c9f91', 0.62);
  for (let i = 0; i < 111; i++) {
    const x = hash2(i, 10) * 1360 - 680,
      y = hash2(i, 4) * 620 - 310;
    stroke(g, 2, '#93ede76a', x, y, x + 17, y + sin(t * 2 + i) * 4, x + 39, y);
  }
  g.translate(-22, 4 * sin(t * 1.46));
  still('privateer deck', 832, 450, 225, deck);
  const open = ready(b);
  const { x, y } = prize;
  if (open) light(g, x, y, 114, '#ffe971b3');
  box(g, x - 31, y - 39, 62, 48, ink);
  box(g, x - 28, y - 36, 56, 42, '#ab472c');
  for (let i = -1; i <= 1; i++) box(g, x + 20 * i - 3, y - 37, 6, 44, gold);
  box(g, x - 28, y - 19, 56, 5, gold);
  gem(g, x, y - 16, 8, 9, open ? aqua : ink);
  if (open) label('E · Plunder', x, y - 57, gold);
  for (const o of b.guards) if (o.hp && o.cut) warning(o.cut.x, o.cut.y, o.cut.r, 1 - (o.cut.at - t) / 0.79);
  for (const o of b.guards) if (o.hp) guard(o, b, t);
  spot(g, b.x, b.y, 24, 10, '#392432af');
  ring(b.x, b.y, 27, 12, aqua, 2);
  g.save();
  g.translate(b.x, b.y);
  const hero = { ...player, voyage: null, face: b.face, walkBlend: b.walk ? 1 : 0, walkCycle: t * 10 };
  if (b.inv > t) light(g, 0, -31, 71, '#ff6558bb');
  if (b.dodge > t) light(g, 0, -31, 73, '#64ffe490');
  paintHero(g, hero, t, b.face);
  const u = (t - b.swing) / 0.29;
  if (u >= 0 && u < 1) {
    g.rotate(b.face + u * 2 - 1);
    g.beginPath();
    g.arc(0, -15, 94, -1.53, 0.19);
    g.strokeStyle = '#ffedacbf';
    g.lineWidth = 10;
    g.stroke();
    stroke(g, 5, cream, 16, -21, 117, -13);
  }
  g.restore();
  label(b.name.toUpperCase(), 16, -252, gold, 23);
  label('GUARD   ' + b.guard + '  /  100', 14, 252, aqua, 16);
  bar(14, 260, 205, b.guard / 100, aqua);
  g.restore();
}
export function navalView(v) {
  const t = state.time,
    p = chartPoint(player);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (v.board) {
    boarding(v.board, t);
    g.restore();
    return;
  }
  g.save();
  g.translate(player.x - p.x - cam.x, player.y - p.y - cam.y);
  for (const e of fleet.ships) corsair(e, t, p);
  for (const e of fleet.ships) if (e.volley && range(e, p) < W + H) shot(e.volley, t, true);
  for (const s of slots) if (s.avatar.voyage?.volley) shot(s.avatar.voyage.volley, t, false);
  if (t - v.damaged < 0.44) flash(p.x, p.y - 35, (t - v.damaged) / 0.44);
  g.restore();
  g.translate(W * 0.028, H * 0.228);
  g.scale(1 / zoom, 1 / zoom);
  box(g, -9, -23, 199, 43, '#05172ae6');
  label('HULL    ' + Math.ceil(v.hull ?? 120) + ' / ' + (v.capacity || 120), 89, -4, cream, 14);
  bar(89, 4, 176, (v.hull ?? 120) / (v.capacity || 120), v.hull < 45 ? red : aqua);
  g.restore();
}
