# RIFTBOUND — The Last Ember (game context for AI assistants)

Browser action-RPG, being converted to online co-op. The plan and progress live in `MULTIPLAYER_PLAN.md`.

## Running

```
npm install
npm run dev      # Vite dev server at http://localhost:5173/
npm test         # ALL tests (starts its own server): smoke, same seed → same map, golden replay
npm run test:soak # ~34 simulated minutes, checks entity lists stay bounded (needs npm run dev)
npm run test:coop # two-player replay (needs npm run dev); also part of npm test
npm run test:net  # host + guest in two browsers via the relay (needs npm run dev + npm run relay); part of npm test
npm run test:lobby # host and join through the title-screen lobby; part of npm test
npm run build    # production build into dist/
npm run relay    # multiplayer relay server on ws://localhost:8787 (server/relay.js)
npm run dev:lan  # dev server reachable from other devices on the local network
```
Add `?seed=12345` to the URL to get a specific map, `?coop=2` (up to 4) for computer-controlled allies. Online play: `npm run relay`, then use **Host a game** / **Join** on the title screen (URLs `?mp=new` / `?mp=CODE`; `&lag=50` simulates lag). ES modules don't load from `file://`, so always use the dev server. Testing: see `TESTING.md`.

## Read this first: file layout & gotchas

| Path | What |
|---|---|
| `index.html` | Page, HUD and panel markup |
| `styles.css` | All styles |
| `src/game.js` | **The whole game** (~1750 lines), one IIFE loaded as an ES module. Only `window.__riftboundDebug` (test hook) is global |
| `public/assets/` | `moon-pale.webp`, `moon-red.webp` (Blood God cinematic), `blood-voice-0..7.mp3` (Amathis voice lines, loaded with `fetch`) |
| `src/rng.js` | Seeded RNG. `worldSeed` (URL `?seed=N` or random) drives map generation; `simRng` drives gameplay randomness; `Math.random` only for visual effects |
| `tests/smoke.mjs` | Automated smoke test (real UI: start, move, spells, panels, shop, Blood God) |
| `tests/world-determinism.mjs` | Same seed → same map |
| `tests/replay.mjs`, `tests/golden/replay.json` | **Golden replay**: scripted bot, fixed seed and steps, state fingerprint every 5 s. Must match after any refactor |
| `tests/run-all.mjs` | `npm test` runner |
| `src/net/transport.js`, `src/net/sync.js` | Relay client; delta encoder + position interpolation |
| `server/relay.js` | WebSocket relay: rooms + message forwarding, lag simulation. Protocol documented at the top of the file |
| `legacy/riftbound_null_evolution.html` | The original single-file version (base64 assets inline). **Reference only, don't edit** |

- `src/game.js` is **dense / semi-minified**: many functions are a single very long line. Use grep for function names, then read with a column cut (e.g. `cut -c1-400`).
- Line numbers mentioned below refer to the legacy file; in `src/game.js` subtract ~193.
- **Coordinate shifting**: original entities are defined at their old coordinates, then *moved* in place: `+WEST_EXPANSION (1500)` on x and `+NORTH_EXPANSION (1200)` on y (lines ~393–434). Anything added *after* those loops (demons, merchant, arena, chests, void altar, Pale Exile) uses final world coordinates. Watch which side of the shift loops you add things on.
- No save/persistence (no localStorage). Victory screen offers `location.reload()`.
- Known oddities: the Storm skill is labelled "Storm Chain" and its talent labels say "Chain hits/range" but it is actually a 5 s lightning *zone* at the cursor (talent[1] = tick damage, talent[2] = radius). Level-up toast still says "EMBER BOLTS" from an earlier projectile design.

## Architecture rules (Phase 2) — follow these when changing the game

The code is split into **simulation** (game logic, will run on the multiplayer host) and **client presentation**
(DOM, canvas, audio, effects). The rules that keep that split intact:

