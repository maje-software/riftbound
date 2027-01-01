// What each special place says on the screen: the goal there in place of the campaign's, and the title and line in the corner.
import { postGoal } from '../encounters/cranePost.js';
import { flourGoal } from '../encounters/flour.js';
import { hallAt as blackwakeRoom } from '../world/bloodCourt.js';
import { wayhouses } from '../world/wayhouses.js';
import { aerie, denAt } from '../world/bellCaves.js';
import { landName } from '../world/landforms.js';
import { terraces } from '../world/terraces.js';
import { depth } from '../world/umbrage.js';
import { secrets } from '../world/coast.js';
import { trench, hulk, waterName } from '../world/soundings.js';
import { sovereign } from '../world/hadal.js';
import { inReef, chartPoint, range } from '../world/navigation.js';
import { cay, sea, ship, coast, decks, wreck } from '../world/tide.js';
import { bells } from '../world/belfry.js';
import { voidJourney } from '../world/voidMarch.js';
import { helix, roomAt, zone } from '../world/helix.js';
import { halls } from '../world/warren.js';
import { works } from '../world/works.js';
import { underRegion } from '../world/underlands.js';
import { hallAt } from '../world/caves.js';
import { harbourGround } from '../world/harbours.js';
import { strongholdAt } from '../world/strongholds.js';
import { CITY, inCity } from '../world/city.js';
import { layerOf } from '../world/layers.js';
import { regionAt, regionWeights, regions } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { islandAt, windRings } from '../world/sky.js';
import { courtSide, courtName, stateAt } from '../world/states.js';
import { provinceAt } from '../world/provinces.js';
import { ESCORT, disputes, disputeState } from '../world/disputes.js';
import { marketDiscount, needsShipment, routeClock, routeSeconds, routes } from '../world/prosperity.js';
import { palaces } from '../world/palaces.js';
import { FACTIONS } from '../world/front.js';
import { pocketAt } from '../core/constants.js';
import { player, state } from '../core/state.js';
import { belfry } from '../encounters/belfry.js';
import { warren } from '../encounters/warren.js';
import { dungeonInside } from '../encounters/dungeon.js';
import { fights } from '../encounters/fights.js';
import { frontierEncounter, frontierSites } from '../encounters/frontier.js';
import { progress } from '../player/progress.js';

const mySide = () => progress().war?.side;
const statusOf = (id) =>
  fights()
    .find((f) => f.id === id)
    .status?.() || '';
const anyStatus = () =>
  fights()
    .map((f) => f.status?.())
    .find(Boolean) || '';

function disputeGoal(realm) {
  const side = mySide();
  if (!side)
    return ['Neutral passage', 'Scout either front. Return at a landing and swear your oath in the palace to take command.'];
  const ds = disputeState[realm];
  if (ds.escortUntil)
    return [
      'Guard the convoy',
      'Keep someone on foot at the standard for ' + Math.max(0, Math.ceil(ds.escortUntil - state.time)) + 's.',
    ];
  if (ds.owner === side && needsShipment(realm, side))
    return [
      'Protect a shipment',
      `Rally at the ${realm === 'isle' ? 'Storm Bell' : 'Regulator'} and guard the post for ${ESCORT}s to supply the capital.`,
    ];
  if (routeSeconds(realm, side))
    return [
      routes[realm].cargo + ' · ' + routeClock(realm, side),
      `Capital shops offer ${marketDiscount(side)}% off. Return at either landing or keep fighting.`,
    ];
  return realm === 'isle'
    ? ['Fleet orders', 'Fire your battery north of the landing, then rally the marines at the Storm Bell.']
    : ['River orders', 'Use your sluice to drain a bridge. Call an escort from the exposed seal, then hold the Regulator.'];
}
const SKYBREAK = {
  causeway: ['Skybreak Isle', 'Cross east on foot. Follow the turquoise arrows up the ramp.'],
  ramp: ['The west ramp', 'Climb east to the western terrace. The deck joins the two summits.'],
  west: ['West terrace', 'Walk east over the arch or descend the grassy slope to the south.'],
  bridge: ['High crossing', 'Continue east. Use the south stairs to reach the lower road.'],
  east: ['East terrace', 'Descend south by the steps or take the steeper slope east. Red scree is impassable.'],
  stairs: ['The south stairs', 'At the foot, head west and follow the green path north under the bridge.'],
  steep: ['Steep trail', 'Climb west. The red scree beside this trail is too steep to cross.'],
  hill: ['Sunward hill', 'Climb north to the western terrace or head south to the shore.'],
};
const ISLANDS = {
  sanctum: 'The Sanctum',
  meadow: 'Drifting meadow',
  ruin: 'Fallen colonnade',
  crystal: 'Crystal garden',
  storm: 'Storm island',
};
const pearl = (id) => progress().bosses.includes(id);

