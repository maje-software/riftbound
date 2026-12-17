# Testing

## Automated tests (run after every change)

```
npm test               # starts its own server; runs all three suites below
npm run test:soak      # ~34 simulated minutes; needs `npm run dev` running
```

| Suite | What it checks |
|---|---|
| Smoke (`tests/smoke.mjs`) | Real UI in headless Chrome: start, movement, all 5 spells, basic attack, dash, talents/character/bag panels, shop open/close, Blood God summon + fight start. Fails on any page error, console error, failed request or failed check |
| World (`tests/world-determinism.mjs`) | Same seed → identical map; different seeds → different maps |
| Golden replay (`tests/replay.mjs`) | A scripted bot plays ~7 simulated minutes (spawn area, getting hit, Blood God, ritual + N'Zhaloth, arena, NULL, chests, shop, shards + Rift Warden) with seed 12345 and fixed 1/60 s steps. The state is fingerprinted every 5 s and must match `tests/golden/replay.json`. Also fails if any entity list grows past its limit |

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
- [ ] A chest opens with `E` and gives coins/materials + relic or talent point
- [ ] Clicking a relic in the bag equips it; character panel (`C`) stats change
- [ ] Vesper's shop opens with `E`, pauses combat, buying works, Esc closes
- [ ] Talents (`T`) pause the game; spending a point works

**Main quest**
- [ ] Claim 3 Ember Shards; quest panel counts them
- [ ] Shrine with 3 shards awakens the Rift Warden; boss bar shows
- [ ] Killing the Rift Warden leads to the victory screen; PLAY AGAIN reloads

**Optional encounters**
- [ ] Dogmonkey waves arrive; 10 kills summon N'Zhaloth; phases II/III change; defeat drops loot and stops waves
- [ ] Blood altar next to spawn: cinematic with moon + voice lines, Space skips; world turns red; mirrors spawn; killing a mirror costs Amathis 3%; defeat drops the Hemorrhage Scepter
- [ ] Black Death arena (Shadow Wastes): `E` at the center starts waves; leaving the ring abandons it; best wave is shown
- [ ] NULL (Pale Exile): circling the black altar fills the % and summons it; leaving the zone resets it; after a win it can be re-summoned with more HP

**Death**
- [ ] Dying plays the death sequence and respawns at the start with full HP
- [ ] Any active boss fight / arena resets after death

**Performance**
- [ ] No visible stutter while walking through dense forest or during the Blood God fight
