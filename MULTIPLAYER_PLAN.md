# RIFTBOUND — Multiplayer Plan

Goal: online co-op for **2–4 friends, all in Europe**, playing in the same world at the same time.
Expected latency: **≤100 ms** between any player and the relay/host.
See `CLAUDE.md` for how the current single-player game is built.

## Key decisions

| Question | Decision | Why |
|---|---|---|
| Mode | Co-op (PvE), 2–4 players | Fits the game; avoids competitive anti-cheat needs |
| Authority | **Split authority.** Each player's own browser decides their own character's movement, dash/Riftstep, and whether *they* got hit. The **host** decides everything else: enemies, bosses, damage to enemies, loot, quests, chests | Dodging telegraphed boss attacks stays fair under lag, and there's no need for prediction/reconciliation. Cheating doesn't matter among friends |
| Who runs the world | One player's browser (the host) runs the world simulation | Reuses the existing JS game logic, no game server to pay for |
| Transport | **Tiny WebSocket relay server** (rooms + message forwarding, ~100 lines of Node). WebRTC can be added later behind the same interface | Works behind every router/firewall, easy to debug, free-tier hosting |
| Progression | Per player: level, HP, energy, skills, talents, gear, bag, coins | Each friend owns their character |
| World | Shared: enemies, bosses, quest state | It's one world |
| Loot | **Instanced**: each enemy drop belongs to one player (only they see and collect it) | No loot fights |
| Ember Shards | **Shared**: one player claiming a shard counts for the whole party | It's a party quest |
| Chests | **Per player**: each player can open every chest once, contents rolled per player | Nobody misses out by being slower |
| Boss fights | **One boss fight at a time per world.** Everyone within ~900 px of the fight when it starts, or who walks in, is a *participant*. The fight resets when no participant is alive and nearby. Starting a second fight elsewhere is refused with a message | Keeps the existing "one encounter at a time" design and makes "who is in the fight" explicit |
| Menus | Shop, talents, bag **no longer pause the game**; only that player stops acting | Can't pause a shared world |
| Death | Player goes "down", can be revived by a teammate within ~15 s, otherwise respawns at spawn alone. A boss fight resets when all its participants are down | Keeps co-op tension, avoids punishing the whole group |
| Boss scaling | Boss HP ×(1 + 0.75 × (participants − 1)) | Standard co-op scaling |
| Host leaves | Session ends for everyone (host migration is a later, optional feature) | Keeps v1 simple |
| Friendly fire | **Off (confirmed)**. Player spells and the blade never hit other players | Co-op |
| Latency target | Design and tune for **≤100 ms**, test with margin up to 150 ms | Everyone is in Europe |

### How split authority works in practice
- **Own player (client-owned):** your browser moves your character immediately, runs collision against the shared map, and sends your position/facing/animation state to the host ~20×/s. When an enemy bullet, warning circle or melee enemy touches *you on your screen*, your browser applies the damage and reports `{hit, source, amount}` to the host.
- **Everything else (host-owned):** the host runs enemy AI and boss logic using the positions players report. It decides damage to enemies, kills, drops and quest progress. A player casting a spell sends `cast` to the host, and the host applies the damage. The caster plays the animation and sound instantly so it feels responsive.
- **Light sanity checks on the host:** clamp reported movement to max speed plus dash, and reject impossible positions (inside walls, teleports). This catches bugs, not cheaters.

## Size of the job

Things in the current code that assume exactly one player:
- ~460 uses of the `player` singleton (enemy AI, every boss mechanic, pickups, HUD, camera)
- 57 `Math.random()` calls, several used to *generate the world* (rocks, trees, chests), so each client would currently build a different map
- ~90 direct DOM lookups and ~50 `toast()` calls inside game logic
- Global pause (`talentsPaused`) and a global death/reset (`respawnPlayer`)
- A variable timestep (sub-steps of ≤25 ms per frame)
- Boss fights check the single `player` (e.g. NULL resets when `player.x < whiteBorder - 60`)

The networking itself is the smaller part. **Most of the work is untangling the simulation from the player singleton and the DOM.** Do that in single-player first, keeping the game playable after every step.

