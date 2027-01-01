// Going down, revive, respawn, team wipe, resetting the world.
import { aboard, checkpoint, districtStart, helix } from '../world/helix.js';
import { crossings, palaceDoor } from '../world/states.js';
import { atCourt, ruby, audience } from '../world/bloodCourt.js';
import { citadel } from '../world/citadel.js';
import { archiveDoor, inArchive } from '../world/archive.js';
import { wayhouses } from '../world/wayhouses.js';
import { denAt } from '../world/bellCaves.js';
import { closeEnough } from '../combat/altitude.js';
import { port } from '../world/tide.js';
import { clearControls } from '../core/actions.js';
import { DOWNED_DURATION, REVIVE_RANGE, REVIVE_TIME, SKY, pocketAt, DUNGEON_GATE, MAW_GATE } from '../core/constants.js';
import { burst, emit, reporting, setShake, toast, uiChanged } from '../core/events.js';
import { alivePlayers, everyoneDown } from '../core/party.js';
import {
  asPlayer,
  curSlot,
  enemyShots,
  frostNovaFx,
  minions,
  player,
  projectiles,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { cows, enemies, respawnPoint } from '../world/map.js';
import { groundY } from '../world/layers.js';
import { waypoints, homePoint } from '../world/waypoints.js';
import { collides } from '../world/collision.js';
import { putHome } from '../enemies/mobs.js';
import { endBuffs } from './buffs.js';
import { protect } from './damage.js';
import { dismount } from './mounts.js';
import { progress } from './progress.js';
import { belfryGate } from '../world/relief.js';
import { warrenGate } from '../world/warren.js';
import { hatch } from '../world/works.js';
import { resetCrimson } from './abilities/hemomancer.js';
import { endField } from './ultimates.js';
import { teleportTo } from './teleport.js';

// A player's death sequence finished. Team wipe (nobody alive): the world resets and everyone respawns.
// Otherwise (a downed co-op player whose time ran out) only this player respawns.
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
  for (const f of fights()) reporting(f, null, () => f.reset());
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const fight = fightOf(e);
    if (e.kind === 'dogmonkey' || (fight && !fight.keepsMobs && !e.survivesWipe)) {
      enemies.splice(i, 1);
      continue;
    }
    if (!(e.hp > 0) || e.practice) continue;
    if (!fight && e.ai.state !== 'idle') putHome(e);
    Object.assign(e.ai, { state: 'idle', returnX: null, returnY: null });
    e.hit = 0;
  }
  for (const c of cows)
    if (c.hp > 0) {
      c.ai.state = 'neutral';
      c.ai.returnX = null;
      c.ai.returnY = null;
      c.roamTimer = 0;
    }
  for (const a of [projectiles, enemyShots, frostNovaFx, stormZones, minions]) a.length = 0;
}
// The door of the place beside the map that the current player is in: distances out in the world count from there.
function doorOf(pocket) {
  const { war, arrival } = progress(),
    bank = (zone) => crossings.find((c) => c.side === (war?.side || arrival || 'sun') && c.zone === zone);
  return {
    highcourt: palaceDoor('sun'),
    mooncourt: palaceDoor('moon'),
    isle: bank('isle'),
    weir: bank('weir'),
    tide: port,
    rift: port,
    corsair: port,
    verdant: DUNGEON_GATE,
    beacon: wayhouses.beacon.gate,
    briar: wayhouses.briar.gate,
    belfry: belfryGate,
    warren: warrenGate,
    mine: hatch,
    aerie: denAt(player.x, player.y)?.gate,
    maw: MAW_GATE,
    hemon: citadel,
    archive: archiveDoor,
  }[pocket];
}
// May the current player wake at this waystone? One they know or their own hold, never the other side's, nor a blocked one.
export function mayWake(w) {
  const { waypoints: known, war } = progress(),
    hold = 'hold-' + war?.side;
  return (
    (known.includes(w.id) || w.id === hold) &&
    (!war?.side || !w.id.startsWith('hold-') || w.id === hold) &&
    !collides(w.x, w.y, player.r)
  );
}
export function nearestStone(from = player) {
  const at = doorOf(pocketAt(from.x, from.y)) || { x: from.x, y: groundY(from.y) };
  const distance = (w) => Math.hypot(w.x - at.x, w.y - groundY(at.y));
  const best = waypoints.filter(mayWake).sort((a, b) => distance(a) - distance(b))[0];
  // A new camp competes with nearby stones on the surface only. Keep special entrances and voyages intact.
  if (from === player && !player.voyage && !player.boarding && from.y < SKY && !pocketAt(from.x, from.y)) {
    const camp = homePoint();
    if (camp && (!best || distance(camp) < distance(best))) return camp;
  }
  return best;
}
// Where the current player wakes after a death.
export function returnStone() {
  if (aboard(player)) return { ...(helix.mode === 'district' ? districtStart() : checkpoint()), name: 'Helix Engine' };
  const p = progress();
  if (atCourt(player)) return { x: citadel.x, y: citadel.y + 74, name: 'Blackwake Hold' };
  if (inArchive(player)) return { ...archiveDoor, y: archiveDoor.y + 74, name: 'Salt Cathedral' };
  const outside = !pocketAt(player.x, player.y) && player.y < SKY;
  if (outside && p.bloodHome && p.bosses.includes('hemon') && !audience()) return { ...ruby(0, 295), name: 'The Blood Court' };
  return nearestStone() || respawnPoint;
}
// What the last fight left behind for the recap of the next death, and the stances that belonged to it.
function clearCombatNotes() {
  curSlot.lastHits = [];
  player.embers = player.chainUntil = player.rushUntil = 0;
  player.rushSpent = null;
  curSlot.blockedCast = null;
  player.parryUntil = player.riposteUntil = player.ambushRest = 0;
}
function resetPlayerAtSpawn() {
  clearCombatNotes();
  resetCrimson();
  endField();
  state.downed = false;
  state.downedAge = 0;
  state.reviveProgress = 0;
  state.dead = false;
  state.deathSequence = false;
  state.deathAge = 0;
  const home = returnStone();
  teleportTo(home.x, home.y);
  player.hp = player.max;
  player.energy = 100;
  player.dashCd = player.walkBlend = 0;
  endBuffs(player);
  curSlot.drawnArrow = curSlot.minionFocus = null;
  protect(3);
  state.skillCooldowns.fill(0);
  setShake(0);
  state.rockHop = 0;
  state.talentsPaused = false;
  state.shopOpen = false;
  state.shopSide = null;
  emit({ type: 'respawn' });
  toast('REBORN · ' + (home.name || 'Emberwatch').toUpperCase() + ' · PROGRESS KEPT');
  uiChanged('skills');
}
// Nobody is left who could help: the ordinary end of a whole party follows (core/update.js).
export function endDowned() {
  state.downed = false;
  state.deathAge = 0;
  emit({ type: 'death' });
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
    clearCombatNotes();
    player.hp = Math.round(player.max * 0.3);
    protect(2);
    toast('REVIVED');
    burst(player.x, player.y, '#8bffbd', 18);
    return;
  }
  if (state.downedAge >= DOWNED_DURATION) resetPlayerAtSpawn();
}
export function endScreen() {
  curSlot.patrol = null;
  if (state.deathSequence) return;
  dismount();
  curSlot.recap = {
    at: state.time,
    hits: (curSlot.lastHits || []).map((h) => ({ ...h })),
    home: returnStone().name || 'Emberwatch',
    cast: state.time - curSlot.blockedCast?.at < 6 ? curSlot.blockedCast.reason : null,
  };
  // One cry on the lethal blow, even if a co-op revive follows. The later team wipe must not repeat it.
  // A plunge already voiced the scream at the lip, including on the guest's predicted fall.
  if (!player.fallT) emit({ type: 'deathCry', to: [curSlot.id], body: player.bodyId });
  state.deathSequence = true;
  state.dead = true;
  player.hp = 0;
  player.jumpT = player.flipAt = player.landT = 0;
  player.dash = 0;
  clearControls();
  state.deathAge = 0;
  setShake(10);
  for (const f of fights()) if (f.fallen && f.busy() && f.joins(curSlot)) reporting(f, null, f.fallen);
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
