// Stream camp defenders around the party, with the host owning combat, cooldowns and guard locks.
import { cancelBlow } from './attacks.js';
import { leavePack } from './hunts.js';
import { fieldHealth } from './health.js';
import { checkOrders, postSquad, resetDuty } from './tactics.js';
import { slots, state } from '../core/state.js';
import { setSupport } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { outposts } from '../world/outposts.js';

const bands = {
  timber: ['brute', 'mossStalker', 'prairieProwler', 'archer'],
  frost: ['boneguard', 'moorStalker', 'boneguard', 'skeletonArcher'],
  cinder: ['brute', 'ashStalker', 'demon', 'demonArcher'],
  gloom: ['boneguard', 'stalker', 'demon', 'skeletonArcher'],
  tide: ['brute', 'duneProwler', 'lynxProwler', 'archer'],
};
const active = new Map();
const lastSearch = new WeakMap();
const radius = 2060;
function squad(site) {
  const scale = [1, 1.8, 3.3, 5.4, 8.2][site.tier];
  const team = Array.from({ length: site.count }, (_, i) => {
    const leader = site.fort && i === 0,
      ranged = i === 1 && (site.fort || (site.tier > 0 && site.id % 2 === 0));
    const kind = bands[site.style][leader ? 0 : ranged ? 3 : 1 + ((i + site.id) % 2)];
    const a = site.theta + (2 * Math.PI * i) / site.count;
    const d = i % 2 ? 73 : 52;
    const homeX = site.x + Math.round(Math.cos(a) * d),
      homeY = site.y + Math.round(Math.sin(a) * d);
    const hp = fieldHealth(Math.round(scale * (leader ? 96 : ranged ? 36 : 43 + (i % 3) * 4)));
    return {
      outpost: site.id,
      guardId: site.chest?.legacyId,
      kind,
      fieldLevel: scale,
      x: homeX,
      y: homeY,
      homeX,
      homeY,
      r: leader ? 21 : 16,
      hp,
      max: hp,
      damage: Math.round((leader ? 13 : ranged ? 6 : 8) * (1 + site.tier * 0.37)),
      speed: ranged ? 65 : leader ? 85 : 94 + (i % 3) * 7,
      range: ranged ? 242 : 0,
      shotCd: ranged ? 1.65 : 0,
      respawn: 0,
      respawnDelay: 100,
      hit: 0,
      slow: 0,
      ai: { state: 'idle', aggroRadius: 232, leashDistance: 520, combatSpeed: 1.2, returnSpeed: 1.65 },
    };
  });
  return postSquad(team, site.fort);
}
function wake(site) {
  site.squad ??= squad(site);
  const away = Math.max(0, state.time - (site.leftAt ?? state.time));
  for (const e of site.squad) {
    if (e.hp <= 0) e.respawn = Math.max(0.001, e.respawn - away);
    setSupport(e);
    enemies.push(e);
  }
  if (site.chest) site.chest.awake = true;
  active.set(site.id, site);
}
function sleep(site) {
  if (site.chest) site.chest.awake = false;
  site.leftAt = state.time;
  for (const e of site.squad) {
    const i = enemies.indexOf(e);
    if (i !== -1) enemies.splice(i, 1);
    e.x = e.homeX;
    e.y = e.homeY;
    e.ai.state = 'idle';
    resetDuty(e);
    cancelBlow(e);
    leavePack(e);
    e.hit = e.stun = e.slow = 0;
  }
  active.delete(site.id);
}
// A new position also covers ferries, revives and map jumps. No per-tick scan of distant camps.
export function updateGarrisons() {
  checkOrders();
  let moved = false;
  for (const s of slots) {
    const p = s.avatar,
      last = lastSearch.get(p);
    if (last && Math.abs(p.x - last.x) < 260 && Math.abs(p.y - last.y) < 260) continue;
    lastSearch.set(p, { x: p.x, y: p.y });
    moved = true;
    for (const site of outposts) {
      if (Math.abs(site.x - p.x) < radius && Math.abs(site.y - p.y) < radius && !active.has(site.id)) wake(site);
    }
  }
  if (moved || slots.length !== lastSize) {
    for (const site of active.values()) {
      // Keep living squads across brief reversals at the edge. A cleared camp
      // only has respawn clocks, which wake() advances by the time spent away.
      const reach = site.squad.some((e) => e.hp > 0) ? radius + 300 : radius;
      if (!slots.some(({ avatar: p }) => Math.abs(site.x - p.x) < reach && Math.abs(site.y - p.y) < reach)) sleep(site);
    }
    lastSize = slots.length;
  }
}
let lastSize = 0;
// One hit pulls the group, including a one-shot kill. Do not recruit unrelated camps.
export function rally(id) {
  for (const e of active.get(id)?.squad ?? []) {
    if (e.hp > 0 && e.ai.state !== 'combat') {
      e.ai.state = 'combat';
      e.ai.returnX = e.homeX;
      e.ai.returnY = e.homeY;
      e.roost = false;
    }
  }
}
