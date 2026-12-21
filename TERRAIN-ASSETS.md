# Riftbound · terrain artwork review

**Start with C03, C04 and C05 for the city gates. W01 covers fast travel.** The main waypoint pad already uses one height. The surrounding road, city seal and threshold can each bend underneath it. The crest and the waypoint are separate drawings.

**How to use this list**

Each ID is a decision you can make independently. Pick **follow terrain**, **keep shape at one height**, **sink the base**, or **level the ground**. You can name one part of a row or one location, such as “C04 Lumenfall only, keep shape”. All choices are open except the requested Blackwake forecourt and approach. The inventory groups repeated placements, colour variants and animation frames by the asset that draws them.

**How to read it**

In the first six sections, the renderer paints the listed assets into the ground image, with the exceptions marked in U12 and U13. It then shifts small pieces of the image by their local elevation. A circle can become an oval, a straight wall can curve, and lettering can tilt. An item on a level floor may still look fine. The last two sections separate features built along a slope from objects that keep their shape. This is a source audit of the multiplayer renderer. It does not grade the appearance of every individual placement.

## Cities, settlements and gates

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| C01 | Street paving, kerbs, courtyards, radial avenues and paths leading to doorways | Hearthmere, Highcrown, Lumenfall |
| C02 | Central faction crest and surrounding decorative inlay | Highcrown and Lumenfall |
| C03 | Gate approach, threshold tiles, worn edges and short side paths | All three walled cities |
| C04 | Gate crest, border pattern, plaque, lettering and banner cloth | Highcrown and Lumenfall |
| C05 | Gate arch, gatehouses, guard towers, roof caps and flagpoles | Capital walls and Hearthmere towers |
| C06 | Curtain walls, battlements, turrets, windows and buttresses | All three cities |
| C07 | Pools, canals, lotus beds, hedges, roses and formal garden patterns | Capital outer districts |
| C08 | Houses, townhouses, tower houses and manors | Original inner districts of all three cities |
| C09 | Keep, temple, library, guildhall and towers | Highcrown and Lumenfall |
| C10 | Barracks, armoury, forge, stables and granary | Capital service districts |
| C11 | Market stalls, counting house, tavern and elixir shop | Capital trading streets |
| C12 | Inn, stalls, chapel and granary | Hearthmere |
| C13 | Windmills and spinning sails, roof smoke, moving signs, building lights and flags | Original city buildings |
| C14 | Fountains, basin water and spray | Hearthmere and capitals |
| C15 | Statue, well, sparring ring, graves and gallows | Capitals |
| C16 | Pond, ducks, garden trees, paddock and horses | Capital grounds |
| C17 | Wagon, crates, road lamps and braziers | City streets and yards |
| C18 | Village paving, central mosaic, gutters, worn track ends and paired wheel ruts | Smaller faction settlements |
| C19 | Capture zone, progress circle, stones, flagpole, banner and name | Contested field objectives |
| C20 | Village raid standard, hold circle, progress text and combat shot trails | Active town raids. These also have a local height offset before projection |
| C21 | Campfire clearing, standards, posts and braziers | Emberwatch. The actual campfire, cottages and palisade are separate |
| C22 | Wall segments, gate paving, stone posts and flanking towers | Older pass and keep sites |
| C23 | Floating skulls and ziggurats, including corrupted variants | Older Emberfall and Ashen Keep plots |

Sources · [City](src/render/city.js) · [Capitals](src/render/strongholds.js) · [Streets](src/render/wardStreets.js) · [Gates](src/render/battlements.js) · [Villages](src/render/provinces.js) · [Banners](src/render/war.js) · [Raid markers](src/render/muster.js) · [Passes](src/render/roadStone.js) · [Monuments](src/render/trees.js)

## Terrain, roads and water

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| T01 | Soil, snow, ash, sand, grass and other biome textures, transitions and blood-world variants | Mainland |
| T02 | Small ground patches, drifts, cracks, hummocks and shading on soil banks | Mainland, with contour bands also in caves and sky |
| T03 | Road masks, tracks, road shoulders and the tiled approach to the shadow gate | Mainland and Gloamspine |
| T04 | Baked grass, scrub, reeds, small rock bases, highlights and tree shadows | Under the upright trees and boulders |
| T05 | Riverbeds, embankments, shallows, surface flow, foam, glints and the meltwater and lava streams | Rivers and mixing zone |
| T06 | Bridge decks, stonework, rails and attachments | Ordinary river bridges |
| T07 | Long causeways, underside shadows, piers, support caps and lights | Tidal crossings |
| T08 | Roadside lanterns and their pools of light | River routes |
| T09 | Coastal shelves, sand, surf, breakers, foam, shallows, beaches and island outlines | Mainland coast and Southern Reaches |
| T10 | Small offshore skerries and their painted palms, stones and plants | Southern islands |
| T11 | District colour washes, flower and reed clusters, regional small decorations | Wilderness districts |
| T12 | Mount Hoarfrost body, cliff art, snow and openings | The large painted mountain |
| T13 | Rocky cave mouths, dark hollows, rims and contact shadows | Untinted surface entrances |

