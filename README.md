# Riftbound · Ascendant

The complete campaign for one to four players. Based on main at 2a03f7c. This is a full source release with the game art, sounds, music and server. The game starts at level one with normal campaign rules, the two-step character creator, the prologue and seeded terrain.

## Play

For solo play, download **Riftbound-Ascendant.html** and open it in a desktop browser. Keep the file at the same path for local saves. If the browser treats a renamed file as a separate save location, choose **Options → Export save** in your old campaign and **Import save** on the new title screen. The separate level 50 Eastern Marches test does not create a campaign save.

On the title screen, drag the character to rotate it. Try **Walk** or **Attack**. Use **F8** in the packaged game or **Shift + F8** on the development server to compare character models and sound sets. Landscape improvements stay active. Change the shortcut in Options. Auto graphics adapts between 80 and 100 percent render scale. High prioritises resolution and Low reduces the pixel count further.

## Build or host

From this directory with Node.js 24 and npm, run `npm ci` once. The local development command is `npm run dev`. For a release, run the following commands.

```sh
npm run release
node play.cjs
```

The first command generates the standalone HTML, dist directory and server. The second serves the compiled client and room relay for LAN play. Use the address printed by the server and choose **Host game**. Friends open that address and enter the five-letter code. Every party member needs client revision `realms-1`. For a separate public deployment, see DEPLOY.md. No connected service is required for the solo game.

## Ascendant

Choose **Ranger** and select **Attack** on the title screen. Turn the model to watch a shot from the side. The string bends towards the drawing hand, the stave flexes and the arrow clears the fingers at release. Try a different ancestry and body to see how the outfit fits.

In a campaign press **H → Bestiary**. Pick from 47 entries, drag to turn, then try **Move**, **Attack** or **Pause**. The catalogue includes late bosses and secret forms. This viewer leaves your inventory and encounters alone. In a multiplayer session keep watching for danger while browsing.

The Cleansing Maw has a vaulted choir and an articulated Seraphel. The Sunken Crown has individual inlaid halls and a broken seal for Nhal. The den, blood altar, Black Court and four smaller dungeons use the same lit character system with their own architecture, movement and attack cues. Hazards, hit timing and progression still follow the campaign rules. Older 2D art remains available through the Models setting.

Use **Options → Widen view for tall bosses** to adjust the automatic camera zoom near the Matriarch, the blood altar and Seraphel. The camera eases back as you approach on short screens.

For an offline check after building, run `node tests/avatar-gallery.mjs Riftbound-Ascendant.html`. With the development server running, try `node tests/vault-motion.mjs` and `node tests/outriders.mjs` as well. To render the full illustrated roster with Chromium, run `node scripts/bestiary.mjs`. Set CHROME_PATH to your browser if needed.

## Realms campaign features

* Six class rigs use shaded materials, race features, body variants and class equipment. Travel, melee, drawn bows, spell releases, summoning, mounting, flight and falling use the campaign's animation and combat state.
* The same lighting and movement systems now support residents, travellers, summons and the campaign bestiary. Children and unusual non-human speakers keep their dedicated artwork. Some older encounter illustrations, props and equipment variations still use the existing drawing system.
* Biome art extends across the mainland and Vesperra. New stonework, buildings, cave formations, trees and ridges carry through to the roads, underground, sky and instance entrances. The eastern landmarks and patrols share the normal campaign.
* Workers build local terrain and pose frames when available. Live characters, combat warnings and damage effects remain independent of the static scenery cache. The world atlas preserves the seed and fog of war. Only the optional `node scripts/release.mjs --east` target after a Vite build starts the isolated, fixed-seed test.

## Verification and art

Run `npm run test:structure` for the source structure checks. After a release build, `node tests/sworn-layers.mjs Riftbound-Ascendant.html` opens the offline game and checks both Hemomancer companions across six scenes. With the development server running, run `node tests/realms-art.mjs`, `node tests/residents-motion.mjs`, `node tests/procession.mjs`, `node tests/first-light.mjs` or `node tests/world-determinism.mjs`. Pass the development URL with a trailing slash if you use a different port. Set CHROME_PATH if Chromium is installed outside the usual locations. See TESTING.md for the wider campaign tests.

