// Personal combat drops. Keep the rolled item on the owning hero until an actual interact action.
// This list survives encounter cleanup and is sent only to that hero by the host. Save only the rolled,
// permanent equipment. Rebuild manual pickups at the new checkpoint on return (save/hero.js).
import { relicName } from './identities.js';
import { pocketAt } from '../core/constants.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { bag, gear, player, state } from '../core/state.js';
import { BAG_LIMIT } from '../core/validation.js';
import { worldSeed } from '../core/seed.js';
import { createRng, deriveSeed } from '../rng.js';
import { closeEnough, groundPoint } from '../combat/altitude.js';
import { collides, tryMove } from '../world/collision.js';
import { layerOf, onGround } from '../world/layers.js';
import { progress } from '../player/progress.js';
import { FINDS } from '../quests/book/finds.js';
import { accept, questById, story } from '../quests/journey.js';
import { collectLoot } from './loot.js';
import { dropPattern, rarityColors } from './gear.js';

const room = (o) => pocketAt(o.x, o.y);
const sameRoom = (a, b) => room(a) === room(b) && layerOf(a.y) === layerOf(b.y);
export const fieldLoot = () => progress().unclaimed || [];
export const labelFor = (d) => (d.quest ? questById(d.quest)?.find?.name : d.item?.name);
export const colourFor = (d) =>
  d.quest
    ? '#ffda60'
    : d.sceptre
      ? '#ff566f'
      : d.item?.id === 'item_potion_001'
        ? '#ff8993'
        : rarityColors[d.item?.rarity] || '#dae1ef';

