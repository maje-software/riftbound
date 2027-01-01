// The Black Death. Each five-wave act ends in a duel with the Black Court's Death Knight.
import { fieldHealth } from '../enemies/health.js';
import { awardChoice } from './boons.js';
import { announce, burst, fightSfx, gameSfx, shakeAtLeast, toast } from '../core/events.js';
import { alivePlayers, nearestAlive, scaleFor } from '../core/party.js';
import { simRng } from '../core/seed.js';
import { asPlayer, player, slots } from '../core/state.js';
import { encounterActive, fightBusyToast } from './rules.js';
import { awardTreasure, dropRelic } from '../items/gear.js';
import { grantCurrency, spawnLoot } from '../items/loot.js';
import { receiveHealing } from '../player/healing.js';
import { gainXp, killXp, progress } from '../player/progress.js';
import { arena, enemies, inRing } from '../world/map.js';
import { watchPlayers } from './predict.js';
import { ACTS, KNIGHT, arenaTypes, clearTrialMarks, fighters, formation, isDuel, updateArenaMob } from './nightTrial.js';

const crew = () => alivePlayers().filter((s) => inRing(s.avatar));
export const prizes = [
  {
    name: 'Veyr’s Signet',
    equipSlot: 'ring',
    icon: '◌',
    stats: { leech: 2, crit: 2 },
    lore: 'A wedding band worn beneath a black gauntlet.',
  },
  {
    name: 'Scabbard of the First Oath',
    equipSlot: 'trinket',
    icon: '✧',
    stats: { haste: 3, damage: 2 },
    lore: 'The blade still fights in the ring.',
  },
  {
    name: 'Pauldrons of the Widow',
    equipSlot: 'shoulders',
    icon: '▲',
    stats: { reduction: 3, vitality: 10 },
    lore: 'A pair of bells, struck silent.',
  },
  {
    name: 'Kilnheart',
    equipSlot: 'neck',
    icon: '◇',
    stats: { vitality: 12, damage: 3 },
    lore: 'A coal from beneath the Gaoler’s ribs.',
  },
];
function prepare(wait) {
  arena.state = 'rest';
  arena.wait = wait;
  arena.trialName = formation(arena.wave + 1).name;
}
export function startArena(cleared = 0) {
  if (encounterActive()) return fightBusyToast();
  arena.run++;
  arena.wave = cleared === ACTS - 1 ? cleared : 0;
  prepare(1.65);
  announce(arena.wave ? 'DUEL · SIR VEYR THE DEATH KNIGHT' : 'THE BLACK DEATH · SURVIVE FOUR WAVES TO FACE VEYR');
  fightSfx('wave');
}

