# Riftbound · Highlands

## Try it in a minute

For a regular adventure, start Solo or host the online build. Existing characters keep their campaign and position. As usual, export an older save from Options for safekeeping. All players in a room need the same **highlands-1** version.

For a field test, open the standalone **Lab** in a desktop browser. Choose a race and class, select **Accept**, then **Test Highlands**. The Lab skips the story, uses a separate save and starts on a river crossing. Normal combat is active. On foot, with menus closed, use **F7** to advance or **F8** to toggle the survey.

| Stop | What to try |
| --- | --- |
| River crossing | Walk west off the wooden bridge. Watch the banks rise as you leave the riverbed. |
| Autumn foothills | Walk between the orange trees. Watch how your feet and the slope grid line up. |
| Rookfall Pass | Follow the road through the rocks. Hover over a creature on the far side of the ridge, then walk around the crest until you have a shot. |
| Pale Exile | Aim at a point on the snow above or below you. Try a Ranger arrow or a ground spell. |
| Skybreak Isle | Walk east up the turquoise ramp and over the bridge. Take the stairs south, turn west and follow the green path north. Compare the two heights at the crossing. |

The triangle on the minimap gives ground height in metres when you have no active pin. Ten internal units equal one metre. The survey gives raw coordinates. Blue marks the physical footprint, gold marks the projected feet and aqua follows the terrain. Skybreak shows its individual floors and red boundaries. Use **M** in either build to find the island from Foxholt.

## Fighting on uneven ground

- Height contributes to range. Steep climbs slow movement and descents give a small boost. Dashes and knockback check the route between endpoints.
- Hover over a creature to see its distance and relative height. A cover warning means terrain interrupts a direct shot. Step sideways or move towards the crest. Weapon reach, cooldowns and resources still apply.
- A melee strike cannot span more than 3.2 metres of vertical separation. Arrows, hostile bolts and aimed spells account for the height of the target. The intervening slope, a tower, Gloamspine or a bridge floor can stop a shot.
- Heals, channels, summons, revives and pickups check their relevant floor, distance and cover. A healer hidden behind a ridge may have to reposition. Ground waves can travel over gradual changes in grade. Raid mechanics that deliberately affect the entire arena retain that reach.

## Terrain and rendering

The mainland, southern homelands, Vesperra, interiors, sky islands and Underroads share a deterministic terrain system. Heights are relative to each realm. Valleys follow waterways. Settlements have gentler ground, and interior passages connect raised floors. Skybreak retains its distinct upper and lower supports. Ordinary bridges cross riverbeds on a single walking surface.

The top-down Canvas view uses projected ground and upright characters. Slope lighting, the atlas and pointer targeting read the terrain used for movement. The ground art includes regional vegetation, broken road edges, river shallows, irregular crags and weathered summit platforms.

This remains a 2.5D world. Free flight uses its existing altitude and realm transitions. Decorative trees and buildings retain their individual collision rules. They are not all solid projectile cover. Only Skybreak has two independently walkable floors at one horizontal coordinate. Atlas pins still measure travel in the map plane.

## Running and checking the build

Extract the online ZIP. On the host use Node.js 22.12 or newer and run Play-Riftbound.cmd on Windows or `node play.cjs` from the game directory. LAN players open the address printed by the host. Public hosting needs the relay configuration in DEPLOY.md. The packaged audio is compressed to reduce download size. The source patch leaves the original recordings alone.

The source patch applies to commit `8129e2212e6a6a2b3e3dc25abc66415aae58ebf3` in maje-software/riftbound. Run `git apply --check Riftbound-Highlands.patch` and then `git apply Riftbound-Highlands.patch` from that checkout with the patch at its root. For development run `npm ci`, then `npm run dev`. Use `npm run release` for the solo and server builds or `npm run release:lab` for the field tour.

Run `npm test` with Chrome or Chromium available. The Highlands suites check continuous grades, projection and pointer accuracy across 16 locations, offensive spells, hostile fire, healing and two-player synchronisation. Regression coverage includes campaign objectives, bosses, bridges, solo and co-op replays, reconnecting clients and world generation.
