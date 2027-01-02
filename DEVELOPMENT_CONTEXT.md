# Riftbound development context

**[Dead Letter Road · levels 13–30](docs/dead-letter-road.md) · [The Kestrel Bell and the road to level 13](docs/first-expedition.md) · [Earlier roads and combat release](docs/beyond-the-gate.md)**

Riftbound is a stylised top-down 2.5D action RPG for solo players and trusted groups of 2–4. The [sandbox direction](docs/direction.md#sandbox-and-rpg-progression) pairs player-led exploration and world changes with classes, talents, equipment and demanding encounters. The browser is playable today. A Steam edition is also a goal. Full 3D work stays on the experimental branch. Protect existing characters, solo play and co-op as the world grows.

## Start a session

Local Codex, ChatGPT and the development partner share decisions through Git. Check `git status -sb`, fetch when connected and compare recent commits with the reviewed revision. Another developer works on rendering. Preserve local edits and incoming work. Use [AGENTS.md](AGENTS.md) for constraints, [README.md](README.md) for setup and [TESTING.md](TESTING.md) for the smallest relevant check. Read only the topic needed.

| Working on | Read |
| --- | --- |
| Art, animation, audio, HUD, controls or previews | [Direction and player experience](docs/direction.md) · [Hero motion](docs/hero-motion.md) |
| Combat, classes, gear, progression or NPC hostility | [Gameplay and balance](docs/gameplay.md) |
| Roads beyond Emberwatch, the crane posts, combat inputs and enemy perception | [Beyond the Dawn Gate](docs/beyond-the-gate.md) |
| Starting areas, raids, gathering and recent playthrough results | [World playtest](docs/world-playtest.md) |
| Campaign, geography, traversal, dungeons or boss mechanics | [World and encounters](docs/world.md) |
| Simulation, networking, saves, rendering or performance evidence | [Engineering and benchmarks](docs/engineering.md) |
| Projectile simulation, combat legibility and Helix performance | [Combat rendering and checks](docs/combat.md) · [Frame-time stability](docs/frame-pacing.md) · [Overload volleys](docs/overload.md) |
| Regression evidence, starter walls, storage and the current join revision | [Release quality pass](docs/quality-audit.md) |
| Priorities, release decisions, partner coordination or gaps in history | [Team handoff and decision record](docs/handoff.md) |

## Current decisions

- **Implemented.** Elevation-aware camera, ridge jumps, [downhill traversal](docs/world.md#height-and-boundaries), Blackwake's raised causeway, global aurora removal, [weapon effects and rider animation](docs/direction.md#motion-light-and-sound), [mounted and flying combat](docs/gameplay.md#mounted-and-flying-combat) and idle storage. Keep physical support, combat height and screen projection separate.
- **Implemented.** Host-owned world with guest movement prediction, per-receiver deltas and shared hero migrations. One major fight at a time. Preserve seeded iteration order, explicit ownership of delayed work and both save paths.
- **Implemented.** Spatial queries for static objects, reused projectile candidates and shared snapshot work. Shore drawing now batches waves. Startup waits for finer terrain with a timeout to reduce visible changes just after entering play.
- **Implemented.** The [second file-by-file review](docs/engineering.md#second-file-by-file-review-23-december) moved shared pieces into modules of their own, gave all painted pictures one memory limit and corrected [rules](docs/gameplay.md#pace-equipment-and-compatibility) in fights, the war and co-op. Its relay changes are live since the same day, apart from two later corrections.
- **Approved direction.** Distinct, readable silhouettes, grounded movement and meaningful progression. **Rejected** shortcuts include dressing identical assets with size or tint changes alone and filling the screen with overlapping effects.
- **Implemented.** The [equipment catalogue](docs/direction.md#ui-and-item-art) now covers the bag, character and ground models. [Slot browsing, direct debug levels and set swaps, ranged timing, class weapon rules, dual wielding, two-handed variants for all 11 sets and Legendary effects](docs/gameplay.md#pace-equipment-and-compatibility) are in game. Terrain-following art still needs [individual decisions](TERRAIN-ASSETS.md).
- **Playtest.** [Building, gathering and mining](docs/world.md#building-gathering-and-mining) share a persistent world and materials. Each hero can choose a home banner. See the [camp and settlement checks](docs/world-playtest.md#from-a-fire-to-a-town). [Towns and shared chests](docs/world.md#towns-and-shared-chests) belong to the host campaign. Keep the [terrain and network contract](docs/engineering.md#shared-terrain) compatible across solo play, hosting and rejoining.
- **Playtest.** [First Flight](docs/world.md#first-flight) brings new solo and co-op heroes to the western forest at Emberwatch. [Training](docs/class-training.md) reveals abilities through practice, Hale’s quests and levels. [Dry Wood](docs/world-playtest.md#dry-wood-and-lark) teaches gathering and repair. [First Hearth](docs/world-playtest.md#first-hearth) introduces mining and shared construction. [Six class stories](docs/world-playtest.md#the-missing-patrol) follow the repaired cart. Saved heroes keep their routes and abilities. The Dawn Gate ends the guide. The [Ranger hour](docs/world-playtest.md#ranger-opening-hour) covers progression, tracking and weapon handoff. [First map measurements](docs/engineering.md#first-surface-map) cover the idle bake and pixel checks.
- **Playtest.** [Forest crews, wolf packs and basic attacks](docs/gameplay.md#enemy-attacks-and-forest-encounters) accompany the weak-enemy health increase. [Rare finds](docs/treasure.md#rare-finds) give those two families personal collectibles. [Equipment drops](docs/treasure.md#equipment-drops) covers 150 sources, first clears, repeat victories and guaranteed rewards. Hits leave riders mounted. Each browser controls [blood and gore](docs/direction.md#motion-light-and-sound).
- **Open.** Royal messengers can be friendly by construction. The intended hostility and execution triggers remain unresolved.

## Next decisions

**Proposed**, in order of value. Profile full enemy scans in busy scenes and split parties. Compare Canvas and optional WebGL paths on real hardware. Reduce implicit player state first in high-risk rewards and combat. Decide target party scale before designing parallel encounters or dedicated servers.

The latest confirmed request governs intent. Current code and tests establish implementation. An experiment, old release note or proposed task alone grants no approval. Keep this index short and update the relevant topic with material decisions, evidence and unresolved questions. Publish only with explicit permission. A main push triggers Pages checks and deployment. The relay deploys separately.
