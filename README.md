# Riftbound · The Last Ember · Frostfall

A browser action RPG for one to four players. Take a side in the war between Dawnhold and Veilspire, hunt world bosses, explore the sky and caves or enter the endless Black Death arena.

## Play the packaged build

The release ZIP contains the game, the source and an offline solo edition. See [START-HERE.txt](START-HERE.txt) for the controls and how to bring friends into a room.

- **Solo**. Open `Riftbound-Quickplay.html` in a desktop browser.
- **Co-op on a private network**. On the host computer, install Node.js 22.12 or newer and run `Play-Riftbound.cmd` on Windows or `node play.cjs` from the extracted directory. The prebuilt server includes its runtime libraries. Open [the local game](http://localhost:5173/) and select **Host game**. Friends visit the LAN address shown in the terminal and enter your five-letter code.
- **Internet co-op**. Use the original [deployment instructions](DEPLOY.md) to connect your web build to a shared relay. Everyone must use revision `winter-6`. The packed server is designed for trusted local networks.

## Frostfall

Talk to Nels Reed next to the starting stone. Follow the missing passenger lists west into Saltwind Strand and the Drowned Belfry. See [FROSTFALL.md](FROSTFALL.md) for the three new quests, the bear encounter changes, weapon recipes and talent branches.

- **Q** opens the quest log. **M** (or **G**) opens the map with tracked objectives, hunting grounds, the new coast and mountain passes.
- **X** uses the equipped weapon’s special attack. **F** offers four recipes near an attuned waypoint. **T** opens your talents: three spec trees per class and one point per level.
- **Esc** opens the compact in-game menu. **O** opens options, including save export and import.
- The solo and co-op replay recordings were regenerated for the new terrain, enemy placement and combat progression. The Frostfall browser test runs an online pair through talent selection, weapon use and the Drowned Belfry.

## The Last Ember

- Six classes: Warrior, Necromancer, Mage, Shadowstalker, the Lightwarden (a holy knight who heals the party) and the Ranger (bow and a wolf). They have animated articulated characters with armour, weapon poses and class portraits, and thirty icons distinguish the abilities. Your equipment screen uses the same animated model as the world. The portraits and icons of the two new classes are painted by `scripts/bake-class-art.mjs`.
- Painted foliage, stonework, settlements and magical sites replace much of the original scenery. Eight minutes span a day and night. Switch off the cycle, lightning or camera shake under **O**.
- Auto resolution adapts to frame rate. High supports up to 8.4 million backing pixels. The game generates the detailed terrain in a background worker while you play on a lighter version of the same landscape. Browsers that restrict workers keep the lighter terrain.
- Use the mouse wheel to change viewing distance, R for a potion, B to search your bag, and the campaign buttons to find the two faction leaders. Party frames show distance, direction, and revival progress.
- The Black Death arena now offers a personal choice after each cleared wave. The host checks offers, ranks and duplicate selections. The rewards leave your long-term campaign progression unchanged. See **H → Arena**.
- Existing version 1 saves retain their original format. Use **O → Export Save** before moving a save or starting a new campaign. Online guests can reconnect to a running room. The host owns the persistent campaign.

## Build from source

Use Node.js 22.12 or newer, npm and Chrome or Chromium for the browser tests. Run these from the project directory.

```sh
npm ci
npm run release
npm test
```

The release step builds `dist/`, bundles the local server in `play.cjs` and generates `Riftbound-Quickplay.html`. Run it again after editing source. Use `npm run dev` and `npm run relay` in separate terminals for development. The regular `npm run build` and hosting workflow still build only the web client. Add `?coop=2` on the local development URL to test with an AI companion.

The new art is bundled locally under `public/art/`. This build uses Cinzel and Barlow Condensed. Their font licences are in the same directory. The generated server includes the ws licence. Earlier design notes are in [VERDANT_COVENANT_NOTES.md](VERDANT_COVENANT_NOTES.md), [DEEP_WILDS_NOTES.md](DEEP_WILDS_NOTES.md) and [PORT_NOTES.md](PORT_NOTES.md).

## Working on the game together

1. **Make a branch** for your change: `git switch -c my-change`.
2. **Run all tests before pushing:** `npm test` (starts its own servers).
3. **Push the branch and open a pull request.** GitHub runs the tests again and shows ✓ or ✗.
4. Merging to `main` publishes the game automatically, but only if all tests pass.

### The tests, and the one rule that matters

`npm test` runs all suites (details in [TESTING.md](TESTING.md)). The important one is the **golden
replay**: a bot plays several minutes of the game with a fixed map and fixed timing, and the game state must
match a recording exactly. It catches accidental gameplay changes in code that "should only be a refactor".

- If it fails, it prints the first fields that differ. Either you changed behaviour by accident (fix it), or
  on purpose (balance change, new mechanic): then re-record with `npm run test:replay -- --record` and
  `npm run test:coop -- --record`, and say so in your commit message.

### Where things are

| | |
|---|---|
| `src/` | The game, in small modules. `AGENTS.md` says which file does what |
| `src/net/` | Online play: relay connection, sync helpers, joining |
| `server/relay.js` | The multiplayer relay server (deployed to Fly.io by the repo owner) |
| `tests/` | All tests (`npm test` runs them) |
| `AGENTS.md` | Start here (people and AI agents): where to change what, the rules, which tests to run |
| `MULTIPLAYER_PLAN.md` | How multiplayer was built, decisions and known gaps |
| `legacy/` | The original single-file version, for reference only |
- **Emberwatch** is the starting area: a fortified camp around the clearing where you wake, with cottages, a campfire and Warden Hale. Her three tasks (levels 1–3) teach the basics and send you along the road to Hearthmere, where Envoy Sorrel explains the war before you choose a side.
- The continent has its own shape: the Frostbite Fjord and the Sporewater bite in from the north, the Gulf of Ash and the Meridian Bight from the south, with capes between them.
