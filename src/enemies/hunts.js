// Short-range calls for help and flanking around one hero. Host-only groups never enter a guest snapshot.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { bossSay, emit, reporting } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { beginBlow, cancelBlow } from './attacks.js';
import { awake } from './rest.js';

export function engage(e) {
  Object.assign(e.ai, { state: 'combat', returnX: e.x, returnY: e.y, returnPatrolIndex: e.patrolIndex });
  if (e.roost) e.roost = false;
}
const wolves = new Set(['stalker', 'moorStalker', 'mossStalker', 'rareStalker']);
const joinsPack = (e) => wolves.has(e.kind) || (e.postHunter && e.kind === 'ashStalker');
const packs = new WeakMap();
const turn = 2 * Math.PI;
const bearing = (e) => Math.atan2(e.y - player.y, e.x - player.x);
const close = (a, b, r) => Math.abs(a.x - b.x) <= r && Math.abs(a.y - b.y) <= r && spaceDistance(a, b) <= r;

export function leavePack(e) {
  const pack = packs.get(e);
  if (!pack) return;
  packs.delete(e);
  pack.members.splice(pack.members.indexOf(e), 1);
  if (pack.members.length === 1) packs.delete(pack.members[0]);
}
function formPack(lead, joinsHunt) {
  if (lead.ai.lookForPack > state.time) return;
  lead.ai.lookForPack = state.time + 0.6;
  const members = [lead];
  for (const e of awake()) {
    if (
      e === lead ||
      !joinsPack(e) ||
      e.hp <= 0 ||
      e.friend ||
      e.duty ||
      e.quest ||
      e.stun > 0 ||
      e.outpost !== lead.outpost ||
      e.guardId !== lead.guardId ||
      e.cacheGuard !== lead.cacheGuard ||
      !e.ai ||
      e.ai.state === 'return' ||
      packs.has(e) ||
      !close(lead, e, 390) ||
      !close(e, player, e.ai.leashDistance) ||
      !joinsHunt(e) ||
      !canReach(e, lead)
    )
      continue;
    if (e.ai.state === 'idle') engage(e);
    members.push(e);
    if (members.length === 5) break;
  }
  if (members.length < 2) return;
  const start = bearing(lead);
  const angle = (e) => (bearing(e) - start + turn) % turn;
  members.sort((a, b) => angle(a) - angle(b));
  const pack = { members, pid: curSlot.id, start, since: state.time, next: 0, until: state.time + 1.35 };
  for (const e of members) packs.set(e, pack);
  return pack;
}
// Only one wolf rushes in at a time. A missed turn or an obstructed path cannot hold up the rest of the pack.
export function flank(e, d, step, chase, joinsHunt) {
  if (!joinsPack(e) || e.quest) return false;
  let pack = packs.get(e);
  if (pack && pack.pid !== curSlot.id) {
    leavePack(e);
    pack = null;
  }
  pack ??= formPack(e, joinsHunt);
  if (!pack) return false;
  const n = pack.members.length,
    i = pack.members.indexOf(e);
  if (state.time >= pack.until) {
    pack.next = (pack.next + 1) % n;
    pack.until = state.time + 0.94;
  }
  if (i === pack.next % n) {
    if (beginBlow(e, d)) pack.until = state.time + 0.52;
    else if (d > e.r + player.r + 2) chase(e, player, step * (d < 126 ? 1.86 : 1.22));
    return true;
  }
  if (d > 172) {
    chase(e, player, step * 1.16);
    return true;
  }
  // Walk around the rim instead of taking a shortcut through the player to reach the opposite side.
  const wanted = pack.start + (turn * i) / n + (state.time - pack.since) * 0.48;
  const angle = bearing(e),
    gap = wanted - angle;
  const a = angle + Math.max(-0.72, Math.min(0.72, Math.atan2(Math.sin(gap), Math.cos(gap))));
  const r = 88 + (i % 2) * 14;
  chase(e, { x: player.x + r * Math.cos(a), y: player.y + r * Math.sin(a) }, step * 1.25);
  return true;
}

