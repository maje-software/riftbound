// Host: receiving guests, building and sending snapshots.
import { queueAction } from '../core/actions.js';
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { emit } from '../core/events.js';
import { clamp } from '../core/math.js';
import { worldSeed } from '../core/seed.js';
import { NET } from '../core/session.js';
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
import { blood, isBlood } from '../encounters/blood.js';
import { dungeon, dungeonInside } from '../encounters/dungeon.js';
import { frontierEncounter } from '../encounters/frontier.js';
import { matriarch } from '../encounters/matriarch.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { worldRevision } from './joinSeed.js';
import { GUEST_ACTIONS, HAZARD_LISTS, OWN_AVATAR_SKIP, eidOf, eventVisibleTo, pruneEnc, pruneEnt } from './replication.js';
import { DeltaEncoder, compact } from './sync.js';
import { reduceIncoming } from '../player/damage.js';
import { endScreen } from '../player/death.js';
import { chooseOrigin } from '../player/origins.js';
import { freeColor } from '../ui/lobby.js';
import { chests } from '../world/chests.js';
import { arena, boss, cows, enemies, shards } from '../world/map.js';

// ---- Host side ----
export function netHostReceive(d, from) {
  if (!d || typeof d !== 'object') return;
  const s = NET.peers.get(from);
  if (d.k === 'join') {
    NET.conn.send({ k: 'seed', seed: worldSeed, revision: worldRevision() }, from);
    return;
  }
  if (d.k === 'hello') {
    if (d.revision !== worldRevision()) {
      NET.conn.send({ k: 'version' }, from);
      return;
    }
    if (d.seed !== worldSeed) {
      NET.conn.send({ k: 'seed', seed: worldSeed, revision: worldRevision() }, from);
      return;
    }
    if (s) return;
    if (slots.length >= 4) {
      NET.conn.send({ k: 'full' }, from);
      return;
    }
    const slot = addPlayer(String(d.name || 'Player').slice(0, 16));
    asPlayer(slot, () => chooseOrigin(d.classId, d.raceId, false));
    slot.color = PLAYER_COLORS[freeColor(d.color, slot)];
    slot.remote = true;
    slot.peer = from;
    slot.enc = new DeltaEncoder();
    slot.known = new Set();
    slot.sentEnts = new Set();
    slot.privDirty = true;
    slot.avatar.tp = 0;
    NET.peers.set(from, slot);
    NET.conn.send({ k: 'welcome', id: slot.id }, from);
    emit({ type: 'toast', text: `${slot.name.toUpperCase()} JOINED THE HOLLOW`, pid: 0 });
    return;
  }
  if (!s) return;
  if (d.k === 'state') {
    const a = s.avatar;
    // Sanity check (catches bugs, not cheaters): ignore jumps no legal move could make (Riftstep + dash + walking).
    const jump = Number.isFinite(d.x) ? Math.hypot(d.x - a.x, d.y - a.y) : 0;
    if (jump > 520 && d.tp === (a.tp || 0)) {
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
      if (dungeonInside(d.x, d.y) !== dungeonInside(a.x, a.y) || (d.x > OVERWORLD_WIDTH && !dungeonInside(d.x, d.y))) {
        a.tp = (a.tp || 0) + 1;
        return;
      }
      a.x = clamp(d.x, a.r, world.w - a.r);
      a.y = clamp(d.y, a.r, world.h - a.r);
      a.face = +d.face || 0;
      a.walkCycle = +d.wc || 0;
      a.walkBlend = +d.wb || 0;
      s.sim.rockHop = +d.rh || 0;
    }
    s.live.holdAttack = !s.sim.talentsPaused && !s.sim.shopOpen && !!d.hold;
    s.live.aimWorld = d.aim && Number.isFinite(d.aim.x) ? { x: d.aim.x, y: d.aim.y } : null;
  } else if (d.k === 'act' && d.a && GUEST_ACTIONS.has(d.a.type)) {
    const a = { ...d.a };
    if (a.aim && Number.isFinite(a.aim.x)) s.live.aimWorld = { x: a.aim.x, y: a.aim.y };
    queueAction(a, s);
  } else if (d.k === 'profile') {
    s.name = String(d.name || s.name).slice(0, 16);
    s.color = PLAYER_COLORS[freeColor(d.color, s)];
  } else if (d.k === 'hit') {
    // The guest decided it was hit by a bullet/telegraph; the host owns the HP number.
    asPlayer(s, () => {
      if (state.dead) return;
      player.hp = Math.max(0, player.hp - reduceIncoming(clamp(+d.dmg || 0, 0, 1000)));
      player.inv = Math.max(player.inv, clamp(+d.inv || 0, 0, 3));
      if (player.hp <= 0) {
        state.dead = true;
        endScreen(false);
      }
    });
  }
}
export function netHostPeerLeft(peer) {
  const s = NET.peers.get(peer);
  if (!s) return;
  NET.peers.delete(peer);
  slots.splice(slots.indexOf(s), 1);
  emit({ type: 'toast', text: `${s.name.toUpperCase()} LEFT`, pid: 0 });
}
function buildSnapshot(g, events) {
  const enc = g.enc,
    ga = g.avatar,
    near = (o) => Math.abs(o.x - ga.x) < 1500 && Math.abs(o.y - ga.y) < 1100;
  const msg = { k: 'snap', t: +state.time.toFixed(3), st: state.started, won: state.won, rr: state.ritualRetryAt };
  msg.pl = slots.map((s) => {
    const own = s === g,
      p = { id: s.id },
      av = {};
    for (const k in s.avatar) {
      if (own && OWN_AVATAR_SKIP.has(k)) continue;
      av[k] = compact(s.avatar[k]);
    }
    const da = enc.diff('a' + s.id, av);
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
    sim: compact({
      selectedSkill: g.sim.selectedSkill,
      skillCooldowns: g.sim.skillCooldowns,
      talentsPaused: g.sim.talentsPaused,
      shopOpen: g.sim.shopOpen,
    }),
    progress: compact(g.progress),
    chests: chests.map((c, i) => (c.openedBy && c.openedBy.has(g.id) ? i : -1)).filter((i) => i >= 0),
    shards: shards.map((s) => s.got),
  };
  if (g.privDirty) {
    g.privDirty = false;
    Object.assign(mine, { skills: compact(g.skills), gear: compact(g.gear), bag: compact(g.bag), loot: compact(g.lootState) });
  }
  const dme = enc.diff('me', mine);
  if (dme) msg.me = dme;
  // Enemies and cows near the guest (plus every boss-fight entity), as deltas.
  const isFight = (e) =>
    e === blood.entity ||
    e === ritual.entity ||
    e === voidEncounter.entity ||
    isBlood(e) ||
    e.matriarchMob ||
    e.kind === 'horrorGod' ||
    e.kind === 'voidEntity';
  const cur = new Set();
  const pack = (list, out, ids) => {
    for (const e of list) {
      if (!(e.hp > 0) || (!near(e) && !isFight(e))) continue;
      eidOf(e);
      ids.push(e.eid);
      cur.add(e.eid);
      const d = enc.diff('e' + e.eid, pruneEnt(e));
      if (d) {
        d.id = e.eid;
        out.push(d);
      }
    }
  };
  msg.e = [];
  msg.ids = [];
  pack(enemies, msg.e, msg.ids);
  msg.c = [];
  msg.cids = [];
  pack(cows, msg.c, msg.cids);
  for (const id of g.sentEnts) if (!cur.has(id)) enc.forget('e' + id);
  g.sentEnts = cur;
  const db = enc.diff('boss', compact(boss));
  if (db) msg.boss = db;
  const enc2 = {
    b: enc.diff('blood', pruneEnc(blood, ['marks', 'vx', 'vy'])),
    r: enc.diff('ritual', pruneEnc(ritual, ['marks'])),
    a: enc.diff('arena', compact(arena)),
    v: enc.diff('void', pruneEnc(voidEncounter, ['holes', 'rings'])),
    f: enc.diff('frontier', compact(frontierEncounter)),
    m: enc.diff('matriarch', pruneEnc(matriarch, ['hazards'])),
    d: enc.diff('dungeon', pruneEnc(dungeon, ['hazards'])),
  };
  for (const k in enc2) if (enc2[k]) (msg.enc ??= {})[k] = enc2[k];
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
    .map((p) => compact({ x: p.x, y: p.y, type: p.type, bob: p.bob, life: p.life }));
  msg.fx = {
    storm: compact(stormZones.filter(near)),
    nova: compact(frostNovaFx.filter(near)),
    minions: compact(minions.filter(near)),
  };
  msg.ev = events.filter((e) => eventVisibleTo(e, g));
  return msg;
}
export function netHostSend(dt) {
  NET.sendAcc += dt;
  if (NET.sendAcc < 1 / NET.SEND_HZ) return;
  NET.sendAcc = 0;
  const events = NET.outEvents.splice(0);
  for (const e of events)
    if (e.type === 'ui' && e.pid !== undefined) {
      const s = slotById(e.pid);
      if (s && s.remote) s.privDirty = true;
    }
  for (const s of NET.peers.values()) NET.conn.send(buildSnapshot(s, events), s.peer);
}
