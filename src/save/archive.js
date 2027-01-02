// Validate campaigns before touching live state, keep one rollback slot and guard against stale autosaves.
// What older records need to be brought up to date is in migrateHero(), save/hero.js.
import { validKestrel, validRinger } from '../world/kestrel.js';
import { validTreasure } from '../items/treasures.js';
import { validHunts } from '../items/hunts.js';
import { PATROL } from '../quests/book/patrol.js';
import { callings } from '../quests/book/callings.js';
import { deadLetters } from '../quests/book/deadLetters.js';
import { postHunts } from '../quests/book/postHunts.js';
import { BAG_LIMIT, nonnegative, numbers, record, validItem as item } from '../core/validation.js';
import { validKey, validWorks } from '../world/earthworks.js';
import { validPost } from '../world/cranePost.js';
import { validFlourStage } from '../world/flour.js';
import { FACTIONS } from '../world/front.js';
import { campaignKey, NET, NET_PARAMS } from '../core/session.js';
import { newKey } from '../net/seat.js';

// Keep the original campaign and its recovery copy in place. Names and classes can repeat.
const prefix = campaignKey + '.hero.';
const validId = (id) => id === 'first' || /^[0-9a-f]{24}$/.test(id);
const keyOf = (id) => (id === 'first' ? campaignKey : prefix + id);
export let slotId = 'first';
export let titleHeroes = [];
function localHeroes() {
  const heroes = [];
  try {
    const ids = new Set(['first']);
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      const id = key.slice(prefix.length).replace(/\.previous$/, '');
      if (validId(id)) ids.add(id);
    }
    for (const id of ids) {
      const current = readSlot(false, id);
      const d = current || readSlot(true, id);
      if (!d) continue;
      const { level, raceId, classId } = d.avatar;
      heroes.push({
        id,
        heroName: typeof d.heroName === 'string' ? d.heroName.slice(0, 16) : '',
        avatar: { level, raceId, classId },
        at: Number.isFinite(d.savedAt) ? d.savedAt : 0,
        recovery: !current,
      });
    }
  } catch {}
  return heroes.sort((a, b) => Number(a.recovery) - Number(b.recovery) || b.at - a.at);
}
export function setupSlot() {
  const id = NET_PARAMS.has('resume') && NET_PARAMS.get('hero');
  if (!id) titleHeroes = localHeroes();
  observeSlot(id || titleHeroes[0]?.id || 'first');
}