All shipped art is in public. Regeneration is optional. The Blender generators in scripts/woods, scripts/masonry, scripts/eastKit and scripts/eastWood use ImageMagick for packing. After building eastern props with `bash scripts/eastKit/build.sh` and `blender -b -t 4 -P scripts/eastWood/wilds.py -- 22`, use `node kit.mjs` from the project root. For coast changes use `node scripts/bake-charts.mjs`.

## Earlier campaign notes


## Living World

[Living World release notes and test results](LIVING-WORLD.md) cover flight, the day cycle, the two shores of the Narrows and the new Lab tour. The first Lab stop on **F10** gives you wings in a separate save. Walk east onto Sunbell Arcade. Press **F10** again to try the road underneath. Off the bridge, hold **Space** for local flight or **6** to climb into Skyreach.

## Crossroads

Read [CROSSROADS.md](CROSSROADS.md) for the combat changes, roadside encounters, guest saves and class benchmarks. [WAYFINDER.md](WAYFINDER.md) covers the previous campaign fixes. The current client revision is `realms-1`. All party members need the same build. Use the campaign button at the top right to locate your first quest giver, then track the objective after accepting the quest.

## Chasms

Both continents are twice as wide and twice as tall. Read [CHASMS.md](CHASMS.md) for the Lab tour, three lift locations and transfer notes. The atlas can mark an entrance for you. On foot, cross a fracture at a timber bridge or a stone viaduct, or follow the rim around the end.

## Terraces

Look for broken stone banks below the plateaus. The F7 tour includes four climbs around basins and broad shelves. Check your attack interval with **C**, inspect the status icons beneath your portrait and compare the sound of grass, cobbles, wood and cavern stone. See [TERRACES.md](TERRACES.md) for the full tour and timing table.

## Dominion

Board the Sunfin at Saltwind City. Meet Yara Penn in Bellhaven Fortress for the five-part cable road campaign. Visit the seven expanded dungeons and raids, or step into the Black Death arena to face Sir Veyr every fifth wave. See [DOMINION.md](DOMINION.md) for routes, optional rooms and rewards.

## Combat and equipment

Choose **Warrior** for the melee trial. Hold left mouse to make two directional swings and a third, circular smash. Close with Charge and use Second Wind to stagger the group. As a **Shadowstalker**, open from smoke at close range, poison groups with Fan of Knives, then spend five Edges on Death Mark. **P** shows exact costs, effects and timings.

Aim at crates, urns, barrels or tree trunks to strike them. Press **I** by wood to light it. A felled tree opens a temporary shortcut. See [WILDFIRE.md](WILDFIRE.md) for controls, test scenarios and multiplayer details.

## Highcliff

Look for broken lines on the map. Twenty-two cuts interrupt the new cliffs, with a pair of cairns marking each climb. Approach from the south to see the rock face. The ferry at Saltwind leads to Vesperra. See [HIGHCLIFF.md](HIGHCLIFF.md) for the tour, combat checks and bridge changes.

## Terrain tour

The mainland, outlying islands, dungeons, sky islands and Underroads now have sloping terrain. Check the elevation beside the triangle on the minimap. Hover over creatures for range, relative height and a warning when terrain blocks line of sight. A shoulder of land that shelters you from arrows can also cut off your healer.

For a quick tour, open **Riftbound-Living-World-Lab.html**, choose a hero, **Accept** and **Test Living World**. Press **F6** to place or clear training targets at your feet. Use **F7** to visit ravines, working lifts, slopes, cities and Skybreak. Press **F9** to start a Lab duel with the Death Knight. Use **F8** for the elevation grid and collision inspector. The Lab starts at a river crossing and saves separately. Build it with `npm run release:lab`. The regular release starts in your homeland.

