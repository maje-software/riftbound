# RIFTBOUND: guide for AI agents

Browser action RPG (canvas 2D, no framework), Sovereigns online edition. Plain ES modules, bundled by Vite.

**How to use this file:** find your task in "Where do I change…", open only those files, follow the rules, run the tests.
Every file in `src/` starts with a one-line comment saying what it is for. Don't read the whole codebase.
Writing quests or dialogue: read `STORY.md` first. Keep this file up to date as part of every change.

## What the game is now

The player picks one of six classes (Warrior, Necromancer, Mage, Shadowstalker, Hemomancer, Ranger) and a race, explores, and can pledge at the court of Valedorn or Caelune. **The main goal is the faction storyline**
(eight chapters per side, ending in the raid on Seraphel); the panel "YOUR PURPOSE" always shows its next step (`mainGoal()` in
`ui/hud.js`). The world includes the war for five banners, two disputed territories, four dungeons, optional bosses, rare beasts, gods, mounts, shops, sky and caves.

Decisions that are easy to undo by mistake:

- **Quest dialogue** uses wordless oscillators and animated portrait mouths: one short blip per syllable while the voice
  walks through the text (`voiceOn()` in `ui/dialogue.js`, `murmur()` in `audio/voices.js`), and a two-note chime as a talk
  opens. These blips were lost once and asked back. Keep browser speech synthesis and recorded greetings out of conversations.
- **Menus, conversations and the pause screen keep the sound on** (`updateAudio()` in `audio/audio.js`): the volumes in Options must be
  audible while you set them, and quest givers murmur as they talk. Only death, the end screen, a hidden window and N silence it.
