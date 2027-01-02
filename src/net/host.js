// Host: receiving guests, building and sending snapshots.
import { kestrel } from '../world/kestrel.js';
import { hasPatrolCompanion } from '../player/patrolCombat.js';
import { wet } from '../world/soundings.js';
import { swimFromBank } from '../encounters/tide.js';
import { aboard, flightWindow, helixWall, inAudience } from '../world/helix.js';
import { confirmPulse } from '../enemies/auras.js';
import { charging } from '../player/onslaught.js';
import { wingSigil } from '../player/appearance.js';
import { openingAt } from '../world/caves.js';
import { inChasm, onRopeBridge } from '../world/chasms.js';
import { fragileGap } from '../world/faults.js';
import { upper } from '../world/spans.js';
import { FALL_TIME, JUMP_TIME, LAND_TIME, MAX_JUMP_TIME, launchJump, canFlip } from '../world/air.js';
import { writeDay } from '../world/day.js';
import { sendSnowstorm } from '../world/snowstorm.js';
import { hostHall } from './seat.js';
import { enterVisitor, flushVisitors, guestRoster, saveVisitor } from '../save/visitors.js';
import { sendChest } from '../world/coffers.js';
import { blockAt, sendWorks } from '../world/earthworks.js';
import { sceneryRevision, sceneryData } from '../world/breakables.js';
import { debugOn, dlog } from '../debug/console.js';
import { writeMagic } from '../player/abilities/hemomancer.js';
import { guestMay, queueAction } from '../core/actions.js';
import { openLip } from '../world/brinks.js';
import { OVERWORLD_WIDTH, pocketAt, world } from '../core/constants.js';
import { emit, eventVisibleTo } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { clamp } from '../core/math.js';
import { choosingHero } from '../core/party.js';
import { worldSeed } from '../core/seed.js';
import { NET, PARTY_LIMIT, freeFlight, toldOf } from '../core/session.js';
import { PLAYER_COLORS, addPlayer, asPlayer, player, slotById, slots, state } from '../core/state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { worldRevision } from './joinSeed.js';
import { HAZARD_LISTS, ONCE, OWN_AVATAR_SKIP, THINGS, pruneEnc, pruneEnt } from './replication.js';
import { DeltaEncoder, ListEncoder, compact, recordGuestMotion } from './sync.js';
import { settleBlow, takeBlow } from '../player/damage.js';
import { endScreen } from '../player/death.js';
import { chooseOrigin } from '../player/origins.js';
import { rejectLocked } from '../player/training.js';
import { freeColor } from '../ui/lobby.js';
import { chestOpened, chests } from '../world/chests.js';
import { freeSpot, tryMove } from '../world/collision.js';
import { drumAt } from '../world/disputes.js';
import { isTrial, ledgeAt, setSupport } from '../world/elevation.js';
import { clampY, groundY, layerOf } from '../world/layers.js';
import { cows, enemies } from '../world/map.js';

// Every snapshot has a number (n) and carries only what changed since the one before; guests answer with the last number they
// got (ak). If one is missing, or no answer comes, the guest gets everything anew (full): nobody stays out of step for long.
const STALLED = 2500; // ms without an answer: stop sending, and try a full snapshot now and then
const wrongPeers = new Map();

