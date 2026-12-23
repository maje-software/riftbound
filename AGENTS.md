# Working on Riftbound

Start with [DEVELOPMENT_CONTEXT.md](DEVELOPMENT_CONTEXT.md) and follow only the links relevant to the task. Check for newer work from the other developer. When a material decision, measurement or open issue changes, update the relevant shared note within the authorised scope. Record evidence and status, retire stale claims and keep the index brief. Never publish private chat details or credentials.

See [README.md](README.md) for setup and [TESTING.md](TESTING.md) for focused checks. Source paths below are relative to `src/`. Generate the module index with `npm run test:structure -- --list`.

## Architecture

- Preserve pending work, save compatibility and multiplayer behaviour. A push to `main` triggers deployment. Publish only when authorised.
- Give each source module a one-line purpose comment. Keep files within 900 lines. Follow `.prettierrc.json` on edited code and avoid unrelated formatting.
- `main.js` calls setup functions in dependency order. Resolve the host or saved seed before generation. Defer reads across circular imports until setup.
- `core/loop.js` advances `core/update.js` at 60 Hz. Route input through `core/actions.js`. Simulation emits through `core/events.js` and presentation consumes events in `ui/applyEvents.js`. Keep DOM, drawing, audio and storage out of gameplay logic.

## Players and encounters

- `player`, `gear`, `bag`, `skills`, `lootState` and parts of `state` refer to the **current slot**. Use synchronous `asPlayer(slot, fn)` from `core/state.js`. Carry `pid: curSlot.id` on owned effects and rewards. Resolve owners and living participants through `core/party.js` in the correct instance. Preserve shared allegiance and no friendly fire.
- Solo and host own simulation, melee, loot and HP. A guest predicts movement and reports dodgeable hits. Use `hurtPlayer()`. Register hazards with `spawnHazard()` and `HAZARD_LISTS` in `net/replication.js`. Tick on host and guest with `forEachHittable()` for local targets.
- Register fights in `encounters/fights.js` and their drawing in `render/encounterArt.js` under the same ID. Align warnings with hit geometry. Check wipe cleanup, late joins and rewards. Kill XP uses `killXp()`.
- Quest definitions live in `quests/book/`, people in `quests/cast/` and shops in `items/vendors.js`. Consult [STORY.md](STORY.md) for dialogue. Preserve wordless dialogue sounds.

## World and rendering

- Use named streams in `core/seed.js` for generation and `simRng()` for gameplay. Keep cosmetic randomness separate. Preserve seeded call order and stable IDs.
- Use `pocketAt()` and `chartAt()` for separate spaces. Keep world coordinates distinct from pixels. Use `world/elevation.js` for support, `combat/altitude.js` for combat and `core/projection.js` for display. Distinguish decks from ground. Run `node scripts/ridge-profiles.mjs` after changing ridge sheets or cuts.
- Restore simulation fields after interpolation even on draw failures. Cull offscreen work. Use `stillCanvas()` or `liveCanvas()` from `render/canvas.js` to manage canvas limits. Prefer cached art, `render/dashes.js` and `render/gradients.js` over costly per-frame strokes, gradients and blurred shadows.

## Networking and persistence

- Review both `net/host.js` and `net/guest.js`. Preserve numbered deltas, acknowledgements and full resync. Mark private inventory changes dirty. Use deletion tracking only on complete records. Increment `avatar.tp` on host teleports.
- Bump `worldRevision()` in `net/joinSeed.js` for incompatible map or protocol changes. Keep reconnect seats separate from persistent visitor identity.
- `save/archive.js` validates version 1 records. Share hero migrations in `save/hero.js`. Check both `save/campaign.js` and `save/visitors.js`. Preserve explicit empty slots, historical IDs, recovery and stale-write checks. World chest claims belong to the host.

## Verification

During rapid development, skip routine test runs. Run tests only when requested or when a concrete risk warrants one, such as possible save loss or incorrect multiplayer rewards. Choose the smallest relevant check and explain why it is needed. Reserve the full suite for explicit requests or changes that genuinely need broad coverage.

Verify links for docs and inspect affected states for visuals. When testing multiplayer, exercise the affected roles. Investigate replay differences before refreshing expectations. Report failures and skipped checks.
