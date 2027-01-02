// Hemomancy, two sworn companions, smart or explicit focus and delayed healing. No additional player slots.
import { brush, releaseInk } from '../../quests/callings.js';
import { patrolScout } from '../patrolCombat.js';
import { soak } from '../../combat/elements.js';
import { supportAlly } from '../assists.js';
import { quenchArea } from '../../world/breakables.js';
import { RATES } from '../buffs.js';
import { applyShell, eachBond, eclipseActive, linked, surge } from '../healing.js';
import { statTotals } from '../progress.js';
import { player as a, state, mouseWorld, slots, curSlot, localSlot, slotById } from '../../core/state.js';
import { burst, gameSfx, toast, addDamageNumber } from '../../core/events.js';
import { pocketAt } from '../../core/constants.js';
import { aimPoint, foesNear, practiceFoes, flashFx, learnTechnique, strike } from '../strike.js';
import { talentGives as perk } from '../talents.js';
import { moveEntity } from '../../world/collision.js';
import { canReach, closeEnough, groundPoint, heightOf, spaceDistance, traceShot } from '../../combat/altitude.js';
import { setSupport } from '../../world/elevation.js';
import { onGround } from '../../world/layers.js';

const fresh = () => ({
  allies: [],
  orbs: [],
  near: null, // foes around, looked up ten times a second
  command: null, // the creature aimed at last: { e, end }
  focus: -1,
  affinity: 0,
  casts: 0,
  stream: null,
  bond: null,
  bank: null,
  eclipse: 0,
});
export const crimson = (slot = curSlot) => (slot.crimson ??= fresh());
export function healBlock(p) {
  if (spaceDistance(a, p) >= 560) return 'Out of range';
  return p === a || canReach(a, p, 'heal') ? '' : 'Line blocked';
}
export const isHemo = () => a.classId === 'hemomancer';
const peers = () => slots.filter((s) => s !== curSlot).sort((s, t) => s.id - t.id);
export const team = () => (slots.length > 1 ? [a, ...peers().map((s) => s.avatar)] : [a, ...crimson().allies]);
export const allyName = (p) => (p === a ? 'Self' : slots.find((s) => s.avatar === p)?.name || p?.name || 'Ally');
// Network data contains stable player IDs. Never copy avatar references, foes or live AI into the snapshot.
export function writeMagic(slot) {
  const { focus, affinity, casts, stream, bond, bank, eclipse, orbs } = crimson(slot);
  const id = (p) => slots.find((s) => s.avatar === p)?.id;
  return {
    focus,
    affinity,
    casts,
    bank,
    eclipse,
    orbs: orbs.map(({ x, y, z, surfaceId }) => ({ x, y, z, surfaceId })),
    stream: stream?.scout ? { scout: true, end: stream.end } : stream ? { ally: id(stream.ally), end: stream.end } : null,
    bond: bond ? { p: id(bond.p), q: id(bond.q), end: bond.end, share: bond.share } : null,
  };
}
export function readMagic(slot, delta) {
  if (!slot) return;
  const c = crimson(slot);
  Object.assign(c, delta);
  if (delta.stream) {
    const ally = delta.stream.scout ? slot === localSlot && slot.patrol?.actor : slotById(delta.stream.ally)?.avatar;
    c.stream = { ...delta.stream, ally };
  }
  if (delta.bond) c.bond = { ...delta.bond, p: slotById(delta.bond.p)?.avatar, q: slotById(delta.bond.q)?.avatar };
  if (!c.stream?.ally) c.stream = null;
  if (!c.bond?.p || !c.bond?.q) c.bond = null;
}

