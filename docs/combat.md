# Combat visibility and projectile performance

The [follow-up measurements](frame-pacing.md) cover long Annihilation and Overload runs, beam clipping and warning masks.

## Drawing order

Draw world telegraphs first. Draw the enemies, friendly missiles and effects, then hostile cores over explosions, loot and gore. [Nearby edges](../src/render/threatEdges.js) sit above big bodies, teammates and discharge effects, just under the local hero. They follow the [same clock and dimensions](../src/combat/shapes.js) as the ground marks. The inner and outer edges of a donut and both sides of a moving opening matter. Keep gaps empty. The personal warning gets the strongest line and attack-side teeth on circles and rings. The existing player-radius tolerances and hit tests still decide contact. The artwork cannot promise safety.

A single radial mask fades the solid strokes as they get farther from the player. The local [crest](../src/render/combatFocus.js) follows the rider or flying hero. The [personal warning](../src/render/shapes.js) stays at their ground position. Avoid overhead text during ORISON. The [weapon tracks](../src/world/orison.js) expose charge only after a replicated order starts. All four positions remain reserved after the frames combine.

[Projectiles](../src/render/bolts.js) retain individual velocity, elevation, direction, weapon signature and animation phase. Static parts of knives, blood orbs, steel bolts, bullets, sword waves, spinning runes and hostile heads use the shared picture budget. Tiny arrow details looked better and rendered faster as vector paths. Drawing the glint from a fixed gradient avoids resampling a large halo at every tip. No camera check can expire a shot. Leave enough margin for long tails and test the projected head at its actual height.

[Helix scenery](../src/render/helixSky.js) reuses static gradient work only at an identical view transform. Skip a moving object underneath the solid floor only if its complete extent fits inside the covered area. The windows begin at 0.737 of the radius. The culling limit is 0.71. The machine planet, electric arcs and inspection windows retain their original movement.

## Simulation and multiplayer

- During a [friendly volley](../src/player/spells.js), collect candidates per visited 256-unit cell, with 64 units of extra reach plus each target’s own radius. Preserve grazers before enemies and original order within each group. Rebuild after an impact. An oversized projectile, a long step or a single shot uses the full candidate lists. The narrow test still checks the swept segment, closest height, blockers, ownership and hostility.
- A [hostile shot](../src/combat/hazards.js) rejects an impossible axis separation before the exact swept test. A single stable pass removes expired shots. Guest deletion uses only the IDs announced by the host. Keep the lists and surviving object references intact.
- There is no packet, save, world seed or balance change. The [two-browser check](../tests/combat-online.mjs) exercises simultaneous casts, the owner of each shot, a 512-shot fan across relay frames, expiry, wipe cleanup and another pull. A guest predicts flight while the host continues to own the encounter.

## Matched browser comparison

