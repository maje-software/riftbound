// The mount travels under the rider independently of their aim. Bit, seat and stirrup share one stride.
import { descending } from '../world/descent.js';
import { jumpHeight, LAND_TIME } from '../world/air.js';
import { player, state } from '../core/state.js';
import { MOUNTS, CAST } from '../player/mounts.js';
import { ctx } from './canvas.js';
import { turnMount, trappings } from './mountTurns.js';
import { oval, paintHorse } from './horses.js';
import { light } from './gradients.js';
import { label } from './war.js';
import { herald } from './heraldry.js';

const tracks = new WeakMap();
const arrivals = new WeakMap();
const ink = '#201426';
const gold = '#ffcd72';

// A shot over the rider's shoulder shouldn't make the horse run backwards.
// Keep the last real heading at rest and between remote position samples.
function heading(a, t) {
  const last = tracks.get(a);
  const linked = last && last.tp === a.tp && last.mount === a.mount && t >= last.time && t - last.time < 0.3;
  let dx = linked ? a.x - last.x : Math.cos(a.face || 0);
  let dy = linked ? a.y - last.y : Math.sin(a.face || 0);
  if (linked && (Math.hypot(dx, dy) < 0.08 || Math.abs(dy) > 160)) {
    dx = last.dx;
    dy = last.dy;
  }
  // Separate entry and exit thresholds keep a diagonal on uneven ground from flickering between views.
  const vertical = Math.abs(dy) > Math.abs(dx) * (linked && last.vertical ? 1.24 : 1.58) ? Math.sign(dy) : 0;
  const dir = vertical ? (linked ? last.dir : 1) : dx < 0 ? -1 : 1;
  const track = { x: a.x, y: a.y, mount: a.mount, tp: a.tp, dx, dy, dir, vertical, time: t };
  tracks.set(a, track);
  return track;
}

export function drawMount() {
  const kind = MOUNTS[player.mount]?.look || 'courser';
  const t = state.time,
    { dir, vertical, dx, dy } = heading(player, t);
  const heavy = kind === 'bear' || kind === 'cow',
    small = kind === 'lynx' || kind === 'boar' || kind === 'glasswing';
  const scale = small ? 1.2 : kind === 'bear' || kind === 'saint' ? 1.46 : 1.36;
  const flight = Math.min(1, (player.alt || 0) * 4);
  const gait = Math.min(1, player.walkBlend || 0) * (1 - flight);
  const phase = (player.walkCycle || 0) * (heavy || kind === 'boar' ? 0.29 : small ? 0.37 : 0.34);
  const arrival = arrivals.get(player);
  const settle = arrival === undefined ? 1 : Math.min(1, Math.max(0, (t - arrival) / 0.32));
  const hop = Math.sin(settle * Math.PI),
    enter = (1 - settle) ** 2;
  const spring = Math.max(flight, Math.min(1, jumpHeight(player) / 75));
  const land = Math.sin(Math.PI * Math.min(1, (player.landT || 0) / LAND_TIME));
  const ride = {
    dir,
    vertical,
    flight,
    gait,
    phase,
    spring,
    land,
    face: vertical ? (vertical * Math.PI) / 2 : Math.atan2(dy * 0.45, dx),
  };
  ctx.save();
  ctx.translate(player.x, player.y);
  if (!descending(player) && !player.jumpT && !flight) {
    oval(0, 24, vertical ? 29 : 42, vertical ? 10 : 8, '#08031665');
    oval(0, 25, vertical ? 21 : 30, 5, '#0b08133d');
  }
  ctx.translate(0, -state.rockHop);
  if (kind === 'saint') light(ctx, 0, -8, 92, '#fff0a866', 1, 6 / 92);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.scale(dir * scale, scale);
  ctx.translate(vertical ? 0 : -11 * enter, -hop * 2);
  ctx.globalAlpha *= 0.42 + 0.58 * Math.min(1, settle * 3);
  // paintHorse leaves the context on the spine and records the bridle's moving contact point.
  const rise =
    vertical && kind !== 'eclipse' ? turnMount(kind, t, ride) : paintHorse(kind, t, gait * (1 - spring), false, phase, ride);
  if (!vertical) trappings(kind, t, gait, phase);
  const top = vertical ? -21 : small ? -19 : -16;
  ctx.translate(0, top);
  if (vertical) ctx.scale(1.16, 0.63);
  oval(-1, 3, 15, 5, '#130c2875');
  herald(ctx, 'M-15 -5Q-5 -1 6 -3L11 -7L12 -2Q9 5 0 5L-12 3Z', '#6d3731', ink, 1.55);
  herald(ctx, 'M-13 -3Q-3 1 7 -2L10 -4L8 0Q-2 4 -12 0Z', '#ca8252');
  herald(ctx, 'M-14 -4L-16 -9L-12 -8L-7 -3ZM6 -2L10 -8L13 -7L12 -2Z', gold, ink, 1.15);
  ctx.restore();
  // Offsets relative to the rider, in world pixels. A short hero sits on the same saddle.
  const seat = 7 - top * scale + hop * 6 - 13 * enter;
  ride.x = vertical ? 0 : -dir * scale * (2.5 + 11 * enter);
  ride.y = -state.rockHop - (rise + hop * 2) * scale - seat;
  ride.bitX = vertical ? scale * 11 : (ride.bitX + 2.5) * scale;
  ride.bitY = (vertical ? (vertical < 0 ? -28 : -5) : ride.bitY) * scale + seat;
  return ride;
}