- **State:** gameplay scalars live in `state.*` (`state.time`, `state.dead`, `state.moveTarget`…). Shared objects (`player`, `enemies`, `blood`…) are also registered in `state`; mutate them in place, never reassign.
- **Simulation never touches DOM, audio, particles or screen shake directly.** Use the emitters: `toast()`, `gameSfx()`, `burst()`, `playBloodVoice()`, `bloodScreech()`, `addDamageNumber()`, `spawnBloodArc()`, `setShake()` / `shakeAtLeast()`, `uiChanged('bag'|'gear'|'skills'|'shop'|…)`, or `emit({type:…})`. The client applies events in `flushEvents()` → `applyEvent()`. Real implementations: `showToast`, `playSfx`, `spawnBurst`, `playBloodVoiceNow`.
- **HUD is derived from state** in `renderHud()` (~10×/s): boss bars, phase names, quest panel, ritual counter, stats, hints. Don't write HUD text from game logic.
- **Input:** handlers update the client `input` object (held keys, holdAttack, aim) or call `queueAction({type:…})`. Actions are applied at the top of `update()` via `applyAction()`. The simulation reads `state.input` (a per-tick copy). `clearControls()` is simulation-side and emits `clearInput`.
- **Damage to the player:** always `hurtPlayer(dmg, inv, shake, label, sfx, shakeMode)`.
- **Anything that can hit a player** (bullets, telegraphs, rings…): create it with `spawnHazard({...})`. See the table above that function.
- **Randomness:** gameplay uses `simRng()`, map generation uses the seeded world streams, `Math.random` only for visuals.
- **Timing:** `update()` always runs with `TICK` = 1/60 s (fixed timestep in `loop()`); drawing goes through `drawInterpolated()`.
- **Players (Phase 3):** `slots` holds every player; `localSlot` is the one at this screen. `player`/`skills`/`gear`/`bag`/`lootState`/`mouseWorld` and per-player `state` fields (`dead`, `downed`, `moveTarget`, `input`, `skillCooldowns`…) always mean the **current** player. Run code as someone else with `asPlayer(slot, fn)`. Pick who: `nearestAlive(o)`, `alivePlayers()`, `forEachAlive(fn)` (area hazards), `participants(center)` / `forEachParticipant` (boss fights, rewards), `ownerOf(o)` (things with a `pid`). Never assume there is only one player.
- **Ownership:** things created by a player carry `pid:curSlot.id` (projectiles, storms, pickups, dogmonkeys). Solo-only behaviour (pausing) checks `slots.length===1`.
- **Networking (Phase 4):** `NET.role` is `'solo'`, `'host'` (`?mp=new`) or `'guest'` (`?mp=CODE`). Network players have `slot.remote=true` on the host; on a guest every other player is `remote`. Host-only world code is fine as is: `update()` sends guests to `guestUpdate()`. New hazards must go through `spawnHazard` (so they are sent once) and check `hittablePlayers()`/`forEachHittable`. New fight objects/fields replicate automatically via the snapshot deltas; references to enemies inside fight objects are encoded as `{$e:eid}`. Anything that moves a network player on the host must bump `avatar.tp`. Code: "Networking" section in `game.js`, `src/net/transport.js`, `src/net/sync.js`.
- **After any change run `npm test`.** If the golden replay fails, the error lists the first differing fields. Re-record (`npm run test:replay -- --record`) **only** when the behaviour change is intended.

## Rendering & engine

- Canvas 2D (`#game`, `alpha:false`) plus a DOM/CSS HUD overlaid (`#hud`, `pointer-events:none` except buttons).
- Main loop `loop()` (end of file): fixed 60 Hz ticks (`update(TICK)` + `flushEvents()`, max 6 per frame), then `updateEffects()`, `renderHud()`, `drawInterpolated(alpha)`. `?manual` disables the loop for tests.
- **Adaptive quality**: DPR is capped at 1 and by pixel budget (~1.05 MP); if average frame time > 20.5 ms over 1.6 s, `renderQuality` drops in 0.14 steps (min 0.56). HUD stays full resolution.
- Camera centres on player, clamped to world. Screen shake via `shake`.
- **All art is procedural**: terrain noise baked to offscreen canvases (`terrainCanvas`, `createGround`, `bakeGroundDetails`), tree sprite atlases with colour-cycling palettes, monuments, creatures drawn with paths/gradients. Expensive art is cached in sprites (`voidHoleSprite`, `voidBody`, `arenaFog`, `bloodSprite`…). Only exceptions: the two moon WebPs and the voice MP3s.
- Perf conventions: particle caps (`burst` limits to 180), enemy shot caps, mark/hole caps, view culling via `inView`, HUD DOM updated at most every 0.1 s (`nextHudAt`), skill HUD every 65 ms.
- Ambient: periodic lightning flashes + thunder, rain noise, drifting fog/ash per region.

