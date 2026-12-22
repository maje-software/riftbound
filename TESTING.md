# Testing Riftbound

Run from the repository root after `npm ci`. Pick checks that exercise the changed behaviour.

| Change | Focused check |
| --- | --- |
| Documentation | Verify links and commands. Run `npm run test:structure` for guide changes. |
| Startup and imports | `npm run test:structure` and `npm test -- smoke` |
| Rendering | Inspect affected views, zoom and orientation. Check owner and observer for replicated actions. |
| Simulation | Find the feature in [tests/run-all.mjs](tests/run-all.mjs). For broad changes, use `npm test -- replay`. |
| Multiplayer rewards | `npm test -- "reward ownership"` covers guest disconnects, pickup expiry, reconnects, instance boundaries and the Ancient One retry. |
| Persistence | `npm test -- "dungeon, saving"` or `npm test -- "returning guest"`. Include older records for migrations. |
| Protocol | `node tests/delta.mjs` and `npm test -- "host + guest via relay"`. For session changes use `npm test -- "network: four players"`. |
| Packaging | Build the affected output. Test portable play with just `dist/` and `play.cjs`. Open Solo independently with the server stopped. |

## Running suites

`npm test -- "text"` matches suite names by case-insensitive substring. The runner starts and closes Vite and a relay. `npm test` runs all suites. Set `TEST_JOBS` and `TEST_NET_JOBS` to 1 for resource contention.

Install Chrome, Chromium or Edge. Set `CHROME_PATH` to its executable if discovery fails. Direct browser scripts generally expect `npm run dev` on port 5173. Use `node tests/look.mjs out.png --class ranger` for a screenshot. Most tests skip the opening movie and reduce ground resolution.

## Replays

Compare the first mismatch with a clean copy of the starting revision. Solo writes ignored `tests/golden/replay.full.json` and retains the previous local run, which may differ from the committed baseline.

For an intentional simulation change, review the differences before recording the affected scenario with `npm run test:replay -- --record` or `npm run test:coop -- --record` against the running dev server. Check the resulting diff and replay it. The co-op replay uses simulated inputs. Exercise real networking separately. Reserve soak tests for suspected long-session problems.
