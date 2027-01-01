// Host-side lantern memories. Keep the durable quest stage separate from the current attempt and its clocks.
import { canReach, closeEnough, groundPoint } from '../combat/altitude.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { curSlot, minions, player, slots, state } from '../core/state.js';
import { onGround } from '../world/layers.js';
import { patrolId } from './book/patrol.js';

export function patrolTask() {
  const on = curSlot?.progress?.story?.on;
  return on?.[patrolId(player.classId)];
}
const feet = () => onGround(player) && !player.alt && !player.jumpT && !player.flying && !player.fallT && !player.voyage;
const near = (target, range) => feet() && closeEnough(player, target, range);
const time = () => state.time;

// Survey a clear stretch of the existing road when the lantern is lit. Neither the
// cart nor a memory can displace a building. A cramped yard gets a shorter lane.
function lane(cart, collides, props) {
  let fallback;
  const crowded = (x, y, r) => props.some((o) => Math.hypot(x - o.x, y - o.y) < r);
  for (const length of [234, 180, 126, 78])
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI * (0.84 + i * 0.375);
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      let free = true,
        clear = true;
      for (let j = length; j > 24; j -= 16) {
        const x = cart.x + j * dx,
          y = cart.y + j * dy;
        if (j >= 56 && crowded(x, y, 78)) clear = false;
        if (collides(x, y, 24)) {
          free = false;
          break;
        }
      }
      if (!free) continue;
      const start = groundPoint(cart.x + 0.36 * length * dx, cart.y + 0.36 * length * dy, cart);
      const end = groundPoint(cart.x + length * dx, cart.y + length * dy, cart);
      if (!canReach(cart, end) || !canReach(start, end)) continue;
      const route = { start, end, angle };
      fallback ??= route;
      if (clear && lamps({ lane: route }).every((o) => !collides(o.x, o.y, 22) && !crowded(o.x, o.y, 56))) return route;
    }
  if (fallback) return fallback;
  // The waystone apron is protected even when a veteran has filled the other plots.
  const a = Math.atan2(player.y - cart.y, player.x - cart.x);
  return { start: groundPoint(cart.x, cart.y, cart), end: groundPoint(player.x, player.y, player), angle: a };
}
function along(p, t) {
  const { start, end } = p.lane;
  return groundPoint(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t, start);
}
function move(p, t) {
  Object.assign(p.actor, along(p, t));
}
function lamps(p) {
  const angle = p.lane.angle;
  return [-1, 1].map((side, i) => {
    const at = along(p, 0.46 + i * 0.39);
    const a = angle + (side * Math.PI) / 2;
    return { ...groundPoint(at.x + 79 * Math.cos(a), at.y + 79 * Math.sin(a), at), angle: a + Math.PI };
  });
}
const escort = (p) =>
  slots.some(
    (s) =>
      s !== curSlot &&
      !s.sim.dead &&
      !s.sim.downed &&
      s.avatar.hp > 0 &&
      s.avatar.originLocked &&
      closeEnough(s.avatar, p.cart, 110),
  );