// The reins drop onto the pommel when both hands come off to draw a bow.
export function reins(g, v) {
  const { rig, height } = v,
    ride = rig.ride;
  const side = ride.dir * rig.dir;
  const x = ride.bitX,
    y = ride.bitY / height;
  if (ride.vertical) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 6, 10 + ride.gait * Math.sin(ride.phase) * 3, rig.stored ? 10 : 8, rig.stored ? -4 - rig.saddle : 4);
      g.strokeStyle = ink;
      g.lineWidth = 3.3;
      g.stroke();
      g.strokeStyle = '#d79557';
      g.lineWidth = 1.45;
      g.stroke();
      g.restore();
    }
    return;
  }
  const grip = rig.stored ? 16 : 13,
    lift = rig.stored ? -5 - rig.saddle : 4;
  const slack = (rig.stored ? 8 : 14) + Math.sin(ride.phase - 0.8) * ride.gait * 2;
  g.save();
  g.scale(side, 1);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo((x + grip) / 2, (y + lift) / 2 + slack * 1.6, grip, lift);
  g.lineTo(5, 2);
  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = '#bb7642';
  g.lineWidth = 1.8;
  g.stroke();
  g.beginPath();
  g.arc(x, y, 2.75, 0, Math.PI * 2);
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.stroke();
  g.strokeStyle = gold;
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
}
export function drawMounting() {
  if (!(player.mounting > 0)) return;
  arrivals.set(player, state.time + player.mounting);
  const p = Math.max(0, 1 - player.mounting / CAST),
    arc = p * Math.PI * 2;
  ctx.save();
  ctx.translate(player.x, player.y + 9);
  ctx.lineCap = 'round';
  for (const [color, width, k] of [
    ['#231829bb', 6, Math.PI * 2],
    ['#f9c565', 3.5, arc],
    ['#fff7c1', 1.4, arc],
  ]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 15, 0, -Math.PI / 2, k - Math.PI / 2);
    ctx.stroke();
  }
  oval(Math.sin(arc) * 34, -Math.cos(arc) * 15, 3, 3, '#fff9d5');
  for (let i = 0; i < 8; i++) {
    const u = (p * 1.6 + i * 0.375) % 1,
      a = i * 2.4 - arc * 0.32;
    ctx.globalAlpha = Math.sin(u * Math.PI);
    oval(Math.cos(a) * (33 - 12 * u), Math.sin(a) * 12 - 42 * u, 1.45, 3, '#ffde87', a * 0.08);
  }
  ctx.restore();
  label('WHISTLING…', player.x, player.y - 58, '#ffe9a0', 11);
}
