// Validate campaigns before touching live state, keep one rollback slot and guard against stale autosaves.
import { fitRanger } from '../items/loadout.js';
import { campaignKey, NET, NET_PARAMS } from '../core/session.js';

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
const skill = (s) =>
  record(s) &&
  nonnegative(s.level) &&
  nonnegative(s.xp) &&
  nonnegative(s.next) &&
  nonnegative(s.cd) &&
  nonnegative(s.cost) &&
  (s.talents == null || list(s.talents, nonnegative));
function fields(o, depth = 0) {
  if (depth > 24) return false;
  if (typeof o === 'string') return !/<[a-z!/]/i.test(o);
  if (typeof o === 'number') return Number.isFinite(o);
  if (!o || typeof o !== 'object') return true;
  for (const k of Object.keys(o))
    if (['__proto__', 'prototype', 'constructor'].includes(k) || k.includes('<') || !fields(o[k], depth + 1)) return false;
  return true;
}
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
  // Solo saves and records kept by hosts pass here before the roster, map and HUD read them.
  // Previously Warriors had +5 class attack baked into shotDamage. Keep all weapon, race and level bonuses.
  if (a.classId === 'warrior' && d.warriorBase == null) {
    a.shotDamage = Math.max(1, a.shotDamage - 5);
    d.warriorBase = 2;
  }
  // Max health and attack include the old racial bonuses. Swap just those once, without rerolling the hero.
  if (a.raceId === 'vulpin') {
    a.raceId = 'human';
    a.max += 5;
    a.shotDamage = Math.max(1, a.shotDamage - 1);
    p.homeDistrict = 'claw';
  }
  // Early campaigns treated capes as chest pieces. Move the actual item, including its
  // gem and enchantment. Saved health and attack already include the equipped bonuses.
  const oldCape = (it) => ['Copperleaf Cloak', 'Mantle of the Unburnt', 'Amathis’s Crimson Mantle'].includes(it?.name);
  if (!Object.hasOwn(d.gear, 'cloak') && oldCape(d.gear.chest)) {
    d.gear.cloak = { ...d.gear.chest, equipSlot: 'cloak' };
    d.gear.chest = null;
  }
  for (const it of d.bag) if (oldCape(it) && it.equipSlot === 'chest') it.equipSlot = 'cloak';
  fitRanger(a, d.gear, d.bag);
  return d;
}

let expected,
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
    if (old && (replace || (firstWrite && !NET_PARAMS.has('resume')))) {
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