const grace = (p) => (p.assist ? 1.5 : 0);
function watchStep(p, step, alarm) {
  p.step = step;
  p.started = time();
  p.help = '';
  p.until = 0;
  p.goal = p.lane.end;
  p.alarm = !!alarm;
  p.lamps = null;
  if (step === 3) {
    p.goal = groundPoint(p.actor.x, p.actor.y, p.actor);
    burst(p.goal.x, p.goal.y, '#ffcd72', 22);
    gameSfx('spiritRise');
    return;
  }
  switch (p.job) {
    case 'warrior':
      move(p, step === 1 ? 0.57 : 0);
      p.parried = false;
      if (step === 1) p.until = time() + 4.2;
      break;
    case 'hemomancer':
      move(p, 0.52);
      if (step === 1) p.until = time() + 5;
      break;
    case 'ranger':
      move(p, step === 1 ? 0 : 0.6);
      if (step === 2) {
        p.goal = p.lane.start;
        p.until = time() + 6 + grace(p);
      }
      break;
    case 'necromancer':
      move(p, step === 1 ? 1 : 0);
      break;
    case 'mage':
      move(p, step === 1 ? 0 : 1);
      if (step === 1) launch(p);
      break;
    case 'shadowstalker':
      move(p, 1);
      if (step === 1) p.lamps = lamps(p);
      break;
  }
}
function start(cart, at, collides, survey) {
  const job = player.classId;
  const p = {
    job,
    cart,
    lane: lane(cart, collides, survey(cart)),
    actor: { r: 18, hp: job === 'hemomancer' ? 32 : 100, max: 100, patrol: true, shell: 0, shellEnd: 0 },
  };
  move(p, 1);
  p.assist = escort(p);
  watchStep(p, at.step, at.alarm);
  curSlot.patrol = p;
  player.face = Math.atan2(p.actor.y - player.y, p.actor.x - player.x);
  burst(cart.x, cart.y - 20, '#82ffe8', 22);
  gameSfx('spiritRise');
  uiChanged('frontRefresh');
}
function seen(p) {
  if (!feet() || player.stealthUntil > time()) return false;
  return p.lamps.some((l) => {
    const dx = player.x - l.x,
      dy = player.y - l.y;
    const d = Math.hypot(dx, dy);
    return d <= 132 && dx * Math.cos(l.angle) + dy * Math.sin(l.angle) >= d * Math.cos(0.48);
  });
}
// All interactions are re-evaluated on the authority, including the target and its distance.
export function watchPrompt(at, cart) {
  if (!at || at.step >= 4) return;
  const p = curSlot.patrol;
  if (!p) return near(cart, 88) && (at.step ? 'RELIGHT PATROL LANTERN' : 'INSPECT PATROL LANTERN');
  if (p.step !== at.step || (p.cart && p.cart !== cart)) return;
  if (at.step === 3 && near(p.goal, 65)) return 'RECOVER THE KEEPSAKE';
  if (at.step !== 1 || !near(p.goal, 55)) return;
  if (p.job === 'ranger') return 'READ THE PRINTS';
  if (p.job === 'shadowstalker' && player.stealthUntil > time()) return 'STEAL THE CLAPPER';
}
export function useWatch(at, cart, collides, survey, count) {
  if (!watchPrompt(at, cart)) return;
  const p = curSlot.patrol;
  if (!p) {
    if (at.step === 0) count();
    start(cart, at, collides, survey);
  } else if (at.step === 3) {
    burst(p.goal.x, p.goal.y, '#ffc277', 16);
    curSlot.patrol = null;
    count();
  } else {
    count();
    watchStep(p, at.step, at.alarm);
  }
}
export function watchTarget(cart) {
  const p = curSlot.patrol;
  if (!p) return cart;
  if (p.step === 3) return p.goal;
  if (p.step === 1) return ['warrior', 'hemomancer'].includes(p.job) ? p.actor : p.goal;
  return p.job === 'warrior' || p.job === 'mage' ? p.goal : p.actor;
}

