# Riftbound development context

**22 December 2026 · [maje-software/riftbound](https://github.com/maje-software/riftbound) · Reviewed through [5455bac](https://github.com/maje-software/riftbound/commit/5455bac13e3f8c8a06dd88d20dca242cea1d6294) on main**

Riftbound is a stylised 2.5D browser action RPG for solo play and 2–4 friends. The immediate goal is smoother combat and room for a denser world while keeping existing characters and co-op working. A larger online game remains an open design decision.

## Start here

- Check `git status -sb` and recent commits. Another developer works on rendering. Preserve pending changes and compare this snapshot with the checkout before acting.
- [AGENTS.md](AGENTS.md) covers coding constraints, [README.md](README.md) covers setup and [TESTING.md](TESTING.md) maps changes to checks. Use the smallest relevant test. Reserve repeated simulations for questions that require them.
- This handoff records decisions. It does not authorise new features or deployment. Push to `main` only with explicit approval. That starts Pages checks and deployment. The relay deploys separately.

## Decisions behind the code

| System | What matters when changing it |
| --- | --- |
| Simulation | `src/main.js` resolves the seed before world generation. The simulation advances at 60 Hz. Keep seeded iteration order and stable IDs when optimising queries. A reordered candidate list can change who gets hit first. |
| Player ownership | `src/core/state.js` still switches current player bindings synchronously via `asPlayer`. Keep async work outside that scope. Capture the slot or player ID for delayed rewards and effects. Fresh progress lives in `src/core/progress.js`. |
| Co-op | The host owns world state, HP, loot and progression. Guests predict movement and report dodgeable hits. `server/relay.js` forwards messages and stores rooms in memory. The 20 Hz snapshot target is separate from the simulation rate. Keep delta history and private inventory per receiver. |
| Saves | Campaigns and returning guests share `src/save/hero.js` migrations. The host browser stores guest heroes. Reconnect seats are temporary. Chest claims belong to the world. Check both restore paths when changing gear or progress. |
| Rendering | Canvas 2D is the default. `debug.glsprites` and `debug.gldrape` are opt-in experiments. Keep support height, hit detection and screen projection distinct. Preserve visibility on high ridges and across decks. The loading screen waits for the fine ground (`groundReady()` in `src/render/ground.js`, up to six workers): painted behind the title screen it arrived seconds after a quick start, and the ground snapped from coarse to fine. |
| Encounters | `src/encounters/rules.js` coordinates one major fight at a time. Separate interiors and floors already exist. Simultaneous independent raid parties would require separate fight state, hazards, rewards and resets. |

## Approved and implemented

- **Terrain and equipment** — Camera elevation, ridge jumps, Blackwake's raised approach and aurora removal landed in `2bd5e46` and `32fc3ec`. Weapon handling and out-of-combat storage were updated in `37dd016`. Ranger bows, crossbows and guns use arrows, bolts and bullets respectively. Paired ring and trinket slots share rules in `src/items/loadout.js`.
- **Reliability** — `37dd016` addressed stale network fields, divergent guest migrations and unbounded disconnected-seat retention. Pages now checks structure, deltas, replays and a real relay session before building. Reproduce replay mismatches against the starting revision before changing fixtures.
- **Performance** — `a5db4c9` indexed trees, supplies and chests, shared enemy visibility across drawing passes, reused nearby projectile targets until impact and shared public snapshot work. It also removed the direct state/progression import cycle. `5455bac` subsequently batched shore waves and culled offscreen banks.

## Evidence and limits

Local headless Chromium, seed `12345`, Ranger at spawn, 2,603 enemies. Median of seven samples, each covering 60 projectile updates at 1/60 s. Shots reset to the same open-space position each step.

| Workload | Before · 37dd016 | After · a5db4c9 |
| --- | ---: | ---: |
| One projectile | 10.3 ms | 5.0 ms |
| Twelve projectiles | 116.8 ms | 3.4 ms |

These are totals for a narrow collision benchmark. They do not predict FPS or the cost of repeated hits. The benchmark harness was temporary. Three seeded camera views matched pixel for pixel. Solo and co-op replays, four-player reconnects and bridge combat passed at `a5db4c9`. Software WebGL drew 16,001 quads across the batch boundary. Hardware performance remains unmeasured. These results predate the shoreline change.

## Open issues and decisions

- **Verified scaling limitation.** `src/core/update.js` still scans all enemies before skipping distant idle AI. `src/render/frameEnemies.js` also starts with a full pass. The stationary index in `src/world/siteIndex.js` rebuilds on list length changes and cannot track moving actors or same-length replacements.
- **Terrain review pending.** Some ground art bends with slopes. Use [TERRAIN-ASSETS.md](TERRAIN-ASSETS.md) for individual choices. W01 distinguishes the waypoint from underlying art. Avoid blanket flattening or changing assets without a decision.
- **Player report, unverified.** The Royal messenger and caravan appeared friendly and expected combat effects were missing. Trace `src/world/passers.js`, faction state and target eligibility before treating this as a bug. Confirm intended hostility before changing it.
- **On hold.** The Warcraft III / Terraria-inspired item icon, ground-drop and late-game equipment preview awaits partner feedback. Preserve the existing style and show a short sample before broad rollout.

## Proposed roadmap, in order

1. **Profile dynamic enemies.** Measure crowded fights, wide zoom and split parties. If scans dominate, prototype moving cells while preserving target order, active bosses, respawns and deterministic replays.
2. **Compare renderers on real hardware.** Record frame times on the same route and settings. Check depth order, shadows and fallback before changing defaults. No engine replacement has been approved.
3. **Reduce implicit player state incrementally.** Pass explicit owners into new logic, then migrate high-risk reward and combat paths with two-player tests.
4. **Decide multiplayer scale first.** If parallel parties are needed, design independent encounters. If persistent public play is approved, evaluate dedicated simulation, durable character storage and room routing. Neither expansion is committed.

## Keeping this useful

When a material decision changes, update its entry, evidence and reviewed revision. Replace resolved items with a short outcome. Keep proposals separate from approvals and never infer approval from a benchmark. Leave detailed history in Git.
