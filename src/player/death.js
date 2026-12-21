// Going down, revive, respawn, team wipe, resetting the world.
import { crossings, palaceDoor } from '../world/states.js';
import {atCourt,ruby,audience} from '../world/bloodCourt.js';
import {citadel} from '../world/citadel.js';
import { archiveDoor, inArchive } from '../world/archive.js';
import { wayhouses } from '../world/wayhouses.js';
import { denAt } from '../world/aerie.js';
import { closeEnough } from '../combat/altitude.js';
import { setSupport } from '../world/elevation.js';
import { port } from '../world/tide.js';
import { clearControls } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME } from '../core/constants.js';
import { burst, emit, setShake, toast, uiChanged } from '../core/events.js';
import { alivePlayers, everyoneDown } from '../core/party.js';
import {
  asPlayer,
  curSlot,
  enemyShots,
  frostNovaFx,
  localSlot,
  minions,
  player,
  projectiles,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { ritual } from '../encounters/ritual.js';
import { cows, enemies, respawnPoint } from '../world/map.js';
import { groundY } from '../world/layers.js';
import { waypoints } from '../world/waypoints.js';
import { collides } from '../world/collision.js';
import { progress } from './progress.js';
import { pocketAt, DUNGEON_GATE, MAW_GATE } from '../core/constants.js';
import { belfryGate } from '../world/relief.js';
import { warrenGate } from '../world/warren.js';
import { hatch } from '../world/works.js';

// A player's death sequence finished. Team wipe (nobody alive): the world resets and everyone respawns.
// Otherwise (a downed co-op player whose time ran out) only this player respawns.
import { resetCrimson } from './abilities/hemomancer.js';
import { endField } from './ultimates.js';
export function respawnPlayer() {
  if (!state.dead) return;
  if (!everyoneDown()) {
    resetPlayerAtSpawn();
    return;
  }
  resetWorldAfterWipe();
  const me = curSlot;
  resetPlayerAtSpawn();
  for (const s of slots) if (s !== me && s.sim.dead) asPlayer(s, resetPlayerAtSpawn);
}
function resetWorldAfterWipe() {
  for (const f of fights()) f.reset();
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.kind === 'dogmonkey' || (fightOf(e) && !e.wild)) {
      enemies.splice(i, 1);
      continue;
    }
    if (e.hp > 0 && !e.practice) {
      e.ai.state = 'idle';
      e.ai.returnX = null;
      e.ai.returnY = null;
      e.hit = 0;
    }
  }
  for (const c of cows)
    if (c.hp > 0) {
      c.ai.state = 'neutral';
      c.ai.returnX = null;
      c.ai.returnY = null;
      c.roamTimer = 0;
    }
  if (ritual.state !== 'defeated') state.dogmonkeyWaveIn = 12;
  for (const a of [projectiles, enemyShots, frostNovaFx, stormZones, minions]) a.length = 0;
}
// Share the same entrance and faction rules for deaths and campaign checkpoints.
export function returnStone() {
  const p = progress(),
    side = p.war?.side,
    from = pocketAt(player.x, player.y);
  if(!from&&player.y<60000&&p.bloodHome&&p.bosses.includes('hemon')&&!audience())return {...ruby(0,295),name:'The Blood Court'};
  const gate = {
    highcourt:palaceDoor('sun'), mooncourt:palaceDoor('moon'),
    isle:crossings.find(c=>c.side===(side||p.arrival||'sun')&&c.zone==='isle'),
    weir:crossings.find(c=>c.side===(side||p.arrival||'sun')&&c.zone==='weir'),
    tide: port,
    rift: port,
    verdant: DUNGEON_GATE,
    beacon: wayhouses.beacon.gate,
    briar: wayhouses.briar.gate,
    belfry: belfryGate,
    warren: warrenGate,
    mine: hatch,
    aerie: denAt(player.x, player.y)?.gate,
    maw: MAW_GATE,
  }[from];
  const pos = gate || { x: player.x, y: groundY(player.y) };
  const eligible = waypoints.filter(
    (w) =>
      (p.waypoints.includes(w.id) || w.id === 'hold-' + side) &&
      (!side || !w.id.startsWith('hold-') || w.id === 'hold-' + side) &&
      !collides(w.x, w.y, player.r),
  );
  const distance = (w) => Math.hypot(w.x - pos.x, w.y - pos.y);
  return eligible.sort((a, b) => distance(a) - distance(b))[0] || respawnPoint;
}
function clearFall() {
  curSlot.lastHits = [];
  curSlot.blockedCast = null;
  player.parryUntil = player.riposteUntil = player.ambushRest = 0;
}
function resetPlayerAtSpawn() {
  clearFall();
  resetCrimson();
  endField();
  if (curSlot.remote) player.tp = (player.tp || 0) + 1; // tells a network guest to accept this teleport
  state.downed = false;
  state.downedAge = 0;
  state.reviveProgress = 0;
  clearControls();
  state.dead = false;
  state.deathSequence = false;
  state.deathAge = 0;
  delete player.bloodDaze;
  const home = atCourt(player)
    ? { x: citadel.x, y: citadel.y + 74, name: 'Blackwake Hold' }
    : inArchive(player) ? { ...archiveDoor, y: archiveDoor.y + 74, name: 'Salt Cathedral' } : returnStone();
  player.x = home.x;
  player.y = home.y;
  setSupport(player);
  player.flying = false;
  player.jumpT = player.flipAt = player.landT = 0;
  player.fallLocked = false;
  player.fallT = player.edgeT = player.holdFly = player.airVX = player.airVY = player.bank = 0;
  player.landing = null;
  player.holdFly = 0;
  player.hp = player.max;
  player.energy = 100;
  player.inv = 3;
  player.dash = 0;
  player.dashCd = 0;
  player.emberRegenBuff = 0;
  player.guardUntil = 0;
  player.bannerUntil = 0;
  player.stealthUntil = 0;
  player.frenzyUntil = 0;
  player.barrier = 0;
  player.opener = false;
  player.leechUntil = 0;
  player.swordSwing = 0;
  if (player.classId === 'shadowstalker') {
    player.edges = player.edgeUntil = player.stealthUntil = player.smokeRush = 0;
    player.opener = false;
  }
  if (player.classId === 'warrior') player.combo = player.comboUntil = 0;
  player.bladeDrill = 0;
  player.bladeTick = 0;
  player.walkBlend = 0;
  state.skillCooldowns.fill(0);
  setShake(0);
  state.rockHop = 0;
  state.talentsPaused = false;
  state.shopOpen = false;
  state.shopSide = null;
  player.alt = 0;
  if (curSlot === localSlot) followPlayer();
  emit({ type: 'respawn' });
  toast('REBORN · ' + (home.name || 'Emberwatch').toUpperCase() + ' · PROGRESS KEPT');
  uiChanged('skills');
}
export function updateDowned(dt) {
  state.downedAge += dt;
  const helper = alivePlayers().some((s) => !s.avatar.alt && closeEnough(s.avatar, player, REVIVE_RANGE));
  state.reviveProgress = helper ? state.reviveProgress + dt : Math.max(0, state.reviveProgress - dt);
  if (state.reviveProgress >= REVIVE_TIME) {
    state.dead = false;
    state.downed = false;
    state.deathSequence = false;
    state.deathAge = 0;
    state.reviveProgress = 0;
    clearFall();
    player.hp = Math.round(player.max * 0.3);
    player.inv = 2;
    toast('REVIVED');
    burst(player.x, player.y, '#8bffbd', 18);
    return;
  }
  if (state.downedAge >= DOWNED_DURATION) resetPlayerAtSpawn();
}
export function endScreen() {
  if (state.deathSequence) return;
  curSlot.recap = {
    at: state.time,
    hits: (curSlot.lastHits || []).map(h => ({ ...h })),
    home: atCourt(player)?'Blackwake Hold':inArchive(player) ? 'Salt Cathedral' : returnStone().name || 'Emberwatch',
    cast: state.time - curSlot.blockedCast?.at < 6 ? curSlot.blockedCast.reason : null,
  };
  state.deathSequence = true;
  state.dead = true;
  player.hp = 0;
  player.jumpT = player.flipAt = player.landT = 0;
  player.dash = 0;
  clearControls();
  state.deathAge = 0;
  setShake(10);
  // Co-op: while a teammate is alive you are only down and can be revived.
  if (!player.fallT && alivePlayers().length > 0) {
    state.downed = true;
    state.downedAge = 0;
    state.reviveProgress = 0;
    toast('YOU ARE DOWN · A TEAMMATE CAN REVIVE YOU');
    return;
  }
  emit({ type: 'death' });
}
