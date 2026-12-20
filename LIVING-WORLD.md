# Riftbound · The Living World

The water dividing Pale Exile and the eastern forests now runs from ocean to ocean. Take a skiff from Rime Wharf, ride out after dark in search of the Candle Eater, or climb the towers at Sunbell to see where the road goes underneath you.

This build includes [Crossroads](CROSSROADS.md) on top of Wayfinder, GitHub commit `492a40d`. The room revision is `living-world-1`. Update every player before hosting. An older save can still be imported. Export a backup from Options first if you plan to switch between builds.

## Play and controls

| Action | Default control | What to expect |
| --- | --- | --- |
| Local flight | Hold Space | With the Ancient One reward, lift off after a short hold. Steer, bank and coast above ordinary terrain. Release over open ground to land. |
| Camera and dash | Tap Space | Return from scouting or dash when the camera is already following you. |
| High flight | Hold 6 | Climb deliberately from the surface into Skyreach. Release over an island to land. Over empty sky, you descend through the clouds. |
| Rescue | Hold Space as soon as you slip | Spread earned wings within the first 0.76 seconds of a fall, outside a locked encounter. |
| Options | O | Rebind both flight controls. Graphics includes Show Matriarch wings and Full night contrast. Hiding wings is cosmetic. |
| Navigation | M, then Shift+M to toggle full reveal | The atlas and minimap follow the new shores and crossings. In rooms, the host must enable Room testing for debug controls. |
| Ferry, lift or roadside bell | E | Move close to the jetty, lift or bell. Cave lifts beneath arches are approached from ground level. |

### Try it in five minutes

Open the Lab HTML in a desktop browser, choose a race and class, accept the selection, customise and enter. The Lab uses separate storage. **F10** grants preview wings there. It does not award the achievement in the campaign.

1. Press F10 once. Walk east up the approach to Sunbell Arcade. Press F10 again and walk north through the opening. The deck cuts away as your hero enters.
2. Next stop is the ravine. Take off over the crossing and release over the far bank. Walk past the end of a railing on foot and watch for the edge warning before testing a rescue.
3. F10 then leads to the Narrows, the ghost fleet, the icebergs, lantern jellies, Glassfire Beach, the drowned army and Dawn Market. The last five locations are cave entrances. The tour loops.
4. Use **Options → Lab time** to compare afternoon, sunset and moonlight at the same location. Try dusk at a camp or midnight on the ice.
5. **F6** toggles practice targets. **F7** cycles the older terrain tour, **F8** shows elevation and **F9** starts the Black Death champion duel. Function keys may require Fn on a laptop.

## Animation and combat

The hero uses an articulated 2D rig. A shared stride drives foot placement, knees, hips, spine, shoulders, head and weapon grips. The pose follows movement and facing separately. Starting, stopping, strafing and turning blend into attacks. Short limbs and long limbs reach different targets, and body proportions, race and weapon affect the pose. Ranged attacks draw and release the bowstring. Cloaks, hair, ears, tails, shields and two-handed weapons follow the body.

The same drawing code serves campaign, character previews and remote party members. Flight has separate shoulder, torso and wing movement. The five silhouettes are feathered gold for Humans, leaf fans for Sylvan, ember membranes for Dreadborn, articulated plates for Stonekin, and fins and coral for Tidekin. The party sees earned wing details. Movement and damage remain independent of the local visibility toggle.

### Follow-up animation pass

- N’Zhaloth coils its tentacles before a seal, strikes when the marks detonate and opens its jaws for the volley. NULL closes its hands around gravity wells and flashes its core as each ring expands.
- In Lantern Warren, Drowned Belfry and Cinderclock Works, watch the windup and the follow-through. Lumen and Dusksilk each gain a second wing strike if their twin has fallen. The existing ground warnings still show where to dodge.
- Frontier warnings now show both melee radii and the three directions of the glass moth’s volley. Covenant guardians, cave and sky creatures and the coastal elites move their limbs through attacks and recovery.
- Traders, townspeople, road travellers, soldiers and summons use distinct movement and gestures. Travellers pass behind scenery according to their position.
- The new animation suites exercise encounter timing, mirrored poses, multiplayer snapshots and canvas state. Run `node tests/run-all.mjs "Dungeon casts"`, `node tests/run-all.mjs "Raid and field"` and `node tests/run-all.mjs "Residents"` to check them individually.

## Cliffs, bridges and falls

- Sixteen new crossings have separate upper and lower paths. Approach the ramp ends from east or west and pass beneath from north or south. Shots, melee reach, areas of effect, picking and host movement validation use the supporting surface. The deck provides cover between levels.
- The stoneworks include Sunbell Arcade, the Crown Steps, the Veilspire Aqueduct, Coppergate and Dawn Market. Other routes include Stag’s Crossing, the Old Kiln, Briar Vault, Moon Door, the Cloven Thorn and the Gate of the Last Light. Five vaults sit above cave entrances. Ramps adapt to clear landings on each seed.
- A sustained walk against an abyss edge warns before giving way. A dash or forced shove can send you straight over. Losing your footing starts a 1.15-second fall with descending elevation, shrinking silhouette, debris, camera response and a fall sound. An unsuccessful rescue records the cause in the recap and uses the ordinary respawn rules.
- Seven crossings warn for four seconds before planks give way for three. Click movement stops at unsafe planks and an assisted landing avoids them. Manual movement can still take the risk. Volcanic fissures, rock impacts and rift burns show a warning before their damage window.
- Low flight has its own altitude cap and cannot trigger sky travel by accident. The camera pulls back, the shadow stays on the ground, and releasing over water or a pit seeks a clear landing. High peaks, sealed passes, instances and the walking trial limit flight. Walk clear of a vault before taking off. Combat checks include vertical displacement. Boss encounters limit lift.

