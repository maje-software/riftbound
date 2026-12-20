# Riftbound · Highcliff

## Take the short route

Open **Riftbound-Highcliff-Lab.html** on a desktop. Pick your race and class, click **Accept**, customise your hero and choose **Test Highcliff**. You start by the river. Use **F7** outside menus for the next stop. **F8** shows the height and collision grid. **F6** places or clears practice targets.

| F7 presses | Stop | What to try |
| --- | --- | --- |
| 1 | Rimewatch Pass, Pale Exile | Walk north between the cairns, then try the ice wall to either side. Click across a flank to walk around it. |
| 2 | Bellhaven Quay | Walk east along the road. Watch the sign, rooflines and NPCs as the camera moves. |
| 3 | Gullspire Bluffs | Climb north from Amber Downs. Use the ridge as cover while fighting the lanterns near the road. |
| 4 | Skybreak Isle | Walk east over the high bridge. Take the stairs down to the lower route and return under the arch. |
| 5 | River crossing | Start the circuit again. |

For a campaign use **Riftbound-Highcliff-Solo.html** or extract **Riftbound-Highcliff-Online.zip** and follow **START-HERE.txt**. The ferry at Saltwind Strand takes you to Bellhaven. Everyone in the room needs version `highcliff-1`. The Lab has a separate save. Before switching versions, export your existing campaign in Options. Import it in the new file if the browser gives that file its own storage.

## What changed

- **Sunken Crown.** Both unlockable bridges sit under the rims and mosaics of the halls. The two bridges still open with raid progress. The atlas and minimap follow the same drawing order.
- **Quests.** Objective and reward text has extra room at the left in both the NPC offer and the quest journal. Wrapped lines align with the text.
- **Terrain.** Nineteen mainland passes and three in Vesperra join higher shelves to lower basins. Look for a break in the dark lines on the map. Walk up the sloped centre or go around the ends. Cliff faces interrupt shots, dashes and melee. Travel across open ground and flight still work. A save loaded inside a new rock face moves to nearby clear ground.
- **Vesperra.** The coast has new beaches, shallows, tracks, local plants and cliff faces. Villages, labels, quest items and the decks of the Mercy stand at their own heights. Only the ground follows the slope. The art remains 2.5D, with one ground height at each point on these cliffs. There are no hidden paths under the rock.
- **Lanterns.** The shared glow now applies its tint separately from its transparency. A white hit flash can no longer form an invalid colour such as `#fff72` and interrupt the frame before your hero appears.

## Source and checks

The patch includes Wildfire and Highcliff relative to the Highlands main-branch snapshot `a1be311dcec443f1dad4ae65f8dba0cf9341612d`. Apply it once to that snapshot. The online ZIP already includes the changes. See WILDFIRE.md for the Warrior and Shadowstalker changes, weapon sounds, equipment and breakable scenery.

With development dependencies installed, run `npm test -- Highcliff` for the two bridge joins, repeated hit flashes, upright town labels, cliff traversal, click movement, Vesperra pursuit, projectile cover and aiming. The complete test command is `npm test`. Solo and co-op reference replays reflect the new terrain and routes.
