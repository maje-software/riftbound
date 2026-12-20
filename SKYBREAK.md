> Historical notes for the original island prototype. For the current world and controls, see [HIGHLANDS.md](HIGHLANDS.md).

# Riftbound · Skybreak Isle

## Try the crossing

**The shortest test takes one walk in each direction.** Open `Riftbound-Skybreak-Lab.html` in a desktop browser, pick a race and class, choose **Accept**, then **Test Skybreak**. Press **F8** while playing to see the terrain survey. The Lab skips the story and starts at the west landing. Its campaign is separate from your regular game.

1. Hold **D** to climb the turquoise ramp, pass the compass on the west terrace and cross the high bridge. Stop at the centre medallion. The survey should say **bridge** and **120**.
2. Continue east to the next compass. Turn south down the stairs. Each tread changes your height by ten units.
3. At the foot, go a little farther south, turn west and follow the green track north through the central arch. Stop under the same medallion. The survey should say **strand** and **0**. A pier to the east blocks you here even though you just crossed above it.
4. Return south. On the west side, climb the grassy hill for a gentler way back. On the east side, try the steep walkable slope and the red scree just south of it. The red slope blocks you from either end.

**In the regular game**, use **M → Find a landmark → Skybreak Isle**. From Foxholt, follow the Crooked Claw northeast to the causeway and cross on foot. Walk west to return. The existing Shift + left click map shortcut can place you at the west landing. For the full approach, pick a Vulpin and start at Foxholt. The line on the atlas is a guide. Steer around trees and other obstacles.

**In co-op**, use the same `skybreak-1` build on all clients. Have one player wait below the arch while the other crosses above. The party distance can read zero because it measures horizontal distance. The regular client keeps the inspector disabled. Use the development server to see the survey on a networked client.

## Reading the survey

The blue footprint marks the collision circle at the player's X/Y on the ground plane. Gold marks the projected feet. The separation grows with height and zoom. Aqua outlines mark surfaces. Red edges and wall footprints mark solid boundaries. The panel shows physical coordinates, projected coordinates, radius, supporting surface, measured ground height, movement, transition and the latest collision reason.

Hold a direction against a cliff. **Walkable · YES** means the current position is safe. **Collision · cliff** explains why the proposed step failed. Release the key to clear the contact. The overlay hides in menus and resets on reload.

## How the game handles height

The experiment occupies existing open water on the eastern side of the overworld. The island and causeway become walkable after ordinary world generation. The mainland contour, world dimensions, other realm coordinates and seeded placement remain intact. The normal collision grid still handles trees, buildings, coastlines and other objects. The new checks run locally near the crossing.

### Floors and movement

Every player has physical `x`, `y`, `z` and `surfaceId`. Ordinary terrain uses zero height and an empty ID. The causeway and the island's strand are also flat. Eight surface definitions supply bounds, orientation and a height function. The two terraces and bridge are level at 120. Graded ground interpolates height along its axis. The stairs quantise that height into twelve rises.

At **(35160, 19700)** the ground and deck are both valid. A traveller arriving from a terrace along the span keeps the deck. A traveller arriving from the north or south keeps the ground. Selecting an arbitrary placement beneath the bridge defaults to ground level. You can only enter the deck by walking through one of its two end connections.

Each motion starts on the last accepted surface. The resolver samples the proposed path at intervals of at most five world units, including fast displacement. It checks permitted connections, slope, step, the shoreline, solid edge segments and wall volumes. The player's circular footprint also touches the ends of open gates and the rounded contact area around wall corners. Only overlapping vertical intervals collide. A rejected axis keeps its previous position and height. A free axis can still slide along a wall.

| Setting | Value | Purpose |
| --- | --- | --- |
| Maximum continuous grade | 0.45 | Rise divided by horizontal run. The eastern trail rises 0.40 and the red scree 0.80. |
| Maximum step | 12 | Allows the ten-unit stairs. |
| Body height | 54 | Used with each wall's base and top. |
| Default player radius | 13 | Uses the actor's actual radius when supplied. |
| Maximum sample spacing | 5 | Checks intermediate positions on a fast move. |

