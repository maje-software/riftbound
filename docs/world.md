# World, traversal and encounter design

[Development context](../DEVELOPMENT_CONTEXT.md) · [Player guide in source](../src/ui/guide.js) · [Combat](gameplay.md)

## Narrative continuity

**Implemented campaign.** Start at the racial home and its elder, or Warden Hale in Emberwatch. Sorrel in Hearthmere introduces the sides. Meet the rulers in the northern palace interiors. The Dawnward Legion of Queen Edda Voss in **Highcrown** (Stagheart Palace) wants the Rift closed. Princess Ysolde's Veilborn Court in **Lumenfall** (Palace of Tides) depends on letters from the dead. The party shares a pledge. The war for five banners, repeatable orders and eight chapters per side give the same country different meanings.

**Spoilers for quest authors.** Nine years ago two friends saved each other but lost family in a barley field. Each suspects the other stopped her saving her own. Ember fires work, but Seraphel consumes memories, feeds on the war dead and forges the replies. The Hollow Judge turned the true dead away. Preserve the different reveal order, the chapter-six meeting through Sorrel and Ivo, and the convergence at the Cleansing Maw. The Deathless March is a much older example of Seraphel granting a terrible wish.

Use [STORY.md](../STORY.md) for voice and spoilers, [quests](../src/quests/book/) and [cast](../src/quests/cast/) for current triggers, and [states](../src/world/states.js) for naming. Earlier Dawnhold/Veilspire references correspond to Highcrown/Lumenfall. Keep dialogue personal, with contractions, short pages and the task last. The old Ember Shards, beacon objective and Rift Warden were deliberately retired. Keep old save identifiers readable.

## Exploration and geography

**Approved direction.** Earlier expansions increased area to make exploration matter. Treat those multipliers as historical. Give empty space purpose before further expansion. Prefer irregular, interlocking regions with straits, islands, peninsulas, narrow passes and coastlines that change with biome. Let mountain silhouettes, roads, settlement scale and visible hazards explain where travel is possible. The map and physical routes must agree.

**Implemented route anchors.** Check [regions](../src/world/regions.js), [atlas layers](../src/world/layers.js) and generated landmarks for the active world.

- Mainland regions include Sunlit Plains, Drowned Hollow, Crimson-Frost Abyss, Pale Exile, Luminous Mycelium, Shattered Meridian, Cinder Sea and Deathless March. Southern lands include the non-human homelands and the Crooked Claw. Give each shores, creatures, vegetation and ruins of its own. Day length is host-controlled. Night changes encounters, sleeping creatures and market activity.
- **Shadow geography.** Tavi at Moonglass leads to Rookfall Pass in the west and Lumenfall Cut in the east through the Gloamspine. Both enter the Twilight Marches. Five watchers guard the inner Nightgate to the high Shadow Wastes basin. The guide recommends 60+. Preserve two meaningful approaches, the gate and the closure of the misleading dead end. Check [Gloamspine](../src/world/gloam.js) before cutting another path.
- **Sea.** The Sunfin leaves Saltwind City for Vesperra. Bellhaven Fortress leads to the Stranded Mercy by skiff. The [voyage animation](../src/render/voyage.js) starts locally on confirmed arrival so host timing cannot interrupt the crossing. Distinguish this route from the local Gullrest ferry and historical Dominion notes.
- **Below.** Seven [cave mouths](../src/world/caves.js) feed the Underroads — Hollowroot Descent, Millstone Cellar, The Smoking Throat, Widow’s Well, The Blue Crevasse, Sporefall and The Singing Crack. The three lifts are **Rootwell → Copper Steps**, **Rime Cage → Ember Loom** and **Glowspindle → Choir of Crystals**. Use Find a landmark and E at the lantern. Use actual generated locations for map images. A network of halls, lakes, shafts, markets and a fortress breaks up the tunnels.
- **Above.** Separate low flight and earned wings from Skyreach travel. The Sanctum, flight gates and meadows give altitude a purpose. Keep the correct map, local collision and a safe landing route when changing layers.

**Interactive scenery.** [Breakables](../src/world/breakables.js) lets players target trunks, crates, casks and urns. Axes and fire can open routes. Press I to ignite wood. Keep destruction and regrowth host-owned and avoid blocking every unrelated ranged shot on a tree. A painted bush and an interactive obstacle may look similar. Examine collision and hover behaviour before changing either.

## Height and boundaries

**Implemented after ridge screenshots.** The camera follows player elevation to keep the hero centred. [Jump](../src/player/jump.js) must let a player clear a lip, land on top or drop off it. [Support](../src/world/elevation.js), [attack reach](../src/combat/altitude.js) and [projection](../src/core/projection.js) answer different questions. Check movement both ways, cursor aim, occlusion, walking under a bridge versus standing on its deck, and remote views. A mountain peak may hide a player while only its lower rock blocks them.

**Approved exception.** The underground entrance in the slope report meant Blackwake. Its flat raised forecourt and broad, walkable causeway with chained braziers evoke the monumental approach to Icecrown. The earlier isolated small staircase lacked scale and continuity. **Pending individual review** for other assets. [Terrain inventory](../TERRAIN-ASSETS.md) separates gate paving, crest and architecture (C03–C05). W01 already moves the waypoint at one height. Inspect the road and seal beneath it. Choose follow, rigid placement, sunken base or level ground per approved asset.

The earlier [Highcliff fixes](../HIGHCLIFF.md) addressed Sunken Crown bridge joins, quest text padding, Vesperra object height and a lantern hit flash that combined an invalid colour and alpha. Keep tint and transparency separate. When a hero disappears, inspect the first drawing error as well as depth sorting.

