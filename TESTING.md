# Testing

## Ember release coverage

The full suite includes `tests/ember.mjs`. It connects two independent browsers, uses a guest potion, checks a personal draft on each client and rejects duplicate, stale and unoffered choices. It checks that retreat clears the active build. Run `npm test -- "arena boons"` to isolate it.

For release testing, use `npm run release`, copy just `dist/` and `play.cjs` to an empty folder and run `node play.cjs` there. In the project directory run `node tests/lobby-test.mjs http://127.0.0.1:5173/` and `node tests/ember.mjs http://127.0.0.1:5173/`. Open the standalone HTML from disk and check Continue after a save. The test harness normally uses reduced terrain resolution for speed. Check the full terrain in a regular browser as well.



## Automated tests (run after every change)

```
npm test               # starts its own dev server and relay; runs all suites below side by side (under a minute)
npm test -- dungeon    # only the suites whose name contains "dungeon"
TEST_JOBS=1 npm test   # one at a time, if a run looks unreliable
npm run test:soak      # ~34 simulated minutes; needs `npm run dev` running
```

| Suite | What it checks |
|---|---|
| Smoke (`tests/smoke.mjs`) | Real UI in headless Chrome: start, movement, all 5 spells, basic attack, dash, talents/character/bag panels, shop open/close, Blood God summon + fight start. Fails on any page error, console error, failed request or failed check |
| World (`tests/world-determinism.mjs`) | Same seed → identical map; different seeds → different maps |
| Co-op replay (`tests/coop-replay.mjs`) | Two bot players beat Amathis, N'Zhaloth and arena waves together; a far-away player must not break a fight; checks health scaling, both players' progression, damage, loot and list limits; fingerprint vs `tests/golden/replay-coop.json` |
| Reconnect (`tests/reconnect.mjs`) | Four players, each behind a proxy that can hang, cut or silently kill its line (own relay). Every guest must keep moving on the host after the host's line hangs 1.5 s and 4 s while it teleports everybody, after a guest's line hangs 6 s, is cut (it must say so and come back by itself as the same player), or dies and the page is reloaded (same player, same progress), and after the host's line is cut (the room waits for it) |
| Network (`tests/net-test.mjs`) | Host and guest in two browsers through the relay with simulated lag: seed hand-off, movement both ways, guest damages enemies, guest-detected bullet hit lowers HP on the host, bogus jumps refused, downed + revived over the network, leaving. `--lag 50 --jitter 10` for 100 ms between players |
| Lobby (`tests/lobby-test.mjs`) | Host and guest through the title screen: name, colour, Host, a bad code hint, Join with a typed code; both see the right names and different colours; typing doesn't trigger game keys |
| Structure (`tests/structure.mjs`) | `AGENTS.md` lists every module, files stay under 900 lines, game logic does not touch the page |
| Deep Wilds (`tests/deep-wilds.mjs`) | World size, number of discoveries, waypoints, quests and chests; a guarded cache pays out once |
| Covenant (`tests/covenant.mjs`) | All four classes chosen in the lobby and their attacks; what makes each class unique (stun, banner, skeletons, shield, stealth, poison); weather per biome; every kill gives XP; the dungeon entrance is identical in every world; chests locked until their guards die; level-25 dungeon gate; a bot clears all three wings and gets the rewards; save and reload through the settings panel; host and guest enter the dungeon and clear the first wing through the relay |
| Armored Matriarch (`tests/matriarch.mjs`) | Each attack and how to avoid it, the cubs (slip, burrow, hide, charge), damage dealt/taken per dead cub (100/140/175 %, 100/130/160 %), waves with gaps, reward, reset; online: the guest sees and is hit by the same attacks |
| Golden replay (`tests/replay.mjs`) | A scripted bot plays ~7 simulated minutes (spawn area, getting hit, Blood God, ritual + N'Zhaloth, arena, NULL, chests, shop) with seed 12345 and fixed 1/60 s steps. The state is fingerprinted every 5 s and must match `tests/golden/replay.json`. Also fails if any entity list grows past its limit |

When the replay fails it prints the first checkpoint that differs and the first differing fields (compared with the previous run).
Re-record with `npm run test:replay -- --record` **only** when a behaviour change is intended, and say so in the commit.
Set `SHOTS_DIR=shots` for smoke-test screenshots, and `CHROME_PATH` if Chrome isn't in the default Windows location.

## Manual regression checklist (run at the end of every phase)

Tip: hold the original side by side in `legacy/riftbound_null_evolution.html` (open it directly in a browser) when something looks off.

**Start & basics**
- [ ] Title screen shows; ENTER THE HOLLOW starts the game; audio starts; `M` toggles audio
- [ ] Right-click movement, WASD movement, Space dash, hold left-click attack
- [ ] Keys 1–5 cast toward the cursor; cooldown overlays and "no energy" states show on the skill bar
- [ ] Blade contact damage hits enemies without casting
- [ ] Level up toast after collecting XP; HP/energy/XP bars update

**World & interaction**
- [ ] `E` on a cow shows "MOO!"; attacking a cow makes it fight back
- [ ] `E` on an NPC in Emberfall/Ashen Keep shows their line
- [ ] Enemies aggro, chase, leash back home, and respawn later
- [ ] Loot drops, gets pulled to the player, appears in the bag (`B`)
- [ ] A chest opens with `E` and gives coins/materials + a relic or a pouch
- [ ] Clicking a relic in the bag equips it; character panel (`C`) stats change
- [ ] Vesper's shop opens with `E`, pauses combat, buying works, Esc closes
- [ ] Talents (`T`) pause the game; a level gives one point; a locked row says what it needs; reset works out of combat

**Main quest**
- [ ] "Your purpose" shows the next step of the main story

**Optional encounters**
- [ ] Dogmonkey waves arrive; 10 kills summon N'Zhaloth; phases II/III change; defeat drops loot and stops waves
- [ ] Blood altar next to spawn: cinematic with moon + voice lines, Space skips; world turns red; mirrors spawn; killing a mirror costs Amathis 3%; defeat drops the Hemorrhage Scepter
- [ ] Black Death arena (Shadow Wastes): `E` at the center starts waves; leaving the ring abandons it; best wave is shown
- [ ] Armored Matriarch (Frozen Den, Pale Exile): E wakes her; the ring can be dashed and teleported through; the roar misses behind her; a hurt cub hides behind her; her eyes glow and armor cracks when a cub dies; leaving the den resets her
- [ ] NULL (Pale Exile): circling the black altar fills the % and summons it; leaving the zone resets it; after a win it can be re-summoned with more HP

**Co-op (open with `?coop=2`)**
- [ ] An ally appears with a name tag, follows you and fights
- [ ] Party frame shows the ally's HP; ally visible on the minimap
- [ ] When you go down, the ally comes and revives you; when nobody comes, you respawn alone after 15 s
- [ ] Menus (talents, shop) don't pause the game in co-op

**Online** — `npm run relay` and `npm run dev`. Window 1: type a name, **Host a game**, note the code. Window 2: type a name, enter the code, **Join**. (For ~100 ms lag use `?lag=50` on both title screens before clicking.)
- [ ] Host card shows the room code; Copy invite link works; the invite link joins directly
- [ ] Same colour picked twice: the second player gets another colour; rings under players
- [ ] Both players see each other move smoothly; names and party frames correct
- [ ] Guest's spells and basic attack hurt enemies; guest gets XP and loot (only its own drops)
- [ ] Dodging bullets / warning circles as the guest feels fair
- [ ] Guest goes down, host revives; host leaves -> guest sees "THE HOST LEFT"

**Death**
- [ ] Dying plays the death sequence and respawns at the start with full HP
- [ ] Any active boss fight / arena resets after death

**Performance**
- [ ] No visible stutter while walking through dense forest or during the Blood God fight
