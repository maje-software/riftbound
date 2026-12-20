# Riftbound · Terraces

## A quick route through the changes

**Lab** starts at the river and uses a separate save. Choose a race and class, click **Accept**, customise your hero and select **Test Terraces**. Press **F7** to travel and **F8** to see the height and terrain name at your feet. If your keyboard uses the function keys for media controls, hold **Fn**.

| F7 presses from the river | Destination | Try this |
| --- | --- | --- |
| 1 | Hollowroot Vale | Walk east along the grassy incline. Watch your elevation on the minimap. |
| 2 | The Crystal Bowl | Walk east towards East Tor, past the purple rock bands. |
| 3 | Sunken Well | Walk southeast out of the basin. |
| 4 | Caldera | Climb northeast towards the high ground of Kiln Crown. |
| 5–6 | Forest range and Gloamspine | Compare the silhouettes and look for the lantern roads. |
| 7–9 | Saltwind, Bellhaven, Mercy skiff | Walk from paving onto the wooden pier. Press **E** by the Sunfin to cross. |
| 10–12 | Hearthmere, Dawnhold, Veilspire | Listen for cobbles and compare merchant illustrations with your bag. |
| 13–15 | Black Death, Rimewatch, Skybreak | Compare snow with stone. At Skybreak try the bridge and the lower path. |

**F6** toggles the training targets. **F9** in the Lab starts a duel with Sir Veyr outside other encounters. In the campaign he appears every fifth arena wave.

## Swing speed

The first primary attack still fires immediately. The wait between attacks depends on class, level, talents and equipment. Each level after the first adds 1% to the primary attack rate, up to 59% at level 60. Haste and relevant talents multiply that rate. The minimum recovery is 0.24 seconds. Other abilities retain their own cooldowns.

| Class | Starting interval | Level 60 interval |
| --- | ---: | ---: |
| Warrior | 0.84 s | 0.53 s |
| Shadowstalker | 0.59 s | 0.37 s |
| Mage | 0.69 s | 0.43 s |
| Ranger | 0.72 s | 0.46 s |
| Necromancer | 0.87 s | 0.54 s |
| Hemomancer | 0.90 s | 0.57 s |

These are calculated values for a human with the starting loadout. The simulation resolves attacks on 60 Hz ticks. Press **C** for your own interval and **P** for current spell timings. The Warrior in the preview uses Quicksilver for the second sequence, reaching 0.46 seconds between swings. Passive blade contact now respects the beginner’s swing interval.

## Sound and interface

- Toggle **Audio** at bottom left or press **N**. In **Options**, adjust **Effects** for footsteps and combat, or **Voices** for wordless NPC chatter and existing boss scenes. Questgivers use short, pitch-shaped syllables with animated mouths. There is no speech engine or voice service.
- Boots and hooves distinguish grass, trail, cobbles, wood, snow, sand, shallow water, metal and stone. Enclosed areas add a short, filtered echo. The audio sampler plays those nine surfaces in that order, then cave stone and four questgivers. Footstep levels are boosted in the previews for clarity.
- Hover beneath the character portrait to inspect effects, durations, shields and stacks. Harmful effects come first. Extra effects are grouped under a counter. The row disappears whenever it is empty.
- Merchant cards cover 96 offers at 19 shops. Equipped and purchased gear use the same artwork as the bag.
- The crosshair and hover labels use the current frame’s camera and zoom. Hovering at the edge of the viewport flips the card inward. The regression test checks a stationary pointer on five surfaces while the camera moves.

## Terrain

The game now has 80 shaped formations across the mainland, Vesperra, Skyreach and the Underroads. These include nested summits and basins. Travel, cover, aiming, lighting and the atlas use the same elevation data. Low, broken soil banks are walkable. The older, steep cliffs still have 22 marked crossings. The mountain system adds nine silhouettes and prevents adjacent peaks from picking the same shape when alternatives are available. The Gloamspine and Nightgate landmarks are visible again.

## Campaign and multiplayer

**Solo** runs directly in a desktop browser. For a previous character, use **Options → Export Save** in the old build, keep the backup and use **Import Save** in the new one. The Lab saves separately.

For one to four players, extract the complete online ZIP. On the host, use Node.js 22.12 or later. Run **Play-Riftbound.cmd** on Windows or `node play.cjs` in the extracted folder. Open the address printed by the launcher, host a room and have everyone connect to the same server and relay. Keep the host tab open. The network revision is `terraces-1`. See START-HERE.txt and DEPLOY.md for the full setup.

The package includes source, the server, a built client and both offline editions. Music in the downloads uses compressed copies. The cumulative source patch is for main commit `a1be311dcec443f1dad4ae65f8dba0cf9341612d` and includes Wildfire, Highcliff, Dominion and Terraces. Apply it once to that baseline. The video uses staged location jumps, levels, captions and a mix of the game’s sound effects and music.
