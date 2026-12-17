// What travels over the network: hazard lists, event visibility, pruning, status badge, starting a session.
import { toast } from '../core/events.js';
import { NET, NET_PARAMS } from '../core/session.js';
import { enemyShots, localSlot, projectiles, slotById, slots } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeon } from '../encounters/dungeon.js';
import { frontierHazards } from '../encounters/frontier.js';
import { matriarch } from '../encounters/matriarch.js';
import { voidEncounter } from '../encounters/null.js';
import { ritual } from '../encounters/ritual.js';
import { netGuestReceive, netGuestSend } from './guest.js';
import { netHostPeerLeft, netHostReceive, netHostSend } from './host.js';
import { compact } from './sync.js';
import { connectRelay } from './transport.js';
import { LOCAL_ONLY_EVENTS, flushEvents } from '../ui/applyEvents.js';
import { lobbyStartButton, profileName, showRoomInfo } from '../ui/lobby.js';
import { enemies } from '../world/map.js';

// ===========================================================================================================
// ---- Networking (Phase 4) ---------------------------------------------------------------------------------
// Roles (NET.role): 'solo' (default) · 'host' (?mp=new: runs the world, others join) · 'guest' (?mp=CODE).
// Split authority: a guest moves its own player and decides whether bullets and telegraphed attacks hit it
// (fair dodging under lag). The host runs everything else: enemies, bosses, melee hits, damage dealt, loot,
// HP, quests. It streams a snapshot to each guest SEND_HZ times per second: only fields that changed, only
// things near that guest, and each bullet/telegraph once when it spawns.
// Messages (payload of the relay's {t:'send'}):
//   guest -> host  {k:'join'} {k:'hello',name,seed} {k:'state',...} 20/s  {k:'act',a} {k:'hit',dmg,inv}
//   host -> guest  {k:'seed',seed} {k:'welcome',id} {k:'full'} {k:'snap',...} 20/s
// ===========================================================================================================
export const GUEST_ACTIONS = new Set([
  'character',
  'cast',
  'attack',
  'dash',
  'interact',
  'equip',
  'buy',
  'talent',
  'openTalents',
  'closeTalents',
  'closeShop',
  'usePotion',
  'frontAction',
  'menuPause',
]);
export const HAZARD_LISTS = () => [
  ['S', enemyShots],
  ['P', projectiles],
  ['R', ritual.marks],
  ['B', blood.marks],
  ['H', voidEncounter.holes],
  ['G', voidEncounter.rings],
  ['F', frontierHazards],
  ['D', dungeon.hazards],
  ['M', matriarch.hazards],
];
const ENT_SKIP = new Set([
  'ai',
  'patrol',
  'homeX',
  'homeY',
  'homePatrolIndex',
  'respawnDelay',
  'rareRespawn',
  'rewarded',
  'eid',
  'returnPatrolIndex',
]);
export const OWN_AVATAR_SKIP = new Set(['inv', 'dash', 'dashX', 'dashY', 'dashCd', 'walkCycle', 'walkBlend', 'face']);
let nextEid = 1;
export function eidOf(e) {
  return (e.eid ??= nextEid++);
}
// Which events a player should see: their own, global ones, and things happening near them.
export function eventVisibleTo(e, s) {
  if (e.type === 'natureVoice') return e.pid === s.id;
  if (LOCAL_ONLY_EVENTS.has(e.type)) return e.pid === undefined || e.pid === s.id;
  if (e.pid === 0 || e.type === 'victory') return true;
  const a = s.avatar,
    near = (x, y) => Math.abs(x - a.x) < 1400 && Math.abs(y - a.y) < 1000;
  if (e.type === 'burst') return near(e.x, e.y);
  if (e.type === 'damageNumber') return near(e.n.x, e.n.y);
  if (e.type === 'bloodArc') return near(e.fx.x1, e.fx.y1);
  if (e.pid === undefined || e.pid === s.id) return true;
  const o = slotById(e.pid);
  return !o || near(o.avatar.x, o.avatar.y);
}
function netName() {
  return profileName();
}
export function netBadge() {
  if (!NET.badge) {
    NET.badge = document.createElement('div');
    NET.badge.id = 'netBadge';
    NET.badge.className = 'panel';
    NET.badge.style.cssText =
      'position:fixed;left:50%;bottom:140px;transform:translateX(-50%);z-index:4;padding:6px 12px;font:11px/1.5 system-ui;color:#cfe6f5;pointer-events:none;white-space:nowrap';
    document.body.appendChild(NET.badge);
  }
  const ping = NET.conn && NET.conn.rtt != null ? ` · ping ${Math.round(NET.conn.rtt)} ms` : '';
  NET.badge.textContent =
    NET.role === 'host'
      ? NET.room
        ? `HOSTING · ROOM ${NET.room} · ${slots.length} player${slots.length > 1 ? 's' : ''}${ping}`
        : `HOSTING · ${NET.status}`
      : `ROOM ${NET.room || NET_PARAMS.get('mp')} · ${NET.status}${NET.status === 'connected' ? ` · ${slots.length} player${slots.length > 1 ? 's' : ''}` : ''}${ping}`;
}
export function netStart() {
  const mp = NET_PARAMS.get('mp');
  if (!mp) return;
  const common = {
    relay: NET_PARAMS.get('relay'),
    lag: NET_PARAMS.get('lag'),
    jitter: NET_PARAMS.get('jitter'),
    onError: (r) => {
      NET.status = 'error: ' + r;
      netBadge();
    },
    onClose: () => {
      if (NET.status !== 'host left') NET.status = 'disconnected';
      netBadge();
    },
  };
  if (mp === 'new') {
    NET.role = 'host';
    NET.status = 'connecting…';
    localSlot.name = netName();
    lobbyStartButton(false, 'CREATING ROOM…');
    NET.conn = connectRelay({
      ...common,
      name: localSlot.name,
      onWelcome: (m) => {
        NET.room = m.room;
        NET.status = 'hosting';
        netBadge();
        showRoomInfo();
        lobbyStartButton(true, 'ENTER THE HOLLOW');
      },
      onMessage: netHostReceive,
      onPeerLeave: netHostPeerLeft,
    });
  } else {
    NET.role = 'guest';
    NET.status = 'joining…';
    NET.room = mp.toUpperCase();
    localSlot.name = netName();
    NET.conn = connectRelay({
      ...common,
      room: NET.room,
      name: localSlot.name,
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
  setInterval(netBadge, 1000);
}
export function pruneEnt(e) {
  const o = {};
  for (const k in e) {
    if (ENT_SKIP.has(k)) continue;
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
    r[k] = v && typeof v === 'object' && enemies.includes(v) ? { $e: eidOf(v) } : compact(v);
  }
  return r;
}
// Called once per frame from the main loop.
export function netFrame(dt) {
  if (NET.role === 'host') netHostSend(dt);
  else if (NET.role === 'guest') netGuestSend(dt);
}
