// The E key: what is nearby, its hint text, and what happens.
import { burst, toast } from '../core/events.js';
import { partyScale } from '../core/party.js';
import { player, state } from '../core/state.js';
import { startArena } from '../encounters/arena.js';
import { blood } from '../encounters/blood.js';
import { dungeon, dungeonInside, dungeonInteract } from '../encounters/dungeon.js';
import { frontierInteract } from '../encounters/frontier.js';
import { matriarchNear, startMatriarch } from '../encounters/matriarch.js';
import { voidEncounter } from '../encounters/null.js';
import { openShop } from '../items/shop.js';
import { count } from './progress.js';
import { chestGuardCount, nearestChest, openChest } from '../world/chests.js';
import { arena, boss, cows, merchant, npcs, shards, shrine } from '../world/map.js';

export function interact() {
  if (
    state.talentsPaused ||
    !state.started ||
    state.dead ||
    state.won ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  if (dungeonInteract() || dungeonInside(player.x, player.y) || frontierInteract() || tryExpansionInteract()) return;
  // Cows are peaceful world characters: E always works at close range and gives feedback.
  let cow = null,
    cowDist = Infinity;
  for (const c of cows) {
    if (c.hp <= 0) continue;
    const d = Math.hypot(player.x - c.x, player.y - c.y);
    if (d < cowDist) {
      cow = c;
      cowDist = d;
    }
  }
  if (cow && cowDist < 82) {
    cow.interactPulse = 0.7;
    cow.roamTimer = 0;
    toast('MOO! · THE COW NUDGES YOUR HAND');
    burst(cow.x, cow.y - 12, '#f4e5c7', 5);
    return;
  }
  let shard = shards.find((q) => !q.got && Math.hypot(player.x - q.x, player.y - q.y) < 55);
  if (shard) {
    shard.got = true;
    player.hp = Math.min(player.max, player.hp + 15);
    toast('EMBER SHARD CLAIMED · +15 VITALITY');
    return;
  }
  const npc = npcs.find((n) => Math.hypot(player.x - n.x, player.y - n.y) < 62);
  if (npc) {
    toast(`${npc.name} · ${npc.line}`);
    return;
  }
  if (Math.hypot(player.x - shrine.x, player.y - shrine.y) < 68) {
    if (dungeon.active) {
      toast('FINISH THE VERDANT COVENANT FIRST');
      return;
    }
    if (count() === 3) {
      if (!boss.alive && boss.hp === 0) {
        toast('THE BEACON IS RESTORED · EXPLORE THE FRONTIERS');
      } else if (!boss.alive) {
        boss.max = Math.round(180 * partyScale(shrine));
        boss.hp = boss.max;
        boss.alive = true;
        toast('THE RIFT WARDEN HAS AWAKENED');
      }
    } else toast(`THE SHRINE NEEDS ${3 - count()} MORE SHARD${count() === 2 ? '' : 'S'}`);
  }
}
export function expansionHint() {
  if (Math.hypot(player.x - merchant.x, player.y - merchant.y) < 78) return 'E · TRADE WITH VESPER';
  const c = nearestChest();
  if (c)
    return chestGuardCount(c)
      ? 'SEALED · ' + chestGuardCount(c) + ' GUARDIANS REMAIN'
      : 'E · OPEN ' + c.rarity.toUpperCase() + ' CHEST';
  if (Math.hypot(player.x - arena.x, player.y - arena.y) < 90 && arena.state === 'idle') return 'E · BEGIN THE BLACK DEATH';
  if (matriarchNear()) return 'E · WAKE THE ARMORED MATRIARCH';
  return '';
}
function tryExpansionInteract() {
  if (Math.hypot(player.x - merchant.x, player.y - merchant.y) < 78) {
    openShop();
    return true;
  }
  const c = nearestChest();
  if (c) {
    openChest(c);
    return true;
  }
  if (Math.hypot(player.x - arena.x, player.y - arena.y) < 90 && arena.state === 'idle') {
    startArena();
    return true;
  }
  if (matriarchNear()) {
    startMatriarch();
    return true;
  }
  return false;
}