## Audio

- Web Audio, created on first start (`initAudio`). Buses: master → music / fx / rain.
- Music and SFX are **synthesized** (`tone`, `noise`, `gameSfx(name)`); music intensifies during boss encounters. Voice cap of 40.
- `M` / `#soundToggle` mutes. Blood God voice lines are fetched from `public/assets/blood-voice-*.mp3` when audio starts.

## Controls

Right-click: move to point · WASD/arrows: move · Hold left-click: basic cast (Ember Slash) at cursor ·
`1–5`: instant cast toward cursor · `Space`: dash (12 energy, i-frames; also skips Blood God intro) ·
`E`: interact · `C`: character/equipment · `B`: bag · `T`: talents (pauses) · `M`: audio · `Esc`: close.
Mobile layout (<700 px) shows a D-pad + ATTACK/DASH buttons.

## Player & progression

- `player`: 100 HP, energy ("Ember Charge", 0–100, regen 13/s, +20% after Verdant Mend), walk 220 px/s, dash 762 px/s for 0.17 s.
- Character level: XP from pickups/kills; each level +8 max HP, +4 `shotDamage`, full energy.
- **Weapon**: "Azure Hellfrost" katana. Blade has *contact damage* independent of casting (`updateBladeContact`, every 0.5 s), damage split across targets with +20% total per extra target.
- **Five skills** (`skills[]`), each with its own XP/level from use; each mastery level gives 1 talent point in that tree; each tree has 3 talents × 3 ranks:
  1. Ember Slash — crescent projectile (also the basic attack)
  2. Frost Nova — PBAoE damage + slow
  3. Storm — 5 s lightning zone at cursor, ticks 1/s
  4. Verdant Mend — heal + energy regen buff
  5. Riftstep — short blink with i-frames
- Stats: vitality, attack, defense, haste, crit (`baseStats` + `gear`). Only `attack` and `vitality` currently drive gameplay (via `player.shotDamage`/`player.max`).
- Inventory: 6 gear slots (head, chest, hands, legs, mainhand, offhand). Bag is an unlimited list of **unique, non-stacking items** with IDs; every loot pickup becomes its own bag item. Equippable relics have rarity Common/Rare/Epic/Legendary (stat ×1 / 1.5 / 2.1 / 3) and are equipped by clicking them in the bag.
- Currencies tracked in `lootState`: Ashen Coins, Demon Bones, Beast Hides, Frostbound Crystals.
- Death: 2.4 s death sequence, then respawn at start with 3 s invulnerability; all active encounters reset.

## World (9600 × 4800) — regions roughly by x / y

| Area | Where | Notes |
|---|---|---|
| Western Plains | x < 1500 | Added expansion; cows, prairie prowlers, decorative plants |
| The Hollow (original map) | x 1500–6300 | Spawn (~1780, 2010), shrine, 3 Ember Shards, rocks, trees, stalkers/brutes/archers/boneguards, rare respawning elites |
| Emberfall city & Ashen Keep | inside the Hollow | Houses/halls; Keep has solid curtain walls + gate; 4 flavour NPCs (Captain Elira, Quartermaster Bram, Scribe Oren, Mira) |
| Frontier camps / landmarks | inside the Hollow | Blackstone Camp, Cinderwatch Ruins, Shattered Causeway, etc. (labels) |
| Crimson-Frost Abyss | y < 1200 (north band) | Demon realm; `demon` / `demonArcher` mobs, better loot |
| Shadow Wastes | x 6300–7800 (`shadowBorder`) | Purple fog; "Black Death" endless arena at (7100, 2550) |
| The Pale Exile | x > 7800 (`whiteBorder`) | White ash; black altar at (8660, 2520) summons NULL |

