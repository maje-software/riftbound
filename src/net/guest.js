// Guest: applying snapshots, own movement and hit checks, sending input.
import {upper} from '../world/spans.js';
import { readDay } from '../world/day.js';
import { hearSnowstorm } from '../world/snowstorm.js';
import { survey } from '../core/scout.js';
import { offerVisitors } from '../ui/visitors.js';
import { restoreScenery } from '../world/breakables.js';
import { debugOn, dlog } from '../debug/console.js';
import { readMagic } from '../player/abilities/hemomancer.js';
import { tickEnemyShots } from '../combat/hazards.js';
import { followPlayer } from '../core/camera.js';
import { pickGround } from '../core/projection.js';
import { setEmitMuted } from '../core/events.js';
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
import { blood } from '../encounters/blood.js';
import { fights } from '../encounters/fights.js';
import { worldRevision } from './joinSeed.js';
import { seatKey, visitorKey } from './seat.js';
import { GUEST_ACTIONS, HAZARD_LISTS, netBadge } from './replication.js';
import { Interp, applyRemovals } from './sync.js';
import { jump } from '../player/jump.js';
import { abilityMove, dash, tickPlayerTimers, updateLocalPlayer } from '../player/movement.js';
import { advanceProjectile } from '../player/spells.js';
import { cam } from '../render/canvas.js';
import { applyEvent } from '../ui/applyEvents.js';
import { applyProfile, lobbyStartButton, profile, showRoomInfo } from '../ui/lobby.js';
import { chests } from '../world/chests.js';
import { isDeck, isTrial, setSupport, syncSupport } from '../world/elevation.js';
import { cows, enemies } from '../world/map.js';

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
    lobbyStartButton(true, 'ENTER THE HOLLOW');
    const sub = document.getElementById('sub');
    if (sub) sub.textContent = 'CONNECTED · RIGHT CLICK MOVE · 1–5 CAST · HOLD LEFT CLICK ATTACK · SPACE RETURN';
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
// Changing layers (or any other big jump) is shown at once instead of sliding across the map.
function moveShown(interp, now, x, y, jumped, surface) {
  const last = interp.buf.at(-1);
  if (jumped || (last && Math.hypot(x - last[1], y - last[2]) > 900)) interp.reset(now, x, y, surface);
  else interp.push(now, x, y, surface);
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
function netGuestApply(m) {
  const now = performance.now();
  state.started = m.st;
  state.won = m.won;
  state.ritualRetryAt = m.rr;
  if (m.sites) restoreScenery(m.sites);
  readDay(m.sun);
  hearSnowstorm(m.sw);
  state.time = Math.abs(m.t - state.time) > 1 ? m.t : state.time + (m.t - state.time) * 0.2;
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
      applyRemovals(s.avatar, p.a);
      if (s !== localSlot && m.full && !Object.hasOwn(p.a, 'jumpZ')) delete s.avatar.jumpZ;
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
          s.avatar.alt = s.avatar.fallT = s.avatar.holdFly = s.avatar.airVX = s.avatar.airVY = 0;
          s.avatar.jumpT = s.avatar.flipAt = s.avatar.landT = 0;
          s.avatar.landing = null;
          setSupport(s.avatar, s.hostSurface);
          via.length = 0;
          state.moveTarget = null;
        }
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
  // Resolve references after all party avatars exist, including on reconnection.
  for (const p of m.pl) if (p.magic) readMagic(slotById(p.id), p.magic);
  // My private data.
  if (m.me) {
    const me = localSlot,
      d = m.me;
    if ('nextLoot' in d) state.nextLootItemId = d.nextLoot;
    if ('nextGear' in d) state.expansionItemId = d.nextGear;
    if ('testing' in d) {
      NET.testing = !!d.testing;
      if (!NET.testing) survey.debug = false;
    }
    if ('visitorState' in d) NET.visitorState = d.visitorState;
    if ('recap' in d) me.recap = d.recap;
    if (d.breakdown) me.breakdown = d.breakdown;
    if (d.sim) Object.assign(me.sim, d.sim);
    if (d.progress) me.progress = d.progress;
    if (d.skills) d.skills.forEach((k, i) => Object.assign(me.skills[i], k));
    if (d.gear) {
      for (const k of Object.keys(me.gear)) if (!(k in d.gear)) delete me.gear[k];
      Object.assign(me.gear, d.gear);
    }
    if (d.bag) {
      me.bag.length = 0;
      me.bag.push(...d.bag);
    }
    if (d.loot) Object.assign(me.lootState, d.loot);
    if (d.chests) {
      const opened = new Set(d.chests);
      for (const c of chests) c.opened = opened.has(c.legacyId);
    }
  }
  // Enemies and cows.
  const applyEnts = (list, ids, arr, prefix) => {
    for (const d of list) {
      let o = NET.ents.get(d.id);
      const fresh = !o;
      if (fresh) {
        o = { eid: d.id };
        NET.ents.set(d.id, o);
      }
      applyRemovals(o, d);
      for (const k in d) if (k !== 'id' && k !== 'x' && k !== 'y' && k !== 'surfaceId') o[k] = d[k];
      if (d.x !== undefined || d.y !== undefined || d.surfaceId !== undefined) {
        const i = guestInterp(prefix + d.id),
          last = i.buf.at(-1);
        // A delta's missing axis belongs to the last received position. The
        // current on-screen actor may still be a few steps behind it.
        moveShown(i, now, d.x ?? last?.[1], d.y ?? last?.[2], fresh, d.surfaceId ?? last?.[3]);
        if (fresh) showOnGround(o, i.sample(now));
      }
    }
    arr.length = 0;
    for (const id of ids) {
      const o = NET.ents.get(id);
      if (o) arr.push(o);
    }
  };
  applyEnts(m.e, m.ids, enemies, 'e');
  applyEnts(m.c, m.cids, cows, 'e');
  const alive = new Set([...m.ids, ...m.cids]);
  for (const id of NET.ents.keys())
    if (!alive.has(id)) {
      NET.ents.delete(id);
      NET.interps.delete('e' + id);
    }
  // Boss fights; entity references point at our copies of those enemies.
  const ref = (v) => (v && typeof v === 'object' && v.$e !== undefined ? NET.ents.get(v.$e) || null : v);
  for (const f of fights()) {
    const sent = m.enc?.[f.id];
    applyRemovals(f.state, sent);
    for (const k in sent) f.state[k] = ref(sent[k]);
    if (f.state?.entity?.$e !== undefined) f.state.entity = ref(f.state.entity);
  }
  // Hazards: add new ones, remove announced ones. We simulate them ourselves from here on.
  const lists = Object.fromEntries(HAZARD_LISTS());
  for (const [tag, h] of m.sp) if (lists[tag]) lists[tag].push(h);
  if (m.dp.length) {
    const gone = new Set(m.dp);
    for (const arr of Object.values(lists)) for (let i = arr.length - 1; i >= 0; i--) if (gone.has(arr[i].hid)) arr.splice(i, 1);
  }
  pickups.length = 0;
  for (const p of m.pk) {
    p.surfaceId ??= '';
    if (p.z == null) syncSupport(p);
    p.pid = localSlot.id;
    pickups.push(p);
  }
  stormZones.length = 0;
  stormZones.push(...m.fx.storm);
  frostNovaFx.length = 0;
  frostNovaFx.push(...m.fx.nova);
  // Every summoned creature has a new number: forget where the ones that are gone have been.
  for (const q of minions) if (!m.fx.minions.some((o) => o.id === q.id)) NET.interps.delete('m' + q.id);
  minions.length = 0;
  for (const q of m.fx.minions) {
    moveShown(guestInterp('m' + q.id), now, q.x, q.y, false, q.surfaceId);
    minions.push(q);
  }
  for (const e of m.ev) applyEvent(e);
}
// Smooth display of everything the host moves: render NET.INTERP_MS in the past.
function netInterpolate() {
  const t = performance.now() - NET.INTERP_MS;
  for (const list of [enemies, cows]) {
    for (const o of list) showOnGround(o, NET.interps.get('e' + o.eid)?.sample(t));
  }
  for (const s of slots) if (s !== localSlot) showOnGround(s.avatar, NET.interps.get('p' + s.id)?.sample(t));
  for (const q of minions) showOnGround(q, NET.interps.get('m' + q.id)?.sample(t));
}
function aimWorldNow() {
  return pickGround(input.aimX + cam.x, input.aimY + cam.y, player);
}
// Guest: my own actions. Movement-type actions happen here immediately; everything is also sent to the host.
function guestAction(a) {
  if(player.bloodDaze>state.time&&['jump','dash','cast','attack','ultimate','signature','weapon'].includes(a.type))return;
  if (a.type === 'moveTo') {
    state.moveTarget = a.x == null ? null : { x: a.x, y: a.y };
    return;
  }
  // Jump is a movement sample like wing flight. Only its dash follow-up spends resources on the host.
  if (a.type === 'jump') return jump();
  if (!GUEST_ACTIONS.has(a.type)) return;
  if (a.type === 'dash' && blood.state !== 'summoning') dash(a.allowSkip !== false);
  if (['cast', 'attack', 'ultimate', 'signature', 'weapon', 'torch'].includes(a.type)) {
    a = { ...a, aim: a.aim || aimWorldNow() };
    player.face = Math.atan2(a.aim.y - player.y, a.aim.x - player.x);
    Object.assign(mouseWorld, a.aim, { known: true });
  }
  if (
    a.type === 'cast' &&
    a.slot === 4 &&
    ['warrior', 'mage'].includes(player.classId) &&
    state.started &&
    !state.dead &&
    !state.talentsPaused &&
    state.skillCooldowns[4] <= 0 &&
    player.energy >= skills[4].cost
  )
    abilityMove(Math.cos(player.face), Math.sin(player.face));
  NET.conn.send({ k: 'act', a }, 'host');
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
  state.time += dt;
  netInterpolate();
  for (const p of projectiles) advanceProjectile(p, dt);
  for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].life <= 0) projectiles.splice(i, 1);
  for (const it of pickups) it.bob = (it.bob || 0) + dt * 5;
  if (!state.started || state.won) return;
  if (!state.dead) {
    tickPlayerTimers(dt);
    updateLocalPlayer(dt);
    if (isTrial(player.x, player.y, 2)||upper(player.surfaceId)) {
      const last = via.at(-1);
      if (!last || last[0] !== player.x || last[1] !== player.y) via.push([player.x, player.y]);
    }
    if (state.input.holdAttack) {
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
  NET.sendAcc = 0;
  const a = localSlot.avatar,
    trial = isTrial(a.x, a.y, 2),
    aim = aimWorldNow();
  NET.conn.send(
    {
      k: 'state',
      x: trial || a.fallT ? a.x : +a.x.toFixed(1),
      y: trial || a.fallT ? a.y : +a.y.toFixed(1),
      sid: a.surfaceId || undefined,
      via: via.length > 1 ? via.slice(0, -1) : undefined,
      face: +a.face.toFixed(3),
      wc: +a.walkCycle.toFixed(2),
      wb: +a.walkBlend.toFixed(2),
      rh: +(localSlot.sim.rockHop || 0).toFixed(2),
      tp: a.tp || 0,
      ak: NET.snapN,
      al: +(a.alt || 0).toFixed(2),
      fl: !!a.flying,
      jt: a.jumpT ? +a.jumpT.toFixed(3) : undefined,
      jdir: a.flipAt ? a.flipDir : undefined,
      jf: a.flipAt ? +a.flipAt.toFixed(3) : undefined,
      jl: a.landT ? +a.landT.toFixed(3) : undefined,
      ds: a.dash > 0 ? +a.dash.toFixed(3) : undefined,
      ft: a.fallT ? +a.fallT.toFixed(3) : undefined,
      bank: a.alt ? +(a.bank||0).toFixed(2) : undefined,
      hold: !!input.holdAttack,
      aim: { x: Math.round(aim.x), y: Math.round(aim.y) },
    },
    'host',
  );
  via.length = 0;
}