[Exposed platforms](../src/world/brinks.js) and [falls](../src/player/precipice.js) permit lethal mistakes. A short wing rescue can be available outside pockets and major encounters. It cannot rescue a boss-platform fall. Preserve real floor outlines and passage gaps. An enclosed wall, a normal ridge and a fatal edge have different rules. Verify jumping back to safety versus missing a landing, movement abilities, travel restrictions during a fall, wipe reset and the remote player's result where relevant.

## Encounter field guide

**Design.** Give rooms different shapes, inhabitants, animated backgrounds and mechanics. Telegraph lethal overlaps and safe spaces. The original spreading spherical floor treatment became cluttered. Prefer separated circular bands or a wave fitted to the actual masonry. The [rotating inlays](../src/render/turnstones.js) are shared by the Covenant, Maw, Crown, delves and Hemon. Make the art and danger share timing. The player wanted accessible entrances without arbitrary level gates. Story milestones, keys and tactical difficulty still matter. A `Mythic` label in [expeditions](../src/world/expeditions.js) does not establish selectable raid tiers. No difficulty selector was approved in the available history.

| Implemented content | What to preserve |
| --- | --- |
| Verdant Covenant, Lantern Warren, Drowned Belfry, Cinderclock Works and [annexes](../src/world/annexes.js) | Distinct rooms, intervening enemies, bridges and local puzzles. The Warren has silkmoths, the Belfry has choirs and the Works has dynamos. The Warren bridge opening must reach the whole party. Keep shared access independent of the killer and draw deck traffic at the right depth. |
| Armored Matriarch and Ancient One | Frost and Fury cubs supply armour and echo attacks. Staying away lets the Matriarch heal. Cub loss increases damage taken to 120% then 135% before remaining armour. The [den](../src/encounters/den.js) preserves HP fractions when fighters join and never reduces difficulty on a death. The spectral Ancient One follows the Matriarch. It punishes melee. Use directional gaps, break chains and shelter in light. Earlier percentage requests were tuning deltas. Avoid stacking them again. |
| Cleansing Maw | The breathing door in northern Shattered Meridian leads to the choir and Seraphel. Chapter eight and access have different conditions. Preserve readable cover and the story payoff. |
| Sunken Crown | Varric's shared gold rings, Sister of the Gyre's numbered bells and paired Herald gates, Coral Regent's seals and hidden Nhal below. Keep stairs sealed during fights, safe landing zones visible and bridge sequencing consistent. |
| Other threats | [Blood God Amathis](../src/encounters/blood.js) has mirrors, beam and eclipse. [NULL](../src/encounters/null.js) has a summoning circle, black holes, rings and evolution. [The Shattering](../src/encounters/breach.js) is a travelling crisis. Keep world events out of raid pockets. |
| Shadow Wastes arena | Personal [Black Death boons](../src/encounters/boons.js) are host-rolled, last only for the run and support repeatable play alongside varied enemies. Sir Veyr appears every fifth wave. His Death Knight identity does not add a playable class. |
| Kiln of Kings | Northeast of the Crimson-Frost Abyss waystone. Gloamglass Hollow and Mirrorfrost Vault teach mechanics but are optional. Vaelrath's floor breaks to reveal Vorrakai below. Preserve the lower-island retry and eruption pressure. |
| [Hollow Archive](../src/encounters/archive.js) | Reach the north transept of Salt Cathedral via Widow’s Well or the Lower Road. Orryx has three chapters and a 210-second limit. Jump tolls, use pillar shadows against the eye, follow numbered wards and move within the Redaction corridor. Tile timing tracks the hall. The earlier Orun intrusion was unintended. [Orun](../src/encounters/titan.js) checks the surface and excludes pockets. |

## Blood King Hemon

**Implemented.** [Blackwake Hold](../src/world/citadel.js) is the gothic underground Blood raid. This is separate from the Amathis and NULL encounters. Secure [brands](../src/world/brands.js) at Cinder Kiln, the Silent Cage and Well of Names. Claim the Shroud and interact again. The request for capital-like interiors referred to room scale and entry, with a distinct blood court aesthetic.

The atlas and the painted roads share the same paths. Keep both side roads north of the first pair of causeway pylons. The [Blackwake check](../tests/blackwake.mjs) verifies road clearance and solid pylons separately, since a passable detour can hide an obstruction.

1. [Ascent](../src/encounters/ascent.js) uses three full rooms. Dodge charges and wait out wards in the Hall of Blades, kill cantors and evade copied runes in the Sanguine Library, then jump pulses and avoid the executioner in the Chapel of the Pulse. Clearing a floor restores resources and opens the north stairs. E moves the party.
2. Drink from the chalice on the dais. [Bloodfalls and a river](../src/render/crimsonHall.js) replace the pillar-heavy backdrop here. The [transition into phase two](../src/render/bloodVortex.js) draws Hemon into a blood vortex and reforms him. Resist the pull, jump the blast, avoid stuns, leave the seal and return to its safe centre. Account for exposed edges, rings, Garran the Red Marshal and the Heart Abbess. The earlier successful trial prompted a fight-specific speed increase. [Hemon](../src/encounters/hemon.js) uses `tempo = 1.5` and a 192-second deadline. This sets no general raid multiplier.
3. Victory turns the [court](../src/world/bloodCourt.js) into a home. Home returns from safe ground. The throne changes surface respawn. Veyra restores vitality and Ember, Corvin refreshes abilities and Sable opens the Emberwatch route. The echo offers a rematch and the gate replays the ascent. Preserve one-time crown rewards and returning characters' ownership.
