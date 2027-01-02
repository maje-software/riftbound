// Talents: one point per level, spent in the three spec trees of your class (data: player/talentTrees.js).
// The ranks live on the avatar (player.talentRanks, sent online and saved like the rest of it); everything they give is
// recomputed from them, so learning, resetting and loading can never leave anything behind.
import { toast, uiChanged } from '../core/events.js';
import { player, skills, slots, state } from '../core/state.js';
import { personallyEngaged } from '../encounters/rules.js';
import { treesOf } from './talentTrees.js';
import { brandCost } from '../enemies/auras.js';

export const TIER_POINTS = 5; // points spent in a tree to open its next tier
export const talentPoints = (a = player) => Math.max(1, a.level || 1);
export const ranksOf = (a = player) => (a.talentRanks ??= {});
export const rankOf = (id, a = player) => ranksOf(a)[id] || 0;
export const myTrees = (a = player) => treesOf(a.classId);
export const spentIn = (tree, a = player) => tree.talents.reduce((s, x) => s + rankOf(x.id, a), 0);
export const spentTotal = (a = player) => myTrees(a).reduce((s, tr) => s + spentIn(tr, a), 0);
export const unspent = (a = player) => Math.max(0, talentPoints(a) - spentTotal(a));
// The leading tree and everything the talents give together, added up once: both are asked for many times per tick and hit.
// Kept with the ranks they were added up from. applyTalents() starts afresh, and a guest gets changed ranks as a new object.
const sums = new WeakMap(); // ranks -> { classId, spec, gives: { key: sum } }
function sumsOf(a) {
  const ranks = ranksOf(a);
  let s = sums.get(ranks);
  if (s && s.classId === a.classId) return s;
  sums.set(ranks, (s = { classId: a.classId, spec: null, gives: {} }));
  let most = 0;
  for (const tr of myTrees(a)) {
    const spent = spentIn(tr, a);
    if (spent > most) [s.spec, most] = [tr, spent];
    for (const x of tr.talents)
      for (const key in x.gives)
        if (ranks[x.id] && typeof x.gives[key] === 'number') s.gives[key] = (s.gives[key] || 0) + x.gives[key] * ranks[x.id];
  }
  return s;
}
// The tree with the most points is your spec (none before the first point).
export const specOf = (a = player) => sumsOf(a).spec;
// What all learned talents give together, for one key (see the top of player/talentTrees.js).
export const talentGives = (key, a = player) => sumsOf(a).gives[key] || 0;
const pathTaken = (i, a, except) =>
  myTrees(a).some((tr) => tr.talents.some((x) => x !== except && x.gives.path?.[0] === i && rankOf(x.id, a) > 0));

// Why a talent can't take another point right now ('' when it can).
export function blockedBy(x, a = player) {
  const tr = myTrees(a).find((t) => t.id === x.tree);
  if (!tr) return 'Not one of your talents';
  if (rankOf(x.id, a) >= x.ranks) return 'Fully learned';
  if (spentIn(tr, a) < x.tier * TIER_POINTS) return `Needs ${x.tier * TIER_POINTS} points in ${tr.name}`;
  if (x.gives.path && pathTaken(x.gives.path[0], a, x))
    return `${skills[x.gives.path[0]]?.name || 'That ability'} already has a final branch`;
  if (unspent(a) <= 0) return 'Gain a level for another point';
  return '';
}

