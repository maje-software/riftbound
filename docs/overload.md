# ORISON with 1,000 simultaneous projectiles

31 December 2026 · Baseline [be15e2d](https://github.com/maje-software/riftbound/commit/be15e2d) · [Previous beam and warning work](frame-pacing.md) · [Reproduce the stress runs](../TESTING.md#overload-projectile-stress)

## What changed

The expensive part of the mixed volley was painting it. In a separate 300-frame CPU trace of the old build, drawing took 131.8 ms per frame on average. The entire update including the benchmark refill took 2.5 ms. The projectile simulation itself took 0.5 ms. Canvas can finish previously queued operations during an unrelated save or restore, so function timings alone do not identify the expensive artwork.

- The [combat renderer](../src/render/actors.js) projects each projectile once. The [volley loop](../src/render/bolts.js) shares a camera transform and a temporary [projected point](../src/core/projection.js). That point remains local to the current draw. World coordinates, heading, height, saddle easing, paint order, the 120-unit culling margin and hit geometry stay the same.
- A circular glow can rotate freely around its centre. The renderer rotates the centre with the projectile but paints the gradient inside an axis-aligned rectangle. Only the transparent outer bounds round out to whole pixels. The centre stays fractional. All three stops, alpha, size and phase stay the same. Skewed and stretched transforms keep their local brush.
- The mage’s tail shares a brush and a canvas save across its six visible sparks. The original seventh position had zero alpha. The two skull eyes also share a brush. Blood droplets reuse one paint with animated opacity. Colour keys come from fixed class and weapon palettes. The moving taper still has 75 possible lengths. No cache key contains an angle, position, time or projectile ID.
- All effects still run at the selected quality. Neither the simulation nor any encounter, projectile limit, input binding, save, audio cue or network format changed.

## Measurement

Three sequential captures per build and mode, with the last original run interleaved after two revised runs. The same four-core cloud allocation ran headless Chromium 156 on Linux, high quality, 1280 × 720, seed 12345, Ranger, 0.62× raid zoom. There was no physical GPU available. Each capture used a fresh browser. The first captures preceded a change that looks up the shooter once per wave instead of once per synthetic shot, outside the measured wave. All sustained captures used the same refill code. The script advanced the fight with normal attack and collision code, setting boss HP at phase boundaries. The test Ranger ignored ordinary damage and used wings for the lethal deck purge.

Each timed sample includes one fixed 60 Hz simulation step and one render. A one-pixel synchronous readback includes pending raster work. These samples exclude screenshots, tracing, explicit collection and drawing counters. Browser callback intervals were measured separately without readback inside the loop. Neither test establishes a physical display rate or input-to-photon latency.

The sustained test replaces spent shots after the update, before painting. It includes refill time and holds at least 1,000 friendly mixed-class projectiles throughout 600 consecutive ticks. Separate waves release 1,000, 2,000 and 4,000 shots with normal expiry and impacts. Those are launch counts. The longer Annihilation and Overload captures isolate the ordinary attack schedule without player fire. Firing resumes during the mixed volleys. The extra shots exist only in the test harness.

## Results

Timings are milliseconds, original → revised. Percentiles use nearest rank. Frame counts are per build. The callback row counts intervals with no forced readback, using two waves of 1,000 shots per run.

| Scene | Frames | Mean | P95 | P99 | P99.9 | Maximum | Over 150 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 sustained | 1,800 | 133.1 → 123.7 | 154.4 → 143.0 | 177.0 → 165.6 | 203.1 → 241.9 | 247.5 → 395.5 | 146 → 43 |
| 1,000 in waves | 1,200 | 120.5 → 111.1 | 146.1 → 134.4 | 182.8 → 161.4 | 207.1 → 189.7 | 230.7 → 229.8 | 52 → 18 |
| 2,000 in one wave | 300 | 224.3 → 187.3 | 296.4 → 213.3 | 305.9 → 232.1 | 382.1 → 261.6 | 382.1 → 261.6 | 300 → 300 |
| 4,000 in one wave | 300 | 347.1 → 293.5 | 404.8 → 333.8 | 487.9 → 411.9 | 629.3 → 474.5 | 629.3 → 474.5 | 300 → 300 |
| Browser callbacks | 600 | 125.5 → 115.5 | 151.7 → 134.9 | 175.6 → 167.2 | 243.9 → 198.3 | 243.9 → 198.3 | 41 → 14 |

For sustained Overload, 1,000–1,002 friendly shots remained active with up to 52 simultaneous attack shapes. Each pair improved at P95 (155.7 → 142.4, 154.2 → 141.9 and 153.5 → 144.1). Counts above 150 ms fell in all three pairs (48 → 10, 47 → 17 and 51 → 16). Comparing the median of three captures at each matched tick, 525 of 600 improved. Average renderer CPU fell from 132.7 to 123.4 ms, update time from 2.75 to 2.53 ms and drawing time from 130.4 to 121.2 ms. All 1,800 frames still exceeded 100 ms on this machine.

The worst spikes did regress. At 1,800 samples, P99.9 is the second slowest frame. The reciprocal mean time of the slowest 1% fell from 5.28 to 5.15 frames per second, and the 0.1% low fell from 4.44 to 3.14. The 395.5 ms frame spent 2.4 ms updating and 393.1 ms drawing, with 40 shapes on tick 232 of run three. The same tick cost 122.0 and 113.6 ms on the other revised runs. Its immediate neighbours in run three cost 112.8 and 115.0 ms.

In the 3,300-frame controls, Overload P95 moved from 74.0 to 71.8 ms, but its maximum rose from 145.5 to 165.3 ms. Annihilation P95 moved from 67.7 to 62.3 ms. Neither control involves appreciable work in the changed path. The 1,000-hostile-projectile control similarly uses a separate renderer. Its P95 rose from 33.3 to 35.3 ms with one 146.8 ms stall. Variation in these cases limits the conclusions that can be drawn from small differences.

To isolate the stall, the same browser switched between the original and revised projectile renderer on frozen ticks 46, 232, 319, 416 and 541. Shot and cast counts on all 600 ticks and the six full combat checkpoints matched the sustained capture. On 96 alternate draws per version at tick 232, median drawing time fell from 118.9 to 108.4 ms, P95 from 139.8 to 124.8 ms and the maximum from 180.0 to 153.6 ms. The 395.5 ms stall did not repeat. No trace was active for that specific stall and its cause remains open.

## Other checks

- **Garbage collection.** In separate 300-frame instrumented runs, average drawing time moved from 131.8 to 126.2 ms. The average projectile update stayed at 0.5 ms. Chromium recorded 17 minor and three major collections before, 15 minor and two major after. A collection overlapped four of the 15 slowest frames before and two after. The maximum traced frame rose from 190.5 to 201.7 ms. The revised maximum had no overlapping collection. Memory management can cause a spike, but does not explain most of the slow frames.
- **Repeat pulls.** Each build ran for 580 simulated seconds across six pulls. The test fired, flew through the purge, died and re-entered the raid. All 420 gameplay probes matched. Each wipe left zero raid hazards, projectiles and bosses. With a draw once per simulated second during the two final stages, the mean rose from 52.6 to 54.6 ms and P95 rose from 70.6 to 72.5 ms. Two revised probes exceeded 100 ms against zero before. After explicit collection, the JS heap rose from 74.46 to 75.72 MiB on the baseline and 74.49 to 75.76 MiB on the revision. DOM nodes settled at 3,208 on both. This short test cannot exclude longer-term leaks.
- **Rejected experiments.** Replaying every part of a projectile with transforms calculated in JavaScript shifted the edges of weapon artwork, with differences up to 53 levels in an 8-bit channel. Rendering a separate transparent layer also changed more pixels. In an isolated test using the real knife image, median draw time for 1,000 rotated stamps was 13.3 ms on Canvas versus 19.4 ms with instanced WebGL2 including compositing. At 4,000 stamps it was 50.6 versus 64.0 ms. Colour channels differed by up to 12 levels. This machine used SwiftShader, so these results do not predict performance on a hardware GPU.
- **Multiplayer.** Two local runs per build with Mage host, Ranger guest, 16 ms delay plus 0–4 ms jitter each way. Six pulls per build covered 3,088 shots, with two 1,000-shot volleys split over four packets each. The largest packet was 64,569 bytes. Both clients agreed on cast IDs, ownership and class. Every surviving host shot matched the guest within 0.02 world units after 18 ticks. On the revision, each subsequent snapshot also matched the surviving shot IDs and attack IDs and kinds. Both players flew through the purge and wiped cleanly. The local relay cannot establish public relay performance.
- **Input.** Median time from keydown to observing the first locally owned shot was 95 → 94 ms for the host and 105.5 → 102.5 ms for the guest. This includes cast startup, a manually driven 26 ms clock interval and 8 ms polling. The six casts per role occurred before the large volley. These small differences do not establish faster controls.
- **Collision cost.** In an isolated projectile update at raid coordinates, the median batch time per tick was 0.223 → 0.238 ms at 1,000 shots and 0.858 → 0.900 ms at 4,000. Each side used twelve batches of 48 ticks with fresh shots per batch. This code was unchanged.
- **Rendering.** On 16 alternating draws of 400 shots at 0.62×, median time moved from 26.95 to 22.55 ms for the mixed volley, 45.10 to 33.15 ms for Mage and 31.85 to 25.70 ms for Necromancer. Ranger went from 15.40 to 15.30 ms and the unchanged hostile renderer from 6.65 to 6.90 ms.
- **Visual equivalence.** Compared the same frozen state on 30 sustained and 30 wave frames. Of 55,296,000 pixels, 186,116 differed at all. Only 37 differed by more than four levels in any 8-bit colour channel, with a peak of 32. Repeat control draws were identical. A separate 40-frame check covered 1,000 projectiles for each class, mixed and hostile volleys at 0.42×, 0.62×, 1×, 1.35× and 2×. Six pixels exceeded four levels there, all on dense Mage volleys. No missing artwork or altered warnings were visible in the paired images.
- **Regression coverage.** The [combat art check](../tests/combat-visibility.mjs) compares a whole volley against separate draws, including opposing headings, overlapping colours, elevation, a moving slope, saddle easing, poison, skewed transforms and camera zoom. It checks the projected culling inputs, paint state and immutability of the source shots. The [comparison script](../tests/combat-compare.mjs) rejected six deliberately damaged captures covering a missing block, lost shots, changed boss HP, altered cast age, a missing checkpoint and a changed shape count.

## Release checks

The first full run passed 146 suites. During heavy CPU contention, 18 checks timed out loading a page and one timed out waiting for the character confirmation button. Repeating the full run with `TEST_JOBS=2 TEST_NET_JOBS=1 npm test` passed all 165 suites in 2,296.4 seconds, including both replays, multiplayer ORISON, four-player recovery and the hidden host window. The code, timeouts, assertions and fixtures stayed the same between attempts.

The production build succeeded with the existing large-chunk warning. The [smoke test](../tests/smoke.mjs) and [ORISON browser check](../tests/orison-pages.mjs) passed against the local production bundle, including all four Annihilation channels, both tracks and the audio handoff.

## Remaining work

The sustained test still misses the 16.7 ms target by a wide margin on software rendering. The highest priority is to measure long frames with browser presentation and GPU traces on physical integrated and discrete graphics, including two active players. Recheck the rare spikes before attributing them to a specific artwork layer or collector. Keep the sustained and ordinary runs separate so a change to the attack schedule or a reduction in the number of active effects cannot look like faster painting.
