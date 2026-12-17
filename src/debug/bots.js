// ?coop=2..4: computer-controlled allies.
import { queueAction } from '../core/actions.js';
import { clamp } from '../core/math.js';
import { NET_PARAMS } from '../core/session.js';
import { addPlayer, localSlot, slots, state } from '../core/state.js';
import { boss, enemies } from '../world/map.js';

// ---- Local co-op test mode: ?coop=2 (up to 4) adds computer-controlled allies -----------------------------
// Allies follow the local player, fight nearby enemies, and revive downed teammates. They feed the same
// input/actions a human or network player would.
const COOP_PLAYERS = clamp(Number(new URLSearchParams(location.search).get('coop')) || 1, 1, 4);
export function driveBots(dt) {
  for (const s of slots) {
    if (!s.bot) continue;
    const b = s.bot,
      a = s.avatar,
      L = s.live,
      lead = localSlot.avatar;
    if (!state.started || s.sim.dead) {
      L.holdAttack = false;
      continue;
    }
    b.think -= dt;
    if (b.think > 0) continue;
    b.think = 0.2;
    const downed = slots.find((o) => o !== s && o.sim.downed && Math.hypot(o.avatar.x - a.x, o.avatar.y - a.y) < 900);
    if (downed) {
      L.holdAttack = false;
      queueAction({ type: 'moveTo', x: downed.avatar.x + 18, y: downed.avatar.y + 6 }, s);
      continue;
    }
    const toLead = Math.hypot(a.x - lead.x, a.y - lead.y);
    if (toLead > 1600) {
      a.x = lead.x + 40 * s.id;
      a.y = lead.y + 30;
      continue;
    } // test helper: allies catch up instantly
    let foe = null,
      fd = 480;
    for (const e of [...enemies, boss]) {
      if (e === boss ? !boss.alive : e.hp <= 0) continue;
      const d = Math.hypot(e.x - a.x, e.y - a.y);
      if (d < fd && Math.hypot(e.x - lead.x, e.y - lead.y) < 750) {
        fd = d;
        foe = e;
      }
    }
    if (foe) {
      L.aimWorld = { x: foe.x, y: foe.y };
      L.holdAttack = true;
      const ang = Math.atan2(a.y - foe.y, a.x - foe.x) + 0.6 * (s.id % 2 ? 1 : -1);
      queueAction({ type: 'moveTo', x: foe.x + Math.cos(ang) * 120, y: foe.y + Math.sin(ang) * 120 }, s);
      b.spell = (b.spell + 1) % 4;
      if (Math.random() < 0.35) queueAction({ type: 'cast', slot: b.spell }, s);
    } else {
      L.holdAttack = false;
      L.aimWorld = null;
      if (toLead > 200) {
        const ang = s.id * 2.1;
        queueAction({ type: 'moveTo', x: lead.x + Math.cos(ang) * 90, y: lead.y + Math.sin(ang) * 90 }, s);
      }
    }
  }
}

// Runs once at startup, called by main.js.
export function setupBots() {
  for (let i = 1; i < COOP_PLAYERS && (!NET_PARAMS.get('mp') || NET_PARAMS.get('mp') === 'new'); i++) {
    const s = addPlayer('Ally ' + i);
    s.bot = { think: 0, spell: i };
  }
}
