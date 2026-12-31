// Weapon arts, and what the final branch of each ability does (chosen with talents). The host owns costs and hits.
import { cue } from './cues.js';
import { closeEnough } from '../combat/altitude.js';
import { ranged, loadShot } from '../items/loadout.js';
import { signatureKind, pieceCount } from '../items/regalia.js';
import { summon } from './minions.js';
import { specOf } from './talents.js';
import { asPlayer, gear, player, skills, slots, state } from '../core/state.js';
import { toast, burst } from '../core/events.js';
import { receiveHealing } from './healing.js';
import { beginCast } from './mounts.js';
import { flashFx, foesNear, shoot, strike, stun } from './strike.js';
import { mayCast } from './ready.js';
import { deepFreezeRadius } from './abilities/mage.js';

export const weapons = [
  { id: 'axe', name: 'Coalbreaker', stats: { attack: 12, vitality: 6 }, rarity: 'Rare', cost: { coin: 24 } },
  { id: 'sword', name: 'Emberwatch Sabre', stats: { attack: 10, haste: 5 }, rarity: 'Rare', cost: { coin: 22 } },
  { id: 'bow', name: 'Galestring', stats: { attack: 10, crit: 6 }, rarity: 'Rare', cost: { coin: 24 } },
  {
    id: 'crossbow',
    name: 'Thornlock',

    stats: { attack: 13, crit: 3 },
    rarity: 'Rare',
    cost: { coin: 26 },
  },
  { id: 'gun', name: 'Ashwick Rifle', stats: { attack: 9, haste: 6 }, rarity: 'Rare', cost: { coin: 28 } },
  {
    id: 'staff',
    name: 'Tideglass Spire',

    stats: { attack: 13, haste: 5 },
    rarity: 'Rare',
    cost: { coin: 16, frostCrystal: 2 },
  },
  {
    id: 'knives',
    name: 'Blackthorn Twins',

    stats: { attack: 11, crit: 7 },
    rarity: 'Rare',
    cost: { coin: 16, bone: 5, hide: 3 },
  },
  { id: 'skull', name: 'Lantern of Ash', stats: { attack: 9, spirit: 2 }, rarity: 'Rare', cost: { coin: 28 } },
  { id: 'chalice', name: 'Rosewater Cup', stats: { attack: 7, healing: 6 }, rarity: 'Rare', cost: { coin: 28 } },
  { id: 'hammer', name: 'Bell of the Drowned', stats: { attack: 16, vitality: 12, defense: 5 }, rarity: 'Legendary' },
  { id: 'maul', weapon: 'hammer', name: 'Foundry Maul', stats: { attack: 22, vitality: 9 }, rarity: 'Rare', cost: { coin: 38 } },
];
// The special attack of a Legendary weapon: Ember, and seconds of recovery per art.
export const ART_COST = 14;
export const arts = {
  chalice: { name: 'Crimson volley', text: 'Launch three seeking bolts that poison foes for 3s.', cd: 6 },
  sword: { name: 'Rift cut', text: 'Fire a cutting wave that bursts on hit.', cd: 5 },
  axe: { name: 'Furnace spin', text: 'Smash every foe within 165 and stun for 1 s.', cd: 7 },
  crossbow: { name: 'Shatterbolts', text: 'Three heavy bolts burst into splinters on impact.', cd: 7 },
  gun: { name: 'Scattershot', text: 'Blast seven rounds in a wide fan.', cd: 6 },
  bow: { name: 'Gale volley', text: 'Loose five arrows in a tight fan.', cd: 6 },
  staff: { name: 'Starfall', text: 'Three seeking orbs explode in a 92 radius.', cd: 8 },
  knives: { name: 'Night venom', text: 'Throw seven poisoned knives in a wide arc.', cd: 7 },
  hammer: { name: 'Death knell', text: 'Slam a 220 radius. Stun foes and recover up to 18% health.', cd: 10 },
  skull: { name: 'Soul flare', text: 'Fire a seeking bolt that poisons its target.', cd: 5 },
};
export const weaponType = (it) =>
  Object.hasOwn(arts, it?.weapon)
    ? it.weapon
    : {
        gear_origin_mage: 'staff',
        gear_origin_shadowstalker: 'knives',
        gear_origin_necromancer: 'skull',
        gear_origin_hemomancer: 'chalice',
        gear_origin_ranger: 'bow',
      }[it?.id] || 'sword';
