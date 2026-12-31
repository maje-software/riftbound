# Frame times during ORISON

31 December 2026 · Baseline `c87c26d` · [Previous combat measurements](combat.md) · [Follow-up with 1,000 simultaneous shots](overload.md) · [Reproduction guide](../TESTING.md#long-combat-runs)

## What changed

- [Beam materials](../src/render/spellfront.js) used a rotated rectangular clip for moving seals and filaments. The same clip also covered four long rails on a live beam and six on a charging one. Those rectangles already end at the contact boundary. On ordinary lanes the renderer now restores the outer clip before drawing the rails. This removes a second antialias pass at the edge. The symbols, sparks, centre and filaments still use the original clip. Half-widths below four units and charges outside 0–1 keep the entire clip.
- The [foreground warning layer](../src/render/threatEdges.js) grows in 128-pixel blocks and clears the active rectangle before each use. It projects against the current camera at native resolution. Distant line ends, circles and both edges of a donut can miss the fade radius entirely. An empty layer skips the radial mask and composite. Collision, the main ground art and remote attacks are unaffected.
- Both changes apply to the shared renderer. No simulation, quality preset, damage, cast schedule, animation, seed, save, protocol, hit test or effects limit changed. The [combat art checks](../tests/combat-visibility.mjs) cover exposed inner rims, distant endpoints, clip restoration, zoom reversals and narrow beams.

Comparing 12 fixed battle frames, the median ratio of revised to original draw time was 0.908 for the rail change. A more complicated clip around individual decorations gained little extra. A lightning path rewrite varied in both directions with under 1% median improvement. Both experiments stayed out of the game.

A 141-frame zoom sweep from 0.36× to 1.34× reduced canvas dimension assignments from 282 to 12. Median overlay time on that sweep rose from 1.8 to 2.2 ms and P95 fell from 4.6 to 4.0 ms. At a fixed 0.62× the median fell from 2.3 to 2.1 ms. With only a distant warning the median fell from 1.7 ms to below the timer's 0.1 ms resolution. The retained layer may be larger than the sampled region after a zoom out.

Across 135 frozen raid frames the warning layer alone was pixel-identical. Five of 15 non-raid frames varied even on a control redraw during cache warm-up. All 15 matched after 20 warm-up draws. For the rails, 624 synthetic lanes covered 13 materials, four rotations, six widths and both charging and live states. Narrow beams were identical. No changed pixel centre extended more than one display pixel past the mathematical lane boundary. Of 140,545 changed pixels, 166 lay more than two pixels inside. The maximum channel difference there was 6 out of 255.

## Reading the measurements

Three runs per build in fresh headless Chromium 156 processes on the same four-core cloud allocation, sequentially in original, original, revised, revised, original, revised order. Each used the same test logic, seed 12345, high quality, 1280 × 720, Ranger, 0.62× raid zoom and four warm-up ticks per scene. Normal damage was disabled for the test hero. The test activates wings on sample 317 to survive the lethal deck purge. Setting HP at phase boundaries preserves the real cast schedules within each stage.

Each sample includes one 60 Hz simulation step and one render with a synchronous one-pixel Canvas readback. This accounts for pending raster work. It excludes presentation to a monitor. The timed runs omit CPU tracing, draw counters, screenshots and forced collection inside the measurement window. The [comparison tool](../tests/combat-compare.mjs) requires identical gameplay counts on each tick and compares phase, health, positions and cast data at each 100-frame checkpoint. Cosmetic particles vary independently.

## Results

All six runs matched on these checks. The table pools three runs per build, with 3,300 frames per build in each long stage and 300 in the artificial mixed volley. Values are milliseconds before → after. Percentiles use nearest rank. P99.9 is the fourth-slowest frame in a long stage and the maximum in a short scene.

| Stage | Mean | Median | P95 | P99 | P99.9 | Max | Frames over 100 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Annihilation | 51.4 → 45.9 | 49.4 → 45.1 | 76.3 → 63.9 | 98.0 → 73.4 | 134.8 → 95.7 | 176.4 → 123.7 | 29 → 2 |
| Overload | 71.5 → 60.5 | 69.6 → 60.4 | 96.0 → 76.0 | 111.1 → 94.9 | 149.4 → 139.0 | 230.0 → 195.4 | 110 → 25 |
| Overload plus 1,000 mixed shots | 140.0 → 128.7 | 139.1 → 127.3 | 162.4 → 142.4 | 170.7 → 164.5 | 180.8 → 191.4 | 180.8 → 191.4 | 300 → 300 |

Overload P95 improved in each pair, with 37 → 7, 44 → 7 and 29 → 11 frames above 100 ms. Comparing the three-run median at each of 1,100 matched ticks, 1,064 became faster in Overload and 984 in Annihilation. The rarest stalls remain variable. Overload P99.9 rose in two individual pairs even though it fell in the pooled sample. In the first two pairs, Annihilation on the original build had one and 28 frames above 100 ms respectively, despite identical attacks.

| Stage | Mean renderer CPU | Mean update | Mean draw including readback | Highest sampled JS heap |
| --- | ---: | ---: | ---: | ---: |
| Annihilation | 51.3 → 45.8 ms | 1.31 → 1.11 ms | 50.1 → 44.7 ms | 121.1 → 120.4 MiB |
| Overload | 71.5 → 60.4 ms | 1.50 → 1.36 ms | 70.0 → 59.2 ms | 117.6 → 117.8 MiB |
| Plus 1,000 mixed shots | 139.7 → 128.3 ms | 2.76 → 2.51 ms | 137.3 → 126.2 ms | 116.5 → 114.5 MiB |

CPU is renderer main-thread task time divided by frame count. JS heap samples exclude native graphics buffers. The normal 16.7 ms budget at 60 Hz remains out of reach in this software rendering test. Every frame in the artificial mixed volley still took over 100 ms. Its count over 150 ms fell from 58 to 7.

A second method measured one scheduled browser frame per simulation tick without a readback in the timed loop. Two runs per build covered 640 intervals per stage, from the first 320 samples in each run. P95 was 59.9 → 53.0 ms for Annihilation and 92.4 → 76.5 ms for Overload. The worst Overload interval rose from 120.5 to 146.0 ms. This checks browser scheduling under the scripted workload. It does not measure what a monitor displayed.

## Why some frames still stall

A separate instrumented replay used 320 frames per final stage and 76 with an extra mixed volley. CPU sampling, Canvas timings and garbage collection events are intrusive, so these numbers stay separate from the long runs.

- During Overload the time from drawing submission to completed readback averaged 54.87 → 48.79 ms. Issuing drawing commands cost 12.22 → 11.65 ms. Updating effects took 0.015 → 0.013 ms and HUD work averaged 0.45 → 0.37 ms. Section timers can nest. In the mixed volley the browser performed most raster work while issuing commands, so readback alone would understate the cost.
- Across the instrumented scenes the browser logged 36 → 35 minor and 4 → 4 major collections. A recorded collection overlapped 1 → 3 of the 16 slowest Overload frames. This leaves most of the tail unexplained by JS collection. There is no consistent evidence of a GC reduction.
- A second diagnostic using the standard profiler across 15 scenes, including 4,000 arrows, matched on gameplay state and counts. The timing of entire attacks matters. A 100-frame clip samples one small portion of a fight, and including profiler work or screenshots during combat can change which spikes are observed.

The most expensive repeatable Overload tick was sample 429. Six beams and 16 lines coincided with three waves, four blade groups, two pools, 13 circles and a donut. The three-run median there fell from 116.7 to 79.0 ms. Across the 931 ticks with at least seven beam or line shapes, the mean of those per-tick medians fell from 72.0 to 60.1 ms. With three to six such shapes it fell from 60.2 to 56.9 ms. Counts include charging and fading shapes.

## Repeated play and co-op

Six consecutive pulls per build covered about 580 simulated seconds, including 35 seconds in each final stage per pull with wings and sustained Ranger fire. One frame was drawn per simulated second in these stages. Attack and shot counts, phase, HP and altitude matched at all 420 sampled points. Every wipe cleared the boss, shots and raid hazards. After the sixth wipe the collected heap was 75.73 → 75.76 MiB with 3,208 DOM nodes in both versions. This duration cannot rule out slower leaks.

Four two-browser sessions per build used the [delayed local relay check](../tests/combat-online.mjs). Eight pulls per build replicated 2,176 test shots across 32- and 512-shot fans. Ownership and IDs matched. Surviving positions agreed within 0.02 world units after 18 ticks. Two of the pulls per build continued through Overload. Newly spawned warning IDs and kinds matched after the next snapshot and both players survived the wing-required purge.

Median keydown to first observed owned projectile increased from 96.5 to 103.5 ms on the host and 106.5 to 112.5 ms on the guest. The longest guest observation rose from 119 to 159 ms. This small sample includes ability startup, the 26 ms stepping timer, 8 ms observation polling and simulated 16 ms lag with 4 ms jitter. Eight observations per role per build cannot establish a change in physical input delay. Test again with actual hardware and a public relay.

## Controls and remaining risks

The 100-tick controls showed mixed results. Across three runs, Assault P95 fell from 44.8 to 39.1 ms. Siege P95 fell from 62.6 to 44.9 ms but P99 rose from 70.9 to 81.6 ms. Exploration, six enemies, 2,000 arrows and 1,000 hostile shots showed higher P95s on the revised build. The 2,000-arrow scene had 5 → 19 frames over 100 ms. These scenes had zero hazard shapes in every measured tick.

An extra check alternated original and revised draws of the same frame in the same browser, reversing the order every tick. The median draw cost for exploration was 33.0 → 32.8 ms, six enemies 40.1 → 39.3 ms, 2,000 arrows 82.9 → 83.1 ms and 1,000 hostile shots 25.8 → 25.9 ms. Both 2,000-arrow paths had one draw over 100 ms. This check did not reproduce a consistent slowdown from the changes. Keep tracking the isolated tail on player hardware.

Separate simulation checks timed twelve batches of 48 ticks per build. Median tick cost with 2,000 shots was 0.474 → 0.444 ms in an empty raid lane, 0.706 → 0.744 ms around overworld collision candidates and 0.412 → 0.406 ms for hostile shots. The underlying simulation code is identical. Recheck accelerated Canvas and integrated graphics during moving co-op fights before drawing conclusions about real play.

## Verification

All 165 suites passed in 2,158.6 seconds, including both golden replays, the ORISON co-op fan and reset, adverse four-client networking and the hidden host. The production build passed the browser smoke test and the [ORISON check](../tests/orison-pages.mjs) covering inventory, four attack channels and soundtrack transitions. The [live Pages workflow](../.github/workflows/orison-pages.yml) repeats the latter against the deployed site.
