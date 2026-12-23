// What travels over the network: the lists of hazards and small things, pruning, status badge, starting a session.
import { toast } from '../core/events.js';
import { eidOf } from '../core/ids.js';
import { NET, NET_PARAMS, roomCode } from '../core/session.js';
import { enemyShots, frostNovaFx, localSlot, minions, pickups, projectiles, slots, stormZones } from '../core/state.js';
import { fights } from '../encounters/fights.js';
import { linkLost, netGuestReceive, netGuestSend, watchHost } from './guest.js';
import { netHostPeerLeft, netHostReceive, netHostReturned, netHostSend } from './host.js';
import { REFUSED } from './joinSeed.js';
import { newKey, seatKey } from './seat.js';
import { compact } from './sync.js';
import { connectRelay } from './transport.js';
import { flushEvents } from '../ui/applyEvents.js';
import { lobbyStartButton, profileName, showRoomInfo } from '../ui/lobby.js';
import { cows, enemies } from '../world/map.js';

// ===========================================================================================================
// ---- Networking (Phase 4) ---------------------------------------------------------------------------------
// Roles (NET.role): 'solo' (default) · 'host' (?mp=new: runs the world, others join) · 'guest' (?mp=CODE).
// Split authority: a guest moves its own player and decides whether bullets and telegraphed attacks hit it
// (fair dodging under lag). The host runs everything else: enemies, bosses, melee hits, damage dealt, loot,
// HP, quests. It streams a snapshot to each guest SEND_HZ times per second: only fields that changed, only
// things near that guest, and each bullet/telegraph once when it spawns.
// Messages (payload of the relay's {t:'send'}):
//   guest -> host  {k:'join'} {k:'hello',key,name,seed} {k:'state',...} 20/s  {k:'act',a} {k:'hit',dmg,inv,label,fall,daze} {k:'resync'}
//   host -> guest  {k:'seed',seed} {k:'welcome',id} {k:'full'} {k:'who'} {k:'snap',n,full?,...} 20/s
// Broken connections: transport.js reconnects by itself, the host knows returning players by their key (seat.js), and
// numbered snapshots show when one is missing (host.js: resync). Checked by tests/reconnect.mjs.
// ===========================================================================================================
export const HAZARD_LISTS = () => [['S', enemyShots], ['P', projectiles], ...fights().flatMap((f) => f.hazards?.() || [])];
const ENT_SKIP = new Set([
  'pulse', 'nextPulse', // active marks travel once with the other hazards
  'z', // re-sampled on the guest at the interpolated position, unlike a flying shot's absolute Z
  'ai',
  'patrol',
  'homeX',
  'homeY',
  'homePatrolIndex',
  'respawnDelay',
  'rewarded',
  'eid',
  'returnPatrolIndex',
]);
// Everything that stands or moves in the world and can be seen, each kind with the fields a guest doesn't get: known to the
// host alone, or counted on by the guest itself. Those of ONCE are sent when the thing appears, and never again.
export const ONCE = ['age', 'bob', 'life'];
export const THINGS = {
  e: { list: () => enemies, skip: ENT_SKIP, walks: true },
  c: { list: () => cows, skip: ENT_SKIP, walks: true },
  m: { list: () => minions, skip: new Set([...ENT_SKIP, 'life', 'damage', 'source']), walks: true },
  z: { list: () => stormZones, skip: new Set(['eid', 'age', 'tickIn', 'hit', 'damage', 'burn', 'battered']) },
  f: { list: () => frostNovaFx, skip: new Set(['eid', 'age']) },
  p: { list: () => pickups, skip: new Set(['eid', 'life', 'bob']) },
};
// Owned by the player's own machine: the host only passes them on to the others.
const FLIGHT_FIELDS = ['jumpT', 'jumpZ', 'flipAt', 'flipDir', 'landT', 'alt', 'flying', 'holdFly', 'fallT', 'edgeT', 'bank', 'airVX', 'airVY', 'boost', 'landing', 'slowFor', 'slowTo', 'caged'];
export const OWN_AVATAR_SKIP = new Set([
  'inv',
  'dash',
  'dashX',
  'dashY',
  'dashCd',
  'walkCycle',
  'walkBlend',
  'face',
  ...FLIGHT_FIELDS,
]);
export function netBadge() {
  if (!NET.badge) {
    NET.badge = document.createElement('div');
    NET.badge.id = 'netBadge';
    NET.badge.className = 'panel';
    NET.badge.style.cssText =
      'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:4;padding:6px 12px;font:11px/1.5 system-ui;color:#cfe6f5;pointer-events:none;white-space:nowrap';
    document.body.appendChild(NET.badge);
  }
  banner();
  const ping = NET.conn && NET.conn.rtt != null ? ` · ping ${Math.round(NET.conn.rtt)} ms` : '';
  NET.badge.textContent =
    NET.role === 'host'
      ? NET.room
        ? `${NET.lost ? 'RECONNECTING' : 'HOSTING'} · ROOM ${NET.room} · ${slots.length} player${slots.length > 1 ? 's' : ''}${ping}`
        : `HOSTING · ${NET.status}`
      : `ROOM ${NET.room || NET_PARAMS.get('mp')} · ${NET.status}${NET.status === 'connected' ? ` · ${slots.length} player${slots.length > 1 ? 's' : ''}` : ''}${ping}`;
}
// The large note while the link to the others is interrupted.
let note = null;
function banner() {
  if (!note) {
    note = document.createElement('div');
    note.id = 'netLost';
    note.className = 'panel';
    document.body.appendChild(note);
  }
  note.textContent = NET.lost;
  note.style.display = NET.lost ? 'block' : 'none';
}
export function netStart() {
  const mp = NET_PARAMS.get('mp');
  if (!mp) return;
  const common = {
    relay: NET_PARAMS.get('relay'),
    lag: NET_PARAMS.get('lag'),
    jitter: NET_PARAMS.get('jitter'),
    keep: true,
    onError: (r) => {
      NET.status = 'error: ' + r;
      netBadge();
    },
    onClose: () => {
      // Right after onError(), which said why: keep that.
      const refused = REFUSED[NET.status.replace('error: ', '')];
      if (NET.status === 'error: replaced') NET.status = 'opened in another window';
      else if (NET.status !== 'host left' && !refused) NET.status = 'disconnected';
      NET.lost =
        NET.status === 'host left'
          ? 'THE HOST LEFT · THE SESSION IS OVER'
          : NET.status === 'opened in another window'
            ? 'THIS GAME IS OPEN IN ANOTHER WINDOW'
            : refused?.toUpperCase() || 'CONNECTION LOST · RELOAD THE PAGE TO COME BACK';
      netBadge();
    },
  };
  if (mp === 'new') {
    NET.role = 'host';
    NET.status = 'connecting…';
    localSlot.name = profileName();
    lobbyStartButton(false, 'CREATING ROOM…');
    NET.conn = connectRelay({
      ...common,
      name: localSlot.name,
      key: newKey(),
      onLost: () => {
        NET.status = 'reconnecting…';
        NET.lost = 'CONNECTION LOST · RECONNECTING…';
        netBadge();
      },
      onWelcome: (m, again) => {
        NET.room = roomCode(String(m.room));
        NET.status = 'hosting';
        NET.lost = '';
        netBadge();
        if (again) return netHostReturned(m.peers);
        showRoomInfo();
        lobbyStartButton(true, 'ENTER THE HOLLOW');
      },
      onMessage: netHostReceive,
      onPeerLeave: netHostPeerLeft,
    });
  } else {
    NET.role = 'guest';
    NET.status = 'joining…';
    NET.room = roomCode(mp);
    localSlot.name = profileName();
    NET.conn = connectRelay({
      ...common,
      room: NET.room,
      name: localSlot.name,
      key: seatKey(),
      onLost: () => {
        NET.status = 'reconnecting…';
        linkLost('CONNECTION LOST · RECONNECTING…');
        netBadge();
      },
      onHostAway: () => {
        NET.lost = 'THE HOST LOST THE CONNECTION · WAITING…';
        netBadge();
      },
      onWelcome: () => NET.conn.send({ k: 'join' }, 'host'),
      onMessage: netGuestReceive,
      onHostLeft: () => {
        NET.status = 'host left';
        netBadge();
        toast('THE HOST LEFT · SESSION ENDED');
        flushEvents();
      },
    });
  }
  netBadge();
  setInterval(() => {
    if (NET.role === 'guest') watchHost();
    netBadge();
  }, 1000);
}
// skip: the fields that stay here, see THINGS.
export function pruneEnt(e, skip = ENT_SKIP) {
  const o = {};
  for (const k in e) {
    if (skip.has(k)) continue;
    const v = e[k];
    if (typeof v === 'function' || v === undefined) continue;
    o[k] = compact(v);
  }
  if (e.ai) o.ai = { state: e.ai.state };
  return o;
}
// Encounter objects: hazard lists travel separately, entity references become {$e:eid}.
export function pruneEnc(o, skip) {
  const r = {};
  for (const k in o) {
    if (skip.includes(k)) continue;
    const v = o[k];
    if (typeof v === 'function' || v === undefined) continue;
    // Only something with health can be in the list of enemies, which is long.
    r[k] = v && typeof v === 'object' && v.hp !== undefined && enemies.includes(v) ? { $e: eidOf(v) } : compact(v);
  }
  return r;
}
// Called once per frame from the main loop.
export function netFrame(dt) {
  if (NET.role === 'host') netHostSend(dt);
  else if (NET.role === 'guest') netGuestSend(dt);
}
