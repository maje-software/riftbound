# Architecture, review findings and measurements

[Development context](../DEVELOPMENT_CONTEXT.md) · [Implementation constraints](../AGENTS.md) · [Focused checks](../TESTING.md) · [Release procedure](../DEPLOY.md)

## How a session works

**Implemented.** Vite assembles plain JavaScript modules, Canvas art and a DOM interface. Edit source. Generated pages, portable releases and historical standalone builds can differ from the current game. Use [README](../README.md) to distinguish development, a built client, a portable LAN package, a solo export and the separate terrain lab.

1. [Startup](../src/main.js) resolves a saved or host seed before map generation. [Join negotiation](../src/net/joinSeed.js) checks compatibility. Named generation streams, simulation randomness and cosmetic randomness serve different purposes. A changed draw order must never advance gameplay RNG. Preserve stable IDs and the order of possible targets or a replay may choose a different first hit.
2. [Loop](../src/core/loop.js) drives [updates](../src/core/update.js) at 60 Hz. Route actions into simulation and output through [events](../src/core/events.js) and [presentation](../src/ui/applyEvents.js). Defer cross-module reads until setup. Restore temporary render interpolation even if drawing throws.
3. [State](../src/core/state.js) exposes mutable bindings to the current slot. `asPlayer` restores them synchronously. An awaited continuation can see another character. Carry the slot or owner ID on casts, delayed hits, summons, rewards and private UI. Resolve living participants within their instance via [party helpers](../src/core/party.js). [Fresh progress](../src/core/progress.js) now avoids a direct dependency on player progression.
4. [Map constants](../src/core/constants.js) include historical scale transforms and bounds. Use `OVERWORLD_WIDTH` for surface boundaries, `pocketAt` for instances and [chartAt](../src/core/scout.js) for map context. Sky and deep layers offset Y by 60,000 and 120,000 respectively. Those offsets are separate from physical Z. A shared room can contain separate interiors. [Fight rules](../src/encounters/rules.js) still coordinate one major encounter at a time. Pair [fight registration](../src/encounters/fights.js) with [art registration](../src/render/encounterArt.js). Include start, late join, death, wipe, exit and reward ownership in the design.

## Network and persistence contracts

- **Trusted co-op.** The host browser owns the world, melee, HP, loot and progression. Guests predict movement and report dodgeable hits. Register warnings through `spawnHazard` and [replication](../src/net/replication.js). Each peer checks eligible local targets with `forEachHittable`. Use `hurtPlayer`. Preserve shared allegiance and no friendly fire.
- **Replication.** The snapshot target is 20 Hz. Read [host](../src/net/host.js) and [guest](../src/net/guest.js) together. Public inputs can be shared. Visibility, acknowledgements, full resync, delta history and private inventories remain receiver-specific. Mark inventory dirty. Increment `avatar.tp` on host teleports. Bump `worldRevision()` for incompatible world or protocol changes.
- **Recovery.** A [room seat](../src/net/seat.js) reconnects within a session. Returning visitor identity survives room changes through the host browser. Disconnect saves the visitor, releases encoder caches and bounds the host's away map to 32 entries. [Relay](../server/relay.js) host grace is separate. Rooms are in memory in one process. A restart loses rooms. Adding independent replicas without routing can send two players with the same code to different worlds.
- **Disconnected owners.** [`ownerOf`](../src/core/party.js) resolves an untagged effect to the local player. A tagged effect whose owner is absent has no active owner. On the next simulation update, projectiles, zones and poison expire without dealing damage. Personal [pickups](../src/core/update.js) keep ageing and only the original slot can collect them after reconnecting.
- **Co-op participation.** With an encounter centre, the shared party helper requires a living player in the same instance within 900 units, including the last survivor and a host left alone. Solo play keeps its existing rules. If a delayed hit kills the [Ancient One](../src/encounters/ancient.js) without an eligible survivor, the normal retry window opens. The [reward regression](../tests/reward-ownership.mjs) exercises both cases using host handlers and a simulated transport.
- **Save safety.** [Version 1 archive](../src/save/archive.js), [campaign](../src/save/campaign.js) and [visitors](../src/save/visitors.js) share [hero restoration](../src/save/hero.js). Preserve old IDs, explicit empty gear slots, XP and talent migrations, Lightwarden replacement, Ranger repair, recovery and stale-write protection. World chest claims belong to the host. Saves depend on browser profile and origin. Continue at a safe checkpoint. A guest's Export Solo Copy is a separate playable backup. Export before changing sites or builds.

