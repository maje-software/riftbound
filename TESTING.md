# Testing Riftbound

Run from the repository root after `npm ci`. Pick checks that exercise the changed behaviour.

| Change | Focused check |
| --- | --- |
| Documentation | Verify links and commands. Run `npm run test:structure` for guide changes. |
| Startup and imports | `npm run test:structure` and `npm test -- smoke` |
| Rendering | Inspect affected views, zoom and orientation. Check owner and observer for replicated actions. |
| Simulation | Find the feature in [tests/run-all.mjs](tests/run-all.mjs). For broad changes, use `npm test -- replay`. |
| Helix Engine | `npm test -- ORISON` checks [the raid](tests/helix.mjs), [audio samples and lifecycle](tests/orison.mjs), [two listeners](tests/orison-online.mjs), [cast geometry and UI](tests/combat-visibility.mjs) and [simultaneous volleys through the relay](tests/combat-online.mjs). |
| Projectile changes | `npm test -- "Projectile ordering"` compares [grouped and individual sweeps](tests/projectile-sim.mjs), per-shot ownership, expiry order, height and guest removal IDs. |
| Multiplayer rewards | `npm test -- "reward ownership"` covers guest disconnects, pickup expiry, reconnects, instance boundaries and the Ancient One retry. |
| Towns and storage | `npm test -- Towns` covers room repairs, residents, market prices, travel, stack splitting, save failures and two players sharing a chest through the local relay. |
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

The regular runner now includes `first-flight` and `field-interface`. See the [audit notes](docs/quality-audit.md) for why the recorded worlds changed. The suite is still manually invoked. Use an isolated profile and matching copies of the game when testing online. The four-player reconnect test starts its own relay and fault proxies. Avoid simultaneous heavy profiling during timing-sensitive online checks.

| Risk | Focused check |
| --- | --- |
| Starter walls, land access, resting wolves and camps | `tests/land.mjs`, `tests/outposts.mjs`, `tests/first-flight.mjs`, `tests/first-light.mjs` |
| Inventory focus, scrolling, filters and original indices on later pages | `tests/field-interface.mjs`, `tests/kit-layout.mjs`, `tests/vestments.mjs` |
| Full bags, compatibility, transfers and profile revisions | `tests/field-loot.mjs`, `tests/wayfinder.mjs`, `tests/visitors.mjs`, `tests/towns-online.mjs` |
| Host authority, choosing a hero and resynchronisation | `tests/delta.mjs`, `tests/reward-ownership.mjs`, `tests/reconnect.mjs` |
| Breach survey and construction in existing worlds | `tests/earthworks.mjs`, `tests/earthworks-online.mjs` |
| Last words, music, mute and raid reset | `tests/orison.mjs`, `tests/orison-online.mjs` |
