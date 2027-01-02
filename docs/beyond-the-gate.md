# Beyond the Dawn Gate

[Development context](../DEVELOPMENT_CONTEXT.md) · [Opening playtest](world-playtest.md#ranger-opening-hour) · [World](world.md) · [Checks](../TESTING.md)

[Roads and combat release fc72265](https://github.com/maje-software/riftbound/commit/fc7226597e4f61916d0f8a78b5a1d3860e1e0535) · [Pages deployment](https://github.com/maje-software/riftbound/actions/runs/53213869230). The build and deployment succeeded. The public game returned HTTP 200 and its linked bundle included The Unmarked Post, Keeper of Letters, The Flour Trail and Rookfall Pass. Work on the [first expedition](first-expedition.md) follows this release.

## The road to Hearthmere

**Observed on 1 January 2027.** A new Human Ranger took the west forest route on seed 12345 in Chromium at 1280 × 720. The earlier hour driver knew the road coordinates. This walk followed the actual directions with keyboard movement after the gate. The prologue was skipped and the opening quests and combat used scripted input.

| Place | What stopped the first walk | Change |
| --- | --- | --- |
| Barleycross | The quest pointed across the fields. Two trees blocked the Ranger by a camp at 5096, 11191. | The compass follows the bend. The village sign and inn lie east of the junction. |
| Hearthwater | At 4026, 14694 the arrow kept pointing across water. The bridge was about 57 m west. | [Show road](../src/world/hearthRoad.js) guides the player to the dry approach. The bridge has an illuminated pair of [brass swallows](../src/render/swallowPosts.js). |
| Dry bridge | The water search used 64 world units of clearance on a deck with a half-width of 56. Interact offered to enter the water on the planks. | Check the actual bridge footprint before searching for a swimming entry. |
| North Gate | The direct bearing stopped at a cottage 21 m short of Sorrel. | The cue follows the street into the square, then points to the west side of the fountain. |

The compass names the next landmark. The dashed path uses the same road and still terminates at Sorrel. The map distance stays relative to the envoy. Selecting the route is optional. Other pins, distant detours, separate realms and the older homeland campaigns retain their navigation. The roadside ornaments follow terrain height and render order, yield to collisions and add no solid geometry or map IDs.

**Checks.** The first walk reached Sorrel at 88.67 game seconds with manual corrections. A second Ranger clicked Show road at 36.13 seconds, steered by the displayed compass angle every 12 ticks and completed the dialogue at 78.70 seconds. There were six sampled positions on the bridge and none in water. Night screenshots temporarily changed the sun and restored it before travel resumed. These observations measure one scripted route. They do not predict a new player’s learning time.

A preliminary replay with shorter steps exposed a back-and-forth turn near the bridge. Reducing look-ahead at the narrow approach corrected it. [Road checks](../tests/hearth-road.mjs) exercise eight directions at three stride lengths and verify manual pins, alternate tasks and the riverbank. A separate geometry sweep crossed dry in 450 of 450 combinations of speed and lateral starting offset. Only the in-game runs exercise terrain and creature collisions. The route does not search around newly placed walls.

The new [dry crossing check](../tests/starless.mjs) failed on the old code and passed with the corrected [shore search](../src/world/soundings.js). Two browsers on a local relay with 32 ± 9 ms simulated delay checked centres and both shoulders of all 26 fixed bridges. A guest could still enter from the bank, dive, leave the water and enter from a player-built deck.

## Who the pack can see

An ordinary ground enemy could abandon a visible teammate if a hidden player came closer. The host now [checks for another eligible target](../src/enemies/mobs.js) before disengaging. A committed blow keeps its target. Target selection between teammates leaves special encounters and leashes alone. The [terrain rules below](#breaking-sight-in-drowned-hollow) apply in both solo and co-op. A wolf now checks whether a pack recruit is asleep at the current hour and distance, even if that wolf has yet to take its turn in the update.

[Enemy perception](../tests/enemy-perception.mjs) and [forest hunts](../tests/hunts.mjs) passed with two local clients. The guest received the attack while the nearer host was hidden. The target stayed locked when the host reappeared. At night, reversing the two wolves’ update order left the distant sleeper out of the pack until approached or damaged.

## The Flour Trail

**How to play.** Take the east fork to Barleycross. Speak to Kitt by the inn and follow the flour past Meg’s windmill. Listen for Fig’s bell. Untying her starts a close fight against a knife wielder and a bowhand. Step across the orange sight line once the bowhand commits. Take Fig’s lead and travel west with her. Speak to Meg at the mill to choose how the village uses the barley. The trip is optional and the existing road to Sorrel stays available.

| Decision at the mill | What changes | Returning to the village |
| --- | --- | --- |
| Bake for the road | A lit oven and steaming loaves beside the inn | An injured traveller can break bread for a full heal outside combat. |
| Sow the mill yard | A grain bed and goldfinches beside the mill | Follow the flying birds to a nest in the lea. Each hero can find 38 gold and the title Friend of Finches once. An opened nest still has a bird. |

[The encounter](../src/encounters/flour.js) belongs to the host. Its hints, journal entry, bell and local quest panel stay near the village. Kitt and Meg use the existing conversation system. The host checks the current speaker and choice against the current world state. A stale answer shows the new page. Each hero claims 20 gold from Meg once, including the player who makes the decision. A visitor can take that personal reward home. Only the campaign stores the village outcome.

[Campaign saves](../src/world/flour.js) carry one stage string. Version 1 campaigns without it start with an undisturbed village. A full wipe or a save loaded during combat or escort restarts the search at the tracks. Once Fig reaches the mill, the pending decision survives a restart. Live disconnects release the lead where Fig stands. World revision `orison-42` keeps guests with the old encounter list out of new rooms.

**Field notes from 1 January 2027**

- The baseline village had two lines of local dialogue and a reference to a flour delivery. A southeast approach from the green ran into a cottage and a mountain pass. Walking east reached the new meadow at 6730, 10200 on fresh seeds 12345, 999 and 4242. A spill at the windmill and alternating hoofprints show the lane. A giant fern originally hid Fig. [Fig](../src/render/fig.js) and the [nest](../src/render/flourTrail.js) now draw with the quest actors. The oven moved off the road.
- An early walk left Fig behind when a Ranger started near the edge of her interaction radius and ran straight to the mill. Fig now matches a guide who pulls ahead, up to a trot. Leaving her behind still lets someone else take over. The host checks the actual walkable lane before spawning and on each escort step. If every lane is blocked, the player must clear a path. There is no general pathfinder for arbitrary player-built mazes.
- [Solo](../tests/barleycross.mjs) starts a fresh Human Ranger at the village green on seed 12345. The driver uses normal movement, interaction, dialogue clicks and aimed attacks. It saves before the choice and returns from the checkpoint to the same green for each comparison. After the 20-gold payment, the nest took the purse to 58 gold. A second search paid nothing. On the other branch, after saving and restoring, an injury staged at night healed from 79 to 109. A straight walk from the baker to the south edge of the nest caught a tree. Walking by way of the windmill, following the birds, worked.
- [Two browsers on a local relay](../tests/flour-online.mjs) tested simultaneous answers, stale actions, per-hero claims, disk records and a visitor rejoining. That check stages the return home. A separate two-client playthrough with 30 ± 9 ms simulated delay checked a guest starting the fight while the host was still in Emberwatch, two incoming attack types, wipe cleanup, another rescue, changing guides and a disconnect during the walk. No village notice or bell reached the hero inside the ward.
- [Six original effects](../src/audio/fig.js) cover the trail, cut rope, brass bell, bray, bread and seeds. A 48 kHz Chromium audio render measured 0.107–0.274 peak per cue and 0.357 for all six together. Master at zero, effects at zero and mute each yielded silence.
- To isolate the cost of the extra scenery, a 1280 × 720 Chromium probe called the three new drawing hooks in 15 batches of 14 after three warm-up batches. Median CPU time per invocation of all three was below timer resolution for a quiet village and for the offscreen probe. It was 0.61 ms for the lit oven, 0.53 ms for the mill yard and 0.74 ms for the hoofprints with Fig in view. This is canvas submission in software Chromium. It excludes the rest of the frame, GPU presentation and network costs.
- Adding the rescue briefly grew the largest circular import group to 89 modules. Extracting the existing [input reset functions](../src/core/input.js) lets gameplay clear controls without importing the whole action dispatcher. The old exports remain available. The structure check counted 61 in the largest group after that change, down from 88 before the rescue.

**Verification.** `npm test -- Barleycross` passed both focused suites. The [mounted forest check](../tests/hunts.mjs) passed on host and guest after the bowhand art changes. A separate co-op run confirmed the guest could defeat both thieves with Aimed Shot after a staged wipe and that Sami still drew his cutlass during Ragebait. The production build and structure check passed. Vite reported the large bundle warning (3.36 MB minified script). These were local tests with scripted inputs. The full suite, physical devices and public multiplayer were outside this pass.

## Combat inputs and contact

**Try it.** Hold the primary with the mouse, J or Attack while changing direction. Use an ultimate during a basic attack. Watch for the shoulders to lead with the skill, then follow the weapon through the next swing. The small diagonal marks on the reticle mean the hit landed. Ivory marks a hit, amber a critical hit and red a killing blow. The touch button shows separate held and contact states.

**What changed.** [Input handling](../src/ui/controls.js) queues the press and tracks each held control separately. Releasing a second button cannot end the first hold. Losing focus, entering build mode or clearing gameplay input ends the hold. The [simulation](../src/player/movement.js) checks the existing recovery timer. A mouse or a finger held on the canvas aims into the world. Attack on the touch pad follows the hero’s movement. J uses the pointer if it is inside the playfield and the hero’s heading otherwise. Simultaneous direction and Attack presses use the pending movement keys even before the first step.

In [Chromium](../tests/primary.mjs) at 60 simulation ticks per second on seed 12345, J without keyboard repeat and the touch button each gave a single attack in a two-second hold. The revised inputs matched the original mouse ticks for all six starter kits.

| Hero | First attack and repeats, ticks from press |
| --- | --- |
| Warrior | 0, 50, 101 |
| Ranger | 0, 34, 69, 104 |
| Mage | 0, 41, 83 |
| Shadowstalker | 0, 35, 71, 107 |
| Necromancer | 0, 51, 103 |
| Hemomancer | 0, 54, 109 |

**Impact.** At Barleycross a staged wolf 19 m away went from 175 to 141.36 HP on tick 19 after the click. [The reticle](../src/render/pointer.js) stayed open during draw and flight, then showed a mark for 180 ms. The separate kill check used a one-HP target. The [hit event](../src/player/strike.js) identifies a deliberate primary, including a Warrior counter and a strike on the practice shield. Pets, passive blade contact, missed shots and other players’ hits do not light it. Within a 90 ms window, two daggers or several cleave hits share the strongest mark. Reduced motion keeps the mark still. No extra round trip, hit pause or damage calculation.

**Two-player aim.** [Guest cast check](../tests/guest-aim.mjs) delayed both ends of a local relay by 25 ± 8 ms. The guest aimed at the host to the west, targeted ground to the south, then moved the pointer east before the host advanced. Previously, the last sample redirected Mage fire and the Ranger’s delayed arrow, missed the Hemomancer’s ally and displaced three ground effects by 102.84 world units. The host now honours each action’s own finite target. On repeat, both browsers agreed on the bolts and ally. Meteor, Rain of Arrows and Reservoir landed within 0.000001 units of the requested centre. The simultaneous host shot still travelled north. The ordered test waits for each queued cast before releasing the newer movement sample, with the host simulation paused throughout receipt.

On a separate 80 ± 21 ms relay, the guest’s first J tap without a cursor originally aimed at −2.58 radians while facing east. Holding J and turning gave one shot. Keyboard repeat could send ten attack requests for three swings. With the fix the tap went east and the sustained hold sent one attack request for four shots, two east and two west. A two-finger check turned from north to east. A 21-pixel drift inside Attack previously cancelled the touch through the browser’s gesture handling. The revised press survived it, fired three times and cleared on release. These are individual runs under simulated delay. A repeated hold still depends on the movement stream and contact appears after host confirmation.

## Short landscape screens

The earlier 568 × 320 guest view put the action bar at y 150–228 over a hero centred at y 160. The network badge started above the screen. Other buttons covered health and the minimap obscured the quest. The [compact layout](../tapestry.css) now places the bar at y 204–261 for that opening loadout. Both touch pads leave their transparent margins free for other controls. Short landscape touch screens up to 940 pixels wide can use the pads and the [shared input hints](../src/ui/bindings.js). The short layout starts at 520 pixels wide and ends at 540 pixels high. The guide, patrol and field manual use the same input mode.

The local [touch test](../tests/compact-combat.mjs) uses a Warrior host and Ranger guest. It checks panel rectangles, button hit targets, simultaneous movement and Attack, continued fire during finger drift and clean release. On the narrowest views the tutorial uses the map corner, Map remains available and extra healing targets scroll. The [First Hearth](world-playtest.md#first-hearth) touch run completed mining and construction. The separate [boarding test](../tests/privateers.mjs) passed for a guest holding and aiming the mouse while fighting the crew. [Stationary pointer](../tests/pointer.mjs) and [combat lessons](../tests/combat-lessons.mjs) passed. These checks used Chromium, an emulated touch screen and a local relay. Physical devices, public multiplayer and the full suite were outside this pass.

## Breaking sight in Drowned Hollow

**Try this.** Draw a wild archer away from a ridge. Move behind the high ground during the warning. The arrow still leaves along its marked line. If the rock intercepts it, listen for the bowstring easing off and watch for the small searching eye. Moving back into the open can resume combat. Stay out of view and the archer will walk home.

On seed 12345, five idle enemies acquired a hero through high ground on the first tick. One archer pressed against a mountain for the four-second observation. The [terrain check](../src/enemies/trails.js) uses the existing combat ray, caches each enemy’s observations of each hero for up to a tenth of a second and refreshes on larger movement or a teleport. With the original spawn positions and the terrain check enabled, all five stayed idle behind cover for four seconds. This exposed a separate problem with the archer’s starting position. The system respects the current warning and uses the last clear observation to pick a search destination. Search ends on regained sight, disengagement or expiry. Stealth, sanctuary, flight and leash rules still apply.

| Wild family | After losing the trail | Search window |
| --- | --- | --- |
| Stalker, moor and moss wolves, prairie and lynx prowlers | Sniff and close on the last visible position. Break pack formation while searching. | 2.45 s |
| Archers and skeleton archers | Lower the bow and test nearby side steps for a line to the last sighting. | 1.85 s |
| Boneguards and brutes | Plant a foot, hold the pass and look around. | 1.35 s |

Ordinary surface enemies with homes outside starting wards use this behaviour. The optional kiln hounds and wire poacher also use it. Rare and quest creatures, camps, treasure guards, the mill ambush and other authored encounters retain their own rules. The search is local steering, with no global pathfinding. Cover uses the same terrain, elevation and span geometry as combat. It does not create new cover from a tree canopy, a painted roof or a player-built wall.

**Solid spawn.** A ray sweep at 215 units around 343 ordinary wild creatures on the northern map found an archer near (14737, 9370) with all 16 directions blocked. The archer’s actual collision radius was also blocked despite a wider placement probe passing. [Mountain rescue](../src/world/passes.js) checks both the body and the ray origin. The archer moved about 52 units to (14741, 9318), fired when the player entered the open lane and returned to a clear home. All 343 then had at least one clear ray. The 16-direction sweep covers one seed. A separate comparison of generated enemies before and after the placement change found two homes moved on seed 12345 (3,118 enemies) and one on seed 999 (3,208). The two archers and one Cinder Sea creature retained their type and HP. Counts and the game’s world hashes matched across builds for both seeds. The hashes alone do not detect changes in creature positions.

**Evidence.** [Single-player ridge](../tests/ridge.mjs) replays the corrected spawn and tests each family against fixed covered and visible positions. The test holds the enemy still for the final occluded timer, then allows it to walk home. [Co-op ridge](../tests/ridge-online.mjs) stages an archer near (14757, 9210) with the host 247 units away behind rock and a visible guest 300 units away. Originally the host stole the attack. On a 25 ± 8 ms local relay, both browsers observed the guest being selected, the original northbound warning after the guest crossed south, the timed search, reacquisition and the return to idle. Both independently stopped a later southbound arrow at the ridge before the player. Only the search family, facing and two timestamps travel with the creature. The underlying sight cache and last position stay on the host.

A separate staged [render](../src/render/wildlings.js) check used nine silhouettes and 99 comparisons. The search was visible when requested. Death, stun, sleep, hiding, committed blows or volleys, distance, offscreen positions and timestamps outside the search window all matched their ordinary frame. [Sound bank](../tests/foley.mjs) rendered the three distinct [search cues](../src/audio/search.js) in Chromium. Nearby searches share a 650 ms mixer cooldown.

**Cost in open terrain.** Outside Dawn Gate, two copies of the same enemy update ran against identical groups of stalkers, archers, brutes and boneguards. One copy bypassed terrain awareness. Enemy states, shots and events matched across each pair, excluding generated hazard IDs. After warm-up, Chromium reported these median differences in main-thread CPU time per tick over 54 pairs of 120-tick blocks for each case.

| Nearby opponents | One hero | Two heroes |
| --- | --- | --- |
| 12 | +0.007 ms | +0.025 ms |
| 36 | +0.030 ms | +0.121 ms |

The 36-enemy solo measurement varied considerably (middle half +0.020 to +0.120 ms, mean +0.092 ms). This checks the ongoing cost of seeing a moving hero on clear ground. The second hero was a simulated slot. Rendering, network traffic and actual searches behind cover remain outside this measurement.

**Final checks for this pass.** Both ridge tests passed, including clearing the pose when a guard is called back early. The mounted forest and sleeping pack checks also passed on the local relay. The structure check counted 722 modules with 62 in the largest cycle. The production build passed with the existing large chunk warning (3.37 MB minified script).

## The Unmarked Post

**Finding the road.** Meg has a brother in Sleetwatch who hasn't sent a letter in nine winters. After rescuing Fig, look in the quest log for an optional journey across the Gloamspine. You can also discover either [post](../src/encounters/cranePost.js) on the road after leaving the starting ward. Reading a torn dispatch keeps the lead in your journal. Level 13 is a suggestion based on a Ranger playthrough. There is no level gate.

| Place | What to look for | What you can change |
| --- | --- | --- |
| Ashguard, Cinder Sea | Copper feathers north of the causeway. A line of bent wire breaks west. | Break the snare and face the poacher and two kiln hounds, or find Venn’s shears and keep the poacher out of the fight. Watch for the hounds taking turns. Use the ridge to break sight. |
| Sleetwatch, Pale Exile | Blue feathers east of the gate. Follow them north to a chick. | Read the three marks, then ring the matching chimes. There is no timer. A wrong note restarts the sequence. Friends can alternate strikes. |
| Either watch house | Venn at the forge or Irsa by the tower. Both birds must be free. | Give the route to the watch for two shared deliveries or to the families for personal letters. The first accepted answer decides for the world. |

Each post pays each traveller 34 gold once. The watch ships 8 iron and 16 stone to Ashguard, 22 timber and 4 crystal to Sleetwatch. Choosing families instead sends a paper crane to Barleycross. The journal marks only the fork. Look north for a low flight and a fleck of sealing wax. The letter remembers the outcome at the mill. Each reader receives 68 gold and the Keeper of Letters title once. Further readings are free.

**What stays in the world.** [Birds and feathers](../src/render/craneRoad.js), [chime stones and wire](../src/render/postFixtures.js) and [moving wings](../src/render/postCrane.js) use world coordinates and the game clock. Once freed, the cranes meet [travellers](../src/world/passers.js) on a 19-second round. Their clothes and cargo show which bag went through. Building across a carrier’s lane suspends that run until the route clears. [Nine effects](../src/audio/post.js) use the existing mix. The chimes have fixed pitch and distinct shapes. Clues, strike feedback and the counter work with sound off.

[Campaign records](../src/world/cranePost.js) keep the cut wire, rescues, chime progress, choice and unloading flags. Wiping or restarting an unfinished hunt resets the hunters. A saved pair of shears still works. The host owns all six fields. Postage, the dispatch and the letter use personal claims. An older version 1 record without either adventure starts with quiet roads. An impossible cargo state is rejected. Use matching clients on revision `orison-42`.

### Walking the road again

A fresh Human Ranger on seed 12345 took the Dawn Gate route again in Chromium after both adventures were in place. The opening used scripted quests and combat. No teleports or level changes on this run. The player took the east fork, followed the flour, defeated both thieves, brought Fig back on foot, chose the finches and opened the journal. The purse rose from 23 to 43 gold. The mountain rumour was present. The road to Sorrel was still tracked. The Ranger rejoined the road at (5331, 10227), crossed dry with six bridge samples, reached level 2 and completed the envoy conversation at 105.02 simulation seconds. The earlier direct run took 78.70. These are automated runs that skip reading time.

| Problem found on the journey | Result of the change |
| --- | --- |
| The original box looked like it stood on the causeway. | The box sits clear of the north edge at (21705, 25972). The carrier passes beneath the arch. |
| A distant altar occupied the objective panel during the chimes. A wrong-note message lingered over the next correct note. | The post shows the sequence locally and updates the feedback on each strike. The altar retains its own instructions up close and in combat. |
| The first letter site offered Hartguard interaction. | A walk from the fork to (5391, 10070) offered the paper bird. Its new resting place is (5424, 10023). |
| A pin across the range ended at a blank patch of atlas. A small screen hid the route clue and cut off the map controls. | Journal pins mark named public destinations through fog. The compass follows the pass graph. Touch checks at 660 × 360 and 568 × 320 showed the hint, pin and shore controls. |
| Guards could kill a hunter without counting it. A dead hound could still take turns in a pack. | Both guard systems leave these hunters to the party. The hunt removes a defeated hound from its pack immediately. |

**Post roads.** A separate [level 13 Ranger](../tests/crane-post.mjs) on the same seed started under the Ashguard causeway with ordinary gear. The quiet approach brought two 288 HP hounds. A local Cinder Sea creature also joined. The Ranger survived with 177 of 205 HP using held primary attacks. The Sleetwatch walk included a wrong first strike and a successful call. The return to Barleycross raised the purse from 68 to 136 gold and rereading left it at 136. With a save and restore after the second correct note, blade contact killed a raider on the walk into town for another two gold. The check measures the letter from the moment of arrival and counts both the claim and title across a reload.

**Two players.** Two level 12 Rangers on a local relay with 30 ± 9 ms simulated delay fought the loud version twice. The guest broke the snare. Both screens counted three opponents down to zero. On repeat the two players dealt 677 and 237 damage, matching the two hounds and the 338 HP poacher. Both survived to see the postage prompt. Positions and levels were staged, aim automated and attacks held. A separate isolated trial took the player to the blind side of the ridge around (21548, 25640). Both hounds searched while the poacher still had a shot. Unrelated enemies were held still in that trial.

The [shared delivery test](../tests/post-online.mjs) stages the Ashguard rescue, duplicates a first strike on one tick, restores a returning visitor after the second strike and lets the guest finish. The host chooses watch in Ashguard while the guest chooses families in Sleetwatch. The host’s answer wins the same tick in this test. Each player gets both postage payments. Two simultaneous claimants and a return visit still unload each crate just once. Restoring the campaign preserves shared stores, while the visitor record carries only personal progress.

### Geometry and drawing cost

- Three terrain sweeps on seeds 12345, 999 and 4242 checked the Sleetwatch approach, nest spokes and all three edges in both directions at radii 18, 26 and 35. Some off-route shortcuts on 4242 hit trees. Across the same seeds, two full carrier routes sampled at 60 Hz gave 6,846 positions. Each carrier spent 131 samples at the box while its crane was there.
- Clicking the journal in Ashguard gave Rookfall Pass, a turn in the Twilight Marches, Lumenfall Cut and Sleetwatch. These bearings were inspected at staged waypoints. They account for the mountain range. They cannot navigate every river, tree, monster or player wall.
- In 1280 × 720 Chromium, median main-thread time for both new drawing calls together was below timer resolution away from the posts, 0.22 ms in the ash, 0.48 ms at the nest, 0.61 ms during the return and 0.06 ms at the letter. Four warm-up batches preceded 21 batches of ten calls each. This isolates canvas submission, excluding GPU completion and the rest of the scene. In a separate 40-pair probe, enabling carriers added a median 0.92 microseconds to the nearby traveller iterator and 0.08 microseconds away from the route.
- The two post suites, sound bank, road geometry, world chart and fog, and structure checks passed. The build produced a 3.40 MB main script and the existing chunk size warning. The full regression suite was outside this focused pass.

## Remaining work

- Walk both long journeys from Hearthmere at naturally earned levels. The regional tests staged travel between towns and returns from checkpoints. Record where the mountain compass loses a player at rivers, chasms or busy crossings. Add physical signs and resting places at those specific forks.
- Check the side roads on physical touch screens and over a public relay with uneven latency. Measure combined frame times with a busy outpost, multiple players and the return flight together. The current timings isolate the new drawing calls and local AI.
- Compare the watch and family branches over a longer campaign. A family keepsake, shared materials and a village food supply have different value for different builds. The present checks establish that the consequences persist. They do not establish long-term reward balance.