// Host and solo (online, guests ask with the 'talent' action and the host runs this as them).
export function learnTalent(id) {
  if (typeof id !== 'string' || state.dead) return;
  const x = myTrees()
    .flatMap((tr) => tr.talents)
    .find((t) => t.id === id);
  if (!x || blockedBy(x)) return;
  ranksOf()[id] = rankOf(id) + 1;
  applyTalents();
  toast(`${x.name.toUpperCase()} ${rankOf(id)} / ${x.ranks}`);
  uiChanged('talents');
  uiChanged('skills');
}
// A later tier cannot pay for its own prerequisites. Count only ranks in earlier tiers
// and check every occupied tier, including the one above an untouched intermediate row.
export function refundBlock(x, a = player) {
  const tr = myTrees(a).find((tree) => tree.id === x.tree);
  if (!tr || !rankOf(x.id, a)) return 'Not learned';
  let below = 0;
  for (const [tier, row] of tr.tiers.entries()) {
    const used = row.reduce((n, node) => n + rankOf(node.id, a) - Number(node.id === x.id), 0);
    const need = tier * TIER_POINTS;
    if (used && below < need) return `Tier ${tier + 1} needs ${need} points in earlier tiers. Refund a higher tier first`;
    below += used;
  }
  return '';
}
// Only the talent lockout can elapse during a solo talent pause. Never advance world
// time or mutate foughtAt, which also controls mounting and other combat rules.
// A stray mob fighting a guard (or another player) is not this hero's combat.
// Personal attacks and damage refresh foughtAt. A raid still locks its participants.
const waits = new WeakMap();
function remaining(wait) {
  const credit = wait && wait.since === player.foughtAt ? wait.credit : 0;
  return Math.max(0, 6 - (state.time - (player.foughtAt ?? -99)) - credit - 1e-8);
}
export function talentPause(open) {
  const prev = waits.get(player);
  if (!open) {
    if (prev) prev.open = false;
    return;
  }
  if (slots.length !== 1) return;
  const credit = prev && prev.since === player.foughtAt ? prev.credit : 0;
  waits.set(player, { since: player.foughtAt, credit, open: true, combat: personallyEngaged() });
}
export function tickTalentPause(dt) {
  const wait = waits.get(player);
  if (!wait?.open || wait.combat || wait.since !== player.foughtAt) return;
  const left = remaining(wait);
  if (left <= 0) return;
  wait.credit += Math.min(left, dt);
  if (Math.ceil(left) !== Math.ceil(remaining(wait))) uiChanged('talentWait');
}
export function talentPauseHint() {
  const wait = waits.get(player);
  if (slots.length !== 1 || !wait?.open) return '';
  if (wait.combat) return 'Leave combat to refund or reset';
  const left = remaining(wait);
  return left ? 'Refunds and reset in ' + Math.ceil(left) + 's' : '';
}
export function cannotRefund(verb) {
  if (personallyEngaged()) return 'LEAVE COMBAT TO ' + verb + ' TALENTS';
  const left = remaining(waits.get(player));
  if (left > 0) return verb + ' AVAILABLE IN ' + Math.ceil(Math.min(6, left)) + 's';
  return '';
}
export function refundTalent(id) {
  if (typeof id !== 'string' || state.dead || state.downed) return;
  const x = myTrees()
    .flatMap((tr) => tr.talents)
    .find((node) => node.id === id);
  if (!x || !rankOf(x.id)) return;
  const busy = cannotRefund('REFUND');
  if (busy) return toast(busy);
  const why = refundBlock(x);
  if (why) return toast(why);
  const ranks = ranksOf();
  if (--ranks[id] === 0) delete ranks[id];
  applyTalents();
  toast(`${x.name.toUpperCase()} ${rankOf(id)} / ${x.ranks} · 1 POINT RETURNED`);
  uiChanged('talents');
  uiChanged('skills');
}
// Lowering a test character only releases the overspend. Removing the highest
// tiers first preserves every prerequisite still used by the remaining ranks.
export function trimTalents(level) {
  const excess = spentTotal() - level;
  if (excess <= 0) return 0;
  const ranks = ranksOf();
  let left = excess;
  for (const x of myTrees()
    .flatMap((tree) => tree.talents)
    .sort((a, b) => b.tier - a.tier)) {
    const remove = Math.min(left, rankOf(x.id));
    if (!remove) continue;
    ranks[x.id] -= remove;
    if (!ranks[x.id]) delete ranks[x.id];
    left -= remove;
    if (!left) break;
  }
  return excess;
}
// A free reset, but not in the middle of a fight.
export function resetTalents() {
  if (state.dead || state.downed) return;
  const busy = cannotRefund('RESET');
  if (busy) return toast(busy);
  player.talentRanks = {};
  applyTalents();
  toast('TALENTS RESET · ALL POINTS RETURNED');
  uiChanged('talents');
  uiChanged('skills');
}

// Recomputes what the ranks give the current player: each ability's upgrades and final branch, and the health bonus.
// Called after learning, resetting, levelling up, equipping and loading.
export function applyTalents() {
  const a = player;
  for (const sk of skills) {
    sk.talents = [0, 0, 0];
    sk.path = 0;
  }
  // Ranks of a class you no longer have (or of talents that were renamed) give nothing and are forgotten.
  const known = new Set(myTrees(a).flatMap((tr) => tr.talents.map((x) => x.id)));
  for (const id of Object.keys(ranksOf(a))) if (!known.has(id)) delete a.talentRanks[id];
  // More points spent than levels allow (an old save, a debug level change): start over.
  if (spentTotal(a) > talentPoints(a)) a.talentRanks = {};
  sums.delete(ranksOf(a));
  for (const tr of myTrees(a))
    for (const x of tr.talents) {
      const r = rankOf(x.id, a);
      if (!r) continue;
      if (x.gives.tal) skills[x.gives.tal[0]].talents[x.gives.tal[1]] += r;
      if (x.gives.path) skills[x.gives.path[0]].path = x.gives.path[1];
    }
  // Max health: the talent share of everything else (gear, levels, race), kept apart so it can be taken back exactly.
  const before = a.talentHp || 0,
    base = a.max - before,
    now = Math.round((base * talentGives('hp', a)) / 100);
  if (now !== before) {
    a.max = Math.max(1, base + now);
    // Shared XP and lingering attacks can level a fallen hero. Only a revive or respawn can return them to positive HP.
    if (a.hp > 0) a.hp = Math.min(a.max, Math.max(1, a.hp + now - before));
    a.talentHp = now;
  }
}
// The talent that chose ability i's final branch (or null).
export const pathTalent = (i, a = player) =>
  myTrees(a)
    .flatMap((tr) => tr.talents)
    .find((x) => x.gives.path?.[0] === i && rankOf(x.id, a) > 0) || null;
// How much shorter / cheaper ability i is from talents (a factor to multiply with).
export const cooldownFactor = (i) => Math.max(0.5, 1 - (talentGives('cdAll') + talentGives('cd' + i)) / 100);
export const costFactor = (i) =>
  (i === 0 ? 1 : brandCost(player, state.time)) * Math.max(0.4, 1 - (talentGives('costAll') + talentGives('cost' + i)) / 100);