- **The Ember Shards, the beacon and the Rift Warden are gone on purpose.** Old saves still load.
- **No friendly fire.** A party always serves the same side. Up to four players, all in Europe (about 100 ms lag).
- **Online, nothing may be lost silently.** Snapshots are deltas, numbered (`n`), and guests answer with the last one they got (`ak`):
  a gap or silence means a full resend (`resync()` in `net/host.js`). The relay never drops messages (it cuts a connection that
  floods or can't keep up instead), the client reconnects by itself, and the host gives a returning guest its own character
  by its seat key (`net/seat.js`). A relay that dropped messages under load was why guests froze for good with 3–4 players.
- **When everybody online is cut off at the same moment, read the relay's log first** (`fly logs`, `fly machine status`):
  the relay keeps its rooms in memory, so whatever stops it cuts every player off, and they are back a few seconds
  later. Fly.io stops it after every five minutes of running as long as the account has no payment card ("Trial machine
  stopping" in its log); the packets and the relay's strength had nothing to do with that. `debug.packets` says it in the
  browser too: why the connection was lost, what the relay answered, and "THE RELAY HAS STARTED ANEW" (`boot` in its welcome).
- The atlas (G) has **no list of waypoints**: one travels by clicking on the map.
- Bosses must punish running in circles: they aim ahead (`encounters/predict.js`), and every hit must have a visible warning first.
- Forests were thinned several times on request (`TREE_DENSITY`); don't add trees without being asked.
- **Roadside stops come half as often as at first**, on request (`reset()` in `encounters/roadwatch.js`: the road stays
  empty for 250 s by day and 186 s at night). With 35 and 18 s Ada's cart was back almost as soon as it had left.
- **What blocks on a mountain is the rock of its pictures, and a mountain stops shots.** A range has one circle per foot
  (`buildRelief()` in `world/relief.js`), and its pictures are plates over several feet. A circle blocks only where the
  picture of its face stands on it (`footBlocks()`; the outline of every picture is in `world/ridgeProfiles.js`, written by
  `node scripts/ridge-profiles.mjs`: run it after changing a ridge sheet). The whole circles blocked at first: bare ground,
  and later the loose stones laid on every circle (`footSlab()` in `render/ridgeDepth.js`), was a wall between two faces of
  a run that goes north, where one saw the way through. Asked for three times: where ground shows between two pictures, one
  walks through. Where two wide faces meet, the rock painted between them blocks as a circle of its own (`peakJoints`).
  Of that rock only the lower 55 % of each column blocks (and all of it in front of the face's place in the depth
  order): a peak points up, and one walks behind it, asked for at a tall green spire.
  The plan of which picture stands where is made for blocking after the regions' borders are final (`planFaces()`,
  called after `enableBorders()` in `world/passes.js`): made before, the feet near a border blocked by the outline of
  another picture than the one drawn (east of Rimeglass, an invisible wall on the stones). The stones are drawn only in
  front of the picture's crest (`crest()` in `render/ridgeDepth.js`): behind a low or slanting face they lay in plain sight.
  Mount Hoarfrost's bands follow the outline of its picture (`HOARFROST` in `world/map.js`). `debug.walls` fills what
  really blocks over the pictures. Cover asks the same rock (`rockAt()`, used by `obstructed()` in `combat/altitude.js`),
  at any height: shots break on it.
- **Whoever is behind a mountain is seen through it**: the ranges and the Gloamspine by `maskedFace()` in
  `render/ridgeDepth.js`, Mount Hoarfrost (painted on the ground, so a flying hero hung in front of it) by `windows()`
  in `render/mountain.js`.
- **A building's lit windows have an allowance of their own** (`homesLeft` in `render/sunlight.js`, two draws a building).
  They shared the 92 pools of light with everything else, 26 when zoomed out or in flight, and came last: most of
  Lumenfall and Highcrown stood dark as soon as one flew up.
- Aurora curtains and their star overlay are removed from all zones.
- **The Pale Exile's snowstorms are rare**, on request: one in a quarter to half an hour, about three minutes long
  (`CALM`, `BLOW` in `world/snowstorm.js`). `debug.snowstorm` brings one at once.
- **Nothing wild appears inside a town's walls.** The creeping shadows of the Shadow Wastes stop at a refuge
  (`creeper()` in `render/ambience.js`), and a stronghold's refuge reaches its farthest wall (`wallReach()` in
  `world/refuges.js`: with a fixed radius Lumenfall's east end had none, and night hunters appeared there).
- **A warning leaves its safe part unpainted.** A ring's safe middle, the floor the light has not taken in the Maw and the
  safe places of the Ancient One's Frozen Time are circles of their own (`moveTo`, then `arc` from 0 to 6.283) under
  `fill('evenodd')`. `arc(…, 0, 6.283, true)` is a sliver, not a circle: it left the middle filled, and nobody could see
  where to stand.
- **The title video has no `autoplay` on purpose.** A line in `index.html` starts it, except on test pages (`__fastGround`),
  which never load it: decoding it in every test browser starved GitHub's test machine and failed the network tests.
- **Frame time never runs backwards** (`frame()` in `core/loop.js`), and the camera zoom only eases toward its target
  (`updateZoom()` in `render/flight.js`). Online, a late frame can carry an earlier time than the worker timer's last one:
  a negative step swung the zoom through zero, and a zoom near zero froze the page (it drew most of the map). Slow
  machines got this all the time, GitHub's included.
- **`npm test` runs the network suites at the end, one at a time on a machine with fewer than 12 threads**
  (`tests/run-all.mjs`; two at a time on a larger one, `TEST_NET_JOBS` sets the number): two of them side by side (six
  game pages) put GitHub's 4-core machine so far behind that their timing checks failed.
- **Firefox paints with the graphics card only on conditions, and the game keeps each of them** (the top of the second
  half of `render/canvas.js`; every one was read in Firefox's source and measured). Breaking one costs nothing in Chrome
  and a third to a half of the frames in Firefox:
  - only 200 canvases get a place on the card, first come, first served: **every canvas comes from `stillCanvas()` or
    `liveCanvas()`**, never from `document.createElement('canvas')` (`tests/structure.mjs` refuses it). The sprites took all
    places before, and the screen was painted by the processor (28 fps where it is now 60);
  - a canvas that meets mostly new shapes in 30 % of its frames loses its place for good: live canvases are given frames
    that cost nothing (`vouch()`), 400 when new and four after each frame painted;
  - **one scale for both directions** (`setZoom()`: `canvas.width / W`, also for the landscape sheet and the shore patch).
    A canvas is a whole number of pixels wide and high, so its width and height rarely scale alike, and under such a
    transform no stroke is drawn by the card (a crowd ran at 40 fps instead of 57 at any quality below full);
  - **no `setLineDash`, and no gradient or pattern as `strokeStyle`, in what is drawn each frame**: use `render/dashes.js`,
    or fill the shape (`ribbon()` in `render/caves.js`). Such a stroke, when it is large, sends the rest of that frame to
    the processor (the coast ran at 40 fps, the caves at 45). Maps and baked sprites may use them: they are still canvases.



## Where do I change…

| Task | File(s) in `src/` |
|---|---|
| Village crossings, contour lines and ridge masks (the window around whoever is behind a range, the loose stones under every foot) | `render/contours.js`, `render/roadStone.js`, `render/ridgeDepth.js`, `render/ridgeLight.js` |
| Discoverable dungeon entrances | `world/expeditions.js`, `render/doorways.js`, `render/expeditionPins.js` |
| Kiln collapse and Vorrakai | `encounters/triskel.js`, `render/kiln.js`, `render/throats.js`, `audio/kiln.js` |
| Shore sounds and wave sets | `audio/surf.js` |
| Low flight, wing rescue, chasm death, fragile crossings and natural hazards | `world/air.js`, `world/faults.js`, `player/precipice.js`, `player/flight.js`, `render/flight.js`, `render/chasms.js` |
| Pale Run sea channel, coastal water and ruins | `world/sound.js`, `world/continent.js`, `render/littoral.js`, `render/tidewater.js` |
| Overworld arches, vaults, deck collision and line of sight (mountains are cover: `rockAt()` in `world/relief.js`) | `world/spans.js`, `render/spans.js`, `world/elevation.js`, `world/collision.js`, `combat/altitude.js` |
| A class or race (stats, ability and talent names, costs, cooldowns) | `player/origins.js` |
| Palace stairs, garrisons and the three interiors | `encounters/ascent.js`, `render/blackwakeRooms.js`, `render/bloodVortex.js` |
| Weapon and accessory rules | `items/loadout.js`, `audio/foleyKeys.js`, `tests/quiver.mjs` |
| Blood Court, royal guard and lethal platform edges | `world/bloodCourt.js`, `world/brinks.js`, `encounters/hemon.js`, `encounters/hemon.draw.js`, `render/bloodRegalia.js`, `render/crimsonHall.js` |
| Additional regional props in the wilderness atlas | `render/trailcraft.js` |
| Hollow Archive geometry, chapters, adjudication and art | `world/archive.js`, `encounters/archive.js`, `encounters/archive.draw.js`, `render/witness.js`, `render/archiveHall.js`, `render/archiveCraft.js`, `render/archiveVault.js` |
| Gullwatch Lantern and Dewthorn Grotto | `world/wayhouses.js`, `encounters/refuges.js`, `encounters/refuges.draw.js`, `render/wayhouseArt.js`, `render/waykeepers.js` |
| Burrows and night creatures | `world/burrows.js`, `render/hares.js`, `encounters/nocturne.js`, `encounters/nocturne.draw.js` |
| Sunken Crown portals, raid backdrops and moving floors | `render/gyre.js`, `render/watchers.js`, `render/turnstones.js`, `render/underhall.js` |
| First gold pickup | `items/loot.js`, `audio/firstCoin.js`, `render/gold.js` |
| Spellbook and party damage | `ui/spellbook.js`, `ui/meter.js` |
| Moonglass Reach drops and models | `items/reach.js`, `render/moonglass.js` |
| Hemomancy effects and companions | `render/crimson.js` |
| Ultimates and leading-tree skills | `player/ultimates.js`, `player/signatures.js` |
| Cinderclock Works | `world/works.js`, `encounters/works.js`, `encounters/works.draw.js` |
| Hearthmere contracts | `quests/book/expeditions.js` |
| The saved day clock, night hunts, patrols and score | `world/day.js`, `render/morrow.js`, `render/townsfolk.js`, `audio/evening.js` |
| Sun and moon shadows, terrain exposures, lighting and weather | `render/sunlight.js`, `render/hills.js`, `render/weather.js`, `render/ambience.js` |
| Ritual and void bosses, shared timing and aim | `render/abyssal.js`, `render/singularity.js`, `render/choreography.js` |
| Warren, Belfry and Works encounter art, poses and articulated pieces | `render/vaultKeepers.js`, `render/vaultMotion.js`, `render/vaultParts.js` |
| Travellers, traders and summoned companions | `render/wayfarers.js`, `render/retinue.js` |
| Zone details (the small things on the ground of every region, kept as pictures on one sheet) and boss animation | `render/field.js`, `render/regalia.js` |
| Keyboard and mouse bindings | `ui/bindings.js` |
| What an ability does | `player/abilities/warrior.js`, `player/abilities/necromancer.js`, `player/abilities/mage.js`, `player/abilities/shadowstalker.js`, `player/abilities/hemomancer.js` (healer with two sworn companions), `player/abilities/ranger.js` (bow and wolf) |
| Parts shared by all abilities | casting, healing, projectiles: `player/spells.js` · hitting, stun, slow, poison, aiming: `player/strike.js` |
| Ground effects (banner, meteor, smoke…) / summoned minions | `player/zones.js` / `player/minions.js` |
| How abilities, zones and minions look | `render/abilities.js` (the player models: `render/players.js`; the classes' shots in flight: `render/bolts.js`) |
| Walking, dash, the movement of each class's 5th ability, own-player timers | `player/movement.js` |
| Damage dealt: blade, crits, aggro, killing an enemy | `player/combat.js` |
| Damage taken, defense | `player/damage.js` |
| Going down, revive, respawn, team wipe | `player/death.js` |
| XP, levels, stats, quests | `player/progress.js` |
| Talents: one point per level, three spec trees per class / the trees themselves (names, ranks, what each gives) | `player/talents.js` / `player/talentTrees.js` |
| What `E` does and its hint | `player/interact.js` |
| Debug keys: L takes 8% of a target's max health (0.3 s cooldown), K immune to damage | `player/cheats.js` |
| Console debug channels (`debug.fps`, `debug.packets`, `debug.canvas`, `debug.help` in DevTools): the registry / frame timing / network messages / canvas draw calls / your position (`debug.pos`, `debug.here()`) / switches that leave a part out (`debug.noweather`, `debug.nohud`, `debug.noworld`) or try another way (`debug.gldrape`, `debug.glsprites`) or bring a snowstorm on (`debug.snowstorm`) / what really blocks on the mountains, over their pictures (`debug.walls`) | `debug/console.js` / `debug/fps.js` / `debug/packets.js` / `debug/canvas.js` / `debug/position.js` / `debug/experiments.js` / `debug/walls.js` |
| Loot tables, pickups, currency | `items/loot.js` |
| Personal combat drops and quests found on enemies | `items/field.js`, `render/fieldDrops.js`, `quests/book/finds.js` |
| Enemy aura warnings, afflictions and rare beast poses | `enemies/auras.js`, `render/curse.js`, `render/wildCourt.js` |
| Boss attack materials, ashfall, plant eruptions and their sounds | `render/spellfront.js`, `render/ashfall.js`, `render/groveSpells.js`, `audio/encounterCues.js` |
| Relics, rarity, equipping, potions | `items/gear.js` |
| Vesper's shop / forge, quest claims, fast travel | `items/shop.js` / `items/forge.js` |
| Regular enemies / cows / dogmonkeys | `enemies/mobs.js` / `enemies/cows.js` / `enemies/dogmonkeys.js` |
| N'Zhaloth | `encounters/ritual.js` + `encounters/ritual.draw.js` |
| Blood God Amathis | `encounters/blood.js` + `encounters/blood.draw.js` (the animated model of Amathis and its mirrors: `encounters/amathis.draw.js`) |
| Black Death arena | `encounters/arena.js` + `encounters/arena.draw.js` |
| NULL | `encounters/null.js` + `encounters/null.draw.js` |
| Armored Matriarch (bear and cubs) | `encounters/matriarch.js` + `encounters/matriarch.draw.js` (strength per dead cub: `MATRIARCH_FURY`; what living cubs give her: `BLESSING`; sleeping when nobody comes near: `SLUMBER`; place: `MATRIARCH_DEN` in `core/constants.js`) |
| Where a player will be in a moment (aiming ahead) | `encounters/predict.js`: `watchPlayers(dt)` every tick, then `ahead(avatar, seconds, arena)` |
| The Ancient One (the Matriarch's death scene and last phase) | `encounters/ancient.js` + `encounters/ancient.draw.js` |
| Verdant Covenant dungeon | `encounters/dungeon.js` + `encounters/dungeon.draw.js` |
| The dungeon's entrance: arch, vines, guards' looks | `encounters/gate.draw.js` (place: `DUNGEON_GATE` in `core/constants.js`; its trees and stones: `world/map.js`; guards: `encounters/dungeon.js`) |
| How hard all bosses hit, how fast their shots fly | `BOSS_DAMAGE`, `BOSS_SHOT_SPEED` in `core/constants.js` |
| The raid: The Cleansing Maw, Seraphel | `encounters/maw.js` + `encounters/maw.draw.js` (its halls: `world/sanctuary.js`; door: `MAW_GATE` in `core/constants.js`). The exterior uses `choir-nave.webp`, `maw-plaza.webp` and the flanking `east-*.webp` plates in public/assets. Keep the portal upright in the scenery pass and the paving on the terrain. |
| Warning shapes that then strike (circle, cone, line, wave, pool…) | `combat/shapes.js`: `shape({…})`; looks: `render/shapes.js` |
| Frontier expeditions, Starfall | `encounters/frontier.js` + `encounters/frontier.draw.js` (the creatures' looks: `encounters/frontierFoes.draw.js`) |
| The list of all bosses and events, what each can define | `encounters/fights.js`; how they are drawn: `render/encounterArt.js` |
| Which fights block each other | `encounters/rules.js` |
| Bullets and other things that hit players | `combat/hazards.js` |
| Biome borders and blending | `world/regions.js` (sizes: `core/constants.js`) |
| Placing landmarks, NPCs, enemies, trees, rocks | `world/map.js` |
| Chests and guards / waypoints / lore, caches, wildlife | `world/chests.js` / `world/waypoints.js` / `world/discoveries.js` |
| Rivers and bridges: course, width, what is water, the way across | `world/rivers.js`; how they look: `render/rivers.js` |
| Hearthmere (the friendly city): walls, houses, people, trader; the roads | `world/city.js`; how it looks: `render/city.js` (the grander buildings, also used in the two faction cities: `render/townhouses.js`) |
| **The homelands** where the other races begin (Thornglade, Cairnmoor, Ashfall Vale, Gullrest Isle, the Crooked Claw): camps, elders' places, low-level packs, the isles' plants, the ferry, placing a new hero at home / their looks / the elders / their first tasks (`homeland:`, `attune:`, `opens:`) | `world/homelands.js` / `render/homelands.js` / `quests/cast/homelands.js` / `quests/book/homelands.js` (the camps' districts, with `level`, `home` and `camp`, and the isles' outlines: `world/relief.js`) |
| **The Southern Reaches** (the five homelands as regions of their own, south of the old continent): each region's beasts, outposts, lore stones, chests and scenery / the scenery's looks / their woods / their ground colours / their beasts' pelts | `world/southlands.js` / `render/southlands.js` (baked in `encounters/frontier.draw.js`) / `SOUTH_WOODS` in `world/map.js` / `southGround()` in `render/terrain.js` / `coats` in `render/wildFur.js` and the dispatch in `render/wildlings.js` (the regions: `SOUTH_SPLITS` in `world/regions.js`; the coast between the two seas: `southLand()` in `world/relief.js`) |
| Reputation with the homeland factions and Hearthmere: ranks, earning it (quest `reward.rep`, kills in a homeland), what the quartermasters' wares need | `player/standing.js` (the wares: `QUARTERMASTERS` in `items/vendors.js`) |
| **Emberwatch, the starting area** around the spawn: cottages, palisade, campfire, Warden Hale's place (her tasks: `quests/book/roads.js`, `prologue: true`) | `world/emberwatch.js`; how it looks: `render/emberwatch.js` |
| The layers: ground, sky, caves (which y is where) | `world/layers.js` (offsets: `SKY`, `DEEP` in `core/constants.js`) |
| Flying (hold space): speed, height, landing | `player/flight.js`; wings and zoom: `render/flight.js` |
| The sky: islands, wind rings, guards | `world/sky.js`; how it looks: `render/sky.js` |
| The caves: mouths, halls, tunnels, chasms, veins | `world/caves.js`; how they look: `render/caves.js` (mouths on the map: `render/outlands.js`) |
| High ledges (only reachable by flying) | `world/ledges.js`; how they look: `render/outlands.js` |
| E in the sky and the caves: entrances, mining, rings, Aeris | `world/exploring.js` |
| Creatures of the sky and the caves: looks | `render/realmMobs.js` |
| **The two faction cities**: plan, streets, buildings, walls, what is solid | `world/strongholds.js`; looks: `render/strongholds.js`, fountains, statues and other sights: `render/sights.js` |
| Elite guards, rare beasts, the dead of the March, story foes: numbers / moves / looks | `enemies/roster.js` / `enemies/elites.js` / `render/elites.js` |
| When and where rare beasts appear, who stands guard | `enemies/rares.js` (what they drop: `items/trophies.js`) |
| **Quests and storylines**: the texts, steps and rewards | `quests/book/dawn.js` (Legion), `quests/book/veil.js` (Court), `quests/book/roads.js` (everybody, mounts) |
| The people: who they are, where they stand, what they say, secrets | `quests/cast/dawnhold.js`, `quests/cast/veilspire.js`, `quests/cast/wanderers.js` (all together: `quests/people.js`); looks: `render/people.js` |
| How quests work (kinds of steps, counting, rewards) / conversations and answers | `quests/journey.js` / `quests/talk.js` |
| The box with the talking portrait, SPACE, the pace of the voice / the blips per syllable and the opening chime | `ui/dialogue.js` / `audio/voices.js` |
| Things in the cities that answer to E (fountain, ducks, graves…) | `quests/curios.js` |
| Things to pick up for quests, shrines, people and riders in the world | `render/quests.js` |
| The gods: devotion, ranks, prayers, offerings, the grace that catches a killing blow, which deeds please whom (`DEEDS`, `pleases()`) | `player/faith.js` (explained in the guide, H → Gods) |
| Mounts: speed, who may ride when / looks | `player/mounts.js` / `render/horses.js` |
| Shops: what each trader sells / tonics | `items/vendors.js` / `items/tonics.js` |
| Decorations of the Deathless March | `render/marchland.js` |
| The war: banners, sieges, reinforcements, orders to the squads | `encounters/war.js`; names and places: `world/front.js` |
| Soldiers: strength, marching, who they fight, escorts | `enemies/soldiers.js` |
| Pledging, orders from the commanders, ranks, stores, the envoy | `player/service.js` |
| Strongholds, banners, soldiers, travellers on the roads: looks | `render/war.js` |
| Baking a drawing into a sprite (never cut off at the edges) | `render/sprites.js` |
| How many trees / how close two may stand | `TREE_DENSITY` in `core/constants.js` / `TREE_GAP` in `world/map.js` |
| Collision | `world/collision.js` |
| Zone ambience, in some parts of each zone (creeping shadows in the Shadow Wastes, mist, spore-jellies, floating shards, flame jets, ghost-lights, butterflies) | `render/ambience.js` |
| The big scenery of the harsh regions (basalt columns, thorn brambles, broken colonnades; they replaced most crystals) | `render/outcrops.js` (baked in `encounters/frontier.draw.js`) |
| Weather per biome and time of day, lightning, blizzard during a fight (`storm` in its description object) | `render/weather.js` |
| The Pale Exile's snowstorms: how often, how long, how hard right now (the host's clock, saved and sent like the hour) / how they look (`drawSnowstorm()`, the gusts) / their wind | `world/snowstorm.js` / `render/weather.js` / `audio/gale.js` |
| The snow mountain: its picture and the window around whoever is behind it | `render/mountain.js` (place and solid outline, `HOARFROST`: `world/map.js`) |
| Painted scenery, ground textures and props | `render/landscape.js` |
| Ground pigments and background texture generation | `render/terrain.js` / `render/terrain.worker.js` |
| Animated hero rigs and equipment | `render/hero.js`, `render/wardrobe.js`, `render/limbs.js` |
| Equipment materials and weapon profiles | `render/livery.js`, `render/heldWeapons.js`, `render/classKit.js`, `render/castArt.js` |
| The equipment preview and matching HUD portraits | `ui/ribbon.js`, `ui/medallions.js`. Keep portraits, `ui/atelier.js` and field actors on the same public `equippedLook` snapshot from `player/origins.js`. Never use the local bag to dress a guest. |
| Grounded foot contacts, inertia, banking, recoil and the two-bone reach solver | `render/kinematics.js`, `render/gesture.js` |
| Six Matriarch wing silhouettes, flight strokes and cosmetic trim | `render/pinions.js`, `render/players.js`. The Graphics option is viewer-local. Remote heroes send only three appearance bits. |
| Animated wolves, brutes, archers, undead and fiends | `render/wildlings.js` |
| Personal boons for each Black Death arena run | `encounters/boons.js` |
| Bear encounter roster, scaling and gap prediction | `encounters/den.js` |
| Action bar, player frames and campaign pins | `ui/ribbon.js` |
| How it looks: ground / trees / players / creatures / particles | `render/ground.js` / `render/trees.js` / `render/players.js` / `render/creatures.js` / `render/effects.js` |
| Frame draw order | `render/scene.js` (canvas and zoom: `render/canvas.js`, where the camera stands: `core/camera.js`) |
| Where every other canvas comes from: still ones (sprites, textures, masks: `stillCanvas`), ones painted each frame (`liveCanvas`), the maps on the page (`stillContext`); what keeps Firefox on the graphics card | `render/canvas.js` |
| Dashed lines in what is drawn each frame (`dashes`, `dashedRing`, `curve`) | `render/dashes.js` |
| Automatic picture quality (Options → Quality: auto): when it lowers the resolution, when it gives that up | the block on `renderQuality` in `frame()`, `core/loop.js` |
| **Upright scenery in front of or behind each other** (trees, wild decor, mountains, Emberwatch's houses): one pass sorted by foot y; a new kind of upright thing registers with `depthSource()` in its `setup…()` instead of drawing in a pass of its own | `render/depth.js` |
| Drawing everything that moves, loot, chests, players (any layer) | `render/actors.js`, `render/gold.js` |
| Minimap and atlas: painting / size, zoom, pins | `render/minimap.js` / `ui/mapFrame.js` |
| The guide (H): currencies, factions, gods, mounts, secrets | `ui/guide.js` |
| HUD: bars, hints, party frames | `ui/hud.js` |
| Local quest log and objective tracking | `ui/tracker.js` |
| Weapon arts, what each ability's two final branches do / the talent window | `player/armory.js` / `ui/icons.js` |
| Coastal paths, regional passes and wildlife | `world/relief.js`, `world/passes.js`, `render/wilds.js`, `render/pines.js` |
| Drowned Belfry instance | `world/belfry.js`, `encounters/belfry.js`, `encounters/belfry.draw.js` |
| **Lantern Warren** instance under Briarfall: halls, walls / its three small bosses (Pip, the twin moths, the Brass Wren) / looks | `world/warren.js` / `encounters/warren.js` / `encounters/warren.draw.js` (bounds: `WARREN_BOUNDS` in `core/constants.js`; quest `warren` in `quests/book/roads.js`) |
| Bag, gear, talents, shop windows, tooltips | `ui/panels.js` |
| Atlas, journal, forge, settings (the sound volumes, graphics; Frame rate and Position show the frame rate and the hero's x y z at the top of the screen, for saying where a picture was taken), key bindings | `ui/frontierPanel.js` (Options: the O key, OPTIONS at the bottom left, Escape → OPTIONS) |
| Title screen, character picker, host/join; the looping video behind it (`public/assets/video`; the painted poster `art/hollow.webp` where it can't play) and shrinking the menu to fit a short window instead of scrolling | `ui/lobby.js` (looks: `tapestry.css`) |
| Keyboard, mouse, touch | `ui/controls.js` → `core/actions.js` |
| Bow draw, release and arrow impact | `audio/bow.js` |
| Sounds, voices, mute; the sound channels, each with a volume in Options: master, music, effects, voices (people and gods), weather (rain, thunder, a storm's wind) | `audio/audio.js` |
| Music: one theme per zone, city, layer and instance (scale, chords, instruments, drums); how far over a border the music waits before it changes (`musicTheme()`: `SETTLE_DIST`, `SETTLE_TIME`) | `audio/music.js` |
| Recorded songs (MP3s in `public/assets/music`) that loop in a place instead of its generated theme: the raid plays `bg_deep_below.mp3` | `audio/tracks.js` (`SONGS`: theme id → file) |
| Screen-space reticle, projection and hover cards | `render/pointer.js`, `render/hover.js` |
| Terrain levels, inclines and eroded banks | `world/terraces.js`, `world/landforms.js`, `render/terraceArt.js`, `render/hills.js` |
| EXPERIMENTS with WebGL, both off unless switched on in the console. `debug.gldrape`: the ground bent over the hills as one mesh instead of the image copies of `drape()` in `render/hills.js`; in Chrome a frame is 0.7 to 1.3 ms shorter with it at any zoom (about a tenth), in Firefox not. `debug.glsprites`: trees, wild decor and mountain faces of the depth pass as batched quads (a stand-in for the 2D context records what the painters draw); no gain in either browser, as copying the WebGL picture back onto the 2D canvas costs what the batching saves | `render/drapeGl.js`, `render/spriteGl.js` (the stand-in is used in `render/depth.js`; their canvases: `glCanvas()` in `render/canvas.js`) |
| Mountain faces, shadows, Gloamspine and passes (which picture stands on which feet / where its rock is, which is what blocks) | `world/ridgePlan.js`, `world/ridgeProfiles.js`, `render/ridgeArt.js`, `render/ranges.js`, `render/gloam.js`, `render/wilds.js`, `render/sunlight.js`. See `tests/ranges.mjs`. Keep `world/relief.js` peak runs in trail order and the atlas feet sorted. Warm only nearby faces during play. Missing sheets use `render/highlands.js` and `render/strata.js`. `render/ground.js` starts painting the fine ground at startup, behind the title screen (begun at field entry it arrived a quarter of a minute into play: a freeze and a ground that changed colour), and defers the corrupted texture to the Blood God summon. The minimap's land picture is made once and not again when the fine ground arrives. |
| Foot contact surfaces, echoes, questgiver murmurs | `world/footing.js`, `audio/steps.js`, `audio/voices.js` |
| Attack intervals, haste and cooldown meter | `player/progress.js`, `player/spells.js`, `ui/hud.js` |
| Buffs, debuffs, durations and stacking | `ui/effects.js` |
| Merchant illustration and price cards | `ui/shop.css`, `ui/icons.js`, `ui/illuminations.js` |
| The Shattering, field objectives and party signals | `encounters/breach.js`, `encounters/breach.draw.js`, `ui/signal.js`, `tests/shattering.mjs` |
| Orun, lightning counters and storm rendering | `encounters/titan.js`, `encounters/titan.draw.js`, `render/stormwright.js`, `tests/titan.mjs` |
| Garrison roles, attack cues and cover | `enemies/tactics.js`, `render/tactics.js`, `tests/tactics.mjs`, `tests/ruin.mjs` |
| Elemental reactions, drenched targets and visual effects | `combat/elements.js`, `render/elements.js`, `tests/elements.mjs` |
| Saving and loading | `save/campaign.js` |
| Combat ledger, co-op guest heroes, checkpoint format | `ui/recap.js`, `ui/visitors.js`, `save/hero.js`, `save/visitors.js` |
| Travelling merchants, the alarm bell and the Tollkeeper | `encounters/roadwatch.js`, `encounters/roadwatch.draw.js` |
| Road rewards, hosted returns and party controls | `tests/crossroads.mjs`, `tests/visitors.mjs` |
| Campaign regression and optional class sampler | `tests/wayfinder.mjs`, `tests/field-report.mjs` |
| Validation, stale tab checks and recovery copy | `save/archive.js` |
| Campaign import, rollback and title actions | `ui/campaigns.js` |
| Online: what is sent / host / guest | `net/replication.js` / `net/host.js` / `net/guest.js` |
| Online: connection, joining, deltas | `net/transport.js`, `net/joinSeed.js`, `net/sync.js`; server: `server/relay.js` |
| Online: coming back after a lost connection (the key of each guest's seat) | `net/seat.js` (how it all fits: the top of `net/replication.js`) |
| Page markup, styles | `index.html`, `styles.css` (the title screen's and the interface's brass look on top: `tapestry.css`) |

**Foundation:** `main.js` (startup order) · `core/state.js` (all shared state, player slots) · `core/update.js` (one game tick) ·
`core/loop.js` (frames, interpolation) · `core/events.js` (emitters) · `ui/applyEvents.js` (carries them out) ·
`core/party.js` (which player?) · `core/session.js` (solo/host/guest) · `core/seed.js` + `rng.js` (randomness) · `core/math.js` ·
`debug/testHook.js` (`window.__riftboundDebug`, used by tests) · `debug/bots.js` (`?coop=2`)

**Debug channels** (finding what is slow or wrong): in the DevTools console `debug.help` lists them, `debug.fps` / `debug.packets` toggle one
(remembered over reloads), `debug.off()` stops all. `debug.fps` logs each second the frame rate and the milliseconds per part of the frame;
the parts are `lap('name')` calls (`core/loop.js`, `render/scene.js`): add a lap after any work you want to see measured.
Parts under 0.05 ms are left out of that line; `debug.laps` (not remembered over a reload) lists them all, down to 0.001 ms.
The GPU draws after our code returns, so slow frames with little "our work" need `debug.canvas`: draw calls per frame per canvas,
and how many use shadowBlur or a filter (both costly), image pixels copied and pixel reads; also the strokes that Firefox
paints with the processor (dashed, with a gradient or pattern, or under an uneven scale) and, in Firefox, still canvases drawn
without a copy on the card.
`debug.fps` also shows "page render": the browser's own style, layout and paint of the HTML interface after our frame.
Every line starts with the time in UTC (`clock()`), the same on each player's machine and in the relay's log. What must
survive being copied out of the console is logged as text: an object arrives there as "Object".
`debug.packets` also tells in words what happens to the connection (`lineNote()` from `net/transport.js`): lost and why
(the close code), what the relay answered, back after how long. The last of these are kept while the channel is off and
printed when it is switched on.
To find a cost by elimination, the experiment switches leave one part out (not remembered over a reload).
`debug.walls` draws what blocks on the mountains over their pictures (red: a range, filled where its rock blocks; violet: the Gloamspine,
yellow: Mount Hoarfrost): look there first when a place looks open and is not. `debug.snowstorm` starts a snowstorm
in the Pale Exile at once (host or solo).
**Adding a channel:** `channel('name', 'what it shows')` in a `setup…()`, then `if (debugOn.name) dlog('name', …)` where it happens
(all from `debug/console.js`). The check costs nothing while it is off, so channels can stay in the code.

## How it works

`main.js` builds the world once (`setup…()` functions, **order matters**), then `core/loop.js` runs:
input → `core/actions.js` → `core/update.js` (60 ticks/s) → events → `ui/applyEvents.js` → HUD and drawing.

- **Solo and host** run the whole simulation. **A guest** runs only its own player (`net/guest.js`) and draws what the host sends, 20×/s.
- **Who decides a hit:** dodgeable attacks, each player's own browser. Melee contact, loot and HP, the host.

## Rules

1. **Game logic never touches the page, canvas or sound.** (`core`, `world`, `player`, `items`, `combat`, `enemies`, `quests`, `encounters` except `*.draw.js`.) Call `toast()`, `gameSfx()`, `burst()`, `setShake()`, `uiChanged('bag')`… from `core/events.js`. The HUD reads state; never write HUD text from logic.
2. **Never assume one player.** `player`, `skills`, `gear`, `bag`, `lootState` and per-player `state.*` fields mean the *current* player. Use `asPlayer(slot, fn)` and pick with `nearestAlive`, `alivePlayers`, `participants`, `ownerOf`. Things a player creates carry `pid: curSlot.id`.
3. **Hurt players only through `hurtPlayer()`.**
4. **Anything dodgeable:** create it with `spawnHazard()`, add its list to `HAZARD_LISTS` (`net/replication.js`), check hits with `forEachHittable()`, and call its tick function from the host's update *and* from `guestUpdate()`.
5. **Randomness:** `simRng()` for gameplay, the streams in `core/seed.js` for the map, `Math.random` for looks only.
6. **Moving a network player from the host:** also increase `avatar.tp`, or the guest ignores it.
7. **Changing another module's variable:** objects can be changed in place, but an imported variable can't be reassigned. Use its `setX()` function.
8. **Changing the map or what is sent online:** bump `worldRevision()` in `net/joinSeed.js`, so old and new versions refuse to play together.
9. **XP is never loot.** Kills give it through `killXp()` (`player/progress.js`); don't put it in a loot table.
10. **New file:** start it with a one-line purpose comment and add it to the table above. Code that must run at startup goes in an exported `setup…()` called from `main.js`, not at the top level.

**Adding a quest:** one object in a file of `quests/book/` (the fields are explained at the top of `quests/journey.js`); its giver must be in `quests/cast/`. Nothing else is needed: marks, tracker, journal, map and saving follow. `tests/factions.mjs` plays every quest to the end.

**Writing what people say:** see `STORY.md` (what is true, who knows it, how each person talks). `after` gives a person new lines once a task is done.

**Adding a person or a trader:** one object in `quests/cast/`, `vendor: '…'` points at a shop in `items/vendors.js`.

**Adding a boss or event** (copy the shape of `encounters/matriarch.js`):

1. `x.js` in `encounters/`: state, logic, and at the end one description object `xFight`. Its fields are explained in `encounters/fights.js`. Add it to the list there: ticking, kills, wipes, online sync, the E key, health bar, minimap and "only one fight at a time" then work by themselves.
2. `x.draw.js` next to it: drawing. Add one line to `render/encounterArt.js`.
3. Optional: a relic in `namedRelics` (`items/gear.js`), a quest in `player/progress.js`, sounds in `audio/audio.js`.
4. Add both files to the table above, write a test like `tests/matriarch.mjs`, and bump `worldRevision()`.

Never check for a specific boss outside its own files; add a field to the description object instead.

**Saves:** `save/campaign.js` writes a version 1 campaign and keeps one previous campaign per browser location. New fields on `progress` need no migration if they are created when missing (`progress().x ??= …`). If you remove something, loading an old save must still work.

**Speed:** the game should hold 60 fps. Draw only what is in view (`inView`), bake what doesn't change into a sprite (`render/sprites.js`) or the map sheet, and let far-away creatures rest (`RESTS` in `core/update.js`). Things that move under the mouse must repaint on `requestAnimationFrame`, not on a timer.
A picture that is kept and follows the camera should take over what it already shows and paint only the new strips (`shoreBase()` in `render/tidewater.js`: painting the whole shore patch again every few steps was a long frame each time).
Zoomed out, what costs is the number of draws: the widest view made 8,900 a frame, and the frame took 15 ms to draw
where it now takes 10. Two things made most of them. The ground is bent over the hills in cells (`drape()` in
`render/hills.js`: 51 map units in a view wider than 1,800, else 34, and neighbours that lie in one plane go as one: to
half a pixel, and to two pixels in the wide view, where these copies were still a third of the frame). The small ground details (`details()` in `render/field.js`) are copies from one sheet of pictures, painted the
first time a kind is needed and as fine as the screen, and are drawn as shapes only very close up; what moves in them (a
vent's smoke, the Reach's light) is drawn over the copy. Both go by the view in map units or follow the screen's
pixels, never a fixed pixel scale: the first version switched on below a scale that a large screen at full quality
never reaches, and did nothing there. Measure such a change fullscreen, zoomed out, with Quality high, and with the camera on the hero
(the pointer at the screen's edge moves it away; `teleport()` of the test hook brings it back): `debug.canvas` for the
draws, and the time of `__riftboundDebug.render()` called 150 times, which a busy graphics card disturbs least.
In Firefox every stroke and fill is a draw of its own on the graphics card, so thousands of small ones a frame (a crowd, the Lantern Warren's lamps) cost frames there and not in Chrome: put what has one colour and width in one path.
The automatic quality steps down only after two slow measurements in a row, never in the first seconds of play, and goes back up when the coarsest picture is not a fifth faster: then pixels are not what is slow.

**Style:** Prettier with `.prettierrc.json` (130 wide, single quotes), files under 900 lines, dialogue with ’ and “ ”.

## First Light verification

See README.md for multiplayer, standalone and test instructions. The standalone client ignores room parameters. Use E at the separate altar or seal to opt in to the Amathis and N’Zhaloth encounters.

## Original multiplayer development commands

```
npm run dev        # http://localhost:5173  (?seed=12345 fixed map · ?coop=2 bot ally · ?fly=1 fly at once, local only · ?mp=new host · ?lag=50)
npm run relay      # needed for online play on your machine
npm test           # everything (122 suites, with the 23 network suites running last, one at a time on machines with fewer than 12 threads); starts its own servers on free ports (npm test -- dungeon: only matching suites)
```

**Seeing it:** `node tests/look.mjs out.png edda --keys e` saves a picture at a person (or at `x y`); look at it after every change to looks.
It also takes `--js "…"` (runs first, with `D` = `__riftboundDebug` and `P` = `D.peek()`: teleport, start a fight, step), `--size 1200x750` and `--class ranger`.
In the browser console `__riftboundDebug` can do the same and more: `peek()` (all state), `teleport(x, y)`, `interact()`, `step(1/60, n)`, `act({…})`, `closeTalk()`. With `?manual` in the address time stands still until `step()` is called; the tests use that.

Traps when scripting: a conversation or menu **pauses solo play** (call `closeTalk()`), and never search `tests/golden/*.json` (lines of many megabytes).
More traps, each of which cost time before:
- `import('/src/…')` inside `page.evaluate` loads a **second copy** of the module with empty state. Add what you need to `debug/testHook.js` instead.
  A dev server that has seen an edit serves the changed modules and everything that imports them with `?t=…`, so the old tests
  that still import (`tests/first-light.mjs`) fail against it: run them with `npm test -- "first light"` (a fresh server),
  and don't edit files while any test runs (Vite reloads its pages).
- Setting an enemy's `hp = 0` does not kill it (no `kill()`, no reward). Set `hp = 1` and hit it (`D.aim`, `D.hold(true)`, `D.step`).
- `tests/factions.mjs` runs `calm()`, which removes every enemy within 1100 of a quest giver. A kill step whose place is near a giver needs a creature brought in (the test does this for small districts).
- E does the first thing in reach, and a dungeon gate wins over a quest item: keep gates away from `gather` spots and quest people.
- Anything that moves objects near the spawn (Emberwatch, trees, the coast) changes the golden replays; re-record only if that was the point.
- `?manual` (replays and most tests) skips the real frame loop in `core/loop.js`: after changing it, run `npm run smoke`, which plays in real time.
- CI machines run five browsers at under 10 fps. An online check must **wait until** something happens (with a generous limit), never check after a fixed delay.
- Some bosses wake by walking near them (NULL when you circle his): don't park test creatures or players there by accident.

While working, run only what you touched (these need `npm run dev`, and the ones marked * also `npm run relay`):

| Changed | Run |
|---|---|
| File layout, imports | `npm run test:structure` (instant, no server) |
| Game logic | `npm run test:replay`, `npm run test:coop` |
| Classes, chests, dungeon, saving | `npm run test:covenant` * |
| The Armored Matriarch | `node tests/matriarch.mjs` * |
| The Ancient One | `node tests/ancient.mjs` * |
| Flying, the sky, the caves, high ledges | `node tests/realms.mjs` * |
| Cities, quests, people, gods, shops, mounts, secrets | `node tests/factions.mjs` * |
| The raid | `node tests/maw.mjs` |
| The war, soldiers, orders | `node tests/war.mjs` * |
| Rivers, bridges, the city, placing things on the map, trees | `node tests/land.mjs` |
| Online play / title screen | `npm run test:net` * / `npm run test:lobby` * |
| Talents: the trees / in play | `node tests/talents.mjs` (no server) / `node tests/talents-play.mjs` |
| The Lantern Warren | `node tests/warren.mjs` |
| Guest weapon arts, guest talents and the Belfry | `node tests/frostfall.mjs` * |
| Personal arena rewards and quick potions in co-op | `node tests/ember.mjs` * |
| Lost connections, reconnecting | `node tests/reconnect.mjs` (starts its own relay) |
| Interface | `npm run smoke` |

- **Golden replay:** a bot plays a fixed scenario and the state must match a recording. If it fails after a refactor, you broke something. Only if the gameplay change is *intended*, re-record with `-- --record` on both replay commands and say so in the commit.
- Pushing to `main` builds and publishes the game directly. Pull-request and manual tests run separately. Don't push unless asked.

## World facts

Frostfall adds Saltwind Strand and Briarfall, the coastline and mountain passes in `world/relief.js`. Use current coordinates here. The gate at (2240, 7780) leads to the pocket `belfry`; the Lantern Warren's burrow in east Briarfall to `warren`. Skills have two exclusive final paths. X only works with a Legendary main hand. P opens the spellbook and Y toggles party DPS. Q opens the quest log. See `FROSTFALL.md` for tuning and controls.

Map 73,902 × 48,456, spawn near `(far(1780), far(2010))`. The map was once 18,100 × 9,600; `far(v)` (`core/constants.js`) turns an old coordinate into today's, and **all numbers below are old coordinates unless marked**. Keys besides the usual ones: Z mount, H guide, M (or G) map, N sound. Biomes west to east: Sunlit Plains, Drowned Hollow (start), Shadow Wastes (x > 7000),
Pale Exile (> 10000, the snowy winter zone with Mount Hoarfrost, NULL's altar and the Matriarch's den), Luminous Mycelium (> 12900), Shattered Meridian (> 15500), the Deathless March (x > 62702 *today*, level 55+, from there comes the Divine Deathcharger); north: Crimson-Frost Abyss (y < 1500);
south-west: Cinder Sea (y > 6200). **The Southern Reaches** lie below the old continent (y > `SOUTHLANDS` = 33,256 *today*, `SOUTH_BAND` deep): five regions of their own, the
homelands, west to east Gullrest Isle (an island in the south-western sea), Ashfall Vale, Cairnmoor, Thornglade and the Crooked Claw (a hooked peninsula
in the south-eastern sea), split at `SOUTH_SPLITS` (`world/regions.js`, `south: true`, after the nine old ones: `NORTHERN`). The Southern Road runs through
them from Hearthmere's southern road to Foxholt, with a branch up to Dawnhold's south gate (`world/city.js`). Checks by x alone (a zone of the old continent)
must also test `y < SOUTHLANDS`.
**Instances** are separate areas east of the map (x > `OVERWORLD_WIDTH`), stacked in y; ask `pocketAt(x, y)`: `verdant` (`DUNGEON_BOUNDS`, y 2000–5200), `maw` (`RAID_BOUNDS`, 6400–10400),
`belfry` (12100–14500), `warren` (14800–16500). None has a level limit: they scale with the party's size and level. **Adding one** (copy the Lantern Warren):
bounds and a name in `pocketAt` (`core/constants.js`); its walls in `collides()` (`world/collision.js`, the y tests go from the bottom up); a scene branch in `render/scene.js`;
a plan in `render/minimap.js`; a HUD line in `ui/hud.js` (`updateFrontierHud`); a theme in `audio/music.js`; for a quest's `boss` step, its gate in `ui/tracker.js`;
the gate on land via `freeSpot()` in `world/passes.js`, and trees hidden near it in `render/scene.js`. Warning shapes (`combat/shapes.js`) tick everywhere by themselves, but a scene of its own must call `drawShapes()`.
**The coast and districts:** the sea may reach `SEA_REACH` into the map; the gulfs and capes per edge are listed in `world/relief.js`. `world/passes.js` keeps the coast back from cities, banners, roads and
quest places (its `keep` list; `coast: false` entries only keep mountains off) and moves chests, lore stones and cows the sea took back ashore. Districts (Emberwatch, Saltwind Strand, Briarfall) are
named ovals inside biomes (`districtAt(x, y)`, `districts` in `world/relief.js`): own name on screen, own music if `audio/music.js` has a theme with its id, and a quest `kill` step can `match` one.
**Races and homelands:** five races (`RACE_DEFS` in `player/origins.js`), each with a male and a female body (`bodyId`, drawn in `render/hero.js`) and a `home`.
A new hero wakes there (`startAtHomeland()`, `world/homelands.js`): humans at Emberwatch, the others at the camp of their own region of the Southern Reaches
(a level-1 district: the Thorn Circle, Wintercairn, Smokehollow and Gullrest Landing), each with an elder and three tasks that end at Sorrel in Hearthmere
(the last one wakes Hearthmere's waystone, `attune:`, as the walk is long). Gullrest Isle and the Crooked Claw are `isles` in
`world/relief.js`: outlines that stay dry land wherever the sea reaches (`onIsle`); their land is the world's own ground drawn again inside
the outline over the sea (`drawIsleLand()`, `render/homelands.js`), so its colours come from `southGround()` and the Claw's
ground runs into Thornglade's. The island is reached by the ferry (E at a jetty). Foxholt is a neutral settlement.
The campaign decoder maps retired Vulpin heroes to Human, replaces race bonuses once and keeps `homeDistrict` for the original route and pre-atlas exploration. A district's `level` sets its
creatures' level (elsewhere `wildScale` in `enemies/mobs.js`). Each homeland is also a faction with reputation (`player/standing.js`; kills anywhere in its
region count), and its elder keeps the faction's stores.
**Before a side is chosen** the purpose panel shows the first unfinished `prologue` quest of the hero's own homeland (`homeland:`; none means Emberwatch, Warden Hale). XP per level: `xpToNext()` in `player/progress.js`.
The front: Dawnhold (7990, 11030) – five banners – Veilspire (16690, 5640), radius `HOLD_R`; the plans of both cities are in `world/strongholds.js`, the road in `world/front.js`. Elite guards attack whoever belongs to the other side. Soldiers are in `enemies` with `friend: true` while the party isn't at war with their side; use `canHit(e)` (`player/combat.js`) wherever a player's attack picks a target.
**Layers:** the sky is the same map `SKY` (30,000) further down in y, the caves `DEEP` (60,000). Use `layerOf(y)`, `groundY(y)`, `onGround(o)`; never compare a raw y with a place on the map without them. Anything far away in y never meets, so each layer needs no other special cases.
The friendly city Hearthmere is at (1000, 5060): enemies lose interest there and wounds heal. Three rivers block walking (not shots); cross at the bridges.
Anything placed on the map must pass `landClear()` (`world/city.js`): not in water, on a road, on a bridge or in the city. Chasing things use `wayTo()` to find a bridge.
**Mountains** (`peaks`, built late in `setupPasses()`) are drawn much larger than their solid foot: anything placed on the map must also pass `onPeak(x, y)` (`world/relief.js`), or it stands inside a mountain's picture. Trees there are removed in `world/passes.js`. What blocks is smaller than what `onPeak` keeps free: the rock of a face's picture inside the circle of each of its feet (`peaks`: 105 to 169 in radius, at most 154 apart along a run; `footBlocks()`), left out at roads, rivers and kept places (the passes), plus Mount Hoarfrost's bands; `rockAt(x, y)` asks both.
`world/map.js` places the oldest objects at old coordinates and then **shifts** them (+1500 x, +1200 y): put new things *after* the shifts.

## Other documents (read only when needed)

`STORY.md` plot and voices · `TESTING.md` test details, manual checklist · `DEPLOY.md` GitHub Pages and Fly.io · `VERDANT_COVENANT_NOTES.md`, `DEEP_WILDS_NOTES.md`,
`PORT_NOTES.md` what each update added · `MULTIPLAYER_PLAN.md` history of how online play was built (says `game.js`, which is now split into `src/`) ·
`legacy/` the original single file, never edit.

## Nightgate

* Inside the basin `regionAt()` returns a renamed copy of the Twilight Marches (`highBasin`, `world/regions.js`): compare regions by `id`, never
  as objects (`regions.indexOf(regionAt(…))` gave −1 there, left chest guards without a kind, and broke the whole view).
* The shared pass lives in `world/umbrage.js`. Walking and flight share the rim. `render/veil.js` paints the arch, echoes, crags and weather.
* `world/tide.js` and `world/coast.js` define the ferry, coastline and crossings. `encounters/tide.js` runs the watch, beacons and the Sunken Crown. `encounters/tide.draw.js` paints the continent and the raid.
* `core/scout.js` holds local camera focus. `render/survey.js` stores the discovery grid and draws fog. Camera moves must never grant map progress.
* Gear affinity is in `items/attributes.js`. Spend gold through `items/loot.js`. `ui/medallions.js` builds spell seals and hero portraits. Conversations use a silent quest folio.

## Horizons

| Feature | Code |
| --- | --- |
| Character creation, saved palette and anatomy | `ui/atelier.js`, `player/appearance.js`, `render/ancestry.js` |
| Spell seals and casting effects | `ui/illuminations.js`, `render/castArt.js` |
| Specialisation perks, armour and masterwork upgrades | `items/regalia.js`, `ui/armours.js` |
| Landing validation for debug map travel | `player/mapJump.js`, `ui/itineraries.js` |
| Sunken Crown seal phases and floor art | `encounters/oaths.js`, `encounters/oaths.draw.js` |
| Vesperra population and voyages | `quests/book/vesperra.js`, `quests/book/crossroads.js`, `quests/cast/vesperra.js`, `quests/shipwreck.js`, `render/vesperra.js`, `render/wreckfolk.js` |
| Sky challenges, underground bells and map layers | `world/resonance.js`, `render/aerie.js`, `render/bellworks.js`, `render/realmChart.js` |
| Towns, roads and peaks | `render/hamlets.js`, `render/bestiary.js`, `render/caravan.js`, `render/highlands.js` |

## Equinox

* `ui/prologue.js` plays The Rift on the first new solo campaign or from Prologue on the title screen. Keep the chapter and caption times in `ui/riftFilm.js` in sync with `public/assets/video/rift.webm`. Test both the server and offline release with `tests/prologue.mjs`. The previous painted prologue used `render/chronicle.js`, `render/kingdoms.js` and `audio/score.js`.
* The saddle southwest of Nightgate joins the outer Gloamspine to the west basin wall. Keep both walls and the saddle in the shared crag data so the terrain, flight and walking agree. `tests/gloam.mjs` checks the former dead end and both passes.
* The mainland and shared shore distance field are in `world/continent.js`. Shore art lives in `render/tidewater.js` and the atlas in `render/cartography.js`. The Gloamspine, its crossings and route guides live in `world/gloam.js` and `render/gloam.js`.
* `render/heath.js` and `render/understory.js` provide regional variations for trees, rocks and small scenery.
* In browser tests, accept the origin before choosing a body and starting. Saved characters open at appearance. The shared test launcher marks the story as seen. Use `skipPrologue: false` to test a new viewer.

## Skybreak Isle

* Physical X/Y remain on the ground plane. `world/elevation.js` defines the island polygon, height functions, permitted joins, collision samples and walls. The deck has its own support ID above a walkable strand. A surface ID is essential to distinguish two players at the same X/Y. Never infer it from the highest Z. `core/projection.js` projects feet and resolves pointer coordinates. Keep flight altitude independent.
* `world/relief.js` enables the island after normal map generation. `render/skybreak.js` and `render/travertine.js` draw it, `render/skybreakChart.js` draws the chart, and `render/actors.js` puts characters in the local depth pass.
* F8 in Vite development builds shows surface, wall and actor diagnostics in `debug/elevation.js`. Find the island on the atlas or take the east causeway from the Crooked Claw at Y 19700.

## Highlands

* `world/landforms.js` provides a deterministic, slope-limited field on all maps. For a physical position, use `world/elevation.js` to include ledges and the selected bridge path. Flight above ground remains independent.
* `combat/altitude.js` owns 3D distances and checks for cover on a ray. Both players and enemies must test reach from the actual caster, zone or projectile location. A mountain is cover at any height (`rockAt()`): a shot ends at its rock with a few splinters (`advanceProjectile()` in `player/spells.js`, `tickEnemyShots()` in `combat/hazards.js`), on the host and on each guest alike.
* `render/hills.js` drapes the ground pass in Canvas before upright sprites are anchored at their projected feet. The HUD and minimap stay in their own coordinate systems.

## Wildfire

* `player/cues.js` emits an accepted action with its weapon family. `render/performance.js` times the corresponding pose locally. `render/gesture.js` rigs the limbs and `render/classKit.js` paints each class’s clothing and weapon. Keep presentation-only state out of replicated entities.
* `audio/foley.js` synthesises weapon, footstep and breakage voices for the existing effects bus. `render/contact.js` draws short-lived footsteps, impact accents and movement trails. `render/shadowArts.js` draws the Shadowstalker strikes, Recall and Death Mark.
* `render/foeRig.js` controls stride, bow draw and recoil in the common creature families. `render/colossi.js` handles large creatures and their attack poses.
* `world/breakables.js` builds the separate scenery index after the final tree pass. Only the host changes it, including fire, clearance, regrowth and saving. `render/destruction.js` paints trees and supplies through their entire lifecycle. Branch and spellbook descriptions must stay consistent with class mechanics.
* `debug/practice.js` toggles the lab’s practice targets on F6. `render/practice.js` draws their shields and damage totals. Summoning is restricted to the solo lab.

## Highcliff

* `world/scarps.js` defines the rim profiles, ramp cuts, navigation and physical shelf heights. `world/cuttings.js` clears cliff footprints after the seeded placement passes. Keep the high side north, and keep the cut open.
* `render/coastGroves.js` paints Vesperra's grouped vegetation at the foot of each stand.
* `render/scarps.js` paints static faces and pass markers. `render/coastPaint.js` paints the low beach, tracks, trees and offshore water. Never send the entire Vesperra scene through ground deformation.

## Dominion

* `world/wards.js` defines the expanded cities. `render/wardStreets.js` paints their streets and `render/wardArt.js` keeps large buildings upright. `world/harbours.js` sets both quays, their seawalls and walkable piers. `render/harbours.js` assembles `render/dockyards.js` and `render/packet.js` into the cities and chart.
* `world/pilots.js` places Vesperra outposts and winches. `quests/book/pilots.js` holds the new campaign and `quests/pilots.js` checks objectives, winch progress and cable travel. The matching scenery is in `render/pilots.js` and the patrols in `render/coastFoes.js`.
* `world/annexes.js` defines chamber and passage geometry. `encounters/annexes.js` applies side-room effects. Reuse the same plan in `render/annexChart.js`, `render/deepHalls.js` and `render/delveArt.js`. Their boss poses live in `render/vaultKeepers.js`.
* `encounters/covenant.draw.js` and `encounters/sanctum.draw.js` dress the expanded Covenant and Maw. `encounters/ornament.draw.js` holds architectural details. `encounters/wardens.draw.js` handles the guardians. `render/mercy.js` paints the wreck, `render/saltCourt.js` the raid vaults and `render/regents.js` the Crown bosses.
* `encounters/nightTrial.js` owns formations, targeting and attacks for the arena, with `encounters/blackCourt.draw.js` for their models. The Death Knight is exclusive to the arena. Check host and guest movement after changing any telegraph.

## Chasms

* The mainland measures 73,902 × 48,456. Use OVERWORLD_WIDTH for the playable edge. The wider world.w includes instances and Vesperra. Keep combat distances and town interiors in physical units. Flight and cave layers now start at y = 60,000 and 120,000.
* `world/chasms.js` defines surfaces, bridge decks, clearance and detours. `render/chasms.js` paints them and the atlas. New sites must keep roads, quest locations, spawn points and both bridge ends passable. The three lift anchors also serve as entrances in `world/caves.js` and `render/outlands.js`.
* `world/copses.js` places seeded groves and small expeditions. `render/campsites.js` draws their scenery. Keep seeds stable and check both long-distance approaches and landing clearance.
* Run tests/chasms.mjs, tests/realms.mjs, tests/terraces.mjs, tests/landforms.mjs and tests/scarps.mjs after geography changes. Re-record both replays after intentional changes to world generation.


### Crossroads

- `encounters/roadwatch.js` rotates the bell and mounted hunt near a party member on the surface. Stops need a clear path and a free interaction radius around questgivers and vendors. Keep the hunt optional and out of the shared boss lock.
- The room seat is for reconnects. A separate per-host return key identifies the guest roster in host storage. Only the host can restore hero data. Do not introduce guest-supplied levels or inventory. Room testing starts off.
- To recheck combat after a balance change use `node tests/field-report.mjs --matrix` against a dev server. The sampler uses unspent talent points. Record changes in solo and co-op replays only after confirming encounter outcomes.


### Living World daylight

* `world/day.js` keeps the campaign hour and duration. Solo and host advance only during live ticks. Save files and snapshots share a compact, range-checked pair. Use `hour()`, `sunlight()`, `isNight()` for local time. Changing a client's night contrast never changes encounter conditions.
* In a dev or Lab build use **Options → Lab time** for a sunset or midnight preview. Options → Day length changes the host clock. Tests for campaign time and sleeping wildlife live in tests/day.mjs, with guest sync covered by tests/visitors.mjs.
* Keep the moonlight pass before combat and markers. Draw terrain shadows from visible, depth-sorted sites. A new light source must be culled and share the frame budget (`bloomsLeft` in `render/sunlight.js`); only buildings' windows have a budget of their own (`homesLeft`), so that a town stays lit from afar. Place town extras away from interaction points.

### Emberfall

- [Terrain artwork inventory](TERRAIN-ASSETS.md) tracks the landscape projection passes and separately anchored artwork. Keep the Blackwake plaza level in `world/landforms.js`. The south ramp follows the walkable slope. Keep the crossing between the first two guardian statues and the upper braziers clear.
- `core/camera.js` tracks projected feet. `world/air.js` measures outdoor leaps from the launch floor. `world/collision.js` checks clearance over scarps and explicit low barriers. Keep stacked routes, tall walls and encounter jumps separate. Exercise both banks with `tests/scarps.mjs`.
- `player/jump.js` handles takeoff and landing and `audio/descent.js` builds the cached fall sounds. The moving client detects unsupported landings. The host validates the fall and resolves fatal damage.
- `player/onslaught.js` selects a reachable hostile and advances the Warrior. `render/firebrand.js`, `render/afterglow.js` and `render/omens.js` draw Charge, class casts and encounter effects. `render/cloaks.js` draws equipped cloth on the hero rig.
- `world/citadel.js` defines the open Underroads basin. `world/brands.js` tracks individual shrine progress. `render/blackwake.js` and `render/ironwork.js` paint its floor and fortress. `render/blackwakeRamp.js` builds the causeway from the shared cross-sections and tower positions.
- `world/aerie.js` owns cave geometry. `encounters/wyrm.js` coordinates the trials and the dragon. `encounters/wyrm.draw.js`, `render/furnace.js` and `render/bellCaves.js` display the encounter, the arena and the caves.
- `render/worldChart.js` joins the two shores with a separate coordinate transform per chart. `render/reliefInk.js` draws ridge relief. `render/voyage.js` runs the travelling player's local crossing after the authoritative transfer.
- `ui/armillary.js` reads campaign time and routes screen-edge pointers into the scouting camera. `render/drift.js` keeps the weather on stable planes while the viewport changes.
- Keep the host and guests on the same world revision (see `worldRevision()` in `net/joinSeed.js`). Underroads shafts and open chasms share the landing check in `player/precipice.js`. Do not allow queued travel during a fall. Test with `tests/underpit.mjs` and `tests/fall-travel.mjs`.
- Use `onBellFloor` for combat, encounter scaling and rewards. A hero must be entirely inside the painted ring. With the development server running, use `node tests/vaelrath-play.mjs http://localhost:5173/ --matrix` to run geared level-60 heroes of all six classes and a stationary control. The regular suite runs the Ranger case.
- A moving Shift press starts a dash immediately. Stationary Shift can still modify the atlas controls. In solo play only the out-of-combat refund countdown advances in the paused talent panel. See `tests/vault-leap.mjs` and `tests/wardrobe.mjs`.

### Heraldry

- Run `npm test -- heraldry` after changing an outfit or silhouette. It checks the five races in both bodies across all six classes, front and rear, in starter clothes and class sets. It also exercises all eleven slots and checks for stale finishes after a gem or weapon change.
- Keep the terrain contact points and weapon grip in sync with the pose. Use `tests/living-rig.mjs` for stride, flight and skill checks. The leg slot controls the greaves and boots.

### Frontier camps and world layers

- `world/outposts.js` places enemy camps after fixed landmarks and the other chests. Each site has distinct placement and reward seeds. Preserve the existing ID ranges and chest order so legacy saves and guest snapshots resolve correctly.
- `enemies/garrisons.js` brings guards into the simulation near any party member and keeps their health and respawn time while away. The host simulates them. Cleared flags and fires are drawn by `render/outposts.js` and `render/stockade.js`. Place the yard before the actors on both continents.
- `render/coffers.js` draws the five regional chest designs. `world/chests.js` resolves workmanship and rarity after placement. Chest claims belong to the host world. Award the loot only to the first valid opener in host receipt order. Keep quest discoveries separate.
- Use `chartAt` in `core/scout.js` to check map layers before projecting coordinates or accepting a click. The joined chart is for the surface only. The arrival card in `ui/hud.js` fades separately from live encounter instructions.
- Run `npm test -- Frontier` for the camp, cache, animated chest, layered map, arrival and bird checks.

## Sovereigns 1.1

- `net/sync.js` tracks the displayed guest pose separately. In `core/loop.js`, restore every interpolated field after drawing. Verify with `tests/host-motion.mjs`.
- `world/chests.js` settles the earliest valid host receipt after the player action pass. Only that hero receives the contents. Keep the shared lid state when a guest rejoins.
- Keep the Warrior's one-time base attack migration in `save/archive.js` paired with the version flag in `save/hero.js`. Charge owns the jump descent while active.
- The bag compares raw bonuses with the same equipped slot and separately reports effects of caps, conversions and set bonuses. See `tests/kit-layout.mjs`.
- Weapon cues share the audio effects bus. Verify short draws, distinct cached bow releases and soft impacts with `tests/foley.mjs`.

## Sovereigns

Keep the sun and moon IDs stable for existing heroes. The political border follows the Gloamspine. The five-banner campaign runs independently from the two shared war fronts. Recheck guest transitions with the relay after changing arrival positions.

Shipment deadlines live on the two dispute states. Refer to `world/prosperity.js` for route rules, read current state when drawing and store remaining seconds in the host campaign. Guests replace whole dispute objects when snapshots arrive. Only the host may award stock. Recheck `tests/prosperity.mjs`, `tests/reinforcements.mjs`, `tests/markets.mjs`, `tests/markets-online.mjs` and `tests/disputes-online.mjs` after changing service or pricing rules.

| System | Source |
|---|---|
| Stories along the new roads | `quests/book/provinces.js` |
| Government, residences and military routes | `world/states.js`, `world/palaces.js`, `player/civic.js` |
| Town sites, civilian rolls and refuge boundaries | `world/provinces.js`, `world/provincialLife.js`, `world/refuges.js` |
| Town raids, civic units and patrols | `encounters/muster.js`, `render/muster.js`, `world/passers.js`. Exercise with `tests/bastions.mjs` and `tests/disputes-online.mjs`. |
| Frontier defence, sentries and skirmishers | `encounters/watch.js`, `render/watch.js` |
| Gable roofs, workshops and streets | `render/provinces.js`, `render/provincialArt.js` |
| Capitals, state colours and formal dress | `render/battlements.js`, `render/heraldry.js`, `render/masonry.js`, `render/royalRegalia.js`, `render/statehouses.js` |
| Interior and front depth sorting | `render/civicScene.js`, `render/palace.js` |
| Architectural materials, fittings and staff | `render/palaceCraft.js`, `render/palaceStone.js`, `render/palaceLife.js`, `render/palaceRetinue.js`, `render/palaceTreasures.js` |
| Political map and room charts | `render/provinceChart.js`, `render/stateCharts.js` |
| Trade routes, campaign stock and state pricing | `world/prosperity.js`, `items/shop.js` |
| Supply reports and market decorations | `ui/dispatches.js`, `ui/dispatches.css`, `render/fair.js` |
| Front physics, pressure and unit orders | `world/disputes.js`, `encounters/disputes.js`, `enemies/companies.js` |
| Fortifications, floodgates, combat and ships | `render/artillery.js`, `render/battlePaint.js`, `render/convoy.js`, `render/bellwake.js`, `render/disputes.js`, `render/landing.js` |

## The Hollow Archive

* The two outdoor side trips and the Archive live east of the main map in separate pockets. Keep their floors at zero and keep their marker layers distinct. Archive walls, telegraphs and line of sight share the polygon and four pillar footprints.
* The host starts chapters, records the opening party and awards the first-clear trinket. Each client resolves shared warnings locally. Check both the visible warning and the damage test when changing an attack.
* Run `npm test -- Hollow` for the ten targeted suites. With a development server running, `node tests/archive-play.mjs --matrix` tests all six level 60 builds plus a stationary control. It uses manual time and normal combat inputs after the pull.

### Kiln of Kings and road crossings

The four crossing sites are surveyed on the seeded map. Keep the tests for both levels in tests/living-world.mjs. The lower Kiln phase uses the same replicated marks as Vaelrath. Verify the landing, the three heads, and personal loot in tests/wyrm.mjs.


- `world/expeditions.js` resolves live gate references. `render/doorways.js` paints their forecourts and plates. `render/expeditionPins.js` adds clickable icons after fog. Test the small map and the atlas separately.
- `encounters/wyrm.js` owns the collapse, reset, rewards and lower chamber. `encounters/triskel.js` schedules and verifies the three heads. `render/kiln.js`, `render/throats.js` and `audio/kiln.js` handle the lake, break-up, attacks and cues. Keep hit geometry matched to the warning. Run `tests/wyrm.mjs` after encounter changes.

### Combat drops and enemy curses

- Combat equipment belongs to its contributor until that hero presses E. Use `dropRelic` or `dropPattern` with the defeated enemy as the origin. Keep shops, crafting and quest turn-ins direct. Do not place combat gear in the automatic gold and energy stream.
- Item-start quests come from `FINDS`. Only a pickup unlocks its journal entry. Keep the receiving NPC and quest markers available for turn-in.
- Aura marks lock to a floor when cast. Hosts issue the warning, each player checks their dodge locally, and an online guest reports only the hazard ID. `tests/field-loot.mjs` checks loot ownership, journal gating, aura counterplay, effect expiry and the encounter audio bank.
