// Gunnery at sea, from the host's positions and shot clocks. The deck of a boarded ship: corsairDeck.js.
import { ctx as g, cam, W, H, zoom } from './canvas.js';
import { player, state, slots } from '../core/state.js';
import { chartPoint, range } from '../world/soundings.js';
import { fleet } from '../world/privateers.js';
import { clamp, hash2 } from '../core/math.js';
import { plane, spot, box, stroke, gem } from './travertine.js';
import { light } from './gradients.js';
import { ring } from './nacre.js';
import { packet } from './packet.js';
import { ship } from './passage.js';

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
    const message = e.hp
      ? e.name
      : e.looted
        ? 'Plundered'
        : d < 360
          ? (e.berth === null ? 'E · Board ' : 'E · Join the fight on ') + e.name
          : e.berth === null
            ? 'Disabled · Close to board'
            : 'Being boarded';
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
export function navalView(v) {
  const t = state.time,
    p = chartPoint(player);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.save();
  g.translate(player.x - p.x - cam.x, player.y - p.y - cam.y);
  for (const e of fleet.ships) corsair(e, t, p);
  // The ship of a friend who is fighting on a pirate's deck.
  for (const { avatar } of slots) {
    if (!avatar.boarding) continue;
    const q = chartPoint(avatar.boarding.at);
    if (range(q, p) > W + H) continue;
    g.save();
    g.translate(q.x, q.y);
    ship(t, avatar.boarding.voyage.heading, 0, 0, avatar.boarding.voyage.style);
    g.restore();
  }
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
