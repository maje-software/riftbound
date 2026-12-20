# Riftbound · Wayfinder

**QA review · 20 December 2026**
I would give this build **7.5/10** as a one-to-four-player action RPG. I would invite a small group to play it through. I would tune the first hour and repeatable fights before adding another continent.

The strongest moment is stepping off a ferry or descending a shaft and finding a recognisably different place. The weakest is deciding what to do next when the quest is far away and an unrelated lead is closer. The larger world makes the consequences of a lost checkpoint or wrong turn much bigger.

## Bringing a character forward

Export the hero from Options in the old game. Open the new build, choose **Import save** on the title screen and select the JSON. Continue through appearance. Your old file stays where it was. Carry a separate export for every hero you care about.

The active local save has one recovery copy. Starting a new adventure rotates the old campaign into that slot on the first successful save. **Recover** on the title swaps it back. A new import also rotates the slot. Repeated autosaves leave the recovery copy alone. The Lab and campaign have separate save keys.

## Scorecard

Scores reflect my judgement after the fixes. Each row has equal weight. The context is a small co-op RPG with persistent heroes and repeatable challenges.

| Area | /10 | What drove the score |
| --- | ---: | --- |
| World and exploration | 8.5 | Layered crossings, ferries, rifts and different homelands reward curiosity. Long routes need more worthwhile stops. |
| Visual identity | 8 | Distinct silhouettes and the portal establish a clear style. Dark effects still compete with attack warnings. |
| Combat feel | 7.5 | Bows, melee chains, altitude and cover give positioning a purpose. It can be hard to tell why a cast missed. |
| Classes and balance | 6.5 | The six roles play differently. One stationary-target combination overshoots the rest by a wide margin. |
| Equipment and talents | 8 | Weapon-specific actions, three paths per class and item comparisons give useful choices. Explain which changes affect the next cast. |
| Quests and navigation | 7.5 | The campaign now names the same first contact in the HUD and log. A distance pin still cannot show the safe route around every ravine. |
| Dungeons and bosses | 8 | The Crown transition, two-phase Matriarch and arena champion give encounters distinct rhythms. Wipes need better explanations. |
| Progression and replay | 7 | Arena boons vary runs. Early levels and side quests need measured pacing over a full session. |
| Interface and accessibility | 7 | Remapping, combat status and the spellbook help. The action bar and journal get dense on compact displays. |
| Audio and feedback | 7 | Surface footsteps, regional music, impact sounds and NPC chatter help orientation. A live party mix still needs listening tests. |
| Co-op reliability | 7.5 | Reconnection, hidden hosts, shared gates and encounters passed. Guest continuity depends on the host session. |
| Save and recovery | 8 | A recovery slot, portable charts and validation reduce risk. Each new replacement still displaces the older backup. |
| Performance | 6.5 | Smaller art buffers and shared lighting samples help. Cold start and busy settlement frames remain the weakest technical areas. |

## Bugs fixed and checks

- **Character return.** A Ranger from Foxholt loaded at Emberwatch. Continue now uses a nearby attuned waystone following the existing faction and dungeon entrance rules. Vesperra uses Bellhaven docks. Old heroes without a checkpoint fall back to their own homeland. Heroes from Foxholt keep that camp after the switch to Human. Live fights and projectiles reset.
- **Broken imports.** A save with a null inventory entry replaced a working campaign. The importer now checks item, skill, progress and avatar data before writing. It asks before replacing an active slot. A stale browser tab refuses to overwrite a different save. A failed restore disables autosaving for that session.
- **Closing while paused.** Escape suspended the flag used by the final save. Paused sessions now save on hide or exit. Reloading a saved hero protects that snapshot from the outgoing page.
- **Fog of war.** Older exports omitted chart data. New saves carry discovered cells on all four charts. A new grid cell only updates fresh areas of the fog texture. Debug reveal stays temporary. An older export cannot reconstruct exploration that was never recorded in it.
- **Conflicting directions.** At Emberwatch the HUD named Warden Hale, the shortcuts named two capitals and the journal selected the ferry. The campaign now leads the journal. The HUD can mark a giver, follow an accepted task and route a Gullrest crossing via the ferry. A tracked objective no longer appears twice.
- **Controls.** Shift was also a dash binding. Shift+M now uses the same remapping system as the other actions. The regression checks that revealing and hiding the map leave dash available.
- **Rendering.** Trees and brush use smaller reusable baking surfaces. Light tiles reuse a padded height grid. Flatter terrain can share a drawing transform while steep sections keep fine sampling. The title reports stages during world creation.

