// The E key: what is nearby, its hint text, and what happens.
import { takeNearby } from '../items/field.js';
import { civicInteract,civicHint } from './civic.js';
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { burst, toast } from '../core/events.js';
import { player, state } from '../core/state.js';
import { blood } from '../encounters/blood.js';
import { dungeonInside, dungeonInteract } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { frontierInteract } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { openShop } from '../items/shop.js';
import { pleases } from './faith.js';
import { chestGuardCount, chestName, nearestChest, openChest } from '../world/chests.js';
import { cows, traders } from '../world/map.js';
import { ferryNear, sail } from '../world/homelands.js';
import { nearThing, pickThing } from '../quests/journey.js';

export function interact(receipt) {
  if (
    state.talentsPaused ||
    !state.started ||
    state.dead ||
    state.won ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning'
  )
    return;
  // Quest items can share a pickup radius with a procedural chest or discovery.
  // Consume the active objective first. E reaches the ordinary object on the next press.
  const objective = nearThing();
  if (objective) return pickThing(objective);
  if (takeNearby()) return;
  if (civicInteract() || dungeonInteract() || dungeonInside(player.x, player.y) || frontierInteract() || tryExpansionInteract(receipt)) return;
  const animal = nearbyGrazer();
  if (!animal) return;
  if (animal.kind === 'rabbit') {
    if (animal.ai.state === 'combat') return;
    animal.interactPulse = 1.2;
    animal.facing = Math.atan2(player.y - animal.y, player.x - animal.x);
    toast('THE RABBIT SNIFFS YOUR HAND');
    return;
  }
  animal.interactPulse = 0.7;
  pleases('cow');
  animal.roamTimer = 0;
  toast('MOO! · THE COW NUDGES YOUR HAND');
  burst(animal.x, animal.y - 12, '#f4e5c7', 5);
}
export function nearbyGrazer() {
  let cow = null,
    cowDist = Infinity;
  for (const c of cows) {
    if (c.hp <= 0 || !closeEnough(player, c, 82)) continue;
    const d = spaceDistance(player, c);
    if (d < cowDist) {
      cow = c;
      cowDist = d;
    }
  }
  return cow;
}
const nearTrader = () => traders.find((t) => closeEnough(player, t, 78));
export function expansionHint() {
  const civic=civicHint(); if(civic)return civic;
  const trader = nearTrader();
  if (trader) return 'E · TRADE WITH ' + trader.name;
  const ferry = ferryNear();
  if (ferry) return 'E · TAKE THE FERRY TO ' + ferry.to.name;
  const c = nearestChest();
  if (c) {
    const guards = chestGuardCount(c),
      name = chestName(c).toUpperCase();
    return guards ? name + ' · ' + guards + (guards === 1 ? ' GUARD REMAINS' : ' GUARDS REMAIN') : 'E · OPEN ' + name;
  }
  for (const f of fights()) if (f.hint?.()) return f.hint();
  return '';
}
function tryExpansionInteract(receipt) {
  const ferry = ferryNear();
  if (ferry) {
    sail(ferry);
    toast('THE FERRY CROSSES THE BAY · ' + ferry.to.name);
    return true;
  }
  if (nearTrader()) {
    openShop();
    return true;
  }
  const c = nearestChest();
  if (c) {
    openChest(c, receipt);
    return true;
  }
  const f = fights().find((f) => f.hint?.());
  if (f) {
    f.start();
    return true;
  }
  return false;
}