const shaken = (e) => e.hp <= e.max * 0.28;
const runners = new WeakMap();
export function settleBandit(e) {
  if (e.kind !== 'bandit') return;
  runners.delete(e);
  if (e.sami) {
    e.rageUntil = 0;
    e.ai.nextRage = 0;
    e.ai.taunts = 0;
    e.ai.nextHiss = 0;
  }
  if (e.fleeing && shaken(e)) e.ai.recoverAt = state.time + 10;
  else e.ai.recoverAt = null;
  e.fleeing = false;
  e.hidden = !!e.ambusher && !e.ai.recoverAt;
  e.alarmAt = null;
}
// A wounded runner who gets home stays vulnerable for ten seconds. Hitting one interrupts recovery.
export function resting(e) {
  if (!e.ai.recoverAt) return false;
  if (e.ai.state === 'idle') {
    if (state.time < e.ai.recoverAt) return true;
    e.hp = e.max;
    e.hidden = !!e.ambusher;
  }
  e.ai.recoverAt = null;
  return false;
}
function recruitable(other, e, radius) {
  return (
    other.kind === 'bandit' &&
    other !== e &&
    !other.friend &&
    !shaken(other) &&
    other.ai.state === 'idle' &&
    close(other, e, radius) &&
    close(other, player, other.ai.leashDistance) &&
    canReach(e, other)
  );
}
// Choose a destination once. Only a runner who survives to sound the horn can pull nearby reinforcements.
function breakAway(e) {
  let ally,
    best = 540;
  for (const other of awake()) {
    if (!recruitable(other, e, best)) continue;
    ally = other;
    best = spaceDistance(other, e);
  }
  const run = { ally, callAt: state.time + 0.42 };
  runners.set(e, run);
  e.fleeing = true;
  cancelBlow(e);
  return run;
}
function callForHelp(e) {
  e.alarmAt = state.time;
  emit({ type: 'sfx', name: 'horn', x: e.x, y: e.y });
  for (const other of awake()) {
    if (!recruitable(other, e, 208)) continue;
    engage(other);
    other.alarmAt = state.time;
  }
}
// Move sideways around the target if another blade is in the way, without rotating a committed strike.
function makeRoom(e, d, step, steer) {
  if (d > 132 || e.blow || e.volleyAim) return;
  const a = bearing(e);
  let aside = 0;
  for (const other of awake()) {
    if (other.kind !== 'bandit' || other === e || other.hp <= 0 || other.fleeing || !close(e, other, 53)) continue;
    const side = Math.sin(a - bearing(other)) || e.homeY - other.homeY || e.homeX - other.homeX;
    aside += Math.sign(side) * (1 - spaceDistance(e, other) / 53);
  }
  const shift = Math.max(-1, Math.min(1, aside * 2.8)) * step;
  const back = d < 40 ? step : 0;
  if (shift || back) steer(e, Math.cos(a) * back - Math.sin(a) * shift, Math.sin(a) * back + Math.cos(a) * shift);
}
const taunts = ['Come say that to me face!', 'Hold yer nose, lads. I had onions!', 'Even the flies came back for seconds!'];
export function banditTactics(e, d, step, chase, steer) {
  if (e.sami) {
    if (e.rageUntil > state.time) return true;
    if (!e.blow && !(e.ai.nextRage > state.time) && d < 320 && canReach(e, player)) {
      e.rageUntil = player.rageUntil = state.time + 3;
      e.ai.nextRage = state.time + 14;
      const line = e.ai.taunts || 0;
      reporting(null, e, () => bossSay('SAMI', taunts[line]));
      e.ai.taunts = (line + 1) % taunts.length;
      callForHelp(e);
      return true;
    }
    return false;
  }
  if (e.hidden && (d < 92 || e.hp < e.max)) e.hidden = false;
  if (!shaken(e) && !e.fleeing) {
    makeRoom(e, d, step, steer);
    return false;
  }
  const run = runners.get(e) || breakAway(e);
  if (run.callAt != null) {
    const ally = run.ally;
    const distance = ally && ally.hp > 0 && ally.ai.state === 'idle' ? spaceDistance(ally, e) : 0;
    if (state.time >= run.callAt && (distance <= 120 || state.time > run.callAt + 2.6)) {
      callForHelp(e);
      run.callAt = null;
    } else if (distance > 42) {
      chase(e, ally, step * 1.4);
      return true;
    }
  }
  const a = bearing(e);
  steer(e, Math.cos(a) * step * 1.4, Math.sin(a) * step * 1.4);
  return true;
}