## Combat test

I used fresh level-one humans on seed 12345. Each trial held primary fire for 30 seconds with one second for the last shots to land. The ability trials attempted a ready skill every quarter second in slot order 3, 2, 5, 4. Warrior and Shadowstalker fought at 58 units. The others fought at 280. The moving target ran in and out while the hero stayed put. The gap tests damage uptime. No talents, ultimates, chasing or incoming damage were included. Solo companions count.

| Class | Primary close | Primary at range | Skills at usual range | Skills against moving target |
| --- | ---: | ---: | ---: | ---: |
| Warrior | 79.2 | 0.0 | 75.3 | 55.1 |
| Shadowstalker | 84.1 | 29.2 | 234.9 | 166.9 |
| Ranger | 58.2 | 43.4 | 73.1 | 78.1 |
| Mage | 45.4 | 47.2 | 65.0 | 59.7 |
| Necromancer | 30.9 | 31.4 | 106.1 | 97.4 |
| Hemomancer | 64.6 | 66.1 | 64.2 | 63.9 |

All figures are damage per second from individual scripted runs. They include critical hits and cooldown timing. This measures one repeatable sequence. It does not rank player skill, survivability, healing, area damage or an optimal rotation.

Summons changed my assessment of Necromancer. Its basic attack looks weak, but the kit overtook the solo healer once minions joined in. Shadowstalker still led the next class by 71% against the moving target. Warrior got less damage from the scripted ability sequence than from holding attack. Some of those casts buy protection and crowd control. I left damage values unchanged.

## What I would do next

1. **Measure skill damage and uptime on a boss.** Break the meter down by ability, pet and periodic effect. Repeat with equal gear at levels 1, 15 and 40 against a mobile boss and a three-enemy pack. Check the overlap of Frenzy, stealth openers, poison and Death Mark. If Shadowstalker still leads by more than 20% in sustained single-target fights, shorten the overlap while preserving its opening burst. Give Warrior a clear payoff for spending resources on a timed counter after a block.
2. **Polish the first 30 minutes.** Keep the XP curve for now. Level 10 takes 1,217 cumulative XP, level 20 takes 4,606 and level 60 takes 58,481. Watch new players reach the first talent choice, first non-starter weapon and first dungeon. Place an optional encounter or a shortcut on the longest empty leg before changing global XP.
3. **Explain the last hit.** Show the killer, the last three hits, blocked casts and the nearest return point after a wipe. Give raid warnings a shape and audio cue that survive other players’ effects.
4. **Prepare for public rooms.** Put test teleport and reveal behind a host-controlled testing setting for shared sessions. Keep them available in the Lab. Decide whether returning guests should have independent heroes. For now, treat online play as a private hosted party.

## Coverage and limits

Across this pass, 60 existing solo suites, 17 network suites and one new regression suite passed. Coverage includes fixed replays, boss phases, party reconnects, Warren bridge access, hidden hosts, quests, shop icons, skill cooldowns, terrain, saving and chart transfer. Run the full suite with `npm test`. To repeat the class probe against a local development server, run `node tests/field-report.mjs` and then `node tests/field-report.mjs --moving`.

I separately sampled five seeds, including 12345 and 4294967295. The checks found reachable local interaction positions for 395 NPC placements and 1,157 chest placements. All 325 waystone centres, 50 pairs of cave landings and both ferry ends on each seed were clear. These checks test the immediate surroundings. They do not prove that every possible route between distant objectives is walkable.

The browser tests ran in headless Chromium. I reviewed desktop layouts from 870 × 560 to 1920 × 1080. Real hardware frame pacing, phone controls, accessibility with assistive devices, public-internet latency, subjective sound mixing and a natural full-length campaign still need human playtesting.

The online package contains the game, server, tests and source. The separate cumulative patch targets the Highlands tree at commit `a1be311dcec443f1dad4ae65f8dba0cf9341612d`. Apply it only to the matching base. The current party revision is `wayfinder-1`.