Sources · [Ground](src/render/ground.js) · [Ground cover](src/render/landscape.js) · [Terraces](src/render/terraceArt.js) · [Water and crossings](src/render/rivers.js) · [Coast](src/render/tidewater.js) · [Islands](src/render/homelands.js) · [Districts](src/render/wilds.js) · [Mountain](src/render/mountain.js) · [Mouths](src/render/outlands.js)

## Small scenery

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| F01 | Glowing fissures and pointed blue or red crystal shards | Crimson-Frost Abyss |
| F02 | Red frost ferns | Crimson-Frost Abyss |
| F03 | Small coloured crystal clusters and glows | Abyss, Pale Exile, Cinder Sea and Shattered Meridian |
| F04 | Snowy junipers with icicles and pale stone or ice spires | Pale Exile |
| F05 | Violet flowers and hovering light | Reach |
| F06 | Ash vents, magma, smoke and sparks | Cinder Sea |
| F07 | Fallen stone drums with metal bands | Shattered Meridian |
| F08 | Small dark stones with luminous markings and shadow spires | Deathless March and Shadow Wastes |
| F09 | Charred grass, pumice and embers | Ashfall Vale |
| F10 | Heather and grey stones | Cairnmoor |
| F11 | Curled ferns and toadstools | Thornglade |
| F12 | Fallen leaf clusters | Crooked Claw |
| F13 | Small mushroom clusters and luminous caps | Drowned Hollow and Mycelium |
| F14 | Wildflowers, stone patches, young saplings and leaf scatter | Other field cells and alternate detail tiles |

Sources · [Field details](src/render/field.js) · [Northern cracks and shards](src/render/scene.js) · [Pale Exile](src/encounters/null.draw.js) · [Shadow Wastes](src/encounters/arena.draw.js)

## Outdoor encounters

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| E01 | Arena paving, runes, altar markings and drifting fog | Black Death Arena |
| E02 | Black altar, orbit rings, progress arc and rune ticks | Null |
| E03 | Void holes, warnings, wave fronts and rotating openings | Null |
| E04 | Frozen floor, snow, rim, embedded decorations and title | Frozen Den |
| E05 | Swipe, roar, ice plate, spike and wave warnings, ice ridges, wind and flying armour | Matriarch |
| E06 | Fallen Matriarch, snow cover and emerging spirit | Ancient One transition |
| E07 | Rime, trails, frozen ground, falling ice, shards, chains, howl and phantom charges | Ancient One |
| E08 | Shared circles, cones, donuts, pools, lines, beams, waves and warning edges | Elite and other attacks using the shared ground painter |
| E09 | Fallback entrance pictures, portal glows and labels | Verdant Covenant, Cinderclock Works, Drowned Belfry and Lantern Warren when their normal gate sheet is unavailable |

Sources · [Encounter pass order](src/render/encounterArt.js) · [Shared warnings](src/render/shapes.js) · [Matriarch](src/encounters/matriarch.draw.js) · [Ancient One](src/encounters/ancient.draw.js) · [Entrance queue](src/render/doorways.js)

## Underground and Skyreach

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| U01 | Tunnel floor, wall bands, shadows, edges, hall floor and hall name | Underroads |
| U02 | Mushrooms, crystal clusters, mineable veins, depleted veins, glows and moving sparks | Halls and tunnels |
| U03 | Entrance arch, hanging lights, daylight shaft and return label | Underground exits |
| U04 | Lake surface, reflections and deep-water details | Underground lakes |
| U05 | Chasm walls, void and lip details | Underground shafts |
| U06 | Rim spires, stars, hall ornament, vault coins and floating eyes | Vaults and special halls |
| U07 | Gears, suspension chains, pipe arrays and forge pieces | Foundry, forge, Copper Steps, Lantern Exchange, Bone Market and cathedral halls |
| U08 | Pearl eye, silk webs, moths, hanging lights, giant jaws, teeth and fireflies | Pearl, silk, grotto and Gallery of Teeth chambers |
| U09 | Carillon altars, choir organ, suspended ornaments and note display | Bell chambers |
| U10 | Basin talus, roads, loose rubble, ward paving, circles, diamonds and coloured light | Blackwake and the three outer wards |
| U11 | Lava lakes, crust, hot rims, bubbles and vent effects | Blackwake basin |
| U12 | **Levelled** oval forecourt, concentric metal bands, radial cuts, entry steps and carpet | Blood Court entrance at Blackwake Hold. The short door stair and runner now share the gate anchor |
| U13 | **Rebuilt** royal causeway, blade inlay, chained braziers, parapets and lower steps | The deck uses the ramp profile after terrain projection. Each tower is anchored at its foot |
| S01 | Sky backdrop, cloud layers, airship, whales and high Gloam scenery | Skyreach |
| S02 | Island shadows, hanging roots, rock undersides, upper crust, gullies and paving | Floating islands |
| S03 | Terrace star, crystals, ruins, columns and wind-bent vegetation | Sky island decorations |
| S04 | Waterfalls, storm effects, island spires, rotating ornaments and Star Lily | Sky island special features |
| S05 | Sanctum temple, relay markings, wind rings, waypoint lanterns and Aeris | Skyreach activities. Lanterns only appear for registered sky waypoints |