39 randomly placed chests (rarity rolled 59/28/11/2%), plus one guaranteed starter chest near the merchant.

## Enemies & AI

- Shared state machine on `en.ai`: `idle` → `combat` (within `aggroRadius`, or when damaged) → `return` (beyond `leashDistance`) → `idle`. Ranged kinds kite to ~72–108% of range. Patrol paths supported (`cityPatrol`).
- Normal mobs respawn at home after `respawnDelay` (9 s; rares 45 s; demons 14 s). Loot rolled from per-kind weighted `mobLootTables`.
- **Cows** are neutral, wander, respond to `E` ("MOO!"), fight back only if attacked.
- **Possessed Dogmonkeys**: waves of 3 (max 6 alive) spawn around the player every 26 s (first at 12 s) until the ritual boss is defeated. Very fast (2× player speed), bite after a windup.

## Main quest & encounters (all mutually exclusive; most block each other while active)

1. **Main quest** — collect 3 Ember Shards (`E`), return to the shrine → **The Rift Warden** (180 HP, chases + shoots). Killing it, then interacting with the shrine (or killing it with the blade) → victory screen.
2. **N'Zhaloth, The God Beneath** (`ritual`) — slaying 10 Dogmonkeys triggers a summon. 3 phases (65% / 30%): telegraphed ground ruptures and radial bullet rings. One-time; on defeat dogmonkey waves stop. Retries 25 s after a player death.
3. **Blood God Amathis** (`blood`) — step on the blood altar next to spawn. Cinematic summon (HUD hidden, voice lines, skippable with Space). The world turns crimson (`worldBloodAmount`, blood-tinted texture & trees). 4 phases (75/45/20%): spawns Blood Mirror clones (killing one costs Amathis 3% max HP), ground marks, volleys, sweeping beams, "Blood Eclipse" ring special; phase 4 = True Form. Drops the **Hemorrhage Scepter** (`bloodWeapon`: +8 damage, crimson chain-lightning arcs).
4. **The Black Death arena** — `E` at the arena centre in the Shadow Wastes. Endless waves (count `3+2w`, cap 24; HP scales per wave) of Grave Hounds, Veil Weavers (ranged), Hollow Reapers, Obsidian Colossus every 5th wave. Leaving the ring abandons; best wave tracked.
5. **NULL, The Thing Between Worlds** (`voidEncounter`) — in the Pale Exile, **walk a full circle** around the black altar (radius 105–235) to summon. HP/damage scale off the player's real progression (`voidProfile`, min 10,000 HP) and grow 12% per previous victory ("evolution"). Mechanics: pulling black holes that collapse, expanding rings with gaps. Leaving the zone resets it. Re-summonable after a 12 s recovery; big rewards.

## Merchant

**Vesper, the relic trader** (just SW of spawn, "The Ashen Exchange"). Opening the shop pauses the game and is refused during encounters. Sells Rare/Epic/Legendary relics and talent points for coins + materials (`offers`, `pay`, which also removes the matching loot items from the bag).

## Design intent / style

- Dark-fantasy, moody palette: navy UI panels, gold (`--gold #ffd477`) and cyan (`--cyan #68e7e1`) accents; each boss has its own colour identity (N'Zhaloth magenta/purple, Amathis crimson, NULL monochrome violet/white, arena shadow purple).
- Diablo/ARPG-inspired controls (right-click move, hotbar spells, loot drops, rarity colours) with a cozy-to-cosmic-horror tone shift from cows and plains to optional god fights.
- Everything self-contained and original: procedural art and synthesized sound; the code avoids external assets.
- Additions have been layered on as "expansions" without rewriting earlier code (west/north map expansion, shadow/pale lands, merchant, chests). New features generally follow the pattern: a state object (`{state:'hidden'|'summoning'|'fighting'|'defeated'…}`), `updateX(dt)` called from `update`, `drawX()` called from `draw`, a dedicated HUD bar in the DOM, guards against running concurrently with other encounters, and cleanup in `respawnPlayer()`.
- Comments in the code express intent such as "no infinite entity accumulation", "combat art is deliberately inexpensive", and "never overwrites the original Rift Warden". Keep to these when extending it.
