# Treasure and recovery

[Gameplay](gameplay.md) · [Engineering](engineering.md#network-and-persistence-contracts) · [Checks](../TESTING.md#release-quality-checks)

## Keeping an earned prize

**Local playtest, 1 January 2027.** A boss can award equipment the hero will never see a second time. A victory belongs to that hero as soon as it happens. If the owner saves before picking up permanent equipment, returning to the game puts the original item within reach at the new checkpoint. Use Interact to take it. A full bag leaves the item in place.

| What the hero left | What survives a save |
| --- | --- |
| Permanent, manually collected equipment | The exact item, including its serial, rolled stats, name, lore and modifications. No world position or timer. |
| Temporary gear and potions, supplies or a quest clue on the ground | No pickup. Existing time limits and acquisition rules still apply. |
| Gear already picked up | The bag or equipment slot. No second pickup. |
| Direct rewards earned with a full bag | The existing first-in, first-out queue. They enter the bag when space is available. |
| The Blood God’s sceptre | Its existing separate unlock and return rule. |

[Hero records](../src/save/hero.js) optionally include `earnedDrops`. The [reader](../src/save/archive.js) checks the item shape, slot, stats, serial counter and duplicate ownership before restoring anything. The [campaign](../src/save/campaign.js) or [hosted visitor](../src/save/visitors.js) selects a safe arrival first. Then [personal pickups](../src/items/field.js) use the regular landing and collection rules. A fresh roll, combat payout or extra victory is never issued on load. Keep the live room's reconnect seat separate from this disk restore path.

Older saves are still readable. An older save with only a victory stamp cannot distinguish a lost item from one the player sold, stored or traded. Do not mint another copy from that stamp alone.

### Reproduction and evidence

On local Chromium, two isolated Ranger profiles on seed 12345 entered the Kiln through the normal gate. Travel, invulnerability and lethal damage were staged. Both runs waited for Vaelrath’s immunity to end and used the normal strike and defeat callbacks. One hero took the Wyrmheart Mantle before saving. The other left it on the floor. Each left a temporary potion too. Both resumed through the title, took the Vorrakai checkpoint, defeated the hydra and returned through the seal for a repeat Vaelrath kill.

| Checkpoint | Before the fix | After the fix |
| --- | --- | --- |
| Collected before save | One mantle in the bag after reload | One mantle in the bag after reload |
| Left uncollected | 96 gold and victory saved. No serial or name anywhere in the save. | Same victory and 96 gold. One mantle with the original serial at the return point. |
| After interacting, clearing the hydra and replaying Vaelrath | The second hero still had zero mantles | Both heroes had one mantle each. Both earned the separate hydra prize. |
| Temporary potion | Gone | Gone |

[Field loot](../tests/field-loot.mjs) exercises two permanent rewards, temporary equipment, full bags, invalid records, repeated restoration, the sceptre and single pickup. [Visitors](../tests/visitors.mjs) exercises a second room, different seed and the host’s separate inventory.

On the local relay, a returning guest moved from seed 12345 to 9642. The host stood on the exact pickup and could not take it. The guest pressed E without moving and recovered the original item. A later restore showed one copy in the bag, no new pickup and no temporary equipment.

## Rare finds

In **Quests → Rare finds**, inspect the two [hunt tables](../src/items/hunts.js). All levels and classes qualify. These are optional journal entries. They take no inventory space and cannot be traded, sold, salvaged or put in town storage. The journal shows current odds, total qualifying kills and assists since the update, and the number on which the treasure appeared.

| Source | Personal chance per eligible kill until found | One permanent discovery |
| --- | --- | --- |
| Gloam, Moor and Thornwood wolves or Starfang | 0.1% | **The Split Whistle** calls three harmless spirits around the hero for six seconds on land. Use it again when they fade. Party members can see the spirits. |
| Greenwood and Red Sash bandits including ambushers, cutthroats and patrols | 0.1% | **The Widow’s Payroll** marks the signal cart at Emberwatch. Search the wheel with Interact to recover 80 gold and the title **Last on the Ledger** once. The hint and pin follow the cart if a building changes its location. A pending cart repair takes priority. |

[Defeat](../src/player/combat.js) settles the current life once. The living finisher and each qualifying [assistant](../src/player/assists.js) get separate draws. In a party, the assistant must be within 900 units in the same space, with a hit, control, aggro or direct support in the last ten seconds. Idling nearby gives no roll. Quest credit, XP, Ember Rush and old supplies retain their own rules. Never roll here for a soldier’s fallback player, a scripted encounter, dead or downed heroes, friends, practice targets, raid posts, summons, Sami, hounds, cats or the cattle proxy.

The [host or solo game](../src/items/heirlooms.js) gives each hero an independent 32-bit seed on the first hunt or save. Each family has its own lifetime counter. A family name and counter produce one draw below 0.001 for a win. Changing seats, world seeds or another family's count cannot change it. The [reader](../src/save/archive.js) checks the family, counter and original draw. Keep the v1 family IDs, draw formula and win threshold stable for existing records. An award stops further drops of that find. Loading a profile clears the short-lived pack effect. The guest gets only their own journal, plus the ordinary public avatar animation for each user of the whistle.

### Evidence and pacing

- [Probability check](../tests/spoils-rates.mjs), seed 910137. One million raw draws per family produced 1,015 wolf successes and 985 bandit successes, against 1,000 expected each. The exact 0.001 boundary loses and a value immediately below it wins. With independent draws the mean is 1,000 attempts, the median 693 and the chance of nothing after 1,000 is 36.77%. These are optional prizes with no quest, power or build gated behind them.
- Six automated solo hunts, three simulated minutes each at levels 2, 4 and 30 on seed 12345. Staged starting level and travel, Rusty Billhook, no talents, normal health, attacks, movement and respawns. The controller targeted the nearest visible pack member or ran toward its spawn. Western den around (5701, 7329), 27-second respawn, 22 / 23 / 26 credited wolf kills. After discarding the first stocked minute, 420–480 per hour implies a mean of 2.08–2.38 active hours. Greenwood crew around (7826, 8144), 30-second respawn, 14 / 18 / 18 credited deaths. Level 2 died twice. At levels 4 and 30 the crew sustained 360 per hour, a 2.78-hour mean. An ambusher-only table would triple that. Rates use field loot opportunities before the new awards and exclude travel to camp. A human route, party and wider area will differ.
- [Solo Chromium](../tests/spoils.mjs) stages the two roll counters, travel and lethal damage on actual spawned enemies. Uses a full bag, real quest log and atlas controls, cart interaction, restored prize record and an expired spirit pack. The last staged death deliberately fails the supply check. The whistle still lands and the next combat draw matches the unchanged stream. At 390 pixels wide the panel has no horizontal overflow. [Two local clients](../tests/spoils-online.mjs) use a staged common wolf and a delayed relay. Seeds 1 and 2484 exercise an assisting guest win and a host miss. Checks duplicate callbacks, ownership, saved guest, reconnect, journal and repeated whistle use.
- A recovered trophy used to sit under the hero. [Landing](../src/items/field.js) now checks collection reach beside the waystone. A guest hovered the displaced name and saw the right comparison card. A separate HUD capture at 1366 × 800 showed the cart prompt overlapping Ember Rush by 16 px. [Anchoring it to the bar](../src/ui/gilt.css) gave 8 px of clearance. Staged Lark captions, map bearing and timer were checked at seven sizes from 360 × 650 to 1600 × 900 on Chromium. Other browser engines and physical phones remain unchecked. The [effects test](../tests/field-loot.mjs) measured all 18 bank cues, including [the new whistle](../src/audio/encounterCues.js).

### Design references

Code review of [Shattered Pixel Dungeon’s thief](https://github.com/00-Evan/shattered-pixel-dungeon/blob/master/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/actors/mobs/Thief.java#L92-L112) showed separate handling for the stolen item and a diminishing random reward. Keep an already earned item distinct from the next chance roll. A diminishing chance would contradict the visible fixed odds here. [Dungeon Crawl Stone Soup](https://github.com/crawl/crawl/blob/master/crawl-ref/source/mon-gear.cc#L1323-L1331) gives Nikola a chance to carry a particular unique weapon alongside his [electrical equipment identity](https://github.com/crawl/crawl/blob/master/crawl-ref/source/mon-gear.cc#L948-L952). Use family connections players can recognise, while keeping unique ownership personal in a persistent party. The pack echoes the wolves’ circling attack. The stolen payroll leads back to an earlier landmark.

## Equipment drops

Open **Quests → Equipment drops**. Search for a name, place, slot or rarity and filter by source. The list gives the base chance per eligible win. The right page shows the selected hero’s stats, the correct owner, the next chance, the latest possible win and any first-clear requirement. A check means this hero has earned the reward, including a prize on the ground or waiting for bag space. Use Interact to collect a personal drop. A Riftbound treasure carries its source seal and the comparison card names the source.

**Local catalogue, 1 January 2027.** 150 entries cover all 21 recorded victory IDs and more encounters. The Night Kite, N’Zhaloth and Amathis pages describe existing first rewards. Challenge the Kite before leaving the ward. N’Zhaloth and Amathis stay defeated in that world and their relics still roll bonus stats. The other 147 entries grant one extra piece per hero per source. Some are limited to repeat clears. Vaelrath still gives the Wyrmheart Mantle on the first victory. Starting on the next clear, each participant on the bell floor gets a 20% chance at the Cinderscale Reliquary, guaranteed on the fifth repeat. Wearing it in either trinket slot leaves cooling scales behind a dash. It does no damage.

| Source data | Entries | When the host awards the item |
| --- | ---: | --- |
| [Ordinary enemies](../src/items/fieldTreasures.js) | 23 | Killing blow. Patrol roles, ambushes, Cutthroats, Sami and exterior Covenant Wardens take their own paths. |
| [Elites](../src/items/eliteTreasures.js) | 46 | Match the spawn and its actual role. Nearby participants or heroes at the matching quest step. |
| [Dungeons and Black Court](../src/items/dungeonTreasures.js) | 16 | Original packs, boss room or ring. A named execution can belong to a single hero. |
| [World, ocean, events and caches](../src/items/worldTreasures.js) | 33 | Specific milestones, from a chest opener to a finishing diver or the crew aboard a prize. Includes the Sunken Crown and the three existing rewards above. |
| [Raids](../src/items/raidTreasures.js) | 32 | Encounter completion, including paired bosses, bell floors, trials, district objectives, guardians and ORISON. |

The journal groups entries by activity. It has 29 field, 46 elite, 14 dungeon, 2 arena, 7 boss, 7 event, 2 cache, 7 ocean and 36 raid pages. Keep a role or objective distinct from the sprites it happens to use. A Verdant opening pack can pay. Its reinforcements cannot. Escorts, summoned copies, endlessly replaced units, puzzle targets and ritual hounds do not create extra field rolls. Soldiers, livestock, practice targets, friendly residents and scripted helpers are ineligible. Some encounter actors pay through the objective or a [separate elite rule](../src/items/eliteTreasures.js). Preserve normal quest, XP, equipment and supply rules for these cases.

### Ownership and persistence

- [Field equipment](../src/items/field.js) and [supplies](../src/items/supplies.js) remain separate. The first eligible field kill gives Common gear. Later ordinary kills roll 9.5% for gear, of which 8% is Rare, or 0.76% overall. Rare creatures use 45% and 28%, or 12.6% overall. Roaming Ironjaw and chest-guard Ironjaw differ. The journal converts the supply pool to actual chances and wallet amounts. An eligible assistant can earn the [whistle](#rare-finds) even if the finisher alone earns the wrap.
- [The host](../src/items/gear.js) awards in the recipient’s context at the actual completion point. Use [the source ID](../src/items/treasures.js), the personal hunt seed and the one-based eligible attempt number. Keep these keys stable. Misses count independently for each source and the last allowed attempt always pays. After success there are no second copies from that source, including after the piece changes hands. The hero can use shared storage. New keepsakes resist salvage. Already promised drops and their own protections stay in force.
- These are wearable armour, jewellery and trinkets. No new weapon restriction or level gate. A fixed recipe uses [normal affinity](../src/items/attributes.js) with at least 1 primary stat on Common, 3 on Rare and 5 on Epic equipment. Chests, shoulders and necklaces bind to the receiving class. The game uses the same class when previewing a recipe. A different hero’s rolled or stored piece can have different stats.
- The optional hero history holds `{ n, won? }` per source. [Archive validation](../src/save/archive.js) rejects unknown sources, missing seeds, malformed counters and a miss at or beyond the cap. Loading history never generates a prize. Direct rewards, including voyage payouts, use the pending queue when necessary. Other permanent prizes follow [checkpoint recovery](#keeping-an-earned-prize). Equipment history arrived in `orison-41`. Use matching [current builds](../src/net/joinSeed.js) on host and guest.

### What was checked

- [Table checks](../tests/treasure-tables.mjs) cover unique IDs and names, source exclusions, legal equipment for all six classes, exact roll boundaries, guarantees and duplicate prevention. Across 20,000 seeds for each of 147 extra tables there were 718,239 wins on 2,940,000 first eligible rolls, against 717,200 expected. Each table passed its individual check. A separate [failed supply draw](../tests/spoils.mjs) awarded both the guaranteed wolf wrap and the 0.1% whistle without moving the next combat draw.
- [Solo Chromium](../tests/treasure-book.mjs) enumerated ordinary foes in seed 12345, killed Sami with three earlier misses staged, verified the usual 36 gold and a draught, filled the bag, saved and recovered the prize. A failed chest transfer and a successful one kept the same serial. Checked search, comparison, duplicate death, downed pickup, the 390-pixel viewport and desktop. [Two browsers on a delayed local relay](../tests/spoils-online.mjs) checked separate ownership, guest history, disconnect, rejoin and collection.
- [Elites](../tests/elite-treasures.mjs) classify 57 roster entries and exercise Lantern Moth, Goldhorn and Orris. [Dungeons and arena](../tests/dungeon-treasures.mjs) use two local browsers for 16 sources, opening pack versus extra waves, a wipe, the twentieth Bell clear, a fallen guest and an outsider. [The ocean and world checks](../tests/world-treasures.mjs) cover 13 sources including a full bag at a chest, diving depth, three predators, three boarding crews, Vhoruun and Sunken Crown.
- [Kiln and Helix](../tests/raid-treasures.mjs) check dragon repeats, a saved Cinderscale, both halves of a pair, a district and a trial. [Hemon](../tests/hemon.mjs) checks a repeat miss, win and duplicate. A separate staged local run visited all 32 raid sources including 14 trial types. Each trinket slot drew ten scales along a 129.6-unit dash, fading in 0.54 seconds. Removing the trinket removed the trail.
- These checks use staged placement, lethal hits, counters and local party slots where appropriate. The world checks sample events. They do not play every campaign branch, cover a full four-person expedition, establish the long-run economy or test public servers.
