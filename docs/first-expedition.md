# The first expedition

[Development context](../DEVELOPMENT_CONTEXT.md) · [Direction](direction.md#sandbox-and-rpg-progression) · [Road to Hearthmere](beyond-the-gate.md)

The Bell expedition shipped in [3ec467e](https://github.com/maje-software/riftbound/commit/3ec467ed5c17f19f696e4355623cf15f1ff4816a). [Pages deployed the build](https://github.com/maje-software/riftbound/actions/runs/53319188884) and the public bundle contained the bell, forged equipment and revision 43. The journal observations below describe that build. Continue with [Dead Letter Road](dead-letter-road.md) for the new handoff after the Glasswing.

## Hearthmere at level 2

Playtest baseline at [fc72265](https://github.com/maje-software/riftbound/commit/fc7226597e4f61916d0f8a78b5a1d3860e1e0535). A new Human Ranger on seed 12345 reached Envoy Sorrel at level 2. The envoy suggested speaking to the survey patrol. Captain Elira's first three offers recommend levels 31, 35 and 42. The HUD offered the two capitals. A player who wanted local work had to guess who to speak to and open each contract to see its level.

Sorrel now explains the two waystones and suggests Dunstan if his first task is available. Both rulers still take visitors without an oath. An unpledged player in the city can mark the stables, then choose to follow the apple trail. The choice leaves manual pins alone until clicked. The quest list shows suggested levels before acceptance for ordinary contracts. They remain suggestions. Prologue and class introductions keep their existing presentation.

A straight bearing from the square wedged the player against a house about 38 m short of Dunstan. The route now skirts the fountain, takes the market street to the north gate and guides the return. One of the four apples originally fell across Hearthwater at (2111, 14488). All four are now on the town side. Their quest ID and collected indices stay the same. An apple has a leaf, a highlight and a named interaction prompt.

## Evidence and limits

- In local Chromium, a new Ranger completed the opening hunt, gathering, cart and class tasks. From the Dawn Gate the script followed onscreen directions with eight-way movement, sidestepped obstacles and used unlocked attacks. It marked the stables, spoke to Dunstan, gathered all four apples and returned on foot twice in separate runs. Each run used a fresh character, a manual clock and scripted controls without level, material, gear or travel grants. These are navigation checks. The script skips reading time and uses game state for combat and the early tasks.
- The observed turn-in left the Ranger at **level 2 with 55/86 XP**. Dunstan then offers **The Untamed** at level 8. Keep the early stag attempt optional. This gap is the reason to introduce the tower here. The new handoff alone cannot carry a player through to the dungeon.
- `node tests/hearth-road.mjs` exercises six movement strides around the square and through the north gate both ways with static walls and buildings. A separate sweep covered 157 nearby starts at six strides each. Trees, other players' structures and combat still require player steering.
- Inspected the crossroads and apple trail at 1280 × 720 and the crossroads at 390 × 844. Checked Elira's offers at 1280 × 720, 390 × 844 and 568 × 320 in a separate staged visit after the walk. All three levels and the exit fit together at the short height. No browser exceptions. Production build succeeded with the existing large chunk warning.

## Bring the Strays Home

Follow the stables lead or visit [Threshers’ Reach](../src/world/kestrelRoad.js) independently. Farrier Dunstan remembers his sister ringing the bell to call the horses home. The quest credits a previous victory. A winch on the southern lip marks three routes. Choose again there or ignore the marker.

- East of the winch a long bridge crosses the cut. Take the north bank back west.
- Jump at the blue rope, then walk northwest underground to the smithy. The ladder joins both stations before either is repaired.
- Lay seven **Planks** north from the bank. A tree gives eight timber, so the bridge and the yoke together take more than one tree. The intact planks stay usable in either direction.

The [tower](../src/player/kestrel.js) needs three timber and the forge needs four stone and one iron. A detour points to a real boulder when the shared stores run short. Either station can come first. The iron heart and kestrel stamps on the anvil repeat the smith's working song. The pattern is untimed. Mistakes and a full bag leave the resonator intact.

[The Hollow Chime](../src/encounters/chime.js) is a brass bird. Lure its answering strike into the bird for a stagger, dodge the pinions, then jump or step through a gap in the returning wave. The fight belongs to the north bank. A wipe or retreat leaves both repairs intact. Eight seconds after a victory the player can ring again.

A living participant earns a resonator while there is still a use for it. The [cage](../src/player/cable.js) is a single permanent world purchase. A [class weapon](../src/items/kestrelPlans.js) is personal. Spend at the tower or winch for the lift or use the anvil beneath the tower. A second clear buys the other reward. A visitor to an already restored world only needs one win for their weapon.

| Class | Weapon | Additional effect |
| --- | --- | --- |
| Warrior | Ringer’s Maul | Every fourth hit cuts 1.5 s off War Banner |
| Ranger | Galehook Bow | Every fifth hit slows for 1.5 s |
| Shadowstalker | Hushfeather | Every sixth hit grants 1 Edge |
| Mage | Vane of Sparks | Every fourth hit restores 5 Ember |
| Necromancer | Rook’s Vigil | Every fifth hit extends skeleton life by 1.5 s up to 25 s remaining |
| Hemomancer | Cup of First Light | Every third hit heals nearby heroes and the wielder for 2% of their maximum health |

## Playtest findings

- A new Ranger on seed 12345 used the long bridge, gathered eight timber and mined one boulder. Both repairs left five timber and no stone or iron. At level 4 with 34/116 XP the Ranger beat a 1,786 HP guardian with the Bent Hunting Bow, reaching level 5. The Ranger tempered and equipped the Galehook Bow, won again, paid for the lift, rode south, walked back and finished with **124/132 XP at level 5**. An earlier attempt to call the guardian one second before the bell cooled failed as intended. Both clears used scripted aim. The first took about 17 simulated seconds and the second 11.
- Staged level 3 Rangers and Warriors each won on 999, 4242 and 12345 with only starter gear and early skills. On 12345, 999, 4242 and 4882, staged walkers built the crossing, walked back, changed routes, jumped and walked to the forge. Seed 4882 shifted the southern anchor one tile west. The compass now checks the actual plank lane there. A pine partly obscures the hanging sign on that seed. The winch and prompt remain usable.
- The first neutral run after adding the bell exposed a second gap. A Ranger took the Emberwatch waystone to Nels, invested in Marksmanship, enchanted the earned bow twice, collected the passenger lists, cleared the Belfry and returned for the amber lights and the Warren. Standing still killed the Ranger at the Brass Kestrel. Movement, jumping and dashing won the retry. The report left the hero at **level 8 with 3/187 XP**. The direct stag bearing ended in water. Approaching over Hearthwater Bridge worked. After the stag, lens fragments, five creatures and Cinderclock Works, the Ranger was still **level 10 with 62/228 XP**. The observatory bearing led into the river and the northern bridge led into the ridge. The southern bridge and Rookfall Pass worked. After earning the Glasswing the Ranger was **level 11 with 79/250 XP**.
- The two [court roads](../src/world/courtRoad.js) originally led into a Highcrown house and a Lumenfall wall. In Chromium, two staged Rangers started at Sorrel at levels 5 and 6. Each marked the capital, travelled by atlas, walked to the ruler, pledged and took both orders. With starter weapons, assisted aim and no talents the six kills and concurrent five-kill order took 109 and 92 simulated seconds from the palace. Walking back took 98 and 78 seconds. Both earned their own gloves and took the banner order. The idle Black Death altar no longer hides the objective near Crow’s Rest. Checked both the idle panel at the altar and wave one.

## Changes after the playthrough

The [journal](../src/ui/tracker.js) surfaces an optional expedition and relevant court jobs. The [atlas](../src/ui/frontierPanel.js) offers a known stone near a marked quest. Its travel action still goes through the host's existing safety checks. The neutral trail highlights three stones, the southern gate, two river crossings, Rookfall Pass and the way to the observatory. Interactions name the fruit, pages, lights and glass. Hand-ins precede distant contracts. Inside the three dungeons the tracker points to local rooms, equipment and switches. Tavi’s final report opens the journal lead for the crane roads even if the character missed Barleycross.

[First discoveries](../src/encounters/firstJourney.js) pay once per hero. Attuning Saltwind Strand, Briarfall and Moonglass Reach pays 24, 33 and 45 XP. Each choir pays 30, each moth 36, each vent 40 and each dynamo 22. The three first clears add 80, 95 and 115 respectively. The maximum across those stops is 714 XP. Each side-room activation credits living participants inside. Rest stops and repeats have no extra payout. Existing boss records and attunements stand. No XP catch-up is applied on load. The three [wearable keepsakes](gameplay.md) adapt to the equipment rules when earned.

## Reliability and cost

The [campaign check](../tests/kestrel.mjs) includes occupied anchors, old records, save failure, ride state and ten distinct original effects with the effects bus muted or enabled. The [class check](../tests/kestrel-weapons.mjs) covers the hammer sequence, each power and a save round trip. The [guardian check](../tests/chime.mjs) covers warnings, stagger, wipes and participants. The [relay check](../tests/kestrel-online.mjs) used two local Chromium clients with a 25 ms delay and up to 8 ms jitter per direction. A guest joined mid-fight, earned a separate reward, rode both ways, forged and reconnected. Competing repairs and lift spends charged once. The [dungeon check](../tests/expedition-pay.mjs) stages movement and killing blows. A returning visitor earned only the two previously missed choir discoveries, plus ordinary kill XP.

Independent delayed timers in the local relay simulator reordered messages. A 4,096-message probe saw 2,958 misplaced replies before the fix and zero after it. Queueing simulated links preserves order. Normal relay delivery stays synchronous.

For isolated [drawing cost](../src/render/kestrel.js), two local headless Chrome 156 runs used a 1280 × 800 software canvas at DPR 1 on seed 12345. Each scene warmed up for 120 frames. Each run rotated through 20 batches of 60 frames per scene with one pixel read back per batch. Median and nearest-rank p95 below are milliseconds per draw over 40 batch means. These numbers include depth drawing and light registration. They exclude simulation and final compositing. They cannot predict a complete frame on another GPU.

| Scene | Median ms | p95 ms |
| --- | ---: | ---: |
| Empty | 0.002 | 0.005 |
| Culled, zero draws | 0.002 | 0.003 |
| Ruin | 0.362 | 0.942 |
| Restored | 0.428 | 1.117 |
| Guardian wake and peal | 0.539 | 1.312 |
| Moving lift and both stations | 0.668 | 1.663 |
| Cold forge | 0.182 | 0.332 |
| Lit forge | 0.248 | 0.348 |

## Repeating the journey

Two more fresh Human Rangers on 12345 followed the neutral trail all the way from creation. Each used the Dawn Gate, met Sorrel, gathered four apples, restored both stations, forged the bow first, earned the lift on the second victory and rode it back. They completed 15 quests and discovered all three waystones and all ten side rooms. Both reached **level 13 at Nels**, handing in A Debt of Brass after Cinderclock Works. Neither needed an oath. After defeating Orris and earning the Glasswing, both used the journal to put Ashguard on the compass at (21705, 25972).

| Stop | First run | Repeat |
| --- | --- | --- |
| Return the apples | Level 2, 54 XP | Level 2, 54 XP |
| Return from the tower | Level 5, 124 XP | Level 5, 124 XP |
| Report Lanterns for the Crossing | Level 8, 119 XP | Level 8, 119 XP |
| Hand in A Debt of Brass | Level 13, 19/297 XP | Level 13, 9/297 XP |
| Earn the Glasswing | Level 13, 231/297 XP | Level 13, 225/297 XP |

The first run needed a detour around a rocky grove on the way to Tavi. The repeat used the atlas's Briarfall shortcut and the new route through the clearing. The Ranger finished with nine points spent in Marksmanship, four in reserve and six skills learned. Equipped gear included the Galehook Bow, Kestrel’s Orrery, Millford Whistle, Tavi’s Polished Lens and Waystone Compass. Materials came from gathering and ordinary play. The bow could still be enchanted at the waystone forge.

The journal originally opened Tavi's level 60 contract under the level 13 crane lead. When the local trail runs out, it now offers up to two suitable expeditions. On this route those are The Price of an Echo (14) and Three Fires for the Missing (12). A [focused browser check](../tests/keepsakes.mjs) verifies that A Crown Is a Lid remains selectable in Wider world.

A third fresh Ranger verified the revised journal after the same journey, reaching level 13 with 9/297 XP at Nels and finishing with 206/297 XP at Tavi. The player could mark Ashguard, open Wider world, select Tavi’s level 60 contract and reopen the journal with that choice intact. All three browser runs finished without uncaught page errors.

These runs used local Chromium, a manual simulation clock, scripted input and state-assisted aim and navigation. The script used ordinary movement, combat, travel and interaction actions. It never set a position, granted experience, equipment or materials, or bypassed a travel unlock. The three runs measured progression along an exploration-heavy route. They skip reading time. They do not measure how long a new player will need or guarantee level 13 for a player who skips optional rooms. The class, alternative route and multiplayer checks used staged setups. The relay check used local clients and simulated network conditions.

## Next checks

- Observe unaided players choosing between the court roads and the neutral trail. Compare the timing of the first talent spend, the first forge and the second guardian fight on mouse and touch.
- Repeat with a melee hero and fewer discoveries. Check where the player needs another job before the Works.
- Try heavily built older worlds with modified banks and a busy remote co-op session. Check sign visibility and whether late arrivals understand who owns the remaining resonators.