// ---- Host side ----
// Everything anew with the next snapshot.
function resync(slot) {
  const now = performance.now();
  Object.assign(slot, {
    enc: new DeltaEncoder(),
    bagList: new ListEncoder(),
    siteList: new ListEncoder(),
    known: new Set(),
    sentEnts: new Set(),
    privDirty: true,
    full: true,
    resyncAt: now,
    ackedAt: now,
  });
}
function seat(slot, from, key) {
  Object.assign(slot, { remote: true, peer: from, key, seq: 0, acked: 0, tpWrongAt: 0 });
  Object.assign(slot.live, { holdAttack: false, forwardAttack: false, aimWorld: null });
  resync(slot);
  NET.peers.set(from, slot);
  const heroes = slot.avatar.originLocked ? [] : guestRoster(slot);
  NET.conn.send({ k: 'welcome', id: slot.id, heroes }, from);
}
// Somebody whom we know, with a new connection.
function welcomeBack(slot, from, key) {
  if (NET.peers.get(slot.peer) === slot) NET.peers.delete(slot.peer);
  else {
    NET.away.delete(key);
    slots.push(slot);
    slot.color = PLAYER_COLORS[freeColor(PLAYER_COLORS.indexOf(slot.color), slot)];
    emit({ type: 'toast', text: `${slot.name.toUpperCase()} IS BACK`, pid: 0 });
  }
  slot.actions.length = 0;
  slot.boxKey = slot.townKey = null;
  Object.assign(slot.sim, { talentsPaused: false, shopOpen: false, shopSide: null }); // windows of a page that may have been reloaded
  slot.avatar.tp = (slot.avatar.tp || 0) + 1; // go to where the host has you
  seat(slot, from, key);
}
// A guest can round a corner in the ticks between two network updates. Replay the
// short path, using the last accepted support, before committing ANY of the move.
// A surface ID is a consistency check only. Never adopt an elevation sent by a guest.
function validSupport(a, d, mayFly) {
  if (inAudience(a)) return d.x === a.x && d.y === a.y && !d.al && !d.fl;
  if (aboard(d)) {
    if (helixWall(d.x, d.y, a.r)) return false;
    if (d.al || d.fl) return mayFly && d.al <= 0.3 && (flightWindow() || (!d.fl && d.al <= a.alt));
    return true;
  }
  if ((d.al || d.fl) && (!mayFly || pocketAt(d.x, d.y))) return false;
  if (!(d.al || d.fl || d.ft) && blockAt(d.x, d.y, a.r)) return false;
  // A continuous hillside has a single floor. Skybreak alone allows stacked surfaces.
  if (!isTrial(a.x, a.y, 2) && !isTrial(d.x, d.y, 2) && !(upper(a.surfaceId) || upper(d.sid))) {
    if (d.sid) return false;
    if (pocketAt(a.x, a.y) === 'isle') {
      const jump = d.jt > 0 || a.jumpT > 0;
      if (jump && !a.jumpT) a.drumLaunch = !!drumAt(a.x, a.y);
      return !tryMove({ x: a.x, y: a.y, r: a.r, z: a.z, jumpT: jump ? 1 : 0 }, d.x, d.y);
    }
    // Walking up a tower is impossible even if its crown is within blink range.
    if (ledgeAt(a.x, a.y) !== ledgeAt(d.x, d.y)) return mayFly && (a.alt > 0 || d.al > 0 || !!d.fl);
    return true;
  }
  if (d.al || d.fl || (d.via && (!Array.isArray(d.via) || d.via.length > 12))) return false;
  const probe = { x: a.x, y: a.y, r: a.r, z: a.z, surfaceId: a.surfaceId };
  let travel = 0;
  function advance(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const length = Math.hypot(x - probe.x, y - probe.y);
    travel += length;
    if (travel > 520) return false;
    if (!tryMove(probe, x, y)) return true;
    // Ordinary movement resolves X then Y in a tick. Recover that legal turn
    // around a corner, without allowing longer displacement abilities to bend.
    return length <= 14 && !tryMove(probe, x, probe.y) && !tryMove(probe, x, y);
  }
  if (d.via) for (const p of d.via) if (!Array.isArray(p) || !advance(p[0], p[1])) return false;
  if (!advance(d.x, d.y) || (d.sid || '') !== (probe.surfaceId || '')) return false;
  return true;
}
// Check the accepted position, not just the guest's damage label. A bridge may
// have repaired itself between the start of a fall and the first packet to arrive.
function acceptedFallTime(a, ft) {
  if (a.alt || !Number.isFinite(ft) || ft <= 0) return 0;
  const elapsed = Math.min(ft, FALL_TIME);
  if (openingAt(a.x, a.y)) return 0; // the host runs safe descents, never the guest's fall clock
  if (inChasm(a.x, a.y) || openLip(a.x, a.y) || (a.fallT && pocketAt(a.x, a.y))) return elapsed;
  if (!onRopeBridge(a.x, a.y)) return 0;
  if (a.fallT || fragileGap(a.x, a.y, state.time)) return elapsed;
  const start = state.time - elapsed;
  return fragileGap(a.x, a.y, start) || fragileGap(a.x, a.y, start - 0.5) ? elapsed : 0;
}
// ---- What guests send: one function for each kind of message d, from the guest in slot s ----
// Where a guest says it stands. Its own machine moves it. The host checks that the step was possible and has the last word:
// a changed `tp` calls the guest back to where the host has it.
function guestState(s, d) {
  const a = s.avatar,
    now = performance.now(),
    follows = d.tp === (a.tp || 0);
  if (d.ak > s.acked && d.ak <= s.seq) {
    s.acked = d.ak;
    s.ackedAt = now;
  }
  if (choosingHero(s)) return; // keep snapshots flowing to the picker without moving a placeholder
  // The guest should have followed the last teleport long ago: it doesn't know of it.
  if (follows) s.tpWrongAt = 0;
  else if (!s.tpWrongAt) s.tpWrongAt = now;
  else if (now - s.tpWrongAt > 3000) {
    s.tpWrongAt = now;
    resync(s);
  }
  const busy = s.sim.talentsPaused || s.sim.shopOpen;
  s.live.holdAttack = !busy && !!d.hold;
  s.live.forwardAttack = s.live.holdAttack && d.forward === true;
  s.live.aimWorld = pointOf(d.aim);
  if (a.unravelAt) return; // Only a host teleport can release the victim.
  if (a.voyage) {
    s.helmKeys = follows && !busy && Number.isInteger(d.helm) && d.helm >= 0 && d.helm < 128 ? d.helm : 0;
    return;
  }
  // Guests send directions, never a ledge or a height. Preserve a tap between host ticks.
  if (a.dive || a.rising) {
    const k = follows && !busy && Number.isInteger(d.climb) && d.climb >= 0 && d.climb < 32 && (d.climb & 3) !== 3 ? d.climb : 1;
    s.sectionKeys = k | (s.sectionKeys & 16);
    return;
  }
  // While a charge is in flight the host advances it, then confirms the endpoint via tp.
  if (a.cable || a.shaftUntil || charging(a) || !follows || !pointOf(d)) return;
  // Sanity check (catches bugs, not cheaters): ignore jumps no legal move could make (Riftstep + dash + walking).
  // Flying up into the sky and falling back down keeps the place on the map (player/flight.js).
  const mayFly = s.progress.skyborne || freeFlight;
  if (
    Math.hypot(d.x - a.x, groundY(d.y) - groundY(a.y)) > 520 ||
    (layerOf(d.y) !== layerOf(a.y) && (!mayFly || layerOf(d.y) === 'deep'))
  ) {
    NET.rejected = (NET.rejected || 0) + 1;
    a.tp = (a.tp || 0) + 1;
    return;
  }
  if (s.sim.dead || busy) return;
  if (
    pocketAt(d.x, d.y) !== pocketAt(a.x, a.y) ||
    (d.x > OVERWORLD_WIDTH && !pocketAt(d.x, d.y)) ||
    !validSupport(a, d, mayFly)
  ) {
    a.tp = (a.tp || 0) + 1;
    return;
  }
  takePose(s, d);
  if (d.splash && mayFly && !a.alt && !a.flying && !a.fallT && layerOf(a.y) === 'ground' && wet(a.x, a.y))
    asPlayer(s, () => swimFromBank({ x: a.x, y: a.y }, null));
  if (!s.sim.dead) recordGuestMotion(a, now, 1000 / NET.SEND_HZ);
}
const pointOf = (p) => (p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null);
function takePose(s, d) {
  const a = s.avatar;
  if (d.jt > 0 && !a.jumpT) launchJump(a);
  a.x = clamp(d.x, a.r, world.w - a.r);
  a.y = clampY(d.y, a.r);
  // Height follows the accepted, clamped coordinates. Never trust a claimed Z.
  setSupport(a, d.sid);
  a.alt = clamp(+d.al || 0, 0, 1);
  a.flying = !!d.fl;
  a.fallT = acceptedFallTime(a, d.ft);
  // State repeats until the host confirms death. A delayed hit event must not
  // strand the guest at the bottom of a pit or damage the next life.
  if (a.fallT >= FALL_TIME) {
    asPlayer(s, () => {
      takeBlow(player.hp, 'Fell into the abyss', true);
      endScreen();
    });
    return;
  }
  const hangTime = Number.isFinite(a.jumpZ) ? MAX_JUMP_TIME : JUMP_TIME;
  a.jumpT = a.alt || a.fallT ? 0 : clamp(+d.jt || 0, 0, hangTime);
  if (!a.jumpT) delete a.jumpZ;
  a.flipDir = d.jdir === -1 ? -1 : 1;
  a.flipAt = canFlip(a) && a.jumpT ? clamp(+d.jf || 0, 0, Math.min(a.jumpT, 0.31)) : 0;
  a.landT = clamp(+d.jl || 0, 0, LAND_TIME);
  if (a.dash) a.dash = clamp(+d.ds || 0, 0, a.dash);
  a.bank = clamp(+d.bank || 0, -1, 1);
  a.face = +d.face || 0;
  a.walkCycle = +d.wc || 0;
  a.walkBlend = +d.wb || 0;
  s.sim.rockHop = +d.rh || 0;
}
function guestActs(s, d) {
  if (!d.a || !guestMay(d.a.type)) return;
  if (choosingHero(s) && d.a.type !== 'character') return;
  const a = { ...d.a };
  if (a.type === 'character' && s.visitor) return enterVisitor(s, a);
  a.moved = pointOf(a.moved);
  // Reject before changing the guest's aim or accepting the next movement
  // sample. Ship commands use their own slots, remapped by queueAction.
  if (!s.avatar.voyage && (a.type === 'cast' || a.type === 'ultimate') && asPlayer(s, () => rejectLocked(a))) return;
  if (pointOf(a.aim)) s.live.aimWorld = pointOf(a.aim);
  queueAction(a, s);
}
// The guest decided it was hit by a bullet or a telegraph; the host owns the HP number, and knows who is protected.
function guestHit(s, d) {
  if (choosingHero(s)) return;
  asPlayer(s, () => {
    const fall = !!d.fall;
    if (player.shaftUntil || (fall && !(player.fallT >= 0.7))) return;
    if (state.dead || (player.godMode && !fall)) return; // godMode: debug key K
    if (!fall && player.safeUntil > state.time + 0.05) return;
    if (d.daze > 0 && pocketAt(player.x, player.y) === 'hemon') {
      player.bloodDaze = state.time + clamp(+d.daze, 0, 0.65);
      player.dash = 0;
    }
    settleBlow(clamp(+d.dmg || 0, 0, 20000), d.label, fall, () => {
      player.inv = Math.max(player.inv, clamp(+d.inv || 0, 0, 3));
    });
  });
}
const FROM_GUESTS = {
  __proto__: null,
  state: guestState,
  act: guestActs,
  hit: guestHit,
  resync(s) {
    if (performance.now() - s.resyncAt > 800) resync(s);
  },
  profile(s, d) {
    s.name = String(d.name || s.name).slice(0, 16);
    s.color = PLAYER_COLORS[freeColor(d.color, s)];
  },
  aura(s, d) {
    if (choosingHero(s)) return;
    asPlayer(s, () => confirmPulse(d.hid));
  },
};
function sendSeed(to) {
  NET.conn.send({ k: 'seed', hall: hostHall(), seed: worldSeed, revision: worldRevision() }, to);
}
// Somebody introduces themselves: with the same game and the same world, they get a seat, or their old one.
function greet(d, from) {
  if (d.revision !== worldRevision()) return NET.conn.send({ k: 'version' }, from);
  if (d.seed !== worldSeed) return sendSeed(from);
  if (NET.peers.has(from)) return;
  const key = typeof d.key === 'string' && d.key ? d.key : null,
    known = key && ([...NET.peers.values()].find((o) => o.key === key) || NET.away.get(key));
  if (known && (slots.includes(known) || slots.length < PARTY_LIMIT)) return welcomeBack(known, from, key);
  if (slots.length >= PARTY_LIMIT) return NET.conn.send({ k: 'full' }, from);
  const slot = addPlayer(String(d.name || 'Player').slice(0, 16));
  asPlayer(slot, () => {
    chooseOrigin(d.classId, d.raceId, false, d.bodyId, d.styleCode);
    Object.assign(player, freeSpot(player.x, player.y, player.r));
    setSupport(player);
  });
  slot.color = PLAYER_COLORS[freeColor(d.color, slot)];
  slot.avatar.tp = 0;
  if (typeof d.visitor === 'string' && /^[0-9a-f]{24}$/.test(d.visitor)) slot.visitor = d.visitor;
  seat(slot, from, key);
  emit({ type: 'toast', text: `${slot.name.toUpperCase()} JOINED THE PARTY`, pid: 0 });
}
export function netHostReceive(d, from) {
  if (!d || typeof d !== 'object') return;
  if (d.k === 'join') return sendSeed(from);
  if (d.k === 'hello') return greet(d, from);
  const s = NET.peers.get(from);
  if (s) return FROM_GUESTS[d.k]?.(s, d);
  // Somebody who thinks to be in the game, but isn't: ask for a proper introduction.
  const now = performance.now();
  if (d.k !== 'state' || now - (wrongPeers.get(from) || 0) <= 1000) return;
  wrongPeers.set(from, now);
  NET.conn.send({ k: 'who' }, from);
}
// After our own connection came back: who is still there?
export function netHostReturned(peers) {
  const here = new Set(peers.map((p) => p.id));
  for (const id of [...NET.peers.keys()]) if (!here.has(id)) netHostPeerLeft(id);
  for (const s of NET.peers.values()) resync(s);
  // Somebody came back before us and asked a host who was not there. The seed makes them introduce themselves again.
  for (const p of peers) if (!NET.peers.has(p.id)) sendSeed(p.id);
}
export function netHostPeerLeft(peer) {
  wrongPeers.delete(peer);
  const s = NET.peers.get(peer);
  if (!s) return;
  saveVisitor(s);
  NET.peers.delete(peer);
  slots.splice(slots.indexOf(s), 1);
  // The other guests discard this actor. Release its history now, including Hemomancer state, so a return sends it all.
  for (const o of NET.peers.values()) for (const k of ['a', 's', 'm', 'blood']) o.enc.forget(k + s.id);
  if (s.key) {
    // Retain the hero for reconnects, release the old receiver's bulky snapshot caches.
    resync(s);
    NET.away.set(s.key, s);
    if (NET.away.size > 32) NET.away.delete(NET.away.keys().next().value);
  }
  emit({ type: 'toast', text: `${s.name.toUpperCase()} LOST THE CONNECTION OR LEFT`, pid: 0 });
}