### Drawing and input

The fixed-step simulation and Canvas camera still use the ground plane. Rendering projects the feet to `((x - camera.x) * zoom, (y - z - camera.y) * zoom)`. The camera follows X/Y, with extra headroom on very short viewports. Interpolation samples height at the displayed position and restores authoritative state after drawing. The character's contact shadow stays on the supporting surface as the body animates. The map uses physical footprints.

The island reuses the depth queue for a local pass. Terraces and inclines go down before their occupants. Walls sort at their base. The lower traveller draws before the span. The deck rider draws between the span and its foreground rail. A small area of masonry becomes translucent around a local player who would otherwise disappear behind it. This affects visibility alone.

Pointer picking inverts the projection for the active level, including north-facing slopes and treads. Click destinations, attack aim and projected spell effects use this conversion. The simulation never feeds a rendered screen coordinate back into collision.

### Networking and saves

Guests report short movement paths and the expected final surface. The host checks those paths from the last accepted position and derives height locally. Invalid transitions trigger correction. Snapshot interpolation and reconnects preserve the distinction between the deck and the path below. A new client revision keeps older clients from joining a world whose crossing they cannot see.

The regular campaign retains the existing save format and key. As before, a campaign restores progression at a spawn point. It does not save an exact field position. A live room reconnect restores the current floor. Lab campaigns use `riftbound-skybreak-lab-v1`. Browser settings can still be shared when both builds run on the same origin.

## Checks performed

The movement checks ran in Chromium with the real simulation, controls and Canvas. Some checks place the character at a starting point to isolate an obstacle. The mainland approach starts at Foxholt and uses ordinary movement. The drawing checks record actual Canvas operations. The geometry suite also exercises four radii and three zoom levels.

| # | Check | Observed result |
| --- | --- | --- |
| 1 | Flat ground | Causeway and landing held Z 0. |
| 2 | Walk uphill | The grassy ascent passed through Z 60 and reached 120. |
| 3 | Walk downhill | Height decreased continuously to 0. |
| 4 | Climb the steep trail | The eastern grade passed in both directions. |
| 5 | Try the red scree | Both ends stopped movement and reported a slope. |
| 6 | Reach the plateau | The west ramp connected the strand to the 120-unit terrace. |
| 7 | Walk off a cliff | The footprint stopped inside the edge, including with twice the normal radius. |
| 8 | Walk through a wall | Walking and dashing stopped. The pier blocked only the lower traveller. |
| 9 | Enter a platform from below | The solid side prevented entry and kept the player at 0. |
| 10 | Walk under the span | The hero remained below the arch in the drawing order and at Z 0. |
| 11 | Walk over the span | The hero crossed at 120 between the deck and rail passes. |
| 12 | Change levels | Stairs worked in both directions. Same-position floor switching failed. |
| 13 | Enter and leave | The player walked from Foxholt to the causeway and across the boundary both ways. |
| 14 | Scroll and aim | Camera tracking, zoom, right click and spell targeting stayed aligned. |
| 15 | Clip an edge with the footprint | A wall corner stopped the circle when the centre line missed the wall. |

Two Chromium clients also occupied the same coordinates on different levels. After a rejected floor swap and a guest reload, the guest was still on the bridge. The host and guest then traversed the crossing in opposite roles. Nine aiming scenarios ran at two zoom settings. All 80 original single-player replay checkpoints matched after excluding the two new default fields.

## Build and reproduce

Use Node.js 22.12 or newer. Run `npm ci` in the source directory. Set `CHROME_PATH` to a local Chromium or Chrome executable if it is outside the usual locations.

