# Testing Riftbound

Run from the repository root after `npm ci`. Pick checks that exercise the changed behaviour.

| Change | Focused check |
| --- | --- |
| Documentation | Verify links and commands. Run `npm run test:structure` for guide changes. |
| Startup and imports | `npm run test:structure` and `npm test -- smoke` |
| Rendering | Inspect affected views, zoom and orientation. Check owner and observer for replicated actions. |
| Simulation | Find the feature in [tests/run-all.mjs](tests/run-all.mjs). For broad changes, use `npm test -- replay`. |
| Helix Engine | With the dev server running, use [`node tests/helix.mjs`](tests/helix.mjs) to check trial objectives, phase locks, cut geometry and raid wipes. |
| Multiplayer rewards | `npm test -- "reward ownership"` covers guest disconnects, pickup expiry, reconnects, instance boundaries and the Ancient One retry. |
| Towns and storage | `npm test -- Towns` covers room repairs, residents, market prices, travel, stack splitting, save failures and two players sharing a chest through the local relay. |
| Building and mining | `npm test -- Earthworks` covers the palette, resource yields, support, mining, river crossings, home camp travel, campaign restore and two clients sharing a world through the local relay. |
| Title, journal and tutorial | `npm test -- "local characters and hosting"` exercises Continue, Restyle, damaged saves and hosting. `npm test -- Wayfinder` checks recovery, map pins and quest selection. |
| Persistence | `npm test -- "dungeon, saving"` or `npm test -- "returning guest"`. Include older records for migrations. |
| Protocol | `node tests/delta.mjs` and `npm test -- "host + guest via relay"`. For session changes use `npm test -- "network: four players"`. |
| Server | `npm test -- "network: four players"` starts its own relay. |
| Packaging | Build the affected output. Test portable play with just `dist/` and `play.cjs`. Open Solo independently with the server stopped. |

## Running suites

`npm test -- "text"` matches suite names by case-insensitive substring. The runner starts and closes Vite and a relay. `npm test` runs all suites. Set `TEST_JOBS` and `TEST_NET_JOBS` to 1 for resource contention.

Install Chrome, Chromium or Edge. Set `CHROME_PATH` to its executable if discovery fails. Direct browser scripts generally expect `npm run dev` on port 5173. Use `node tests/look.mjs out.png --class ranger` for a screenshot. Most tests skip the opening movie and reduce ground resolution.

Suites with several parts take `--only <part>` and name the parts when they do not know one. `SHOTS=1` puts the pictures some suites can take into the temporary folder of the system, `SHOTS=<folder>` into that folder. Start new browser tests with `openGame` or `openPair` from [tests/browser.mjs](tests/browser.mjs) and wait for a state with `waitForFunction`, never for a fixed time.

## Replays

Compare the first mismatch with a clean copy of the starting revision. A run that matches its recording leaves the full snapshots on this machine (`tests/golden/replay.full*.json`, ignored by Git). When a later run differs, the message names the first fields that changed against them.

For an intentional simulation change, review the differences before recording the affected scenario with `npm run test:replay -- --record` or `npm run test:coop -- --record` against the running dev server. Check the resulting diff and replay it. The co-op replay uses simulated inputs. Exercise real networking separately. Reserve soak tests for suspected long-session problems.