### Rough effort (part-time, one developer)
| Phase | Size |
|---|---|
| 0 Preparation | small (days) |
| 0.5 Network spike | small (~1 day) |
| 1 Deterministic world | small (days) |
| 2 Separate simulation | **large** (weeks) |
| 3 Multiple players offline | **large** (weeks) |
| 4 Networking | medium (1–2 weeks) |
| 5 Lobby & UI | small–medium |
| 6 Deploy & test | small |
| 7 Polish | open-ended |

---

## Phase 0: Preparation

1. `git init` and commit the current file, so every later step can be compared and reverted.
2. Move from one HTML file to a small project:
   ```
   index.html            page + HUD markup
   src/main.js           boot, loop, input wiring
   src/sim/*.js          world simulation (no DOM, no canvas, no audio)
   src/render/*.js       canvas drawing
   src/ui/*.js           HUD, panels, shop, talents
   src/audio.js
   src/net/*.js          (phase 4)
   assets/               moon WebPs, blood voice MP3s (extracted from base64)
   server/relay.js       (phase 0.5 / 4)
   ```
   ES modules don't load from `file://`, so use a dev server (`npx vite` or `npx serve`).
3. Write a **manual regression checklist** (start game, shards → Rift Warden → win, each boss triggers, shop, chest, arena wave 3, death/respawn). Run it at the end of every step.

**Done when:** the game plays exactly as before from the dev server.

> **Status: DONE (2026-12-17).** Changes from the original plan:
> - The code was **not** split into `src/sim`, `src/render`, `src/ui` yet. The game is one closure with hundreds of shared mutable variables (`time`, `dead`, `player`, `cam`…). ES module imports are read-only, so splitting it now would mean rewriting much of it at once. The split happens step by step in Phase 2, as state moves into a `state` object. For now: `index.html`, `styles.css`, `src/game.js` (unchanged code), `public/assets/` (moons + voice lines extracted from base64).
> - Tooling: Vite (`npm run dev` / `build`), plus `npm run smoke`, a headless-Chrome smoke test (`tests/smoke.mjs`). Checklist in `TESTING.md`.
> - The original file is kept at `legacy/riftbound_null_evolution.html` for side-by-side comparison.
> - Tiny fixes: removed a stray visible `\n` text node and a duplicated `x`/`y` key in the Rift Warden object.
> - Verified: game.js has no undeclared variables (ESLint `no-undef`) so strict-mode module loading is safe; the smoke test produced identical results for the original and the split version (same Blood God HP/phase, same player HP).

## Phase 0.5: Network spike (throwaway)

Check early whether the relay setup and lag feel acceptable, before the big refactor.
1. Write the first version of `server/relay.js` (rooms by code, forward messages, optional `?lag=ms` delay).
2. In the game, add a hack: each tab sends its own player position ~20×/s and draws the other tab's player as a ghost, smoothed between updates.
3. Try it with 0 / 50 / 100 ms of simulated lag (plus 150 ms as a margin check), and once from a friend's machine if possible.

**Done when:** you've seen two players walking around together and you know how the lag feels. Then **delete the hack**, keep only the relay.

