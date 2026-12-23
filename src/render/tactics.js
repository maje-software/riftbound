// Fort insignia and live orders, projected at the actual height of both the caster and the target.
import { heightOf } from '../combat/altitude.js';
import { state } from '../core/state.js';
import { GUARD_COVER } from '../enemies/tactics.js';
import { ctx } from './canvas.js';
import { piece, ink, ivory } from './foeRig.js';
import { line, oval } from './horses.js';

const mint = '#68ffb7',
  blue = '#71d8ff',
  amber = '#ffbc53';
const marks = {
  mender: [mint, 'M-2 -5H2V-2H5V2H2V5H-2V2H-5V-2H-2Z'],
  guard: [blue, 'M0 -6L5 -4V0Q5 4 0 6Q-5 4 -5 0V-4Z'],
  flank: [amber, 'M-5 2L-3 2L1 -2L-2 -3L5 -5L4 2L2 0L-2 4V6L-5 5Z'],
};
function crest(duty, x, y) {
  const [color, shape] = marks[duty];
  ctx.save();
  ctx.translate(x, y);
  piece('M0 -9L8 -5V4L0 9L-8 4V-5Z', ink, 1.2, color);
  piece(shape, color, 0);
  if (duty === 'guard') piece('M0 -4L3 -3V0Q3 2 0 4Z', '#2b6191', 0);
  ctx.restore();
}
function title(text, y, color) {
  ctx.textAlign = 'center';
  ctx.font = '900 12px Barlow, sans-serif';
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = ink;
  ctx.strokeText(text, 0, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, y);
}
function aim(x, y, u) {
  ctx.save();
  ctx.rotate(Math.atan2(y, x));
  const length = Math.hypot(x, y);
  line('#301623b8', 4, [0, 0], [length, 0]);
  line(amber, 1.7, [0, 0], [length, 0]);
  line(ivory, 2, [length * u, 0], [Math.min(length, length * u + 9), 0]);
  ctx.translate(length, 0);
  for (const side of [-1, 1]) {
    const a = side * (22 + 13 * (1 - u));
    line(ink, 4, [-6, a], [0, a - side * 6], [6, a]);
    line(amber, 2, [-6, a], [0, a - side * 6], [6, a]);
  }
  ctx.restore();
}
function bond(x, y, guard, o) {
  const color = guard ? blue : mint;
  const rise = Math.min(30, Math.hypot(x, y) * 0.26);
  const end = y - 10;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(x * 0.5, (end - 12) * 0.5 - rise * 2, x, end);
  ctx.strokeStyle = guard ? '#17324ab8' : '#052823c4';
  ctx.lineWidth = 5.2;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const t = (state.time * (guard ? 0.72 : 1.46) + i / 3) % 1;
    const py = -12 * (1 - t) + end * t - rise * 4 * t * (1 - t);
    oval(x * t, py, 2.7, 2.7, color);
    oval(x * t, py, 1.4, 1.4, ivory);
  }
  if (!guard) {
    crest('mender', x, end + 20);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.face);
  ctx.beginPath();
  const half = Math.acos(GUARD_COVER);
  ctx.arc(0, 0, 32, -half, half);
  ctx.strokeStyle = '#18385dce';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = state.time - o.hit < 0.16 ? ivory : blue;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  for (const side of [-1, 1]) oval(32 * GUARD_COVER, side * 32 * Math.sin(half), 3.5, 2, ivory);
  ctx.restore();
}
function lantern(active) {
  ctx.save();
  ctx.translate(-19, -12 + Math.sin(state.time * 5) * 1.6 - (active ? 8 : 0));
  line(ink, 4, [2, 15], [0, -10]);
  line('#eca960', 1.8, [2, 15], [0, -10]);
  if (active) oval(0, -13, 14, 14, '#64ffc438');
  piece('M-7 -21Q-2 -14 0 -22Q2 -14 7 -21L5 -10L0 -6L-5 -10Z', '#276d65', 1.4);
  piece('M0 -24L4 -15L0 -8L-4 -15Z', mint, 1, '#fff5c9');
  piece('M0 -20L1 -16L0 -13L-2 -15Z', ivory, 0);
  ctx.restore();
}
export function drawTactics(e) {
  const y = -e.r * (e.kind.startsWith('demon') ? 3.18 : 2.9);
  const o = e.order,
    guard = e.duty === 'guard';
  const active = o && !e.stun && o.until > state.time;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (e.duty === 'mender') lantern(active);
  crest(e.duty, -e.r - 10, y + 1);
  if (e.cutUntil > state.time) title(guard ? 'GUARD BROKEN' : 'INTERRUPTED', y - 10, '#ffcc83');
  if (active) {
    const u = Math.max(0, Math.min(1, (state.time - o.start) / (o.until - o.start)));
    const x = o.x - e.x,
      dy = o.y - e.y + heightOf(e) - o.z;
    if (e.duty === 'flank') aim(x, dy, u);
    else {
      bond(x, dy, guard, o);
      const w = guard ? e.r * 2 : 94;
      ctx.fillStyle = ink;
      ctx.fillRect(-w / 2 - 1, y - 8, w + 2, 6);
      ctx.fillStyle = guard ? blue : mint;
      ctx.fillRect(-w / 2, y - 7, w * (guard ? o.left / o.max : u), 4);
      if (!guard) title('MEND · HIT TO BREAK', y - 12, mint);
    }
  }
  ctx.restore();
}
