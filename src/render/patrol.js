// Personal projections from the red-feather cart. Queue each foot, actor and telegraph at its own ground elevation.
import { state } from '../core/state.js';
import { ctx as g, inView } from './canvas.js';
import { light } from './gradients.js';
import { atelier } from './hamlets.js';
import { drawBrute, drawCourier, drawGuard, stamp, watchHelm } from './patrolCast.js';
import { drawBell, drawPrize, feather, fetters, keepsake, kiln, lostWatch, rally, sentry, spark } from './patrolRelics.js';

const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const motion = () => (reduced?.matches ? 0 : state.time);
const tau = Math.PI * 2,
  honey = '#ffd776',
  cream = '#fff6c7',
  mint = '#a2ffe7',
  ink = '#14172f',
  alert = '#ff734c';
const clamp = (n) => Math.max(0, Math.min(1, n));
function at(o) {
  g.translate(o.x, o.y);
  g.lineCap = g.lineJoin = 'round';
}
function ring(x, y, r, color, w = 1.5, amount = 1) {
  if (!(r > 0 && amount > 0)) return;
  g.lineWidth = w;
  g.strokeStyle = color;
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + tau * amount);
  g.stroke();
}
function cross(x, y, r, c) {
  const { tile } = atelier(g);
  tile(c, [x - r, y, x - 1, y - 1, x, y - r * 1.3, x + 1, y - 1, x + r, y, x + 1, y + 1, x, y + r * 1.3, x - 1, y + 1], null);
}
function projection(t, w = 23) {
  const { oval } = atelier(g);
  oval(0, 0, w + 1, 7, '#0c163083');
  light(g, 0, 0, w * 1.8, '#33edd4b3', 0.4);
  light(g, 0, -19, w * 1.5, '#48e6ee58', 1.15);
  g.strokeStyle = '#83ffe9aa';
  g.lineWidth = 1.3;
  g.beginPath();
  g.ellipse(0, 0, w, 6.6, 0, 0, tau);
  g.stroke();
  for (let i = 0; i < 6; i++) {
    const f = (t * 0.44 + i * 0.382) % 1;
    const x = (i % 2 ? 1 : -1) * (w - 4 + Math.sin(i * 2 + f * 6) * 5);
    cross(x, -f * 46 + 2, Math.sin(f * Math.PI) * 2.5, mint);
  }
}
// Keep the central figure readable. The ring grows to the full radius just as the blow lands.
function warning({ actor, parried, until }) {
  at(actor);
  const r = 98;
  if (parried) {
    ring(0, 0, r, ink, 3);
    ring(0, 0, r, mint, 1.5);
    ring(0, 0, r - 4, cream, 2.5, clamp((until - state.time) / 4));
    return;
  }
  const f = clamp(1 - (until - state.time) / 4.2);
  const { oval } = atelier(g);
  oval(0, 0, r, r, '#a91f3823');
  oval(0, 0, r * f, r * f, '#ff47002c');
  ring(0, 0, r, ink, 4);
  ring(0, 0, r, alert, 2);
  ring(0, 0, r * f, cream, 2);
  notches(r, alert);
}
function notches(r, color) {
  const { tile } = atelier(g);
  for (let i = 0; i < 4; i++) {
    tile(color, [-5, r + 2, 0, r - 6, 5, r + 2], ink, 1.3);
    g.rotate(Math.PI / 2);
  }
}
function gathering(p) {
  at(p.goal);
  const r = p.job === 'mage' ? 68 : 82;
  const { oval } = atelier(g);
  oval(0, 0, r, r, '#0c405f3b');
  ring(0, 0, r, ink, 3.5);
  ring(0, 0, r, mint, 1.7);
  notches(r, mint);
}
// Patrol lamps keep their mechanical angle even under reduced motion.
function beam(lamp) {
  at(lamp);
  g.rotate(lamp.angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 132, -0.48, 0.48);
  g.closePath();
  g.fillStyle = '#ffac3350';
  g.fill();
  g.strokeStyle = '#50192ca8';
  g.lineWidth = 3.5;
  g.stroke();
  g.strokeStyle = honey;
  g.lineWidth = 1.7;
  g.stroke();
  g.clip();
  light(g, 0, 0, 138, '#fff496b0');
}
function lampPost(lamp) {
  at(lamp);
  stamp(sentry);
  light(g, 0, -32, 23, '#ffae3d99');
  const { oval } = atelier(g);
  const x = 8 * Math.cos(lamp.angle),
    y = -30 + 6 * Math.sin(lamp.angle);
  oval(x, y, 5, 5, '#593038');
  oval(x, y, 3.3, 3.3, cream);
}
// Spaced prints reveal which way the runner went. Interpolate both map position and floor height.
function tracks({ actor: a, goal: b, step }) {
  at(a);
  const { oval } = atelier(g);
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy);
  const t = motion(),
    count = Math.min(18, Math.floor(len / 24));
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count;
    g.save();
    g.translate(dx * f, (dy + (a.z || 0) - (b.z || 0)) * f);
    g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
    g.translate(i % 2 ? 5 : -5, 0);
    g.globalAlpha *= 0.56 + 0.44 * Math.pow(Math.max(0, Math.cos(t * 4 - i)), 2);
    if (step === 1) {
      oval(0, 1, 5.5, 4.5, ink);
      oval(0, 1, 4.1, 3, mint);
      for (let j = -1; j <= 1; j++) {
        const y = -6 + Math.abs(j) * 1.5;
        oval(j * 4.4, y, 2.5, 3, ink);
        oval(j * 4.4, y, 1.55, 2, cream);
      }
    } else {
      oval(0, 0, 3.2, 5.3, '#27152aab');
      oval(0, 6.5, 2.6, 1.6, '#27152aab');
    }
    g.restore();
  }
}
function aim(y, success = false) {
  const c = success ? mint : honey;
  const { line } = atelier(g);
  const tip = y + Math.sin(motion() * 3.5) * 2;
  line(ink, 5, -6, tip - 7, 0, tip, 6, tip - 7);
  line(c, 2.5, -6, tip - 7, 0, tip, 6, tip - 7);
  if (success) cross(0, tip - 8, 3, cream);
}
function dial(y, f, color) {
  const { oval, line } = atelier(g);
  oval(0, y, 10, 10, ink);
  ring(0, y, 8, color, 2.5, clamp(f));
  line(cream, 1.6, 0, y - 4, 0, y + 1);
  oval(0, y + 4, 1, 1, cream);
}
function scout(p, t) {
  const { block, line } = atelier(g);
  const a = p.actor;
  const shield = a.shell > 0 && a.shellEnd > state.time;
  drawGuard(t, p.step === 1 || a.hp < a.max * 0.6);
  if (shield) {
    light(g, 0, -18, 34, '#fa487657');
    ring(0, -18, 31, '#542046', 3);
    ring(0, -18, 31, '#ff8caa', 1.6);
    cross(-22, -39, 4, cream);
  }
  block(-23, -60, 46, 7, ink);
  block(-22, -59, 44 * clamp(a.hp / a.max), 5, a.hp < a.max * 0.5 ? alert : '#68df96', null);
  if (shield) block(-22, -60, 44 * clamp(a.shell / a.max), 2, cream, null);
  line(ink, 6, -32, -57, -26, -57);
  line(ink, 6, -29, -60, -29, -54);
  line(mint, 2.5, -32, -57, -26, -57);
  line(mint, 2.5, -29, -60, -29, -54);
  if (p.step === 1) dial(-76, 1 - (p.until - state.time) / 5, shield ? mint : alert);
  else if (p.channel) {
    for (let i = 0; i < 3; i++) cross(10 * i - 10, -65 - 3 * Math.sin(t * 6 - i), 3, mint);
  }
}
function actor(p) {
  const t = motion(),
    a = p.actor;
  at(a);
  // The frozen spark shares the kiln’s light well.
  if (p.job !== 'mage' || p.step !== 2) projection(t, p.job === 'warrior' && p.step === 1 ? 31 : 21);
  switch (p.job) {
    case 'warrior':
      if (p.step === 1) {
        const left = p.until - state.time;
        drawBrute(t, p.parried ? 0.14 : clamp((4.05 - left) * 0.62) * clamp(left * 4.6), p.parried);
        if (p.parried) aim(-70, true);
      } else {
        if (p.goal.x > a.x) g.scale(-1, 1);
        drawGuard(t, false, Math.hypot(a.x - p.goal.x, a.y - p.goal.y) >= 1);
      }
      break;
    case 'hemomancer':
      scout(p, t);
      break;
    case 'mage':
      spark(t, p.step === 2);
      break;
    case 'necromancer':
      fetters(t);
      aim(-51, p.marked);
      break;
    case 'shadowstalker': {
      if (!p.alarm) {
        drawBell(t, true);
        aim(-63);
        break;
      }
      // The alarm runner doubles back, while the courier runs towards the water.
      const returning = Math.sin((state.time - p.started) * (p.assist ? 0.78 : 1.25)) < 0;
      if (returning === p.goal.x > a.x) g.scale(-1, 1);
      drawCourier(t, true);
      aim(-53);
      break;
    }
    case 'ranger':
      if (p.goal.x > a.x) g.scale(-1, 1);
      drawCourier(p.marked ? 0 : t, false);
      aim(-53, p.marked);
      break;
  }
}
function goal(p) {
  const t = motion();
  at(p.goal);
  projection(t);
  if (p.step === 3) {
    // A melee finisher can leave the hero standing directly over the clue.
    // Suspend it clear of their head and carry the light down to the pickup.
    const { line } = atelier(g);
    line('#c9fafa96', 1.4, 0, 0, 0, -60);
    for (let i = 0; i < 4; i++) {
      const f = (t * 0.6 + i / 4) % 1;
      cross(Math.sin(f * tau) * 6, -f * 56, 1 + Math.sin(f * Math.PI) * 2, cream);
    }
    g.translate(0, -50);
    drawPrize(t, p.job);
    aim(-62, true);
    return;
  }
  switch (p.job) {
    case 'warrior':
      rally(t);
      break;
    case 'mage':
      kiln(p.step === 2, t);
      break;
    case 'ranger': {
      const { oval, tile } = atelier(g);
      if (p.step === 1) {
        tile('#633746', [-10, -2, -17, -9, 0, -10, 7, -3], ink);
        stamp(feather, -3, -6);
        aim(-41, true);
      } else {
        for (let i = 0; i < 3; i++) {
          const y = 7 * i - 10;
          oval(0, y, 29 - i * 2, 5, '#102e477a');
          oval(Math.sin(t * 2 + i) * 4, y - 1, 19 - i * 3, 1.5, mint);
        }
      }
      break;
    }
    case 'necromancer':
      lostWatch(t);
      aim(-49);
      break;
    case 'shadowstalker':
      drawBell(t, false);
      aim(-63);
      break;
  }
}
function schedule(add, o, paint, p, pad = 120) {
  if (o && inView(o.x, o.y - (o.z || 0), pad)) add(o.y, paint, p, o.z || 0);
}
export function addPatrol(add, p) {
  if (!p) return;
  const { job, step, actor: a, goal: b } = p;
  if (step === 3) {
    schedule(add, b, goal, p, 142);
    return;
  }
  if (job === 'shadowstalker' && step === 1) {
    for (const lamp of p.lamps) schedule(add, lamp, beam, lamp, 140);
    for (const lamp of p.lamps) schedule(add, lamp, lampPost, lamp);
  }
  if (job === 'warrior' && step === 1) schedule(add, a, warning, p);
  if ((job === 'warrior' && step === 2) || (job === 'mage' && step === 1)) schedule(add, b, gathering, p);
  if (job === 'ranger') schedule(add, a, tracks, p, 460);
  // All six memories have a moving or hittable figure in step two. The flag
  // and kiln are destinations, while the wounded scout has no separate prop.
  if (
    job === 'mage' ||
    job === 'ranger' ||
    (job === 'warrior' && step === 2) ||
    (step === 1 && (job === 'necromancer' || job === 'shadowstalker'))
  )
    schedule(add, b, goal, p);
  if (step === 2 || job === 'warrior' || job === 'mage' || job === 'hemomancer') schedule(add, a, actor, p);
}
function memorial({ cart, job }) {
  at(cart);
  g.translate(48, 4);
  const { oval, line, ink } = atelier(g);
  oval(0, 0, 19, 5, '#17182782');
  if (job === 'necromancer') {
    stamp(watchHelm, -7, -3, 0.73);
    stamp(watchHelm, 6, -4, 0.7);
  } else {
    line(ink, 4, -10, 0, 10, 0);
    line('#cf9061', 2, -9, -1, 9, -1);
    stamp(feather, 0, -7, 0.84);
    g.translate(0, -6);
    keepsake(job, 0.6);
  }
  light(g, 0, -5, 16, '#ffd6686a');
  cross(-6, -9, 2 + Math.sin(motion() * 2), cream);
}
export function addMemorial(add, cart, job) {
  if (job && cart && inView(cart.x, cart.y - (cart.z || 0), 130)) add(cart.y + 4, memorial, { cart, job }, cart.z || 0);
}
