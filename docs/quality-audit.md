# Release quality pass

This pass started from `d3d8c4c`. The engineering scope was correctness, measured bottlenecks and preserving existing worlds, authored encounters and artwork. It does not change drop rates, boss difficulty, audio files or the manual test policy.

## Verification record

The original tree passed 140 of 160 suites. The final `npm test` passed 162 of 162 in 2,122.2 seconds with `TEST_JOBS=3` and `TEST_NET_JOBS=1`. Both runs used disposable profiles. The two additions to the runner cover the tutorial handoff and the inventory and HUD. The separate five-round soak, 54 class damage trials, production build, built-game smoke test, and both ORISON score transitions passed. The production build still warns about the main bundle at 3.13 MB minified and 1.33 MB gzipped.

Multiplayer verification used independent browser clients and the local relay, including interrupted host and guest connections, returning visitors and four players. Repeat over a public network and on physical low-memory devices before setting release requirements. Regional and raid frame times remain hardware-sensitive.

## What to check when joining a world

Use a matching build on every machine. The [Dead Letter Road playtest](dead-letter-road.md#playtest-record) uses `orison-44`. [The Kestrel Bell](first-expedition.md) shipped as `orison-43`. The preceding release used `orison-42` for [Barleycross](beyond-the-gate.md#the-flour-trail), [the crane roads](beyond-the-gate.md#the-unmarked-post), personal [equipment drops](treasure.md#equipment-drops) and [rare finds](treasure.md#rare-finds). Older clients would disagree about starting terrain, resource positions, Helix chamber boundaries, Dry Wood, [when a new hero can cast](class-training.md) and [private lantern trials](world-playtest.md#the-missing-patrol). Existing saves remain on their original format. Finish, save and refresh a running room together before reconnecting.

- A reserved network seat can acknowledge updates and choose a hero. It cannot move, attack, contribute to living-player checks or block a wipe. A disconnected visitor reclaimed from another tab supersedes the old away seat.
- On a fresh snapshot the client reconciles missing avatar fields, stale shop and talent windows. Local movement prediction stays separate. Closing one window and immediately pressing a different panel shortcut works during relay delay.
- Shared credit checks the encounter space as well as distance. A delayed hit still belongs to its living owner. Grace applies its full protection on the host.
- Oversized snapshots split on escaped UTF-8 bytes. Guest reassembly accepts up to 128 chunks from the host. The host accepts up to 64 per guest. Inventories skip unchanged lists and periodically replace old item dictionaries. Larger worlds still need a dedicated bulk transfer path.

## Persistence and inventory

Validated slot, stat, timer and progression shapes prevent malformed imports from reaching restore. On migration, clocks move once and a weapon displaced from a legacy loadout goes to pending rewards if all 10,000 bag positions are filled. Purchases, crafts, item hand-ins and debugging grants check capacity. A failed chest write restores the previous visitor record on a false result or exception. Browser storage still cannot make two separate keys atomic across a process crash.

Salvage identifies the displayed bag index and the offered item representation, including network rounding and sanitised names. Search and the equipment picker retain original indices across 48-item pages. Keyboard focus, filter status and empty results are explicit. The control bar stays reachable on short screens.

## Combat and world

- Living camp defenders keep a 300-unit margin beyond the ordinary streaming radius, so stepping back and forth at the boundary cannot reset a pull. A completely defeated squad can leave the active list once everyone is beyond the ordinary radius. The camp keeps the cooldowns and advances them by the elapsed time when someone returns.
- First Light's guard continues intercepting attackers but avoids resting quest wolves during Hale's hunt. The starter wall survey avoids unguarded and guarded camp sites, follows the Southern Road and moves trapped spawns to clear ground on the same side. Existing roads, gates, bridges, seeds and roster order remain.
- The Crown and Helix no longer share the southern edge of a combat room. Protected starter areas exclude distant crises. The Unmaking respects existing construction, persists its location and reserves its site before the breach.
- Talent refunds dismiss excess wolves. Cold Snap follows the upgraded freeze. A level gained while dead no longer restores HP early. Wind orders keep credited progress and use available rings. Repeating an envoy departure no longer charges twice.
- Corven uses the encounter renderer in both views. ORISON’s closing cues follow the film through pause, mute and late decoding. The music masters, knock schedule and phase boundaries are unchanged.

## Measuring future changes

For paired browser checks, the host must have accepted both characters before a scenario changes their starting locations. The local title screen closes while the guest's choice can still be in transit. For the Kiln, confirm each personal mantle at the waystone after a wipe. A returned item can otherwise take priority over opening the door.

Use the same seed, camera, settings, class, scene population and machine before and after. Separate simulation from display cost. A headless canvas readback forces completion and is unsuitable for estimating a player's frame rate. In the synthetic town, 144 furnished homes and nine bells occupied 3,609 cells. The renderer retains the detailed artwork at twice the world resolution for static walls, roofs and floors. It draws fading and animated details directly. A settlement survey also rejects out-of-range bells before measuring distances.

The creature pass reuses the ordered indices from the post-movement visibility scan. It resumes the live array iterator when a summon or removal changes the list. Sleep entries check both coordinates and status. Repeated HUD writes only touch changed values. Keep the mutation and status regressions in the suite.

### Profile sample

Two pairs of headless Chromium runs alternated the starting and revised builds in opposite orders. Each ran a level-one Human Ranger in a 1280 × 720 viewport on the same four-CPU Linux worker. The frame samples include a synchronous pixel read after drawing. CPU measurements for the inventory include forced layout. The 1,000 generated items had unique names.

| Measurement | Starting build | Revised build |
| --- | ---: | ---: |
| Town, median frame across the two runs | 159.1 ms | 84.3 ms |
| Town, selected canvas operations in one frame | 103,123 | 24,348 |
| Town with 100 enemies, median frame | 138.9 ms | 100.7 ms |
| Unchanged HUD mutations over 100 refreshes | 2,000 | 0 |
| First inventory render, grid descendants | 6,000 | 288 |
| First inventory render, CPU range | 4,475–8,063 ms | 184–187 ms |
| Annihilation Mode, median frame at the same attack | 53.3 ms | 52.9 ms |
| Burst of 1,596 arrows, median frame | 79.1 ms | 82.6 ms |

Retest combat on target hardware. The slowest samples for ORISON and the artificial projectile burst cost more in these runs. Both cleared the projectile lists. One separate regional pass also recorded slower frames in Sunbell. For boss comparisons, inspect the frames and match the active moves. A shared map seed alone does not ensure the same sequence of enemy decisions after earlier encounters.

The five-round soak simulated 2,155 seconds and produced 431 checkpoints. It previously reached 61 extra enemies. After adjusting the retention of cleared camps it peaked at 59 against the same limit of 60. Only the soak discards the contents of each serialised sample after checking it. The normal runs retain full checkpoint data.

## Replay provenance

Both old reference files reproduce on `1f34ef0`. The unmodified starting revision already differs at the first checkpoint. Previous expansions added more than 500 enemies, basic attack changes, new progression and gear fields, and a 2.5× health adjustment for weaker enemies. With the new wall clearances a roaming cow can reach its goal on an earlier random draw. The solo route now follows the summoned N’Zhaloth beyond the hunting circle and reacts to marks. The old two-player route could drift out of the arena between waves and stand still. It now steers both heroes inward during the intermission and requires at least five cleared waves. World, combat and reward checks stay active. Both updated routes cleared six waves. Both require at least five. The entire snapshot sets matched a separate build containing the original simulation plus the wall corrections and revised routes, 86 solo and 77 co-op checkpoints. Verify future replay changes against a clean starting build, inspect snapshots and compare end goals before updating expectations.