## A different world after sunset

The default day lasts 60 minutes of play. Solo players and hosts can select 15, 30, 60, 90 or 120 minutes. The campaign stores the clock, and the host shares it with guests. Turning down night contrast leaves the rules intact.

- Projected shadows shift with the sun. The light pass uses local pools around lamps, windows and fires, plus zone colour, sky light, mist, stars and auroras. Enemy warnings are painted after the landscape lighting.
- Some stalkers and prowlers sleep between 19:30 and 06:00. Getting close or hitting them wakes them. Watch for lantern patrols, woodcutters, musicians and gatherings around evening fires. The essential quest givers stay available.
- Road events can bring a night market, lantern thieves or **Nightglass, the Candle Eater**. The encounter is selected when an event begins so sunrise does not erase an active hunt. Ambient wildlife, water and music respond to location and hour.
- Crossroads remains part of this release. Complete an introductory quest for a class weapon, help defend a roadside bell, hunt the Tollkeeper and earn the Bellkeeper’s Knot. Guest return saves remain tied to the same host and browser profiles.

## Geography and shorelines

The mainland still spans 73,902 by 48,456 world units. The Narrows follows the old Pale Run through a series of bays, narrow channels and two open mouths. Bridge approaches and protected routes constrain the banks. Ferries connect Rime Wharf to Lantern Beach and Pearl Stairs to the Moth Quay. The Gullrest crossing and the sailing route to Vesperra remain available.

The coast outline, island scatter, map, landing checks and terrain share the same geographic data. The shore palette blends across regions. Look for spectral sails and fires in the Shadow Wastes, drifting ice off Pale Exile, molten seams and steam at the Cinder Sea, translucent creatures off Luminous Mycelium, drowned soldiers and timber wrecks in Deathless March, and marine life on the warmer shores. Vesperra has its own water pass. Distant ships, some islets and underwater figures are scenery.

## Scope and limits

This is still a stylised Canvas game. The shadows use projected silhouettes and local shading. Town routines are ambient scenes. Surface layering is available at the designed crossings, and fatal drops occur at mapped ravines and failing decks. Ordinary slopes do not have a general jumping or fall-damage system. Some recurring landmarks share masonry, foliage and ship components. The main river origins and mountain ranges retain much of the existing geography to preserve travel and campaign access.

## Test report

Across development, 65 local and 18 network suites passed, including the corrected terrain test. The first run found a bridge whose extended middle dipped below its banks. The support terrain was corrected and the test passed again. Follow-up runs of 15 suites after the crossing changes and nine after the shore and landing fixes also passed. These are overlapping regression runs.

- The hero pose checks cover 60 race, body and class combinations, all five wing silhouettes, the visibility option, mount gaits, recoil and cast tracks.
- The traversal checks exercise the upper and lower routes, cover, six ferry landings, active planks, burns and impacts, the rescue window, death recap and respawn. Additional checks cover terrain, landmarks, entrances, campaign and co-op replay, minimap jumps, save recovery, quest progression and boss fights.
- Online coverage includes flight and cave changes, the same arch from a guest and host perspective, guest falls and revival, synchronised time, returning guests and a four-player stress case with adverse network conditions.
- The original visual checks used rendered frames, a time-lapse and the wing lineup from that build. The companion comparison viewer contains ten matched screenshot pairs with a draggable divider. The showcase uses the game’s First Light music and a controlled camera. The footage shows selected scenes, not a continuous playthrough.

### Frame costs

These historical measurements used Chromium in a headless Linux session, 1280 × 720, full ground detail, fixed seed 12345 and a Ranger from Foxholt. Each figure is the mean of two run medians in milliseconds. Each run warms up for six frames and samples 24 fixed steps with a render and a one-pixel Canvas readback. The encounter places 40 enemies around the player. Lower is better.

| Scene | Crossroads | Living World |
| --- | ---: | ---: |
| Emberwatch | 43.4 | 37.8 |
| Dawnhold | 38.7 | 40.3 |
| Shadow coast | 51.3 | 46.9 |
| Sunbell | 34.7 | 34.4 |
| Battle | 52.3 | 50.9 |

The first Living World coastal pass averaged 55.0 ms. Caching one padded beach and seabed image cut that to 46.9 ms, with foam, waves, mist and ships still animated. The patch is capped at about 3.8 million pixels and regenerated when the camera leaves it. Shore colours use a 65-tile cache. Large shifts can still spike. The higher of the two coast 90th-percentile readings was 82.6 ms. Dawnhold remained about 4% slower than Crossroads. These are local software measurements with synchronous readback. They do not establish a 60 FPS target on real player hardware.

To repeat, start the Vite development servers and run `node tests/living-bench.mjs http://localhost:5173/ http://localhost:5174/`. Run `npm test` for the regression suite. The multiplayer checks use local browser sessions and a relay. Internet latency, every possible seed, all GPUs and long-running public servers remain unverified.

### Builds

Open the Solo or Lab HTML offline. Extract the Online ZIP first and run `node play.cjs` with Node 22.12 or newer, or use Play-Riftbound.cmd on Windows. The ZIP includes source, tests and built game files. Music is compressed in the downloadable builds. The repository and source patch retain original audio resources. The patch includes Crossroads and Living World and applies to the Wayfinder base named above.