| Command | Result |
| --- | --- |
| `npm run dev` | Local client with F8. Use `npm run relay` in a second terminal for co-op. |
| `npm test -- Skybreak` | Geometry, movement and rendering, aiming, and co-op. Tests start their own servers. |
| `npm test` | Full game regression suite. |
| `npm run release:lab` | Dedicated offline Lab and a separate `dist-lab/` build. |
| `npm run release` | Standard offline Solo, `dist/` and the portable server `play.cjs`. |
| `node play.cjs` | Serve the regular build and relay from the extracted package. |

The source patch targets Equinox commit `2365d862a8a1ff688cac473dd8454d68612bf0a6`. Run `git apply --check Riftbound-Skybreak.patch` before applying it to a clean checkout. The packaged copies use compressed music to keep the downloads smaller. The patch leaves the repository's original audio intact.

## Changed files

Paths in each row are relative to the directory in the first column. The six new source modules are projection, world elevation, the terrain inspector, Skybreak scenery, its drawing helpers and the chart.

| Directory | Files | Responsibility |
| --- | --- | --- |
| src/core | `projection.js`, `state.js`, `camera.js`, `loop.js`, `session.js` | Projection and picking, physical state, framing, interpolation, Lab mode and save key. |
| src/world | `elevation.js`, `collision.js` | Terrain model, connections, height queries, wall volumes, footprint tests and movement integration. |
| src/world | `relief.js`, `southlands.js` | Offshore district, causeway and activation after seeding. |
| src/player | `movement.js`, `flight.js`, `death.js` | Movement, dash, support resets, respawn and flight boundary. |
| src/player | `spells.js`, `strike.js`, `zones.js` | Aiming, displacement and height metadata for attacks. |
| src/encounters | `dungeon.js`, `frontier.js` | Reset support after transport and keep Starfall off the course. |
| src/render | `skybreak.js`, `travertine.js` | Cached stonework, terrain faces, arches, stairs, ground detail and local visibility. |
| src/render | `scene.js`, `depth.js`, `actors.js` | Drawing passes, party depth, ground markers and overlay integration. |
| src/render | `abilities.js`, `bolts.js` | Position attack and spell artwork on the appropriate surface. |
| src/render | `skybreakChart.js`, `cartography.js`, `minimap.js` | Atlas, minimap, approach trail and labels. |
| src/debug | `elevation.js`, `testHook.js` | F8, wireframes, survey readout and development test probes. |
| src/net | `host.js`, `guest.js`, `joinSeed.js` | Validate movement, reconcile floors, interpolate remote players and match client revisions. |
| src/save | `campaign.js` | Read and write the active campaign slot. |
| src/ui | `controls.js`, `applyEvents.js` | Lab entry, pointer conversion and projected event effects. |
| src/ui | `lobby.js`, `frontierPanel.js` | Workshop start button, continue and import storage, release title. |
| src/ui | `guide.js`, `hud.js`, `itineraries.js`, `mapFrame.js` | Guide entry, local directions, atlas destination and centring at the eastern map edge. |
| tests | `surfaces.mjs`, `elevation.mjs`, `elevation-aim.mjs`, `elevation-online.mjs`, `run-all.mjs` | Four new test suites and registration. |
| tests/golden | `replay.json`, `replay-coop.json` | Replay checksums include the new player fields. |
| scripts and server | `scripts/release.mjs`, `server/play.js` | Separate builds and server banner. |
| Root | `.gitignore`, `package.json`, `index.html` | Ignore build outputs, add Lab command and update title. |
| Root | `AGENTS.md`, `README.md`, `START-HERE.txt`, `SKYBREAK.md` | Module index, launch instructions and technical guide. |

## Scope and limitations

This is a walking experiment. The rest of the world stays flat. Flight cannot bypass the island. There is no free jumping or falling. The island has no new encounter population. Combat range, damage and AI targeting still use planar distance. Spells can therefore affect another height if targets overlap. A combat zone would need explicit vertical hit rules, line of sight and enemy routes between surfaces.

The resolver supports the island's authored ramps, walls, plateaus and one overlapping span. More decks at the same coordinates would need additional connections, picking rules and drawing intervals. The existing map debug jump deliberately bypasses walking routes. Use normal movement when checking collisions.