// One function per place, asked in this order with the pocket that the hero stands in ('' on the mainland). The first that knows
// the place answers with { goal: [head, words], zone: [title, line, live] }, both optional:
//   goal    stands in place of the campaign, whose buttons are hidden meanwhile
//   advice  the same, but a quest that the player tracks goes first
//   zone    live: an order or a clock, which stays on the screen after the title has faded
const PLACES = [
  (realm) => {
    const court = courtSide(realm);
    if (!court) return null;
    const far = (o) => Math.hypot(o.x - player.x, o.y - player.y);
    const room = palaces[court].rooms.reduce((a, b) => (far(a) < far(b) ? a : b));
    const ruler = court === 'sun' ? 'Queen Edda Voss' : 'Princess Ysolde';
    return {
      goal: !mySide() && ['A royal audience', `Follow the carpet north to ${ruler}. Ask about the war before you swear.`],
      zone: [
        courtName[court].toUpperCase() + ' · ' + room.name.toUpperCase(),
        'Audience to the north · Palace doors to the south',
      ],
    };
  },
  (realm) =>
    realm === 'helix' && {
      goal: [helix.mode === 'district' ? zone().name : roomAt().name, statusOf('helix')],
      zone: ['THE HELIX ENGINE', helix.mode === 'district' ? zone().name : roomAt().title],
    },
  (realm) =>
    realm === 'hemon' && {
      goal: [blackwakeRoom(player)?.name || 'The Blood Court', statusOf('hemon')],
      zone: ['THE BLOOD COURT', 'Blackwake Hold'],
    },
  (realm) =>
    realm === 'corsair' && {
      goal: [
        'Take the prize',
        'Defeat the crew with your usual abilities, then open the chest at the bow. The plank at the stern leads back to the Sunfin.',
      ],
      zone: ['PIRATE DECK', statusOf('boarding'), true],
    },
  (realm) =>
    realm === 'archive' && {
      goal: ['The Hollow Archive', statusOf('archive') || 'Find the two volumes'],
      zone: ['THE HOLLOW ARCHIVE', 'Mythic · The Last Witness'],
    },
  (realm) =>
    wayhouses[realm] && {
      goal: [wayhouses[realm].name, statusOf('refuges') || wayhouses[realm].legend],
      zone: [wayhouses[realm].name.toUpperCase(), 'M · View the chamber map'],
    },
  (realm) =>
    disputes[realm] && {
      goal: disputeGoal(realm),
      zone: [disputes[realm].name.toUpperCase(), statusOf('disputes') || 'Return at either landing', true],
    },
  voidJourney,
  () => depth(player.x, player.y) < 1 && { zone: ['SHADOW WASTES · 60+', 'Find three whispering stones and the buried throne'] },
  (realm) =>
    realm === 'aerie' && {
      zone: [denAt(player.x, player.y)?.name.toUpperCase() || 'THE DEEP VENTS', aerie.text, true],
    },
  (realm) => {
    if (realm !== 'tide' || !wreck(player)) return null;
    const order =
      ship.crossing === 'clear'
        ? 'E at the compass to return'
        : ship.crossing === 'cross'
          ? 'Cross the gangplank east'
          : ship.deck === 2
            ? 'Free Captain Roan'
            : 'Clear the deck';
    return { zone: ['THE STRANDED MERCY', decks[ship.deck].name + ' · ' + order, true] };
  },
  (realm) => realm === 'rift' && { zone: ['THE SUNKEN CROWN', sea.text, true] },
  (realm) => {
    if (realm !== 'tide') return null;
    const name = harbourGround(player.x, player.y) ? 'BELLHAVEN FORTRESS' : coast(player.x, player.y)?.name || 'Coast';
    const letters = progress().bosses.filter((k) => String(k).startsWith('drift')).length;
    const order = !pearl('signal')
      ? 'M · Light three beacons and open the Pearl Vault'
      : !pearl('pearlVault')
        ? 'Open the Pearl Vault in the Last Harbour'
        : !pearl('mercy')
          ? 'A skiff south of Bellhaven leads to the wreck'
          : `Vesperra · ${letters}/${secrets.length} lost letters`;
    return { zone: ['VESPERRA · ' + name, order] };
  },
  (realm) => {
    if (realm !== 'mine') return null;
    const order = {
      first: 'Approach the brass dial to the east',
      levers: 'Power the north and south dynamos · E',
      second: 'Cross the bridge to the east',
      cleared: 'Return through the central lift · E',
      battle: works.text,
    }[works.mode];
    return { zone: ['CINDERCLOCK WORKS', order, true] };
  },
  (realm) => {
    if (realm !== 'belfry') return null;
    const order =
      belfry.mode === 'cleared'
        ? 'Return through the last bell'
        : belfry.mode === 'ready'
          ? 'Head east · ' + bells[belfry.stage].name
          : 'Keep clear of the red rings';
    return { zone: ['THE DROWNED BELFRY', order, true] };
  },
  (realm) => {
    if (realm !== 'warren') return null;
    const order =
      warren.mode === 'cleared'
        ? 'Climb out from the last hall'
        : warren.mode === 'ready'
          ? 'Head east · ' + halls[warren.stage].name
          : 'Read the warnings on the ground';
    return { zone: ['THE LANTERN WARREN', order, true] };
  },
  () => dungeonInside(player.x, player.y) && { zone: ['THE VERDANT COVENANT', 'Dungeon · Scales with you'] },
  (realm) => {
    if (realm !== 'maw') return null;
    const order = anyStatus();
    return { zone: ['THE CLEANSING MAW', order || 'Raid · Scales with you', !!order] };
  },
  () => {
    if (layerOf(player.y) !== 'sky') return null;
    const kind = ISLANDS[islandAt(player.x, player.y)?.kind] || 'Open sky';
    return { zone: ['THE SKYREACH', `${kind} · ${(progress().rings || []).length}/${windRings.length} wind rings`] };
  },
  () =>
    layerOf(player.y) !== 'ground' && {
      zone: ['THE UNDERROADS', hallAt(player.x, player.y)?.name || underRegion(player.x, player.y)],
    },
  () => player.surfaceId && { advice: SKYBREAK[player.surfaceId] || belowSkybreak(), zone: landZone() },
];
const belowSkybreak = () =>
  player.x < 66970 && Math.abs(player.y - 39400) < 200
    ? ['Skybreak Isle', 'Walk east up the ramp. Return west across the causeway to Foxholt.']
    : ['Lower road', 'Walk beneath the central arch. Take the grassy hill or the stone stairs to climb.'];

