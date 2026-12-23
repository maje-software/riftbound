// Damage taken: hurtPlayer (the only way to hurt a player) and damage reduction.
import { vulnerability } from '../enemies/auras.js';
import { trialDefense } from '../encounters/boons.js';
import { emitMuted, gameSfx, setEmitMuted, setShake, shakeAtLeast, toast } from '../core/events.js';
import { NET } from '../core/session.js';
import { gear, curSlot, localSlot, player, state } from '../core/state.js';
import { endScreen } from './death.js';
import { unreachable } from './flight.js';
import { dismount, fought } from './mounts.js';
import { statTotals } from './progress.js';
import { FLASH, RATES } from './buffs.js';
import { eclipseActive, applyShell } from './healing.js';
import { dazed } from './ready.js';
import { talentGives } from './talents.js';
import { graceSaves } from './faith.js';

// Nothing hurts the current player for this long. A guest judges shots and warnings on their own machine, so they are told
// until when it lasts (net/guest.js).
export function protect(seconds) {
  player.inv = Math.max(player.inv || 0, seconds);
  player.safeUntil = Math.max(player.safeUntil || 0, state.time + seconds);
}
// The end of every blow, on the machine that owns the health: what it takes, what follows at once, and whether it was the last.
export function settleBlow(dmg, label, fatalFall, afterwards) {
  takeBlow(dmg, label, fatalFall);
  afterwards();
  if (player.hp > 0 || (!fatalFall && graceSaves())) return;
  state.dead = true;
  endScreen();
}
// Every hit on the player goes through here: HP, invulnerability frames, feedback, death.
// (Split authority, Phase 3/4: each player's own client runs the "did something hit me" checks that call this.)
export function hurtPlayer(dmg, inv, shake, label = null, sfx = true, shakeMode = 'set', fatalFall = false) {
  if ((player.fallT && !fatalFall) || unreachable()) return; // high above it all (player/flight.js)
  if (player.godMode && !fatalFall) return; // debug key K (player/cheats.js)
  // Network guest: my own client decided I was hit; tell the host (it owns my HP) and show the feedback now.
  if (NET.role === 'guest' && curSlot === localSlot) {
    player.inv = inv;
    const daze = dazed() ? player.bloodDaze - state.time : undefined;
    NET.conn.send({ k: 'hit', dmg, inv, label, daze, fall: fatalFall || undefined }, 'host');
    const m = emitMuted;
    setEmitMuted(false);
    try {
      if (shakeMode === 'atLeast') shakeAtLeast(shake);
      else setShake(shake);
      if (label) toast(label);
      if (sfx) gameSfx('hurt');
    } finally {
      setEmitMuted(m);
    }
    return;
  }
  settleBlow(dmg, label, fatalFall, () => {
    player.inv = inv;
    if (shakeMode === 'atLeast') shakeAtLeast(shake);
    else setShake(shake);
    if (label) toast(label);
    if (sfx) gameSfx('hurt');
  });
}
// Whoever is hit falls off their mount, and can't get back on for a while.
export function struck() {
  fought();
  if (player.mount) dismount(true);
}
// What is left of a hit after guard, banner, defense and the mage's shield (which it uses up).
export function reduceIncoming(d) {
  d = trialDefense(d * vulnerability(player, state.time));
  if (eclipseActive()) d *= RATES.eclipseTakes;
  if (player.guardUntil > state.time) d *= RATES.guard;
  if (player.bannerUntil > state.time) d *= RATES.bannerTakes;
  d *= 1 - statTotals().reduction / 100;
  d *= 1 - Math.min(0.4, talentGives('taken') / 100);
  if (player.hp < player.max * 0.35) d *= 1 - Math.min(0.3, talentGives('lowTaken') / 100);
  if (player.barrier > 0 && player.barrierUntil > state.time) {
    const absorbed = Math.min(player.barrier, d);
    player.barrier -= absorbed;
    d -= absorbed;
  }
  return applyShell(player, d);
}

// Shared by local collisions and remote hit reports. Only the host settles HP and records the result.
export function takeBlow(raw, label, fatalFall = false) {
  if (!(raw > 0) || !Number.isFinite(raw) || player.hp <= 0) return;
  const before = player.hp;
  const parry = !fatalFall && player.classId === 'warrior' && player.parryUntil > state.time;
  if (parry) {
    player.parryUntil = 0;
    player.riposteUntil = state.time + 4;
    gameSfx('iceSpike');
    toast('PARRIED · CLEAVE TO RIPOSTE');
  }
  const damage = fatalFall ? before : reduceIncoming(raw * (parry ? RATES.parry : 1));
  const hits = (curSlot.lastHits ??= []);
  const name = typeof label === 'string' && label.trim() ? label.trim().slice(0, 56) : 'Unseen strike';
  hits.push({ name, at: state.time, loss: Math.min(before, damage), blocked: Math.max(0, raw - damage) });
  if (hits.length > 3) hits.shift();
  player.hp = Math.max(0, player.hp - damage);
  if (gear.shoulders?.effect === 'hull' && player.hp > 0 && player.hp < player.max / 2 && !(player.hullNext > state.time)) {
    player.hullNext = state.time + 35;
    player.hullUntil = state.time + FLASH.hull;
    player.shell = (player.shellEnd > state.time ? player.shell || 0 : 0) + Math.round(0.14 * player.max);
    player.shellEnd = Math.max(player.shellEnd || 0, state.time + 6);
    gameSfx('iceSpike');
  }
  struck();
}