const list = (l, test) => Array.isArray(l) && l.every(test);
const ids = (l) => list(l, (v) => typeof v === 'string' || Number.isSafeInteger(v));
const skill = (s) => record(s) && nonnegative(s.cd) && nonnegative(s.cost) && (s.talents == null || list(s.talents, nonnegative));
function fields(o, depth = 0) {
  if (depth > 24) return false;
  if (typeof o === 'string') return !/<[a-z!/]/i.test(o);
  if (typeof o === 'number') return Number.isFinite(o);
  if (!o || typeof o !== 'object') return true;
  for (const k of Object.keys(o))
    if (['__proto__', 'prototype', 'constructor'].includes(k) || k.includes('<') || !fields(o[k], depth + 1)) return false;
  return true;
}
function invalidPatrol(story, job) {
  if (story.letter !== undefined && (!story.done.watch_necromancer || !['roll', 'father'].includes(story.letter))) return true;
  for (const q of PATROL) {
    const active = story.on[q.id];
    const done = story.done[q.id];
    if (active === undefined && done === undefined) continue;
    if (q.job !== job || !story.done.ember2 || (done !== undefined && done !== 1)) return true;
    if (
      active !== undefined &&
      (done ||
        active.step > q.steps.length ||
        active.have !== 0 ||
        (active.alarm !== undefined && (q.job !== 'shadowstalker' || active.alarm !== true || active.step < 2)))
    )
      return true;
  }
  return false;
}
// Only the new road contracts use these limits. Other entries can be from an older quest book.
const contracts = [...callings, ...deadLetters, ...postHunts];
function invalidRoad(p, job) {
  const { on, done, choices } = p.story;
  for (const q of contracts) {
    const active = on[q.id];
    const paid = done[q.id];
    const choice = choices?.[q.id];
    if (!active && paid === undefined && choice === undefined) continue;
    if (choices !== undefined && !record(choices)) return true;
    if (paid !== undefined && (paid !== 1 || active)) return true;
    if (active) {
      const { step, have, got } = active;
      if (step > q.steps.length || !Number.isSafeInteger(have) || have < 0 || have >= (q.steps[step]?.count || 1)) return true;
      if (got !== undefined && (!Array.isArray(got) || got.length)) return true;
    }
    // A debug level change can lower a hero's level, and a debug seal can be ahead of their lessons.
    if (q.calling) {
      if (job !== q.calling || q.needs.some((id) => done[id] !== 1)) return true;
      if ((p.classSeal?.stage || 0) < (paid ? q.rank : q.rank - 1)) return true;
    }
    // Sending records the recipient at the same time as the final stamp, before reporting back.
    const routes = q.id === 'blankLetter' ? ['wardens', 'circle'] : q.steps.at(-1).routes?.map(([, id]) => id);
    const sent = paid || active?.step === q.steps.length;
    if (sent && routes ? !routes.includes(choice) : choice !== undefined) return true;
  }
  return false;
}
// Only serialized equipment earned by this hero can follow them to a new checkpoint.
// Do not hydrate world positions, quest pickups, timers or copies of already carried gear.
function validDrops(d) {
  if (d.earnedDrops === undefined) return true;
  if (!Array.isArray(d.earnedDrops) || !Number.isSafeInteger(d.expansionItemId)) return false;
  const held = new Set();
  for (const group of [d.bag, Object.values(d.gear), d.progress.pendingItems || []])
    for (const it of group) if (it) held.add(it.id);
  for (const it of d.earnedDrops) {
    if (
      !item(it) ||
      it.type !== 'Equipment' ||
      typeof it.equipSlot !== 'string' ||
      !Object.hasOwn(d.gear, it.equipSlot) ||
      !it.name ||
      !numbers(it.stats) ||
      !/^shadow_relic_[1-9]\d*$/.test(it.id) ||
      Number(it.id.slice('shadow_relic_'.length)) > d.expansionItemId ||
      held.has(it.id)
    )
      return false;
    held.add(it.id);
  }
  return true;
}
// The record in this text, or null if it is damaged. Solo saves and the records kept by hosts all pass here before anything
// reads them.
export function decodeCampaign(raw) {
  if (!raw) return null;
  let d;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (d?.version !== 1 || !Number.isSafeInteger(d.seed) || !record(d.avatar) || !record(d.progress) || !fields(d)) return null;
  if (d.works != null && !validWorks(d.works)) return null;
  if (d.kestrel !== undefined && !validKestrel(d.kestrel)) return null;
  if (d.progress.ringer !== undefined && !validRinger(d.progress.ringer)) return null;
  if (d.cranePost !== undefined && !validPost(d.cranePost)) return null;
  if (d.flour !== undefined && !validFlourStage(d.flour)) return null;
  const a = d.avatar,
    p = d.progress;
  if (
    !Number.isSafeInteger(a.level) ||
    a.level < 1 ||
    !Number.isFinite(a.max) ||
    a.max <= 0 ||
    !nonnegative(a.xp) ||
    !nonnegative(a.nextXp) ||
    !nonnegative(a.shotDamage) ||
    (a.talentRanks && !numbers(a.talentRanks))
  )
    return null;
  for (const k of ['classId', 'raceId', 'bodyId'])
    if (a[k] != null && (typeof a[k] !== 'string' || !/^[a-z0-9_-]*$/i.test(a[k]))) return null;
  if (
    !list(d.bag, item) ||
    d.bag.length > BAG_LIMIT ||
    (p.pendingItems != null && !list(p.pendingItems, item)) ||
    !record(d.gear) ||
    Object.values(d.gear).some((o) => o !== null && !item(o)) ||
    !validDrops(d) ||
    !list(d.skills, skill) ||
    d.skills.length !== 5 ||
    (d.chests != null && !list(d.chests, Number.isSafeInteger)) ||
    (d.lootState != null && (!record(d.lootState) || !nonnegative(d.lootState.coins)))
  )
    return null;
  if (
    (p.classSeal !== undefined &&
      (!record(p.classSeal) ||
        ![1, 2, 3].includes(p.classSeal.stage) ||
        !(p.classSeal.cut === 0 || (p.classSeal.cut === 1 && p.classSeal.stage >= 2)))) ||
    (p.treasure !== undefined && (!p.hunts || !validTreasure(p.treasure))) ||
    (p.hunts !== undefined && !validHunts(p.hunts)) ||
    (p.training !== undefined &&
      (!record(p.training) || p.training.v !== 1 || (p.training.hit !== undefined && typeof p.training.hit !== 'boolean'))) ||
    (p.firstFlight != null &&
      (!record(p.firstFlight) ||
        !Number.isInteger(p.firstFlight.feathers) ||
        p.firstFlight.feathers < 0 ||
        p.firstFlight.feathers > 3 ||
        !Number.isSafeInteger(p.firstFlight.skipped) ||
        !Number.isFinite(p.firstFlight.x) ||
        !Number.isFinite(p.firstFlight.y))) ||
    (p.hearth != null && (!record(p.hearth) || !Number.isSafeInteger(p.hearth.seed) || !validKey(p.hearth.k))) ||
    !ids(p.waypoints) ||
    !ids(p.bosses) ||
    ['visited', 'claimed', 'discoveries', 'rings', 'nectar', 'titles'].some((k) => p[k] != null && !ids(p[k])) ||
    // Legacy saves may omit these. Validate before importing because restore writes to the timer and faction records.
    ['events', 'faith', 'war'].some((k) => p[k] != null && !record(p[k])) ||
    ['tonics', 'rumours'].some((k) => p[k] != null && !numbers(p[k])) ||
    (p.war?.side != null && (typeof p.war.side !== 'string' || !Object.hasOwn(FACTIONS, p.war.side))) ||
    (p.war?.gear != null && !ids(p.war.gear)) ||
    (p.story != null &&
      (!record(p.story.done) ||
        !record(p.story.on) ||
        Object.values(p.story.on).some((s) => !record(s) || !Number.isSafeInteger(s.step) || s.step < 0) ||
        invalidPatrol(p.story, a.classId) ||
        invalidRoad(p, a.classId)))
  )
    return null;
  return d;
}

