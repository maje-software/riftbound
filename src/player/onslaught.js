// Charge follows a reachable enemy over several ticks. The host alone resolves shield contact.
import { paperTarget, strikePaper } from '../quests/callings.js';
import { canReach, heightOf, spaceDistance } from '../combat/altitude.js';
import { emit, shakeAtLeast } from '../core/events.js';
import { NET } from '../core/session.js';
import { curSlot, player, state, frostNovaFx } from '../core/state.js';
import { JUMP_TIME, LAND_TIME } from '../world/air.js';
import { inChasm } from '../world/chasms.js';
import { tryMove } from '../world/collision.js';
import { riskyDeck } from '../world/faults.js';
import { blockedInAir } from './flight.js';
import { canHit } from './combat.js';
import { foesNear, flashFx, push, strike, stun } from './strike.js';
import { cue } from './cues.js';
const live = new WeakMap();
const preparation = 0.045;
const reach = (t) => (t.r || 18) + 22;
export const chargeRange = (tal) => 285 + tal[0] * 54.25;

export function charging(a = player) {
  const q = live.get(a);
  if (!q) return false;
  if (
    a.tp !== q.tp ||
    a.hp <= 0 ||
    a.fallT ||
    !!a.alt !== !!q.wings ||
    a.classId !== 'warrior' ||
    state.time < q.at - 0.15 ||
    state.time - q.at > 0.64 ||
    Math.hypot(a.x - q.lastX, a.y - q.lastY) > 5
  ) {
    live.delete(a);
    return false;
  }
  return true;
}
// A shot may pass over a low object that will stop a body. Test a copy with the same radius,
// step limit and bridge support before consuming Ember. Never select livestock or friendly guards.
function land(a, x, y) {
  if (riskyDeck(x, y, state.time) || (player.alt && blockedInAir(x, y))) return false;
  if (!a.jumpT) return !tryMove(a, x, y);
  // Free jumps can cross gaps. A guided charge must follow the same safe path as its grounded scout,
  // even if a moving target veers off the road after takeoff.
  const feet = { x: a.x, y: a.y, r: a.r, z: a.z, surfaceId: a.surfaceId };
  if (tryMove(feet, x, y)) return false;
  Object.assign(a, feet);
  return true;
}
export function nearestCharge(tal) {
  if (player.fallT || charging()) return null;
  // Even a short dive must respect walking trials and the walls of the current layer.
  if (player.alt && blockedInAir(player.x, player.y)) return null;
  if ((player.jumpT || player.alt) && (inChasm(player.x, player.y, player.r) || riskyDeck(player.x, player.y, state.time)))
    return null;
  const max = chargeRange(tal);
  const targets = foesNear(player.x, player.y, max, false, player, 'spell');
  const paper = paperTarget('ram', max);
  if (paper && (paper.aimed || !targets.length)) targets.unshift(paper);
  for (const target of targets) {
    const dx = target.x - player.x,
      dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    const run = Math.max(0, dist - reach(target));
    const face = dist ? Math.atan2(dy, dx) : player.face;
    const { x, y, r, z, surfaceId } = player;
    const scout = { x, y, r, z, surfaceId };
    const steps = Math.ceil(run / 9);
    let blocked = false;
    for (let i = 1; i <= steps; i++) {
      const along = (run * i) / steps;
      if (!land(scout, x + Math.cos(face) * along, y + Math.sin(face) * along)) {
        blocked = true;
        break;
      }
    }
    if (blocked || !canReach(scout, target, 'melee')) continue;
    // Test the short reach past the shield too. A thin tree beside the target must absorb the approach.
    const gap = Math.min(Math.max(0, dist - run - (target.r || 18)), 21);
    scout.r = 3;
    if (gap && !land(scout, scout.x + Math.cos(face) * gap, scout.y + Math.sin(face) * gap)) continue;
    return { target, face, run, max };
  }
  return null;
}

export function startCharge(route, tal, power) {
  if (!route) return;
  const { x, y, tp } = player;
  const z = heightOf(player);
  const { face, target, run, max } = route;
  const duration = preparation + Math.max(0.065, run / 1175);
  // Mirror the rising half of the parabola at the same height and drive the descent to shield contact.
  // A late cast never extends airtime. Only an accepted order takes control of the jump.
  const jump = Math.min(JUMP_TIME, player.jumpT || 0);
  const descendFrom = jump ? Math.max(jump, JUMP_TIME - jump) : 0;
  if (jump) {
    player.jumpT = descendFrom;
    player.flipAt = 0;
  }
  player.dash = 0;
  player.face = face;
  player.inv = Math.max(player.inv, duration + 0.13 + tal[1] * 0.15, 0.35 + tal[1] * 0.15);
  state.moveTarget = null;
  const predicted = NET.role === 'guest';
  const trace = { style: 'charge', x, y, z, age: 0, radius: 0, duration: 0.81, face, dx: 0, dy: 0, endZ: z };
  if (!predicted) {
    cue(4);
    frostNovaFx.push(trace);
  }
  live.set(player, {
    at: state.time,
    tp,
    elapsed: 0,
    descendFrom,
    wings: player.alt || 0,
    duration,
    landAfter: Math.min(duration, JUMP_TIME - jump),
    speed: run / (duration - preparation),
    target,
    left: max,
    damage: (23 + tal[2] * 8) * power + 0.45 * player.shotDamage,
    lastX: x,
    lastY: y,
    trace,
    predicted,
  });
}