const active = () => team().filter((p) => p.hp > 0 && linked(a, p, 570));
export const overflowCap = 0.16;
const ward = (p, value, max = overflowCap) => {
  const before = p.shell || 0;
  p.shell = Math.min(Math.max(p.shell || 0, p.max * max), (p.shell || 0) + value);
  if (p.shell > before && p.patrol !== true) supportAlly(p);
  p.shellEnd = state.time + 6 + perk('shellTime');
};
export function resetCrimson() {
  Object.assign(crimson(), fresh());
  a.shell = 0;
  a.memory = 0;
  a.circulation = 0;
}
export function formParty() {
  const c = crimson();
  if (!isHemo()) return;
  // Somebody came or left: old targets, bonds and companions no longer fit.
  if (c.members?.length !== slots.length || slots.some((s, i) => s.id !== c.members[i])) {
    c.members = slots.map((s) => s.id);
    c.focus = -1;
    c.stream = null;
    c.bond = null;
    c.orbs.length = 0;
    c.allies.length = 0;
  }
  if (slots.length > 1 || c.allies.length) return;
  for (const [i, name] of ['Rook', 'Linnet'].entries()) {
    const max = Math.round(a.max * (i ? 0.78 : 1.2));
    c.allies.push({
      ...groundPoint(a.x, a.y, a),
      name,
      role: i,
      hp: max,
      max,
      r: 13,
      swing: 0,
      stride: 0,
      cd: 0.3,
      warn: 0,
      alert: 2,
    });
  }
}
export function focusAlly(index) {
  const c = crimson();
  if (!isHemo()) return;
  formParty();
  if (index !== undefined && (!Number.isInteger(index) || index < -1 || index >= team().length)) return;
  c.focus = index ?? ((c.focus + 2) % (team().length + 1)) - 1;
  const who = team()[c.focus];
  toast('HEAL TARGET · ' + (who === a ? 'SELF' : who ? allyName(who).toUpperCase() : 'SMART'));
}
function healingTarget(rescueStep) {
  formParty();
  const selected = team()[crimson().focus];
  if (selected?.hp > 0 && !healBlock(selected)) return selected;
  const group = active();
  const cursor = mouseWorld.known && groundPoint(mouseWorld.x, mouseWorld.y, a);
  const hover =
    cursor &&
    group.filter((p) => spaceDistance(p, cursor) < 44).sort((p, q) => spaceDistance(p, cursor) - spaceDistance(q, cursor))[0];
  if (rescueStep && curSlot.patrol && crimson().focus < 0) {
    const scout = patrolScout(rescueStep, cursor, hover);
    if (scout) return scout;
  }
  if (hover) return hover;
  return group.sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || a;
}
function recover(p, value, source = 'spell', origin = a) {
  const c = crimson();
  if (!p || p.hp <= 0 || !linked(origin, p)) return;
  const amount =
    source === 'echo'
      ? value
      : value *
        (1 + statTotals().healing / 100) *
        (1 + perk('heal') / 100) *
        surge(p) *
        (1 + Math.max(0, team().filter((q) => q.hp > 0 && linked(p, q, 245)).length - 1) * 0.08);
  const actual = Math.min(amount, p.max - p.hp),
    excess = amount - actual;
  p.hp += actual;
  if (actual > 0) {
    addDamageNumber({
      x: p.x,
      y: p.y - 28,
      text: '+' + Math.ceil(actual),
      life: 0.72,
      max: 0.72,
      vy: -31,
      color: '#7effb7',
      flash: 0,
      ...(p.patrol === true ? { personal: true } : {}),
    });
  }
  // An echo cannot grant affinity, assist credit, overheal shields or reservoir charge.
  if (p.patrol === true) return;
  if (actual > 0) {
    supportAlly(p);
    p.circulation = state.time + 2.4;
    p.memory = state.time + 4;
    p.memoryOwner = curSlot.id;
    if (p !== a && source !== 'echo')
      c.affinity = Math.min(100, c.affinity + Math.max(4, (actual / p.max) * 125) * (1 + perk('affinity') / 100));
    if (source !== 'echo') eachBond(p, (other, share) => recover(other, actual * share, 'echo', p));
  }
  if (excess > 0) {
    ward(p, excess * (0.34 + perk('overflow') / 100));
    if (c.bank && source !== 'release' && linked(c.bank, p)) c.bank.stored = Math.min(c.bank.cap, c.bank.stored + excess);
  }
  burst(p.x, p.y, '#ff5277', 4);
}
function release() {
  const c = crimson();
  if (!c.bank) return;
  const b = c.bank;
  c.bank = null;
  // The reservoir stays on its own surface when its caster moves away.
  for (const p of team()) if (p.hp > 0 && linked(b, p, b.r)) recover(p, b.base + b.stored * 0.56, 'release', b);
  releaseInk(b);
  flashFx('crest', b.x, b.y, b.r, 0.75, { arms: 9, color: '#ff4a71', z: b.z });
  gameSfx('heal');
  state.skillCooldowns[4] = Math.max(1, state.skillCooldowns[4]);
  toast('RESERVOIR · HEALING WAVE');
}
export const releaseReady = (i) => isHemo() && i === 4 && !!crimson().bank;
export const mastered = () => isHemo() && crimson().casts >= 4;
export function prepareBlood(i) {
  if (releaseReady(i)) {
    release();
    return false;
  }
  formParty();
  // Explicit targeting should never spend a cooldown on somebody else behind the player's back.
  const selected = team()[crimson().focus];
  if (i !== 4 && selected && selected.hp > 0) {
    const reason = healBlock(selected);
    if (reason) {
      toast(allyName(selected).toUpperCase() + ' · ' + reason.toUpperCase());
      return false;
    }
  }
  if (i === 4 && !canReach(a, aimPoint(310), 'heal')) {
    toast('RESERVOIR · LINE BLOCKED');
    return false;
  }
  if (i === 3 && !bondPartner(healingTarget())) {
    toast('BOND NEEDS A SECOND ALLY');
    return false;
  }
  return true;
}
function bondPartner(p) {
  return active()
    .filter((q) => q !== p && linked(p, q))
    .sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
}
function empowered(i) {
  const c = crimson();
  const master = mastered(),
    spent = i === 0 || i === 1 || i === 4 ? c.affinity : 0;
  c.affinity -= spent;
  c.casts = master ? 0 : c.casts + 1;
  if (master) {
    for (const p of active()) ward(p, p.max * 0.08);
    flashFx('crest', a.x, a.y, 165, 0.55, { arms: 6, color: '#ffe8bd' });
  }
  return (1 + spent / 180) * (master ? 1.35 : 1);
}
const point = () => Math.max(1, a.max / 165);
export const hemomancer = [
  function orb() {
    const ally = healingTarget(),
      amount = (14 + perk('orb')) * point() * empowered(0);
    crimson().orbs.push({ ...groundPoint(a.x, a.y, a), ally, amount, age: 0 });
    const cursor = aimPoint(540);
    const en =
      practiceFoes(cursor.x, cursor.y, 104, false, a, 'spell').find((e) => closeEnough(a, e, 575, 'spell')) ||
      foesNear(a.x, a.y, 265, false)[0];
    if (en?.drill) crimson().orbs.at(-1).drill = en;
    else if (en) crimson().command = { e: en, end: state.time + 4 };
  },
  function stream() {
    const amount = (6 + perk('stream')) * point() * empowered(1);
    const ally = healingTarget(2);
    crimson().stream = { ally, end: state.time + 3, amount, tick: 0, scout: ally.patrol === true };
  },
  function shell() {
    const p = healingTarget(1);
    ward(p, p.max * (0.28 + perk('shell') / 100) * empowered(2) * (slots.length > 1 ? 1 + perk('sworn') / 100 : 1), 0.65);
    flashFx('crest', p.x, p.y, 69, 0.5, { arms: 7, color: '#ff3766' });
  },
  function bond() {
    const p = healingTarget(),
      q = bondPartner(p);
    if (!q) return;
    crimson().bond = {
      p,
      q,
      share: Math.min(0.86, (0.4 + perk('link') / 100) * empowered(3)),
      end: state.time + 14 + perk('linkTime'),
    };
    toast('BONDED · ' + allyName(p) + ' + ' + allyName(q));
  },
  function reservoir() {
    const at = aimPoint(310);
    crimson().bank = {
      ...at,
      base: point() * 22 * empowered(4),
      r: 310 + perk('reach'),
      cap: a.max * (0.7 + perk('capacity') / 100),
      stored: 0,
      end: state.time + 20,
    };
    toast('RESERVOIR · CAST AGAIN TO RELEASE');
  },
];
// A seal speeds up the next mastered cast or stitches one larger shell on the weakest visible ally.
export function sealPulse(cut, amount) {
  if (!cut) {
    const c = crimson();
    c.casts = Math.min(4, c.casts + amount);
    return;
  }
  const target = active().reduce((p, q) => (q.hp / q.max < p.hp / p.max ? q : p), a);
  ward(target, (target.max * amount) / 100, 0.65);
  return target;
}
export function bloodArt(id) {
  const c = crimson();
  if (id === 'pulse') for (const p of active()) recover(p, 0.12 * p.max);
  if (id === 'aegis') for (const p of active()) ward(p, p.max * 0.2, 0.46);
  if (id === 'covenant') {
    c.affinity = 100;
    for (const p of active()) {
      p.memory = state.time + 6;
      p.memoryOwner = curSlot.id;
    }
  }
}
export function startEclipse() {
  const c = crimson();
  formParty();
  c.eclipse = state.time + 9;
  c.rain = 0;
}
// The creature the companions were sent after, for as long as the order holds.
function ordered() {
  const { command } = crimson();
  return command?.end > state.time ? command.e : null;
}
function follower(p, dt) {
  const c = crimson();
  const i = p.role,
    max = Math.round(a.max * (i ? 0.78 : 1.2) * (1 + perk('sworn') / 100));
  if (p.max !== max) {
    p.hp *= max / p.max;
    p.max = max;
  }
  if (spaceDistance(p, a) > 480 || pocketAt(p.x, p.y) !== pocketAt(a.x, a.y)) {
    Object.assign(p, groundPoint(a.x, a.y, a));
    p.warn = 0;
  }
  if (p.hp <= 0) {
    if (p.backAt < state.time) {
      p.hp = p.max * 0.6;
      Object.assign(p, groundPoint(a.x, a.y, a));
      p.alert = 2;
      burst(p.x, p.y, '#ff759b', 15);
    }
    return;
  }
  const order = ordered();
  const prey =
    order?.hp > 0 && closeEnough(a, order, 530, 'spell')
      ? order
      : c.near.find((v) => v.hp > 0 && (v.ai?.state === 'combat' || v.boss || v.dungeonBoss));
  const target = !i && prey ? prey : { x: a.x + (i ? -1 : 1) * 62, y: a.y + 31 + Math.sin(state.time * 1.6 + i) * 7 };
  // Formation offsets may lie beyond a ledge. Keep the feet on their current support and let
  // movement collision resolve the path instead of inheriting the victim's floor.
  const d = Math.hypot(p.x - target.x, p.y - target.y);
  p.swing = Math.max(0, p.swing - dt);
  p.cd -= dt;
  if (d > (i || !prey ? 8 : 46)) {
    const move = Math.min(d, dt * (spaceDistance(a, p) > 230 ? 370 : 223) * (p.circulation > state.time ? RATES.circulation : 1));
    if (onGround(a) && !a.flying) moveEntity(p, ((target.x - p.x) * move) / d, ((target.y - p.y) * move) / d);
    else {
      p.x += ((target.x - p.x) * move) / d;
      p.y += ((target.y - p.y) * move) / d;
    }
    setSupport(p, p.surfaceId);
    p.stride += dt * 12;
  }
  if (!prey || a.flying || a.alt > 0) {
    p.warn = 0;
    return;
  }
  p.face = Math.atan2(prey.y - p.y, prey.x - p.x);
  if (p.cd <= 0 && prey.hp > 0 && closeEnough(p, prey, i ? 580 : 84, i ? 'shot' : 'melee')) {
    p.cd = i ? 0.92 : 0.76;
    p.swing = 0.3;
    if (i) flashFx('fork', p.x, p.y, 630, 0.24, { dx: prey.x - p.x, dy: prey.y - p.y, color: '#ffcd7a' });
    strike(prey, a.shotDamage * (i ? 0.77 : 0.64) * (1 + perk('swornDmg') / 100), 0, 'pet');
  }
  if (prey.hp <= 0 || prey.stun > 0 || !closeEnough(prey, p, i ? 440 : 135, i ? 'shot' : 'melee')) {
    p.warn = 0;
    return;
  }
  p.alert -= dt;
  if (p.alert <= 0 && !p.warn) p.warn = 0.95;
  if (p.warn > 0 && (p.warn -= dt) <= 0) {
    p.warn = 0;
    p.alert = i ? 3.6 : 2.2;
    const maxHit = prey.boss || prey.dungeonBoss ? 0.24 : 0.135;
    const hit = applyShell(p, p.max * maxHit * (eclipseActive(p) ? RATES.eclipseTakes : 1));
    p.hp = Math.max(0, p.hp - hit);
    burst(p.x, p.y, '#ff3759', 9);
    if (!p.hp) {
      p.backAt = state.time + 11;
      toast(p.name.toUpperCase() + ' DOWN · RETURNS IN 11s');
    }
  }
}
export function tickCrimson(dt) {
  const c = crimson();
  if (a.shellEnd <= state.time && a.shell) a.shell = 0;
  if (!isHemo() || state.dead || a.hp <= 0) {
    if (curSlot.crimson?.allies.length) resetCrimson();
    return;
  }
  formParty();
  if (!c.near || state.time >= (c.scan || 0)) {
    c.near = foesNear(a.x, a.y, 530, false);
    c.scan = state.time + 0.1;
  }
  for (const p of c.allies) follower(p, dt);
  for (let i = c.orbs.length - 1; i >= 0; i--) {
    const f = c.orbs[i],
      p = f.ally,
      { x, y, z } = f,
      d = Math.hypot(p.x - x, p.y - y, heightOf(p) - z),
      k = Math.min(1, (dt * 275) / (d || 1));
    f.age += dt;
    f.x += (p.x - x) * k;
    f.y += (p.y - y) * k;
    f.z += (heightOf(p) - z) * k;
    if (p.hp <= 0 || f.age > 2.5 || !linked(a, p) || traceShot(f, x, y, z)) {
      c.orbs.splice(i, 1);
      continue;
    }
    if (d < 10 && f.age > 0.19) {
      const before = p.hp;
      recover(p, f.amount);
      brush('orb', p, 82, true);
      if (p.hp > before) learnTechnique('primary');
      const victim =
        foesNear(p.x, p.y, 240, false, p, 'spell').find((t) => t.ai?.state === 'combat' || t.boss || t.dungeonBoss) ||
        f.drill ||
        ordered();
      if (victim?.hp > 0 && spaceDistance(a, victim) < 585 && canReach(p, victim, 'spell')) {
        flashFx('fork', p.x, p.y, 700, 0.25, { dx: victim.x - p.x, dy: victim.y - p.y, color: '#fc295b' });
        strike(
          victim,
          a.shotDamage * (0.58 + perk('orbDmg') / 100) * (slots.length > 1 ? 1 + perk('swornDmg') / 100 : 1),
          0,
          'cast',
        );
      }
      c.orbs.splice(i, 1);
    }
  }
  const ch = c.stream;
  if (ch) {
    const expired = ch.scout && (curSlot.patrol?.actor !== ch.ally || curSlot.patrol.step !== 2);
    if (expired || state.time > ch.end || ch.ally.hp <= 0 || !linked(a, ch.ally, 560)) c.stream = null;
    else if ((ch.tick -= dt) <= 0) {
      const hp = ch.ally.hp,
        shell = ch.ally.shell || 0;
      recover(ch.ally, ch.amount);
      if (!ch.scout) brush('stream', ch.ally, 82, true);
      // Overhealing can protect a healthy target. Only credit a real gain to the caster.
      if (ch.scout) {
        if (ch.ally.hp > hp) curSlot.patrol.channel = true;
      } else if (ch.ally.hp > hp || ch.ally.shell > shell) learnTechnique('power');
      ch.tick += 0.3;
    }
  }
  if (c.bond && (c.bond.end <= state.time || !c.bond.p.hp || !c.bond.q.hp || !linked(c.bond.p, c.bond.q))) c.bond = null;
  if (c.bank && c.bank.end <= state.time) release();
  for (const p of active()) {
    if (p.shellEnd <= state.time) p.shell = 0;
    if (p.memory > state.time && p.hp < p.max && p.memoryOwner === curSlot.id) {
      const recovered = Math.min(p.max - p.hp, p.max * (0.009 + perk('memory') / 1000) * dt * surge(p));
      p.hp += recovered;
      eachBond(p, (other, share) => (other.hp = Math.min(other.max, other.hp + recovered * share)));
    }
  }
  if (c.eclipse > 0) {
    const done = c.eclipse <= state.time;
    if (done || (c.rain -= dt) <= 0) {
      quenchArea(a, RATES.eclipseReach);
      for (const e of foesNear(a.x, a.y, RATES.eclipseReach, false)) soak(e);
      for (const p of active()) if (linked(a, p, RATES.eclipseReach)) recover(p, p.max * (done ? 0.32 : 0.037));
      c.rain = 0.65;
    }
    if (done) {
      c.eclipse = 0;
      flashFx('crest', a.x, a.y, RATES.eclipseReach, 0.92, { arms: 15, color: '#ff214a' });
      gameSfx('heal');
    }
  }
}