function warning(p, id, words) {
  p.help = id;
  toast(words);
  gameSfx('ui');
}
function warrior(p) {
  if (p.step === 2) {
    const t = Math.min(1, (time() - p.started) / 3);
    move(p, t);
    if (p.bannerUntil > time() && near(p.goal, 82)) {
      p.covered ??= time();
      return t === 1 && time() - p.covered >= (p.assist ? 0.5 : 1.4);
    }
    p.covered = undefined;
    return false;
  }
  if (p.counter) return true;
  if (time() < p.until) return;
  if (!p.parried && near(p.actor, 98) && player.parryUntil > time()) {
    player.parryUntil = 0;
    p.parried = true;
    p.until = player.riposteUntil = time() + 4;
    burst(player.x, player.y, '#fff3ad', 16);
    gameSfx('iceSpike');
    toast('PARRIED · CLEAVE TO RIPOSTE');
  } else {
    p.parried = false;
    p.until = time() + 4.2;
    burst(p.actor.x, p.actor.y, '#ff965c', 15);
    warning(p, 'retry', 'TRY AGAIN · GUARD INSIDE THE RING BEFORE IMPACT');
  }
}
function launch(p) {
  p.launch = time();
  p.until = p.launch + 5.6 + grace(p);
}
function mage(p) {
  if (p.step === 2) return p.kindled;
  const left = p.until - time();
  if (p.frozen) {
    if (closeEnough(p.actor, p.goal, 68, 'area')) return true;
    p.frozen = false;
    launch(p);
    warning(p, 'early', 'TOO SOON · WAIT FOR THE SPARK TO ENTER THE RING');
  } else if (left <= 0) {
    launch(p);
    warning(p, 'retry', 'THE SPARK GOT AWAY · WAIT BY THE KILN');
  }
  move(p, Math.max(0, Math.min(1, (time() - p.launch) / 4)));
}
function ranger(p) {
  if (p.step === 1) return;
  if (p.caught) return true;
  if (p.marked) {
    // An arrow pins the courier long enough for the wolf. If it expires a new wolf can take over.
    if (!p.pin) p.pin = time();
    if (time() - p.pin < 3 + grace(p)) return;
  }
  if (time() >= p.until) {
    p.marked = false;
    p.pin = 0;
    p.until = time() + 6 + grace(p);
    warning(p, 'retry', 'THE TRAIL WASHED AWAY · PICK UP THE SCENT AGAIN');
  }
  move(p, 0.6 * Math.max(0, Math.min(1, (p.until - time()) / 5)));
}
function shadow(p, at) {
  if (p.step === 2) {
    if (p.alarm) move(p, 0.5 + 0.5 * Math.cos((time() - p.started) * (p.assist ? 0.78 : 1.25)));
    return p.cut;
  }
  p.lamps.forEach((l, i) => {
    l.angle = p.lane.angle + ((i ? -1 : 1) * Math.PI) / 2 + Math.sin((time() - p.started) * (p.assist ? 0.85 : 1.3) + i) * 0.56;
  });
  if (time() - p.started >= 1 && !near(p.cart, 78) && seen(p)) {
    at.alarm = true;
    warning(p, 'alarm', 'SPOTTED · CUT THE RUNNER’S CORD');
    return true;
  }
}
function necromancer(p) {
  if (p.step === 2) return p.caught;
  let raised = 0;
  for (const m of minions)
    if (m.pid === curSlot.id && m.source === 'dead' && m.life > 0 && closeEnough(m, p.goal, p.assist ? 210 : 144, 'spell'))
      raised++;
  return raised >= 2;
}
function healer(p) {
  const a = p.actor;
  if (p.step === 2) return p.channel && a.hp >= (p.assist ? 68 : 80);
  if (time() < p.until) return;
  if (a.shell > 0 && a.shellEnd > time()) {
    a.shell = 0;
    a.shellEnd = 0;
    burst(a.x, a.y, '#ffb4d3', 22);
    return true;
  }
  a.hp = Math.max(16, a.hp - 8);
  p.until = time() + 5;
  warning(p, 'retry', 'FEN IS FADING · SHIELD HER BEFORE THE PULSE');
}
const handlers = { warrior, ranger, mage, shadowstalker: shadow, necromancer, hemomancer: healer };
export function tickWatch(p, at, cart, count) {
  // Abandon only this attempt when leaving. Resuming from the lantern reconstructs
  // the same saved stage with fresh timers and without duplicating any rewards.
  if (
    !at ||
    at.step !== p.step ||
    cart !== p.cart ||
    player.hp <= 0 ||
    state.downed ||
    state.dead ||
    !onGround(player) ||
    Math.hypot(cart.x - player.x, cart.y - player.y) > 540
  ) {
    curSlot.patrol = null;
    return;
  }
  if (p.step === 3) return;
  p.assist = escort(p);
  if (handlers[p.job](p, at)) {
    count();
    watchStep(p, at.step, at.alarm);
  }
}