**Skybreak Isle** still has two paths over the same ground. Cross the causeway from Foxholt or use **M → Find a landmark → Skybreak Isle**. Walk east over the bridge, descend the south stairs, turn west and follow the green trail north under the arch.

See [HIGHLANDS.md](HIGHLANDS.md) for the elevation rules, test routes and limitations.

## Starting a campaign

Back up your existing campaign with **Options → Export Save** before starting another. On the left, choose a race and a class. Select **Accept** to swap those choices for the appearance editor. Turn your hero, try a walk, or choose **Back** to revisit your choices. Choose **Play Solo** to enter. Continue lets you restyle a saved hero. The preview uses plain clothes to show the haircut and markings. Your actual equipment stays on the character.

**The Barley Field** plays once when you start a fresh solo adventure in this browser. Choose **Prologue** on the title screen to watch it again or to see it before starting a co-op room. Use the left and right arrow keys to change scenes, Space to pause, N for sound and Esc to skip. The story picks up with Sorrel in Hearthmere.

Open **M → Find a landmark** to mark a destination on your current chart. The list changes in Vesperra, the Underroads and Skyreach. For debugging, **Shift + left click** on the atlas or minimap jumps your character to the nearest clear ground on that chart. The host checks the landing, including for guests. Dragging the atlas pans it. Shift+M temporarily lifts the map fog without marking the world as explored. In shared rooms, debug commands start disabled. The host can enable Room testing in Options. Use a trusted group.

| Where to go | What to do |
| --- | --- |
| The Gloamspine | Follow the western road through Rookfall Pass or come south from Veilspire through Veilspire Cut. Both roads cross the Twilight Marches. The Nightgate guards the inner basin to the south. |
| The Underroads | Go south from the Bone Market. Explore the five new halls, clear the bell guards, then play the melody in the Sunken Choir to earn the Canticle of Glass. |
| Skyreach | After unlocking flight, land on the east terrace of the Sanctum. Press E and fly eight gates in 30 seconds. Earn the Kestrel Band, then try to beat your best time. Collect a star lily in three different meadows for a crown. |
| Vesperra | Meet Trell on Bellhaven Quay. Follow the letters, hunt the False Lantern and solve the harbour bells. Take the skiff south of town to explore three decks of the Stranded Mercy. |
| The Sunken Crown | Hold Varric’s circles together, follow the Sister’s bells in order and spread out for the Regent. Success gives 4.5 seconds of bonus damage. On failure, move away from the forming pools. Watch the floor after the third boss. |
| The Forge | Craft four pieces of class armour. Two and four pieces grant bonuses that follow your leading specialisation. Open the Pearl Vault and defeat Nhal to unlock the last stage of your class weapon. |

## Beyond the Nightgate

Start in your race’s homeland. Humans begin by the Emberwatch fire. Other characters can speak to their own camp elder. New heroes wear patched linen and frayed breeches and carry a worn weapon. Each level gives one point, including level one.

* At Hearthmere, meet Mira and take the Saltwind ferry south of the Drowned Belfry. Light three beacons in Vesperra and open the vault northeast of Redglass Reach.
* Meet Oren, enter Hollowroot Descent and follow the eastern tunnels from the Copper Steps to Salt Cathedral. Two chasm vaults lie off this route.
* At Moonglass, take Tavi’s quest **A Crown Is a Lid**. Go south across the Twilight Marches to the five Nightgate guards. The Wastes are tuned for level 60 and above. The guard victory opens the pass for everyone in the session. Flying over the rim is blocked.
* Look for three whispering stones inside the basin. The buried throne leads into **The Sunken Crown**. Clear the guards in each chamber to draw out its captain. After the third victory, wait for the floor to give way. The last relic triggers on every eighth successful hit.
* At the Lantern Warren, each bridge opens for everyone once the host records the encounter’s completion.

## Equipment and the atlas