// Test candidate landings with hero clearance. Bodies sometimes die over a pit, in a
// wall, or beyond a ring that shrinks on death. Use the near bank in those cases.
function landing(from, others) {
  const origin = sameRoom(from, player) ? from : player;
  // Frame recovered prizes beside the hero, clear of their feet and the waystone plaque.
  // Actual collection reach includes the path to the item, even through thin rails.
  if (origin === player) {
    for (const side of [-1, 1]) {
      const p = groundPoint(player.x + side * 49, player.y + 43, player);
      if (!sameRoom(player, p) || collides(p.x, p.y, 15, p.surfaceId) || !inReach(p)) continue;
      if (!others.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 35)) return p;
    }
  }
  const angle = Math.atan2(player.y - origin.y, player.x - origin.x);
  let fallback;
  for (let i = 0; i < 20; i++) {
    const a = angle + i * 2.4,
      r = 16 + 3 * i;
    const p = groundPoint(origin.x + Math.cos(a) * r, origin.y + Math.sin(a) * r, origin);
    if (!sameRoom(origin, p) || collides(p.x, p.y, 15, p.surfaceId)) continue;
    if (origin === player ? !inReach(p) : !closeEnough(p, origin, 85) && !closeEnough(p, player, 72)) continue;
    fallback ??= p;
    if (!others.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 35)) return p;
  }
  return fallback || groundPoint(player.x, player.y, player);
}
function leave(from, payload, temporary = false) {
  const list = (progress().unclaimed ??= []);
  const floor = landing(from, list);
  const nearby = Math.hypot(floor.x - from.x, floor.y - from.y) < 90;
  list.push({
    ...payload,
    ...floor,
    born: state.time,
    dx: nearby ? from.x - floor.x : 0,
    dy: nearby ? from.y - floor.y : 0,
    ...(temporary ? { expires: state.time + 180 } : {}),
  });
}
export function leaveEquipment(from, item, temporary = false) {
  leave(from, { item }, temporary);
  return item;
}
export function leaveSceptre(from) {
  if (!player.bloodWeapon && !fieldLoot().some((d) => d.sceptre))
    leave(from, { sceptre: true, item: { name: 'Hemorrhage Scepter', equipSlot: 'mainhand' } });
}
export function leaveDraught(from) {
  leave(
    from,
    {
      item: {
        id: 'item_potion_001',
        name: 'Minor Healing Potion',
        type: 'Consumable',
        description: 'Restores 30 vitality. Use from the bag or action bar.',
        stats: {},
      },
    },
    true,
  );
}
// The Blood God falls only once. A hero who has not taken his sceptre finds it at their feet when they come back.
export function returnSceptre() {
  if (progress().bosses.includes('blood')) leaveSceptre(player);
}
// Place earned equipment in reach, even when the bag is full or the old room no longer exists.
// Repeated calls during a restore may find a previously rebuilt pickup.
export function returnPrizes(items) {
  returnSceptre();
  if (!items?.length) return;
  const seen = new Set(fieldLoot().map((d) => d.item?.id));
  for (const group of [bag, Object.values(gear), progress().pendingItems || []]) for (const it of group) if (it) seen.add(it.id);
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    leaveEquipment(player, item);
  }
}
export function tendDrops() {
  const pending = progress().pendingItems;
  if (pending?.length && bag.length < BAG_LIMIT) {
    const arrived = pending.splice(0, BAG_LIMIT - bag.length);
    bag.push(...arrived);
    if (!pending.length) delete progress().pendingItems;
    uiChanged('bag');
    toast('IN YOUR BAG · ' + arrived[0].name.toUpperCase() + (arrived.length > 1 ? ' + ' + (arrived.length - 1) : ''));
  }
  const list = fieldLoot();
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i];
    if (d.expires && state.time >= d.expires) list.splice(i, 1);
    else if (!d.expires && room(d) && room(d) !== room(player)) {
      // One-way exits, a wipe and scripted ejections should never burn a unique prize.
      Object.assign(d, landing(player, list), { born: state.time, dx: 0, dy: 0 });
    }
  }
}
export const fieldGear = [
  ['hands', 'Tanner’s Gloves', '✊', { vitality: 3, haste: 1 }],
  ['head', 'Ironcap', '♜', { vitality: 5 }],
  ['shoulders', 'Quilted Mantle', '▲', { vitality: 3, reduction: 1 }],
  ['ring', 'Copper Coil', '◌', { crit: 2 }],
  ['cloak', 'Wayfarer’s Cape', '◈', { haste: 2, vitality: 2 }],
  ['legs', 'Roadworn Greaves', '♟', { vitality: 4, attack: 1 }],
  ['neck', 'Woodsmoke Charm', '◇', { leech: 1, damage: 1 }],
];
export function fieldPattern([equipSlot, name, icon, stats], rare) {
  return {
    equipSlot,
    name: relicName(name, rare ? 'Rare' : 'Common'),
    icon,
    stats: rare ? { ...stats, vitality: (stats.vitality || 0) + 5 } : stats,
    lore: 'Salvaged on the roads of the Hollow.',
  };
}
// Give ordinary foes their own modest equipment table. A separate stream means the extra
// rolls never consume an AI decision or move a boss pattern. No epic rolls on wildlife.
export function fieldRoll(e) {
  if (e.boss || e.friend || e.kind === 'soldier') return;
  const p = progress();
  const n = (p.fieldKills = (p.fieldKills || 0) + 1);
  const roll = createRng(deriveSeed(worldSeed, 'spoils-' + n + '-' + e.kind));
  if (n === 1 || roll() < (e.rare ? 0.45 : 0.095)) {
    const recipe = fieldGear[Math.floor(roll() * fieldGear.length)];
    const rare = n > 1 && roll() < (e.rare ? 0.28 : 0.08);
    dropPattern(e, fieldPattern(recipe, rare), rare ? 'Rare' : 'Common', true);
  }
}
export function findEvidence(e) {
  if (!onGround(e) || room(e) || e.friend) return;
  const q = FINDS.find((q) => q.find.kinds.includes(e.kind === 'elite' ? e.type : e.kind));
  if (!q) return;
  const s = story();
  if (evidenceTaken(q)) return;
  const chances = (s.search ??= {});
  const n = (chances[q.id] = (chances[q.id] || 0) + 1);
  if (n < q.find.after && createRng(deriveSeed(worldSeed, q.id + '-' + n))() > 0.27) return;
  leaveEvidence(e, q);
}
export function evidenceTaken(q) {
  const s = story();
  return s.done[q.id] || s.on[q.id] || fieldLoot().some((d) => d.quest === q.id);
}
export function leaveEvidence(e, q) {
  leave(e, { quest: q.id });
}
function inReach(d) {
  if (!closeEnough(player, d, 78)) return false;
  // A thin railing may have line of sight while preventing collection through it.
  const probe = { ...groundPoint(player.x, player.y, player), r: 4 };
  return !tryMove(probe, d.x, d.y);
}
function nearby() {
  if (player.alt > 0 || player.fallT > 0 || player.jumpT > 0 || state.downed || state.dead) return [];
  const drops = fieldLoot()
    .filter(inReach)
    .sort(
      (a, b) =>
        Number(!!b.quest) - Number(!!a.quest) ||
        Math.hypot(player.x - a.x, player.y - a.y) - Math.hypot(player.x - b.x, player.y - b.y),
    );
  // Keep all quest evidence and the nearest items that fit. A full pack must not hide the next E interaction.
  const room = BAG_LIMIT - bag.length;
  if (drops.length <= room) return drops;
  let taken = 0;
  return drops.filter((d) => d.quest || taken++ < room);
}
export function lootHint() {
  const list = nearby(),
    d = list[0];
  if (!d) return '';
  return 'E · ' + (d.quest ? 'START QUEST · ' : 'TAKE ') + labelFor(d) + (list.length > 1 ? ' + ' + (list.length - 1) : '');
}
export function takeNearby() {
  const drops = nearby();
  if (!drops.length) return false;
  const list = fieldLoot();
  // Resolve the quest last so the player sees the title even in a pile of gear.
  const gearCount = drops.filter((d) => !d.quest && !d.sceptre).length;
  let changed = 0;
  for (const d of drops.reverse()) {
    if (d.quest) {
      const q = questById(d.quest);
      if (q?.find && !story().on[q.id] && !story().done[q.id]) {
        (story().finds ??= {})[q.id] = true;
        accept(q);
        gameSfx('questFind');
      }
    } else if (d.sceptre) collectLoot({ ...d, type: 'bloodChainWeapon' });
    else {
      bag.push(d.item);
      if (!changed++) gameSfx('loot');
      if (changed === 1) toast('IN YOUR BAG · ' + d.item.name.toUpperCase() + (gearCount > 1 ? ' + ' + (gearCount - 1) : ''));
    }
    burst(d.x, d.y, colourFor(d), d.quest ? 16 : 6);
    list.splice(list.indexOf(d), 1);
  }
  if (changed) uiChanged('bag');
  return true;
}
