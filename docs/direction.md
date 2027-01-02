# Art direction and player experience

[Development context](../DEVELOPMENT_CONTEXT.md) · [Design history and status definitions](handoff.md)

## Sandbox and RPG progression

**Direction · 29 December 2026.** Aim for a top-down sandbox adventure with the freedom to choose an expedition and leave a lasting mark on a world. Terraria is a reference for discovery and world progression. World of Warcraft is a reference for class identity, party roles, gear choices and encounter design. Keep the current art, original setting and private co-op. Target both a browser game and a Steam edition. Desktop packaging, cross-platform saves and pricing are still open.

**Class identity after level 13.** [Dead Letter Road](dead-letter-road.md) uses the same towns for six different stories. A player earns a trinket by solving a problem with learned abilities. The second chapter adds a reversible choice for the signature. The third improves the original item in place. Keep the next chapter visible and preserve the player’s manual map pin.

**First expedition design.** A group sees an abandoned bell tower across a cut in the hills. They can descend into the caves, find the path around the ridge or gather timber to bridge the gap. A ruined forge beneath the bell rewards exploration. Restoring it gives the group a reason to build a home there. A local boss drops a component for either a class weapon or a working lift. Make the encounter repeatable so choosing a lift never locks anyone out of their weapon. On the next visit the route should be visibly theirs.

