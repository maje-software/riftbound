// Validate campaigns before touching live state, keep one rollback slot and guard against stale autosaves.
// What older records need to be brought up to date is in migrateHero(), save/hero.js.
import { BAG_LIMIT, nonnegative, numbers, record, validItem as item } from '../core/validation.js';
import { validKey, validWorks } from '../world/earthworks.js';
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
    !list(d.skills, skill) ||
    d.skills.length !== 5 ||
    (d.chests != null && !list(d.chests, Number.isSafeInteger)) ||
    (d.lootState != null && (!record(d.lootState) || !nonnegative(d.lootState.coins)))
  )
    return null;
  if (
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
        Object.values(p.story.on).some((s) => !record(s) || !Number.isSafeInteger(s.step) || s.step < 0)))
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