> **Status: built and tested automatically (2026-12-17). Waiting for a hands-on feel check before the hack is deleted.**
> - `server/relay.js` (keep): rooms with 5-letter codes, first connection is host, `to: all|host|<id>` forwarding, max 4 players, 64 KB messages, 120 msgs/s rate limit, host leaving closes the room, `lag`/`jitter` simulation (order-preserving). Verified: unknown room, full room, targeted messages, flood limiting, host-left.
> - `src/netSpike.js` + 3 lines in `src/game.js` tagged `netSpike` (throwaway): sends own position 20×/s, draws other players as name-tagged ghosts interpolated 100 ms in the past, status box with room code and ping.
> - `tests/spike2tabs.mjs` (throwaway): two headless browsers through the relay. Passed at 0, 50±10, 100±20, 150±30 ms.
> - **Lag parameter meaning:** `lag` is one player's one-way delay to the relay, applied in both directions. Delay *between* two players ≈ both players' lags added together (+ the 100 ms smoothing). A realistic Europe game is `lag=25`–`50` on each tab (≈ 50–100 ms between players).
> - Learned: tabs in the same window can't both run, because the browser pauses the game loop of hidden tabs. Test with two separate windows side by side.
> - Deferred to Phase 4 for the relay: room expiry after 5 minutes (rooms are currently deleted as soon as they're empty; this only matters once reconnect exists).

## Phase 1: Deterministic world

1. Add a seeded RNG (e.g. mulberry32): `createRng(seed)`.
2. All **world generation** (rocks, trees, plants, chests, decor) uses `worldRng` from a single `worldSeed`.
3. Runtime gameplay randomness (loot rolls, AI, boss patterns) uses `simRng`. Only the host will run it.
4. Visual-only randomness (particles, lightning flicker, rain) can stay `Math.random()`. It never affects gameplay.

**Done when:** the same seed always produces an identical map. Check by hashing the obstacle/tree/chest positions, and make that an automated test in Phase 2.

> **Status: DONE (2026-12-17).**
> - `src/rng.js`: mulberry32 `createRng`, `deriveSeed(seed, label)` for independent streams, `seedFromUrl()` (`?seed=12345`, else random).
> - World streams: `rockRng`, `treeRng`, `chestRng` (positions + rarity), terrain texture seed = `deriveSeed(worldSeed,'terrain')`. Separate streams mean adding one rock never moves the trees.
> - `simRng` replaces `Math.random` in all gameplay code: loot rolls and drop positions, Blood God timers/beam direction/eclipse seed, dogmonkey spawns, cow wandering, chest contents, arena spawns and rewards, NULL black-hole seed.
> - 9 visual-only `Math.random` calls remain on purpose: lightning, particles (`burst`), storm bolt flicker, blood arc jitter, screen shake, rain noise buffer.
> - `window.__riftboundDebug` exposes `worldSeed`, `worldHash()`, `counts()`. `npm run test:world` checks same seed → same hash, different seeds → different hashes. (Moves to a Node test in Phase 2.)
> - The Phase 0.5 spike code has been deleted; `game.js` was confirmed identical to Phase 0 before these changes.

## Phase 2: Separate simulation from presentation

Do this in small steps, running the regression checklist after each one.

1. **Gather state:** move all mutable gameplay state into one `state` object: players, enemies, projectiles, enemyShots, pickups, boss/ritual/blood/arena/voidEncounter, shards, chests, time.
2. **Move visual-only state out of the simulation:** screen shake, flashes (`blood.flash`, `ritual.flash`, `voidEncounter.flash`), lightning, particles and damage-number animation become client-side effects triggered by events.
3. **Event queue instead of side effects:** the simulation pushes `{type:'toast', text, playerId?}`, `{type:'sfx', name, x, y}`, `{type:'burst', ...}`, `{type:'damageNumber', ...}`, `{type:'shake', amount}`, `{type:'hud', ...}`. The client consumes them, and later they're sent over the network.
4. **Input → commands:** keyboard/mouse produce per-tick commands:
   `{seq, move, moveTarget, aim, holdAttack, cast:i|null, dash, interact, equip:i, buy:i, talent:[tree,node]}`
5. **Fixed timestep:** run the simulation at a fixed **60 Hz** (was 30 Hz, see status) (accumulator loop). Render every frame and interpolate positions between the last two ticks so motion stays smooth at 60+ fps. Retune anything that relied on the old variable steps (speeds are per-second already, but check timers and collisions of fast dashes/projectiles).
6. **Split own-player code from world code:** player movement, collision, dash/Riftstep and "did something hit me" go in `src/sim/localPlayer.js` (runs on the owning client). Enemies, bosses, projectiles' effects on enemies, loot and quests go in `src/sim/world.js` (runs on the host). In solo, both run in the same tab.
7. **Deterministic hazards:** every enemy bullet, warning mark, ring, beam and black hole is defined by spawn data only (`{id, kind, x, y, vx, vy, spawnTime, params}`). Its position at any time comes from a pure function of that data and the current time. This is what lets Phase 4 send each hazard once.
8. **Automated tests in Node:** now that `world.js` needs no browser, add tests: same seed → same map hash; a scripted bot that runs the sim for 10+ simulated minutes and checks entity arrays stay bounded.

**Done when:** single-player works through input → commands → fixed-step sim → events → render/HUD/audio, and the Node tests pass.

> **Status: DONE (2026-12-17).** Every step was verified against a golden replay (see Testing strategy), so behaviour is unchanged except where noted.
> - **Safety net first:** `?manual` mode + debug controls; `tests/replay.mjs` bot plays ~7 simulated minutes across every system with a fixed seed and fixed steps, fingerprinting the state every 5 s. Proven to catch a 1-point damage change.
> - **Step 1:** 17 scalar variables → `state.*` (scope-aware rewrite, 266 references); shared objects registered in `state`.
> - **Steps 2–3:** `emit()` event queue. `toast`, `gameSfx`, `burst`, voice lines, damage numbers, blood arcs, screen shake, UI refreshes, death/victory/respawn are events applied by the client in `flushEvents()`. All boss bars, phase names, quest panel, ritual counter and stats are **derived from state** in `renderHud()`. Particles, damage-number motion, lightning and toast timeout run in the client's `updateEffects()`.
> - **Step 4:** live input in a client `input` object, copied each tick to `state.input`; handlers call `queueAction()` (cast, attack, dash, interact, moveTo, equip, buy, talent, open/close menus), applied at the top of `update()` before pause checks.
> - **Step 5:** fixed **60 Hz** tick (not 30 Hz): tick rate is independent of the network snapshot rate, the sim is cheap (~400× real time), and 60 Hz keeps today's feel and collision behaviour exactly. Rendering interpolates between the last two ticks (measured: steady 3.8–4.1 px per frame while walking).
> - **Step 6:** `hurtPlayer()` is the single entry point for all player damage; `tickPlayerTimers()` / `updateLocalPlayer()` hold the own-player code. **Deviation:** these are functions inside `game.js`, not separate `localPlayer.js` / `world.js` files. The game is one closure sharing ~100 objects and splitting files now would be a large, risky rewrite with no gameplay benefit; Phase 3 rewrites these functions per player anyway, which is the better moment to split files if still wanted.
> - **Step 7:** `spawnHazard()` tags every bullet, telegraph, black hole, ring, eclipse and beam with `hid` + `born`; table in the code documents that all are pure functions of spawn data + time except Amathis' beam (continuous state).
> - **Step 8:** `npm test` (own Vite server; smoke + world + replay), `npm run test:soak` (5 rounds, ~34 simulated minutes), bounds check on every entity list. **Deviation:** tests run in headless Chrome rather than Node, because the code isn't split into browser-free modules.
> - **Findings for later phases:**
>   - The bag grows without limit by design (584 items after a 34-minute soak); consider stacking or a cap before long co-op sessions.
>   - Aiming still uses screen coordinates + camera (`state.input.aimX/aimY`, `W`, `H`) inside `castSlot` and the held attack. Phase 3 must switch to world-space aim per player.
>   - Pause (Esc) and the title screen write `state.started` from the client; multiplayer needs a different pause model (Phase 3).
>   - Invulnerability frames from one attacker swallow simultaneous hits from others (seen with dogmonkeys + a stalker). Fine solo; worth knowing when balancing co-op.

## Phase 3: Multiple players in one simulation (still offline)

1. `state.players` becomes a map `id → player`, and each player carries their own energy, cooldowns, skills/talents, gear, bag, lootState, inv frames, dash and blade timers.
2. Enemy AI: aggro onto the **nearest player within `aggroRadius`**, or on whoever damaged it. Leash back home when no player is in range.
3. **Boss fight participants:** a single `activeEncounter` object holding `{kind, participants:Set, center}`. Starting a fight (blood altar, NULL altar orbit, arena, shrine, 10th dogmonkey kill) is refused if another fight is active. Participants are players in range at start or who walk in. Replace every single-`player` check (e.g. NULL's `player.x < whiteBorder - 60`, arena "left the ring") with "no participant alive within range".
4. Boss mechanics pick targets among participants (nearest, random, or all). `bloodPredict`, ritual marks, void holes/rings and the black-hole pull must affect **each** participant. Since hits on players are decided client-side, bosses only spawn hazards and each client checks its own player against them.
5. Dogmonkey waves spawn around a random living player outside any boss fight. The 10-kill ritual counter is shared.
6. Cinematics (Blood God summon, N'Zhaloth, NULL) play for all participants. Non-participants just see the boss appear.
7. Remove the global pause. Menus only block that player's commands.
8. Downed/revive/respawn as decided above.
9. Loot: `pickup.ownerId` (instanced). Shards shared, chests per player (`chest.openedBy:Set`).
10. Boss HP scales by participant count when the fight starts.
11. **Testing aid:** a debug "local co-op" mode where a second player is controlled by IJKL or a dummy AI on the same screen.

**Done when:** two players in one tab can finish the main quest and every boss together, and a second player far away can't accidentally break the first player's fight.

> **Status: DONE (2026-12-17).** Verified by `tests/coop-replay.mjs` (part of `npm test`): two bot players beat Amathis, N'Zhaloth, arena waves and the Rift Warden together; player 2 leaving mid-fight to circle NULL's altar neither breaks the fight nor summons NULL. Solo golden replay unchanged throughout.
> - **Context switching:** `player`, `skills`, `gear`, `bag`, `lootState`, `mouseWorld` and the per-player `state` fields (`dead`, `downed`, `moveTarget`, `input`, cooldowns…) point at the *current* player; `asPlayer(slot, fn)` switches. Existing code runs unchanged; multiplayer logic decides *which* player code runs as.
> - **Tick:** per player (actions, death/downed timers, timers, movement, blade); world code runs as the relevant player: nearest living player for cows/enemies/bosses, caster for projectiles/storms, owner for pickups. Area hazards check every living player (`forEachAlive`), rings hit each player once. The world freezes only when everyone is down.
> - **Pause:** menus and Esc pause only in solo. In co-op the world keeps running.
> - **Fights:** `participants(center)` = living players within 900 px; health x(1 + 0.75 per extra participant); cinematics protect all participants; boss rewards go to every participant.
> - **Death:** with a teammate alive you go down for 15 s; a teammate standing next to you for 2 s revives you at 30% HP; otherwise you respawn alone. Last one down = team wipe (world reset, everyone respawns).
> - **Loot:** drops belong to the killer (only they see/collect them); shards shared; chests once per player.
> - **Local co-op test mode:** `?coop=2`..`4` adds computer-controlled allies (follow, fight, revive). Name tags, revive rings, party frames, minimap dots.
> - **Aim:** non-mouse players use world-space aim (`input.aimWorld`); the local mouse keeps screen-space aim.
> - **Not done / for Phase 4 (done there):** event routing per player and split hit authority.

## Phase 4: Networking

### Relay server (`server/relay.js`)
- Node + `ws`. Rooms identified by a 5-letter code. The first connection is the host.
- It forwards messages client → host and host → clients. It knows nothing about the game.
- Limits: max 4 players per room, max message size (~64 KB), rate limit per connection, rooms expire 5 minutes after the last player leaves.
- Optional `?lag=150` setting that delays messages, for testing.

### Transport interface
`connect(roomCode) → {send(msg), onMessage(fn), onPeerJoin, onPeerLeave, close}`
Implementations: `LoopbackTransport` (same tab, for tests and solo), `RelayTransport` (WebSocket), later `WebRtcTransport`.

### Protocol (JSON first, a binary format like msgpack later if needed)
| Message | Direction | Content | Rate |
|---|---|---|---|
| `hello` | client → host | name, color, protocol version | once |
| `welcome` | host → client | playerId, worldSeed, full world state, host clock time | once |
| `playerState` | client → host → others | own position, facing, velocity, animation (walk, swing, dash), HP, downed | ~20/s |
| `action` | client → host | cast(i, aim), interact, equip, buy, talent, revive | on event |
| `selfHit` | client → host | source id, damage taken | on event |
| `snapshot` | host → client | tick, nearby enemies/bosses (position, HP, state), pickups owned by that client, encounter state | ~15/s |
| `spawn` | host → client | hazards & projectiles: `{id, kind, x, y, vx, vy, spawnTime, params}` | once per hazard |
| `despawn` | host → client | ids of hazards/projectiles removed early (e.g. hit an enemy, fight ended) | on event |
| `events` | host → client | toasts, sfx, bursts, damage numbers, shake | with snapshots |
| `ping`/`pong` | both | clock sync & latency display | ~1/s |
| `bye` | either | disconnect | once |

### Host loop
- Runs the world simulation at 60 Hz using everyone's latest reported positions and queued actions.
- Applies `selfHit` reports to its record of that player's HP (for boss targeting, revive, encounter reset).
- **Interest management:** each client only gets enemies within ~1.5 screens of their player, plus everything in a boss fight they're part of.
- Static world (trees, rocks) is never sent, because clients rebuild it from `worldSeed`.
- Hazards and projectiles are sent **once** via `spawn`. Clients simulate them locally from spawn data and a shared clock, so even bullet-heavy boss fights stay cheap.

### Client loop
- **Own player:** fully local (instant movement, dash, collision, getting hit). Sends `playerState` ~20/s.
- **Other players and enemies:** render ~100 ms in the past, interpolating between the two latest updates.
- **Hazards:** simulated locally from `spawn` data, using the clock synced via `ping`/`pong`. Your browser checks your own player against them and sends `selfHit`.
- **Your spells:** play animation/sound immediately. Damage numbers and kills come from the host.

### Rough bandwidth
- Snapshots: ~60 nearby enemies × ~30 bytes × 15/s ≈ 27 KB/s per client in JSON, less with binary.
- Player states: 4 players × ~40 bytes × 20/s, which is negligible.
- Bullets and warnings cost one message each when they appear, not a continuous stream.
- Host upload with 3 guests ≈ 100 KB/s, which is fine for home internet.

**Done when:** two browser tabs on one machine play through a full boss fight together via the relay, and dodging still feels fair at 100 ms simulated lag (and the game is still playable at 150 ms).

> **Status: DONE (2026-12-17)** — pending your hands-on feel test. Verified by `tests/net-test.mjs` (in `npm test`, own relay) at 0 / 50 / 100 / 150 ms: seed hand-off, both see each other move, guest damages enemies, guest-detected bullet hits lower its HP on the host, guest goes down and is revived by the host, bogus jumps refused, leaving cleans up. A networked Blood God fight was checked visually from the guest's screen (cinematic, red world, mirrors, same boss HP on both).
> - **Authority (refined):** guest decides hits from *dodgeable* hazards (bullets, ruptures/marks, beam, eclipse, black holes incl. pull, rings) via the same `tick*` hazard functions the host uses. **Melee contact (enemies, bosses, dogmonkey bites, cows) is decided by the host**: those enemies chase you, so lag doesn't make them unfair, and it saved re-implementing every AI on the guest. The host owns HP; a guest's hit is `{k:'hit',dmg,inv}`.
> - **Guest moves itself** (walk, dash, Riftstep blink); the host applies reported positions (sanity check: jumps >520 px refused and the guest teleported back). Host-forced moves (respawn) use a teleport counter `avatar.tp`.
> - **Protocol as built** (relay payloads): guest→host `join`, `hello{name,seed}`, `state` 20/s (position, anim, hold, aim), `act{a}`, `hit{dmg,inv}`; host→guest `seed`, `welcome{id}`, `full`, `snap` 20/s. One `snap` carries everything: players, the guest's private data (bag/gear/skills only when changed), enemies/cows near the guest as field-level deltas (`DeltaEncoder`), boss and fight objects, hazard spawns (`sp`) and removals (`dp`), owned pickups, storms/novas, and the events visible to that guest.
> - **Seed:** a guest with a different seed reloads once with the host's seed.
> - **Rendering:** others are drawn 100 ms in the past (`Interp`); guest download measured at ~17–19 KB/s.
> - **Known gaps (polish, Phase 7):** a guest's own spell projectiles appear after one round trip (no prediction); a bullet that hit a guest keeps flying on the host's screen; the bag is re-sent whole when it changes (large bags = bursts); relay room expiry not needed while "host leaves = session ends".

## Phase 5: Lobby & UI

1. Title overlay: **Host game** (shows room code) / **Join game** (enter code) / **Solo**. Plus name and color.
2. Other players drawn with name tags and color tint. HUD shows party frames (name + HP + downed state).
3. Ping indicator. Downed/revive prompts. "Another fight is in progress" message.
4. Solo mode = the same code with a `LoopbackTransport` and one player, so there's only one code path.

> **Status: DONE (2026-12-17).** Verified by `tests/lobby-test.mjs` (in `npm test`).
> - Title screen: name + colour (saved in the browser), **Play solo**, **Host a game**, **Join** with a typed code. Host/Join load the page as `?mp=new` / `?mp=CODE` (a guest must know the host's seed before the world is built, so joining is a page load, not an in-page switch).
> - Host card: big room code + **Copy invite link** (`?mp=CODE`). Guest card: the room joined. Enter unlocks once the room exists / the guest has joined; wrong or closed rooms explain themselves.
> - Players never share a colour; coloured ring under each player online; name/colour changes are sent to the host and shown to everyone. Name tags, party frames, ping, downed/revive prompts were already in place from Phases 3–4.
> - Pause screen has **Leave game** online; "another fight is in progress" when trying to start a second boss fight.
> - **Deviation:** no `LoopbackTransport`. Solo simply runs without a network; host and solo share all game code, and only the guest path differs (`guestUpdate`). A loopback would add a layer without removing any code path.

## Phase 6: Deploy & real-world test

1. Static site → GitHub Pages / Netlify / Cloudflare Pages (HTTPS).
2. Relay → Fly.io / Render / Railway free tier, using `wss://`. Host it in a central EU region (e.g. Frankfurt or Amsterdam). Expect roughly 20–60 ms from most of Europe.
3. Play a session with friends in other countries. Record ping, how other players' movement looks, and any fight that feels unfair.

> **Status: DEPLOYED (2026-12-17)**, real-world session with friends still to do.
> - Game: GitHub Pages, https://maje-software.github.io/riftbound/ — built and published by `.github/workflows/deploy-pages.yml` on every push to `main`, only after `npm test` passes on GitHub's Linux runners (verified: all 6 suites pass there, golden replays included). Pull requests run the tests too (`tests.yml`).
> - Relay: Fly.io app `riftbound-relay`, Frankfurt, exactly one machine (rooms live in memory), sleeps when idle. `wss://riftbound-relay.fly.dev`; health page at https://riftbound-relay.fly.dev/. `ALLOWED_ORIGINS` = the Pages site + localhost.
> - Verified against the live relay from a local game: network and lobby tests pass; real ping from Denmark ~30 ms.
> - Setup and redeploy steps: `DEPLOY.md`. Collaborators: Settings → Collaborators; README explains the branch + pull request workflow.

## Phase 7: Polish & hardening (as needed)

- Reconnect after a brief drop (rejoin with the same playerId within 30 s).
- Binary snapshots and delta compression if bandwidth matters.
- Optional: WebRTC transport (no relay traffic), host migration, persistence of characters (localStorage export/import).

---

## Testing strategy

- Every step ends with the manual regression checklist in solo mode.
- From Phase 2: `npm test` (smoke, same seed → same map, golden replay) and `npm run test:soak` (long bot run, entity lists stay bounded). Re-record the golden (`npm run test:replay -- --record`) only when behaviour is *meant* to change.
- From Phase 3: local co-op debug mode.
- From Phase 4: two tabs + relay with `lag` and simulated jitter. A bot client that sends random inputs for soak testing (watch for desyncs, stuck fights, memory growth).

## Open questions for later

- Does the Rift Warden victory end the session for everyone, or let the party keep playing? (Recommend: show the victory, keep the world running.)
- Should players who are far away be able to teleport to the party (e.g. at the shrine)? Useful in a 9600 × 4800 world.
- Max party size: 4 is a safe default for host upload and boss tuning.
