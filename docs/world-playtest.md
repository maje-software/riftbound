# First hour and world playtest

[Development context](../DEVELOPMENT_CONTEXT.md) · [World guide](world.md) · [Classes and talents](gameplay.md)

Local Chromium checks on a working copy based on `f625d9a`. The earlier world checks used `orison-35`. The shared forest arrived in `orison-36`. Dry Wood arrived in `orison-37` and class training in `orison-38`. The patrol follow-up uses `orison-39`. [Rare finds](treasure.md#rare-finds) use `orison-40`. [Equipment drops](treasure.md#equipment-drops) use `orison-41`. These are focused checks. The full suite, public deployment and a continuous human playthrough remain unverified on this revision.

## One western forest

A fresh Sylvan Ranger played through the 52-second prologue twice in Chromium, once before the change and once after it. On seed 12345 the original destination was the Thorn Circle. The revised opening landed in Emberwatch with Warden Hale marked 22 m away. Now all five ancestries begin in Emberwatch. The terrain key `forest` refers to the Drowned Hollow. The opening is the green clearing in the western Sunlit Plains. Existing heroes retain their original campaign lead, checkpoint and discoveries. Settlement quests welcome visitors without assuming they woke up locally.

**Evidence from the opening.** A Warrior on seed 12345 once completed two combat lessons by casting at the fire with no hostiles within 222 units. [Direct hits](../src/player/strike.js) and resolved class effects now give personal credit. The [lesson](../src/ui/firstFlight.js) shows targeting, live costs and cooldowns. The [source studies](direction.md#teaching-by-doing) informed the decision to teach through short actions and keep repeatable help in the Guide.

- [Opening walk](../tests/emberwatch.mjs) follows the path by keyboard, opens Hale's first quest, declines, accepts and claims one Hazel Longbow. Six real wolf records supply staged kill credit. This isolates the offer and claim from combat difficulty. On seed 12345, 23 harvestable trees filled clear sites. A paved plot stayed open and a felled tree stayed down across a scenery restore.
- [Combat lessons](../tests/combat-lessons.mjs) check real class actions against a staged enemy and the straw knight, empty casts, save data and completion by a companion. On a local relay a Ranger guest learned from their own hits before the Warrior host attacked. Both clients saw the knight move when a wall occupied its first spot and return when the wall was removed.
- [Homeland checks](../tests/homeland-gates.mjs) verify one shared start and all five historic routes. [Party camp](../tests/party-camp.mjs) pairs a Stonekin host with a Sylvan guest, shares hunt credit and admits a new Tidekin later. [Visitors](../tests/visitors.mjs) checks different world seeds and a retired ancestry. These checks use a local relay. Real internet latency and public clients are outside this run.
- A separate browser pass muted Lark and rebound Interact from E to L through Options. Both the text and the interaction used L. Hale’s objective, item, payout and all three actions fit together at 390 × 844, 568 × 320 and 1366 × 768. Tracking the hunt moves Lark from the knight to a living target. The tracked objective had been drawn under the lesson. The HUD now removes the duplicate and reserves space for other quests when long hints wrap.
- [Terrain](../tests/land.mjs) reached 323, 330 and 328 places on seeds 12345, 999 and 4242 respectively, with zero cut sprites. [Hunts](../tests/hunts.mjs) retained the 80 bandits on seed 12345. The live guest used to start climbing during an asynchronous test import. Pausing the automated guest clock for the measured climb verifies the initial 190-unit distance, then checks 65 movement updates against the original requirements.
- The production build passed. Vite still warns about the 3,174 kB JavaScript chunk, 1,353 kB gzipped. The structure check passed with 678 modules and a largest circular group of 88. [Projectile checks](../tests/projectile-sim.mjs) matched the individual sweeps.

## Dry Wood and Lark

Hale’s second job used to send players after five loose bundles. Opening Build replaced the gathering directions with instructions for a house. The [revised quest](../src/quests/book/roads.js) asks for one tree and a repair. The [cart](../src/render/signalCart.js) lights up, then three embers return to the feather from the direction of the watchtower. The tower can be outside the camera, so the reply finishes beside the player. Reduced motion uses a glow.

- A [Sylvan Ranger](../tests/dry-wood.mjs) used the offer, normal Gather button, held attack, walking and interaction in local Chromium on seed 12345. The test stages the prior quest and approach to Hale. It checks one map destination, relocation around a player wall, out-of-range rejection, the claim and equipping the lantern without changing either hand. Legacy pickup fixtures cover partial and completed jobs. The old ready state and the new repair stage both used step 1, so saved jobs carry an explicit version marker.
- [Two local clients](../tests/dry-wood-online.mjs) on a relay with simulated latency contested a tree, reconnected and repaired the cart separately. The shared stores increased once per tree. Each hero got one lantern. Acceptance and positions were staged to isolate the competing actions.
- **Touch.** The first 568 × 320 check found a trunk 102 pixels above the camera, a covered Build toolbar, a clipped acceptance button and a minimap over Lark. Touch also failed to gather when the mouse reticle stayed hidden. The guide now points the player toward a visible trunk, and the active finger supplies its own position. The touch check follows the direction with the pad, holds on the trunk, taps Combat, repairs and claims. Both paths use the walking command to cross the clearing and return. We inspected the offer, log and tools at 390 × 844, 568 × 320 and 1366 × 768. Physical devices remain untested.
- **Narration.** All 38 [recordings](direction.md#first-flight-narration) decoded offline. The longest was 4.00 seconds. The six classes passed the real attack and matching caption checks, including the Hemomancer’s shield cap. In a separate browser pass, an analyser measured nonzero playback from the Voices channel for gathering (3.27 s), repair (3.10 s) and the answer (3.19 s). Muting stopped the current source. Muted replay showed only the caption. Re-enabling and replaying each started one clip. Music eased to 78% of the chosen volume during speech and returned to the user setting on mute. These are synthetic voices. Listener preference remains unmeasured.
- First Flight, First Light and solo Factions passed. [Ordinary building](../tests/earthworks.mjs) initially lost the camp checklist when Build opened during a stale hint. Only the two wood lessons now displace the checklist. The rerun passed the palette, mining, walking, tunnels, tools, forge and save restore. The structure check passed with 679 modules and a largest circular group of 88. The production build passed with a 3,185 kB entry chunk, 1,357 kB gzipped. The size warning remains.

## Learning a class

**First action.** [The unlock chart](class-training.md) pairs each class action with a way to try it. The starter rail shows the basic attack and one preview. Selecting it focuses the corresponding spellbook article. The book distinguishes learned actions, the next one and later ones. Movement, travel and the separate talent power keep their own controls.

**Observed.** Six fresh heroes opened their own spellbook preview in Chromium, returned at full Ember and revealed the second action with a personal hit. A new Warrior hit the straw shield and saw the two-wave attack beside Cleave. A Mage returned a staged shared hunt first, kept the reward, then earned Deep Freeze and Meteor together on a hit with Lark hidden. The level route uses staged XP. Thresholds are design choices awaiting an unaided player session.

**Party.** [Two clients](../tests/training-online.mjs) passed locally with and without simulated delay. The delayed relay logged 20 ms with 12 ms jitter on both connections and the returning guest. Each learned independently. Guest movement prediction, an invalid slot, a stale position after a rejected Blink, ship controls, rejoining, level 6 Blink and the level 8 ultimate were covered. No public server was involved.

**Reading a reward.** A separate class icon and prerequisite under the item made the [Dry Wood offer](../tests/dry-wood.mjs) overflow on a 568 × 320 viewport. A single-line header, more space for the objectives and a shorter reputation label fixed it. Both the offer and claim keep all three choices visible. The walk to Hale, the first quest, touch gathering, personal progression and the production build passed. Heavy concurrent browser launches caused navigation timeouts. Reruns with fewer browsers passed. See the [verification record](class-training.md#verification-on-the-working-copy) for replay differences and untested cases.

## The missing patrol

After Dry Wood, stay by the fire for [a class story](../src/quests/book/patrol.js) or take the road to Hearthmere. A hero who earned both quest returns entirely through shared kills can learn the missing actions with a basic hit or at level 2. Hale waits for the fourth action to be available. The quest has no time limit. It can still be offered on a later visit after leaving the forest.

| Hero | What happens in the light | Ring |
| --- | --- | --- |
| Warrior | Time Second Wind against the hammer, counter with Cleave and cover the last soldier’s retreat with War Banner. | The Eighth Place |
| Ranger | Find the last print, call a wolf, then mark the moving courier with a shot before the scent washes away. | Millford Whistle |
| Mage | Freeze the spark as it enters the kiln’s circle. Place Meteor so the impact reaches the kiln. | Kilnheart Coil |
| Shadowstalker | Slip through two moving beams in smoke, steal the clapper and cut the cord. If spotted, intercept a runner instead. | Silent Spindle |
| Necromancer | Gather two skeletons at the helmets, direct them against the shackle with Soulbolt and decide who hears the letter. | Twice Bound |
| Hemomancer | With Smart targeting, shield Fen before the pulse, then channel healing into her. | Fen’s Counting Band |

The quest card gives the binding, timing or recovery hint for the current action. The last step is to collect a keepsake. A companion tending the lantern can ease the hold, pursuit, healing or spell window. The two heroes can make different attempts at the same cart. The [field scene](../src/render/patrol.js) and reward belong to the individual hero. Hale previews the precise ring bonuses, title, gold, reputation and level-adjusted XP. Each story leaves a memento by the cart and changes what Hale says on a return visit.

### What the checks proved

- [Warrior, Mage and Hemomancer](../tests/patrol.mjs) used normal ability keys at level 2 in local Chromium on seed 12345. Missed hammer, early freeze and unshielded pulse all allowed recovery. A save restored after the parry kept the objective. The first run caught a crash speaking to Hale after a claim. The corrected dialogue replayed with Kit’s name. The Necromancer’s two letter choices were taken separately from the same staged save.
- [Pursuit and stealth](../tests/patrol-pursuit.mjs) used walking, aiming and real casts at level 4. A shot without a wolf and a missed Soulbolt gave no credit. Both the stealthy theft and a triggered chase worked. Earlier shots put a courier on the hero’s feet and a lamp in Nels Reed’s supplies. The route now checks for nearby people and supplies, and the courier starts farther along the trail. Each of the six heroes claimed a single ring and title. No combat payout came from the projections.
- [Two browsers on a local relay](../tests/patrol-online.mjs) tested a Warrior host and late Mage with simulated delay and jitter. Covered simultaneous objectives, guest reconnect, relighting at Meteor, early and wrong-class actions, malformed visitor records and a second claim attempt. A separate Hemomancer guest run confirmed Fen’s shield and healing deltas. Another run followed a Ranger guest from tracks to retrieval. Public minion records omit the summoning source and remaining lifetime. A private flag now tells the owner when a companion is ready.
- Solo Factions completed 73 shared road quests and 11 chapters or side quests per faction. Its veteran could accept just the matching class task. Altitude Support and Projectile Simulation passed after adding healing, minion and projectile hooks. A desktop [Dry Wood](../tests/dry-wood.mjs) run caught overflow on the offer. The revised three-action footer passed.
- [Touch](../tests/patrol-touch.mjs) exposed a minimap over the quest card and controls across the fight at 568 × 320. With the new layout, a Warrior tapped the offer, parried in landscape and turned to portrait at 390 × 844 for the counter, banner and retrieval. Both that route and Dry Wood touch passed. A shared SVG compass replaces missing diagonal characters on the party and class cards.
- The production build passed with a bundle-size warning. The structure check found 687 modules with 88 in the largest cycle. The six class scenes were also rendered in 240 staged art checks and 240 offscreen cases.
- These runs stage the prerequisites and some travel. The tests use real inputs for the challenges, with some direct hand-ins. They do not measure how long a newcomer needs to discover the solution. The [Ranger hour](#ranger-opening-hour) below covers one continuous solo route. The other five classes have shorter staged checks. Public co-op and physical phones remain unverified.

## Personal treasure

[Permanent drops](treasure.md) now survive a restart. The two [field hunts](treasure.md#rare-finds) add a spirit pack and a hidden payroll to the opening area. Staged solo play covered both drops with a full bag and the title after restoring. The supply check failed as intended in a separate seeded case, the independent whistle draw won and the next combat draw matched. The paired browser test checked the assisting guest’s journal before and after reconnect. Both screens showed the spirits around the same hero. Mounted skirmishes and the Kiln reload comparison passed again. Local build passed with the existing large-chunk warning at 3,247 kB JavaScript, 1,383 kB gzip. Structure passed with 691 modules and 88 in the largest circular group.

The [equipment journal](treasure.md#equipment-drops) covers 150 sources with separate rules for each hero. A staged Sami kill paid exactly once through a full bag and a chest transfer. The Bell, both dragons, ORISON and three boarding crews exercised different repeat rules. [Evidence](treasure.md#what-was-checked) distinguishes seeded draws, staged defeats and two-browser play.

## Hero motion

The [motion checks](hero-motion.md) cover turning, class clothing, boot contact, gear, a 420-frame Warrior comparison and remote casting. The local paired software profile measured an extra 0.7 ms median for four isolated heroes with readback. Actual frame pacing on a gaming device remains unverified.

## First Hearth

**Before.** A new Ranger had 7 Timber after Dry Wood. Build immediately asked for a whole camp and offered no reachable first mining target. Digging the same square moved the surface away from the pointer. On a short touch screen the palette could intercept a tap on the advertised target.

**Now.** The [optional project](../src/ui/hearthLesson.js) pairs actual stored materials with one useful result, a fire that heals the group. The Terrain and Shelter tabs can offer it within Emberwatch after Dry Wood. Skipping the guide, leaving through the gate, binding a home or working beside a banner leaves the regular camp tools available. The lesson never blocks a quest or grants materials. The [survey](../src/ui/hearthSite.js) looks for a legal site, protects the practice area and cart path and uses the actual tool plane. If a suitable target is offscreen, the card tells the player which way to walk. A held dig on the marked square stops at the promised depth. A fresh press can continue. Level is optional and costs Earth for each layer. The construction palette keeps its last tool.

**Local checks.** Seed 12345, Chromium with a staged Ranger, seven Timber and a completed Dry Wood hand-in. [Held inputs](../tests/first-hearth.mjs) test an iron seam at three layers on desktop and one at four layers with touch. The latter already has enough stone after the third stroke. The solo [construction and restore test](../tests/earthworks.mjs) passed in the regular runner. A scratch bundle initially missed a dynamic import used by that test.

Two local clients on a delayed relay contested the same three layers. Their stamped orders yielded 4 Earth, 3 Stone and 1 Iron once. Only the concluding miner gained personal credit. The guest placed a fire for 4 Timber and 3 Stone. Beyond Hale's fire, the injured host stayed at 95 HP outside the new hearth and reached 102.128 nearby. Guest Skip persisted after rejoining without skipping the host's lesson. This probe staged the quest, movement and damage, issued mining orders directly and used the UI to build and skip. It did not measure public network behaviour or test a physical phone.

## From a fire to a town

**Before.** After placing the Banner, the checklist still priced another banner. After binding, it asked for a duplicate bench. A narrow screen hid the checklist and trade invitations. The normal interaction prompt was behind the palette in portrait. At 568 × 320 the Atlas placed the return button at y = 531.

**Route.** The revised [construction palette](../src/ui/construction.js) prices unfinished parts. Teal shading shows link distance in the world. All construction still requires clearance and materials. With a desktop Ranger at Hale on seed 12345, a camp at (6210, 6690) linked the new fire to a workbench. After the banner the true deficit was four Timber and two Stone. The completed camp stopped asking for materials. The [compact layout](../src/ui/fieldProject.css) exposes Plans and a direct interaction button. Taps at 568 × 320 bound the camp, used Return above the map and chose Prospector. Layout checks included 390 × 844 and 1366 × 768.

**A four-by-four site.** At that banner none of 69 anchors within reach could fit a Cottage. The [survey](../src/ui/houseSite.js) checked a stand point one square north without moving the real avatar. Walking north from the banner exposed a valid footprint centred at (6210, 6510). A normal build brought in Pella the Prospector. Adding the bell at (6090, 6630) formed Sunstead Hamlet. Both the register and Pella's shop opened. A grove tree centred on a tile edge at (6240, 6559) had been visible through a new window until reload. The host now applies the same grove clearance on placement and restore, without timber or Mining or Woodcutting credit. Exterior and interior captures confirmed clear walls and a living tree beside the house.

**Storage.** During a two-client check, switching from a shared chest to the Atlas, then travelling home, left the host sending new chest contents to the guest 805 units away. Switching tabs or teleporting now clears the subscription. On a delayed local relay, an Orchard Apple deposited after travel stayed off the distant client. A full 10,000-slot bag could still merge a matching tonic. Take all left the apple in the chest. A repeated click moved nothing. The visitor and campaign saves, reconnect and forced teleport retained the expected state. [Station replies](../src/ui/townHall.js) now report partial transfers and capacity inside the open book.

The route used a staged Dry Wood completion, donated the additional building materials and positioned the hero near stations. Placement, binding, travel, invitation and the short walk to find the plot used real controls. The online probe used a separate fixture and 30 ± 8 ms of local relay delay. [Guest regression](../tests/towns-online.mjs) includes switching tabs and forced closure. Neither check establishes the time to gather those materials from scratch.

## Ranger opening hour

**1 January 2027.** One fresh Human Ranger on seed 12345 advanced 216,000 active updates at 60 Hz in local Chromium. The game clock advanced 3,600 seconds. The script skipped the prologue, supplied inputs every quarter second, chose dialogue actions directly, used known road coordinates, spent talents, filled empty equipment slots and gathered nearby resources. It used no teleports, granted equipment, direct story edits, healing grants or level grants. It could jump, dash and abandon a stalled waypoint. It left the faction decision open after Sorrel and picked up no later field loot.

| Game minute | Level | Talents spent | Woodcutting | Mining | Timber | Stone | Iron |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 2 | 2 | 6 | 10 | 44 | 44 | 10 |
| 10 | 3 | 3 | 9 | 11 | 69 | 49 | 11 |
| 20 | 6 | 6 | 17 | 19 | 134 | 90 | 19 |
| 30 | 9 | 9 | 28 | 23 | 284 | 114 | 23 |
| 40 | 11 | 11 | 40 | 27 | 497 | 138 | 27 |
| 50 | 13 | 13 | 40 | 27 | 675 | 138 | 27 |
| 60 | 15 | 15 | 40 | 28 | 842 | 144 | 28 |

The hunt paid out at 16.25 game seconds, the marked tree fell at 17.75 and the signal cart was repaired at 20. After Dry Wood at 21.75 seconds, the Ranger marked the courier and the wolf caught it. The class quest finished at 27.25 seconds. The Ranger crossed the Dawn Gate at 36.75 seconds and reported to Sorrel at 77.5. No road or breach alert was observed before the exit. Those times exclude reading and discovery. The hero record decoded at all 70 samples. This checks record readability. Separate tests exercise reloads.

All six abilities went on cooldown. Aimed Shot unlocked Rain of Arrows at 0.75 seconds. Call Wolf and Survival Instinct unlocked on the two hand-ins. Barbed Volley unlocked at 1,009 seconds and Storm of Talons at 1,524.75. The driver first cast Storm at 1,539.25. Cooldown changes show use, not successful hits. The script rendered intermittently, so speech fades in the stills cannot establish real-time duration.

**Two fixes from this route.** The follow-up probes are separate from the uninterrupted hour.

- Four kills into the hunt, the guide said the clearing was quiet while live enemies were nearby. [Tracking](../src/ui/tracker.js) now refreshes on death and quest changes inside the 200 ms cache interval and keeps the opening search in the ward. [All six classes](../tests/combat-lessons.mjs) passed a two-target check. Repeating the same ten seconds with the Ranger produced a live target with 108 health at 57 m and kept the four-of-six counter.
- The driver never replaced the starter bow. Checking the human route showed that accepting Dry Wood immediately could bypass the bag lesson. Hale’s [follow-up card](../src/ui/earnedWeapon.js) offers the exact earned weapon while the starter is equipped. Equip is optional. It uses the ordinary bag command and waits for the equipped item to change. The [opening test](../tests/emberwatch.mjs) checks 1366 × 768, 390 × 844 and 568 × 320, then equips by Tab and Enter and confirms a single returned starter. A separate run filled 10,000 slots. The weapon was held with its actual class bonus, no Equip button appeared and Dry Wood remained available.
- A Ranger guest on a local relay with 65 ± 14 ms simulated delay already had a same-name bow. After two clicks and a repeated claim, both clients agreed on the new serial in the main hand, one starter and the other bow in the bag. The Warrior host retained their kit. The guest accepted Dry Wood normally.

**Build checkpoint.** The integrated production build and structure check passed after the handoff fixes. There were 712 modules and 88 in the largest cycle. Vite still flagged the 3,331 kB entry chunk, 1,417 kB gzip. [Map measurements](engineering.md#first-surface-map) and [four-hero comparisons](hero-motion.md#cost-of-four-moving-heroes) cover two different rendering costs. No attempt was made to infer hardware frame rates from software Chromium.

**Next playtest.** This route reached level 15 without dying and first sampled Woodcutting 40 at minute 39. A skilled script can aim every quarter second and knows where to go. Watch a new player choose whether to equip, read the third skill, leave the ward, discover a faction and pick up field loot before changing combat or experience rates.

## Opening hour before consolidation

An automated human Ranger played 216,000 simulation ticks at 60 Hz in Chromium. The driver used movement, quest actions, held attacks, abilities, talent spending and nearby harvesting. It used no teleport or level grants during the hour. It read the hero save back each simulated minute. The separate origin and encounter checks below use staged positions and fight states.

| Simulated minute | Level | Deaths | Woodcutting | Mining |
| --- | --- | --- | --- | --- |
| 10 | 3 | 0 | 11 | 13 |
| 30 | 6 | 1 | 40 | 27 |
| 60 | 11 | 4 | 40 | 38 |

The Ranger finished the first two Emberwatch quests and spent 11 talent points. The route exposed two navigation problems. Clicking into the field could steer the hero straight into the wall. The next long click toward Sorrel could leave them walking into the river. Click movement now aims for the gate and nearby bridge approaches. A separate rerun reached Sorrel and completed the third quest.

The opening teaches combat and gathering quickly. The jump from the gate to a distant quest is the weakest part of the route. Watch how often new players find the river crossing without using the atlas. The driver harvested aggressively and reached Master Woodcutting by minute 30. Compare that with players who follow quests before changing the thresholds.

## Shared start and historic gates

[Homeland checks](../tests/homeland-gates.mjs) sample the playable area every 50 units, inspect wall clearance, spend and reset a talent through the panel, wait about 82 seconds in town, and walk through the proper gate. The human check also clicks across the river. The bell and crisis stayed idle during the protected opening.

| Home | Region key | Samples |
| --- | --- | --- |
| Emberwatch | plains | 5,358 |
| Thorn Circle | glade | 2,729 |
| Smokehollow | ashfall | 3,824 |
| Wintercairn | cairn | 2,232 |
| Gullrest | isle | 2,553 |

Emberwatch used to straddle the Drowned Hollow. Terrain colour and region selection now share one boundary. Keep coverage of these five locations for existing characters.

## Talents

The [tree audit](../tests/talents.mjs) covers six classes, 18 trees and 257 talents. Five points unlock each successive tier. With one point per level, a hero can take a first capstone at level 31 and has 29 points left at level 60. This keeps a real choice between a deep build and a split build. Tied trees resolve in definition order, which is hard to infer from the panel. Assassination has 35 available ranks against up to 40 elsewhere. Compare viable builds before changing its options. This check establishes progression and refund behaviour. Class damage balance still needs combat comparisons.

[Refund checks](../tests/wardrobe.mjs) distinguish an aggressor targeting the hero from an unrelated skirmish. The six-second delay after personal combat remains. The solo panel shows the wait while the world is paused. The host validates online refunds.

## Other focused checks

- [Dragon raid](../tests/wyrm.mjs) covers the three-second immunity and hidden bar, meteor placement, White Heat, floor break and hydra. [Seraphel](../tests/maw.mjs) covers staggered circle warnings with the original detonation schedule.
- [Helix traversal](../tests/march.mjs) samples walkability along the spans and advances all 14 objectives with staged kills. [Helix](../tests/helix.mjs) covers a wipe and debug actions. This does not establish a full group's clear time.
- [Void March online](../tests/march-online.mjs) uses two Chromium clients and the local relay. Both players bind the same three openings independently. A warden's loot previously intercepted the guest's E press. The shard now takes priority until claimed or expired.
- [Gathering](../tests/earthworks.mjs) checks save restoration. [Party gathering](../tests/earthworks-online.mjs) checks a contested harvest and reconnect. Only the last swing earns personal credit, and the party receives one payout.
- [Boarding](../tests/privateers.mjs) checks guest class attacks, looting and ship upgrades. [Flight](../tests/realms.mjs) checks air and ground transitions. Visual spot checks included wall corners and gates, coastal chart boundaries, Helix floors and the breach cinematic.