## 22 December review and outcomes

The earlier review rated the small-party game 6.5/10 overall. It covered the file inventory and selected runtime paths in depth. Its measurements and judgements preceded subsequent fixes.

| Earlier finding | Evidence and current disposition |
| --- | --- |
| Divergent replay baselines and publication without gating | Both starting and cleanup runs diverged at 15 s solo and 35 s co-op. The two full solo runs matched each other at all 83 checkpoints. `37dd016` refreshed the pre-change expectations. During rapid development, [Pages checks](../DEPLOY.md#github-pages) are opt-in for manual deployments. For new drift reproduce against a clean starting revision before considering fixture changes. |
| Deleted fields survived merge | A landing could leave `jumpZ = 122` on the receiver. The encoding defect was reproduced. The visible deck-jump symptom was inferred. `37dd016` added [removals](../src/net/sync.js) and [delta coverage](../tests/delta.mjs). Track deletions on complete records only. An omitted field in a partial update may still be valid. |
| Guest restore differed and disconnected seats grew | `37dd016` unified hero migrations and bounded away slots. The risk to older ranks was identified in code. No specific player loss was confirmed. LAN serving now streams files and the relay has a separate lockfile. |
| Excess work across frames, shots and receivers | `a5db4c9` indexed stationary trees, supplies and chests, shared visibility and public snapshot work, and reused [projectile candidates](../src/player/spells.js) until impact. A hit can change the next candidate set. This also removed the direct state/progress import cycle. |
| Wide views and startup | `5455bac` batched shore paths and culled banks. `1bc4cc9` split fine terrain into row bands across up to six workers, with one for corrupted terrain. `22c4728` waits on [groundReady](../src/render/ground.js) because fast starts exposed a coarse-to-fine snap. The wait races a 15-second timeout. Worker failure can leave a preview. Check a quick start with normal terrain and a constrained browser when changing this path. |

## File-by-file review, 23 December

**Implemented.** Every source file was read on its own and the 431 findings were worked through. Most were gradients, blurred shadows, floors and props painted anew each frame, lists copied or scanned per frame, dead code and misleading comments. The rest were small faults. [Rules that players can feel](gameplay.md#pace-equipment-and-compatibility) are listed with the gameplay notes. Shared helpers from this pass include `mobAt` and `fellTrees` in [map](../src/world/map.js), `onSurface` in [canvas](../src/render/canvas.js), `receiveHealing` in [healing](../src/player/healing.js) and `safe` in [html](../src/ui/html.js).

- **Network.** A guest's quest log, damage breakdown and the opened chests go out with every fifth snapshot, and at once with private inventory changes. A guest that could apply a full snapshot only in part asks again after five seconds. Guests of the previous build accept this, so `worldRevision()` stays.
- **Saves.** A hero record carries the world clock. Blessings, tonics and rumours continue with the time that was left. Older records have no clock and lose running timers.
- **Evidence.** Seeds 4242 and 1 generate the same world as `cf56624`: trees, rocks, creatures, chests, mountains, scenery IDs and ground heights. Only the last 350 units at the east rim of the sky and cave maps differ, where the ground used to slope to zero. A temporary harness took both versions on a fixed clock at seed 4242 through the boss fights, dungeons and world events, 50 kinds of creatures, 147 places, the panels and all six classes. Nothing failed to draw, and loot, experience and boss credit were equal after each fight. Of some 1,300 picture pairs at 480×300 the ones that differ show intended corrections, mainly ground cover that is visible again in the Blood God fight. These suites passed: structure, smoke, healing support, First Light, Nightgate, reward ownership and host with guest. Frame times were not measured and the other suites were not run.
- **Left as it is.** Credit for the ascent, belfry and refuge fights goes to living participants. `hovered` stays exported for a test. The bell guards keep their own record, since each campaign load reloads the page.

### Regression follow-up for `8e5912a`

The full run passed 132 of 138 suites. Two quest suites missed named enemies because a global timer could delay the first spawn. [Quest updates](../src/quests/journey.js) now check arrival every tick and share repeated enemy searches for the same objective across the party for a quarter second. The patrol check saves the guard’s starting coordinates because guards move in place. The chart check advances the minimap frame after travel and verifies that painting alone reveals nothing.

Both replays matched their old expectations on `e039b15`. At five seconds, `8e5912a` changed the fields in the simulation snapshot. Isolated comparisons traced the first combat differences to retaining longer protection through a dash in solo and tracking each target’s movement separately in co-op. The solo run finished at level 4 instead of 3. The co-op summary stayed the same. All 83 solo and 77 co-op checkpoints matched the recorded traces from `8e5912a` after the quest fix.

All six failed suites passed on focused reruns, including both replays with recording off. The online quest suite also passed through the local relay. The full suite ran once.

## Second file-by-file review, 23 December

**Implemented.** All files were read again on their own and together, the server, scripts, page and tests included. 872 of 874 findings are worked through: 251 faults, 109 pieces of dead code, 177 slow spots and 335 unclear or repeated passages. [Rules that players can feel](gameplay.md#pace-equipment-and-compatibility) are with the gameplay notes.

**Open.** The other two concern speed. Creatures, people and travellers are drawn from about a hundred paths each per frame ([wildlings](../src/render/wildlings.js), [bestiary](../src/render/bestiary.js), [colossi](../src/render/colossi.js), [people](../src/render/people.js), [caravan](../src/render/caravan.js)). Their rigid parts could be kept as pictures with `still()`. Compare pictures before and after.

- **Where things moved.** Classes, races and bodies are described in [classes](../src/player/classes.js). Options live in [settings](../src/save/settings.js). What the HUD says about a special place comes from [places](../src/ui/places.js). [Ridge cuts](../src/render/ridgeSheets.js) are shared with `scripts/ridge-profiles.mjs`. [Buffs](../src/player/buffs.js), [mythic scaling](../src/encounters/mythic.js), [rooms](../src/encounters/rooms.js) and [kinds of creatures](../src/enemies/kinds.js) hold what several fights had copied. `teleportTo` in [teleport](../src/player/teleport.js) is the one way to move a hero. A fight describes itself by the contract at the top of [fights](../src/encounters/fights.js). [`report`](../src/core/failures.js) names a failing part once in the console and the rest goes on.
- **Addressing.** `toast` and `gameSfx` speak to the current player, `announce`, `fightSfx` and `quake` to everybody in the fight. Before, the host heard and felt fights that only guests were in.
- **Painted pictures.** Keep them on a [`shelf()`](../src/render/pictures.js). All shelves share 160 MB and the pictures nobody asked for longest go first, after at least twenty seconds. Cities and strongholds use [`bigPicture`](../src/render/bigPicture.js), which paints a job per frame while somebody comes closer and forgets them 6,000 units away. Ground and floors have [tile stores](../src/render/tiles.js) with limits of their own.
- **Network.** `worldRevision()` is `blackwake-sync-7`, since solid village houses and new fields need the same build on both sides. [`plain`](../src/net/sync.js) runs over everything that arrives, so no name, colour or item text can carry markup into the page. Colours, levels and room codes are checked where they are shown.
- **Relay, not deployed yet.** [relay.js](../server/relay.js) survives malformed messages, limits rooms, wrong codes and connections per address, lets guests speak only to their host and takes the lag options only when started with `--lag`. The deployed relay is the earlier one. The new client was checked against it.
- **Saves.** Continue restores the hero in place when the page already has the right world. A new campaign beside a save reloads once into a world of its own. A hidden window fades out and is silent.
- **Page.** Style sheets have one block per panel. Panels are shown with the `hidden` attribute and `body.playing`, bars are filled by `fillBar`.
- **Tests.** Suites start through `openGame`, `openPair` and `startCampaign` in [browser.mjs](../tests/browser.mjs) and wait for states instead of fixed times. [structure.mjs](../tests/structure.mjs) also guards the boundaries of `net/` and `save/`, the size of the import circle (111 modules, only smaller) and complete class records.
- **Film.** The sources in `scripts/rift-film/` share `kit.js`. The film was not rendered again.

**Replays.** Both were recorded anew. Old and new version were played side by side with the same new scenarios. In solo both defeated Amathis, N’Zhaloth and NULL and ended at level 4, in co-op both defeated the two bosses and met every goal, with arena wave 7 instead of 6. The differing fields were traced to intended changes: duplicate fields are gone (`aggroRadius` beside `ai`, sleepers’ goals, `rareRespawn`), one cow has another home, distant soldiers play their time in batches, and random draws differ from there on. The fingerprint no longer depends on the order in which fields were created.

**Evidence.** Seed 12345 generates the same world as `267ba9a` apart from intended changes: two trees no longer stand in gateways (their scenery numbers stay reserved), one cow’s home and the height of palisades. Creatures, chests, rocks, supplies and halls are equal. The production build works. These suites passed on the final code: structure, smoke, Wayfinder saves, returning guest and host with guest, the last two over the relay code that is deployed now. The scripted level 60 ranger loses to the Blood King in both versions, so [its suite](../tests/hemon-play.mjs) now asks for the first heart within 45 seconds. **Not run:** all other suites, though every name they import from `src/` still exists. Frame times were not measured.

## Performance evidence and limits

**Canvas rendering during rapid development.** The [view cache](../src/render/viewCache.js) reuses static shore or stronghold art, fixed daylight shading and the vignette at an unchanged transform. Three surfaces have a combined raw pixel budget of 30 MiB. Larger views draw directly. [Field details](../src/render/field.js) reuse placements while [hill projection](../src/render/hills.js) reuses full-precision height samples across small pans. Surf, moving objects and changing light still update live. [Gradients](../src/render/gradients.js) made from fixed numbers are kept, because a gradient follows the transform it is painted under: `linear`, `along`, `orb` and `light` cover the usual shapes, `tinted` one that changes colour and `keep` the rest. Give them constants, since a moving end point makes a new entry every frame. In [battle paint](../src/render/battlePaint.js) `still()` keeps the picture of a static prop and `floor()` that of a whole arena floor. Shapes that repeat over a wide area are cheaper gathered in one `Path2D` per colour than kept as a picture.

Compared with the renderer at `51dac13` in headless Chromium 156 on four cloud CPUs, 1280×720 at device scale 1, full terrain, seed 12345, solo Sylvan Ranger. A temporary harness alternated draw order on identical ticks after eight warm-ups. Each cell shows median / p95 milliseconds including synchronous Canvas readback, excluding simulation. All 36 sampled frame pairs matched pixel for pixel.

| Scene | Still before → after (36 draws each) | Pan before → after (48 draws each) |
| --- | --- | --- |
| Shadow Coast | 69.4 / 94.9 → 58.1 / 80.0 | 67.8 / 96.6 → 62.2 / 82.3 |
| Highcrown | 48.9 / 64.9 → 39.0 / 46.2 | 50.7 / 70.5 → 47.5 / 79.9 |
| Emberwatch | 51.9 / 73.6 → 47.2 / 64.9 | 67.4 / 104.2 → 68.9 / 117.0 |
| Highcrown at 0.55× | 60.6 / 72.4 → 51.8 / 105.6 | 53.1 / 99.6 → 53.2 / 73.6 |
| Ridge | 41.7 / 54.3 → 37.2 / 43.5 | 42.8 / 64.0 → 42.0 / 66.9 |
| Staged 40-enemy battle | 69.8 / 80.7 → 64.7 / 82.8 | 77.6 / 102.5 → 74.0 / 92.0 |

Stationary medians improved across these scenes. Travel and long frames were mixed. Recheck on player hardware before drawing conclusions about live FPS.

**Historical whole frames.** [Living World](../LIVING-WORLD.md) compared headless Chromium at 1280×720, full terrain, seed `12345`, six warm-up frames and 24 samples with synchronous readback per run. Two run medians were averaged. Caching the coast reduced 55.0 ms to 46.9 ms, with one run's p90 still 82.6 ms. The capital rose from 38.7 to 40.3 ms versus Crossroads. Measure settlement, travel and combat costs separately. The [historical harness](../tests/living-bench.mjs) predates current character and region changes.

**Historical projectile microbenchmark.** Local headless Chromium, seed `12345`, Ranger at spawn, 2,603 enemies. Median of seven samples. Each sample covered 60 projectile updates at 1/60 s with shots reset to the same open-space position every step. Values are total milliseconds per sample.

| Workload | `37dd016` | `a5db4c9` |
| --- | ---: | ---: |
| One projectile | 10.3 | 5.0 |
| Twelve projectiles | 116.8 | 3.4 |

The temporary harness measured collision work away from impacts. Do not extrapolate FPS, linear scaling or sustained hit cost. The earlier handoff recorded three pixel-identical seeded views, solo and co-op replays, four-player reconnects and bridge combat passing at `a5db4c9`. Software WebGL drew 16,001 quads across a batch boundary. These results predate the shore and ground revisions.

**Separate renderer study.** Historical `Riftbound-FPS.csv` and `Riftbound-Renderer-Test.html` compared a synthetic scene in headless Chromium 131 with SwiftShader at 960×540. The harness excluded production procedural game logic, AI and networking. Each cell shows FPS from run 1 / run 2, with order reversed. These external study files are not runtime dependencies.

| Actors | Live Canvas | Cached Canvas | Cached PixiJS |
| ---: | ---: | ---: | ---: |
| 4 | 9.988 / 8.324 | 47.327 / 44.778 | 51.498 / 4.679 |
| 40 | 4.089 / 3.797 | 2.249 / 14.522 | 19.109 / 2.438 |
| 120 | 2.138 / 1.973 | 2.007 / 31.080 | 2.775 / 18.667 |

The reversal changes the apparent winner. No reliable hardware ranking follows. **Canvas 2D remains the default.** The game's own [debug experiments](../src/debug/experiments.js) are distinct from PixiJS. `262e6f6` introduced [ground mesh draping](../src/render/drapeGl.js) via `debug.gldrape`. `26dc184` introduced [batched sprite quads](../src/render/spriteGl.js) via `debug.glsprites`. Preserve depth interleaving, shadows and Canvas fallback. A successful batch test establishes correctness at that boundary only.

## Scaling work still open

**Verified limits.** Update still visits the enemy list before skipping distant idle AI. [Frame visibility](../src/render/frameEnemies.js) starts with a full pass and shares horizontal filtering across bodies, shadows and pointer targets. A projected high ridge makes a naive world-Y cutoff unsafe. [Stationary index](../src/world/siteIndex.js) uses 512-unit cells, returns source order, keeps its last answer while the view stays within the same cells and rebuilds on length changes. Moving actors and same-length replacements need explicit invalidation or another design.

**Proposed measurement.** Use `debug.fps` and `debug.laps` to isolate startup, simulation, drawing and network cost. Compare identical routes and seeds in a settlement, dense fight, high ridge, wide zoom and split party as relevant. Record revision, hardware, browser, resolution, device scale, zoom, actor count, roles, warm-up and median/p95 frame time. Check visual parity before changing defaults. If scans dominate, prototype moving cells while preserving iteration, bosses, offscreen timers, respawns and replay determinism.

**Longer term.** Pass explicit owners into new code and migrate risky reward paths incrementally. Parallel raid groups would need independent fight state, participants, hazards, rewards and resets. Public persistent play would require a decision on authoritative simulation, validation, durable storage and room routing. The present design supports richer small-party content. Neither larger architecture has been approved.