function arenaSpawn(group) {
  const w = ++arena.wave,
    { squad, name } = formation(w);
  arena.state = 'fighting';
  arena.trialName = name;
  // Only fighters in the ring affect a new wave. A traveller elsewhere in the world never changes the difficulty.
  const level = Math.max(1, ...group.map((s) => s.avatar.level || 1));
  const scale = (1 + 0.135 * (w - 1) + 0.011 * (w - 1) ** 2) * (1 + 0.088 * (level - 1)) * scaleFor(group.length);
  const offset = simRng() * Math.PI * 2;
  squad.forEach((type, i) => {
    const t = arenaTypes[type],
      champion = type === KNIGHT;
    const angle = offset + (i * Math.PI * 2) / squad.length;
    const distance = champion ? 282 : 355 + simRng() * 99;
    const hp = Math.round(fieldHealth(t.hp) * scale);
    enemies.push({
      kind: 'arena' + type,
      name: t.kind,
      arenaMob: true,
      arenaType: type,
      mark: i + 1,
      level,
      boss: champion,
      x: arena.x + Math.cos(angle) * distance,
      y: arena.y + Math.sin(angle) * distance,
      hp,
      max: hp,
      r: t.r,
      hit: 0,
      slow: 0,
      seed: angle,
      face: angle + Math.PI,
      arrival: champion ? 1.65 : 0.8 + 0.12 * (i % 4),
      attackIn: champion ? 0.52 : 0.46 + 0.19 * (i % 5),
      windup: 0,
      turn: 0,
      recoil: 0,
      anim: 0,
      lunge: 0,
      damage: Math.round(t.dmg * (1 + 0.07 * (w - 1)) * (1 + 0.041 * (level - 1))),
      speed: t.speed * Math.min(1.38, 1 + 0.018 * (w - 1)),
      xpReward: champion ? 9 : Math.min(6, 1 + Math.floor(w / 3)),
      ai: { state: 'combat' },
    });
  });
  for (const s of group)
    asPlayer(s, () => {
      toast(isDuel(w) ? 'SIR VEYR · DEATH KNIGHT' : 'WAVE ' + w + ' · ' + name.toUpperCase());
      shakeAtLeast(isDuel(w) ? 9 : 4);
    });
  fightSfx(isDuel(w) ? 'horn' : 'wave');
}
function arenaKill(e) {
  clearTrialMarks(e);
  killXp(e, e.xpReward);
  spawnLoot(e);
  burst(e.x, e.y, arenaTypes[e.arenaType].color, e.boss ? 32 : 9);
  gameSfx(e.boss ? 'spiritRise' : 'kill');
}
function clearArena() {
  for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].arenaMob) enemies.splice(i, 1);
  clearTrialMarks();
}
function reward(w) {
  awardChoice();
  progress().arenaBest = Math.max(progress().arenaBest, w);
  grantCurrency('coin', Math.min(45, 3 + w * 2) + (isDuel(w) ? 13 : 0));
  gainXp(Math.min(22, w * 2));
  receiveHealing(Math.ceil(player.max * 0.12));
  player.energy = Math.min(100, player.energy + 25);
  if (isDuel(w)) {
    const cycle = w / ACTS,
      tier = cycle % 5 === 0 ? 'Epic' : 'Rare';
    const loot = dropRelic(arena, prizes[(cycle - 1) % prizes.length], tier);
    toast('CHAMPION FALLEN · ' + loot.name.toUpperCase());
  } else toast('WAVE ' + w + ' CLEARED · CHOOSE A BOON');
  // In later cycles Veyr brings escorts. A duel pays only after the whole formation falls.
  awardTreasure(isDuel(w) ? 'veyr' : 'blackCourt', arena);
}
function updateArena(dt) {
  if (arena.state === 'idle') return;
  const group = crew();
  if (!group.length) {
    clearArena();
    arena.state = 'idle';
    toast('ARENA ABANDONED · BEST WAVE ' + arena.best);
    return;
  }
  watchPlayers(dt);
  if (arena.state === 'rest') {
    arena.wait -= dt;
    if (arena.wait <= 0) arenaSpawn(group);
    return;
  }
  if (fighters().some((e) => e.hp > 0)) return;
  clearArena();
  arena.best = Math.max(arena.best, arena.wave);
  prepare(isDuel(arena.wave) ? 8 : 5.5);
  for (const s of group) asPlayer(s, () => reward(arena.wave));
  gameSfx('victory');
}

export const arenaFight = {
  id: 'arena',
  busy: () => arena.state !== 'idle',
  joins: (s) => inRing(s.avatar),
  reset() {
    if (!arenaFight.busy()) return;
    clearArena();
    arena.state = 'idle';
    arena.wave = 0;
  },
  update: (dt) => asPlayer(nearestAlive(arena), () => updateArena(dt)),
  owns: (e) => !!e.arenaMob,
  updateMob(e, dt) {
    let slot,
      best = Infinity;
    for (const s of slots) {
      if (s.sim.dead || !inRing(s.avatar)) continue;
      const d = Math.hypot(s.avatar.x - e.x, s.avatar.y - e.y);
      if (d < best) {
        slot = s;
        best = d;
      }
    }
    if (slot) asPlayer(slot, () => updateArenaMob(e, dt));
  },
  kill: arenaKill,
  get state() {
    return arena;
  },
  bar() {
    if (arena.state !== 'fighting' || !isDuel(arena.wave) || !inRing(player)) return null;
    const knight = fighters().find((e) => e.boss && e.hp > 0);
    if (!knight) return null;
    const action =
      knight.windup > 0
        ? knight.move + ' · ' + knight.cue
        : knight.enraged
          ? 'Blood oath · faster attacks'
          : 'Champion of the Black Death';
    return {
      title: 'SIR VEYR · DEATH KNIGHT',
      status: action.toUpperCase(),
      share: knight.hp / knight.max,
      angry: !!knight.enraged,
    };
  },
  hint: () =>
    Math.hypot(player.x - arena.x, player.y - arena.y) < 90 && arena.state === 'idle' ? 'E · BEGIN THE BLACK DEATH' : '',
  start: startArena,
  marks: () => [[arena.x, arena.y, '#aa80ff', 4]],
};
