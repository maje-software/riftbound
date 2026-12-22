// Each host browser owns guest records. No inventory, stats or checkpoint is ever imported from a network peer.
import { returnSpoils } from '../items/field.js';
import { NET } from '../core/session.js';
import { asPlayer, newPlayerTemplate, player, slots, state } from '../core/state.js';
import { toast, uiChanged } from '../core/events.js';
import { newKey } from '../net/seat.js';
import { nameSkills, equippedLook, refreshAppearance, validBody, chooseOrigin } from '../player/origins.js';
import { validStyle } from '../player/appearance.js';
import { applyTalents } from '../player/talents.js';
import { newProgress } from '../player/progress.js';
import { setSupport } from '../world/elevation.js';
import { decodeCampaign } from './archive.js';
import { heroData, restoreCheckpoint, migrateHero } from './hero.js';

const prefix = (s) => 'riftbound.visitor.v1.' + s.visitor + '.';
const active = (s, id) => slots.some((o) => o !== s && o.visitor === s.visitor && o.heroId === id);
function record(s, id) {
  if (!s.visitor || typeof id !== 'string' || !/^[0-9a-f]{24}$/.test(id)) return null;
  try {
    const data = decodeCampaign(localStorage.getItem(prefix(s) + id));
    return data && migrateHero(data);
  } catch {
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
  } catch {
    return [];
  }
}
function warn(s) {
  if (s.visitorState !== 'error') asPlayer(s, () => toast('GUEST SAVE UNAVAILABLE · EXPORT A SOLO COPY IN OPTIONS'));
  s.visitorState = 'error';
}
export function saveVisitor(s) {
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
    s.heroRevision = revision;
    s.visitorState = 'saved';
  } catch {
    warn(s);
  }
}
export function enterVisitor(s, action) {
  if (s.avatar.originLocked || s.sim.dead) return;
  asPlayer(s, () => {
    const d = record(s, action.hero);
    if (!d || active(s, action.hero)) {
      chooseOrigin(action.classId, action.raceId, true, action.bodyId, action.styleCode);
      s.heroId = newKey();
      s.heroRevision = null;
      if (action.hero) toast('HERO UNAVAILABLE · NEW HERO IN A SEPARATE SLOT');
    } else {
      s.heroId = action.hero;
      s.heroRevision = d.revision;
      Object.assign(player, d.avatar, {
        originLocked: true,
        bodyId: validBody(action.bodyId),
        styleCode: validStyle(action.styleCode),
      });
      Object.assign(s.gear, d.gear);
      s.bag.splice(0, s.bag.length, ...d.bag);
      Object.assign(s.lootState, d.lootState);
      d.skills.forEach((o, i) => Object.assign(s.skills[i], o));
      s.progress = { ...newProgress(), ...d.progress };
      if (s.progress.war) s.progress.war.side = slots[0].progress.war?.side || null;
      nameSkills();
      applyTalents();
      refreshAppearance();
      state.nextLootItemId = Math.max(state.nextLootItemId || 1, d.nextLootItemId || 1);
      state.expansionItemId = Math.max(state.expansionItemId || 0, d.expansionItemId || 0);
      // Never import chest locks from a guest's old campaign, even on a matching seed.
      // The host restores the world's opened chest IDs when loading its own save.
      const where = restoreCheckpoint(d.checkpoint);
      returnSpoils();
      player.hp = player.max;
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