Sources · [Underroads](src/render/caves.js) · [Hall art](src/render/bellworks.js) · [Blackwake](src/render/blackwake.js) · [Skyreach](src/render/sky.js) · [Sky landmarks](src/render/aerie.js)

## Dungeon and raid interiors

These passes also project their ground images. Room centres are generally level. Long objects that cross a ramp or the edge of a room are the ones to inspect.

| ID | Asset to review | Where it appears |
| --- | --- | --- |
| D01 | Forest ground, border, canopy backdrop, paths, mosaics, turning tiles, route lights and eruption markers | Verdant Covenant |
| D02 | Lower scenery, platforms, side rooms, bridges, floor borders, emblems, path marks and rotating floor tiles | Shared Belfry, Warren and Works rooms |
| D03 | Exit and return gates, room names, labels and eruptions | Drowned Belfry |
| D04 | Ladder, lantern effects, exit and climb-back labels, hall names and shared attack shapes | Lantern Warren |
| D05 | Exit lift, return portal, levers, signs, safe spots, circular blasts and beams | Cinderclock Works |
| D06 | Sanctuary floor, arena markings, shrinking perimeter, door barrier and attack shapes | Cleansing Maw |
| D07 | Bell cave plate, towers, crystal and rock scenery, brass floor, bells and combat markings | Gloamglass Hollow and Mirrorfrost Vault. Both have level platforms |
| D08 | Deep water, cathedral, trenches, outer court, causeways, room floors, inlays, turning stones, break effects, stairs, oath and attack markings | Pearl Vault raid |

Sources · [Floor heights](src/world/landforms.js) · [Grove](src/encounters/covenant.draw.js) · [Shared rooms](src/render/delveArt.js) · [Belfry](src/encounters/belfry.draw.js) · [Warren](src/encounters/warren.draw.js) · [Works](src/encounters/works.draw.js) · [Maw](src/encounters/maw.draw.js) · [Bell caves](src/encounters/wyrm.draw.js) · [Pearl Vault](src/encounters/tide.draw.js)

## Geometry that follows several height samples

These shapes are built from terrain points. They can bend independently of the ground image.

| ID | Asset to review | How it follows the terrain |
| --- | --- | --- |
| G01 | [Cliff tops, rock faces, shoulders and pass edges](src/render/scarps.js) | Each contour follows the ridge, including the snowy banks |
| G02 | [Surface and island chasms](src/render/chasms.js) | Rim, rock walls, scree, springs, boards, viaduct and lamps use the projected outline |
| G03 | [Raised bridges and natural arches](src/render/spans.js) | Deck, stairs, ramps, masonry and edge details use the crossing profile |
| G04 | [Harbour walls](src/render/harbours.js) | Wall segments span endpoint heights. The main harbour has a separate anchor |
| G05 | [Vesperra paths](src/render/coastPaint.js) | Trail points sample the ground along each path |
| G06 | [Wreck gangways](src/render/vesperra.js) | The planks follow a sampled centreline between rigid ship decks |

## Already separate from the ground image

| ID | Check | Current behaviour |
| --- | --- | --- |
| W01 | [Main fast-travel pads](src/encounters/frontier.draw.js) and [waystone art](src/render/landscape.js) | One sample moves the stone, its fixed elliptical base, shadow, gem and name together. The gem bobs and hides up close. An apparent tilt can come from the artwork itself, its contact with the ground or the paving under it |
| W02 | Other outdoor encounters | Frontier sites, Titan, breaches, burrows, refuges, the Maw gate, ritual sites and Blood encounter art use separate passes |
| W03 | Scenery and structures | Upright trees, separate boulders, depth-sorted mountains, outer ward buildings, provincial frontages, raised rock towers, lifts, normal queued expedition gates and dragon cave entrances use separate draws |
| W04 | Blackwake | The fortress, statues, watchtowers, ward structures, banners and roadside lamps stand at individual heights |
| W05 | Other scenes | The Blood Court interior, Kiln of Kings, Hollow Archive, capital interiors, civic arenas, wayhouse interiors and open Vesperra skip the shared ground warp. Vesperra still has the paths and gangways listed above |

The controlling code is in [scene.js](src/render/scene.js), [hills.js](src/render/hills.js) and [encounterArt.js](src/render/encounterArt.js). The optional [WebGL experiment](src/render/drapeGl.js) uses the same input image and height field. The audit covers in-world artwork. HUD elements, atlas icons and menu portraits do not use this projection.
