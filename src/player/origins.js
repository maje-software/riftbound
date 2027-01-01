// Choosing an origin: what the class and race of the current hero change about them.
import { progress } from '../core/record.js';
import { fitRanger, spareKnife } from '../items/loadout.js';
import { validStyle } from './appearance.js';
import { uiChanged } from '../core/events.js';
import { clamp } from '../core/math.js';
import { bag, gear, player, skills } from '../core/state.js';
import { applyTalents } from './talents.js';
import { regionAt } from '../world/regions.js';
import { startAtHomeland } from '../world/homelands.js';
import { CLASS_DEFS, RACE_DEFS, validBody, validClass, validRace } from './classes.js';

// The tables themselves are in classes.js.
export * from './classes.js';
export function classOf(a = player) {
  return CLASS_DEFS[a.classId] || CLASS_DEFS.warrior;
}
export function raceOf(a = player) {
  return RACE_DEFS[validRace(a.raceId)];
}
// Gives the five skills the names, costs and cooldowns of the player's class (also after loading an older save).
export function nameSkills() {
  const d = classOf();
  skills.forEach((s, i) => Object.assign(s, { name: d.names[i], label: d.labels[i], cost: d.cost[i], cd: d.cd[i] }));
}
// Keep the saved-hero preview and the public avatar identical without exposing inventory or stats.
export function equippedLook(worn) {
  const look = {};
  for (const [k, v] of Object.entries(worn))
    if (v)
      look[k] = {
        ...(v.set ? { set: v.set } : {}),
        ...(v.twoHanded ? { twoHanded: true } : {}),
        ...(v.weapon ? { weapon: v.weapon } : {}),
        ...(v.material ? { material: v.material } : {}),
        ...(v.gem ? { gem: v.gem } : {}),
        ...(v.awakened ? { awakened: true } : {}),
        ...(v.flourish === 'cinderscale' ? { flourish: v.flourish } : {}),
        id: v.id,
        name: v.name,
        rarity: v.rarity || 'Common',
        enchant: v.enchant || 0,
      };
  return look;
}
export function refreshAppearance() {
  player.look = equippedLook(gear);
}
// body: 'male' or 'female' (looks only).
export function chooseOrigin(c, r, lock = false, body, styleCode) {
  if (player.originLocked) return false;
  c = validClass(c);
  r = validRace(r);
  player.bodyId = validBody(body ?? player.bodyId);
  const chosen = validStyle(styleCode);
  if (chosen || player.styleCode) player.styleCode = chosen;
  const old = player.classId ? classOf() : { hp: 0, atk: 0 },
    oldRace = player.raceId ? raceOf() : { hp: 0, atk: 0 };
  player.classId = c;
  player.raceId = r;
  const d = classOf(),
    race = raceOf(),
    dh = d.hp + race.hp - old.hp - oldRace.hp;
  player.max = Math.max(1, player.max + dh);
  player.hp = clamp(player.hp + dh, 1, player.max);
  player.shotDamage = Math.max(1, player.shotDamage + d.atk + race.atk - old.atk - oldRace.atk);
  nameSkills();
  applyTalents(); // another class: its own trees (talents of the old class are forgotten)
  // Record the opening once, on the authority that locks a new hero. Old saves without
  // a camp still follow their ancestral quest line, even if their class or look changes.
  if (lock && player.level <= 1 && !player.xp) {
    progress().training ??= { v: 1 };
    const f = (progress().firstFlight ??= { feathers: 0, skipped: 0 });
    f.camp = 'ember';
    startAtHomeland();
    const visited = progress().visited;
    if (visited.length === 1 && visited[0] === 'forest') visited[0] = regionAt(player.x, player.y).id;
    f.x = player.x;
    f.y = player.y;
  }
  if (lock) player.originLocked = true;
  if (gear.mainhand?.id === 'gear_ice_katana_001' || gear.mainhand?.id?.startsWith('gear_origin_')) {
    const { name, icon, weapon } = d.start; // looks: render/hero.js; weapon art: player/armory.js
    gear.mainhand = {
      ...gear.mainhand,
      id: 'gear_origin_' + c,
      equipSlot: 'mainhand',
      name,
      description: d.desc,
      lore: 'The weapon of your chosen origin.',
      icon,
      weapon,
    };
  }
  if (gear.offhand?.id === 'gear_spare_knife' && c !== 'shadowstalker') gear.offhand = null;
  if (c === 'shadowstalker' && !gear.offhand && gear.mainhand?.id === 'gear_origin_shadowstalker') {
    gear.mainhand.equipSlot = 'mainhand';
    gear.offhand = { ...spareKnife, id: 'gear_spare_knife', stats: {} };
  }
  fitRanger(player, gear, bag);
  refreshAppearance();
  uiChanged('skills');
  uiChanged('gear');
  return true;
}
