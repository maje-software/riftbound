// npm test: starts its own dev server and relay, runs the suites side by side (the network ones at the end, one or two at
// a time), then shuts everything down.
//   npm test -- replay        only suites whose name contains "replay"
//   TEST_JOBS=1 npm test      one at a time (default: half the CPU threads, at most 4; more only slows them down)
//   TEST_NET_JOBS=1 npm test  the network suites one at a time (default: two on a machine with 12 threads or more)
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import net from 'node:net';
import os from 'node:os';
import { freePort } from './browser.mjs';

// The relay gets a free port of its own. On a fixed one, a second run at the same time couldn't start its relay, used the
// first run's, and lost it when that run ended: its online suites then failed for no reason of their own.
const RELAY_PORT = await freePort(), relayArgs = ['--relay', `ws://localhost:${RELAY_PORT}`];
// The long ones first, so that the run does not end with waiting for one of them alone.
const suites = [
  ['golden replay', 'tests/replay.mjs'],
  ['co-op replay (2 players)', 'tests/coop-replay.mjs'],
  ['cities, every quest, gods, shops, mounts', 'tests/factions.mjs', ['--only', 'solo']],
  ['the war: armies, orders, siege', 'tests/war.mjs', ['--only', 'solo']],
  ['smoke: the real game in a browser', 'tests/smoke.mjs'],
  ['flying, sky, caves', 'tests/realms.mjs', ['--only', 'solo']],
  ['the raid: The Cleansing Maw', 'tests/maw.mjs'],
  ['Armored Matriarch: every rule', 'tests/matriarch.mjs', ['--only', 'solo']],
  ['Kestrel Bell campaign, lift and cues', 'tests/kestrel.mjs'],
  ['Kestrel Bell class weapons', 'tests/kestrel-weapons.mjs'],
  ['Dead Letter Road class chapters', 'tests/callings.mjs'],
  ['Dead Letter Road seals and engravings', 'tests/class-seals.mjs'],
  ['Dead Letter Road regional bosses', 'tests/dispatch-bosses.mjs'],
  ['Dead Letter Road contracts and saves', 'tests/post-road.mjs'],
  ['Dead Letter Road Ashguard directions', 'tests/ash-road.mjs'],
  ['Kestrel Bell and early dungeon keepsakes', 'tests/keepsakes.mjs'],
  ['Kestrel Bell guardian', 'tests/chime.mjs'],
  ['First expedition dungeon discoveries', 'tests/expedition-pay.mjs', relayArgs],
  ['Hearthwater and Rookfall hunts', 'tests/hunting-road.mjs'],
  ['First orders and court roads', 'tests/court-road.mjs'],
  ['Dawn Gate road directions', 'tests/hearth-road.mjs'],
  ['Dead Letter Road online guardians', 'tests/dispatch-online.mjs', relayArgs],
  ['Dead Letter Road online delivery', 'tests/delivery-online.mjs', relayArgs],
  ['Kestrel Bell on a local relay', 'tests/kestrel-online.mjs', relayArgs],
  ['Combat input on mouse, keyboard and touch', 'tests/primary.mjs'],
  ['Combat input and overlapping hero gestures', 'tests/cast-priority.mjs'],
  ['Combat input and guest cast aim', 'tests/guest-aim.mjs', relayArgs],
  ['Combat input on short touch screens', 'tests/compact-combat.mjs', relayArgs],
  ['The Unmarked Post and the family letter', 'tests/crane-post.mjs'],
  ['The Unmarked Post on a local relay', 'tests/post-online.mjs', relayArgs],
  ['Barleycross rescue and return', 'tests/barleycross.mjs'],
  ['Barleycross shared choice and visitor rewards', 'tests/flour-online.mjs', relayArgs],
  ['Co-op enemy perception and pack sleep', 'tests/enemy-perception.mjs', relayArgs],
  ['Ridge pursuit and disengagement', 'tests/ridge.mjs'],
  ['Ridge pursuit and guest sightlines', 'tests/ridge-online.mjs', relayArgs],
  ['First Flight route and campaign handoff', 'tests/first-flight.mjs'],
  ['Emberwatch introduction and forest plots', 'tests/emberwatch.mjs'],
  ['Dry Wood harvesting, cart and hand-in', 'tests/dry-wood.mjs'],
  ['Dry Wood touch controls and short screen', 'tests/dry-wood.mjs', ['--touch']],
  ['First Hearth mining and placement', 'tests/first-hearth.mjs'],
  ['First Hearth with touch controls', 'tests/first-hearth.mjs', ['--touch']],
  ['Class stories, retries, letter and ring rewards', 'tests/patrol.mjs'],
  ['Patrol pursuit, summons and stealth', 'tests/patrol-pursuit.mjs'],
  ['Patrol controls in both orientations', 'tests/patrol-touch.mjs'],
  ['Patrol personal objectives and guest reconnect', 'tests/patrol-online.mjs', relayArgs],
  ['First Flight combat lessons by class', 'tests/combat-lessons.mjs'],
  ['Personal class progression and legacy saves', 'tests/training.mjs'],
  ['Idle HUD and inventory access', 'tests/field-interface.mjs'],
  ['spatial queries and player isolation', 'tests/spatial.mjs'],
  ['network delta resets and protocol limits', 'tests/delta.mjs'],
  ['Blackwake court, coronation and lethal edges','tests/hemon.mjs'],
  ['Ranger arsenal and paired jewellery', 'tests/quiver.mjs'],
  ['Unburnt set and guest equipment picker', 'tests/vestments.mjs', relayArgs],
  ['Dual daggers and guest equipment picker', 'tests/dual-daggers.mjs', relayArgs],
  ['Warrior hands and guest equipment picker', 'tests/warrior-hands.mjs', relayArgs],
  ['Debug gear identities and levels', 'tests/gear-identities.mjs'],
  ['Debug menu and guest grant permissions', 'tests/debug-menu.mjs', relayArgs],
  ['Blood King level 60 trial', 'tests/hemon-play.mjs'],
  ['Blackwake court multiplayer', 'tests/hemon-online.mjs',relayArgs],
  ['Hollow Archive chapters and cover', 'tests/archive.mjs'],
  ['Hollow Archive two-player encounter', 'tests/archive-online.mjs', relayArgs],
  ['Hollow Archive level 60 ranger', 'tests/archive-play.mjs'],
  ['Hollow Archive Crown tidegates', 'tests/gyre.mjs'],
  ['Hollow Archive Crown online', 'tests/gyre-online.mjs', relayArgs],
  ['Hollow Archive class jumps and coin pickup', 'tests/first-steps.mjs'],
  ['Hollow Archive dens and night hunters', 'tests/nocturne.mjs'],
  ['Hollow Archive lighthouse and grotto', 'tests/refuges.mjs'],
  ['Hollow Archive Skyfall and enemy models', 'tests/skyfall.mjs'],
  ['Hollow Archive living dungeon floors', 'tests/underhall.mjs'],
  ['Host view of guest movement', 'tests/host-motion.mjs'],
  ['Multiplayer reward ownership and encounter participation', 'tests/reward-ownership.mjs'],
  ["Sovereigns court audiences and defence","tests/sovereigns.mjs"],
  ['Bastions, Bellwake jumps, raids and melee', 'tests/bastions.mjs'],
  ["Sovereigns war fronts online", "tests/disputes-online.mjs", relayArgs],
  ["Sovereigns battles, defence and reinforcements", "tests/disputes.mjs"],
  ['Sovereigns supply routes and saves', 'tests/prosperity.mjs'],
  ['Sovereigns road patrols', 'tests/reinforcements.mjs'],
  ['Sovereigns merchant prices', 'tests/markets.mjs'],
  ['Sovereigns guest purchases', 'tests/markets-online.mjs', relayArgs],
  ["Sovereigns trade roads and settlements", "tests/provinces.mjs"],
  ['Frontier co-op garrisons and chest claims', 'tests/outposts-online.mjs', relayArgs],
  ['Frontier enemy camps, AoE and shared caches', 'tests/outposts.mjs'],
  ['Frontier coffer tiers and equipment', 'tests/coffers.mjs'],
  ['Frontier charts by realm','tests/realm-chart.mjs'],
  ['Frontier zone banner and birds','tests/sky-motion.mjs'],
  ['Emberfall caves and dragon', 'tests/wyrm.mjs'],
  ['Projectile ordering, collisions and expiry', 'tests/projectile-sim.mjs'],
  ['Combat art, hazard geometry and ORISON cast rails', 'tests/combat-visibility.mjs'],
  ['ORISON combat, projectile fan and reset online', 'tests/combat-online.mjs', relayArgs],
  ['ORISON Helix objectives and wipe', 'tests/helix.mjs'],
  ['Helix traversal and Void March', 'tests/march.mjs'],
  ['Void March multiplayer claims', 'tests/march-online.mjs', relayArgs],
  ['Shared Emberwatch start and five legacy gates', 'tests/homeland-gates.mjs'],
  ['ORISON timing, mixer and transitions', 'tests/orison.mjs'],
  ['ORISON host and guest soundtrack', 'tests/orison-online.mjs', relayArgs],
  ['Kiln audio online', 'tests/kiln-audio.mjs', relayArgs],
  ['Emberfall geared dragon playthrough', 'tests/vaelrath-play.mjs'],
  ['Emberfall clock, scouting and ferry', 'tests/horizon.mjs'],
  ['Emberfall cloaks and talent refunds', 'tests/wardrobe.mjs'],
  ['Emberfall Warrior charge and effects', 'tests/onslaught.mjs'],
  ['Emberfall jump and descent', 'tests/vault-leap.mjs'],
  ['Emberfall underground pits and guest falls', 'tests/underpit.mjs'],
  ['Emberfall travel during falls', 'tests/fall-travel.mjs'],
  ['Emberfall world chart and fog', 'tests/atlas.mjs'],
  ['Emberfall fortress, roads and brands', 'tests/blackwake.mjs'],
  ['Dungeon casts and recovery', 'tests/vault-motion.mjs'],
  ['Residents, travellers and companions', 'tests/residents-motion.mjs'],
  ['Raid and field attack animation', 'tests/field-motion.mjs'],
  ['Mounted forest skirmishes on host and guest', 'tests/hunts.mjs', relayArgs],
  ['Blood and gore on host and guest', 'tests/gore.mjs', relayArgs],
  ['Living World day and night', 'tests/day.mjs'],
  ['Living World passages and hazards','tests/living-world.mjs'],
  ['Living World hero motion and wings', 'tests/living-rig.mjs'],
  ['Grounded hero stride and foot contact', 'tests/ground-gait.mjs'],
  ['Hero and helm turning continuity', 'tests/turning.mjs'],
  ['Town signs and distant party members', 'tests/town-labels.mjs'],
  ['Heraldry armour and body silhouettes', 'tests/heraldry.mjs'],
  ['Crossroads roadside events and combat', 'tests/crossroads.mjs'],
  ['Wayfinder saves and quest directions', 'tests/wayfinder.mjs'],
  ['Terraces swing timers and progression', 'tests/cadence.mjs'],
  ['Underroads skylights and basalt steps', 'tests/skylights.mjs'],
  ['Chasms and rope bridges', 'tests/chasms.mjs'],
  ['Terraces plateau and basin crossings', 'tests/terraces.mjs'],
  ['Terraces merchant illustrations', 'tests/shop-icons.mjs'],
  ['Terraces portrait status and sound menu', 'tests/effects.mjs'],
  ['Terraces stationary pointer and projected hover', 'tests/pointer.mjs'],
  ['Dominion shipyards and Crown reliquaries', 'tests/dominion.mjs'],
  ['Dominion arena waves and Death Knight', 'tests/blackknight.mjs'],
  ['Dominion city gates and districts', 'tests/bourgs.mjs'],
  ['Dominion Vesperra cable road', 'tests/pilots.mjs'],
  ['Dominion lantern, bell and clockwork wings', 'tests/annexes.mjs'],
  ['Dominion Covenant shrines and Maw chapels', 'tests/sanctums.mjs'],
  ['Highcliff Sunken Crown bridge layers', 'tests/crown.mjs'],
  ['Highcliff lantern strikes', 'tests/lantern.mjs'],
  ['Highcliff cliff traversal and projection', 'tests/scarps.mjs'],
  ['Wildfire melee and stealth','tests/blades.mjs'],
  ['Wildfire equipment layout','tests/kit-layout.mjs'],
  ['Equipment sources, boundaries, probabilities and class stats', 'tests/treasure-tables.mjs'],
  ['Personal equipment journal, field kill and recovery', 'tests/treasure-book.mjs'],
  ['Elite equipment sources and ownership', 'tests/elite-treasures.mjs'],
  ['Dungeons and arena, equipment and room ownership', 'tests/dungeon-treasures.mjs', relayArgs],
  ['World caches, sea creatures, boarding and Sunken Crown equipment', 'tests/world-treasures.mjs'],
  ['Kiln and Helix equipment, repeat clears and objectives', 'tests/raid-treasures.mjs'],
  ['Rare finds, probabilities and eligibility', 'tests/spoils-rates.mjs'],
  ['Rare finds, payroll and spirit pack', 'tests/spoils.mjs'],
  ['Rare finds, assists and reconnect', 'tests/spoils-online.mjs', relayArgs],
  ['Field loot, auras and attack sounds','tests/field-loot.mjs'],
  ['Shattering · the three world events', 'tests/shattering.mjs'],
  ['Shattering · host and guest online', 'tests/shattering-online.mjs', relayArgs],
  ['Shattering · roaming storm titan', 'tests/titan.mjs'],
  ['Shattering · coordinated garrisons', 'tests/tactics.mjs'],
  ['Shattering · elemental interactions', 'tests/elements.mjs'],
  ['Shattering · powder and cover', 'tests/ruin.mjs'],
  ['Wildfire sound bank','tests/foley.mjs'],
  ['Wildfire solo destruction', 'tests/kindling.mjs'],
  ['Wildfire shared destruction','tests/kindling-online.mjs',relayArgs],
  ['Highlands painted mountain ranges', 'tests/ranges.mjs'],
  ['Highlands projection across sixteen locations', 'tests/highlands.mjs'],
  ['Highlands terrain fields', 'tests/landforms.mjs'],
  ['Highlands attacks, abilities and summons', 'tests/altitude-attacks.mjs'],
  ['Highlands hostile projectiles and pursuit', 'tests/altitude-hostile.mjs'],
  ['Highlands healing, revives and loot', 'tests/altitude-support.mjs'],
  ['Highlands combat and movement online', 'tests/altitude-online.mjs', relayArgs],
  ['Skybreak surface geometry, footprint and projection', 'tests/surfaces.mjs'],
  ['Skybreak walking, elevation, occlusion and debug display', 'tests/elevation.mjs'],
  ['Skybreak aiming and elevated spells', 'tests/elevation-aim.mjs'],
  ['Skybreak elevation online', 'tests/elevation-online.mjs', relayArgs],
  ['Regional scenery and clipping','tests/scenery.mjs'],
  ['Mainland shores and offshore islands','tests/shore.mjs'],
  ['Gloamspine passes, flight and routes','tests/gloam.mjs'],
  ['The Rift prologue, first visit and replay','tests/prologue.mjs'],
  ['Horizons map jumps, seals and bosses','tests/horizons.mjs'],
  ['Sky relay and buried bells','tests/resonance.mjs'],
  ['Character creation and restyling','tests/atelier.mjs'],
  ['Privateers guest boarding and upgrades','tests/privateers.mjs',relayArgs],
  ['Glasswater guest navigation online','tests/glasswater-online.mjs',relayArgs],
  ['Starless Trench, river swimming and shipwright','tests/starless.mjs'],
  ['Glasswater swimming and pirate treasure','tests/glasswater.mjs'],
  ['Vesperra voyages and shipwreck','tests/vesperra.mjs'],
  ['Regalia and awakened legendaries','tests/regalia.mjs'],
  ['Abilities and spellbook illustrations','tests/ability-art.mjs'],
  ['Nightgate survey and equipment','tests/nightgate.mjs'],
  ['Nightgate raid and Warren bridge online','tests/nightgate-online.mjs',relayArgs],
  ['First Light healer, classes, travel and Works','tests/first-light.mjs'],
  ['Moonglass items, stats, damage, spellbook and bow','tests/moonglass.mjs'],
  ['First Light healer and Works online','tests/first-light-online.mjs',relayArgs],
  ['Guest seat ownership between tabs', 'tests/seats.mjs'],
  ['network: local characters and hosting', 'tests/characters.mjs', relayArgs],
  ['network: Crossroads returning guest', 'tests/visitors.mjs', relayArgs],
  ['Earthworks solo and campaign restoration', 'tests/earthworks.mjs'],
  ['network: Personal skills and movement prediction', 'tests/training-online.mjs', relayArgs],
  ['network: Dry Wood personal repairs and shared stores', 'tests/dry-wood-online.mjs', relayArgs],
  ['network: Earthworks party and reconnect', 'tests/earthworks-online.mjs', relayArgs],
  ['Towns housing, commerce and storage', 'tests/towns.mjs'],
  ['network: Towns residents and shared chests', 'tests/towns-online.mjs', relayArgs],
  ['network: Shared camp and party experience', 'tests/party-camp.mjs', relayArgs],
  ['network: four players, bad lines, coming back', 'tests/reconnect.mjs'],
  ['network: host + guest via relay', 'tests/net-test.mjs', [...relayArgs, '--only', 'play']],
  ['dungeon online', 'tests/covenant.mjs', [...relayArgs, '--only', 'onlineDungeon']],
  ['talent trees (data)', 'tests/talents.mjs'],
  ['talents in play: points, tiers, effects, reset', 'tests/talents-play.mjs'],
  ['guarded chests, dungeon, saving', 'tests/covenant.mjs', ['--only', 'soloDungeonAndSave']],
  ['lobby: host and join from the title screen', 'tests/lobby-test.mjs', relayArgs],
  ['arena boons and guest potions', 'tests/ember.mjs', relayArgs],
  ['Frostfall: talents, weapon arts and the Belfry online', 'tests/frostfall.mjs', relayArgs],
  ['classes: picking and damage', 'tests/covenant.mjs', ['--only', 'classes']],
  ['classes: unique abilities', 'tests/covenant.mjs', ['--only', 'uniqueAbilities']],
  ['weather, XP, dungeon entrance', 'tests/covenant.mjs', ['--only', 'worldRules']],
  ['Armored Matriarch online', 'tests/matriarch.mjs', [...relayArgs, '--only', 'online']],
  ['The Ancient One: scene, attacks, reward', 'tests/ancient.mjs', ['--only', 'solo']],
  ['The Ancient One online', 'tests/ancient.mjs', [...relayArgs, '--only', 'online']],
  ['flying, sky, caves online', 'tests/realms.mjs', [...relayArgs, '--only', 'online']],
  ['the war online', 'tests/war.mjs', [...relayArgs, '--only', 'online']],
  ['quests, mounts and the raid online', 'tests/factions.mjs', [...relayArgs, '--only', 'online']],
  ['network: hidden host window', 'tests/net-test.mjs', [...relayArgs, '--only', 'hidden']],
  ['the Lantern Warren: halls, bosses, reward', 'tests/warren.mjs'],
  ['rivers, bridges, the city, uncut trees', 'tests/land.mjs'],
  ['same seed -> same world', 'tests/world-determinism.mjs'],
  ['Deep Wilds and guarded caches', 'tests/deep-wilds.mjs'],
  ['code structure and agent guide', 'tests/structure.mjs'],
];
const filter = process.argv[2]?.toLowerCase();
const todo = suites.filter(([name]) => !filter || name.toLowerCase().includes(filter));
if (!todo.length) { console.error(`No suite matches "${filter}". Suites:\n- ${suites.map(s => s[0]).join('\n- ')}`); process.exit(1); }
const jobs = Math.max(1, Number(process.env.TEST_JOBS) || Math.min(4, Math.floor(os.cpus().length / 2)));