Click the damage meter above the right-hand minimap for a breakdown of your own damage. Use Escape to reopen your latest death recap. Left click to inspect another place, click again to keep moving the view, or press Space to return. Right click orders movement. Discovered map cells are local to your browser, world seed, race, class and layer. Shift+M temporarily shows all terrain. Scouting and the reveal switch do not write exploration. Exporting a save includes the explored chart for that campaign.

The shoulder, neck, ring and trinket slots are empty at the start. Hover gear in your bag to compare the changes to your totals. Main hands, chest pieces, shoulder pieces and necklaces from relic drops attune to their finder. Strength is for warriors, agility for rangers and shadowstalkers, intellect for mages and necromancers, and spirit for hemomancers. Each primary point adds 1% damage. Spirit adds 2% healing per point. The healer can also use intellect for damage and the necromancer gets lifesteal from spirit. Haste increases the rate of attacks and cooldown recovery.

Keep an export of an older campaign before loading it. Old resource balances and war marks are converted into gold once. All party members should use the same build. The standalone release and the portable server package use compressed copies of the soundtrack.

## Moonglass Reach

Travel east from Briarfall and meet Tavi Reed on the lantern road, south of the Violet Seal. Her three quests lead to Orris at the observatory, a rideable Glasswing and six Legendary weapon patterns. Spend gold at the forge to craft one. The region also has eight ordinary weapon designs and fifteen armour and off-hand items. Visit the farrier in Hearthmere for a Briarback Tusker or Nightglass Lynx.

The first level takes 72 XP. An individual quest can award up to a quarter of the XP needed for the next level. Existing saves retain the fraction of the XP bar earned. Standard chest rolls are 84% Common, 15.5% Rare and 0.5% Epic. The Belfry keeper has a 3% chance to award the Bell of the Drowned on each clear until it drops, guaranteed by clear 20.

The damage meter uses effective hits, including pets and ongoing damage, on a shared party clock. It excludes excess damage after a killing blow. A seven-second break ends a fight. Hover over unequipped items to compare stats after talents and equipment bonuses. Green shows gains, red shows losses. Haste and critical chance cap at 65%.

## Starting out

If you start in Emberwatch, talk to Warden Hale by the fire. Hunt the small packs outside the cottages, gather kindling, then meet Sorrel at Hearthmere. Both capital waystones open when you speak with Sorrel on the prologue route. Visit both cities before you pledge. A death in the field returns you to a nearby attuned stone or friendly capital.

Open the quest log and select an objective. The atlas shows numbered targets. Zoom in to separate nearby targets, click to mark a destination and follow the arrow back in the world. The journal handles contracts, while exploration milestones pay out automatically.

| Default control | Action |
| --- | --- |
| WASD, arrows or right mouse | Move |
| Hold left mouse or tap J | Use your primary attack |
| 1 to 5 | Class abilities |
| U | Ultimate, available from level one with a 60 second cooldown |
| V | Ability granted by the tree with the most points |
| P | Spellbook, including specialisations and current costs |
| Y | Toggle the party damage meter |
| X | Attack granted by a Legendary main hand |
| Tab | Cycle the Hemomancer’s healing target |
| I | Ignite wood |
| E or Enter | Talk, gather, attune or interact |
| Space | Return to hero while scouting, otherwise dash or hold to fly once unlocked |
| Shift + left click on either map | Debug teleport within your current chart |
| Shift+M | Toggle full map reveal |
| Z and R | Mount and potion |
| T, C and B | Talents, equipment and bag |
| M, Q, F and H | Atlas, journal, forge and guide |
| O or Escape → Options | Sound, graphics, size, controls, saves |
| N | Mute |
| Mouse wheel, = and - | World zoom |

Click an entry in Options → Key bindings and press a key, a modified key or a mouse button. Assigning a key that is in use swaps the two actions. Escape cancels capture. Reset Keys restores the defaults. Browsers and operating systems may reserve some combinations. K and L are developer shortcuts inherited from the original project. Avoid them during regular play.

## The six classes

Every level grants one talent point, including level one. Each of the three trees opens another tier every five points. The leading tree grants a separate ability. Ties favour the leftmost tree. You can reset your talents for free outside combat.

