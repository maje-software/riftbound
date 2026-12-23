// Host: receiving guests, building and sending snapshots.
import { confirmPulse } from '../enemies/auras.js';
import { charging } from '../player/onslaught.js';
import { wingSigil } from '../player/appearance.js';
import { inChasm, onRopeBridge } from '../world/chasms.js';
import {fragileGap} from '../world/faults.js';
import {upper} from '../world/spans.js';
import { FALL_TIME, JUMP_TIME, MAX_JUMP_TIME, launchJump, canFlip } from '../world/air.js';
import { writeDay } from '../world/day.js';
import { sendSnowstorm } from '../world/snowstorm.js';
import { hostHall } from './seat.js';
import { enterVisitor, flushVisitors, guestRoster, saveVisitor } from '../save/visitors.js';
import { sceneryRevision, sceneryData } from '../world/breakables.js';
import { debugOn, dlog } from '../debug/console.js';
import { writeMagic } from '../player/abilities/hemomancer.js';
import { queueAction } from '../core/actions.js';
import {openLip} from '../world/brinks.js';
import { OVERWORLD_WIDTH, pocketAt, world } from '../core/constants.js';
import { emit } from '../core/events.js';
import { clamp } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { NET, PARTY_LIMIT, freeFlight } from '../core/session.js';
import {
  PLAYER_COLORS,
  addPlayer,
  asPlayer,
  frostNovaFx,
  minions,
  pickups,
  player,
  slotById,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { fightOf, fights } from '../encounters/fights.js';
import { worldRevision } from './joinSeed.js';
import { GUEST_ACTIONS, HAZARD_LISTS, OWN_AVATAR_SKIP, eidOf, eventVisibleTo, pruneEnc, pruneEnt } from './replication.js';
import { DeltaEncoder, compact, recordGuestMotion } from './sync.js';
import { graceSaves } from '../player/faith.js';
import { takeBlow } from '../player/damage.js';
import { endScreen } from '../player/death.js';
import { chooseOrigin } from '../player/origins.js';
import { freeColor } from '../ui/lobby.js';
import { chestOpened, chests } from '../world/chests.js';
import { tryMove } from '../world/collision.js';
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
  Object.assign(slot.live, { holdAttack: false, aimWorld: null });
  resync(slot);
  NET.peers.set(from, slot);
  NET.conn.send({ k: 'welcome', id: slot.id, heroes: slot.avatar.originLocked ? [] : guestRoster(slot) }, from);
}
// Somebody whom we know, with a new connection.
function welcomeBack(slot, from, key) {
  if (NET.peers.get(slot.peer) === slot) NET.peers.delete(slot.peer);
  else {
    NET.away.delete(key);
    slots.push(slot);
    slot.color = PLAYER_COLORS[freeColor(PLAYER_COLORS.indexOf(slot.color), slot)];
    for (const o of NET.peers.values()) for (const k of ['a', 's', 'm']) o.enc.forget(k + slot.id);
    emit({ type: 'toast', text: `${slot.name.toUpperCase()} IS BACK`, pid: 0 });
  }
  slot.actions.length = 0;
  Object.assign(slot.sim, { talentsPaused: false, shopOpen: false, shopSide: null }); // windows of a page that may have been reloaded
  slot.avatar.tp = (slot.avatar.tp || 0) + 1; // go to where the host has you
  seat(slot, from, key);
}
// A guest can round a corner in the ticks between two network updates. Replay the
// short path, using the last accepted support, before committing ANY of the move.
// A surface ID is a consistency check only. Never adopt an elevation sent by a guest.
function validSupport(a, d, mayFly) {
  if (layerOf(d.y) === 'sky' && isTrial(d.x, groundY(d.y), a.r)) return false;
  if ((d.al || d.fl) && (!mayFly || pocketAt(d.x,d.y))) return false;
  // A continuous hillside has a single floor. Skybreak alone allows stacked surfaces.
  if (!isTrial(a.x, a.y, 2) && !isTrial(d.x, d.y, 2) &&
      !(upper(a.surfaceId)||upper(d.sid)) ) {
    if (d.sid) return false;
    if(pocketAt(a.x,a.y)==='isle'){
      const jump=d.jt>0||a.jumpT>0;
      if(jump && !a.jumpT) a.drumLaunch=!!drumAt(a.x,a.y);
      return !tryMove({x:a.x,y:a.y,r:a.r,z:a.z,jumpT:jump?1:0},d.x,d.y);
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
  if (inChasm(a.x, a.y)||openLip(a.x,a.y)||(a.fallT&&pocketAt(a.x,a.y))) return elapsed;
  if (!onRopeBridge(a.x, a.y)) return 0;
  if (a.fallT || fragileGap(a.x, a.y, state.time)) return elapsed;
  const start = state.time - elapsed;
  return fragileGap(a.x, a.y, start) || fragileGap(a.x, a.y, start - 0.5) ? elapsed : 0;
}
export function netHostReceive(d, from) {
  if (!d || typeof d !== 'object') return;
  const s = NET.peers.get(from);
  if (d.k === 'join') {
    NET.conn.send({ k: 'seed', hall: hostHall(), seed: worldSeed, revision: worldRevision() }, from);
    return;
  }
  if (d.k === 'hello') {
    if (d.revision !== worldRevision()) {
      NET.conn.send({ k: 'version' }, from);
      return;
    }
    if (d.seed !== worldSeed) {
      NET.conn.send({ k: 'seed', hall: hostHall(), seed: worldSeed, revision: worldRevision() }, from);
      return;
    }
    if (s) return;
    const key = typeof d.key === 'string' && d.key ? d.key : null,
      known = key && ([...NET.peers.values()].find((o) => o.key === key) || NET.away.get(key));
    if (known && (slots.includes(known) || slots.length < PARTY_LIMIT)) return welcomeBack(known, from, key);
    if (slots.length >= PARTY_LIMIT) {
      NET.conn.send({ k: 'full' }, from);
      return;
    }
    const slot = addPlayer(String(d.name || 'Player').slice(0, 16));
    asPlayer(slot, () => chooseOrigin(d.classId, d.raceId, false, d.bodyId, d.styleCode));
    slot.color = PLAYER_COLORS[freeColor(d.color, slot)];
    slot.avatar.tp = 0;
    if (typeof d.visitor === 'string' && /^[0-9a-f]{24}$/.test(d.visitor)) slot.visitor = d.visitor;
    seat(slot, from, key);
    emit({ type: 'toast', text: `${slot.name.toUpperCase()} JOINED THE HOLLOW`, pid: 0 });
    return;
  }
  if (!s) {
    // Somebody who thinks to be in the game, but isn't: ask for a proper introduction.
    const now = performance.now();
    if (d.k === 'state' && now - (wrongPeers.get(from) || 0) > 1000) {
      wrongPeers.set(from, now);
      NET.conn.send({ k: 'who' }, from);
    }
    return;
  }
  if (d.k === 'state') {
    const a = s.avatar,
      now = performance.now();
    if (d.ak > s.acked && d.ak <= s.seq) {
      s.acked = d.ak;
      s.ackedAt = now;
    }
    // The guest should have followed the last teleport long ago: it doesn't know of it.
    if (d.tp === (a.tp || 0)) s.tpWrongAt = 0;
    else if (!s.tpWrongAt) s.tpWrongAt = now;
    else if (now - s.tpWrongAt > 3000) {
      s.tpWrongAt = now;
      resync(s);
    }
    s.live.holdAttack = !s.sim.talentsPaused && !s.sim.shopOpen && !!d.hold;
    s.live.aimWorld = d.aim && Number.isFinite(d.aim.x) && Number.isFinite(d.aim.y) ? { x: d.aim.x, y: d.aim.y } : null;
    // While a charge is in flight the host advances it, then confirms the endpoint via tp.
    if (charging(a)) return;
    // Sanity check (catches bugs, not cheaters): ignore jumps no legal move could make (Riftstep + dash + walking).
    // Flying up into the sky and falling back down keeps the place on the map (player/flight.js).
    const jump = Number.isFinite(d.x) ? Math.hypot(d.x - a.x, groundY(d.y) - groundY(a.y)) : 0,
      newLayer = Number.isFinite(d.y) && layerOf(d.y) !== layerOf(a.y);
    if ((jump > 520 || (newLayer && !s.progress.skyborne && !freeFlight)) && d.tp === (a.tp || 0)) {
      NET.rejected = (NET.rejected || 0) + 1;
      a.tp = (a.tp || 0) + 1;
      return;
    } // send the guest back to the last good position
    if (
      !s.sim.dead &&
      !s.sim.talentsPaused &&
      !s.sim.shopOpen &&
      d.tp === (a.tp || 0) &&
      Number.isFinite(d.x) &&
      Number.isFinite(d.y)
    ) {
      if (
        pocketAt(d.x, d.y) !== pocketAt(a.x, a.y) ||
        (d.x > OVERWORLD_WIDTH && !pocketAt(d.x, d.y)) ||
        !validSupport(a, d, s.progress.skyborne || freeFlight)
      ) {
        a.tp = (a.tp || 0) + 1;
        return;
      }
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
      a.landT = clamp(+d.jl || 0, 0, 0.19);
      if (a.dash) a.dash = clamp(+d.ds || 0, 0, a.dash);
      a.bank = clamp(+d.bank||0,-1,1);
      a.face = +d.face || 0;
      a.walkCycle = +d.wc || 0;
      a.walkBlend = +d.wb || 0;
      s.sim.rockHop = +d.rh || 0;
      recordGuestMotion(a, now, 1000 / NET.SEND_HZ);
    }
  } else if (d.k === 'resync') {
    if (performance.now() - s.resyncAt > 800) resync(s);
  } else if (d.k === 'act' && d.a && GUEST_ACTIONS.has(d.a.type)) {
    const a = { ...d.a };
    if (a.type === 'character' && s.visitor) {
      enterVisitor(s, a);
      return;
    }
    if (a.aim && Number.isFinite(a.aim.x) && Number.isFinite(a.aim.y)) s.live.aimWorld = { x: a.aim.x, y: a.aim.y };
    queueAction(a, s);
  } else if (d.k === 'profile') {
    s.name = String(d.name || s.name).slice(0, 16);
    s.color = PLAYER_COLORS[freeColor(d.color, s)];
  } else if (d.k === 'aura') {
    asPlayer(s, () => confirmPulse(d.hid));
  } else if (d.k === 'hit') {
    // The guest decided it was hit by a bullet/telegraph; the host owns the HP number.
    asPlayer(s, () => {
      const fall = d.label === 'Fell into the abyss';
      if (fall && !(player.fallT >= 0.7)) return;
      if (state.dead || (player.godMode && !fall)) return; // godMode: debug key K
      if (d.label==='BLOODBOUND · STUNNED' && pocketAt(player.x,player.y)==='hemon'){
        player.bloodDaze=state.time+clamp(+d.daze||0,0,.65);
        player.dash=0;
      }
      takeBlow(clamp(+d.dmg || 0, 0, 20000), d.label, fall);
      player.inv = Math.max(player.inv, clamp(+d.inv || 0, 0, 3));
      if (player.hp <= 0 && (fall || !graceSaves())) {
        state.dead = true;
        endScreen();
      }
    });
  }
}
// After our own connection came back: who is still there?
export function netHostReturned(peers) {
  const here = new Set(peers.map((p) => p.id));
  for (const id of [...NET.peers.keys()]) if (!here.has(id)) netHostPeerLeft(id);
  for (const s of NET.peers.values()) resync(s);
}
export function netHostPeerLeft(peer) {
  wrongPeers.delete(peer);
  const s = NET.peers.get(peer);
  if (!s) return;
  saveVisitor(s);
  NET.peers.delete(peer);
  slots.splice(slots.indexOf(s), 1);
  if (s.key) {
    // Retain the hero for reconnects, release the old receiver's bulky snapshot caches.
    resync(s);
    NET.away.set(s.key, s);
    if (NET.away.size > 32) NET.away.delete(NET.away.keys().next().value);
  }
  emit({ type: 'toast', text: `${s.name.toUpperCase()} LOST THE CONNECTION OR LEFT`, pid: 0 });
}
const inSnapshot = (o, a) => Math.abs(o.x - a.x) < 1500 && Math.abs(o.y - a.y) < 1100;

// One world pass for multiple receivers. Preserve source order and allocate IDs only in pack().
function visibleLists(peers) {
  const visible = new Map();
  const views = [];
  for (const s of peers) {
    const view = { avatar: s.avatar, enemies: [], cows: [] };
    visible.set(s, view);
    views.push(view);
  }
  function collect(list, key) {
    for (const e of list) {
      if (!(e.hp > 0)) continue;
      const global = fightOf(e)?.everywhere;
      for (let i = 0; i < views.length; i++) {
        const view = views[i];
        if (global || inSnapshot(e, view.avatar)) view[key].push(e);
      }
    }
  }
  collect(enemies, 'enemies');
  collect(cows, 'cows');
  return visible;
}

function buildSnapshot(g, events, shared) {
  const enc = g.enc,
    ga = g.avatar,
    near = (o) => inSnapshot(o, ga);
  const msg = { k: 'snap', sun: writeDay(), t: +state.time.toFixed(3), st: state.started, won: state.won, rr: state.ritualRetryAt };
  const snow = sendSnowstorm(); // only while a snowstorm blows in the Pale Exile
  if (snow) msg.sw = snow;
  msg.pl = slots.map((s) => {
    const own = s === g,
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
      const magic = enc.diff('blood' + s.id, compact(writeMagic(s)));
      if (magic) p.magic = magic;
    }
    const da = enc.diff('a' + s.id, av, true);
    if (da) p.a = da;
    const ds = enc.diff('s' + s.id, {
      dead: s.sim.dead,
      downed: s.sim.downed,
      downedAge: compact(s.sim.downedAge),
      reviveProgress: compact(s.sim.reviveProgress),
      deathAge: compact(s.sim.deathAge),
      deathSequence: s.sim.deathSequence,
      rockHop: compact(s.sim.rockHop),
    });
    if (ds) p.s = ds;
    const dm = enc.diff('m' + s.id, { name: s.name, color: s.color });
    if (dm) p.m = dm;
    return p;
  });
  // The guest's own private data: inventory and skills only when they changed (ui events), the rest by diff.
  const mine = {
    nextLoot: state.nextLootItemId || 1,
    nextGear: state.expansionItemId || 0,
    testing: !!NET.testing,
    visitorState: g.visitorState || null,
    recap: g.recap || null,
    sim: compact({
      selectedSkill: g.sim.selectedSkill,
      skillCooldowns: g.sim.skillCooldowns,
      talentsPaused: g.sim.talentsPaused,
      shopOpen: g.sim.shopOpen,
      shopSide: g.sim.shopSide,
      trial: g.sim.trial || null,
    }),
  };
  // The quest log is as large as a save, and copying it cost more than all the rest here. Four times a second will do, and at
  // once when the guest's own panels are told to look again. The same world claims go to every guest.
  if (g.full || g.privDirty || g.seq % 5 === 0) {
    mine.breakdown = compact(g.breakdown || {});
    mine.progress = compact(g.progress);
    mine.chests = shared.chests ??= chests.filter(chestOpened).map((c) => c.legacyId);
  }
  if (g.privDirty) {
    g.privDirty = false;
    Object.assign(mine, { skills: compact(g.skills), gear: compact(g.gear), bag: compact(g.bag), loot: compact(g.lootState) });
  }
  const dme = enc.diff('me', mine);
  if (dme) msg.me = dme;
  // Enemies and cows near the guest (plus every boss-fight entity), as deltas.
  const cur = new Set();
  const pack = (list, out, ids) => {
    for (const e of list) {
      if (!shared.visible && (!(e.hp > 0) || (!near(e) && !fightOf(e)?.everywhere))) continue;
      eidOf(e);
      ids.push(e.eid);
      cur.add(e.eid);
      // Share only the public payload for this send. Delta history stays per connection.
      let record = shared.entities?.get(e);
      if (!record) {
        record = pruneEnt(e);
        shared.entities?.set(e, record);
      }
      const d = enc.diff('e' + e.eid, record, true);
      if (d) {
        d.id = e.eid;
        out.push(d);
      }
    }
  };
  msg.e = [];
  msg.ids = [];
  pack(shared.visible?.get(g).enemies ?? enemies, msg.e, msg.ids);
  msg.c = [];
  msg.cids = [];
  pack(shared.visible?.get(g).cows ?? cows, msg.c, msg.cids);
  for (const id of g.sentEnts) if (!cur.has(id)) enc.forget('e' + id);
  g.sentEnts = cur;
  // Resolve entity references only after pack() assigns the first receiver's IDs.
  shared.fights ??= fights().filter((f) => f.state).map((f) => [f.id, pruneEnc(f.state, f.syncSkip || [])]);
  for (const [id, record] of shared.fights) {
    const d = enc.diff('fight ' + id, record, true);
    if (d) (msg.enc ??= {})[id] = d;
  }
  // Bullets, projectiles and telegraphs: sent once when they appear, removal announced.
  const live = new Set();
  msg.sp = [];
  msg.dp = [];
  for (const [tag, arr] of HAZARD_LISTS())
    for (const h of arr) {
      if (h.hid == null) continue;
      live.add(h.hid);
      if (!g.known.has(h.hid)) {
        g.known.add(h.hid);
        msg.sp.push([tag, compact(h)]);
      }
    }
  for (const hid of g.known)
    if (!live.has(hid)) {
      g.known.delete(hid);
      msg.dp.push(hid);
    }
  msg.pk = pickups
    .filter((p) => p.pid === g.id && near(p))
    .map((p) =>
      compact({
        x: p.x, y: p.y, z: p.z, surfaceId: p.surfaceId || undefined,
        type: p.type, gold: p.gold > 1 ? p.gold : undefined, bob: p.bob, life: p.life,
      }),
    );
  msg.fx = {
    storm: compact(stormZones.filter(near)),
    nova: compact(frostNovaFx.filter(near)),
    minions: compact(minions.filter(near)),
  };
  if (g.full || g.sceneryRev !== sceneryRevision) {
    msg.sites = sceneryData();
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
  NET.sendAcc = 0;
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
  const shared = {};
  if (NET.peers.size > 1) {
    shared.visible = visibleLists(NET.peers.values());
    shared.entities = new Map();
  }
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
