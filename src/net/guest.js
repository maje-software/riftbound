// Guest: applying snapshots, own movement and hit checks, sending input.
import { readKestrel } from '../world/kestrel.js';
import { carryRider } from '../player/cable.js';
import { pilotKeys } from '../world/navigation.js';
import { shaftKeys } from '../world/shafts.js';
import { LAND_TIME, advanceShaft, SPLASH_ALT } from '../world/air.js';
import { upper } from '../world/spans.js';
import { readDay } from '../world/day.js';
import { hearSnowstorm } from '../world/snowstorm.js';
import { survey } from '../core/scout.js';
import { offerVisitors } from '../ui/visitors.js';
import { readChest } from '../world/coffers.js';
import { restoreWorks } from '../world/earthworks.js';
import { restoreScenery } from '../world/breakables.js';
import { debugOn, dlog } from '../debug/console.js';
import { readMagic } from '../player/abilities/hemomancer.js';
import { discardHazards, tickEnemyShots } from '../combat/hazards.js';
import { aims, guestMay, stopped } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { pickGround } from '../core/projection.js';
import { setEmitMuted } from '../core/events.js';
import { clamp } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { NET } from '../core/session.js';
import {
  asPlayer,
  frostNovaFx,
  input,
  localSlot,
  makeSlot,
  minions,
  mouseWorld,
  newPlayerTemplate,
  pickups,
  player,
  projectiles,
  skills,
  slotById,
  slots,
  state,
  stormZones,
} from '../core/state.js';
import { fights } from '../encounters/fights.js';
import { sceneRunning } from '../encounters/rules.js';
import { worldRevision } from './joinSeed.js';
import { seatKey, visitorKey } from './seat.js';
import { HAZARD_LISTS, OWN_AVATAR_SKIP, THINGS, netBadge } from './replication.js';
import { Interp, applyRemovals, readList } from './sync.js';
import { jump } from '../player/jump.js';
import { abilityMove, dash, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { charging } from '../player/onslaught.js';
import { rawCooldown } from '../player/progress.js';
import { mayCast } from '../player/ready.js';
import { advanceProjectile } from '../player/spells.js';
import { rushReady } from '../player/rush.js';
import { costFactor } from '../player/talents.js';
import { rejectLocked } from '../player/training.js';
import { cam } from '../render/canvas.js';
import { applyEvents } from '../ui/applyEvents.js';
import { applyProfile, lobbyStartButton, profile, showRoomInfo } from '../ui/lobby.js';
import { chests } from '../world/chests.js';
import { isDeck, isTrial, setSupport, syncSupport } from '../world/elevation.js';
import { cows, enemies } from '../world/map.js';
import { classOf } from '../player/origins.js';

// ---- Guest side ----
const introduce = () =>
  NET.conn.send(
    {
      k: 'hello',
      key: seatKey(),
      visitor: visitorKey,
      name: localSlot.name,
      color: profile.color,
      classId: profile.classId,
      raceId: profile.raceId,
      bodyId: profile.bodyId,
      styleCode: profile.styleCode,
      seed: worldSeed,
      revision: worldRevision(),
    },
    'host',
  );
let askedAt = 0,
  torn = false; // a snapshot could only be applied in part
// Per-tick waypoints since the preceding 20 Hz send. Only used on Skybreak.
const via = [];
function askResync() {
  const now = performance.now();
  if (now - askedAt < 1000) return;
  askedAt = now;
  NET.conn.send({ k: 'resync' }, 'host');
}
// The connection is interrupted: stand still and say so, instead of walking about in a world that only we see.
export function linkLost(why) {
  via.length = 0;
  NET.joined = false;
  if (NET.myId != null) NET.lost = why;
}
// Once a second: is the host still sending?
export function watchHost() {
  if (!NET.joined || !NET.snapAt) return;
  const now = performance.now();
  if (now - NET.snapAt > 3000) {
    NET.lost ||= 'WAITING FOR THE HOST';
    askResync();
  } else if (torn && now - askedAt > 5000) askResync();
}
export function netGuestReceive(d) {
  if (!d || typeof d !== 'object') return;
  if (d.k === 'seed') {
    if (d.revision !== worldRevision()) {
      NET.status = 'update required';
      netBadge();
      return;
    }
    if (d.seed !== worldSeed) {
      const q = new URLSearchParams(location.search);
      q.set('seed', d.seed);
      location.replace('?' + q);
      return;
    } // rebuild the host's world
    introduce();
    return;
  }
  if (d.k === 'who') return introduce();
  if (d.k === 'welcome') {
    Object.assign(NET, { joined: true, snapN: 0, snapAt: performance.now() });
    NET.myId = d.id;
    offerVisitors(d.heroes);
    localSlot.id = d.id;
    NET.status = 'connected';
    netBadge();
    showRoomInfo();
    applyProfile();
    if (!profile.waitingForHost && !NET.returnHero) lobbyStartButton(true, 'ENTER EMBERWATCH');
    const sub = document.getElementById('sub');
    if (sub) sub.textContent = 'CONNECTED · CHOOSE YOUR HERO';
    return;
  }
  if (d.k === 'version') {
    NET.status = 'update required';
    netBadge();
    lobbyStartButton(false, 'UPDATE REQUIRED');
    return;
  }
  if (d.k === 'full') {
    NET.status = 'room full';
    netBadge();
    return;
  }
  if (d.k !== 'snap' || !NET.joined) return;
  NET.snapAt = performance.now();
  // Each snapshot builds on the one before. If one is missing, everything after it would be wrong.
  if (!d.full && d.n !== NET.snapN + 1) {
    if (debugOn.packets) dlog('packets', `snapshot gap: got #${d.n}, expected #${NET.snapN + 1} → asking for a full resend`);
    return askResync();
  }
  try {
    if (d.full) forgetWorld();
    netGuestApply(d);
    // A guest who pressed Play before the host enters waits for a live world, regardless of ancestry.
    if (state.started && profile?.waitingForHost) {
      profile.waitingForHost = false;
      queueMicrotask(() => document.getElementById('start').click());
    }
    if (d.full) torn = false;
  } catch (err) {
    console.error('snapshot', err);
    torn = true;
    if (performance.now() - askedAt > 5000) return askResync();
    // The full one failed as well: go on with what arrived, rather than stand still. watchHost() asks again a little later.
  }
  NET.snapN = d.n;
  NET.lost = '';
}
// Before a full snapshot: everything that came from the host is sent again.
function forgetWorld() {
  NET.ents.clear();
  NET.interps.clear();
  NET.bagEntries = [];
  NET.siteEntries = [];
  for (const [, list] of HAZARD_LISTS()) list.length = 0;
}
function guestInterp(key) {
  let i = NET.interps.get(key);
  if (!i) {
    i = new Interp();
    NET.interps.set(key, i);
  }
  return i;
}
// Changing layers (or any other big jump) is shown at once instead of sliding across the map. Whatever stood still for a
// while has not been heard of meanwhile: it still stood there one packet ago, or its first step would be shown in one leap.
function moveShown(interp, now, x, y, jumped, surface) {
  const last = interp.buf.at(-1),
    step = 1000 / NET.SEND_HZ;
  if (jumped || (last && Math.hypot(x - last[1], y - last[2]) > 900)) return interp.reset(now, x, y, surface);
  if (last && now - last[0] > 2 * step) interp.push(now - step, last[1], last[2], last[3]);
  interp.push(now, x, y, surface);
}
// Interpolate on the ground plane and sample the ground beneath the displayed
// feet. Interpolating Z itself cuts through hill crests and through stair treads.
function showOnGround(actor, point) {
  if (!point) return;
  const id = isDeck(point.from) ? point.from : point.surfaceId;
  if (actor.x === point.x && actor.y === point.y && actor.surfaceId === id && actor.z !== undefined) return;
  actor.x = point.x;
  actor.y = point.y;
  actor.surfaceId = id;
  syncSupport(actor);
}
// My private data.
function applyOwn(d, full) {
  const me = localSlot;
  if ('nextLoot' in d) state.nextLootItemId = d.nextLoot;
  if ('nextGear' in d) state.expansionItemId = d.nextGear;
  if ('testing' in d) {
    NET.testing = !!d.testing;
    if (!NET.testing) survey.debug = false;
  }
  if ('visitorState' in d) NET.visitorState = d.visitorState;
  if ('recap' in d) me.recap = d.recap;
  if ('patrol' in d) {
    // A channel can outlive several actor snapshots. Only its start or end produces a magic delta.
    const stream = me.crimson?.stream;
    me.patrol = d.patrol;
    if (stream?.scout) {
      if (me.patrol) stream.ally = me.patrol.actor;
      else me.crimson.stream = null;
    }
  }
  if (d.breakdown) me.breakdown = d.breakdown;
  if (d.sim) Object.assign(me.sim, d.sim);
  if (d.progress && full) me.progress = d.progress;
  else if (d.progress) {
    applyRemovals(me.progress, d.progress);
    Object.assign(me.progress, d.progress);
  }
  if (d.skills) d.skills.forEach((k, i) => Object.assign(me.skills[i], k));
  if (d.gear) {
    for (const k of Object.keys(me.gear)) if (!(k in d.gear)) delete me.gear[k];
    Object.assign(me.gear, d.gear);
  }
  if (d.bag) me.bag.splice(0, me.bag.length, ...readList(NET.bagEntries, d.bag));
  if (d.loot) Object.assign(me.lootState, d.loot);
}
// Everything that stands or moves in the world, known by its number: a snapshot carries what changed about it, and the
// numbers of all that are there. What walks is shown a little in the past (netInterpolate); the rest stays where it is put.
function applyThings(sent, now) {
  const alive = new Set();
  for (const key in THINGS) {
    const { ids = [], d = [] } = sent[key] || {},
      { walks } = THINGS[key],
      list = THINGS[key].list();
    for (const patch of d) {
      const { eid } = patch;
      let o = NET.ents.get(eid);
      const fresh = !o;
      if (fresh) NET.ents.set(eid, (o = { eid }));
      applyRemovals(o, patch);
      if (!walks) {
        Object.assign(o, patch);
        continue;
      }
      const { x, y, surfaceId, ...rest } = patch;
      Object.assign(o, rest);
      if (x === undefined && y === undefined && surfaceId === undefined) continue;
      const i = guestInterp('e' + eid),
        last = i.buf.at(-1);
      // A delta's missing axis belongs to the last received position. The
      // current on-screen actor may still be a few steps behind it.
      moveShown(i, now, x ?? last?.[1], y ?? last?.[2], fresh, surfaceId ?? last?.[3]);
      if (fresh) showOnGround(o, i.sample(now));
    }
    list.length = 0;
    for (const eid of ids) {
      alive.add(eid);
      const o = NET.ents.get(eid);
      if (o) list.push(o);
    }
  }
  for (const eid of NET.ents.keys())
    if (!alive.has(eid)) {
      NET.ents.delete(eid);
      NET.interps.delete('e' + eid);
    }
}
function netGuestApply(m) {
  const now = performance.now();
  state.started = m.st;
  state.ritualRetryAt = m.rr;
  if (m.kestrel) readKestrel(m.kestrel);
  if (m.works) {
    restoreWorks(m.works, false);
    if (m.works.cells.length || m.works.reset) for (const s of slots) syncSupport(s.avatar);
  }
  if (m.sites) restoreScenery(readList(NET.siteEntries, m.sites));
  readDay(m.sun);
  hearSnowstorm(m.sw);
  // Far off (the first packet, or after a pause): take the host's clock. Otherwise the next ticks make up for it (runClock).
  if ('coffer' in m) readChest(m.coffer);
  lag = m.t - state.time;
  if (Math.abs(lag) > 1) {
    state.time = m.t;
    lag = 0;
  }
  // Players.
  const seen = new Set([localSlot.id]);
  for (const p of m.pl) {
    seen.add(p.id);
    let s = slotById(p.id);
    if (!s) {
      const t = structuredClone(newPlayerTemplate);
      s = makeSlot(p.id, 'Player ' + p.id, {
        ...t,
        mouseWorld: { x: 0, y: 0, known: false },
        live: { keys: {}, holdAttack: false, aimX: 0, aimY: 0 },
      });
      s.remote = true;
    }
    if (p.m) Object.assign(s, p.m);
    if (p.s) Object.assign(s.sim, p.s);
    if (p.a) {
      const dropping = !!s.avatar.shaftUntil;
      applyRemovals(s.avatar, p.a);
      // A new encoder cannot repeat deletions lost with the connection (e.g. a finished lantern exercise).
      // Keep the locally sampled ground height and the owner's predicted movement.
      if (m.full)
        for (const k of Object.keys(s.avatar))
          if (k !== 'z' && !(s === localSlot && OWN_AVATAR_SKIP.has(k)) && !Object.hasOwn(p.a, k)) delete s.avatar[k];
      // Deltas may omit either axis or support, even during a correction. Retain the
      // last authoritative values separately from prediction and interpolation.
      const first = s.hostX === undefined;
      if (p.a.x !== undefined) s.hostX = p.a.x;
      if (p.a.y !== undefined) s.hostY = p.a.y;
      if (p.a.surfaceId !== undefined) s.hostSurface = p.a.surfaceId;
      const jumped = p.a.tp !== undefined && p.a.tp !== (s.avatar.tp || 0);
      for (const k in p.a) if (k !== 'x' && k !== 'y' && k !== 'z' && k !== 'surfaceId') s.avatar[k] = p.a[k];
      if (s === localSlot) {
        if (first || jumped) {
          s.avatar.x = s.hostX ?? s.avatar.x;
          s.avatar.y = s.hostY ?? s.avatar.y;
          s.avatar.alt = p.resumeAlt || 0;
          s.avatar.fallT = s.avatar.airVX = s.avatar.airVY = 0;
          if (!s.avatar.alt) s.avatar.holdFly = 0;
          s.avatar.jumpT = s.avatar.flipAt = s.avatar.landT = 0;
          s.avatar.landing = null;
          setSupport(s.avatar, s.hostSurface);
          via.length = 0;
          state.moveTarget = null;
          state.skillCooldowns[4] = 0; // the host may have refused the leap; if not, its number follows with this packet
        }
        // The host also drives our own boat. Buffer helm samples so the camera glides between packets.
        if (s.avatar.voyage) {
          const i = guestInterp('p' + s.id);
          moveShown(i, now, s.hostX, s.hostY, first || jumped, s.hostSurface);
        }
        // A shaft is host-timed, even for the player who normally predicts their own falls.
        if (s.avatar.shaftUntil) {
          s.avatar.dash = 0;
          if (s.avatar.dive) {
            s.avatar.x = s.hostX;
            s.avatar.y = s.hostY;
            setSupport(s.avatar);
          }
          advanceShaft(s.avatar, state.time);
        } else if (dropping) {
          s.avatar.fallT = 0;
          s.avatar.landT = LAND_TIME;
        }
        // Protection that the host has granted counts here too: this machine judges the shots.
        if (p.a.safeUntil > state.time) player.inv = Math.max(player.inv, p.a.safeUntil - state.time);
      } else if (jumped || p.a.x !== undefined || p.a.y !== undefined || p.a.surfaceId !== undefined) {
        const i = guestInterp('p' + s.id);
        moveShown(i, now, s.hostX ?? s.avatar.x, s.hostY ?? s.avatar.y, jumped, s.hostSurface);
        if (jumped || m.full) showOnGround(s.avatar, i.sample(now));
      }
    }
  }
  for (let i = slots.length - 1; i >= 0; i--) {
    if (seen.has(slots[i].id)) continue;
    NET.interps.delete('p' + slots[i].id);
    slots.splice(i, 1);
  }
  if (m.me) applyOwn(m.me, m.full);
  // Resolve references after the party and any personal rescue target exist, including on reconnection.
  for (const p of m.pl) if (p.magic) readMagic(slotById(p.id), p.magic);
  if (m.chests) {
    const opened = new Set(m.chests);
    for (const c of chests) c.opened = opened.has(c.legacyId);
  }
  applyThings(m.o, now);
  // Boss fights; entity references point at our copies of those enemies.
  const ref = (v) => (v && typeof v === 'object' && v.$e !== undefined ? NET.ents.get(v.$e) || null : v);
  for (const f of fights()) {
    const sent = m.enc?.[f.id];
    applyRemovals(f.state, sent);
    for (const k in sent) f.state[k] = ref(sent[k]);
  }
  // Hazards: add new ones, remove announced ones. We simulate them ourselves from here on.
  const lists = Object.fromEntries(HAZARD_LISTS());
  for (const [tag, h] of m.sp) if (lists[tag]) lists[tag].push(h);
  if (m.dp.length) {
    const gone = new Set(m.dp);
    for (const arr of Object.values(lists)) discardHazards(arr, gone);
  }
  applyEvents(m.ev, m.full);
}
// Smooth display of everything the host moves: render NET.INTERP_MS in the past.
function netInterpolate() {
  const t = performance.now() - NET.INTERP_MS;
  for (const list of [enemies, cows, minions]) for (const o of list) showOnGround(o, NET.interps.get('e' + o.eid)?.sample(t));
  for (const s of slots) {
    if (s === localSlot && !s.avatar.voyage) continue;
    const sampleTime = s === localSlot ? performance.now() - 1000 / NET.SEND_HZ : t;
    showOnGround(s.avatar, NET.interps.get('p' + s.id)?.sample(sampleTime));
  }
}
function aimWorldNow() {
  return pickGround(input.aimX + cam.x, input.aimY + cam.y, player);
}
// Charge and Blink move the hero at the press. The host is told where that led; it decides about everything else.
function leap() {
  if (!classOf().leap || !mayCast() || charging()) return undefined;
  if (state.skillCooldowns[4] > 0 || (!rushReady(4) && player.energy < skills[4].cost * costFactor(4))) return undefined;
  const { x, y } = player;
  abilityMove(Math.cos(player.face), Math.sin(player.face));
  if (!charging() && x === player.x && y === player.y) return undefined; // nobody to charge at
  state.skillCooldowns[4] = rawCooldown(4) * (rushReady(4) ? 0.5 : 1);
  return { x: player.x, y: player.y };
}
// Guest: my own actions. Movement-type actions happen here immediately; everything is also sent to the host.
function guestAction(a) {
  if (stopped(a.type) || (player.cable && a.type !== 'menuPause')) return;
  if (a.type === 'moveTo') {
    state.moveTarget = a.x == null ? null : { x: a.x, y: a.y };
    return;
  }
  // Jump is a movement sample like wing flight. Only its dash follow-up spends resources on the host.
  if (a.type === 'jump') return jump();
  if (!guestMay(a.type)) return;
  // The lobby has no training record yet, just like a veteran. Wait for the host's
  // choice before predicting a cast, especially a Blink that moves this client.
  if (a.type === 'cast' || a.type === 'ultimate') {
    if (!NET.snapN || torn || !player.originLocked || rejectLocked(a)) return;
  }
  if (a.type === 'dash' && !sceneRunning()) dash(a.allowSkip !== false);
  if (a.type === 'attack' && Number.isFinite(a.heading)) player.face = a.heading;
  else if (aims(a.type)) {
    a = { ...a, aim: a.aim || aimWorldNow() };
    player.face = Math.atan2(a.aim.y - player.y, a.aim.x - player.x);
    Object.assign(mouseWorld, a.aim, { known: true });
  }
  if (a.type === 'cast' && a.slot === 4) a = { ...a, moved: leap() };
  NET.conn.send({ k: 'act', a }, 'host');
}
let lag = 0; // how far the host's clock was ahead at the last snapshot, less what has been made up since
// Follows the host's clock a little faster or slower, but never stands still or steps back: whatever is drawn from the time
// that has passed (strides, cloaks, wind-ups) would start again.
function runClock(dt) {
  const share = clamp(lag * 0.07, -dt / 2, dt / 2);
  lag -= share;
  state.time += dt + share;
}
// What runs by itself between two snapshots. It waits at its end until the host takes it away.
function runOn(dt) {
  for (const f of frostNovaFx) f.age = Math.min(f.age + dt, f.duration);
  for (const z of stormZones) z.age = Math.min(z.age + dt, z.duration);
  for (const m of minions) m.life -= dt;
  for (const it of pickups) it.bob = (it.bob || 0) + dt * 5;
}
// Guest tick: my own player and the hazards that can hit me; everything else comes from the host.
export function guestUpdate(dt) {
  const me = localSlot;
  if (NET.lost) {
    me.actions.length = 0;
    return;
  }
  asPlayer(me, () => {
    state.input = { keys: { ...me.live.keys }, holdAttack: me.live.holdAttack, aimX: me.live.aimX, aimY: me.live.aimY };
    for (const a of me.actions.splice(0)) guestAction(a);
  });
  runClock(dt);
  netInterpolate();
  for (const p of projectiles) advanceProjectile(p, dt);
  discardHazards(projectiles);
  runOn(dt);
  if (!state.started) return;
  if (!state.dead) {
    tickPlayerTimers(dt);
    if (player.cable) carryRider();
    else updateLocalPlayer(dt);
    if (isTrial(player.x, player.y, 2) || upper(player.surfaceId)) {
      const last = via.at(-1);
      if (!last || last[0] !== player.x || last[1] !== player.y) via.push([player.x, player.y]);
    }
    if (state.input.holdAttack && !me.live.forwardAttack) {
      const a = aimWorldNow();
      player.face = Math.atan2(a.y - player.y, a.x - player.x);
    }
  }
  setEmitMuted(true);
  try {
    tickEnemyShots(dt);
    for (const f of fights()) f.guestTick?.(dt);
  } finally {
    setEmitMuted(false);
  }
  followPlayer();
}
export function netGuestSend(dt) {
  NET.sendAcc += dt;
  if (NET.sendAcc < 1 / NET.SEND_HZ || !NET.joined) return;
  NET.sendAcc %= 1 / NET.SEND_HZ; // what is over counts for the next one
  const a = localSlot.avatar,
    trial = isTrial(a.x, a.y, 2),
    splash = a.alt === SPLASH_ALT && !a.flying,
    aim = aimWorldNow();
  NET.conn.send(
    {
      k: 'state',
      x: trial || splash || a.fallT ? a.x : +a.x.toFixed(1),
      y: trial || splash || a.fallT ? a.y : +a.y.toFixed(1),
      sid: a.surfaceId || undefined,
      via: via.length > 1 ? via.slice(0, -1) : undefined,
      face: +a.face.toFixed(3),
      wc: +a.walkCycle.toFixed(2),
      wb: +a.walkBlend.toFixed(2),
      rh: +(localSlot.sim.rockHop || 0).toFixed(2),
      tp: a.tp || 0,
      ak: NET.snapN,
      al: +(a.alt || 0).toFixed(2),
      splash: splash || undefined,
      fl: !!a.flying,
      jt: a.jumpT ? +a.jumpT.toFixed(3) : undefined,
      jdir: a.flipAt ? a.flipDir : undefined,
      jf: a.flipAt ? +a.flipAt.toFixed(3) : undefined,
      jl: a.landT ? +a.landT.toFixed(3) : undefined,
      ds: a.dash > 0 ? +a.dash.toFixed(3) : undefined,
      helm: a.voyage ? pilotKeys(localSlot.live.keys) : undefined,
      climb: a.dive || a.rising ? shaftKeys(localSlot.live.keys, localSlot.sectionJump) : undefined,
      ft: a.fallT ? +a.fallT.toFixed(3) : undefined,
      bank: a.alt ? +(a.bank || 0).toFixed(2) : undefined,
      hold: !!input.holdAttack,
      forward: input.forwardAttack || undefined,
      aim: { x: Math.round(aim.x), y: Math.round(aim.y) },
    },
    'host',
  );
  localSlot.sectionJump = false;
  via.length = 0;
}