// Which creatures each guest gets: those near them, and all of a fight that everybody must see. One pass over the world for
// all receivers together.
function visibleLists(peers) {
  const views = new Map();
  for (const s of peers) views.set(s, { e: [], c: [] });
  const collect = (list, key) => {
    for (const e of list) {
      if (!(e.hp > 0)) continue;
      const all = fightOf(e)?.everywhere,
        global = typeof all === 'function' ? all(e) : all;
      for (const [s, view] of views) if (global || toldOf(e, s.avatar)) view[key].push(e);
    }
  };
  collect(enemies, 'e');
  collect(cows, 'c');
  return views;
}
// What changed about the things of one kind since the last snapshot, and the numbers of all that are there now. The prepared
// fields are shared by all receivers of this round; what each of them has got already stays with their connection.
function packThings(g, list, skip, shared, now) {
  if (!list.length) return undefined;
  const ids = [],
    d = [];
  for (const o of list) {
    const eid = eidOf(o);
    ids.push(eid);
    now.add(eid);
    let record = shared.records.get(o);
    if (!record) shared.records.set(o, (record = pruneEnt(o, skip)));
    const patch = g.enc.diff('e' + eid, record, true);
    if (!patch) continue;
    patch.eid = eid;
    if (!g.sentEnts.has(eid)) for (const k of ONCE) if (o[k] !== undefined) patch[k] = compact(o[k]);
    d.push(patch);
  }
  return { ids, d: d.length ? d : undefined };
}
// One player, as guest g sees them.
function packPlayer(g, s) {
  const { enc } = g,
    own = s === g,
    p = { id: s.id },
    av = {};
  for (const k in s.avatar) {
    // Both clients sample the same surface. Sending its height every tick would
    // also cause the interpolated pose to briefly use the next snapshot's Z.
    if (k === 'z' || (own && OWN_AVATAR_SKIP.has(k))) continue;
    av[k] = compact(s.avatar[k]);
  }
  // Compact coordinates can round a foot onto the next stair or across a deck boundary.
  if (isTrial(s.avatar.x, s.avatar.y, 2)) {
    av.x = s.avatar.x;
    av.y = s.avatar.y;
  }
  // A remote viewer needs only three cosmetic flags, never the owner's quest log.
  if (!own) av.wingSigil = wingSigil(s.progress);
  if (s.avatar.classId === 'hemomancer') {
    const magic = writeMagic(s);
    if (!own && magic.stream?.scout) magic.stream = null;
    p.magic = enc.diff('blood' + s.id, compact(magic)) || undefined;
  }
  p.a = enc.diff('a' + s.id, av, true) || undefined;
  // A winged Charge confirms its endpoint with tp. Only that correction needs the
  // host's altitude. During normal flight the owner continues to predict it.
  if (own && s.chargeFlight && p.a?.tp === s.chargeFlight.tp && s.avatar.alt > 0) p.resumeAlt = s.chargeFlight.alt;
  p.s =
    enc.diff('s' + s.id, {
      dead: s.sim.dead,
      downed: s.sim.downed,
      downedAge: compact(s.sim.downedAge),
      reviveProgress: compact(s.sim.reviveProgress),
      deathAge: compact(s.sim.deathAge),
      deathSequence: s.sim.deathSequence,
      rockHop: own ? undefined : compact(s.sim.rockHop), // their own machine knows better
    }) || undefined;
  p.m = enc.diff('m' + s.id, { name: s.name, color: s.color }) || undefined;
  return p;
}
// The lantern scene is private. Keep the actor's live combat references off the wire.
function patrolView(p, pid) {
  if (!p) return null;
  const { job, step, help, started, assist, goal, lamps, until, parried, bannerUntil, marked, alarm, channel, caught } = p;
  const { x, y, z, surfaceId, r, hp, max, shell, shellEnd } = p.actor;
  return compact({
    job,
    step,
    help,
    started,
    assist,
    until,
    parried,
    bannerUntil,
    // Public minions omit owner-only lifetime and summoning source.
    companion: step === 2 && (job === 'ranger' || job === 'necromancer') && hasPatrolCompanion(job, pid),
    marked,
    alarm,
    channel,
    caught,
    actor: { x, y, z, surfaceId, r, hp, max, shell, shellEnd, patrol: true },
    goal: { x: goal.x, y: goal.y, z: goal.z, surfaceId: goal.surfaceId },
    lamps: lamps?.map(({ x, y, z, angle }) => ({ x, y, z, angle })),
  });
}
// The guest's own private data: inventory and skills only when they changed (ui events), the rest by diff.
function packOwn(g) {
  const { enc, sim } = g,
    mine = {
      nextLoot: state.nextLootItemId || 1,
      nextGear: state.expansionItemId || 0,
      testing: !!NET.testing,
      visitorState: g.visitorState || null,
      patrol: patrolView(g.patrol, g.id),
      recap: g.recap || null,
      sim: compact({
        selectedSkill: sim.selectedSkill,
        skillCooldowns: sim.skillCooldowns,
        talentsPaused: sim.talentsPaused,
        shopOpen: sim.shopOpen,
        shopSide: sim.shopSide,
        trial: sim.trial || null,
      }),
    };
  const slowly = g.full || g.privDirty || g.seq % 5 === 0;
  if (slowly) mine.breakdown = compact(g.breakdown || {});
  if (g.privDirty) Object.assign(mine, { skills: compact(g.skills), gear: compact(g.gear), loot: compact(g.lootState) });
  const out = enc.diff('me', mine) || {};
  // The quest log is as large as a save, and copying it cost more than all the rest here. Four times a second will do, and at
  // once when the guest's own panels are told to look again. Of it, too, only the chapters that changed go out.
  if (slowly) out.progress = enc.diff('progress', compact(g.progress), true) || undefined;
  // One potion drunk must not send a long bag again.
  if (g.privDirty) out.bag = g.bagList.packChanged(compact(g.bag));
  g.privDirty = false;
  return out;
}
// Bullets, projectiles and telegraphs: sent once when they appear, removal announced.
function packHazards(g, msg) {
  const live = new Set();
  msg.sp = [];
  msg.dp = [];
  for (const [tag, arr] of HAZARD_LISTS())
    for (const h of arr) {
      if (h.hid == null) continue;
      live.add(h.hid);
      if (g.known.has(h.hid)) continue;
      g.known.add(h.hid);
      msg.sp.push([tag, compact(h)]);
    }
  for (const hid of g.known)
    if (!live.has(hid)) {
      g.known.delete(hid);
      msg.dp.push(hid);
    }
}
function buildSnapshot(g, events, shared) {
  const { enc } = g,
    near = (o) => toldOf(o, g.avatar),
    msg = { k: 'snap', sun: writeDay(), t: +state.time.toFixed(3), st: state.started, rr: state.ritualRetryAt };
  const snow = sendSnowstorm(); // only while a snowstorm blows in the Pale Exile
  if (snow) msg.sw = snow;
  msg.pl = slots.map((s) => packPlayer(g, s));
  msg.me = packOwn(g);
  // The same world claims go to every guest.
  if (g.full || g.seq % 5 === 0) {
    shared.chests ??= chests.filter(chestOpened).map((c) => c.legacyId);
    const opened = enc.diff('chests', { ids: shared.chests });
    if (opened) msg.chests = opened.ids;
  }
  // Creatures, companions, zones, flashes and gold near the guest, as deltas.
  const now = new Set(),
    view = shared.visible.get(g);
  msg.o = {};
  for (const key in THINGS) {
    const { list, skip } = THINGS[key];
    // Gold and loot belong to one player; the others do not see it.
    const here = view[key] || list().filter((o) => near(o) && (key !== 'p' || o.pid === g.id));
    msg.o[key] = packThings(g, here, skip, shared, now);
  }
  for (const id of g.sentEnts) if (!now.has(id)) enc.forget('e' + id);
  g.sentEnts = now;
  // Resolve entity references only after packThings() has given the first receiver's creatures their numbers.
  shared.fights ??= fights()
    .filter((f) => f.state)
    .map((f) => [f.id, pruneEnc(f.state, f.syncSkip || [])]);
  for (const [id, record] of shared.fights) {
    const d = enc.diff('fight ' + id, record, true);
    if (d) (msg.enc ??= {})[id] = d;
  }
  packHazards(g, msg);
  const towerChanges = enc.diff('kestrel', kestrel);
  if (towerChanges) msg.kestrel = towerChanges;
  const works = sendWorks(g);
  if (works) msg.works = works;
  const chest = sendChest(g);
  if (chest !== undefined) msg.coffer = chest;
  if (g.full || g.sceneryRev !== sceneryRevision) {
    msg.sites = g.siteList.pack((shared.sites ??= sceneryData()));
    g.sceneryRev = sceneryRevision;
  }
  msg.ev = events.filter((e) => eventVisibleTo(e, g));
  msg.n = ++g.seq;
  if (g.full) msg.full = 1;
  g.full = false;
  return msg;
}
export function netHostSend(dt) {
  flushVisitors(dt);
  NET.sendAcc += dt;
  if (NET.sendAcc < 1 / NET.SEND_HZ) return;
  NET.sendAcc %= 1 / NET.SEND_HZ; // what is over counts for the next one
  const fresh = NET.outEvents.splice(0);
  for (const e of fresh)
    if (e.type === 'ui' && e.pid !== undefined) {
      const s = slotById(e.pid);
      if (s && s.remote) s.privDirty = true;
    }
  // Our own line is down or overloaded: build nothing (the changes go with the next one), keep the latest events.
  const events = [...NET.held, ...fresh];
  NET.held = NET.conn.open && !NET.conn.busy() ? [] : events.slice(-200);
  if (NET.held.length || !NET.conn.open || NET.conn.busy()) return;
  const now = performance.now();
  if (!NET.peers.size) return;
  const shared = { visible: visibleLists(NET.peers.values()), records: new Map() };
  for (const s of NET.peers.values()) {
    if (s.seq === s.acked) s.ackedAt = now;
    else if (now - s.ackedAt > STALLED) {
      if (now - s.resyncAt < STALLED) continue;
      const since = s.ackedAt;
      if (debugOn.packets)
        dlog(
          'packets',
          `${s.name} (seat ${s.id}) silent: last ack #${s.acked} of #${s.seq}, ${(now - since).toFixed(0)} ms ago → full resend`,
        );
      resync(s);
      s.ackedAt = since; // one full snapshot, then wait for the answer again
    }
    try {
      NET.conn.send(buildSnapshot(s, events, shared), s.peer);
    } catch (err) {
      // Trouble with one guest must not stop the others from getting theirs.
      console.error('snapshot for', s.name, err);
      // Building the failed packet already advanced this receiver's delta history.
      resync(s);
    }
  }
}