**Current playtest.** [Every class can gather, dig and build](world.md#building-gathering-and-mining) as soon as they enter the world. Materials from trees, supplies, rock and excavations go straight to the world stores. Tools, structures and terrain changes stay in the host's campaign. Each hero keeps their talents, equipment and choice of home banner. The first construction project leads from gathering to a shared camp with a personal return point. The journal keeps the next chapter and up to three nearby leads in view, with the wider list available on demand. Open ground is editable even near settlements. Keep the immediate surroundings of key NPCs, travel anchors and scripted entrances clear. [Residents](world.md#towns-and-shared-chests) move into furnished homes and support shared production, shops, forging and town travel. The [first expedition](first-expedition.md) is playable locally. From Sorrel, visit Dunstan at the stables, restore the Kestrel Bell and take a resonator to the lift or the Feather Forge. A second victory pays for the other choice. The journal also points to Nels, the two court roads and Moonglass Reach.

## The experience to protect

**Approved direction.** The first minutes should tell a player who they are, where they came from, how to fight and where the road leads. Begin with modest clothes and a recognisable home. Let the view from a ridge, a war banner, a huge silhouette behind a dungeon gate or an unfamiliar weapon on another player suggest what lies ahead. Preserve the contrast between quiet travel, crowded settlements and dangerous telegraphed fights. Choices should show up in the character, terrain, dialogue and faction response.

Use Warcraft III as a reference for sharp, original cartoon-fantasy silhouettes, WoW Classic for a lived-in world and legible desktop RPG panels, Diablo II for material detail and atmosphere, and Albion for navigable height changes. These references solve different problems. Keep Riftbound's own people, symbols, layouts and artwork.

**Repeated criticism.** Small recolours, a border change or the same asset at several scales can leave a whole update feeling unchanged. Avoid generic mobile menus and interchangeable, generated-looking scenery. Give each family a distinct silhouette and construction. A broken cart on a supply road, an abandoned watchpost facing the pass and cut steps in a coastal cliff convey purpose. Compose related props in groups, leave paths and interaction points clear, and check the wider zoom where repetition is most obvious.

## Teaching by doing

We read two games’ published implementations to choose what belongs on the first screen. This is a code review. Neither game was playtested here.

- In [The Battle for Wesnoth’s first lesson](https://github.com/wesnoth/wesnoth/blob/1.18/data/campaigns/tutorial/scenarios/01_Tutorial_part_1.cfg#L212-L345), undo guidance accounts for alternate valid targets. The [combat lesson](https://github.com/wesnoth/wesnoth/blob/1.18/data/campaigns/tutorial/scenarios/01_Tutorial_part_1.cfg#L490-L527) removes targeting instructions when an attack resolves against a training dummy. The dummy even hits back. In Emberwatch the straw knight is harmless. An actual enemy hit teaches the same technique. If an ally has already cleared the hunt, the player still has somewhere to practise.
- [Shattered Pixel Dungeon](https://github.com/00-Evan/shattered-pixel-dungeon/blob/master/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/levels/RegularLevel.java#L564-L591) places missing guide pages on successive floors. The [guide](https://github.com/00-Evan/shattered-pixel-dungeon/blob/master/core/src/main/assets/messages/journal/journal.properties#L37-L85) separates individual skills into short topics. In Riftbound every chapter stays accessible. Open on the current action, keep deep reference material one choice away and allow new heroes to skip guidance.

Check the first camera view with the sound muted. The intended recipient, action, control and next destination should agree in the quest marker, Lark’s instructions and the map. Observe missed attacks, a second player doing the task first, skipped steps and returning from a save. Record where the game itself offered a recovery.

## Main and the visual studies

| Scope | Feedback and consequence |
| --- | --- |
| **Implemented on main** | Layered 2.5D art with projected height, animated character parts and ground contact. Keep hand-drawn edges, legible colour blocks and clear separation from the floor. The Cleansing Maw entrance was the explicit exception when the 3D work was separated. |
| **Separate experiment** | Keep the full 3D overhaul on `riftbound-3D`. The Warrior, Ranger and Ember Wolf direction was liked. Earlier shapes looked too blocky. Increase geometry where it improves silhouette, sharpen material shading and reduce glow. The wolf was considered boss-quality. Animate the tails independently and begin fluid flame roughly 35% earlier along them. |
| **Study-specific feedback** | The Necromancer and NULL / Black Altar study aimed for grounded stylisation, believable roughness, local reflections, indirect light, contact shadows and restrained subsurface light on organic surfaces. Avoid plastic gloss, thick outlines, exaggerated rim light and a Fortnite-like finish there. The altar image needed less grain and more definition. This brief does not replace the art direction on main. |
| **Unverified for production** | Varkhos, Rimeplate versus road gear and a Sylvan Warrior Blender comparison are historical studies. Exact review outcomes and integration approval were unavailable. Rimeplate already exists in [gear](../src/items/gear.js) and [bear art](../src/render/regalia.js). That alone cannot establish adoption of the later comparison. |

**Proposed only.** Rendering 3D studies into eight-direction sprites was suggested as a way to keep Canvas and test higher-detail characters. No pipeline change was approved. Compare motion, memory, equipment combinations and small-scale readability before considering it.

## Motion, light and sound

**Approved direction.** Animate the body as a connected whole. Plant feet, turn hips and shoulders, anticipate the action, show the impact and recover. Blend running beneath attacks. Give hair, ears, capes, wings, reins and mounts follow-through. Maintain distinct race and body silhouettes under equipment. Make a charge feel weighty, a jump physically clear an edge and a fall have visible descent and audible consequences. Match warning geometry to the actual strike even when the scenery moves.

**Weapon poses.** [The ready stance](../src/render/gesture.js) anchors the grip relative to the belt. The same transform places the fingers and the weapon on either facing. The unshielded billhook and long hafts take two hands. Paired knives have separate grips and crossed scabbards. Staff heads clear the face. Keep the Ranger’s bow, string hand, release and reload together. Active cues use the attack angle and reach. [Hero drawing](../src/render/hero.js) puts away eligible weapons after about 4.3 seconds out of combat, including in the saddle. Check the front, rear and diagonals for both owner and observer.

**Forest combat.** [The bandits](../src/render/skirmish.js) use a green hood and curved sword, a red wrap with paired dirks, or a blue hood and a faint glint before an ambush. The warning sector follows the strike’s locked heading. The two bright edges meet at impact. A double chevron marks a runner and a pulsing call marks the alarm.

**Impacts.** Options → Graphics → Blood and gore defaults on for each browser. [Directional spray and fragments](../src/render/gore.js) use replicated hit events. Living fighters and wolves bleed, fiends shed violet ichor, and bone and crystal break into shards. Critical hits and kills throw more debris. Stains fade within 3.4 seconds. The option also controls dismemberment in [settlement falls](../src/render/muster.js). The [two-browser check](../tests/gore.mjs) covers material choice, expiry, reset and independent settings.

**Mounted pose.** [Riding](../src/render/riding.js) keeps the animal pointed along its path while the rider aims independently. Match the seat, bent knee, stirrup and reins to the mount’s stride. When drawing a weapon, let the reins fall to the pommel. Show the launch from the saddle while keeping the normal collision height for a mounted shot. [Wing flight](gameplay.md#mounted-and-flying-combat) uses the actual altitude for both flight and impact.

**Weapon light.** The [weapon signature](../src/items/loadout.js) records the colour family and effect tier. A drawn arrow retains its original signature through release. Other projectiles and Rain of Arrows take it at cast time. Send it with the existing shot or zone so a later equipment swap cannot change a shot in flight. [Weapon effects](../src/render/weaponEffects.js) add highlights at Rare, custom trails and heads at Epic, and moving details for Legendary and awakened weapons. Keep the existing projectile centre, aim, speed, collision radius and damage. Hostile shots use their own renderer.

Preserve readable day/night transitions, the sun/moon indicator, local pools of light, weather and movement in the landscape. Avoid rectangular light shafts across open fields, bloom that hides edges, drifting particles detached from cliff faces and clouds that change apparent scale with zoom. **Superseded** — the earlier atmosphere brief allowed auroras. The later Crimson-Frost Abyss feedback removed the effect everywhere.

**Implemented audio direction.** Early requests for spoken greetings evolved into short, wordless character sounds and animated mouths. Keep dialogue readable without sound. Quest conversations stay wordless. Lark speaks short, optional tutorial cues independently of NPC dialogue. See [voices](../src/audio/voices.js), [dialogue](../src/ui/dialogue.js) and [writing rules](../STORY.md). Differentiate draw, release, impact, casting and surface contact. [Steps](../src/audio/steps.js) distinguishes boots and hooves, materials and underground reflections. Change post-normalisation levels for loudness. [Regional songs](../src/audio/tracks.js) download on arrival with a generated theme during loading or failure. Respect music volume and mute.

[Shopfronts](../src/render/hamlets.js) use distinct awnings, an open forge, a brass orrery and a timber guildhall. [Emberwatch](../src/render/emberwatch.js) bakes timber, tower tiles, banners, logs and stones once. Flame, embers and lantern glow move independently. [Townsfolk](../src/render/townsfolk.js) have individual silhouettes and working gestures, including a woodsman splitting logs and a bard playing a cittern.

The four new enemy windups use [cached effects](../src/audio/foley.js). The [new accents](../src/audio/accents.js) distinguish menu opening and closing, Ember Rush gain and spend, boss cast and impact, and four materials on heavy hits. These play through Effects, master volume and mute. The blood setting suppresses the extra material sounds as well as the [wound and fragment art](../src/render/gore.js).

### First Flight narration

[Lark’s 38 lines](../src/ui/larkLines.js) supply her captions. Each class has its own technique cue. A Hemomancer with a full shield hears how to recover. The starter quest changes after the hunt, and the old pickup instructions remain available for returning heroes outside Emberwatch. The card displays the player’s current bindings. Recordings name actions so they still work after rebinding.

The English voice is synthetic. The [recording notes](../public/assets/voice/Lark-credits.txt) list the Kokoro-82M v1.0 voices and processing. The game loads finished MP3 clips through the Voices channel. Replaying while muted repeats the caption. The saved lesson ID and the current recording are separate so a changing cue respects the player’s skip settings. Urgent warnings and new combat and gathering actions interrupt stale speech.

### Kiln of Kings and NPC greetings

[The Black Procession](../public/assets/music/the-black-procession.wav) loops for Vaelrath during the hunt. Vorrakai keeps the existing battle theme. The [raid effects](../src/audio/raid.js) preload near the gate. The host reports casts and impacts through the existing fight events. Guest hazard prediction stays silent. The other bell caves and encounters keep their shared instruments.

Vaelrath’s breath, White Heat, Skyfall, Tail Scythe, Rift and Sunder recordings include their main impacts. Extra fans, meteors and expanding tides play on their own impacts. Last Ember starts on defeat. Seal Fall starts at the first cracks, three seconds later, and includes the break and landing. Vorrakai’s heart beats once as the body finishes rising. Each marked head gives its own warning, then a strike and a delayed eruption. Quench plays on defeat. The [rotation check](../tests/wyrm.mjs) covers these attacks and the [two-player check](../tests/kiln-audio.mjs) follows both mixers across wipes and re-entry.

The [opening sounds](../src/audio/voices.js) for Ferrix, Odo, Lady of the Reeds, Mister Hush, Grandfather Frost and The Ninth Bell play on the listener’s effects channel. A reply continues the same conversation. Dialogue text, animated portraits and the voice channel for syllables are unchanged.

## UI and item art

**Established direction.** Preserve the opening film and left-centred two-stage race/class selection and appearance flow. Make origins and body options visibly different. Keep the world visible while reading compact panels. Give the journal, objectives, rewards, inventory, talent tree, character slots, action bars and persistent tracker real structure. Allow text padding, explicit numerical comparisons with green/red cues, visible buffs and debuffs, distinct shop and ability icons, and map markers that lead to reachable destinations. Preserve pan, return-to-hero and travel between chart views.

Give the campaign consistent priority across tracker, journal and route markers. Preserve fog of war across saves and keep debug reveal temporary. In hosted games the host's Room testing switch controls test shortcuts. A Shift+M chord should leave the separate dash available.

Rangers and Shadowstalkers have a 30% chance to flip on an eligible unmounted jump. Movement and a midair dash share one roll. The result changes the animation only. Travel direction, flight controls and landing timing stay the same.

Use [bindings](../src/ui/bindings.js) for defaults and remapping, including modified chords. Keep prompts aligned with the active binding.

| Intent | Default controls |
| --- | --- |
| Move, attack, interact | WASD or right mouse, left mouse or J, E |
| Traverse | Space jumps, double-tap or Shift dashes, hold Space for unlocked low flight, hold 6 to ascend, Z mounts |
| Fight | 1–5 abilities, V specialisation, U ultimate, X legendary art, R potion, Tab healing target |
| Inspect | B bag, C character, T talents, P spells, Y damage meter, F forge |
| Navigate | Q quests, M map, H guide, O options, N mute, Home for the claimed Blood Court |

[Field controls](../src/ui/gilt.css) use brass rims, a dark backing and illustrated skill slots with radial cooldowns. Keep [icons](../src/ui/illuminations.js) consistent between the rail, spellbook and talents. [Menu navigation](../src/ui/folio.css) keeps tabs in reach and groups settings, bindings and campaign saves. The guide searches visible chapters and jumps to the matching passage. The death recap shows the most recent hits and shares [tactics](../src/ui/counterplay.js) with the guide for the six new boss patterns and four enemy techniques. Dialogue supports keyboard selection and merchant shelves can show only affordable, available goods.

[Item cards](../src/ui/itemCards.js) put identity, rarity, slot and weapon figures first. Use the character's current gear to preview stat changes. Show class and hand restrictions, actual effects, active set thresholds and applicable prices. Larger cards split where space permits. Keep field drops, shop stock, bags, equipment and forge results consistent.

**Item art.** Use clean contours and smooth highlights at bag size. Keep the silhouette, materials and defining details recognisable on the ground and in the character's hands. Give common pieces a distinctive cut and reserve conspicuous motion for hard-earned gear.

The [nine-piece study](../src/render/relicArt.js) adapts the flame edge to Firekeeper’s Blade, the twin ice blades to Moonsplitter and the paired eyes to Pauldrons of the Widow. Rusty Billhook, Ramhide Mantle, Coalbreaker, Crown of the Thousand Eyes, Wyrmheart Mantle and The Last Watch complete the sample. It uses the existing equipment names and weapon forms. Keep the ranger and caster versions of class-dependent rewards in their own forms.

**Enclosed helmets.** [Full shells](../src/render/greatHelms.js) cover the head on Siege Helm, Horn-Crowned Helm, Helm of the Last Rank, Mask of a Stranger, Crown of the Unburnt and Epic or Legendary Veil of the Hollow. The rear view uses a separate shell and hides the eyes. Shadow wisps stay behind the shoulders. The Suspicious Cow Mask has its own enclosed shell. [Open crowns, hoods and circlets](../src/render/headpieces.js) keep the face visible.

Review the icons, drops and equipped models together at game size while idle, walking and attacking. Check the cloak from behind. The [catalogue](../src/render/catalogue.js) poses the same equipment on a neutral rig for 256 px inventory art and cached ground models. Preserve the grip, cloak clasps and moving boot, glove and shoulder joints. [Goldwork](../src/render/goldwork.js) adds jewellery settings, feathered pauldrons and guards. The second ring and trinket occupy the opposite hand and belt hook. Tonics and the orchard apple use their own illustrations. The forger, merchants, character sheet, bag and comparison tooltips all use the shared inventory art.

## Helix art and sound

The dock floats above Skyreach. Enclosed halls revolve around a three-pronged iris. Side streets lead past moving freight, ceramic trees and the geared cliffs of Mount Crucible. Use the same floor boundaries for the scenery and navigation. Reserve the glowing gold markers for paths, objectives and treasure.

The Helix [background](../src/render/helixSky.js) changes every three rooms. Moving machinery is visible through the inspection panels and between platforms. For the six guardians before ORISON and the trial machines, [weapon effects](../src/render/helixStrike.js) track the first impact of a cast. The [guardian models](../src/render/helixMechs.js) wind up, strike and recover with their own poses. The panels, charging lights and repair arcs have no collision.

[ORISON](../src/render/orison.js) keeps its face and reactor through all transformations. The moving halo, railguns, wings and paired dragon emitters carry [forked electric arcs](../src/render/orisonStorm.js). The [weapon joints](../src/render/orisonMotion.js) follow four separate attack clocks. [Shots](../src/render/orisonWeapons.js) leave the moving weapon and land on the marked floor position. The simulation owns the warning footprints. The [weapon readout](../src/world/orison.js) reserves four positions below the shared health bar in Annihilation. A dim strip names the idle weapon, a filling strip shows the announced cast and an outlined strip marks discharge. Keep the personal cue at the feet free of text. The [local crest](../src/render/combatFocus.js) follows the visible hero into the air while nearby [attack edges](../src/render/threatEdges.js) stay on the floor. Their brighter inner edge and teeth on the next threatening ring remain visible through the mech. Radio calls use the Voices channel, captions and original synthetic speech. The eighteen [mechanical sounds](../src/audio/helix.js) use Effects, including a separate cue for each of the four weapon systems. The [script](../src/encounters/helixVoice.js) names the assets in public/assets/voice.

Mounts use front, rear and side poses. Keep the saddle, hands, legs, reins and weapon grip aligned through turns. The selector uses the same renderer as the world.

The [throne](../src/render/orisonThrone.js) lowers ORISON on suspension cables. Seven [mechanical locks](../src/render/orisonLight.js) light in sequence behind him. At “Listen, mortals” their power falters. The three [knocks](../src/audio/underSeal.js) descend in pitch. The hammer blow excites the stone and a ragged breath grows behind it. Each knock moves the floor, shakes dust loose and briefly dims the circuit. Nothing beneath the floor is visible. The blades extend as the last restraints retract. The captions continue when voices are muted.

ORISON's [voice credits and processing notes](../public/assets/voice/ORISON-credits.txt) cover the synthetic narration, radio calls and phase changes. The final announcement is “Annihilation mode engaged. Total destruction imminent.”

### Score for the Helix Engine

The [music selector](../src/audio/music.js) follows each player's location and the shared raid state. The [recorded song player](../src/audio/tracks.js) resumes the early pieces between rooms and plays the original ending. The [ORISON score](../src/audio/orisonScore.js) schedules the two original stereo recordings, dialogue and existing mechanical sounds on a single Web Audio clock. During ORISON’s calls the score dips to 72% of its usual level. The Annihilation warning leaves its own space for the voice.

| Track | Where it plays |
| --- | --- |
| Citadel Above the Storm | Shield approach, exploration, lifts and recovery |
| Pressure Circuit | Trials |
| Seven Iron Saints | The first six guardian fights |
| The Last Calculation | The 64.600 s descent, then 216 bars across Assault, Siege and Seraph |
| Annihilation Mode | The 4.350 s transformation, then 104 bars of all three frames together |
| The Wheel Stops | ORISON’s 26-second death cinematic |

The knocks land at 48.940, 49.920 and 51.130 seconds. The final warning starts at 58.300 and ends near 63.766. Leave the space from 64.280 to the first kick intact. At the last health gate the existing 4.177-second recording begins with the warning. The backing recedes at 4.090. Leave the final fraction of a second quiet. Keep [these timings](../src/world/helix.js) aligned with the recordings. Only the lighting follows the 144 BPM pulse. The attack clocks remain independent.

The [death cinematic](../src/render/lastTurn.js) follows the shared raid clock. Nine seals fracture in accelerating sequence. The view pulls out to the darkening continent and then descends into the vortex. The final three lines use the same voice and captions as the throne address.

Player death cries use the Voices channel. The character’s voice plays once on the lethal hit, including when downed in co-op. The party wipe screen does not repeat the cry.