const t0 = Date.now(), seconds = since => ((Date.now() - since) / 1000).toFixed(1) + ' s';
// The server first: if it can't start, nothing else is left running.
const server = await createServer({ server: { port: 5199, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const relay = spawn(
  process.execPath,
  ['server/relay.js', '--lag'],
  { env: { ...process.env, PORT: String(RELAY_PORT) }, stdio: 'ignore' },
);
let relayGone = null; // why the relay stopped, if it did before the end
relay.on('exit', (code, signal) => { relayGone ??= `exit ${code ?? signal}`; });
const answers = () => new Promise(r => net.connect(RELAY_PORT, '127.0.0.1').on('connect', function () { this.destroy(); r(true); }).on('error', () => r(false)));
for (const t = Date.now(); !(await answers());) {
  if (relayGone || Date.now() - t > 15000) {
    console.error(`The test relay did not start (${relayGone || 'no answer within 15 s'}).`);
    relay.kill();
    process.exit(1);
  }
  await new Promise(r => setTimeout(r, 100));
}
const url = server.resolvedUrls.local[0];

// Async on purpose: the dev server lives in this process and must keep answering while tests run.
const failed = [];
function run([name, file, extra = []]) {
  return new Promise(resolve => {
    const start = Date.now();
    let out = '';
    const p = spawn(process.execPath, [file, url, ...extra]);
    for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; });
    p.on('close', code => {
      console.log(`${code === 0 ? 'ok    ' : 'FAILED'} ${seconds(start).padStart(7)}  ${name}`);
      if (code !== 0) failed.push([name, out]);
      resolve();
    });
  });
}
// Limit concurrent multi-browser suites on smaller machines.
const online = ([name, , args]) => name.startsWith('network:') || args?.includes('--relay');
const netJobs = Math.max(1, Number(process.env.TEST_NET_JOBS) || (os.cpus().length >= 12 ? 2 : 1));
const pool = (list, width) => {
  const queue = [...list];
  return Promise.all(Array.from({ length: width }, async () => { while (queue.length) await run(queue.shift()); }));
};
await pool(todo.filter(s => !online(s)), jobs);
await pool(todo.filter(online), netJobs);

await server.close();
const relayLost = relayGone;
relay.kill();
if (relayLost) failed.push(['the test relay', `It stopped during the run (${relayLost}), so online suites could not connect.`]);
for (const [name, out] of failed) console.error(`\n--- ${name} ---\n${out.trim()}`);
console.log(failed.length ? `\nFAILED: ${failed.map(f => f[0]).join(', ')} (${seconds(t0)})` : `\nAll ${todo.length} test suites passed in ${seconds(t0)}`);
process.exit(failed.length ? 1 : 0);
