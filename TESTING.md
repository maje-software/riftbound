# Testing Riftbound

Run from the repository root after `npm ci`. Pick checks that exercise the changed behaviour.

| Change | Focused check |
| --- | --- |
| Documentation | Verify links and commands. Run `npm run test:structure` for guide changes. |
| Startup and imports | `npm run test:structure` and `npm test -- smoke` |
| Rendering | Inspect affected views, zoom and orientation. Check owner and observer for replicated actions. |
| [Hero motion](docs/hero-motion.md) | `npm test -- "Grounded hero stride"`, `npm test -- "Hero and helm turning"`, `npm test -- "Living World hero motion"` and `npm test -- "Town signs"`. For equipment also check [cloaks and old saves](tests/wardrobe.mjs). |
| Simulation | Find the feature in [tests/run-all.mjs](tests/run-all.mjs). For broad changes, use `npm test -- replay`. |
| Helix Engine | `npm test -- ORISON` checks [the raid](tests/helix.mjs), [audio samples and lifecycle](tests/orison.mjs), [two listeners](tests/orison-online.mjs), [cast geometry and UI](tests/combat-visibility.mjs) and [simultaneous volleys through the relay](tests/combat-online.mjs). |
| Projectile changes | `npm test -- "Projectile ordering"` compares [grouped and individual sweeps](tests/projectile-sim.mjs), per-shot ownership, expiry order, height and guest removal IDs. |
| Multiplayer rewards | `npm test -- "reward ownership"` covers guest disconnects, pickup expiry, reconnects, instance boundaries and the Ancient One retry. |
| Towns and storage | `npm test -- Towns` covers room repairs, residents, market prices, travel, stack splitting, save failures and two players sharing a chest through the local relay. |
| Combat input | `npm test -- "Combat input"` checks the six [primary attack timings](docs/beyond-the-gate.md#combat-inputs-and-contact), taps and interruptions, ownership of hit feedback, [overlapping gestures](docs/hero-motion.md#simultaneous-casts-beyond-emberwatch), delayed guest aim and [landscape touch controls](docs/beyond-the-gate.md#short-landscape-screens). |
| Field enemy sight | `npm test -- "Ridge pursuit"` covers [the forest ridge](docs/beyond-the-gate.md#breaking-sight-in-drowned-hollow), spawn clearance, three search patterns and a two-browser volley. `npm test -- "Wildfire sound bank"` checks the search cues. |
| Crane roads | `npm test -- "The Unmarked Post"` covers [both birds](docs/beyond-the-gate.md#the-unmarked-post), a mid-puzzle save, a personal letter, a rejoining visitor, competing choices and shared supplies. `npm test -- "Wildfire sound bank"` also renders the nine post sounds. |
| Beyond the gate | `node tests/hearth-road.mjs` checks route geometry. `npm test -- "Co-op enemy perception"` checks target locks and sleeping wolves on the local relay. `npm test -- Barleycross` covers [the village rescue](docs/beyond-the-gate.md#the-flour-trail), both decisions, disk saves and simultaneous online claims. See [road and bridge checks](docs/beyond-the-gate.md#the-road-to-hearthmere). |
| First weapon | `npm test -- "Emberwatch introduction"` walks to Hale, declines and accepts, stages six kills, checks reward layout at three sizes and equips via keyboard. `npm test -- "First Flight combat lessons"` checks fresh targets during the route cache interval. See the [Ranger hour](docs/world-playtest.md#ranger-opening-hour) for the separate guest and full-bag probes. |
| First Hearth | `npm test -- "First Hearth"` holds Mine on a marked seam at 1366 × 768 and 568 × 320, checks the stop depth, restores a pit on desktop, lights a shared fire and closes the lesson in healing range. The tests stage Dry Wood and its supplies. |
| Home and settlement | `npm test -- "Towns housing"` covers blueprints, quotes, travel and storage. `npm test -- "Towns residents"` adds party races, tab changes, teleports and reconnect. See [the field checks](docs/world-playtest.md#from-a-fire-to-a-town). |
| First map | `npm test -- "Frontier charts by realm"` checks charts, markers and surveyed terrain. [Cold map measurements](docs/engineering.md#first-surface-map) include pixel comparisons and timing limits. |
| [Dead Letter Road](docs/dead-letter-road.md) | `npm test -- "Dead Letter Road"` covers 18 class chapters, seals, deliveries, directions, guardians, audio, saves and two local relay checks. Use `npm test -- "early dungeon keepsakes"` for the journal handoff with both pledges and a neutral hero. |
| Livestock and hero profiles | `npm test -- "weather, XP"` includes a wounded hero killing a cow. Check both horizontal directions in [Heroes in motion](docs/hero-motion.md#left-and-right-profiles). |
| Hearthmere expeditions | `npm test -- "Kestrel Bell"` covers the three stations, approaches, class gear, the guardian, saves and competition over the lift. Use `npm test -- "First expedition dungeon discoveries"` for shared side rooms, reconnect and per-hero XP. |
| Early directions | Run `node tests/hearth-road.mjs`, `node tests/court-road.mjs` and `node tests/hunting-road.mjs` for city streets, the two banner routes, bridges and Rookfall Pass. |
| Building and mining | `npm test -- Earthworks` covers the palette, resource yields, support, mining, river crossings, home camp travel, campaign restore and two clients sharing a world through the local relay. |
| Title, journal and tutorial | `npm test -- "local characters and hosting"` exercises Continue, Restyle, damaged saves and hosting. `npm test -- Wayfinder` checks recovery, map pins and quest selection. |
| Persistence | `npm test -- "dungeon, saving"` or `npm test -- "returning guest"`. Include older records for migrations. |
| Protocol | `node tests/delta.mjs` and `npm test -- "host + guest via relay"`. For session changes use `npm test -- "network: four players"`. |
| Server | `npm test -- "network: four players"` starts its own relay. |
| Packaging | Build the affected output. Test portable play with just `dist/` and `play.cjs`. Open Solo independently with the server stopped. |

## Combat profiling

Run `npm run dev` locally. In a separate terminal, point the [optional profiler](tests/combat-profile.mjs) at that server. It requires the development modules and keeps the measurements out of the regression runner.

```sh
SHOTS=/tmp/riftbound-combat COMBAT_MOVIE=1 node tests/combat-profile.mjs http://localhost:5173/
```

Use the same browser, seed, viewport, flags and profiler on both builds. Close other browser jobs. The default samples 100 ticks per scene with a 1-pixel readback to include completed paint. `--volley` selects the six isolated shot scenes. `COMBAT_MOVIE=1` writes an additional 72 frames each for Annihilation and Overload and advances the fight between samples. Keep this setting identical between runs. The test character uses wings for the lethal deck purge.

Compare `combat.json` before and after each run. Each trace row contains update, draw and combined milliseconds, then friendly shots, hostile shots, shapes and cosmetic particles. Check counts, boss health, cast geometry, phase and elapsed time before comparing timings. Cosmetic particles can vary. See [the measurements](docs/combat.md) for limits and reproduction details.

### Long combat runs

Use `--pacing` for repeated comparisons without a CPU trace, forced collection or draw-call wrappers. Each run opens a new browser. The server should serve one revision at a time. Use the same test script on both and give each run its own output directory. For example, with the baseline server on port 5173 and the candidate on port 5174, run the clients sequentially.

```sh
SHOTS=/tmp/old1 node tests/combat-profile.mjs http://localhost:5173/ --pacing
SHOTS=/tmp/new1 node tests/combat-profile.mjs http://localhost:5174/ --pacing
SHOTS=/tmp/new2 node tests/combat-profile.mjs http://localhost:5174/ --pacing
SHOTS=/tmp/old2 node tests/combat-profile.mjs http://localhost:5173/ --pacing
node tests/combat-compare.mjs /tmp/old1 /tmp/old2 -- /tmp/new1 /tmp/new2
```

Each `pacing.json` includes 1,100 samples per final stage and 100 per control scene. Set `PACING_FRAMES` identically to adjust the two long stages. This changes the subsequent attack sequence. The scripted Ranger holds wings from tick 317 of Annihilation to survive the purge. Overload begins below 10% HP. Each sample includes one simulation tick, one draw and a one-pixel readback. Screenshots and heap samples are outside the frame timer.

The [comparison tool](tests/combat-compare.mjs) checks combat state every 100 frames and shot and shape counts on every tick before printing CSV. Supply equal numbers of complete runs on both sides of `--`. Compare individual pairs as well as pooled runs. Times use milliseconds and nearest-rank percentiles. For fewer than 1,000 frames P99.9 equals the maximum. CPU is renderer main-thread task time per sample. Sampled JS heap excludes graphics memory. See the [frame-time analysis](docs/frame-pacing.md) for interpretation.

### Overload projectile stress

These optional modes replay the default route to Overload and hold fire during each measured wave. Run the same profiler against both builds, even when the older build predates these options. Keep the server, browser, graphics settings and viewport consistent. Run one capture at a time and use a fresh output directory for each. The comparison checks the starting state and the checkpoint at the end of each 100-frame block, including positions, HP, shot counts and active casts.

- `--sustain` measures 600 consecutive ticks. It replaces spent mixed-class shots after each real update to keep at least 1,000 friendly projectiles alive in every measured render. Refills count toward update time. The first pre-measurement snapshot can have fewer shots because the warm-up allows collisions.
- `--barrage` launches four waves of 1,000 shots followed by 2,000 and 4,000. Impacts and expiry can lower the active counts. The player continues shooting. Each wave has four warm-up ticks and 100 measured ticks. Firing pauses for 52 ticks between waves.
- `--cadence` repeats the first two 1,000-shot waves. It records browser animation callback intervals with one tick and draw per callback and no pixel readback in the timed loop. Only the checkpoints include combat counts in this mode. Headless callback timing cannot establish physical display latency.

```sh
for mode in sustain barrage cadence
do
  SHOTS=/tmp/old-"$mode" node tests/combat-profile.mjs http://localhost:5173/ --"$mode"
  SHOTS=/tmp/new-"$mode" node tests/combat-profile.mjs http://localhost:5174/ --"$mode"
  node tests/combat-compare.mjs --"$mode" /tmp/old-"$mode" -- /tmp/new-"$mode"
done
```

The comparison also accepts multiple runs per build as above. The `low1` and `low01` columns divide 1,000 by the average milliseconds of the slowest 1% and 0.1% of samples, rounding the sample count up. The `over` columns count samples strictly above each budget. Keep readback and callback results separate. See [Overload measurements](docs/overload.md) for limitations and visual checks.

## ORISON listening room

After Pages finishes deploying, run [Verify ORISON on live Pages](.github/workflows/orison-pages.yml) manually in Actions. The [browser check](tests/orison-pages.mjs) uses a fresh solo profile, meters the music and effects buses through the full address and takes the boss to the final health gate. It checks that the four weapon channels fit the boss card and that at least one is active. To check a local production build, pass its URL with a trailing slash to `node tests/orison-pages.mjs`.

Run `npm run dev` and add `?orison` to the local URL. For the portable rehearsal build use `npm run release:orison` and open `Riftbound-ORISON-Studio.html` in a desktop browser. The [panel](src/debug/orisonPreview.js) is solo only, uses its own save key and is excluded from the regular production build. The portable rehearsal includes the final tower’s music and skips the opening film.

Choose a hero, enter the game and wait for **Ready**. Play the awakening, knocks, final warning, either drop, main combat, Annihilation or either loop seam. Reopen **ORISON · STUDIO** to change cues. Seam previews start four seconds before the wrap. The preview hero starts immune to damage. Use K to toggle immunity. Use Interact to skip the speech and Escape to pause.

Check speech clarity, silence and transient levels on headphones and speakers. Try a cold connection and repeat with voices, music and screen shake disabled independently. Inspect the two drops with attack warnings visible.

## Running suites

`npm test -- "text"` matches suite names by case-insensitive substring. The runner starts and closes Vite and a relay. `npm test` runs all suites. Set `TEST_JOBS` and `TEST_NET_JOBS` to 1 for resource contention.

Install Chrome, Chromium or Edge. Set `CHROME_PATH` to its executable if discovery fails. Direct browser scripts generally expect `npm run dev` on port 5173. Use `node tests/look.mjs out.png --class ranger` for a screenshot. Most tests skip the opening movie and reduce ground resolution.

Suites with several parts take `--only <part>` and name the parts when they do not know one. `SHOTS=1` puts the pictures some suites can take into the temporary folder of the system, `SHOTS=<folder>` into that folder. Start new browser tests with `openGame` or `openPair` from [tests/browser.mjs](tests/browser.mjs) and wait for a state with `waitForFunction`, never for a fixed time.

## Replays

Compare the first mismatch with a clean copy of the starting revision. A run that matches its recording leaves the full snapshots on this machine (`tests/golden/replay.full*.json`, ignored by Git). When a later run differs, the message names the first fields that changed against them.

For an intentional simulation change, review the differences before recording the affected scenario with `npm run test:replay -- --record` or `npm run test:coop -- --record` against the running dev server. Check the resulting diff and replay it. The co-op replay uses simulated inputs. Exercise real networking separately. Reserve soak tests for suspected long-session problems.


## Release quality checks

Tests for a fully equipped low-level character can opt into the [veteran fixture](tests/veteran.mjs) after origin choice on the authority. This preserves the scenario’s original level, stats and cooldowns. Leave fresh starts, progression, saves and tutorial flows on their normal path.

The regular runner now includes `first-flight` and `field-interface`. See the [audit notes](docs/quality-audit.md) for why the recorded worlds changed. The suite is still manually invoked. Use an isolated profile and matching copies of the game when testing online. The four-player reconnect test starts its own relay and fault proxies. Avoid simultaneous heavy profiling during timing-sensitive online checks.

| Risk | Focused check |
| --- | --- |
| Opening offer, class practice, existing property and legacy gates | `tests/emberwatch.mjs`, `tests/combat-lessons.mjs`, `tests/homeland-gates.mjs` |
| New-hero skill gates, a hidden guide, co-op credit, healing, older saves and delayed Blink correction | `tests/training.mjs`, `tests/training-online.mjs` |
| [Equipment drops](docs/treasure.md#equipment-drops), probability, legality, journal, recovery and elites | `tests/treasure-tables.mjs`, `tests/treasure-book.mjs`, `tests/elite-treasures.mjs` |
| Dungeon and arena eligibility, world caches, ocean and repeat raid equipment | `tests/dungeon-treasures.mjs`, `tests/world-treasures.mjs`, `tests/raid-treasures.mjs`, `tests/hemon.mjs` |
| [Rare finds](docs/treasure.md#rare-finds), independent rolls, cart, spirit pack, assistance and saved guest | `tests/spoils-rates.mjs`, `tests/spoils.mjs`, `tests/spoils-online.mjs` |
| Permanent trophy recovery, temporary pickups, full bags and returning visitor ownership | `tests/field-loot.mjs`, `tests/visitors.mjs`, [Kiln reproduction](docs/treasure.md#reproduction-and-evidence) |
| The six patrol stories, class rings, both alarm routes and both letter choices | `tests/patrol.mjs`, `tests/patrol-pursuit.mjs`, `tests/patrol-touch.mjs` |
| Different lanterns in the same party, delayed casts, interrupted attempts, visitor records and duplicate claims | `tests/patrol-online.mjs` |
| Dry Wood gathering, repair, equipping the lantern, legacy pickups, contested trees and reconnects | `tests/dry-wood.mjs` with and without `--touch`, `tests/dry-wood-online.mjs` |
| Mixed parties, late arrivals, different world seeds and returning heroes | `tests/lobby-test.mjs`, `tests/party-camp.mjs`, `tests/visitors.mjs` |
| Starter walls, land access, resting wolves and camps | `tests/land.mjs`, `tests/outposts.mjs`, `tests/first-flight.mjs`, `tests/first-light.mjs` |
| Inventory focus, scrolling, filters and original indices on later pages | `tests/field-interface.mjs`, `tests/kit-layout.mjs`, `tests/vestments.mjs` |
| Full bags, compatibility, transfers and profile revisions | `tests/field-loot.mjs`, `tests/wayfinder.mjs`, `tests/visitors.mjs`, `tests/towns-online.mjs` |
| Host authority, choosing a hero and resynchronisation | `tests/delta.mjs`, `tests/reward-ownership.mjs`, `tests/reconnect.mjs` |
| Breach survey and construction in existing worlds | `tests/earthworks.mjs`, `tests/earthworks-online.mjs` |
| Last words, music, mute and raid reset | `tests/orison.mjs`, `tests/orison-online.mjs` |