export const weaponArt = () => (gear.mainhand?.rarity === 'Legendary' ? arts[weaponType(gear.mainhand)] : null);
export const weaponBase = (w) => ({ equipSlot: 'mainhand', weapon: w.weapon || w.id, icon: '⚔', name: w.name, stats: w.stats });
export function useArt() {
  if (!mayCast() || !weaponArt()) return;
  const k = weaponType(gear.mainhand),
    { name, cd } = arts[k];
  if ((player.artReady || 0) > state.time) return;
  if (player.energy < ART_COST) return toast(`NEED ${ART_COST} EMBER`);
  beginCast();
  player.artReady = state.time + cd;
  cue(5);
  player.energy -= ART_COST;
  player.swordSwing = 0.24;
  player.swordAim = player.face;
  player.swingSide *= -1;
  const d = player.shotDamage;
  if (k === 'hammer' || k === 'axe') {
    const r = k === 'axe' ? 165 : 220;
    const group = foesNear(player.x, player.y, r, false);
    flashFx('shout', player.x, player.y, r, 0.44);
    for (const t of group) {
      stun(t, k === 'axe' ? 1 : 1.65);
      strike(t, d * (k === 'axe' ? 1.65 : 2.15), 0);
    }
    if (k === 'hammer') receiveHealing(Math.min(3, group.length) * 0.06 * player.max);
    burst(player.x, player.y, k === 'axe' ? '#ff9c3e' : '#71ecff', 25);
  } else {
    const shot = (off, mul, extras = {}) =>
      shoot(player.face + off, 670, { life: 1, r: 11, damage: d * mul, skill: 0, ...extras });
    if (k === 'chalice')
      for (const off of [-0.25, 0, 0.25]) shot(off, 0.91, { bloodBlade: true, homing: 4, poison: d * 0.13, poisonFor: 3 });
    if (k === 'bow') for (let i = -2; i <= 2; i++) shot(i * 0.115, 0.64, { arrow: true });
    if (k === 'gun' || k === 'crossbow') {
      const rifle = k === 'gun',
        n = rifle ? 3 : 1,
        { ammo, velocity } = loadShot(k);
      for (let i = -n; i <= n; i++)
        shoot(player.face + i * (rifle ? 0.16 : 0.115), velocity, {
          arrow: true,
          ammo,
          r: 9,
          life: 0.86,
          damage: d * (rifle ? 0.57 : 0.93),
          skill: 0,
          ...(rifle ? {} : { splash: 82 }),
        });
    }
    if (k === 'knives') for (let i = -3; i <= 3; i++) shot(i * 0.245, 0.52, { knife: true, poison: d * 0.24, poisonFor: 4 });
    if (k === 'staff') for (let i = -1; i <= 1; i++) shot(i * 0.42, 0.72, { splash: 92, homing: 4 });
    if (k === 'skull') shot(0, 1.35, { homing: 5, poison: d * 0.28, poisonFor: 4, r: 16 });
    if (k === 'sword') shot(0, 1.85, { splash: 128, r: 24, bloodBlade: true });
  }
  toast(name.toUpperCase());
}
// Only successful primary casts advance set and weapon effects. Host handles remote casters too.
export function primaryEcho() {
  if (pieceCount(gear, player.classId) >= 4 && specOf()) {
    player.orderCasts = ((player.orderCasts || 0) + 1) % 4;
    if (!player.orderCasts) {
      if (player.sigReady > state.time) player.sigReady = Math.max(state.time, player.sigReady - 2);
      burst(player.x, player.y, '#f2d591', 7);
    }
  }
  const it = gear.mainhand;
  if (!it?.awakened || it.rarity !== 'Legendary' || it.weapon !== signatureKind(player.classId, it)) return;
  player.awakeCasts = ((player.awakeCasts || 0) + 1) % 5;
  if (player.awakeCasts) return;
  const w = it.weapon;
  const d = player.shotDamage;
  burst(player.x, player.y, '#ffedb3', 20);
  if (ranged(w) || w === 'knives') {
    const bow = ranged(w);
    for (const k of [-1, 0, 1])
      shoot(player.face + k * 0.24, bow ? loadShot(w).velocity : 670, {
        life: 1,
        r: 9,
        damage: d * (bow ? 0.55 : 0.42),
        skill: 0,
        ...(bow ? { arrow: true, ammo: loadShot(w).ammo, homing: 4 } : { knife: true, poison: d * 0.13, poisonFor: 3 }),
      });
  } else if (w === 'staff') {
    player.energy = Math.min(100, player.energy + 6);
    for (let i = 1; i <= 4; i++) state.skillCooldowns[i] = Math.max(0, state.skillCooldowns[i] - 1.5);
    flashFx('arcane', player.x, player.y, 86, 0.5);
  } else if (w === 'axe') {
    player.barrier = Math.max(player.barrierUntil > state.time ? player.barrier || 0 : 0, player.max * 0.1);
    player.barrierUntil = Math.max(player.barrierUntil || 0, state.time + 4);
    flashFx('shout', player.x, player.y, 78, 0.48);
  } else if (w === 'skull') summon('wraith', 'skull', 1, 5, d * 0.17, 4);
  else if (w === 'chalice') {
    const caster = player;
    for (const slot of slots)
      if (!slot.sim.dead && slot.avatar.hp > 0 && closeEnough(caster, slot.avatar, 330, 'heal'))
        asPlayer(slot, () => {
          receiveHealing(player.max * 0.06);
          burst(player.x, player.y, '#ff4770', 12);
        });
  }
}
// What an ability's final branch does (path 1 or 2, chosen by a talent in player/talentTrees.js).
export function extraCast(i, path, from) {
  if (!path) return;
  const { x, y, z } = from;
  if (i === 0 && path === 1 && player.classId === 'warrior') {
    for (const t of foesNear(x, y, 120, false, from, 'melee')) strike(t, player.shotDamage * 0.44, 0);
    flashFx('shout', x, y, 120, 0.25, { z });
    return;
  }
  if (i === 0 || i === 2) {
    if (path === 1)
      for (const a of [-0.32, 0.32])
        shoot(player.face + a, 580, {
          life: 0.84,
          r: 7,
          skill: i,
          ...(player.classId === 'ranger' ? { arrow: true, ammo: loadShot(gear.mainhand?.weapon).ammo } : {}),
          damage: player.shotDamage * (i === 0 ? 0.22 : 0.42),
          homing: i === 2 ? 5 : 0,
        });
    else if (i === 0) player.energy = Math.min(100, player.energy + 2);
  }
  if (i === 1) {
    // Cold Snap keeps the original outer band (180 minus 149.5) as Bitter Cold expands Deep Freeze.
    const radius = path === 1 ? deepFreezeRadius(skills[1].talents) + 30.5 : 180;
    for (const t of foesNear(x, y, radius, false, from))
      if (path === 1) stun(t, 2.4);
      else strike(t, player.shotDamage * 0.45, 1);
    flashFx('arcane', x, y, radius, 0.29, { z });
  }
  if (i === 3) {
    if (path === 1) receiveHealing(player.max * 0.08);
    else player.energy = Math.min(100, player.energy + 10);
  }
  if (i === 4 && path === 1) {
    for (const t of foesNear(x, y, 108, false, from)) stun(t, 1);
    flashFx('arcane', x, y, 108, 0.35, { z });
  }
}
