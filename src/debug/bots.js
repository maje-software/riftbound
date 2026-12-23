// ?coop=2..4: computer-controlled allies.
import { queueAction } from '../core/actions.js';
import { clamp } from '../core/math.js';
import { NET_PARAMS } from '../core/session.js';
import { worldSeed } from '../core/seed.js';
import { addPlayer, localSlot, slots, state } from '../core/state.js';
import { createRng, deriveSeed } from '../rng.js';
import { enemies } from '../world/map.js';

// ---- Local co-op test mode: ?coop=2 (up to 4) adds computer-controlled allies -----------------------------
// Allies follow the local player, fight nearby enemies, and revive downed teammates. They feed the same
// input/actions a human or network player would.
let botRng = null; // the allies' own stream, so that the game's stays the same with and without them
const COOP_PLAYERS = clamp(Number(NET_PARAMS.get('coop')) || 1, 1, 4);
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
      a.tp = (a.tp || 0) + 1; // a jump, not a very fast walk: guests put them there at once
      continue;
    } // test helper: allies catch up instantly
    let foe = null,
      fd = 480;
    for (const e of enemies) {
      if (e.hp <= 0) continue;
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
      if (botRng() < 0.35) queueAction({ type: 'cast', slot: b.spell }, s);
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
  botRng = createRng(deriveSeed(worldSeed, 'bots'));
  for (let i = 1; i < COOP_PLAYERS && (!NET_PARAMS.get('mp') || NET_PARAMS.get('mp') === 'new'); i++) {
    const s = addPlayer('Ally ' + i);
    s.bot = { think: 0, spell: i };
  }
}