let expected,
  changing = false;
export let saveProblem = '';
export function observeSlot(id) {
  slotId = validId(id) ? id : null;
  expected = undefined;
  try {
    if (slotId) expected = localStorage.getItem(keyOf(slotId));
  } catch {
    saveProblem = 'Browser storage unavailable. Export a copy in Options.';
  }
}
export function newSlot() {
  if (changing) return;
  // A fresh campaign must never adopt a record written while the title was open.
  if (expected !== null || slotId !== 'first' || readSlot(true) || readSlot()) slotId = newKey();
  expected = null;
}
export function resumeSlot() {
  observeSlot(slotId);
  return decodeCampaign(expected);
}
export function readSlot(previous = false, id = slotId) {
  if (!validId(id)) return null;
  try {
    return decodeCampaign(localStorage.getItem(keyOf(id) + (previous ? '.previous' : '')));
  } catch {
    return null;
  }
}
export function protectSlot(reason) {
  changing = true;
  saveProblem = reason;
}
export function writeSlot(raw, replace = false) {
  if (NET.role === 'guest' || changing || !slotId) return false;
  const key = keyOf(slotId),
    backupKey = key + '.previous';
  let previous,
    rotating = false;
  try {
    const old = localStorage.getItem(key);
    if (old !== expected) {
      saveProblem = 'Save changed in another tab. Export this hero before reloading.';
      return false;
    }
    if (!decodeCampaign(raw)) {
      saveProblem = 'Could not verify this campaign. The previous save is intact.';
      return false;
    }
    if (old && replace) {
      // Never let a bad file evict the last good recovery copy.
      if (decodeCampaign(old)) {
        previous = localStorage.getItem(backupKey);
        localStorage.setItem(backupKey, old);
        rotating = true;
      } else localStorage.setItem(key + '.unreadable', old);
    }
    localStorage.setItem(key, raw);
    expected = raw;
    saveProblem = '';
    return true;
  } catch {
    // Quota failure during the second write should leave both original slots available.
    if (rotating) {
      try {
        if (previous == null) localStorage.removeItem(backupKey);
        else localStorage.setItem(backupKey, previous);
      } catch {}
    }
    saveProblem = 'Storage full or unavailable. Export this hero in Options.';
    return false;
  }
}