The baseline is `fcad030`. Follow the [profiler instructions](../TESTING.md#combat-profiling) using the same profiler on the archived baseline and revised source. Run the original, revised, revised and original builds in sequence. Use one foreground tab, 1280 × 720, High quality, seed 12345 and a human Ranger. The Helix camera is at 0.62×. The boss runs its actual programs and target selection. The comparison drives HP to each threshold, protects the hero from ordinary damage and uses flight for the deck purge. The separate overlap case adds 1,000 mixed-class shots. The six isolated fans start on an empty platform. Verify initial counts, unchanged counts during flight and complete expiry.

Each sample advances one 60 Hz tick, draws the game and reads one canvas pixel to include the cost of completing the frame. The following figures pool 100 samples per scene from each of two runs per version, after four warm-up frames. Collection and heap sampling use Chrome DevTools. Forced collections and screenshots run outside the timed region. The host used Chromium 156 on Linux with a four-CPU quota. These measurements include software rendering overhead. They do not predict live display FPS or physical input latency.

| Scene | Median before | Median after | P95 before | P95 after |
| --- | ---: | ---: | ---: | ---: |
| Exploration | 36.1 ms | 35.5 ms | 44.8 ms | 53.6 ms |
| 6 enemies | 40.5 ms | 41.6 ms | 49.5 ms | 52.6 ms |
| 100 enemies | 75.0 ms | 74.1 ms | 96.6 ms | 92.7 ms |
| Assault | 40.5 ms | 36.3 ms | 51.9 ms | 43.1 ms |
| Siege | 61.3 ms | 58.0 ms | 72.4 ms | 66.1 ms |
| Seraph | 44.4 ms | 40.6 ms | 54.9 ms | 48.6 ms |
| Annihilation | 50.2 ms | 48.0 ms | 58.2 ms | 67.7 ms |
| Overload + wings | 69.5 ms | 64.2 ms | 89.3 ms | 76.9 ms |
| Overload + 1,000 shots | 160.4 ms | 137.4 ms | 183.7 ms | 164.1 ms |
| 500 arrows | 41.2 ms | 29.5 ms | 49.9 ms | 41.2 ms |
| 1,000 arrows | 66.2 ms | 47.8 ms | 88.3 ms | 66.4 ms |
| 2,000 arrows | 112.2 ms | 87.8 ms | 147.1 ms | 107.0 ms |
| 4,000 arrows | 212.5 ms | 159.6 ms | 249.7 ms | 205.7 ms |
| 1,000 hostile shots | 36.0 ms | 27.8 ms | 46.3 ms | 33.1 ms |
| 500 mixed shots | 67.5 ms | 49.8 ms | 91.5 ms | 63.7 ms |

The paired samples match for start and end player coordinates, altitude and HP, enemy count, boss coordinates and HP, phase, tick and recorded attack labels, origins, ages and lifetimes. Counts of friendly shots, hostile shots and shapes match on every sampled tick. Seeded simulation and cosmetic particle streams are separate. All six isolated fans expired completely. There were up to 51 simultaneous marks in Overload. The 100-enemy scene changed little. The smaller fight and the slower frames in exploration and initial Annihilation deserve follow-up.

The isolated 2,000-shot simulation probe ran six blocks of 48 ticks after warming up for 96 ticks. Main-thread time fell from 5.46 to 0.72 ms per tick in Helix and from 10.05 to 1.11 ms per tick in an open field. A separate interleaved 2,000-shot hostile sweep comparison measured 0.97 to 0.86 ms per tick. These exclude drawing. A separate sky-only comparison measured 18.11 to 9.35 ms on a stationary view and 18–37% less time in two panning views. The sky optimization alone produced identical pixels across 552 frames covering all 21 platforms, camera positions, zoom levels and display settings.

In the 2,000-arrow scene the measured median update went from 7.1 to 2.1 ms and the median draw from 104.8 to 85.5 ms. The sum of minor and major collection durations across both traces went from 462 to 141 ms. The corresponding increase in settled JavaScript heap was 0.22 MiB. In early Annihilation those collection durations rose from 74 to 92 ms across both runs. The samples do not isolate the cause of the longer frames.

## Longer samples

A second pass ran the revised build first and last and the original in between. It kept the readback but disabled Chrome event tracing, image capture and forced collections. Each run sampled 300 ticks per ordinary scene and 316 per boss scene. The encounter state and per-tick counts again agreed across all four runs. The longer fights include additional casts. Compare builds within the same sampling window.

| Scene | Median before → after | P95 before → after | P99 before → after |
| --- | ---: | ---: | ---: |
| Exploration | 34.6 → 34.5 ms | 40.6 → 42.4 ms | 45.5 → 57.9 ms |
| 6 enemies | 40.2 → 41.0 ms | 47.0 → 48.1 ms | 61.2 → 69.1 ms |
| Annihilation | 45.6 → 42.6 ms | 58.2 → 58.1 ms | 67.0 → 81.0 ms |
| Overload + wings | 65.7 → 64.2 ms | 85.1 → 86.6 ms | 90.0 → 127.5 ms |

In Annihilation, frames above 50 ms fell from 222 to 151 of 632. In Overload they fell from 592 to 545 of 632. Both scenes improved at the median. The slowest frames still varied sharply. The two revised Overload runs had several unusually slow draws near sample 100.

A separate replay isolated the first 196 Overload ticks, with two runs per build and the same starting state and attack counts as above. It skipped painting the earlier phases between setup frames. At index 100 the fight combined 41 marks across ten attacks, including Afterlife blades, Sixth Wing beams, Thunderhead waves and a Dead Sun gate. Both builds produced identical attack snapshots every ten ticks. Across indices 90–120, the median fell from 77.5 to 74.7 ms and P95 from 97.4 to 88.7 ms. Across all 392 samples per build in this replay, P99 fell from 136.2 to 92.5 ms. The earlier spikes did not reliably follow this attack combination. Keep the long-run figures when assessing frame pacing.

## Two-client checks

One Ranger hosted and one Mage joined over a local relay with 16 ms of added delay and 4 ms of jitter. The revised build delivered 512 distinct shots in packets of 64,569 and 44,701 bytes. The baseline packets were 64,569 and 44,695 bytes. Every shot ID, class and owner matched across peers at receipt. After 18 ticks, all 482 surviving host shots in the revised capture were within 0.02 world units of their guest predictions. Real input scheduling and the boss position vary between pulls. Compare the host and guest of the same pull for hits. Both clients cleared the fan and reset the encounter on a wipe.

Keydown to first owned shot in simulation took 118 and 91 ms for the original host and 134 and 155 ms for its guest. The revised host measured 136 and 99 ms and the guest 117 and 112 ms. These include cast startup and browser scheduling with a 26 ms driven clock. Two samples per role cannot establish a latency trend.

## Remaining limits

All 165 suites passed, including the original solo and co-op golden replays, four clients under adverse conditions and a hidden host. The local production build passed the smoke test and the [ORISON browser check](../tests/orison-pages.mjs) for charge indicators and music playback.

The budget for 60 Hz is 16.7 ms. The headless measurements exceed it. Recheck the slow end of the distribution during a moving multiplayer pull on real integrated graphics. Keep the same overlapping cast schedules, individual missiles, gear effects, camera settings and resource limits when comparing changes.
