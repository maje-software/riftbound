// The E key: what is nearby, its hint text, and what happens.
import { postPrompt, usePostWork } from '../quests/postWork.js';
import { callingPrompt, useCalling } from '../quests/callings.js';
import { bellHere, bellHint, readBell } from './kestrel.js';
import { hunts } from '../items/hunts.js';
import { grantCurrency } from '../items/loot.js';
import { signalCart } from '../world/emberwatch.js';
import { nearbyLantern, lightLantern, lanternNames } from './firstFlight.js';
import { acrossBank } from '../world/soundings.js';
import { swimFromBank, useOcean } from '../encounters/tide.js';
import { oceanHint } from '../world/navigation.js';
import { lootHint, takeNearby } from '../items/field.js';
import { civicHere, civicHint, civicInteract } from './civic.js';
import { closeEnough, spaceDistance } from '../combat/altitude.js';
import { burst, gameSfx, reporting, toast } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { dungeonHint, dungeonInside, dungeonInteract } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { attune, attuned, frontierEncounter, openSeal, sealNear, waystoneNear } from '../encounters/frontier.js';
import { present } from './ready.js';
import { openShop } from '../items/shop.js';
import { pleases } from './faith.js';
import { chestGuardCount, chestName, nearestChest, openChest } from '../world/chests.js';
import { discovered, discoveryInteract, discoveryNear } from '../world/discoveries.js';
import { cows, traders } from '../world/map.js';
import { ferryNear, sail } from '../world/homelands.js';
import { exposed, nearAnchor } from '../world/voidMarch.js';
import { helix } from '../world/helix.js';
import { lightSignal, nearThing, patrolPrompt, pickThing, repairSite, stepOf, usePatrol } from '../quests/journey.js';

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
function greet(animal) {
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
const inDungeon = () => dungeonInside(player.x, player.y);
// What E does, first match first. The hint and the key read the same list, so they always mean the same thing. Each entry finds
// something near the current player, says what E would do with it, and does it. (Written as calls: the modules import each other,
// so an imported name may not exist yet while this list is made.)
const fittingUse = { find: () => null };
export function setupFittings(find, hint, use) {
  Object.assign(fittingUse, { find, hint, use });
}
const USES = [
  // Quest items can share a pickup radius with a chest or a discovery. The active objective goes first, E reaches the ordinary
  // object on the next press.
  { find: () => repairSite(), hint: () => 'E · MEND CART & LIGHT SIGNAL', use: () => lightSignal() },
  { find: postPrompt, hint: (text) => 'E · ' + text, use: usePostWork },
  { find: callingPrompt, hint: (text) => 'E · ' + text, use: useCalling },
  { find: patrolPrompt, hint: (text) => 'E · ' + text, use: usePatrol },
  {
    find() {
      const h = curSlot.progress.hunts;
      if (
        !h?.found.payroll ||
        h.paid ||
        state.downed ||
        player.hp <= 0 ||
        player.alt ||
        player.jumpT ||
        player.fallT ||
        player.dive
      )
        return;
      const site = signalCart();
      return site && closeEnough(player, site, 88) && site;
    },
    hint: () => 'E · OPEN THE WIDOW’S PAYROLL · ' + hunts.bandits.gold + ' GOLD',
    use(site) {
      curSlot.progress.hunts.paid = true;
      const titles = (curSlot.progress.titles ??= []);
      if (!titles.includes(hunts.bandits.title)) titles.push(hunts.bandits.title);
      grantCurrency('coin', hunts.bandits.gold);
      gameSfx('sea-treasure');
      burst(site.x, site.y - 16, '#ffca5e', 20);
      toast('TITLE · ' + hunts.bandits.title.toUpperCase() + ' · +' + hunts.bandits.gold + ' GOLD');
    },
  },
  {
    find: () => nearThing(),
    hint: (thing) => 'E · TAKE ' + (stepOf(thing.q)?.pickup || 'it').toUpperCase(),
    use: (thing) => pickThing(thing),
  },
  {
    find: () => nearbyLantern(),
    hint: (post) => 'E · LIGHT THE LANTERN OF ' + lanternNames[post.index].toUpperCase(),
    use: lightLantern,
  },
  { find: () => bellHere(), hint: (key) => bellHint(key), use: (key) => readBell(key) },
  fittingUse,
  // A warden drops loot on its own shard. Bind it while the window is open, then take the loot.
  {
    find() {
      const i = nearAnchor();
      return i >= 0 && exposed(helix.voidSites[i]) && fights().find((f) => f.id === 'helix');
    },
    hint: (f) => f.hint(),
    use: (f) => reporting(f, null, () => f.start()),
  },
  { find: () => lootHint(), hint: (text) => text, use: () => takeNearby() },
  // Doors, guards and services. Townsfolk talk like everybody else, further down.
  {
    find() {
      const o = civicHere();
      return o && o.role !== 'citizen' && o;
    },
    hint: (o) => civicHint(o),
    use: () => civicInteract(),
  },
  { find: () => inDungeon() || dungeonHint(), hint: () => dungeonHint(), use: () => dungeonInteract() },
  {
    find: () => discoveryNear(),
    hint: (o) => 'E · ' + (discovered().includes(o.id) ? 'READ ' : 'DISCOVER ') + o.name,
    use: () => discoveryInteract(),
  },
  {
    find() {
      const w = waystoneNear();
      return w && !attuned(w) && w;
    },
    hint: (w) => 'E · ATTUNE ' + w.name,
    use: (w) => attune(w),
  },
  {
    find: () => sealNear(),
    hint: (site) => (frontierEncounter.active ? '' : 'E · BEGIN ' + site.title.toUpperCase()),
    use: (site) => openSeal(site),
  },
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
    use: ({ f }) => reporting(f, null, () => f.start()),
  },
  { find: nearbyGrazer, hint: (animal) => 'Press E to greet the ' + (animal.kind === 'rabbit' ? 'rabbit' : 'cow'), use: greet },
  // Nothing for E: what else an attuned waystone is good for.
  { find: () => waystoneNear(), hint: () => 'M · ATLAS / F · FORGE' },
];
export function interactHint() {
  if (player.voyage) return oceanHint(player, curSlot.progress);
  if (player.rising)
    return player.rising.lift ? 'HOLD W · RAISE LIFT   /   S · LOWER' : 'HOLD W · CLIMB ROPE   /   S · LOWER YOURSELF';
  if (player.dive) {
    if (player.dive.to >= 0) return player.dive.to ? 'HOLD W · KEEP CLIMBING' : 'RETURNING TO DAYLIGHT';
    if (player.dive.sealed && player.dive.stand === 1) return 'S · DROP BACK TO CAMP';
    return player.dive.stand
      ? 'SPACE · JUMP UP   /   HOLD W · CLIMB   /   S · DROP'
      : 'A / D · STEER TO A LEDGE   /   HOLD S · FALL THROUGH';
  }
  for (const u of USES) {
    const it = u.find();
    if (it) return u.hint(it);
  }
  return acrossBank(player) ? 'E · ENTER WATER' : '';
}
export function interact(receipt) {
  if (!present() || player.shaftUntil) return;
  if (player.voyage) return useOcean();
  for (const u of USES) {
    const it = u.use && u.find();
    if (it) return u.use(it, receipt);
  }
  swimFromBank(acrossBank(player));
}
