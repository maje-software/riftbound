// The E key: what is nearby, its hint text, and what happens.
import { takeNearby } from '../items/field.js';
import { civicInteract,civicHint } from './civic.js';
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { burst, toast } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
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

// The same cow counts as a new friend again after as long as a god waits between two prayers.
const FRIENDS_FOR = 240,
  friends = new WeakMap(); // cow -> { seat: when that player last petted it }
function befriend(cow) {
  const since = friends.get(cow) || {};
  friends.set(cow, since);
  if (state.time - since[curSlot.id] < FRIENDS_FOR) return;
  since[curSlot.id] = state.time;
  pleases('cow');
}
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
  befriend(animal);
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
// What E does, first match first. The hint and the key read the same list, so they always mean the same thing.
const USES = [
  { find: nearTrader, hint: (t) => 'E · TRADE WITH ' + t.name, use: () => openShop() },
  {
    find: () => ferryNear(),
    hint: (f) => 'E · TAKE THE FERRY TO ' + f.to.name,
    use(f) {
      sail(f);
      toast('THE FERRY CROSSES THE BAY · ' + f.to.name);
    },
  },
  {
    find: () => nearestChest(),
    hint(c) {
      const guards = chestGuardCount(c),
        name = chestName(c).toUpperCase();
      return guards ? name + ' · ' + guards + (guards === 1 ? ' GUARD REMAINS' : ' GUARDS REMAIN') : 'E · OPEN ' + name;
    },
    use: (c, receipt) => openChest(c, receipt),
  },
  {
    find() {
      for (const f of fights()) {
        const text = f.hint?.();
        if (text) return { f, text };
      }
    },
    hint: (o) => o.text,
    use: (o) => o.f.start(),
  },
];
export function expansionHint() {
  const civic = civicHint();
  if (civic) return civic;
  for (const u of USES) {
    const it = u.find();
    if (it) return u.hint(it);
  }
  return '';
}
function tryExpansionInteract(receipt) {
  for (const u of USES) {
    const it = u.find();
    if (!it) continue;
    u.use(it, receipt);
    return true;
  }
  return false;
}
