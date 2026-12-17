# RIFTBOUND — Verdant Covenant (Multiplayer)

A dark-fantasy action RPG that runs in the browser. Explore the Hollow, reclaim the Ember Shards and fight
optional god bosses, alone or **online with up to 4 players total**.

**Play:** https://maje-software.github.io/riftbound/ *(once deployed, see [DEPLOY.md](DEPLOY.md))*

Controls: right click / WASD move · hold left click attack · 1–5 spells · Space dash · E interact ·
C character · B bag · T talents · M sound · Esc pause.
G atlas · Q journal · F forge near attuned waypoint · O settings.

See [VERDANT_COVENANT_NOTES.md](VERDANT_COVENANT_NOTES.md) for the new origins and dungeon. See [DEEP_WILDS_NOTES.md](DEEP_WILDS_NOTES.md) for this update, save compatibility and validation limits. Both host and guests must run the same revision. See [PORT_NOTES.md](PORT_NOTES.md) for the earlier multiplayer port.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22+ and Google Chrome (for the tests).

```
npm install
npm run dev       # the game at http://localhost:5173/
npm run relay     # only for online play on your machine (multiplayer server at ws://localhost:8787)
```

Online play locally: start both, open the game in two windows, **Host a game** in one and **Join** with the
code in the other. Add `?lag=50` to the address before hosting/joining to feel ~100 ms of lag.
`?coop=2` adds computer-controlled allies for quick co-op testing.

## Working on the game together

1. **Make a branch** for your change: `git switch -c my-change`.
2. **Run all tests before pushing:** `npm test` (about a minute; starts its own servers).
3. **Push the branch and open a pull request.** GitHub runs the tests again and shows ✓ or ✗.
4. Merging to `main` publishes the game automatically, but only if all tests pass.

### The tests, and the one rule that matters

`npm test` runs eight suites (details in [TESTING.md](TESTING.md)). The important one is the **golden
replay**: a bot plays several minutes of the game with a fixed map and fixed timing, and the game state must
match a recording exactly. It catches accidental gameplay changes in code that "should only be a refactor".

- If it fails, it prints the first fields that differ. Either you changed behaviour by accident (fix it), or
  on purpose (balance change, new mechanic): then re-record with `npm run test:replay -- --record` and
  `npm run test:coop -- --record`, and say so in your commit message.

### Where things are

| | |
|---|---|
| `src/game.js` | The game (one big file; search for the section headers) |
| `src/net/` | Online play: relay connection, sync helpers, joining |
| `server/relay.js` | The multiplayer relay server (deployed to Fly.io by the repo owner) |
| `tests/` | All tests (`npm test` runs them) |
| `CLAUDE.md` | Architecture rules: read before changing game logic (e.g. never touch the DOM from game logic; damage goes through `hurtPlayer`; hazards through `spawnHazard`) |
| `MULTIPLAYER_PLAN.md` | How multiplayer was built, decisions and known gaps |
| `legacy/` | The original single-file version, for reference only |