let formations = null;
function localContour() {
  const { x, y, surfaceId } = player;
  if (surfaceId || harbourGround(x, y) || inCity(x, y) || strongholdAt(x, y)) return '';
  const name = landName(x, y);
  formations ??= new Set(terraces.map((t) => t.name));
  return formations.has(name) ? name : '';
}
// Everywhere else: town, stronghold, district or region, with its owner or whatever is going on.
function landZone() {
  const { x, y } = player,
    town = provinceAt(x, y);
  if (town) return [town.name.toUpperCase(), FACTIONS[town.side].name + ' · ' + town.service.name];
  const [first, second] = regionWeights(x, y)
    .map((w, i) => ({ w, name: regions[i].name }))
    .sort((a, b) => b.w - a.w);
  const title =
    (harbourGround(x, y) ? 'SALTWIND CITY' : '') ||
    strongholdAt(x, y)?.name.toUpperCase() ||
    districtAt(x, y)?.name.toUpperCase() ||
    (inCity(x, y)
      ? CITY.name + ' · SAFE'
      : second.w > 0.22
        ? first.name.toUpperCase() + ' / ' + second.name.toUpperCase()
        : regionAt(x, y).name.toUpperCase());
  const f = frontierEncounter;
  const live = f.active ? `${frontierSites.find((s) => s.id === f.site)?.title} · Wave ${f.wave}/3` : anyStatus();
  return [title, live || [FACTIONS[stateAt(x, y)]?.name, localContour()].filter(Boolean).join(' · '), !!live];
}
export function placeHere() {
  if (player.voyage) {
    const v = player.voyage,
      q = chartPoint(player);
    const reef = inReef(q.x, q.y) <= 1,
      lights = progress().nacreLights || 0;
    const label = waterName(q, v.metres).toUpperCase();
    let detail = v.swim
      ? (v.metres > 1 ? 'Below the surface' : 'Swimming') + ' · Seabed ' + Math.round(v.floor) + ' m'
      : 'Sunfin · ' + (v.helm ? 'Following buoys' : 'At the helm') + ' · ' + (v.westbound ? 'Bellhaven' : 'Saltwind');
    let goal = v.swim
      ? ['Open water', 'Hold X to dive or Z to rise. Release to stay at depth. At the surface press 2 to call your ship.']
      : ['The Sunfin', 'Hold J to fire on pirates. Board a disabled ship with E. Upgrade with 3. Space follows the buoys.'];
    if (v.swim && v.metres > 28)
      goal = [
        'Hunt the depths',
        'Hold J to fire at nearby predators. Press 1 to send out a shockwave. Surge through danger with Shift.',
      ];
    if (range(q, trench) < 2100) {
      goal =
        sovereign() && v.metres >= 155
          ? ['The Drowned Star', 'Hold J to fire. Pulse with 1. Move out of red water or change depth by 13 m to dodge.']
          : progress().drownedStar
            ? ['Vhoruun’s Black Sun', 'Carrying the Black Sun lets you pulse every three seconds.']
            : ['Into the abyss', 'Dive below 155 m near the centre of the Starless Trench to wake Vhoruun.'];
    } else if (range(q, hulk) < 1350) {
      goal = progress().aurelia
        ? ['Aurelia salvaged', 'The captain’s strongbox is empty. Sail west to Cutlass Cay.']
        : ['Lost at sea', 'Dive to the wreck at 65 m. Recover the captain’s strongbox with E. Watch for morays.'];
    } else if (reef) {
      goal = v.swim
        ? [
            'Heart of Nacre',
            progress().nacrePearl
              ? 'Surface with Space and follow the compass to your ship.'
              : lights === 7
                ? 'Return to the golden dome to claim the pearl.'
                : 'Dive, follow the compass and awaken three conches with E.',
          ]
        : ['Glasswater Lagoon', 'Press E to leave the ship at anchor. Dive to explore the drowned city.'];
      if (v.swim)
        detail = progress().nacrePearl
          ? 'The city sings again'
          : 'Conches lit · ' + [1, 2, 4].filter((n) => n & lights).length + '/3';
    } else if (!v.swim && range(player, cay) < 1800)
      goal = ['Cutlass Cay', 'Press E at the southern jetty to land. Look for the captain’s chart.'];
    return { goal, zone: [label, detail] };
  }
  if (range(player, cay) < 860)
    return {
      goal: [
        'The corsair’s hoard',
        progress().corsairGold
          ? 'Board the Sunfin at the southern pier.'
          : progress().corsairMap
            ? 'Dig under the crooked palm east of camp with E.'
            : 'Read the chart in the pirate camp.',
      ],
      zone: [
        'CUTLASS CAY',
        progress().corsairGold
          ? 'Hoard recovered'
          : progress().corsairMap
            ? 'Find the crooked palm east of camp'
            : 'Look for the captain’s table',
      ],
    };
  const realm = pocketAt(player.x, player.y);
  for (const place of PLACES) {
    const found = place(realm);
    if (found) return found;
  }
  const post = postGoal();
  if (post) return { zone: landZone(), goal: post, kicker: 'Crane road · Optional' };
  const goal = flourGoal();
  return { zone: landZone(), goal, kicker: goal && 'Barleycross · Optional' };
}