function stop(q, hit) {
  live.delete(player);
  if (hit && player.jumpT) {
    player.jumpT = 0;
    player.landT = LAND_TIME;
  }
  if (q.predicted) return;
  // A guest predicts movement, then accepts the host's final support once. Late input cannot
  // move it back through a wall or a boss which has stepped in front of the charge.
  if (curSlot.remote) {
    player.tp = (player.tp || 0) + 1;
    if (q.wings) curSlot.chargeFlight = { tp: player.tp, alt: player.alt };
  }
  q.trace.finished = q.trace.age;
  q.trace.duration = q.trace.age + 0.28;
  const { x, y, z, face } = player;
  if (!hit) return;
  const t = q.target;
  const angle = Math.atan2(t.y - y, t.x - x);
  const d = Math.min(27, Math.hypot(t.x - x, t.y - y) * 0.75);
  flashFx('ram', x + d * Math.cos(angle), y + d * Math.sin(angle), 96, 0.43, { z, face });
  emit({ type: 'sfx', name: 'ram', classId: 'warrior', slot: 4, x, y, z, aim: face, impact: true });
  shakeAtLeast(3.6);
  player.combo = 2;
  player.comboUntil = state.time + 3;
  if (strikePaper(t)) return;
  strike(t, q.damage, 4);
  if (t.hp > 0) {
    stun(t, 0.8);
    push(t, x, y, 18);
  }
}
export function advanceCharge(dt, confine, interrupted = false) {
  if (!charging()) return false;
  const q = live.get(player);
  const target = q.target;
  if (interrupted || !canHit(target) || !canReach(player, target, 'spell')) {
    stop(q, false);
    return true;
  }
  const prior = q.elapsed;
  q.elapsed += dt;
  // Swoop to shield height along the scouted track. Keep the wings out through impact
  // so holding Space carries the hero smoothly back up, including on the predicting guest.
  if (q.wings) {
    const f = Math.min(1, q.elapsed / q.duration);
    player.alt = q.wings + (Math.min(q.wings, 0.07) - q.wings) * (f * f * (3 - 2 * f));
  }
  if (q.descendFrom && player.jumpT) {
    if (q.elapsed >= q.landAfter) {
      player.jumpT = 0;
      player.landT = LAND_TIME;
    } else player.jumpT = q.descendFrom + (JUMP_TIME - q.descendFrom) * (q.elapsed / q.landAfter);
  }
  if (q.elapsed <= preparation) return true;
  const d = Math.hypot(target.x - player.x, target.y - player.y);
  if (d > 0) player.face = Math.atan2(target.y - player.y, target.x - player.x);
  const remaining = Math.max(0, d - reach(target));
  const step = Math.min(q.left, remaining, Math.max(680, q.speed) * (q.elapsed - Math.max(preparation, prior)));
  const count = Math.ceil(step / 8);
  const dx = Math.cos(player.face),
    dy = Math.sin(player.face);
  let blocked = false;
  for (let i = 0; i < count; i++) {
    const length = step / count;
    if (!land(player, player.x + dx * length, player.y + dy * length)) {
      blocked = true;
      break;
    }
    q.left -= length;
  }
  confine();
  const distance = Math.hypot(player.x - q.lastX, player.y - q.lastY);
  q.lastX = player.x;
  q.lastY = player.y;
  player.walkCycle += Math.min(distance * 0.13, dt * 55);
  player.walkBlend = Math.min(1, player.walkBlend + dt * 21);
  const trail = q.trace;
  trail.dx = player.x - trail.x;
  trail.dy = player.y - trail.y;
  trail.radius = Math.hypot(trail.dx, trail.dy);
  trail.endZ = heightOf(player);
  const impact = !blocked && spaceDistance(player, target) <= reach(target) + 9 && canReach(player, target, 'melee');
  if (blocked || (impact && q.elapsed >= 0.098) || q.elapsed >= 0.48 || q.left <= 0.01) stop(q, impact);
  return true;
}
