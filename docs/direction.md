# Art direction and player experience

[Development context](../DEVELOPMENT_CONTEXT.md) · [Design history and status definitions](handoff.md)

## The experience to protect

**Approved direction.** The first minutes should tell a player who they are, where they came from, how to fight and where the road leads. Begin with modest clothes and a recognisable home. Let the view from a ridge, a war banner, a huge silhouette behind a dungeon gate or an unfamiliar weapon on another player suggest what lies ahead. Preserve the contrast between quiet travel, crowded settlements and dangerous telegraphed fights. Choices should show up in the character, terrain, dialogue and faction response.

Use Warcraft III as a reference for sharp, original cartoon-fantasy silhouettes, WoW Classic for a lived-in world and legible desktop RPG panels, Diablo II for material detail and atmosphere, and Albion for navigable height changes. These references solve different problems. Keep Riftbound's own people, symbols, layouts and artwork.

**Repeated criticism.** Small recolours, a border change or the same asset at several scales can leave a whole update feeling unchanged. Avoid generic mobile menus and interchangeable, generated-looking scenery. Give each family a distinct silhouette and construction. A broken cart on a supply road, an abandoned watchpost facing the pass and cut steps in a coastal cliff convey purpose. Compose related props in groups, leave paths and interaction points clear, and check the wider zoom where repetition is most obvious.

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

**Implemented correction.** Earlier screenshots showed a weapon dangling past one hand and a shield facing the viewer as the Warrior turned away. [Hero drawing](../src/render/hero.js) uses grip and draw positions, distinct stocked weapon poses, facing-dependent layering and back storage. Eligible idle weapons stow after about 4.3 seconds or while mounted. Active cues, aim and swings matter. Review the Ranger's grip and string hand together, projectile release, reload, the shield's reverse and the transition into and out of combat. Include front, rear and diagonal movement on both owner and observer when changing replicated poses.

Preserve readable day/night transitions, the sun/moon indicator, local pools of light, weather and movement in the landscape. Avoid rectangular light shafts across open fields, bloom that hides edges, drifting particles detached from cliff faces and clouds that change apparent scale with zoom. **Superseded** — the earlier atmosphere brief allowed auroras. The later Crimson-Frost Abyss feedback removed the effect everywhere.

**Implemented audio direction.** Early requests for spoken greetings evolved into short, wordless character sounds and animated mouths. Keep dialogue readable without sound. Avoid speech synthesis and narrated quest text. See [voices](../src/audio/voices.js), [dialogue](../src/ui/dialogue.js) and [writing rules](../STORY.md). Differentiate draw, release, impact, casting and surface contact. [Steps](../src/audio/steps.js) distinguishes boots and hooves, materials and underground reflections. Change post-normalisation levels for loudness. [Regional songs](../src/audio/tracks.js) download on arrival with a generated theme during loading or failure. Respect music volume and mute.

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

**Postponed pending partner review.** The Warcraft III / Terraria item study was liked. The requested scope spans small icons, recognisable ground drops and the equipped item. Use a shared shape, material and motif across all three. Reserve conspicuous animation for hard-earned weapons and armour. Show a short in-game sample with common and late-game gear at actual size, idle, moving and attacking, before rolling it across the catalogue. Existing weapon poses are independent of this decision.
