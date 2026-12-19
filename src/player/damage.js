// Damage taken: hurtPlayer (the only way to hurt a player) and damage reduction.
import { trialDefense } from '../encounters/boons.js';
import { emitMuted, gameSfx, setEmitMuted, setShake, shakeAtLeast, toast } from '../core/events.js';
import { NET } from '../core/session.js';
import { curSlot, localSlot, player, state } from '../core/state.js';
import { endScreen } from './death.js';
import { unreachable } from './flight.js';
import { dismount, fought } from './mounts.js';
import { statTotals } from './progress.js';
import { eclipseActive, applyShell } from './abilities/hemomancer.js';
import { talentGives } from './talents.js';
import { graceSaves } from './faith.js';

// Every hit on the player goes through here: HP, invulnerability frames, feedback, death.
// (Split authority, Phase 3/4: each player's own client runs the "did something hit me" checks that call this.)
export function hurtPlayer(dmg, inv, shake, label = null, sfx = true, shakeMode = 'set') {
  if (unreachable()) return; // high above it all (player/flight.js)
  if (player.godMode) return; // debug key K (player/cheats.js)
  // Network guest: my own client decided I was hit; tell the host (it owns my HP) and show the feedback now.
  if (NET.role === 'guest' && curSlot === localSlot) {
    player.inv = inv;
    NET.conn.send({ k: 'hit', dmg, inv }, 'host');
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
  player.hp = Math.max(0, player.hp - reduceIncoming(dmg));
  struck();
  player.inv = inv;
  if (shakeMode === 'atLeast') shakeAtLeast(shake);
  else setShake(shake);
  if (label) toast(label);
  if (sfx) gameSfx('hurt');
  if (player.hp <= 0 && !graceSaves()) {
    state.dead = true;
    endScreen();
  }
}
// Whoever is hit falls off their mount, and can't get back on for a while.
export function struck() {
  fought();
  if (player.mount) dismount(true);
}
// What is left of a hit after guard, banner, defense and the mage's shield (which it uses up).
export function reduceIncoming(d) {
  d = trialDefense(d);
  if (eclipseActive()) d *= 0.7;
  if (player.guardUntil > state.time) d *= 0.78;
  if (player.bannerUntil > state.time) d *= 0.8;
  d = (d * 100) / (100 + Math.max(0, statTotals().defense) * 2);
  d *= 1 - Math.min(0.4, talentGives('taken') / 100);
  if (player.hp < player.max * 0.35) d *= 1 - Math.min(0.3, talentGives('lowTaken') / 100);
  if (player.barrier > 0 && player.barrierUntil > state.time) {
    const absorbed = Math.min(player.barrier, d);
    player.barrier -= absorbed;
    d -= absorbed;
  }
  return applyShell(player, d);
}
