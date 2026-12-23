// Validate campaigns before touching live state, keep one rollback slot and guard against stale autosaves.
// What older records need to be brought up to date is in migrateHero(), save/hero.js.
import { campaignKey, NET } from '../core/session.js';

const backupKey = campaignKey + '.previous';
const record = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const nonnegative = (n) => Number.isFinite(n) && n >= 0;
const numbers = (o) => record(o) && Object.values(o).every(Number.isFinite);
const item = (o) =>
  record(o) &&
  typeof o.id === 'string' &&
  typeof o.name === 'string' &&
  (o.stats == null || numbers(o.stats)) &&
  (o.qty == null || nonnegative(o.qty));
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
    d.bag.length > 10000 ||
    !record(d.gear) ||
    Object.values(d.gear).some((o) => o !== null && !item(o)) ||
    !list(d.skills, skill) ||
    d.skills.length !== 5 ||
    (d.chests != null && !list(d.chests, Number.isSafeInteger)) ||
    (d.lootState != null && (!record(d.lootState) || !nonnegative(d.lootState.coins)))
  )
    return null;
  if (
    !ids(p.waypoints) ||
    !ids(p.bosses) ||
    ['visited', 'claimed', 'discoveries'].some((k) => p[k] != null && !ids(p[k])) ||
    (p.events != null && !record(p.events)) ||
    (p.story != null &&
      (!record(p.story.done) ||
        !record(p.story.on) ||
        Object.values(p.story.on).some((s) => !record(s) || !Number.isSafeInteger(s.step) || s.step < 0)))
  )
    return null;
  return d;
}

let expected,
  resumed = false, // the game that is being played came out of this slot: its first save replaces it without a backup
  firstWrite = true,
  changing = false;
export let saveProblem = '';
export function observeSlot() {
  try {
    expected = localStorage.getItem(campaignKey);
  } catch {
    saveProblem = 'Browser storage unavailable. Export a copy in Options.';
  }
}
// The campaign to go on with. What it was read from is also what the next save expects to find.
export function resumeSlot() {
  observeSlot();
  const d = readSlot();
  resumed = !!d;
  return d;
}
export function readSlot(previous = false) {
  try {
    return decodeCampaign(localStorage.getItem(previous ? backupKey : campaignKey));
  } catch {
    return null;
  }
}
export function protectSlot(reason) {
  changing = true;
  saveProblem = reason;
}
export function writeSlot(raw, replace = false) {
  if (NET.role === 'guest' || changing) return false;
  let previous,
    rotating = false;
  try {
    const old = localStorage.getItem(campaignKey);
    if (old !== expected) {
      saveProblem = 'Save changed in another tab. Export this hero before reloading.';
      return false;
    }
    if (!decodeCampaign(raw)) {
      saveProblem = 'Could not verify this campaign. The previous save is intact.';
      return false;
    }
    if (old && (replace || (firstWrite && !resumed))) {
      // Never let a bad file evict the last good recovery copy.
      if (decodeCampaign(old)) {
        previous = localStorage.getItem(backupKey);
        localStorage.setItem(backupKey, old);
        rotating = true;
      } else localStorage.setItem(campaignKey + '.unreadable', old);
    }
    localStorage.setItem(campaignKey, raw);
    expected = raw;
    firstWrite = false;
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