| Class | Fifth ability | Ultimate |
| --- | --- | --- |
| Warrior | Charge | Earthbreaker |
| Mage | Blink | Astral Collapse |
| Ranger | Barbed Volley | Storm of Talons |
| Shadowstalker | Death Mark | Midnight Requiem |
| Necromancer | Grave Pact | The Unburied |
| Hemomancer | Blood Reservoir | Blood Eclipse |

### Playing the Hemomancer

In a room you can select actual party members. When you play alone, Rook fights at close range. Linnet shoots from behind you. Their health bars are clickable. Smart targeting prioritises the ally under your cursor, then the lowest percentage of health. Aim at a foe and cast Sanguine Orb to direct your companions while you heal. A fallen ally returns after 11 seconds.

1. Use Sanguine Orb for direct healing. Crimson Stream follows one target for three seconds.
2. Use Crimson Shell before a big hit. Hemorrhagic Bond links your chosen target with the most injured other ally for 14 seconds.
3. Place Blood Reservoir near the group, then overheal to fill it. Recast to release the wave early. It bursts automatically after 20 seconds.
4. Blood Eclipse grants nine seconds of Crimson Rain, Blood Blessing and Vital Surge, then a Final Pulse. Stay together.
5. Watch the orbiting orbs. A heart signals full Blood Energy. Every fifth core cast costs half as much Ember and grants an extra shield. The Hemomancer page in the guide explains all six passives.

Pulse specialises in direct healing, Bloodguard in shields and storage, and Covenant in companions and linked healing. Their V powers are Heart Song, Ruby Mantle and Full Heart.

## Beyond Emberwatch

Nels Reed offers A Debt of Brass. Find Cinderclock Works in northern Briarfall. Sidestep Flint’s shears, power the bridge at both switches and counter Orla’s clock hands. The first clear awards Heart of the Works, an epic off-hand item. Later clears award 12 gold.

The Verdant Covenant, Lantern Warren, Drowned Belfry, Cinderclock Works and Cleansing Maw can all be entered at level one. The campaign still offers recommended levels. XP requirements increase with level, early contract and milestone rewards are capped, and more dangerous regions have tougher ordinary enemies. Look for Oren, Mira, Bram and Elira in Hearthmere for optional contracts, or your commander for repeatable orders.

The Violet Seal and Blood Altar require deliberate interaction. The Armored Matriarch defends and heals her family when you retreat too far. Watch for delayed attacks, ice fragments, the Ancient One’s roar and moving openings. The two sworn companions do not count as additional players for boss scaling.

## Saves

The solo player or host has one active local campaign and one previous campaign per browser location. Back up using Options → Export Save before switching builds or clearing browser data. Choose Import Save on the new title screen, or under Options. Importing opens the restored hero. Recover swaps in the previous campaign. Old Lightwardens become Hemomancers and receive their points back. The XP curve retains your level and proportion of progress. Controls and graphics settings stay local. Saves carry explored charts and restore a nearby attuned waystone or Bellhaven docks. Older saves without checkpoints use the hero’s homeland. Combat and temporary effects reset.

## Building and testing

Use Node.js 22.12 or newer with npm. For development, run `npm ci`, then start `npm run dev` and `npm run relay` in separate terminals. Open the Vite address. Run `npm test` for browser, gameplay and networking checks. The tests run their own servers. Set `CHROME_PATH` if Chrome or Chromium is in a nonstandard location.

Run `npm run release` to build `dist/`, the portable server `play.cjs` and the offline `Riftbound-Ascendant.html`. Keep the server beside `dist/`. Run `npm start` after building to serve the web game with the bundled relay from source.

Work on a branch and open a pull request. On this repository a push to main starts the GitHub Pages deployment after tests pass. The solo and co-op replay fixtures were recorded again for the changed XP and loot, new residents and voluntary boss summons. See [TESTING.md](TESTING.md) and [AGENTS.md](AGENTS.md) for the simulation checks.
