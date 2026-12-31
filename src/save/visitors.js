// Each host browser owns guest records. No inventory, stats or checkpoint is ever imported from a network peer.
import { returnSceptre } from '../items/field.js';
import { NET } from '../core/session.js';
import { asPlayer, localSlot, newPlayerTemplate, player, slots, state } from '../core/state.js';
import { toast, uiChanged } from '../core/events.js';
import { newKey } from '../net/seat.js';
import { equippedLook, validBody, chooseOrigin } from '../player/origins.js';
import { validStyle } from '../player/appearance.js';
import { setSupport } from '../world/elevation.js';
import { decodeCampaign } from './archive.js';
import { heroData, readHero, restoreCheckpoint, restoreHero } from './hero.js';

const prefix = (s) => 'riftbound.visitor.v1.' + s.visitor + '.';
const active = (s, id) => slots.some((o) => o !== s && o.visitor === s.visitor && o.heroId === id);
function record(s, id) {
  if (!s.visitor || typeof id !== 'string' || !/^[0-9a-f]{24}$/.test(id)) return null;
  try {
    return readHero(localStorage.getItem(prefix(s) + id));
  } catch (e) {
    console.error('A guest’s hero could not be read', e);
    return null;
  }
}
export function guestRoster(s) {
  if (!s.visitor) return [];
  try {
    const heroes = [];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix(s))) continue;
      const id = key.slice(prefix(s).length);
      const d = record(s, id);
      if (!d || active(s, id)) continue;
      const { level, classId, raceId, bodyId, styleCode } = d.avatar;
      // Old saves can lack newer slots. Match the fresh slot used on entry, preserving explicit nulls.
      const look = equippedLook({ ...newPlayerTemplate.gear, ...d.gear });
      heroes.push({ id, level, classId, raceId, bodyId, styleCode, look, name: d.heroName, at: d.at });
    }
    return heroes.sort((a, b) => b.at - a.at);
  } catch (e) {
    console.error('The heroes of a guest could not be listed', e);
    return [];
  }
}
function warn(s) {
  if (s.visitorState !== 'error') asPlayer(s, () => toast('GUEST SAVE UNAVAILABLE · EXPORT A SOLO COPY IN OPTIONS'));
  s.visitorState = 'error';
}
// Commit the visitor first, then the host world. A stale campaign or failed write restores the visitor immediately.
export function saveTransfer(s, saveCampaign) {
  const saveWorld = () => {
    try {
      return asPlayer(localSlot, saveCampaign);
    } catch (e) {
      console.warn('The campaign could not be saved during a chest transfer', e);
      return false;
    }
  };
  return s === localSlot || !s.visitor ? saveWorld() : writeVisitor(s, saveWorld);
}
export function saveVisitor(s) {
  writeVisitor(s);
}
function writeVisitor(s, saveWorld) {
  if (!s.visitor || !s.heroId || !s.avatar.originLocked || NET.role !== 'host') return;
  try {
    const key = prefix(s) + s.heroId;
    const previous = localStorage.getItem(key);
    // A different room may have resumed this character. Never replace that room's newer revision.
    if ((previous ? JSON.parse(previous).revision : null) !== s.heroRevision) return warn(s);
    const revision = newKey();
    const raw = asPlayer(s, () => JSON.stringify({ ...heroData(), revision, at: Date.now() }));
    if (!decodeCampaign(raw)) return warn(s);
    localStorage.setItem(key, raw);
    if (saveWorld && !saveWorld()) {
      if (localStorage.getItem(key) !== raw) return warn(s); // another room now owns this revision
      if (previous === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous);
      return false;
    }
    s.heroRevision = revision;
    s.visitorState = 'saved';
    return true;
  } catch (e) {
    console.error('A guest’s hero could not be saved', e);
    warn(s);
  }
}
export function enterVisitor(s, action) {
  if (s.avatar.originLocked || s.sim.dead) return;
  asPlayer(s, () => {
    const d = record(s, action.hero);
    if (!d || active(s, action.hero)) {
      chooseOrigin(action.classId, action.raceId, true, action.bodyId, action.styleCode, action.camp);
      s.heroId = newKey();
      s.heroRevision = null;
      if (action.hero) toast('HERO UNAVAILABLE · NEW HERO IN A SEPARATE SLOT');
    } else {
      s.heroId = action.hero;
      s.heroRevision = d.revision;
      restoreHero(d);
      player.bodyId = validBody(action.bodyId); // looks can be changed at the door
      player.styleCode = validStyle(action.styleCode);
      if (s.progress.war) s.progress.war.side = slots[0].progress.war?.side || null;
      state.nextLootItemId = Math.max(state.nextLootItemId || 1, d.nextLootItemId || 1);
      state.expansionItemId = Math.max(state.expansionItemId || 0, d.expansionItemId || 0);
      // Never import chest locks from a guest's old campaign, even on a matching seed.
      // The host restores the world's opened chest IDs when loading its own save.
      const where = restoreCheckpoint(d.checkpoint);
      returnSceptre();
      // Another tab can reclaim this hero while its previous seat is offline. Retire that copy
      // before the old connection can resume with the same inventory and a stale save revision.
      for (const [key, away] of NET.away) if (away.visitor === s.visitor && away.heroId === s.heroId) NET.away.delete(key);
      player.energy = 100;
      player.tp = (player.tp || 0) + 1;
      toast('WELCOME BACK · ' + where.toUpperCase());
    }
    setSupport(player);
    player.inv = Math.max(3, player.inv || 0);
    s.privDirty = true;
    uiChanged('skills');
    uiChanged('bag');
  });
  saveVisitor(s);
}
let elapsed = 0;
export function flushVisitors(dt = 15) {
  if (NET.role !== 'host' || (elapsed += dt) < 15) return;
  elapsed = 0;
  for (const s of NET.peers.values()) saveVisitor(s);
}
export function setupVisitors() {
  addEventListener('pagehide', () => flushVisitors());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushVisitors();
  });
}
