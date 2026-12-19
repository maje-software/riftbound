# Riftbound · First Light · Moonglass Reach

A browser action RPG for one to four players. Start solo or use Host Game to open a room for friends. Guests select a hero, enter the five-letter code and join the host’s world. The host keeps the campaign save. Guest characters can reconnect while the room stays open.

## Play together

For a packaged copy, extract the ZIP, install Node.js 22.12 or newer on the host and run `Play-Riftbound.cmd` on Windows or `node play.cjs` from the game folder. Use the LAN address printed by the server on other computers. For an internet deployment, follow [DEPLOY.md](DEPLOY.md) and configure the relay URL before building. Everyone in a room needs client revision `first-light-online-1`.

For solo play, open `Riftbound-First-Light.html` in a desktop browser. The standalone file embeds the artwork, music and game code. It can run offline.

## Moonglass Reach

Travel east from Briarfall and meet Tavi Reed on the lantern road, south of the Violet Seal. Her three quests lead to Orris at the observatory, a rideable Glasswing and six Legendary weapon patterns. Spend Light Motes, trophies, crystals and coins to forge one. The region also has eight ordinary weapon designs and fifteen armour and off-hand items. Visit the farrier in Hearthmere for a Briarback Tusker or Nightglass Lynx.

The first level takes 72 XP. An individual quest can award up to a quarter of the XP needed for the next level. Existing saves retain the fraction of the XP bar earned. Standard chest rolls are 84% Common, 15.5% Rare and 0.5% Epic. The Belfry keeper has a 3% chance to award the Bell of the Drowned on each clear until it drops, guaranteed by clear 20.

The damage meter uses effective hits, including pets and ongoing damage, on a shared party clock. It excludes excess damage after a killing blow. A seven-second break ends a fight. Hover over unequipped items to compare stats after talents and equipment bonuses. Green shows gains, red shows losses. Haste and critical chance cap at 65%.

## Starting out

Talk to Warden Hale by the fire at Emberwatch. Hunt the small packs outside the cottages, gather kindling, then meet Sorrel at Hearthmere. Both capital waystones open when you speak with Sorrel on the prologue route. Visit both cities before you pledge. A death in the field returns you to a nearby attuned stone or friendly capital.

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
| E or Enter | Talk, gather, attune or interact |
| Space | Dash, advance dialogue or hold to fly once unlocked |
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

Nels Reed offers A Debt of Brass. Find Cinderclock Works in northern Briarfall. Sidestep Flint’s shears, power the bridge at both switches and counter Orla’s clock hands. The first clear awards Heart of the Works, an epic off-hand item. Later clears award three crystals.

The Verdant Covenant, Lantern Warren, Drowned Belfry, Cinderclock Works and Cleansing Maw can all be entered at level one. The campaign still offers recommended levels. XP requirements increase with level, early contract and milestone rewards are capped, and more dangerous regions have tougher ordinary enemies. Look for Oren, Mira, Bram and Elira in Hearthmere for optional contracts, or your commander for repeatable orders.

The Violet Seal and Blood Altar require deliberate interaction. The Armored Matriarch defends and heals her family when you retreat too far. Watch for delayed attacks, ice fragments, the Ancient One’s roar and moving openings. The two sworn companions do not count as additional players for boss scaling.

## Saves

One local campaign is stored in the current browser profile. Back up using Options → Export Save before changing files, clearing browser data or starting a new character. To bring a compatible version 1 campaign from the previous game, export it there, open First Light, press O after starting, choose Import Save, then Reload Saved Campaign. The original file keeps its own save. Old Lightwardens become Hemomancers and receive their points back. The new XP curve retains your level and proportion of progress. Controls and graphics settings are stored separately. A save restores progression and gear. A running fight and temporary combat effects are not checkpoints.

## Building and testing

Use Node.js 22.12 or newer with npm. For development, run `npm ci`, then start `npm run dev` and `npm run relay` in separate terminals. Open the Vite address. Run `npm test` for browser, gameplay and networking checks. The tests run their own servers. Set `CHROME_PATH` if Chrome or Chromium is in a nonstandard location.

Run `npm run release` to build `dist/`, the portable server `play.cjs` and the offline `Riftbound-First-Light.html`. Keep the server beside `dist/`. Run `npm start` after building to serve the web game with the bundled relay from source.

Work on a branch and open a pull request. On this repository a push to main starts the GitHub Pages deployment after tests pass. The solo and co-op replay fixtures were recorded again for the changed XP and loot, new residents and voluntary boss summons. See [TESTING.md](TESTING.md) and [AGENTS.md](AGENTS.md) for the simulation checks.
