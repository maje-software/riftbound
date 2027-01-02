# Dead Letter Road

[Development context](../DEVELOPMENT_CONTEXT.md) · [The first expedition](first-expedition.md) · [Checks](../TESTING.md)

## Finding the route

Start at level 13 with **Tavi Reed** at the west end of Moonglass Reach. Open the quest log and choose the lit class chapter. Select **Find giver**, follow the bearing, then unfold the sheet in the field. A seal is a trinket. Equip it in either slot. Spend a talent point to unlock your leading tree’s signature, normally **V**. A successful signature releases the selected engraving. Open **Talents** to manage the seal, including recovery if it was lost. The second choice is reversible outside combat. Tempering strengthens both choices.

On [the Bell release](https://github.com/maje-software/riftbound/commit/3ec467ed5c17f19f696e4355623cf15f1ff4816a) a level 13 Ranger had the Glasswing, a mixed set of dungeon gear and little direction beyond the two cranes. A straight walk from Tavi to Ashguard stalled on the river at 18858, 18743, roughly 777 m from the goal. The Glasswing is a ground mount. The new [directions](../src/world/ashRoad.js) aim along the bridge, around the gorge and below the raised causeway. The atlas keeps the final destination.

The road crosses the border without an oath. Civilian mail remains open to both armies. The old mountain post, court stories, optional hunts and early quests are still available. There are seven new fast travel stops. Discover one on foot or earn the next through a delivery. Use the atlas when safe. No stop forces travel.

| Stop | What to look for |
| --- | --- |
| Moonglass Reach | Tavi offers the first class story at 13. A successful impression opens travel to Old Toll Fort. |
| Old Toll Fort | Catch four loose cranes east of the south junction. Ness also wants the rider on the axle hunted down. |
| Ashguard | Work three hot anvils, quench the wire and take the low bridge west to Brassjaw. Venn offers a separate hunt south of the fort. |
| Sleetwatch | Cover five receivers in shadow. Irsa offers a new engraving at 20. Follow the ice light east toward Rimeglass. |
| Rimeglass | Read the prism and walk two three-symbol sequences. Ask Alla for a cloak hunt. |
| Silkbank | Stop walking to settle each moth. Oriel offers a ring hunt. |
| Mosslight | Mix two batches of solvent. Return to Anet at 27 to temper the seal and choose the recipient of the class letter. Look southeast for Morrow. |
| Opal Court | Print an address south of town. Pick a courier for 175 standing and claim *Keeper of the Unsent*. The Wardens suggest Captain Elira’s patrol. The Circle sends word to Mira. Both surveys remain available in Hearthmere. |

## Six ways through the same story

Each row has three [authored chapters](../src/quests/book/callings.js). The [field checks](../src/quests/callings.js) read actual casts, movement, summons and impacts. The player can retry a miss without losing an earlier success. The final letter offers standing with the Wardens or a class-specific community. The courier choice is independent of the [two engravings](../src/items/sealPlans.js).

| Class and seal | One field challenge | First engraving | Alternative at level 20 |
| --- | --- | --- | --- |
| Warrior · Ram’s Teeth | Quake, plant the banner and catch a strike | Breach readies a sweeping Riposte | Holdfast parries an incoming hit |
| Ranger · Gale Spindle | Rain arrows over both tracks and pin a moving bird | Fletching rains ammunition | Slipstream accelerates the hunter and wolves |
| Mage · Star in Glass | Blink out of a spill and protect the glass | Afterglow calls a delayed meteor | Refraction refreshes Blink and shields the caster |
| Shadowstalker · Borrowed Minute | Steal a copy and mark the right figure | Cut Time gives Edges and advances Death Mark | Dark Exit leaves smoke and speeds escape |
| Necromancer · Empty Reliquary | Work with graves, the pact and a harvest | Unlatch calls a wraith | Bone Tithe grants drain and a minion barrier |
| Hemomancer · Threaded Heart | Manage a pulse, its release and overflow | Quick Stitch advances mastery | Lifeline shields the most injured ally in reach |

## What moves and what persists

The [host](../src/encounters/dispatch.js) owns spawns, warnings, damage, casts and payouts. One regional guardian can be active at a time. Starting a fight is optional and does not require the contract. Completing the fight early counts when the contract is taken. Only living participants in the field earn a first-clear piece. Repeats pay reduced XP and gold. The new plates use the existing equipment and personal award paths.

| Guardian | Response | First clear |
| --- | --- | --- |
| Brassjaw, the Wire Thief | Step on a hook before the snap or jump the wire. A thrown spool comes back. | Spoolwright’s Pauldrons |
| The Walking Lantern | Follow the moving shadow through the flash. | Northlight Visor |
| Morrow, the Last Scribe | Move through the spring to clear crossing ink strokes. | A Thousand Unsent Letters |

The host replicates the [marks](../src/encounters/dispatchMarks.js) used for damage. The [art](../src/encounters/dispatch.draw.js) and [warnings](../src/encounters/dispatchWarnings.draw.js) draw those marks. Quitting a fight clears its transient state. The save stores personal claims, seal stage and choice, objective progress and standing. A reloaded scene reconstructs its moving pieces. The hero keeps credit for each stamp. A wild copy of a bounty animal cannot advance the contract. Each marked hunt pays its own class-fitted item once.

## Playtest record

At the time of this check GitHub Pages was serving the Bell build, revision 43. The new chapter uses `orison-44` locally. Use matching clients. Keep the original save before moving between releases. The chapter adds new item and quest IDs.

An earned Human Ranger save from the Bell build started at **13 with 219/297 XP** on seed 12345. The two runs below used that same save, local Chromium, a manual clock, scripted inputs and state-assisted aim, timing and navigation. They used normal combat, equipment, travel, quest and talent actions. No XP, position, invulnerability or damage grants were used on those routes. The shorter route reloaded at Rimeglass to repeat a delivery after a missed turn-in in the input script. Times on this clock do not estimate a first-time player's pace.

| Point | No optional hunts | Old Toll and Ashguard hunts |
| --- | --- | --- |
| Earn Gale Spindle | 14 · 202 XP | 14 · 202 XP |
| Accept Irsa’s class chapter | 20 · 137 XP | 21 · 259 XP |
| Start the tempering trial | 27 · 405 XP | 28 · 350 XP |
| Report Morrow’s defeat | 29 · 225 XP | 30 · 120 XP |
| Complete the Opal letter | 30 · 433 XP | 31 · 298 XP |

The first earned walk exposed an anvil under the Ashguard Causeway. A hero on the ground could see it and could not interact. The anvils and other affected stations moved clear of overhead spans, gates and a caravan route. A tracked class or mail objective now outranks the optional crane reminder. The compass gets out of the way of the guardian bar. The shorter run reloaded at level 30 with the second engraving, tempered trinket, three boss pieces, both recipients and both titles. The log and reward layout were inspected at 1280 × 720, 390 × 844 and 740 × 380.

- **Staged checks.** All 18 chapters used real class actions at prepared levels and sites. All 12 engravings, both trinket slots, save boundaries, refunds and bag pressure were checked separately. Seven contracts used actual interaction presses, including wrong symbols and missed timing windows. The four-seed survey included 12345, 999, 4242 and 4882. Walking checks covered 19 Ashguard routes at nine stride lengths on five seeds, 855 traversals excluding combat.
- **Local multiplayer.** Two Chromium clients on a delayed local relay exercised simultaneous summons, a guest cutting a wire, guest initiation, late arrival, personal gear, engraving changes, disconnect recovery and opposite couriers. The network checks stage positions and boss damage. A separate same-room test checked duplicate wild targets and distinct ring rewards. No public server or four-player latency result is implied.
- **Rendering.** Chrome 156 software canvas, 1280 × 800, DPR 1. Isolated guardian and warning work used 120 warm-up draws followed by 20 batches of 60. Median and p95 are per-draw batch averages, in milliseconds. Idle measured 0.003 and 0.007, Brassjaw 2.07 and 2.64, Lantern 3.35 and 4.41. With the dense spring, ink and seal pattern, Morrow went from 9.14 and 10.09 to 5.23 and 6.32 after caching the stroke and seal artwork. World rendering and simulation are excluded.
- **Sound.** Nine [effects](../src/audio/dispatch.js) were rendered through the normal effects path at 24 kHz. Distinct, finite signals peaked between 0.657 and 0.864. The muted path bypassed allocation.

Next, watch an unaided melee player find each giver and repeat the full route in a mixed party on a heavily built world. In particular check whether a first-time player recognises that an engraving needs both an equipped seal and a signature. The two earned paths used one class and one geography.
