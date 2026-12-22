# Riftbound · Crossroads

Crossroads builds on Wayfinder (`492a40dd94f64305a4b6f61c0507819e62e56aa7`). The client revision is `crossroads-1`. Everyone in a party needs this version. Export your current campaign in Options before changing builds.

## First outing

1. Choose a homeland, then finish its first quest. The first of the six introductory quests you complete awards a Common weapon for your class. Open the bag to equip it. Finishing other starting quests cannot duplicate this reward.
2. Watch for the alarm bell and a direction under the zone name. At night Bram’s striped cart comes with it. A stop opens after about 16 seconds of active surface play if clear ground is available. The encounter guide in the journal shows which event is active.
3. Press E beside the bell to volunteer. Defeat three waves within 150 seconds. The second wave has ranged thieves. Save a crowd control ability for the Quiet Guard. Leaving the area for 12 seconds ends the defence.
4. The next stop brings Bram’s night market and a mounted patrol. Follow the skull on the map. The Tollkeeper charges, sends out crescents and casts a gravity well. A stop usually lasts three minutes. After a victory the merchant stays for 50 seconds. The next visit follows a short break.
5. Your first successful road event awards the Bellkeeper’s Knot ring. Later wins award gold and XP. Every nearby living participant qualifies. Manually attune a new waystone to earn a Waystone Compass trinket. Fast travel and scripted unlocks do not count.

| Class | First weapon | Item bonus before class attributes |
| --- | --- | --- |
| Warrior | Watchman’s Hew | 4 attack, 5 vitality |
| Shadowstalker | Saltsteel Twins | 4 attack, 2 crit |
| Ranger | Hazel Longbow | 4 attack, 2 haste |
| Mage | Hearthglass Rod | 4 attack, 2 haste |
| Necromancer | Ossuary Bell | 4 attack, 2 spirit |
| Hemomancer | Copper Grail | 4 attack, 4 healing |

The XP curve and high-rarity drop rates are unchanged. A returning hero who finished all the introductory quests before this release can still earn the ring and compass.

## Combat

**Warrior.** Use Second Wind before a heavy hit. The first hit in the next two seconds gets an extra 65% reduction. You then have four seconds to land a circular Riposte with Cleave. A miss leaves the counter ready. Targeted Charge stops in melee range and a hit sets up the next circular finisher. An untargeted charge can still cross open ground.

**Shadowstalker.** Use Smoke Bomb to open, build Edges, then spend them on Death Mark. The first Nightblades ambush has a 2.5× multiplier. Another within nine seconds gets 1.2×. Crimson Recall grants six seconds of leech. Draining poisoned prey also gives two seconds of Frenzy. Repeated active attacks no longer stack a full second passive blade hit on the same swing. The Mage’s bolt and meteor and the Ranger’s arrow and rain attacks deal more damage.

**Read the fight.** Click the meter above the minimap for your skill, companion, poison and bleed totals. Y hides the meter. Threatening raid shapes give you an outlined countdown and a warning tone. The death card shows the last three hits, HP lost, mitigation, a recent blocked cast if any, and the return point. Use Escape and Last Death Recap after revival to review the latest fall in the current session.

## Returning guests

A room still has a live reconnect seat. Separately, the host saves guest heroes in the host browser every 15 seconds, on disconnect and when hiding the page. In a later room with the same host, choose a saved hero above the race picker. Choosing a new character instead creates another record. The host supplies the level, items, gold, talents and quest progress. The party follows the host’s faction. Chests only carry over on the same map seed. Current fights, cooldowns and temporary effects reset between rooms.

Use the same browser profiles and site addresses on both ends. There is no cloud account recovery. A guest can use **Options → Export Solo Copy** to keep a separate playable backup. A solo export cannot be uploaded as a guest to a different host.

In hosted rooms, **Options → Room testing** enables Shift+M, Shift-click teleport, K and L for the room. The switch starts off. Turning it off ends debug invulnerability. Solo and Lab keep their shortcuts. This remains a game for trusted groups. Some movement and collision decisions run on the guest.

## Combat measurements

These are damage per second in a 30-second scripted fight with a one-second allowance for shots in flight. Heroes use starter gear and unspent talent points. The moving target alternates between 58 and 280 units from its starting opponent. The pack consists of three adjacent targets. Incoming attacks are absent, so Warrior’s damage here excludes timed counters.

| Level | Target | Warrior | Shadowstalker | Ranger | Mage | Necromancer | Hemomancer |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Stationary | 97.3 | 100.4 | 80.5 | 77.2 | 106.1 | 64.2 |
| 1 | Moving | 74.9 | 79.7 | 84.8 | 71.6 | 97.4 | 63.9 |
| 1 | Pack | 225.5 | 147.9 | 113 | 181 | 164.7 | 64.2 |
| 15 | Stationary | 257.5 | 271.6 | 222 | 204.7 | 245.8 | 213.5 |
| 15 | Moving | 196.9 | 227.2 | 248.1 | 186.5 | 235.6 | 213.6 |
| 15 | Pack | 587.8 | 363.7 | 278.3 | 425.1 | 370.3 | 213.5 |
| 40 | Stationary | 571.8 | 653.3 | 523.3 | 502.1 | 507.4 | 499.4 |
| 40 | Moving | 390.6 | 550.6 | 556.3 | 477.3 | 488.7 | 499.8 |
| 40 | Pack | 1354.9 | 812.6 | 611.9 | 1011.8 | 702.6 | 499.4 |

At level 1 against a moving target, Shadowstalker fell from 166.9 to 79.7 DPS, and Warrior rose from 55.1 to 74.9. At level 40 Warrior still loses substantial damage when targets run away, while leading on groups. The next useful test is a human-controlled chase with talents and full gear. These scripted results cannot rank healing, survival or skilled play.

## Verification and handoff

The automated placement checks sampled five world seeds, six homelands and four visits per homeland. They found usable interaction positions for 120 wagons and 60 bells, and valid patrol routes for 60 hunts. The checks sampled local approaches. They do not establish that every distant travel route is open.

The test suite includes two new regressions covering the combat recap, gear, events, a two-room guest return and host testing controls. The intentional combat changes required new solo and co-op replay recordings. Run `npm test` for the full suite. Against the development server, run `node tests/field-report.mjs --matrix` to reproduce the combat measurements.

The online archive includes source, tests, the built client and the server. Extract it before running the launcher. The solo and Lab files run independently and use separate saves. The source patch applies to the Wayfinder commit at the top of this page.
